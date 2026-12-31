/**
 * Ollama Readiness Service
 *
 * Handles:
 * - Waiting for Ollama to be ready with retry logic
 * - Periodic sync to keep DB in sync with Ollama
 * - Adaptive model unloading via modelLifecycleService
 * - Auto-reload of models on new requests
 * - Multi-model tracking (multiple models can be loaded)
 */

const axios = require('axios');
const logger = require('../../utils/logger');
const database = require('../../database');
const services = require('../../config/services');
const { lokaleKiAn } = require('../../utils/bausteine');
const modelLifecycleService = require('./modelLifecycleService');
const { warUnsereEntladung, vergissEntladung } = require('./unloadRegistry');

// Service URLs (from centralized config)
const LLM_SERVICE_URL = services.llm.url;

// Configuration
const OLLAMA_READY_TIMEOUT = parseInt(process.env.OLLAMA_READY_TIMEOUT || '300000'); // 5 min default
const OLLAMA_RETRY_INTERVAL = parseInt(process.env.OLLAMA_RETRY_INTERVAL || '5000'); // 5 sec
const SYNC_INTERVAL = parseInt(process.env.MODEL_SYNC_INTERVAL || '300000'); // 5 min

// In-memory state
let isOllamaReady = false;
let syncIntervalId = null;
let unloadCheckIntervalId = null;
const modelUsageTracker = new Map(); // modelId -> { lastUsed: Date, activeRequests: number }
const activeRequests = new Map(); // requestId -> { modelId, startTime }

/**
 * Was beim letzten Durchgang im Speicher lag (Plan 023 D3, Nachtrag).
 *
 * Am 21.08.2026 am Geraet gemessen: `gemma3:1b` geladen, das Protokoll sagte
 * `keep_alive: 120s`, danach war `/api/ps` leer, `llm_model_switches` hatte
 * KEINE Zeile und das Protokoll keine Meldung. Ollama hatte das Modell selbst
 * entladen, und Arasul hat davon nichts gemerkt.
 *
 * Das ist kein Zufall, sondern die Regel: Arasul reicht dieselbe Frist an
 * Ollama durch, die es selbst als Schwelle benutzt. Ollama entlaedt genau bei
 * Ablauf, `checkAndUnload` prueft alle 30 Sekunden und ueberspringt Modelle,
 * deren `expires_at` noch in der Zukunft liegt. Ollama gewinnt also immer,
 * ausser der Aufrufer hat eine laengere Frist mitgegeben.
 *
 * Fuer die Anzeige heisst das: das Modell verschwindet aus der Statusleiste,
 * und niemand sagt warum. Genau das sollte D3 beenden. Der Vergleich mit dem
 * vorigen Durchgang schliesst die Luecke.
 *
 * Was der Vergleich NICHT sehen kann, und das ist Absicht: ein Modell, das
 * zwischen zwei Durchgaengen entladen UND wieder geladen wird. Dann hat auch
 * niemand eine Luecke gesehen, es gibt also nichts zu erklaeren.
 *
 * Und was er nicht darf: aus "diesmal nicht gesehen" auf "Ollama hat entladen"
 * schliessen. Drei Wege fuehren daran vorbei, und jeder einzelne wuerde eine
 * falsche Herkunft ins Protokoll schreiben: eine gescheiterte Abfrage sieht
 * aus wie ein leerer Speicher, eine Entladung von Hand sieht aus wie eine
 * automatische, und ein alter Merkposten sieht aus wie der passende. Alle drei
 * sind in `_checkSmartUnload` ausgeschlossen, jeder mit einem eigenen Test.
 */
let zuletztGeladen = new Set();

/**
 * Laeuft gerade ein Durchgang? Der Wecker feuert alle 30 Sekunden, ohne zu
 * fragen, ob der vorige fertig ist. Zwei gleichzeitige Durchgaenge schrieben
 * `zuletztGeladen` durcheinander.
 */
let vergleichLaeuft = false;

class OllamaReadinessService {
  constructor() {
    this.modelService = null; // Will be set on initialize
  }

  /**
   * Initialize the service - waits for Ollama, then starts periodic tasks
   * @param {Object} options
   * @param {Object} options.modelService - Reference to modelService
   */
  async initialize(options = {}) {
    this.modelService = options.modelService || require('./modelService');

    // Ohne lokale KI gibt es kein Ollama, auf das zu warten waere. Das Warten
    // hielte den Start bis zur Zeitgrenze auf, und mit ihm Warteschlange und
    // Flows, die danach drankommen.
    if (!lokaleKiAn()) {
      logger.info('[OllamaReadiness] Lokale KI ist nicht gewählt, kein Abgleich mit Ollama');
      return { success: true, uebersprungen: true };
    }

    logger.info('[OllamaReadiness] Starting initialization...');

    // Wait for Ollama to be ready
    await this.waitForOllama();

    // Initial sync
    await this.performSync();

    // Preload default model (respects lifecycle phases)
    await this.preloadDefaultModel();

    // Start periodic sync
    this.startPeriodicSync();

    // Start adaptive unload checker
    this.startUnloadChecker();

    logger.info('[OllamaReadiness] Initialization complete');
    return { success: true };
  }

  /**
   * Preload default model into GPU memory on startup.
   * Respects lifecycle phases: skips preload during idle (e.g. night reboot).
   */
  async preloadDefaultModel() {
    try {
      const defaultModel = await this.modelService.getDefaultModel();
      if (!defaultModel) {
        logger.info('[OllamaReadiness] No default model set, skipping preload');
        return;
      }

      // Check if lifecycle says we should skip preload
      const shouldPreload = await modelLifecycleService.shouldPreloadOnStartup();
      if (!shouldPreload) {
        logger.info(
          '[OllamaReadiness] Skipping preload, lifecycle phase is idle (will load on first request)'
        );
        return;
      }

      // Resolve ollama name from catalog
      let ollamaName = defaultModel;
      try {
        const result = await database.query(
          `SELECT COALESCE(ollama_name, id) as name FROM llm_model_catalog WHERE id = $1`,
          [defaultModel]
        );
        if (result.rows.length > 0) {
          ollamaName = result.rows[0].name;
        }
      } catch (e) {
        /* use defaultModel as-is */
      }

      // Get dynamic keep-alive from lifecycle service
      const { keepAliveSeconds } = await modelLifecycleService.getCurrentKeepAlive();

      logger.info(
        `[OllamaReadiness] Preloading default model: ${ollamaName} (keep_alive: ${keepAliveSeconds}s)`
      );

      await axios.post(
        `${LLM_SERVICE_URL}/api/generate`,
        {
          model: ollamaName,
          prompt: 'hello',
          stream: false,
          keep_alive: keepAliveSeconds,
          options: { num_predict: 1 },
        },
        { timeout: 300000 }
      );

      // Track model as loaded
      modelUsageTracker.set(ollamaName, { lastUsed: new Date(), activeRequests: 0 });

      logger.info(`[OllamaReadiness] Default model preloaded successfully: ${ollamaName}`);
    } catch (err) {
      logger.warn(`[OllamaReadiness] Model preload failed (non-critical): ${err.message}`);
    }
  }

  /**
   * Wait for Ollama to be ready with retry logic
   */
  async waitForOllama() {
    const startTime = Date.now();
    let attempt = 0;

    while (Date.now() - startTime < OLLAMA_READY_TIMEOUT) {
      attempt++;
      try {
        const response = await axios.get(`${LLM_SERVICE_URL}/api/tags`, { timeout: 5000 });

        if (response.status === 200) {
          isOllamaReady = true;
          const modelCount = (response.data.models || []).length;
          logger.info(
            `[OllamaReadiness] Ollama ready after ${attempt} attempts, ${modelCount} models available`
          );
          return true;
        }
      } catch (err) {
        const elapsed = Math.round((Date.now() - startTime) / 1000);
        logger.debug(
          `[OllamaReadiness] Attempt ${attempt} failed (${elapsed}s elapsed): ${err.message}`
        );
      }

      // Wait before next retry with exponential backoff (max 10s)
      const backoff = Math.min(
        OLLAMA_RETRY_INTERVAL * Math.pow(1.5, Math.min(attempt - 1, 5)),
        10000
      );
      await new Promise(resolve => {
        setTimeout(resolve, backoff);
      });
    }

    logger.warn(`[OllamaReadiness] Ollama not ready after ${OLLAMA_READY_TIMEOUT}ms timeout`);
    isOllamaReady = false;
    return false;
  }

  /**
   * Perform sync with Ollama
   */
  async performSync() {
    if (!this.modelService) {
      logger.warn('[OllamaReadiness] ModelService not available for sync');
      return { success: false, error: 'ModelService not initialized' };
    }

    try {
      const result = await this.modelService.syncWithOllama();
      if (result.success) {
        logger.debug(`[OllamaReadiness] Sync complete: ${result.ollamaModels?.length || 0} models`);
      }
      return result;
    } catch (err) {
      logger.error(`[OllamaReadiness] Sync error: ${err.message}`);
      return { success: false, error: err.message };
    }
  }

  /**
   * Start periodic sync
   */
  startPeriodicSync() {
    if (syncIntervalId) {
      clearInterval(syncIntervalId);
    }

    syncIntervalId = setInterval(async () => {
      await this.performSync();
    }, SYNC_INTERVAL);

    logger.info(`[OllamaReadiness] Periodic sync started (every ${SYNC_INTERVAL / 1000}s)`);
  }

  /**
   * Start adaptive unload checker (delegates to modelLifecycleService)
   */
  startUnloadChecker() {
    if (unloadCheckIntervalId) {
      clearInterval(unloadCheckIntervalId);
    }

    // Check every 30 seconds
    unloadCheckIntervalId = setInterval(async () => {
      await this.checkSmartUnload();
    }, 30000);

    logger.info('[OllamaReadiness] Adaptive unload checker started (every 30s)');
  }

  /**
   * Delegate unload checks to modelLifecycleService, und danach nachsehen, ob
   * Ollama von sich aus etwas entladen hat (Plan 023 D3, Nachtrag).
   */
  async checkSmartUnload() {
    if (vergleichLaeuft) {
      logger.debug('[OllamaReadiness] Unload-Prüfung läuft noch, dieser Takt entfällt');
      return;
    }
    vergleichLaeuft = true;
    try {
      await this._checkSmartUnload();
    } finally {
      vergleichLaeuft = false;
    }
  }

  async _checkSmartUnload() {
    // Einmal abfragen, zweimal benutzt: die Automatik entscheidet daraus, und
    // derselbe Stand dient als Vergleich mit dem vorigen Durchgang.
    const stand = await this._ladeStandVonOllama();
    const geladen = stand.models;
    const jetzt = new Set(geladen.map(m => m.name || m.model).filter(Boolean));
    const selbstEntladen = new Set();

    await modelLifecycleService.checkAndUnload({
      getLoadedModels: async () => geladen,
      modelUsageTracker,
      unloadModel: async (modelId, reason) => {
        // Erst merken, wenn es geklappt hat. Sonst faellt das Modell aus dem
        // Vergleichsstand, obwohl es noch geladen ist, und eine spaetere
        // echte Entladung bliebe einen Takt lang unbemerkt.
        const geschafft = await this.unloadModelWithTracking(modelId, reason);
        if (geschafft) {
          selbstEntladen.add(modelId);
        }
        return geschafft;
      },
    });

    // Eine gescheiterte Abfrage sieht aus wie eine leere. Ohne diese
    // Unterscheidung buchte EIN Zeitueberschreiten gegen /api/ps jedes
    // geladene Modell als "wegen Ruhe entladen", obwohl nichts entladen wurde.
    // Auf einem Geraet, das gerade rechnet, ist das kein Gedankenspiel.
    if (!stand.erreichbar) {
      return;
    }

    for (const modelId of zuletztGeladen) {
      if (jetzt.has(modelId) || selbstEntladen.has(modelId)) {
        continue;
      }
      // Vier Wege fuehren zu einer eigenen Entladung, und nur einer davon
      // laeuft ueber `checkAndUnload`. Die anderen drei (Knopf im Dashboard,
      // Loeschen, Verdraengen fuer ein anderes Modell) merkt sich
      // `modelService.unloadModel` in der Ablage.
      if (warUnsereEntladung(modelId)) {
        continue;
      }
      await this._protokolliereFremdentladung(modelId);
    }

    // Was wir selbst entladen haben, ist beim naechsten Durchgang schon
    // gebucht und darf dort nicht ein zweites Mal als fremd gelten.
    for (const modelId of selbstEntladen) {
      jetzt.delete(modelId);
    }

    // Was jetzt geladen ist, kann keine offene Entladung mehr haben. Ein
    // liegengebliebener Eintrag verschluckte sonst ein spaeteres, echtes
    // Auslaufen desselben Modells.
    for (const modelId of jetzt) {
      vergissEntladung(modelId);
    }

    zuletztGeladen = jetzt;
  }

  /**
   * Eine Entladung buchen, die nicht von Arasul kam.
   *
   * Der Grund traegt bewusst das Praefix `auto_unload_`, damit die Anzeige ihn
   * ohne Sonderfall uebersetzt: fuer den Nutzer ist es dieselbe Sache, ein
   * Modell ist wegen Ruhe aus dem Speicher genommen worden. Wer es getan hat,
   * ist eine Frage der Innereien und steht in der Kennung.
   */
  async _protokolliereFremdentladung(modelId) {
    try {
      modelUsageTracker.delete(modelId);
      await database.query(
        `INSERT INTO llm_model_switches (from_model, to_model, reason, switch_duration_ms)
         VALUES ($1, 'unloaded', 'auto_unload_ollama_keepalive', 0)`,
        [modelId]
      );
      logger.info(`[OllamaReadiness] Model ${modelId} was unloaded by Ollama itself (keep_alive)`);
    } catch (err) {
      logger.error(
        `[OllamaReadiness] Could not record Ollama unload of ${modelId}: ${err.message}`
      );
    }
  }

  /** Nur fuer Tests: den Vergleichsstand zuruecksetzen. */
  _vergleichsstandZuruecksetzen() {
    zuletztGeladen = new Set();
    vergleichLaeuft = false;
  }

  /**
   * Get all currently loaded models from Ollama /api/ps
   */
  async _getLoadedModelsFromOllama() {
    return (await this._ladeStandVonOllama()).models;
  }

  /**
   * Wie `_getLoadedModelsFromOllama`, sagt aber dazu, ob Ollama geantwortet
   * hat. Eine gescheiterte Abfrage und ein leerer Speicher sehen sonst gleich
   * aus, und fuer den Vergleich zweier Durchgaenge ist das der Unterschied
   * zwischen "nichts geladen" und "keine Ahnung".
   */
  async _ladeStandVonOllama() {
    try {
      const response = await axios.get(`${LLM_SERVICE_URL}/api/ps`, { timeout: 5000 });
      return { erreichbar: true, models: response.data?.models || [] };
    } catch (err) {
      logger.debug(`[OllamaReadiness] Could not query loaded models: ${err.message}`);
      return { erreichbar: false, models: [] };
    }
  }

  /**
   * Unload model and update tracking
   */
  async unloadModelWithTracking(modelId, reason) {
    try {
      // `unloadModel` wirft nicht, es meldet. Genau dieser Unterschied ist am
      // 21.08.2026 am Geraet aufgefallen: eine Antwort mit `success: false`
      // und der Meldung "wurde entladen" daneben. Wer hier nur auf einen
      // Fehlschlag horcht, buchte eine Entladung, die nicht stattgefunden hat.
      const ergebnis = await this.modelService.unloadModel(modelId);
      if (ergebnis && ergebnis.success === false) {
        logger.warn(
          `[OllamaReadiness] Unload attempt for ${modelId} failed: ${ergebnis.error || 'unbekannt'}`
        );
        return false;
      }
      modelUsageTracker.delete(modelId);

      // Log to database for monitoring (to_model = 'unloaded' since column is NOT NULL)
      await database.query(
        `INSERT INTO llm_model_switches (from_model, to_model, reason, switch_duration_ms)
         VALUES ($1, $2, $3, 0)`,
        [modelId, 'unloaded', `auto_unload_${reason}`]
      );

      logger.info(`[OllamaReadiness] Model ${modelId} unloaded (reason: ${reason})`);
      return true;
    } catch (err) {
      logger.error(`[OllamaReadiness] Failed to unload model ${modelId}: ${err.message}`);
      return false;
    }
  }

  /**
   * Track model usage (called when a request starts)
   * @param {string} requestId - Unique request identifier
   * @param {string} modelId - Model being used
   */
  trackRequestStart(requestId, modelId) {
    activeRequests.set(requestId, {
      modelId,
      startTime: Date.now(),
    });

    const usage = modelUsageTracker.get(modelId) || { lastUsed: new Date(), activeRequests: 0 };
    usage.activeRequests = (usage.activeRequests || 0) + 1;
    usage.lastUsed = new Date();
    modelUsageTracker.set(modelId, usage);

    logger.debug(`[OllamaReadiness] Request ${requestId} started for model ${modelId}`);
  }

  /**
   * Track model usage (called when a request ends)
   * @param {string} requestId - Unique request identifier
   */
  trackRequestEnd(requestId) {
    const request = activeRequests.get(requestId);
    if (request) {
      const usage = modelUsageTracker.get(request.modelId);
      if (usage) {
        usage.activeRequests = Math.max(0, (usage.activeRequests || 1) - 1);
        usage.lastUsed = new Date();
        modelUsageTracker.set(request.modelId, usage);
      }
      activeRequests.delete(requestId);

      const duration = Date.now() - request.startTime;
      logger.debug(`[OllamaReadiness] Request ${requestId} ended (${duration}ms)`);
    }
  }

  /**
   * Ensure model is loaded before request (auto-reload)
   * @param {string} modelId - Model to ensure is loaded
   * @returns {Promise<boolean>} - True if model is ready
   */
  async ensureModelLoaded(modelId) {
    if (!this.modelService) {
      logger.error('[OllamaReadiness] ModelService not initialized');
      return false;
    }

    try {
      const loadedModels = await this._getLoadedModelsFromOllama();

      // Get ollama_name for comparison
      const catalogResult = await database.query(
        `SELECT COALESCE(ollama_name, id) as effective_ollama_name
         FROM llm_model_catalog WHERE id = $1`,
        [modelId]
      );
      const ollamaName = catalogResult.rows[0]?.effective_ollama_name || modelId;

      // Check if model is among loaded models
      const isLoaded = loadedModels.some(m => (m.name || m.model) === ollamaName);
      if (isLoaded) {
        return true;
      }

      // Auto-reload the model
      logger.info(`[OllamaReadiness] Auto-loading model ${modelId} for incoming request`);
      const result = await this.modelService.activateModel(modelId, 'auto_reload');
      return result.success;
    } catch (err) {
      logger.error(`[OllamaReadiness] Failed to ensure model ${modelId} is loaded: ${err.message}`);
      return false;
    }
  }

  /**
   * Get the usage tracker map (for lifecycle service and API)
   */
  getModelUsageTracker() {
    return modelUsageTracker;
  }

  /**
   * Check if Ollama is ready
   */
  isReady() {
    return isOllamaReady;
  }

  /**
   * Get current status
   */
  async getStatus() {
    const lifecycleStatus = await modelLifecycleService.getLifecycleStatus();

    return {
      ollamaReady: isOllamaReady,
      syncIntervalMs: SYNC_INTERVAL,
      lifecycle: lifecycleStatus,
      trackedModels: Array.from(modelUsageTracker.entries()).map(([id, usage]) => ({
        modelId: id,
        lastUsed: usage.lastUsed,
        activeRequests: usage.activeRequests,
      })),
      activeRequestCount: activeRequests.size,
    };
  }

  /**
   * Quick health probe wrapped in the central circuit breaker (P3.4).
   * Returns instantly with `error: 'circuit-open'` after 3 consecutive
   * failures, so callers (e.g. /v1/chat/completions) don't pay the per-call
   * timeout while Ollama is known down. The breaker state is visible at
   * /api/health?detail=true.
   */
  async quickCheck(timeoutMs = 2000) {
    const axios = require('axios');
    const { circuitBreakers } = require('../../utils/retry');
    const startTime = Date.now();
    const breaker = circuitBreakers.get('ollama');
    try {
      const response = await breaker.execute(() =>
        axios.get(`${LLM_SERVICE_URL}/api/tags`, { timeout: timeoutMs })
      );
      const latencyMs = Date.now() - startTime;
      if (response.status === 200) {
        return { ready: true, latencyMs };
      }
      return { ready: false, latencyMs, error: `unexpected status ${response.status}` };
    } catch (err) {
      const latencyMs = Date.now() - startTime;
      if (err && err.code === 'CIRCUIT_OPEN') {
        return { ready: false, latencyMs, error: 'circuit-open' };
      }
      return { ready: false, latencyMs, error: err.code || err.message || 'unknown' };
    }
  }

  /**
   * Shutdown the service
   */
  shutdown() {
    if (syncIntervalId) {
      clearInterval(syncIntervalId);
      syncIntervalId = null;
    }
    if (unloadCheckIntervalId) {
      clearInterval(unloadCheckIntervalId);
      unloadCheckIntervalId = null;
    }
    logger.info('[OllamaReadiness] Service shutdown');
  }
}

// Create singleton instance
const instance = new OllamaReadinessService();

module.exports = instance;
