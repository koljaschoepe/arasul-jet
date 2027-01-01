/**
 * Die Proben-App der Abnahme „Arten" (M5, 04.10.2026).
 *
 * Ein Messgeraet und keine Vorlage. Sie startet einen ihrer Flows (`texte`,
 * `beleg`, `nur-autonom`, `rollenmodell`, `freigabe`, `gemischt`) mit dem Menschen aus X-Arasul-User als Einreicher.
 *
 *   POST /starten?flow=<name>&datum=<text>&unsicher=<text>  startet, antwortet { lauf }
 *   GET  /lauf?lauf=<id>          { status, freigabe, hinweise, ergebnis, fehler } aus dem Geraet
 *   POST /v1/chat/completions     ein FESTES Modell (seit 04.10.2026)
 *   GET  /zaehler                 { aufrufe }: wie oft dieses Modell gefragt wurde (J77)
 *   POST /stellen?anbieter=weg|da&modell=da|fehlt   der Anbieter faellt aus; die
 *                                 lokale KI (`/api/chat` wie bei Ollama) hat ihr Modell oder nicht
 *
 * WARUM EIN FESTES MODELL. Die Abnahme liess bis zum 04.10.2026 das echte
 * Modell ein JSON wiedergeben, und es gab es nicht jedes Mal gleich wieder
 * (zweimal 42 von 43, mit verschiedenen roten Pruefungen). Gemessen werden die
 * Arten, nicht das Modell: die Abnahme stellt `texte` und `beleg` ueber den
 * Weg des Administrators auf ein externes Modell um, und das ist diese Route.
 * Sie antwortet, was im Auftrag zwischen `<<<` und `>>>` steht; ohne Marke
 * (die Synthese am Ende) die Ergebnisse der Schritte. Seit J67 dazu: `<<<HTTP
 * 500>>>` antwortet mit diesem Status, und `#BILDER#` wird zur Zahl der Bilder,
 * die wirklich angekommen sind. Der Weg durch das Geraet
 * (Rolle, Vertrag, Erkennung, Freigabe) bleibt der echte.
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

function lies(anfrage) {
  return new Promise(fertig => {
    let text = '';
    anfrage.setEncoding('utf8');
    anfrage.on('data', stueck => {
      text += stueck;
    });
    anfrage.on('end', () => fertig(text));
    anfrage.on('error', () => fertig(''));
  });
}

// Was der Anbieter sah, und wie es um ihn und die lokale KI steht (J77).
let aufrufe = 0;
let anbieterDa = true;
let modellDa = false;

/** Die feste Antwort auf den letzten Auftrag (siehe Kopf). */
function festeAntwort(nachrichten) {
  const inhalt = (Array.isArray(nachrichten) ? nachrichten : [])
    .filter(n => n && n.role === 'user')
    .map(n => n.content)
    .pop();
  // Ein Auftrag mit Bildern ist eine Liste aus Text- und Bildteilen.
  const teile = Array.isArray(inhalt) ? inhalt : [{ type: 'text', text: String(inhalt || '') }];
  const letzter = teile
    .filter(t => t.type === 'text')
    .map(t => t.text)
    .join('\n');
  const bilder = teile.filter(t => /^data:image\/[a-z]+;base64,./.test(t.image_url?.url || ''));
  const treffer = /<<<([\s\S]*?)>>>/.exec(letzter);
  if (treffer) {
    return treffer[1].trim().replaceAll('#BILDER#', String(bilder.length));
  }
  const schritte = letzter.split('--- Ergebnisse der Schritte (in Reihenfolge) ---')[1];
  return schritte ? schritte.trim().replace(/\s*\n\s*/g, ' ') : 'Fertig.';
}

const ARGUMENTE = {
  texte: p => ({ thema: p.get('thema') || 'Wartung' }),
  beleg: p => ({ datum: p.get('datum') || '', unsicher: p.get('unsicher') || '' }),
  'nur-autonom': () => ({}),
  freigabe: () => ({}),
  gemischt: () => ({}),
  rollenmodell: p => ({ pruefung: p.get('pruefung') || '{"stimmt": "ja"}' }),
};

function sende(antwort, code, inhalt) {
  antwort.statusCode = code;
  antwort.end(JSON.stringify(inhalt));
}

const server = http.createServer(async (anfrage, antwort) => {
  antwort.setHeader('content-type', 'application/json; charset=utf-8');
  const url = new URL(anfrage.url, 'http://app');
  const pfad = url.pathname;

  if (pfad === '/gesund') {
    sende(antwort, 200, { ok: true, version: VERSION });
    return;
  }

  if (pfad === '/zaehler') {
    sende(antwort, 200, { aufrufe });
    return;
  }

  if (pfad === '/stellen' && anfrage.method === 'POST') {
    anbieterDa = url.searchParams.get('anbieter') !== 'weg';
    modellDa = url.searchParams.get('modell') === 'da';
    sende(antwort, 200, { anbieterDa, modellDa });
    return;
  }

  // Die lokale KI, wie Ollama sie spricht: ein fehlendes Modell ist dort ein 404.
  if (pfad === '/api/tags' || pfad === '/api/ps') {
    sende(antwort, 200, { models: [] });
    return;
  }
  if (pfad === '/api/chat' && anfrage.method === 'POST') {
    const { model, messages } = JSON.parse((await lies(anfrage)) || '{}');
    if (!modellDa) {
      sende(antwort, 404, { error: `model '${model}' not found` });
      return;
    }
    // Der Satz zum Schluss nennt, wer ihn schrieb; eine Rolle bekommt ihr JSON nackt.
    const fest = festeAntwort(messages);
    const content = messages?.some(n => /<<<[\s\S]*?>>>/.test(String(n?.content || '')))
      ? fest
      : `Satz vom Modell: ${fest}`;
    sende(antwort, 200, { model, message: { role: 'assistant', content }, done: true });
    return;
  }

  if (pfad === '/v1/chat/completions' && anfrage.method === 'POST') {
    aufrufe += 1;
    if (!anbieterDa) {
      await lies(anfrage);
      sende(antwort, 503, { error: { message: 'Probe: der Anbieter ist gestoert' } });
      return;
    }
    let leib = {};
    try {
      leib = JSON.parse(await lies(anfrage));
    } catch {
      leib = {};
    }
    const inhalt = festeAntwort(leib.messages);
    const status = /^HTTP (\d{3})$/.exec(inhalt);
    if (status) {
      sende(antwort, Number(status[1]), { error: { message: 'Probe: absichtlich gescheitert' } });
      return;
    }
    sende(antwort, 200, {
      id: 'probe-fest',
      object: 'chat.completion',
      model: leib.model || 'fest',
      choices: [
        {
          index: 0,
          message: { role: 'assistant', content: inhalt },
          finish_reason: 'stop',
        },
      ],
    });
    return;
  }

  if (pfad === '/starten' && anfrage.method === 'POST') {
    const flow = url.searchParams.get('flow') || '';
    if (!ARGUMENTE[flow]) {
      sende(antwort, 400, { fehler: `Kein Flow ${flow}` });
      return;
    }
    const einreicher = ausUtf8(anfrage.headers['x-arasul-user']);
    const { code, rumpf } = await ruf('POST', `/flows/${flow}/run`, {
      args: ARGUMENTE[flow](url.searchParams),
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
      freigabe: rumpf?.freigabe ?? null,
      hinweise: rumpf?.hinweise ?? null,
      ergebnis: rumpf?.result ?? null,
      fehler: rumpf?.error ?? null,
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
