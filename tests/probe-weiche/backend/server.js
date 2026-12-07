/**
 * Die Proben-App der Abnahme „Weiche und Entscheider je Stufe" (J64, 06.12.2026).
 *
 * Ein Messgeraet und keine Vorlage. Sie bildet den Ablauf aus Fremdtest 11
 * (Dentallabor) ohne eigenen Code fuer die Regeln ab: der Flow `reklamation`
 * fragt an einer Weiche „Labor oder Praxis", und je nach Ausgang startet die
 * App den Folge-Flow `labor` (dort zeichnet der Inhaber) oder `praxis`. Wer
 * eine Stufe entscheidet, sagt sie nicht und kann sie nicht sagen; das setzt
 * der Administrator je Stufe.
 *
 *   POST /einreichen?nummer=<nr>  startet `reklamation` mit dem Menschen aus
 *                                 X-Arasul-User als Einreicher, { lauf }
 *   GET  /lauf?lauf=<id>          { status, ausgang, ausgang_begruendung, freigabe } aus dem Geraet
 *   POST /weiter?lauf=<id>        liest den Ausgang am Lauf und startet je
 *                                 Ausgang den Folge-Flow, { ausgang, flow, lauf }
 *
 * Die Pfade sieht sie OHNE `/apps/<id>/api`; Traefik schneidet ab.
 */

const http = require('http');

const PORT = Number(process.env.PORT || 8080);
const VERSION = process.env.PROBE_VERSION || '?';
const API_URL = process.env.ARASUL_API_URL || '';
const API_SCHLUESSEL = process.env.ARASUL_API_SCHLUESSEL || '';

function ausUtf8(wert) {
  return wert ? Buffer.from(wert, 'latin1').toString('utf8') : null;
}

function ruf(verb, pfad, leib) {
  return new Promise(fertig => {
    if (!API_URL || !API_SCHLUESSEL) {
      fertig({ code: null, rumpf: null });
      return;
    }
    const daten = leib ? JSON.stringify(leib) : null;
    const anfrage = http.request(
      `${API_URL}${pfad}`,
      {
        method: verb,
        timeout: 30000,
        headers: {
          'x-api-key': API_SCHLUESSEL,
          ...(daten
            ? { 'content-type': 'application/json', 'content-length': Buffer.byteLength(daten) }
            : {}),
        },
      },
      antwort => {
        let text = '';
        antwort.setEncoding('utf8');
        antwort.on('data', stueck => {
          text += stueck;
        });
        antwort.on('end', () => {
          let rumpf = null;
          try {
            rumpf = JSON.parse(text);
          } catch {
            rumpf = null;
          }
          fertig({ code: antwort.statusCode, rumpf });
        });
      }
    );
    anfrage.on('timeout', () => anfrage.destroy());
    anfrage.on('error', () => fertig({ code: 0, rumpf: null }));
    if (daten) {
      anfrage.write(daten);
    }
    anfrage.end();
  });
}

function sende(antwort, code, inhalt) {
  antwort.statusCode = code;
  antwort.end(JSON.stringify(inhalt));
}

/** Je Ausgang der Weiche der Folge-Flow. Das ist die ganze Logik der App. */
const FOLGE = { labor: 'labor', praxis: 'praxis' };

const server = http.createServer(async (anfrage, antwort) => {
  antwort.setHeader('content-type', 'application/json; charset=utf-8');
  const url = new URL(anfrage.url, 'http://app');
  const pfad = url.pathname;

  if (pfad === '/gesund') {
    sende(antwort, 200, { ok: true, version: VERSION });
    return;
  }

  if (pfad === '/einreichen' && anfrage.method === 'POST') {
    const einreicher = ausUtf8(anfrage.headers['x-arasul-user']);
    const { code, rumpf } = await ruf('POST', '/flows/reklamation/run', {
      args: { nummer: url.searchParams.get('nummer') || '12' },
      wait_for_result: false,
      ...(einreicher ? { einreicher } : {}),
    });
    sende(antwort, code || 502, {
      antwort: code,
      lauf: rumpf?.run_id ?? null,
      einreicher,
      fehler: rumpf?.error ?? null,
    });
    return;
  }

  if (pfad === '/lauf') {
    const lauf = url.searchParams.get('lauf') || '';
    const { code, rumpf } = await ruf('GET', `/flows/runs/${encodeURIComponent(lauf)}`);
    sende(antwort, code === 200 ? 200 : 502, {
      antwort: code,
      status: rumpf?.status ?? null,
      ausgang: rumpf?.ausgang ?? null,
      ausgang_begruendung: rumpf?.ausgang_begruendung ?? null,
      freigabe: rumpf?.freigabe ?? null,
    });
    return;
  }

  if (pfad === '/weiter' && anfrage.method === 'POST') {
    const lauf = url.searchParams.get('lauf') || '';
    const { code, rumpf } = await ruf('GET', `/flows/runs/${encodeURIComponent(lauf)}`);
    if (code !== 200) {
      sende(antwort, 502, { antwort: code, fehler: 'Lauf nicht lesbar' });
      return;
    }
    const ausgang = rumpf?.ausgang ?? null;
    const flow = ausgang ? FOLGE[ausgang] : null;
    if (!flow) {
      sende(antwort, 409, { ausgang, fehler: 'Noch kein Ausgang gewählt' });
      return;
    }
    // Die Nummer der Reklamation aus der Freigabe des Laufs: die App kennt sie
    // in Wirklichkeit aus ihrer Datenbank; hier steht sie im Titel.
    const { rumpf: liste } = await ruf('GET', `/freigaben?lauf=${encodeURIComponent(lauf)}`);
    const titel = liste?.freigaben?.[0]?.titel || '';
    const nummer = (titel.match(/Reklamation (\S+?),/) || [])[1] || '12';
    // Ohne Einreicher: den Folge-Flow startet die App, nicht ein Mensch.
    const start = await ruf('POST', `/flows/${flow}/run`, {
      args: { nummer },
      wait_for_result: false,
    });
    sende(antwort, start.code || 502, {
      ausgang,
      flow,
      lauf: start.rumpf?.run_id ?? null,
      fehler: start.rumpf?.error ?? null,
    });
    return;
  }

  sende(antwort, 404, { fehler: `Die Proben-App kennt ${pfad} nicht` });
});

server.listen(PORT, '0.0.0.0', () => {
  process.stdout.write(`Proben-App ${VERSION} hoert auf ${PORT}\n`);
});

for (const signal of ['SIGTERM', 'SIGINT']) {
  process.on(signal, () => server.close(() => process.exit(0)));
}
