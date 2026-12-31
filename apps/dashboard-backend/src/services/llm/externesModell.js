/**
 * Der Aufruf eines externen, OpenAI-kompatiblen Modells (Phase D4, seit J67
 * fuer Flows UND Auftraege der Schnittstelle).
 *
 * Hier steht nur das WIE. OB ein Aufruf nach draussen geht, entscheidet
 * `modellWeg.js`; die eine Regel, an der die Zusage „kein stiller Wechsel nach
 * aussen" haengt, prueft dieses Modul trotzdem noch einmal: mit dem Zugang des
 * GERAETS geht nichts hinaus, solange lokale KI gewaehlt ist.
 *
 * FEHLER SIND SAETZE. Was der Anbieter oder ein Rechner im Haus antwortet
 * (Rumpf, Hostname, Fehlercode), geht ins Protokoll und nie an den Aufrufer:
 * die Adresse darf auf interne Dienste zeigen, und deren Antworten gehen
 * niemanden etwas an. Der Schluessel steht in keinem von beiden -- axios haengt
 * die Anfrage samt Koepfen an seinen Fehler, deshalb wird der nie weitergereicht.
 */

const axios = require('axios');
const logger = require('../../utils/logger');
const { ServiceUnavailableError } = require('../../utils/errors');
const { lokaleKiAn } = require('../../utils/bausteine');

/** Zeit fuer einen Aufruf samt Wiederholungen, wie fuer das lokale Modell. */
const FRIST_MS = parseInt(process.env.FLOW_LLM_AUFRUF_TIMEOUT_MS || '300000', 10);
/** 429 und 503 heissen „gleich noch einmal"; mehr als zweimal nicht. */
const WIEDERHOLUNGEN = 2;
/** Nennt der Anbieter eine laengere Pause, wartet niemand darauf. */
const PAUSE_HOECHSTENS_MS = 30000;
const ANTWORT_HOECHSTENS = 20 * 1024 * 1024;

const VORSILBE = '/9j/'; // Base64 von FF D8 FF: JPEG

/** Eine Nutzer-Nachricht mit Bildern, wie OpenAI sie traegt. */
function nachrichtMitBildern(text, bilder) {
  return {
    role: 'user',
    content: [
      { type: 'text', text },
      ...bilder.map(b => ({
        type: 'image_url',
        image_url: {
          url: `data:${b.startsWith(VORSILBE) ? 'image/jpeg' : 'image/png'};base64,${b}`,
        },
      })),
    ],
  };
}

/** Wie das Modell im Lauf und im Protokoll der Modellaufrufe heisst. */
function anzeigeName(zugang) {
  return `${zugang.anbieter}/${zugang.modell}`;
}

// --- Hoechstzahl gleichzeitiger Anfragen ------------------------------------
// Nur fuer den Zugang des Geraets: die GPU-Sperre gilt draussen nicht, und ohne
// Grenze liefe jede App zugleich in das 429 des Anbieters.
let laufend = 0;
const wartend = [];

function abgebrochen() {
  return new ServiceUnavailableError('Abgebrochen.');
}

function platzNehmen(grenze, signal) {
  if (signal?.aborted) {
    return Promise.reject(abgebrochen());
  }
  if (laufend < grenze) {
    laufend += 1;
    return Promise.resolve();
  }
  return new Promise((fertig, scheitert) => {
    const eintrag = {
      weiter: () => {
        signal?.removeEventListener('abort', eintrag.weg);
        fertig();
      },
      weg: () => {
        wartend.splice(wartend.indexOf(eintrag), 1);
        scheitert(abgebrochen());
      },
    };
    signal?.addEventListener('abort', eintrag.weg, { once: true });
    wartend.push(eintrag);
  });
}

function platzGeben() {
  const naechster = wartend.shift();
  if (naechster) {
    naechster.weiter(); // der Platz geht ueber, `laufend` bleibt
  } else {
    laufend -= 1;
  }
}

// --- Fehler -----------------------------------------------------------------

/**
 * Ein Satz mit zwei Schluessen: wer eine App benutzt, wendet sich an den
 * Administrator; der Administrator selbst liest auf der Seite KI-Zugang, was er
 * tun soll (`fuerAdmin`, gelesen in kiZugang.js).
 */
function mitRat(satz, fuerAlle, fuerAdmin) {
  const fehler = new ServiceUnavailableError(`${satz} ${fuerAlle}`);
  fehler.fuerAdmin = `${satz} ${fuerAdmin}`;
  return fehler;
}

function fehlerZuStatus(zugang, status) {
  const wer = `Der KI-Anbieter „${zugang.anbieter}"`;
  if (status === 401 || status === 403) {
    return mitRat(
      `${wer} weist den Schlüssel ab (HTTP ${status}).`,
      'Ein Administrator prüft den Zugang.',
      'Bitte den Schlüssel neu eintragen.'
    );
  }
  if (status === 404) {
    return mitRat(
      `${wer} kennt die Adresse oder das Modell „${zugang.modell}" nicht (HTTP 404).`,
      'Ein Administrator prüft den Zugang.',
      'Bitte Adresse und Modellnamen prüfen.'
    );
  }
  if (status === 429) {
    return new ServiceUnavailableError(
      `${wer} nimmt gerade keine weiteren Anfragen an (HTTP 429). Bitte später noch einmal versuchen.`
    );
  }
  if (status >= 500) {
    return new ServiceUnavailableError(
      `${wer} ist gerade gestört (HTTP ${status}). Bitte später noch einmal versuchen.`
    );
  }
  return new ServiceUnavailableError(
    `${wer} hat die Anfrage an das Modell „${zugang.modell}" abgewiesen (HTTP ${status}).`
  );
}

function istFrist(err) {
  return err.code === 'ECONNABORTED' || err.code === 'ETIMEDOUT';
}

function alsFehler(zugang, err, signal) {
  if (signal?.aborted) {
    return abgebrochen();
  }
  const status = err.response?.status;
  logger.warn(
    `Externes Modell ${anzeigeName(zugang)}: ${status ? `HTTP ${status}` : err.code || 'keine Antwort'}`
  );
  if (status) {
    return fehlerZuStatus(zugang, status);
  }
  return istFrist(err)
    ? zuLangsam(zugang)
    : mitRat(
        `Der KI-Anbieter „${zugang.anbieter}" ist nicht erreichbar.`,
        'Ein Administrator prüft die Adresse des Zugangs und die Internetverbindung.',
        'Bitte die Adresse und die Internetverbindung des Geräts prüfen.'
      );
}

function zuLangsam(zugang) {
  return new ServiceUnavailableError(
    `Der KI-Anbieter „${zugang.anbieter}" hat nicht innerhalb von ${Math.round(FRIST_MS / 1000)} Sekunden geantwortet.`
  );
}

/** Die Pause vor dem naechsten Versuch: was der Anbieter nennt, sonst 2 s, 4 s. */
function pauseVor(versuch, antwort) {
  const kopf = antwort?.headers?.['retry-after'];
  if (kopf != null && kopf !== '') {
    const sekunden = Number(kopf);
    const ms = Number.isFinite(sekunden) ? sekunden * 1000 : Date.parse(kopf) - Date.now();
    if (Number.isFinite(ms)) {
      return Math.max(0, ms);
    }
  }
  return 2000 * 2 ** versuch;
}

function warte(ms, signal) {
  return new Promise((fertig, scheitert) => {
    const weg = () => {
      clearTimeout(uhr);
      scheitert(abgebrochen());
    };
    const uhr = setTimeout(() => {
      signal?.removeEventListener('abort', weg);
      fertig();
    }, ms);
    signal?.addEventListener('abort', weg, { once: true });
  });
}

/**
 * JSON aus einer Zeichenkette, ohne zu werfen. Ein Modell, das seine Argumente
 * kaputt formatiert, soll eine Werkzeug-Fehlermeldung bekommen und keinen
 * abgebrochenen Lauf.
 */
function sicherGeparst(text) {
  try {
    const wert = JSON.parse(text);
    return wert && typeof wert === 'object' ? wert : {};
  } catch {
    logger.warn('Externes Modell: Werkzeug-Argumente sind kein JSON');
    return {};
  }
}

/** Die Antwort in der Form, die die Schleife von Ollama kennt. */
function uebersetze(zugang, daten) {
  const wahl = daten?.choices?.[0]?.message;
  if (!wahl || typeof wahl !== 'object') {
    logger.warn(`Externes Modell ${anzeigeName(zugang)}: Antwort ohne choices[0].message`);
    throw mitRat(
      `Der KI-Anbieter „${zugang.anbieter}" hat unlesbar geantwortet.`,
      'Ein Administrator prüft, ob die Adresse OpenAI-kompatibel ist.',
      'Bitte prüfen, ob die Adresse OpenAI-kompatibel ist.'
    );
  }
  const aufrufe = Array.isArray(wahl.tool_calls) ? wahl.tool_calls : [];
  return {
    content: typeof wahl.content === 'string' ? wahl.content : '',
    // `roh` ist die Antwort des Anbieters, unveraendert. Die Schleife schickt
    // sie WORTGLEICH als Assistenten-Zug zurueck: OpenAI verlangt an einem
    // `tool_calls` eine `id`, `type: 'function'` und Argumente als
    // ZEICHENKETTE. Uebersetzt wird nur, was die SCHLEIFE liest.
    roh: wahl,
    ...(aufrufe.length > 0
      ? {
          tool_calls: aufrufe.map(a => ({
            id: a.id,
            function: {
              name: a.function?.name,
              arguments:
                typeof a.function?.arguments === 'string'
                  ? sicherGeparst(a.function.arguments)
                  : a.function?.arguments || {},
            },
          })),
        }
      : {}),
  };
}

async function sende({ zugang, koerper, signal }) {
  const koepfe = { 'content-type': 'application/json' };
  if (zugang.schluessel) {
    koepfe.authorization = `Bearer ${zugang.schluessel}`;
  }
  const ende = Date.now() + FRIST_MS;
  for (let versuch = 0; ; versuch++) {
    const rest = ende - Date.now();
    if (rest <= 0) {
      throw zuLangsam(zugang);
    }
    try {
      // `/chat/completions` und nicht `/v1/chat/completions`: die Basis-Adresse
      // enthaelt das Versionsstueck. Keiner Umleitung folgen: sie truege den
      // Inhalt an eine Adresse, die niemand eingetragen hat.
      const antwort = await axios.post(`${zugang.basisUrl}/chat/completions`, koerper, {
        headers: koepfe,
        timeout: rest,
        maxRedirects: 0,
        maxContentLength: ANTWORT_HOECHSTENS,
        ...(signal ? { signal } : {}),
      });
      return antwort.data;
    } catch (err) {
      // Nur 429 und 503: dort hat der Anbieter nichts gerechnet. Nach einer
      // Frist oder einem Abriss waere eine Wiederholung ein zweites Mal bezahlt.
      const status = err.response?.status;
      const pause = pauseVor(versuch, err.response);
      if (
        (status !== 429 && status !== 503) ||
        signal?.aborted ||
        versuch >= WIEDERHOLUNGEN ||
        pause > PAUSE_HOECHSTENS_MS ||
        Date.now() + pause >= ende
      ) {
        throw alsFehler(zugang, err, signal);
      }
      await warte(pause, signal);
    }
  }
}

/**
 * Ein externes Modell fragen.
 *
 * @param {object} p
 * @param {{quelle?: 'geraet'|'flow', anbieter:string, modell:string, basisUrl:string,
 *   schluessel:string|null, gleichzeitig?:number}} p.zugang
 * @param {object[]} p.messages im OpenAI-Format
 * @param {object[]} [p.tools]
 * @param {number} [p.temperature]
 * @param {number} [p.maxTokens]
 * @param {AbortSignal} [p.signal]
 * @param {() => Promise<void>|void} [p.onStart] sobald ein Platz frei ist
 * @returns {Promise<object>} das `message`-Objekt, in Ollama-Form, mit `roh`
 */
async function frage({ zugang, messages, tools, temperature, maxTokens, signal, onStart }) {
  const vomGeraet = zugang.quelle === 'geraet';
  if (vomGeraet && lokaleKiAn()) {
    throw new ServiceUnavailableError(
      'Auf diesem Gerät ist lokale KI gewählt. Der externe Zugang wird dann nicht benutzt.'
    );
  }
  const koerper = {
    model: zugang.modell,
    messages,
    stream: false,
    ...(tools?.length > 0 ? { tools } : {}),
    ...(temperature != null ? { temperature } : {}),
    ...(maxTokens != null ? { max_tokens: maxTokens } : {}),
  };
  if (vomGeraet) {
    await platzNehmen(zugang.gleichzeitig || 1, signal);
  }
  try {
    await onStart?.();
    return uebersetze(zugang, await sende({ zugang, koerper, signal }));
  } finally {
    if (vomGeraet) {
      platzGeben();
    }
  }
}

module.exports = { frage, nachrichtMitBildern, anzeigeName, FRIST_MS };
