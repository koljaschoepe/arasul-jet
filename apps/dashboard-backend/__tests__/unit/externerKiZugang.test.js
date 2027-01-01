/**
 * Der externe KI-Zugang des Geraets (J67).
 *
 * Gegen eine ECHTE HTTP-Attrappe, nicht gegen ein gemocktes axios: die Zusage
 * lautet „es geht kein Aufruf nach aussen", und die misst man daran, was beim
 * Anbieter ankommt. Die lokale KI ist eine zweite Attrappe, die sich abschalten
 * laesst. Kein echter Anbieter, keine Kosten.
 */

process.env.JWT_SECRET = 'nur-fuer-den-test-mit-genug-laenge-0123456789';
process.env.FLOW_LLM_AUFRUF_TIMEOUT_MS = '700';
process.env.LLM_SERVICE_HOST = '127.0.0.1';
process.env.LLM_SERVICE_PORT = '1'; // dort hoert niemand: die lokale KI ist ausgefallen

jest.mock('../../src/database', () => ({ query: jest.fn() }));
jest.mock('../../src/utils/logger', () => ({
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
  debug: jest.fn(),
}));

const http = require('http');
const db = require('../../src/database');
const logger = require('../../src/utils/logger');
const { encryptToken } = require('../../src/utils/tokenCrypto');
const modellWeg = require('../../src/services/llm/modellWeg');
const kiZugang = require('../../src/services/llm/kiZugang');
const externesModell = require('../../src/services/llm/externesModell');
const { bildmodellFuer } = require('../../src/services/llm/bildmodell');
const { createLLMQueueService } = require('../../src/services/llm/llmQueueService');
const { runFlow } = require('../../src/services/flows/runFlow');
const { runFlowLoop } = require('../../src/services/flows/toolLoop');
const { KiZugangBody } = require('../../src/schemas/kiZugang');

const SCHLUESSEL = 'sk-probe-geheim-1234';
const PROFILE_VORHER = process.env.COMPOSE_PROFILES;
const PNG = 'iVBORw0KGgoAAAANSUhEUg==';

let anbieter;
let adresse;
let anfragen;
let antworte;
let zeile;

const sagt = (res, content, code = 200, koepfe = {}) => {
  res.writeHead(code, { 'content-type': 'application/json', ...koepfe });
  res.end(JSON.stringify({ choices: [{ message: { role: 'assistant', content } }] }));
};
const ohneLokaleKi = () => (process.env.COMPOSE_PROFILES = '');
const mitLokalerKi = () => (process.env.COMPOSE_PROFILES = 'lokale-ki');

beforeAll(async () => {
  anbieter = http.createServer((req, res) => {
    let text = '';
    req.on('data', s => (text += s));
    req.on('end', () => {
      const anfrage = { url: req.url, koepfe: req.headers, leib: text ? JSON.parse(text) : null };
      anfragen.push(anfrage);
      antworte(res, anfrage);
    });
  });
  await new Promise(fertig => anbieter.listen(0, fertig));
  adresse = `http://127.0.0.1:${anbieter.address().port}/v1`;
});
afterAll(async () => {
  if (PROFILE_VORHER === undefined) {
    delete process.env.COMPOSE_PROFILES;
  } else {
    process.env.COMPOSE_PROFILES = PROFILE_VORHER;
  }
  anbieter.closeAllConnections();
  await new Promise(fertig => anbieter.close(fertig));
});
beforeEach(() => {
  jest.clearAllMocks();
  anfragen = [];
  antworte = res => sagt(res, 'Von draußen.');
  zeile = {
    name: 'Probe',
    basis_url: adresse,
    schluessel: encryptToken(SCHLUESSEL),
    modell_text: 'text-1',
    modell_bild: 'bild-1',
    gleichzeitig: 4,
  };
  db.query.mockImplementation(async sql => {
    if (/FROM public\.ki_zugang/.test(sql)) {
      return { rows: zeile ? [zeile] : [] };
    }
    return { rows: [], rowCount: 0 };
  });
  ohneLokaleKi();
});

/** Ein Lauf mit einer Rolle, die ein Modell des Geraets nennt. */
function lauf({ rollenModell = 'gemma4:e4b', extern = null } = {}) {
  const schritte = [];
  const ende = {};
  let naechste = 0;
  const store = {
    merkeKiWeg: jest.fn(async () => {}),
    createRun: async () => ({ id: 7 }),
    startStep: async s => {
      const neu = { id: ++naechste, status: 'laeuft', ...s };
      schritte.push(neu);
      return neu;
    },
    finishStep: async ({ stepId, output, status }) =>
      Object.assign(
        schritte.find(s => s.id === stepId),
        { output, status }
      ),
    bumpSteps: async () => 1,
    finishRun: async e => Object.assign(ende, e),
    getRun: async () => ({ id: 7, ...ende, steps: schritte }),
  };
  return runFlow(
    { flowName: 'beleg', args: {}, userId: 1 },
    {
      store,
      resolveModel: async () => 'lokal-standard',
      loadFlow: async () => ({
        systemPrompt: 'Fasse zusammen.',
        argumente: [],
        werkzeuge: ['subagent'],
        ordner: [],
        grenzen: { werkzeug_runden: 3, zeitlimit_s: 60, max_aufrufe: 10, max_tiefe: 2 },
        rollen: [
          {
            name: 'leser',
            prompt: 'Lies.',
            werkzeuge: [],
            modell: rollenModell,
            ergebnis: { felder: ['betrag'], max_zeichen: 2000 },
          },
        ],
        schritte: [{ name: 'lesen', typ: 'subagent', rolle: 'leser', auftrag: 'Lies den Beleg.' }],
        ...(extern ? { extern, modell: extern.modell } : {}),
      }),
    }
  );
}

/** Die Warteschlange mit Auftraegen im Speicher. */
function schlange({ lokal = {} } = {}) {
  const auftraege = new Map();
  const stroeme = new Map();
  const jobs = {
    createJob: async (_u, _t, daten) => {
      const jobId = `job-${auftraege.size + 1}`;
      auftraege.set(jobId, { status: 'pending', daten });
      return { jobId };
    },
    registerStream: (id, abbruch) => stroeme.set(id, abbruch),
    setJobContent: async (id, content) => Object.assign(auftraege.get(id), { content }),
    completeJob: async id => Object.assign(auftraege.get(id), { status: 'completed' }),
    errorJob: async (id, fehler) => Object.assign(auftraege.get(id), { status: 'error', fehler }),
    getJob: async id => auftraege.get(id),
    cancelJob: async id => {
      stroeme.get(id)?.abort();
      Object.assign(auftraege.get(id), { status: 'cancelled' });
    },
  };
  const datenbank = {
    query: jest.fn(async sql =>
      /COUNT\(\*\)/.test(sql)
        ? { rows: [{ cnt: '0' }] }
        : /get_next_queue_position/.test(sql)
          ? { rows: [{ pos: 1 }] }
          : { rows: [] }
    ),
  };
  const dienst = createLLMQueueService({
    database: datenbank,
    logger,
    llmJobService: jobs,
    modelService: {
      getDefaultModel: jest.fn(async () => 'lokal-standard'),
      isModelAvailable: jest.fn(async () => true),
      getLoadedModel: jest.fn(async () => null),
      ...lokal,
    },
  });
  const fertig = async id => {
    for (let i = 0; i < 200 && auftraege.get(id).status === 'pending'; i++) {
      await new Promise(r => setTimeout(r, 10));
    }
    return auftraege.get(id);
  };
  return { dienst, auftraege, datenbank, fertig };
}
const CHAT = {
  messages: [{ role: 'user', content: 'Was steht da?' }],
  temperature: 0.1,
  max_tokens: 50,
};

describe('Mit lokaler KI geht nichts nach draußen', () => {
  beforeEach(mitLokalerKi);

  it('die Entscheidung liest den Zugang des Geräts nicht einmal', async () => {
    expect(await modellWeg.waehle()).toBeNull();
    expect(await modellWeg.waehle({ bild: true })).toBeNull();
    expect(db.query).not.toHaveBeenCalled();
  });

  it('fällt sie aus, scheitert der Flow mit einem Satz, und beim Anbieter kommt nichts an', async () => {
    const r = await lauf();
    expect(r.status).toBe('fehler');
    expect(r.error).toBe('Die lokale KI an diesem Gerät ist gerade nicht erreichbar.');
    expect(JSON.stringify(r)).not.toMatch(/ECONNREFUSED|ENOTFOUND|127\.0\.0\.1/);
    expect(anfragen).toHaveLength(0);
  });

  it('ein Auftrag der Schnittstelle bleibt lokal, auch wenn das Modell fehlt', async () => {
    const { dienst } = schlange({ lokal: { isModelAvailable: async () => false } });
    await expect(dienst.enqueue(1, 'chat', CHAT)).rejects.toThrow(/nicht in Ollama/);
    const zweite = schlange();
    const { model } = await zweite.dienst.enqueue(1, 'chat', { ...CHAT, images: [PNG] });
    expect(model).toBe('lokal-standard');
    await new Promise(r => setTimeout(r, 50));
    expect(anfragen).toHaveLength(0);
  });

  it('selbst ein durchgereichter Zugang des Geräts wird nicht angewählt', async () => {
    const zugang = await kiZugang.fuerAufruf();
    await expect(externesModell.frage({ zugang, messages: [] })).rejects.toThrow(
      /lokale KI gewählt/
    );
    await expect(kiZugang.pruefe()).rejects.toThrow(/nicht geprüft/);
    expect(anfragen).toHaveLength(0);
  });

  it('die Einstellung am Flow gilt weiter, eine Rolle mit eigenem Modell bleibt lokal', async () => {
    const extern = { anbieter: 'Eigener', modell: 'm', basisUrl: adresse, schluessel: null };
    const r = await lauf({ extern });
    // Nur die Zusammenfassung ging hinaus, die Rolle versuchte es lokal.
    expect(anfragen).toHaveLength(1);
    expect(anfragen[0].leib.messages[0].content).toBe('Fasse zusammen.');
    expect(r.status).toBe('fertig');
  });
});

describe('Ohne lokale KI rechnet der Zugang des Geräts', () => {
  it.each([
    [401, 'Bitte den Schlüssel neu eintragen.'],
    [404, 'Bitte Adresse und Modellnamen prüfen.'],
  ])('HTTP %s: die Prüfung spricht den Administrator an, eine App nennt ihn', async (code, rat) => {
    antworte = res => {
      res.statusCode = code;
      res.end('{}');
    };
    const { ok, geprueft } = await kiZugang.pruefe();
    expect(ok).toBe(false);
    for (const g of geprueft) {
      expect(g.fehler).toContain(rat);
      expect(g.fehler).not.toContain('Ein Administrator');
    }
    const zugang = await kiZugang.fuerAufruf();
    await expect(externesModell.frage({ zugang, messages: [] })).rejects.toThrow(
      /Ein Administrator prüft den Zugang\.$/
    );
  });

  it('ein Flow läuft durch, auch die Rolle mit eigenem Modell', async () => {
    antworte = (res, a) =>
      sagt(
        res,
        a.leib.messages[0].content.startsWith('Lies') ? '{"betrag":"12,50"}' : 'Betrag 12,50'
      );
    const r = await lauf();
    expect(r.status).toBe('fertig');
    expect(r.result).toBe('Betrag 12,50');
    expect(anfragen.map(a => a.leib.model)).toEqual(['text-1', 'text-1']);
    expect(anfragen[0].url).toBe('/v1/chat/completions');
    expect(anfragen[0].koepfe.authorization).toBe(`Bearer ${SCHLUESSEL}`);
    expect(r.steps.find(s => s.kind === 'subagent').modell).toBe('text-1');
    expect(r.steps.some(s => s.kind === 'hinweis')).toBe(false);
    expect(JSON.stringify(r)).not.toContain(SCHLUESSEL);
  });

  it('scheitert nur die Rolle, ist der Lauf fertig und sagt es', async () => {
    antworte = (res, a) =>
      a.leib.messages[0].content.startsWith('Lies')
        ? sagt(res, '', 400)
        : sagt(res, 'Kein Betrag.');
    const r = await lauf();
    expect(r.status).toBe('fertig');
    const hinweise = r.steps.filter(s => s.kind === 'hinweis');
    expect(hinweise).toHaveLength(1);
    expect(hinweise[0].output).toMatch(
      /Rolle „leser" ist gescheitert.*HTTP 400.*ohne ihren Beitrag/
    );
  });

  it('ohne beides kommt ein Satz statt ENOTFOUND', async () => {
    zeile = null;
    await expect(lauf()).rejects.toThrow(modellWeg.KEIN_MODELL);
    await expect(schlange().dienst.enqueue(1, 'chat', CHAT)).rejects.toMatchObject({
      statusCode: 503,
      message: modellWeg.KEIN_MODELL,
    });
    const direkt = await runFlowLoop({ model: 'm', systemPrompt: 's', userInput: 'u' });
    expect(direkt.error).toBe(modellWeg.KEIN_MODELL);
  });

  it('ein Auftrag mit Bild nimmt das Bildmodell; ein genanntes Modell des Geräts stört nicht', async () => {
    const { dienst, fertig, datenbank } = schlange();
    expect(await bildmodellFuer('gemma4:e4b')).toBeNull();
    const { jobId, model } = await dienst.enqueue(
      1,
      'chat',
      { ...CHAT, images: [PNG, '/9j/4AAQ'] },
      { model: 'gemma4:e4b' }
    );
    expect(model).toBe('Probe/bild-1');
    expect(await fertig(jobId)).toMatchObject({ status: 'completed', content: 'Von draußen.' });
    const { leib } = anfragen[0];
    expect(leib).toMatchObject({
      model: 'bild-1',
      temperature: 0.1,
      max_tokens: 50,
      stream: false,
    });
    expect(leib.messages[0].content).not.toMatch(/Jetson|nicht in einer Cloud/);
    expect(leib.messages[1].content.map(t => t.image_url?.url.slice(0, 22) ?? t.text)).toEqual([
      'Was steht da?',
      'data:image/png;base64,',
      'data:image/jpeg;base64',
    ]);
    // Der Schluessel steht in keiner Zeile der Datenbank.
    expect(JSON.stringify(datenbank.query.mock.calls)).not.toContain(SCHLUESSEL);
  });

  it('ohne Modell für Bilder wird ein Bild abgewiesen, Text nicht', async () => {
    zeile.modell_bild = null;
    const { dienst, fertig } = schlange();
    await expect(dienst.enqueue(1, 'chat', { ...CHAT, images: [PNG] })).rejects.toThrow(
      modellWeg.KEIN_BILDMODELL
    );
    const { jobId } = await dienst.enqueue(1, 'chat', CHAT);
    expect((await fertig(jobId)).status).toBe('completed');
  });

  it('ein Fehlschlag steht als Satz am Auftrag, ein Abbruch bleibt ein Abbruch', async () => {
    const { dienst, fertig, auftraege } = schlange();
    antworte = res => sagt(res, 'intern: db.firma.lan', 500);
    const erster = await dienst.enqueue(1, 'chat', CHAT);
    const kaputt = await fertig(erster.jobId);
    expect(kaputt.status).toBe('error');
    expect(kaputt.fehler).toMatch(/„Probe" ist gerade gestört \(HTTP 500\)/);
    expect(kaputt.fehler).not.toContain('firma.lan');

    antworte = () => {}; // der Anbieter schweigt
    const { jobId } = await dienst.enqueue(1, 'chat', CHAT);
    await new Promise(r => setTimeout(r, 50));
    await dienst.cancelJob(jobId);
    await new Promise(r => setTimeout(r, 50));
    expect(auftraege.get(jobId).status).toBe('cancelled');
  });
});

describe('Frist, 429 und Ausfall', () => {
  const frage = async (mehr = {}) =>
    externesModell.frage({
      zugang: { ...(await kiZugang.fuerAufruf()), ...mehr },
      messages: [{ role: 'user', content: 'x' }],
    });

  it('wiederholt nach 429, so wie der Anbieter es nennt', async () => {
    antworte = res =>
      anfragen.length < 3 ? sagt(res, '', 429, { 'retry-after': '0' }) : sagt(res, 'ok');
    expect((await frage()).content).toBe('ok');
    expect(anfragen).toHaveLength(3);
  });

  it('gibt nach zwei Wiederholungen auf, und sofort bei einer langen Pause', async () => {
    antworte = res => sagt(res, '', 429, { 'retry-after': '0' });
    await expect(frage()).rejects.toThrow(/keine weiteren Anfragen an \(HTTP 429\)/);
    expect(anfragen).toHaveLength(3);
    antworte = res => sagt(res, '', 429, { 'retry-after': '3600' });
    await expect(frage()).rejects.toThrow(/HTTP 429/);
    expect(anfragen).toHaveLength(4);
  });

  it('bricht nach der Frist ab und fragt nicht noch einmal', async () => {
    antworte = () => {};
    await expect(frage()).rejects.toThrow(/nicht innerhalb von 1 Sekunden/);
    expect(anfragen).toHaveLength(1);
  });

  it('nennt bei einem Ausfall weder Adresse noch Fehlercode', async () => {
    const fehler = await frage({ basisUrl: 'http://127.0.0.1:1/v1' }).catch(e => e);
    expect(fehler.message).toMatch(/„Probe" ist nicht erreichbar/);
    expect(fehler.message).not.toMatch(/127\.0\.0\.1|ECONN/);
  });

  it('folgt keiner Umleitung und nimmt keine fremde Form an', async () => {
    antworte = (res, a) =>
      a.url === '/v1/chat/completions'
        ? sagt(res, '', 307, { location: `${adresse}/woanders` })
        : sagt(res, 'umgeleitet');
    await expect(frage()).rejects.toThrow(/abgewiesen \(HTTP 307\)/);
    expect(anfragen).toHaveLength(1);
    antworte = res => res.end('<html>Router</html>');
    await expect(frage()).rejects.toThrow(/unlesbar geantwortet/);
  });

  it('hält die Höchstzahl gleichzeitiger Anfragen ein', async () => {
    let offen = 0;
    let spitze = 0;
    antworte = res => {
      spitze = Math.max(spitze, ++offen);
      setTimeout(() => {
        offen -= 1;
        sagt(res, 'ok');
      }, 30);
    };
    await Promise.all(Array.from({ length: 6 }, () => frage({ gleichzeitig: 2 })));
    expect(anfragen).toHaveLength(6);
    expect(spitze).toBe(2);
  });

  it('ein nicht mehr lesbarer Schlüssel ist ein Satz', async () => {
    zeile.schluessel = Buffer.alloc(60, 1);
    await expect(kiZugang.fuerAufruf()).rejects.toThrow(/nicht mehr lesbar/);
  });
});

describe('Die Eingabe', () => {
  const gut = { name: 'Probe', basis_url: 'https://ki.example/v1/', modell_text: 't' };

  it('nimmt eine Adresse ohne Schrägstrich am Ende und setzt die Vorgaben', () => {
    expect(KiZugangBody.parse(gut)).toEqual({
      name: 'Probe',
      basis_url: 'https://ki.example/v1',
      modell_text: 't',
      modell_bild: null,
      gleichzeitig: 4,
    });
  });

  it.each([
    ['ftp://ki.example'],
    ['kein-url'],
    ['https://wer:was@ki.example/v1'],
    ['https://ki.example/v1?key=1'],
  ])('weist %s ab', basis_url => {
    expect(KiZugangBody.safeParse({ ...gut, basis_url }).success).toBe(false);
  });
});
