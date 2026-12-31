/**
 * LLM Queue Service
 * Manages a FIFO queue for LLM requests to ensure sequential processing
 * Only ONE active stream at a time to prevent GPU memory overload
 *
 * Supports Dependency Injection for testing:
 *   const { createLLMQueueService } = require('./llmQueueService');
 *   const testService = createLLMQueueService({ database: mockDb, llmJobService: mockJobService });
 */

const EventEmitter = require('events');
const services = require('../../config/services');
const AsyncMutex = require('./AsyncMutex');
const { processChatJob, onJobComplete } = require('./llmJobProcessor');
const { abbruchMelden, abbruchFesthalten } = require('./abbruchGrund');
const { ServiceUnavailableError, InternalError } = require('../../utils/errors');
const { lokaleKiAn } = require('../../utils/bausteine');
const modellWeg = require('./modellWeg');
const externesModell = require('./externesModell');
const { buildSystemPromptExtern } = require('./systemPromptBuilder');

// Configuration from environment
const MODEL_BATCHING_ENABLED = process.env.MODEL_BATCHING_ENABLED !== 'false';
const DEFAULT_MAX_WAIT_SECONDS = parseInt(process.env.MODEL_MAX_WAIT_SECONDS || '120');
const MAX_QUEUE_SIZE = parseInt(process.env.LLM_MAX_QUEUE_SIZE || '20');
const MAX_JOB_SUBSCRIBERS = 500;

/**
 * Pause vor dem nächsten Versuch, nachdem `processNext` gescheitert ist.
 * Vorher stand dort `setImmediate`, also gar keine Pause: bleibt die Ursache
 * bestehen (Datenbank weg, Modell weg), dreht der Dienst mit voller Last im
 * Kreis, frisst auf dem Orin einen Kern und flutet das Protokoll. Beobachtet
 * am 20.08.2026 als Testlauf, der sich nicht beendete und dabei CPU verbrannte.
 * Erste Wiederholung nach einer Sekunde, dann Verdopplung bis 30 Sekunden.
 * @param {number} folge Anzahl der Fehlschläge hintereinander, beginnend bei 1
 * @returns {number} Wartezeit in Millisekunden
 */
function pauseNachFehler(folge) {
  const stufe = Math.max(1, folge);
  return Math.min(1000 * 2 ** (stufe - 1), 30000);
}

/**
 * Factory function to create LLMQueueService with injected dependencies
 * @param {Object} deps - Dependencies
 * @param {Object} deps.database - Database module
 * @param {Object} deps.logger - Logger module
 * @param {Object} deps.llmJobService - LLM Job Service
 * @param {Object} deps.modelService - Model Service
 * @param {Object} deps.axios - Axios HTTP client
 * @param {Object} deps.ollamaReadiness - Ollama Readiness Service (optional)
 * @returns {LLMQueueService} Service instance
 */
function createLLMQueueService(deps = {}) {
  const {
    database = require('../../database'),
    logger = require('../../utils/logger'),
    llmJobService = require('./llmJobService'),
    modelService = require('./modelService'),
    axios = require('axios'),
    waehleWeg = modellWeg.waehle,
    frageExtern = externesModell.frage,
    // Lazy-load ollamaReadiness to avoid circular dependency
    getOllamaReadiness = () => {
      try {
        return require('./ollamaReadiness');
      } catch (e) {
        return null;
      }
    },
  } = deps;

  const LLM_SERVICE_URL = services.llm.url;

  /**
   * Build the context object passed to extracted job processor functions.
   * Contains all dependencies and references they need.
   */
  function buildProcessorContext(service) {
    return {
      service,
      deps: { database, logger, llmJobService, modelService, axios, getOllamaReadiness },
      config: { LLM_SERVICE_URL },
    };
  }

  class LLMQueueService extends EventEmitter {
    constructor() {
      super();
      this.processingJobId = null;
      this.jobSubscribers = new Map(); // jobId -> Set of callbacks
      this.jobSubscriberTimestamps = new Map(); // jobId -> timestamp for cleanup
      this.initialized = false;
      this.subscriberCleanupInterval = null;
      this.timeoutInterval = null;
      // P2-004: Mutex for queue position protection during burst traffic
      this.enqueueMutex = new AsyncMutex();
    }

    /**
     * Start the service (call after construction)
     */
    start() {
      // Start subscriber cleanup interval (clean stale subscribers every 5 minutes)
      this.subscriberCleanupInterval = setInterval(
        () => this.cleanupStaleSubscribers(),
        5 * 60 * 1000
      );
      // Hausarbeit hält den Prozess nicht offen. Solange der Server läuft,
      // tickt sie weiter; im Testlauf endet der Prozess sonst nie (R30).
      this.subscriberCleanupInterval.unref?.();
    }

    /**
     * Clean up subscribers for jobs that are no longer active
     * Prevents memory leak from disconnected clients or failed jobs
     * BE5: Reduced max lifetime to 10min and always evict expired entries first
     */
    async cleanupStaleSubscribers() {
      const now = Date.now();
      const maxAge = 10 * 60 * 1000; // 10 minutes max subscriber lifetime (reduced from 30min)

      for (const [jobId, timestamp] of this.jobSubscriberTimestamps.entries()) {
        // Alt hier: bedingungslos verwerfen, "regardless of job status".
        if (now - timestamp > maxAge) {
          // Plan 023 E2: Ein LAUFENDER Job behaelt seine Zuhoerer.
          //
          // Das bedingungslose Verwerfen war genau der Grund, warum E2 seine
          // eigene Abnahme nicht erreichen konnte: ein Lauf ueber zehn Minuten
          // verlor seine Anzeige, waehrend er weiterlief. Kein Token kam mehr
          // an, der Browser sah nur noch Herzschlaege, und der Nutzer blickte
          // auf eine Antwort, die stehen blieb.
          //
          // Gegen ein Speicherleck schuetzen weiter zwei andere Dinge, die
          // beide keine Uhr brauchen: der Endstatus-Zweig darunter und die
          // harte Obergrenze am Ende der Methode.
          let laeuftNoch = false;
          try {
            const stand = await database.query(`SELECT status FROM llm_jobs WHERE id = $1`, [
              jobId,
            ]);
            laeuftNoch = ['pending', 'streaming'].includes(stand.rows[0]?.status);
          } catch {
            // Kein Stand ermittelbar: dann lieber aufraeumen als ein Leck.
            laeuftNoch = false;
          }
          if (laeuftNoch) {
            // Zeitstempel auffrischen, sonst faellt derselbe Job bei jedem
            // Aufraeumtakt erneut hierher und fragt die Datenbank.
            this.jobSubscriberTimestamps.set(jobId, now);
            logger.debug(
              `Job ${jobId} läuft noch (${Math.round((now - timestamp) / 1000)}s), Zuhörer bleiben`
            );
            continue;
          }
          this.jobSubscribers.delete(jobId);
          this.jobSubscriberTimestamps.delete(jobId);
          logger.debug(
            `Cleaned up stale subscribers for job ${jobId} (age: ${Math.round((now - timestamp) / 1000)}s)`
          );
          continue;
        }

        // For entries within maxAge, still clean up if job is finished
        try {
          const result = await database.query(`SELECT status FROM llm_jobs WHERE id = $1`, [jobId]);

          const job = result.rows[0];
          if (!job || ['completed', 'error', 'cancelled'].includes(job.status)) {
            this.jobSubscribers.delete(jobId);
            this.jobSubscriberTimestamps.delete(jobId);
            logger.debug(`Cleaned up finished job subscribers for job ${jobId}`);
          }
        } catch (err) {
          // On error, still clean up to prevent memory leak
          this.jobSubscribers.delete(jobId);
          this.jobSubscriberTimestamps.delete(jobId);
        }
      }

      // BE5: Hard cap enforcement - if still over limit after cleanup, evict oldest
      while (this.jobSubscribers.size > MAX_JOB_SUBSCRIBERS) {
        let oldestKey = null;
        let oldestTime = Infinity;
        for (const [jobId, timestamp] of this.jobSubscriberTimestamps.entries()) {
          if (timestamp < oldestTime) {
            oldestTime = timestamp;
            oldestKey = jobId;
          }
        }
        if (oldestKey) {
          this.jobSubscribers.delete(oldestKey);
          this.jobSubscriberTimestamps.delete(oldestKey);
          logger.warn(`Evicted oldest subscriber entry ${oldestKey} to enforce cap`);
        } else {
          break;
        }
      }
    }

    /**
     * Initialize the queue service
     * Called on backend startup
     */
    async initialize() {
      if (this.initialized) {
        return;
      }

      logger.info('LLM Queue Service: Initializing...');

      // 1. Auftraege ohne Prozess schliessen
      await llmJobService.cleanupStaleJobs();

      // Ohne lokale KI rechnet jeder Auftrag im Speicher des Prozesses, der ihn
      // annahm (J67). Was jetzt noch offen ist, gehoerte dem vorigen.
      if (!lokaleKiAn()) {
        await database.query(
          `UPDATE llm_jobs SET status = 'error', completed_at = NOW(),
                  error_message = 'Das Gerät startete neu, bevor die Antwort da war. Bitte noch einmal versuchen.'
            WHERE status IN ('pending', 'streaming')`
        );
      }

      // 2. Recalculate queue positions for pending jobs
      await database.query(`
                WITH ranked AS (
                    SELECT id, ROW_NUMBER() OVER (ORDER BY queued_at ASC) as new_pos
                    FROM llm_jobs
                    WHERE status = 'pending'
                )
                UPDATE llm_jobs j
                SET queue_position = r.new_pos
                FROM ranked r
                WHERE j.id = r.id
            `);

      // 3. Start processing if jobs in queue
      this.initialized = true;
      this.processNext();

      // 4. Start timeout checker
      this.startTimeoutChecker();

      logger.info('LLM Queue Service: Ready');
    }

    /**
     * Add a job to the queue
     * @param {number|null} userId - Besitzer des Auftrags (admin_users.id)
     * @param {string} jobType - 'chat'
     * @param {object} requestData - Original request parameters
     * @param {object} options - Optional: model, modelSequence, priority, maxWaitSeconds
     * @returns {Promise<{jobId: string, queuePosition: number, model: string}>}
     */
    async enqueue(userId, jobType, requestData, options = {}) {
      const {
        model = null,
        modelSequence = null,
        priority = 0,
        maxWaitSeconds = DEFAULT_MAX_WAIT_SECONDS,
      } = options;

      // Wohin (J67)? `null` heisst: an diesem Geraet, wie immer. Ein genanntes
      // Modell ist eines DIESES Geraets; nach draussen gilt das des Zugangs.
      const extern = await waehleWeg({ bild: requestData?.images?.length > 0 });

      // Resolve model: explicit > default
      const resolvedModel = extern
        ? externesModell.anzeigeName(extern)
        : model || (await modelService.getDefaultModel());

      // Validate model is available
      if (!resolvedModel) {
        throw new ServiceUnavailableError(
          'Kein LLM-Model verfügbar. Bitte laden Sie ein Model im Model Store herunter.'
        );
      }

      // Check if model exists in Ollama
      const isAvailable = extern || (await modelService.isModelAvailable(resolvedModel));
      if (!isAvailable) {
        throw new ServiceUnavailableError(
          `Model "${resolvedModel}" ist nicht in Ollama verfügbar. Bitte im Model Store synchronisieren oder erneut herunterladen.`
        );
      }

      // P2-004: Use mutex to prevent race conditions during burst traffic.
      // The queue-size check MUST run inside the lock together with the insert,
      // otherwise concurrent enqueues can all read the same pre-insert COUNT and
      // blow past MAX_QUEUE_SIZE.
      const { jobId, queuePosition } = await this.enqueueMutex.withLock(async () => {
        // Check queue size limit (atomic with the insert below)
        const queueCount = await database.query(
          `SELECT COUNT(*) as cnt FROM llm_jobs WHERE status = 'pending'`
        );
        if (parseInt(queueCount.rows[0].cnt) >= MAX_QUEUE_SIZE) {
          throw new ServiceUnavailableError(
            `Warteschlange ist voll (${MAX_QUEUE_SIZE} Jobs). Bitte warten Sie, bis aktuelle Anfragen abgeschlossen sind.`
          );
        }

        // Get next queue position (protected by mutex)
        const posResult = await database.query(`SELECT get_next_queue_position() as pos`);
        const queuePos = posResult.rows[0].pos;

        // Create job in database
        const { jobId: jId } = await llmJobService.createJob(userId, jobType, requestData);

        // Update with queue info and model data
        await database.query(
          `UPDATE llm_jobs
                     SET queue_position = $1, queued_at = NOW(), status = 'pending',
                         requested_model = $2, model_sequence = $3, max_wait_seconds = $4, priority = $5
                     WHERE id = $6`,
          [
            queuePos,
            resolvedModel.slice(0, 100),
            JSON.stringify(modelSequence),
            maxWaitSeconds,
            priority,
            jId,
          ]
        );

        // Nach außen die ECHTE Warteposition melden (1 = als Nächstes dran):
        // Anzahl wartender Jobs vor diesem + 1. `queuePos` (globale Sequenz)
        // bleibt intern das FIFO-Ordnungskriterium, ist aber als "Position"
        // irreführend (bei leerer Queue kam z. B. 71 heraus).
        return {
          jobId: jId,
          queuePosition: parseInt(queueCount.rows[0].cnt) + 1,
        };
      });

      logger.info(`Job ${jobId} enqueued for model ${resolvedModel} at position ${queuePosition}`);

      if (extern) {
        this.rechneExtern(jobId, requestData, extern);
      } else {
        // Start processing if queue was empty
        setImmediate(() => this.processNext());
      }

      return { jobId, queuePosition, model: resolvedModel };
    }

    /**
     * Einen Auftrag beim externen Zugang rechnen (J67), losgeloest.
     *
     * Neben der Ein-Platz-Warteschlange: die schuetzt die GPU dieses Geraets.
     * Wie viele zugleich hinausgehen, begrenzt `externesModell`. Der Zugang samt
     * Schluessel lebt nur in diesem Aufruf, nie in `llm_jobs`.
     */
    async rechneExtern(jobId, requestData, zugang) {
      const { messages, temperature, max_tokens: maxTokens, images } = requestData;
      const abbruch = new AbortController();
      // Sofort: so trifft ein Abbruch auch einen Auftrag, der noch wartet.
      llmJobService.registerStream(jobId, abbruch);
      try {
        const verlauf = [{ role: 'system', content: buildSystemPromptExtern() }, ...messages];
        if (images?.length > 0) {
          const letzte = verlauf.pop();
          verlauf.push(externesModell.nachrichtMitBildern(letzte.content, images));
        }
        const antwort = await frageExtern({
          zugang,
          messages: verlauf,
          temperature,
          maxTokens,
          signal: abbruch.signal,
          onStart: () =>
            database.query(
              `UPDATE llm_jobs SET status = 'streaming', started_at = NOW()
                WHERE id = $1 AND status = 'pending'`,
              [jobId]
            ),
        });
        if (abbruch.signal.aborted) {
          return;
        }
        await llmJobService.setJobContent(jobId, antwort.content);
        await llmJobService.completeJob(jobId);
        this.notifySubscribers(jobId, { type: 'response', token: antwort.content });
        this.notifySubscribers(jobId, { done: true, jobId });
      } catch (err) {
        if (abbruch.signal.aborted) {
          return; // `cancelJob` hat den Auftrag schon geschlossen
        }
        logger.error(`Auftrag ${jobId} beim externen Modell gescheitert: ${err.message}`);
        try {
          await llmJobService.errorJob(jobId, err.message);
        } catch (dbErr) {
          logger.error(`Auftrag ${jobId} nicht als Fehler verbucht: ${dbErr.message}`);
        }
        this.notifySubscribers(jobId, { type: 'error', error: err.message, done: true });
      }
    }

    /**
     * Subscribe to job updates
     * @param {string} jobId - Job UUID
     * @param {function} callback - Called with each event
     */
    subscribeToJob(jobId, callback) {
      // EVICTION-FIX: Evict subscriber with oldest timestamp (not insertion order)
      if (this.jobSubscribers.size >= MAX_JOB_SUBSCRIBERS && !this.jobSubscribers.has(jobId)) {
        let oldestKey = null;
        let oldestTime = Infinity;
        for (const [key, ts] of this.jobSubscriberTimestamps.entries()) {
          if (ts < oldestTime) {
            oldestTime = ts;
            oldestKey = key;
          }
        }
        if (oldestKey) {
          this.jobSubscribers.delete(oldestKey);
          this.jobSubscriberTimestamps.delete(oldestKey);
          logger.warn(
            `Job subscriber limit reached (${MAX_JOB_SUBSCRIBERS}), evicted oldest by timestamp: ${oldestKey}`
          );
        }
      }

      if (!this.jobSubscribers.has(jobId)) {
        this.jobSubscribers.set(jobId, new Set());
        this.jobSubscriberTimestamps.set(jobId, Date.now());
      }
      this.jobSubscribers.get(jobId).add(callback);

      // Return unsubscribe function
      return () => {
        const subscribers = this.jobSubscribers.get(jobId);
        if (subscribers) {
          subscribers.delete(callback);
          if (subscribers.size === 0) {
            this.jobSubscribers.delete(jobId);
            this.jobSubscriberTimestamps.delete(jobId);
          }
        }
      };
    }

    /**
     * Notify all subscribers of a job event
     */
    notifySubscribers(jobId, event) {
      const subscribers = this.jobSubscribers.get(jobId);
      if (subscribers) {
        for (const callback of subscribers) {
          try {
            callback(event);
          } catch (err) {
            logger.debug(`Error notifying subscriber for job ${jobId}: ${err.message}`);
          }
        }
      }
    }

    /**
     * Batch-notify subscribers for streaming tokens (response/thinking).
     * Collects tokens for 50ms then sends a single concatenated event.
     * Non-token events are forwarded immediately via notifySubscribers().
     */
    notifySubscribersBatched(jobId, event) {
      // Only batch token events; pass everything else through immediately
      if (event.type !== 'response' && event.type !== 'thinking') {
        return this.notifySubscribers(jobId, event);
      }

      if (!this._tokenBatch) {
        this._tokenBatch = new Map();
      }

      const key = `${jobId}:${event.type}`;
      const existing = this._tokenBatch.get(key);

      if (existing) {
        existing.tokens += event.token;
      } else {
        this._tokenBatch.set(key, { jobId, type: event.type, tokens: event.token });

        // Schedule flush after 50ms
        setTimeout(() => {
          const batch = this._tokenBatch.get(key);
          this._tokenBatch.delete(key);
          if (batch) {
            this.notifySubscribers(batch.jobId, {
              type: batch.type,
              token: batch.tokens,
            });
          }
        }, 50);
      }
    }

    /**
     * Process the next job in the queue
     * Uses smart model batching to minimize model switches
     */
    async processNext() {
      // Ohne lokale KI gibt es hier nichts zu rechnen (J67, `rechneExtern`).
      if (!lokaleKiAn()) {
        return;
      }
      if (this.processingJobId) {
        logger.debug(`Already processing job ${this.processingJobId}, skipping processNext`);
        return;
      }

      // Set a sentinel value immediately to prevent race condition between mutex release and setImmediate
      this.processingJobId = '__acquiring__';

      try {
        let nextJobInfo;
        let currentModel = null;

        // Get currently loaded model for batching decision
        if (MODEL_BATCHING_ENABLED) {
          const loadedModel = await modelService.getLoadedModel();
          currentModel = loadedModel?.model_id || null;

          // Use smart batching function
          const batchResult = await database.query('SELECT * FROM get_next_batched_job($1)', [
            currentModel,
          ]);

          if (batchResult.rows.length === 0 || !batchResult.rows[0].job_id) {
            logger.debug('No pending jobs in queue');
            this.processingJobId = null;
            return;
          }

          nextJobInfo = batchResult.rows[0];
        } else {
          // Fallback: simple FIFO without batching
          const result = await database.query(`
                        SELECT id as job_id, requested_model, false as should_switch, 'no_batching' as switch_reason
                        FROM llm_jobs
                        WHERE status = 'pending'
                        ORDER BY priority DESC, queue_position ASC
                        LIMIT 1
                    `);

          if (result.rows.length === 0) {
            logger.debug('No pending jobs in queue');
            this.processingJobId = null;
            return;
          }
          nextJobInfo = result.rows[0];
        }

        const { job_id: jobId, requested_model, should_switch, switch_reason } = nextJobInfo;

        // Get full job details
        const jobResult = await database.query('SELECT * FROM llm_jobs WHERE id = $1', [jobId]);

        if (jobResult.rows.length === 0) {
          logger.error(`Job ${jobId} not found`);
          this.processingJobId = null;
          return;
        }

        const job = jobResult.rows[0];

        this.processingJobId = job.id;

        // Model switch if needed - P2-006: With retry logic
        if (should_switch && requested_model && requested_model !== currentModel) {
          logger.info(
            `Switching model: ${currentModel || 'none'} -> ${requested_model} (reason: ${switch_reason})`
          );

          // Notify waiting clients about model switch
          this.emit('model:switching', {
            from: currentModel,
            to: requested_model,
            reason: switch_reason,
          });

          // Notify job subscribers to keep SSE alive during model loading
          this.notifySubscribers(jobId, {
            type: 'status',
            status: 'model_loading',
            message: `Modell "${requested_model}" wird geladen...`,
          });

          // Heartbeat: send periodic events to prevent frontend 90s timeout during model load
          const heartbeatInterval = setInterval(() => {
            this.notifySubscribers(jobId, {
              type: 'heartbeat',
              status: 'model_loading',
            });
          }, 15000); // Every 15 seconds
          // Ein Lebenszeichen darf den Prozess nicht offen halten. Bleibt der
          // Modellwechsel hängen, tickt es sonst endlos weiter; im Testlauf
          // endet der Prozess dann nie (R30, `enqueue()` in llmQueue.test.js).
          heartbeatInterval.unref?.();

          // P2-006: Retry logic for transient failures
          const MAX_SWITCH_RETRIES = 2;
          const RETRY_DELAY_MS = 5000;
          let switchSuccess = false;
          let lastError = null;

          for (let attempt = 1; attempt <= MAX_SWITCH_RETRIES; attempt++) {
            try {
              await modelService.activateModel(requested_model, 'queue');
              clearInterval(heartbeatInterval);
              this.emit('model:switched', { model: requested_model });
              switchSuccess = true;
              break;
            } catch (switchError) {
              lastError = switchError;
              const errMsg = switchError.message.toLowerCase();

              // Don't retry on permanent errors (model not found, out of memory)
              const isPermanentError =
                errMsg.includes('nicht gefunden') ||
                errMsg.includes('not found') ||
                errMsg.includes('nicht genügend') ||
                errMsg.includes('speicher');

              if (isPermanentError || attempt === MAX_SWITCH_RETRIES) {
                // Final failure - don't retry
                clearInterval(heartbeatInterval);
                break;
              }

              // Transient error - retry after delay
              logger.warn(
                `[QUEUE] Model switch attempt ${attempt}/${MAX_SWITCH_RETRIES} failed: ${switchError.message}. Retrying in ${RETRY_DELAY_MS / 1000}s...`
              );
              this.notifySubscribers(jobId, {
                type: 'retry',
                message: `Modell-Wechsel fehlgeschlagen, Wiederholung ${attempt + 1}/${MAX_SWITCH_RETRIES}...`,
                attempt: attempt + 1,
                maxAttempts: MAX_SWITCH_RETRIES,
              });
              await new Promise(resolve => {
                setTimeout(resolve, RETRY_DELAY_MS);
              });
            }
          }

          if (!switchSuccess) {
            clearInterval(heartbeatInterval);
            // All retries failed - classify error for better UX
            let userMessage;
            const errMsg = lastError?.message?.toLowerCase() || '';

            if (errMsg.includes('nicht gefunden') || errMsg.includes('not found')) {
              userMessage = `Modell "${requested_model}" nicht verfügbar. Bitte im Model Store erneut herunterladen.`;
            } else if (
              errMsg.includes('timeout') ||
              errMsg.includes('econnrefused') ||
              errMsg.includes('nicht erreichbar')
            ) {
              userMessage = `LLM-Service nicht erreichbar. Bitte Systemstatus prüfen.`;
            } else if (errMsg.includes('nicht genügend') || errMsg.includes('speicher')) {
              userMessage =
                lastError?.message || `Nicht genügend Speicher für Modell "${requested_model}".`;
            } else {
              userMessage = `Modell-Wechsel fehlgeschlagen nach ${MAX_SWITCH_RETRIES} Versuchen: ${lastError?.message}`;
            }

            logger.error(
              `Failed to switch model after ${MAX_SWITCH_RETRIES} attempts: ${lastError?.message}`
            );
            await llmJobService.errorJob(jobId, userMessage);
            this.notifySubscribers(jobId, {
              error: userMessage,
              errorCode: 'MODEL_SWITCH_FAILED',
              done: true,
            });
            this.processingJobId = null;
            this.weiterNachFehler();
            return;
          }
        }

        logger.info(
          `Processing job ${job.id} (type: ${job.job_type}, model: ${requested_model || 'default'})`
        );

        // Update status to streaming
        await database.query(
          `UPDATE llm_jobs SET status = 'streaming', started_at = NOW()
                     WHERE id = $1`,
          [job.id]
        );

        // Track request start for smart unloading.
        const ollamaReadiness = getOllamaReadiness();
        if (ollamaReadiness) {
          ollamaReadiness.trackRequestStart(job.id, requested_model || currentModel);
        }

        // Update queue positions for remaining jobs
        await this.updateQueuePositions();

        // Broadcast queue update
        this.emit('queue:update');

        // Notify subscribers that job is starting
        this.notifySubscribers(job.id, {
          type: 'status',
          status: 'streaming',
          queuePosition: 0,
          model: requested_model,
        });

        // Build processor context for extracted functions
        const ctx = buildProcessorContext(this);

        // Process the job based on type
        if (job.job_type === 'chat') {
          await processChatJob(ctx, job);
        }
        // Erst hier ist die Fehlerfolge gebrochen, nicht schon beim Entnehmen
        // des Auftrags. Sonst wüchse die Pause nie über eine Sekunde hinaus,
        // wenn die Verarbeitung selbst scheitert und nicht die Abfrage davor.
        this.fehlerFolge = 0;
      } catch (error) {
        logger.error(`Error in processNext: ${error.message}`);
        if (this.processingJobId) {
          try {
            await llmJobService.errorJob(this.processingJobId, error.message);
            this.notifySubscribers(this.processingJobId, {
              type: 'error',
              error: error.message,
              done: true,
            });
          } catch (errJobError) {
            logger.error(
              `Failed to mark job ${this.processingJobId} as error: ${errJobError.message}`
            );
          }
        }
        this.processingJobId = null;
        this.weiterNachFehler();
      }
    }

    /**
     * Update queue positions after a job starts or completes
     * Also broadcasts position updates to all waiting subscribers
     */
    async updateQueuePositions() {
      // Update positions and get affected jobs
      const result = await database.query(`
                WITH ranked AS (
                    SELECT id, ROW_NUMBER() OVER (ORDER BY priority DESC, queued_at ASC) as new_pos
                    FROM llm_jobs
                    WHERE status = 'pending'
                )
                UPDATE llm_jobs j
                SET queue_position = r.new_pos
                FROM ranked r
                WHERE j.id = r.id
                RETURNING j.id, r.new_pos as queue_position
            `);

      // Broadcast position updates to all waiting jobs
      for (const row of result.rows) {
        this.notifySubscribers(row.id, {
          type: 'queue_position',
          queuePosition: row.queue_position,
          status: 'pending',
        });
      }
    }

    /**
     * Get current queue status
     */
    async getQueueStatus() {
      const result = await database.query(`
                SELECT j.id, j.user_id, j.job_type, j.status, j.queue_position,
                       j.queued_at, j.started_at, j.requested_model
                FROM llm_jobs j
                WHERE j.status IN ('pending', 'streaming')
                ORDER BY
                    CASE WHEN j.status = 'streaming' THEN 0 ELSE 1 END,
                    j.queue_position ASC
            `);

      const processing = result.rows.find(j => j.status === 'streaming') || null;
      const pending = result.rows.filter(j => j.status === 'pending');

      // Group pending by model for batching insight
      const pendingByModel = pending.reduce((acc, job) => {
        const model = job.requested_model || 'default';
        acc[model] = (acc[model] || 0) + 1;
        return acc;
      }, {});

      return {
        queue: result.rows,
        processing,
        pending_count: pending.length,
        pending_by_model: pendingByModel,
        timestamp: new Date().toISOString(),
      };
    }

    /**
     * Get detailed queue metrics (for monitoring burst traffic)
     */
    async getQueueMetrics() {
      const result = await database.query(`
                SELECT
                    COUNT(*) FILTER (WHERE status = 'pending') as pending_count,
                    COUNT(*) FILTER (WHERE status = 'streaming') as streaming_count,
                    COUNT(*) FILTER (WHERE status = 'completed' AND completed_at > NOW() - INTERVAL '1 minute') as completed_last_minute,
                    COUNT(*) FILTER (WHERE status = 'error' AND completed_at > NOW() - INTERVAL '1 minute') as errors_last_minute,
                    -- FILTER gehoert direkt hinter die Aggregatfunktion, der
                    -- Cast dahinter. Umgekehrt ist es ein Syntaxfehler, und der
                    -- traf die ganze Abfrage: GET /api/llm/queue/metrics gab auf
                    -- jedem Geraet HTTP 500 (am 23.08.2026 live nachgemessen).
                    (AVG(EXTRACT(EPOCH FROM (started_at - queued_at)))
                        FILTER (WHERE started_at IS NOT NULL AND queued_at IS NOT NULL))::INTEGER as avg_wait_seconds,
                    MAX(queue_position) FILTER (WHERE status = 'pending') as max_queue_position
                FROM llm_jobs
                WHERE queued_at > NOW() - INTERVAL '1 hour'
            `);

      const metrics = result.rows[0] || {};

      return {
        pending: parseInt(metrics.pending_count) || 0,
        streaming: parseInt(metrics.streaming_count) || 0,
        completed_per_minute: parseInt(metrics.completed_last_minute) || 0,
        errors_per_minute: parseInt(metrics.errors_last_minute) || 0,
        avg_wait_seconds: parseInt(metrics.avg_wait_seconds) || 0,
        queue_depth: parseInt(metrics.max_queue_position) || 0,
        is_processing: !!this.processingJobId,
        subscriber_count: this._getSubscriberCount(),
        timestamp: new Date().toISOString(),
      };
    }

    /**
     * Cancel a job
     */
    async cancelJob(jobId) {
      const job = await llmJobService.getJob(jobId);
      if (!job) {
        return false;
      }

      await llmJobService.cancelJob(jobId);

      // If this was the processing job, trigger next
      if (this.processingJobId === jobId) {
        this.onJobComplete(jobId);
      }

      // Notify subscribers
      const kennung = abbruchMelden({
        log: logger,
        jobId,
        grund: 'nutzer',
        quelle: 'llmQueueService.cancelJob',
        fehler: false,
      });
      await abbruchFesthalten({ database, log: logger, jobId, grund: 'nutzer', kennung });
      this.notifySubscribers(jobId, {
        type: 'cancelled',
        done: true,
        error: `Vom Nutzer gestoppt. Kennung ${kennung}.`,
      });

      return true;
    }

    /**
     * Called when a job completes (success, error, or cancel)
     * Delegates to the extracted onJobComplete function in llmJobProcessor.js
     */
    onJobComplete(jobId) {
      onJobComplete(buildProcessorContext(this), jobId);
    }

    /**
     * Prioritize a job (move to front of queue)
     */
    async prioritizeJob(jobId) {
      await database.query(
        `UPDATE llm_jobs SET priority = 1 WHERE id = $1 AND status = 'pending'`,
        [jobId]
      );
      await this.updateQueuePositions();
      this.emit('queue:update');
    }

    /**
     * Start periodic timeout checker
     */
    startTimeoutChecker() {
      // Wie beim Aufräumtakt: die Uhr darf den Prozess nicht am Leben halten.
      // `enqueue()` stößt diesen Prüfer im Hintergrund an, also auch dann noch,
      // wenn eine Testdatei ihre Aufräumarbeit längst hinter sich hat (R30).
      this.timeoutInterval = setInterval(async () => {
        try {
          // Abgelaufene Auftraege schliessen. Der Teiltext bleibt in
          // `llm_jobs.content` stehen, bis cleanup_old_llm_jobs() ihn wegraeumt.
          const timedOutCandidates = await database.query(`
                        SELECT j.id, j.status as old_status
                        FROM llm_jobs j
                        WHERE (
                          (j.status = 'pending' AND j.queued_at < NOW() - INTERVAL '30 minutes')
                          OR
                          (j.status = 'streaming' AND j.last_update_at < NOW() - INTERVAL '10 minutes')
                        )
                    `);

          // Agent-Läufe sind unbegrenzt (Nutzer-Entscheidung: Abbruch nur über
          // den Stop-Knopf) und haben lange stille Phasen (Plan/Subagenten/
          // Terminal) ohne Content-Updates. Ein in DIESEM Prozess registrierter
          // Stream lebt — nicht killen. Ebenso wartet ein 'pending'-Job hinter
          // einem aktiven Lauf legitim beliebig lange (GPU strikt seriell).
          const timedOutJobs = {
            rows: timedOutCandidates.rows.filter(row => {
              if (llmJobService.isStreamActive(row.id)) {
                return false;
              }
              if (row.old_status === 'pending' && this.processingJobId) {
                return false;
              }
              return true;
            }),
          };

          if (timedOutJobs.rows.length > 0) {
            logger.warn(`Found ${timedOutJobs.rows.length} timed-out jobs`);
            for (const row of timedOutJobs.rows) {
              await database.query(
                `UPDATE llm_jobs SET status = 'error',
                 error_message = CASE WHEN $2 = 'pending' THEN 'Job timed out in queue (30 minutes)'
                 ELSE 'Job timed out during streaming (10 minutes without update)' END,
                 completed_at = NOW() WHERE id = $1`,
                [row.id, row.old_status]
              );

              // Plan 023 E1: Grund und Kennung, und zwar auf Deutsch. Diese
              // beiden Saetze waren die einzigen Abbruchmeldungen des Produkts
              // in englischer Sprache, und sie erreichten den Nutzer.
              const grund =
                row.old_status === 'streaming' ? 'strom_zeitlimit' : 'warteschlange_zeitlimit';
              const kennung = abbruchMelden({
                log: logger,
                jobId: row.id,
                grund,
                quelle: 'llmQueueService.zeitlimitWaechter',
                detail:
                  row.old_status === 'streaming'
                    ? 'zehn Minuten ohne Aktualisierung, kein aktiver Strom in diesem Prozess'
                    : 'dreißig Minuten in der Warteschlange',
              });
              await abbruchFesthalten({
                database,
                log: logger,
                jobId: row.id,
                grund,
                kennung,
                detail: row.old_status,
              });
              this.notifySubscribers(row.id, {
                type: 'error',
                error:
                  grund === 'strom_zeitlimit'
                    ? `Der Lauf hat zehn Minuten lang nichts mehr geschrieben und wurde beendet. Kennung ${kennung}.`
                    : `Der Auftrag stand dreißig Minuten in der Warteschlange und wurde beendet. Kennung ${kennung}.`,
                done: true,
              });
              if (this.processingJobId === row.id) {
                this.processingJobId = null;
                setImmediate(() => this.processNext());
              }
            }
          }
        } catch (err) {
          logger.error(`Error in timeout checker: ${err.message}`);
        }
      }, 60000); // Check every minute
      this.timeoutInterval.unref?.();
    }

    /**
     * Reset internal state for testing
     * Only available in test environment
     */
    _resetForTesting() {
      if (process.env.NODE_ENV !== 'test') {
        throw new InternalError('_resetForTesting gibt es nur in der Testumgebung');
      }

      this.jobSubscribers.clear();
      this.jobSubscriberTimestamps.clear();
      this.processingJobId = null;
      this.initialized = false;

      // Clear intervals
      if (this.subscriberCleanupInterval) {
        clearInterval(this.subscriberCleanupInterval);
        this.subscriberCleanupInterval = null;
      }
      if (this.timeoutInterval) {
        clearInterval(this.timeoutInterval);
        this.timeoutInterval = null;
      }

      // Remove all event listeners
      this.removeAllListeners();
    }

    /**
     * Nach einem Fehlschlag mit wachsendem Abstand weitermachen. Zwei Stellen
     * enden im Fehler und stossen den naechsten Versuch an: der allgemeine
     * `catch` in `processNext` und der Abbruch nach einem gescheiterten
     * Modellwechsel. Beide gehen hier durch, sonst dreht die zweite weiter
     * ungebremst im Kreis, gerade bei einem dauerhaft fehlenden Modell.
     */
    weiterNachFehler() {
      this.fehlerFolge = (this.fehlerFolge || 0) + 1;
      const pause = setTimeout(() => this.processNext(), pauseNachFehler(this.fehlerFolge));
      pause.unref?.();
    }

    /**
     * Stop the service (cleanup intervals)
     */
    stop() {
      if (this.subscriberCleanupInterval) {
        clearInterval(this.subscriberCleanupInterval);
        this.subscriberCleanupInterval = null;
      }
      if (this.timeoutInterval) {
        clearInterval(this.timeoutInterval);
        this.timeoutInterval = null;
      }
    }

    /**
     * Get subscriber count (for testing)
     */
    _getSubscriberCount() {
      let total = 0;
      for (const subscribers of this.jobSubscribers.values()) {
        total += subscribers.size;
      }
      return total;
    }
  }

  const service = new LLMQueueService();
  // Auto-start for production (not for test instances)
  if (process.env.NODE_ENV !== 'test') {
    service.start();
  }
  return service;
}

// Create default singleton instance with real dependencies
const defaultInstance = createLLMQueueService();

// Export singleton for production use, factory for testing
module.exports = defaultInstance;
module.exports.createLLMQueueService = createLLMQueueService;
module.exports.pauseNachFehler = pauseNachFehler;
