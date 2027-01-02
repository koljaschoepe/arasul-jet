/**
 * Was die Hilfe aus den Protokollen der Dienste erfaehrt, ohne eine Zeile davon
 * zu sehen (J85).
 *
 * In einer Protokollzeile steht alles Moegliche: der Anmeldename, der Titel
 * eines Vertrags, eine Abfrage samt Werten. Der Export zaehlt deshalb nur, was er
 * wiedererkennt, und gibt den festen Text der Tafel aus, nie die Zeile:
 *
 *   KENNZEICHEN  bekannte Ursachen, gleich welcher Dienst sie schreibt
 *   Meldungen    die Warnungen und Fehler, die im Quelltext dieses Backends
 *                stehen. Aus `Flow "${name}" scheitert` wird
 *                `Flow "…" scheitert`, mit Datei und Zeile
 */

const fs = require('fs');
const path = require('path');

const KENNZEICHEN = [
  ['Speicherplatz voll', /no space left on device|ENOSPC|disk quota exceeded/i],
  ['Arbeitsspeicher reicht nicht', /out of memory|cannot allocate memory|ENOMEM|oom-?kill/i],
  ['Datenträger nur lesbar', /read-only file system|EROFS/i],
  ['Fehler beim Lesen oder Schreiben des Datenträgers', /input\/output error|\bEIO\b/i],
  ['Verbindung abgelehnt', /ECONNREFUSED|connection refused/i],
  ['Verbindung abgebrochen', /ECONNRESET|connection reset|broken pipe|EPIPE|socket hang up/i],
  ['Zeit überschritten', /ETIMEDOUT|timed out|timeout|deadline exceeded/i],
  ['Name im Netz nicht gefunden', /ENOTFOUND|EAI_AGAIN|no such host|name resolution/i],
  ['Zugriff verweigert', /EACCES|EPERM|permission denied|operation not permitted/i],
  [
    'Zertifikat abgelehnt oder abgelaufen',
    /x509:|certificate (has expired|verify failed|is not)|bad certificate/i,
  ],
  ['Datenbank: Anmeldung abgelehnt', /password authentication failed/i],
  [
    'Datenbank: zu viele Verbindungen',
    /too many (clients|connections)|remaining connection slots/i,
  ],
  [
    'Datenbank: fährt hoch oder herunter',
    /the database system is (starting up|shutting down|in recovery)/i,
  ],
  ['Datenbank: gegenseitige Sperre', /deadlock detected/i],
  ['Datenbank: Regel verletzt', /violates (unique|foreign key|check|not-null|exclusion)/i],
  ['Datenbank: Tabelle oder Spalte fehlt', /(relation|column|function) .* does not exist/i],
  ['Datenbank: beschädigte Seite', /invalid page in block|could not read block|checksum/i],
  ['Grafikeinheit meldet Fehler', /cuda.*(error|fail|out of memory)|NvMap|NvRm.*(error|fail)|Xid/i],
  [
    'Programm abgestürzt',
    /segmentation fault|SIGSEGV|core dumped|unhandled ?rejection|uncaught ?exception|Traceback \(most recent/i,
  ],
];

const STUFE = [
  ['fehler', /\b(error|fatal|panic|critical|emerg)\b/i],
  ['warnungen', /\b(warn|warning)\b/i],
];

/** `{fehler, warnungen, kennzeichen: Map<fester Text, {anzahl, zuletzt}>}` */
function auswerten(zeilen) {
  const ergebnis = { fehler: 0, warnungen: 0, kennzeichen: new Map() };
  for (const { zeitpunkt, text } of zeilen) {
    const stufe = STUFE.find(([, muster]) => muster.test(text));
    if (stufe) {
      ergebnis[stufe[0]] += 1;
    }
    // „timeout=30" beim Start ist keine Stoerung.
    if (!stufe && /\b(info|debug)\b/i.test(text)) {
      continue;
    }
    for (const [name, muster] of KENNZEICHEN) {
      if (muster.test(text)) {
        zaehle(ergebnis.kennzeichen, name, zeitpunkt);
      }
    }
  }
  return ergebnis;
}

function zaehle(tafel, schluessel, zeitpunkt) {
  const bisher = tafel.get(schluessel);
  tafel.set(schluessel, { anzahl: (bisher?.anzahl ?? 0) + 1, zuletzt: zeitpunkt });
}

// --- Die Meldungen dieses Backends -------------------------------------------------

const QUELLE = path.join(__dirname, '..', '..');
const AUFRUF = /logger\.(?:error|warn)\(\s*(?:`((?:[^`\\]|\\.)*)`|'((?:[^'\\\n]|\\.)*)')/g;
/** Wie viele feste Buchstaben eine Vorlage braucht, damit ein Treffer etwas heisst. */
const MINDESTENS = 10;

/** Die festen Stuecke einer Vorlage; `null`, wenn sie sich nicht sauber zerlegen laesst. */
function stuecke(vorlage) {
  const teile = [''];
  for (let i = 0; i < vorlage.length; i++) {
    if (vorlage.startsWith('${', i)) {
      let tiefe = 1;
      i += 2;
      while (i < vorlage.length && tiefe > 0) {
        tiefe += { '{': 1, '}': -1 }[vorlage[i]] ?? 0;
        i++;
      }
      if (tiefe > 0) {
        return null;
      }
      i--;
      teile.push('');
    } else if (vorlage[i] === '\\') {
      return null;
    } else {
      teile[teile.length - 1] += vorlage[i];
    }
  }
  return teile;
}

function vorlagenAus(quelltext, datei) {
  const vorlagen = [];
  for (const treffer of quelltext.matchAll(AUFRUF)) {
    const teile = stuecke(treffer[1] ?? treffer[2]);
    const fest = teile ? teile.join('').replace(/[^\p{L}]/gu, '').length : 0;
    if (fest >= MINDESTENS) {
      const nummer = quelltext.slice(0, treffer.index).split('\n').length;
      vorlagen.push({ teile, fest, text: `${datei}:${nummer} „${teile.join('…')}“` });
    }
  }
  return vorlagen;
}

let gelesen = null;
/** Alle Vorlagen, die laengste zuerst: sie sagt am meisten. */
function vorlagen() {
  if (!gelesen) {
    gelesen = fs
      .readdirSync(QUELLE, { recursive: true })
      .filter(datei => datei.endsWith('.js'))
      .flatMap(datei => vorlagenAus(fs.readFileSync(path.join(QUELLE, datei), 'utf8'), datei))
      .sort((a, b) => b.fest - a.fest);
  }
  return gelesen;
}

function passt(teile, text) {
  if (!text.startsWith(teile[0])) {
    return false;
  }
  let ab = teile[0].length;
  for (const teil of teile.slice(1)) {
    const ort = text.indexOf(teil, ab);
    if (ort < 0) {
      return false;
    }
    ab = ort + teil.length;
  }
  return true;
}

/** Warnungen und Fehler des Backends, als Vorlage: `Map<fester Text, {anzahl, zuletzt}>`. */
function meldungen(zeilen) {
  const tafel = new Map();
  for (const { zeitpunkt, text } of zeilen) {
    const meldung = /\[dashboard-backend\] (?:error|warn): (.*)$/.exec(text);
    const vorlage = meldung && vorlagen().find(v => passt(v.teile, meldung[1]));
    if (vorlage) {
      zaehle(tafel, vorlage.text, zeitpunkt);
    }
  }
  return tafel;
}

/** Was `auswerten` und `meldungen` nennen duerfen: nur Text aus dem Quelltext. */
const kennzeichenTexte = () => KENNZEICHEN.map(([name]) => name);
const meldungsTexte = () => vorlagen().map(v => v.text);

module.exports = { auswerten, meldungen, vorlagenAus, kennzeichenTexte, meldungsTexte };
