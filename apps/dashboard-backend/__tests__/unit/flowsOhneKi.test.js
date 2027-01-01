/**
 * Freigaben und Ablaeufe ohne KI-Schritt laufen ohne jede KI (J73).
 *
 * Der Runner mit der ECHTEN Entscheidung, wohin gerechnet wird (`modellWeg`,
 * nur die Datenbank ist eine Attrappe), auf einem Geraet ohne lokale KI und ohne
 * Zugang. Daneben: ein Flow mit KI-Schritt scheitert davor.
 *
 * Seit J77 geht ein Flow ohne KI-Schritt auch MIT Zugang an keinen Anbieter, und
 * mit lokaler KI haengt er nicht an ihr: sie schreibt nur den Satz zum Schluss.
 */

jest.mock('axios');
jest.mock('../../src/utils/logger', () => ({ info: jest.fn(), warn: jest.fn(), error: jest.fn() }));
jest.mock('../../src/database', () => ({ query: jest.fn() }));

const db = require('../../src/database');
const { runFlow } = require('../../src/services/flows/runFlow');
const modellWeg = require('../../src/services/llm/modellWeg');
const {
  brauchtModell,
  ergebnisOhneModell,
  HINWEIS_OHNE_MODELL,
  HINWEIS_OHNE_ANTWORT,
} = require('../../src/services/flows/modellbedarf');

const FREIGEBEN = { name: 'freigeben', typ: 'werkzeug', werkzeug: 'freigabe_anfordern' };
const EINTRAGEN = { name: 'eintragen', typ: 'werkzeug', werkzeug: 'route_aufrufen' };
const SCHREIBEN = { name: 'schreiben', typ: 'subagent', rolle: 'schreiber', auftrag: 'Schreib.' };
const ERTEILT = 'Freigabe erteilt von mia am 2026-12-31.';

const profile = process.env.COMPOSE_PROFILES;
let zugang;

beforeEach(() => {
  jest.clearAllMocks();
  process.env.COMPOSE_PROFILES = '';
  zugang = null;
  db.query.mockImplementation(async sql =>
    /FROM public\.ki_zugang/.test(sql)
      ? { rows: zugang ? [zugang] : [] }
      : { rows: [], rowCount: 0 }
  );
});
afterAll(() => {
  if (profile === undefined) {
    delete process.env.COMPOSE_PROFILES;
  } else {
    process.env.COMPOSE_PROFILES = profile;
  }
});

/** Ein Lauf im Speicher; `aufrufe` haelt fest, welche Werkzeuge liefen. */
function starte(flow, lauf = {}, bisher = [], deps = {}) {
  const schritte = [...bisher];
  const ende = {};
  const aufrufe = [];
  const runLoop = jest.fn(async () => ({ result: 'Ein Satz vom Modell.', runden: 1 }));
  const resolveModel = jest.fn(async () => 'lokal-standard');
  const store = {
    merkeKiWeg: jest.fn(async () => {}),
    createRun: jest.fn(async () => ({ id: 7 })),
    startStep: async s => {
      const neu = { id: schritte.length + 1, status: 'laeuft', ...s };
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
  const fertig = runFlow(
    { flowName: 'urlaub', args: {}, userId: 1, ...lauf },
    {
      store,
      runLoop,
      resolveModel,
      felderNachFreigabe: async () => null,
      makeTools: namen =>
        namen.map(name => ({
          name,
          execute: async () => {
            aufrufe.push(name);
            return name === 'freigabe_anfordern' ? ERTEILT : 'HTTP 200 {"ok":true}';
          },
        })),
      loadFlow: async () => ({
        systemPrompt: 'Schreibe einen Satz.',
        argumente: [],
        werkzeuge: [],
        ordner: [],
        rollen: [],
        grenzen: { werkzeug_runden: 3, zeitlimit_s: 60, max_aufrufe: 10, max_tiefe: 2 },
        ...flow,
      }),
      ...deps,
    }
  );
  return { fertig, schritte, aufrufe, runLoop, resolveModel, store };
}

describe('brauchtModell', () => {
  it.each([
    ['kein Schritt: das Modell führt', {}, true],
    ['leere Kette', { schritte: [] }, true],
    ['nur Werkzeuge', { schritte: [FREIGEBEN, EINTRAGEN] }, false],
    [
      'nur Werkzeuge, Ergebnis bestätigen',
      { schritte: [EINTRAGEN], art: 'ergebnis_bestaetigen' },
      false,
    ],
    [
      'eine Rolle, an die kein Schritt geht',
      { schritte: [FREIGEBEN], rollen: [{ name: 'x' }] },
      false,
    ],
    ['ein Schritt an eine Rolle', { schritte: [FREIGEBEN, SCHREIBEN] }, true],
    ['ein Dokument', { schritte: [FREIGEBEN], ausgabe: { format: 'pdf' } }, true],
    ['ausgabe ohne Dokument', { schritte: [FREIGEBEN], ausgabe: { format: 'keins' } }, false],
  ])('%s', (_was, flow, soll) => {
    expect(brauchtModell(flow)).toBe(soll);
  });

  it('das Ergebnis: ein Schritt nackt, mehrere mit Namen', () => {
    expect(ergebnisOhneModell([FREIGEBEN], { freigeben: ERTEILT })).toBe(ERTEILT);
    expect(
      ergebnisOhneModell([FREIGEBEN, EINTRAGEN], { freigeben: ERTEILT, eintragen: 'ok' })
    ).toBe(`freigeben: ${ERTEILT}\n\neintragen: ok`);
  });
});

describe('ohne jede KI', () => {
  it('läuft ein Flow mit Freigabe bis zum Ende und sagt es am Lauf', async () => {
    const l = starte({ schritte: [FREIGEBEN, EINTRAGEN] });
    const r = await l.fertig;
    expect(r.status).toBe('fertig');
    expect(r.result).toContain(ERTEILT);
    expect(r.result).toContain('eintragen: HTTP 200');
    expect(l.aufrufe).toEqual(['freigabe_anfordern', 'route_aufrufen']);
    expect(l.runLoop).not.toHaveBeenCalled();
    expect(r.steps.filter(s => s.kind === 'hinweis').map(s => s.output)).toEqual([
      HINWEIS_OHNE_MODELL,
    ]);
  });

  it('hält die angehängte Freigabe des Ergebnisses an und kommt danach ans Ende', async () => {
    const l = starte(
      { schritte: [EINTRAGEN], art: 'ergebnis_bestaetigen' },
      { appId: 'urlaub', stand: 'live' }
    );
    expect((await l.fertig).status).toBe('fertig');
    expect(l.aufrufe).toEqual(['route_aufrufen', 'freigabe_anfordern']);
  });

  it('setzt nach der Freigabe und einem Neustart fort', async () => {
    const bisher = [
      {
        id: 1,
        parent_step_id: null,
        kind: 'werkzeug',
        name: 'freigabe_anfordern',
        status: 'fertig',
        output: ERTEILT,
      },
    ];
    const l = starte(
      { schritte: [FREIGEBEN, EINTRAGEN] },
      { existingRunId: 7, fortsetzenAb: { schritt: 0, name: 'freigeben' } },
      bisher
    );
    const r = await l.fertig;
    expect(r.status).toBe('fertig');
    expect(l.aufrufe).toEqual(['route_aufrufen']);
    expect(r.result).toContain(ERTEILT);
  });

  it('ein bestätigtes Ergebnis geht durch, auch wenn der KI-Zugang inzwischen fehlt', async () => {
    const l = starte(
      { schritte: [SCHREIBEN], art: 'ergebnis_bestaetigen' },
      {
        appId: 'urlaub',
        stand: 'live',
        existingRunId: 7,
        fortsetzenAb: { schritt: 0, name: 'x', ende: true, ergebnis: 'Schon geschrieben.' },
      }
    );
    const r = await l.fertig;
    expect(r).toMatchObject({ status: 'fertig', result: 'Schon geschrieben.' });
    expect(l.runLoop).not.toHaveBeenCalled();
  });

  it.each([
    ['KI-Schritt nach der Freigabe', { schritte: [FREIGEBEN, SCHREIBEN] }],
    ['vom Modell geführt', { werkzeuge: ['freigabe_anfordern'] }],
    ['Dokument', { schritte: [FREIGEBEN], ausgabe: { format: 'pdf' } }],
  ])('%s: ein Satz vor dem ersten Schritt, keine halbe Arbeit', async (_was, flow) => {
    const l = starte(flow);
    await expect(l.fertig).rejects.toThrow(modellWeg.KEIN_MODELL);
    expect(l.aufrufe).toEqual([]);
    expect(l.schritte).toEqual([]);
    expect(l.store.createRun).not.toHaveBeenCalled();
  });
});

const ZUGANG = { name: 'Probe', basis_url: 'https://ki.example/v1', modell_text: 'text-1' };
const hinweise = r => r.steps.filter(s => s.kind === 'hinweis').map(s => s.output);

describe('mit externem Zugang (J77)', () => {
  // Ein gestoerter Anbieter: wer ihn fragt, scheitert.
  const gestoert = () => jest.fn(async () => ({ result: '', runden: 0, error: 'HTTP 503' }));

  it('geht ein Flow ohne KI-Schritt an keinen Anbieter', async () => {
    zugang = ZUGANG;
    const waehleWeg = jest.fn(modellWeg.waehle);
    const l = starte({ schritte: [FREIGEBEN] }, {}, [], { waehleWeg });
    const r = await l.fertig;
    expect(r).toMatchObject({ status: 'fertig', result: ERTEILT });
    expect(hinweise(r)).toEqual([HINWEIS_OHNE_MODELL]);
    expect(l.runLoop).not.toHaveBeenCalled();
    expect(waehleWeg).not.toHaveBeenCalled();
    expect(l.resolveModel).not.toHaveBeenCalled();
  });

  it.each([
    ['ohne lokale KI', ''],
    ['mit lokaler KI', 'lokale-ki'],
  ])('auch nicht an einen, der am Flow eingestellt ist, %s', async (_was, profil) => {
    process.env.COMPOSE_PROFILES = profil;
    const l = starte({ schritte: [FREIGEBEN], extern: { anbieter: 'Probe', modell: null } });
    expect((await l.fertig).result).toBe(ERTEILT);
    expect(l.runLoop).not.toHaveBeenCalled();
    expect(l.resolveModel).not.toHaveBeenCalled();
  });

  it('ein bestätigtes Ergebnis fragt ihn nicht noch einmal', async () => {
    zugang = ZUGANG;
    const waehleWeg = jest.fn(modellWeg.waehle);
    const l = starte(
      { schritte: [SCHREIBEN], art: 'ergebnis_bestaetigen' },
      {
        appId: 'urlaub',
        stand: 'live',
        existingRunId: 7,
        fortsetzenAb: { schritt: 0, name: 'x', ende: true, ergebnis: 'Schon geschrieben.' },
      },
      [],
      { waehleWeg }
    );
    expect(await l.fertig).toMatchObject({ status: 'fertig', result: 'Schon geschrieben.' });
    expect(waehleWeg).not.toHaveBeenCalled();
  });

  it('ein Flow ohne Schritte geht weiter dorthin, und scheitert mit ihm', async () => {
    zugang = ZUGANG;
    const gut = starte({ werkzeuge: [] });
    expect((await gut.fertig).result).toBe('Ein Satz vom Modell.');
    expect(gut.runLoop.mock.calls[0][0].model).toBe('text-1');
    expect((await starte({ werkzeuge: [] }, {}, [], { runLoop: gestoert() }).fertig).status).toBe(
      'fehler'
    );
  });
});

describe('mit lokaler KI', () => {
  beforeEach(() => {
    process.env.COMPOSE_PROFILES = 'lokale-ki';
  });

  it('schreibt das Modell den Satz zum Schluss', async () => {
    const l = starte({ schritte: [FREIGEBEN] });
    const r = await l.fertig;
    expect(r.result).toBe('Ein Satz vom Modell.');
    expect(l.runLoop.mock.calls[0][0]).toMatchObject({ model: 'lokal-standard', extern: null });
    expect(hinweise(r)).toEqual([]);
  });

  it('ohne irgendein Modell läuft die Freigabe trotzdem', async () => {
    const l = starte({ schritte: [FREIGEBEN] }, {}, [], { resolveModel: async () => null });
    const r = await l.fertig;
    expect(r).toMatchObject({ status: 'fertig', result: ERTEILT });
    expect(hinweise(r)).toEqual([HINWEIS_OHNE_MODELL]);
  });

  it('auch wenn das genannte Modell nicht am Gerät liegt', async () => {
    const runLoop = jest.fn(async () => ({ result: '', runden: 0, error: 'HTTP 404' }));
    const l = starte({ schritte: [FREIGEBEN, EINTRAGEN] }, {}, [], { runLoop });
    const r = await l.fertig;
    expect(r.status).toBe('fertig');
    expect(r.result).toContain(ERTEILT);
    expect(hinweise(r)).toEqual([HINWEIS_OHNE_ANTWORT]);
    expect(runLoop).toHaveBeenCalledTimes(1);
  });

  it('ein abgebrochener Lauf wird dadurch nicht fertig', async () => {
    const abbruch = new AbortController();
    const runLoop = jest.fn(async () => {
      abbruch.abort();
      return { result: 'Abgebrochen.', runden: 0, aborted: true };
    });
    const l = starte({ schritte: [FREIGEBEN] }, { signal: abbruch.signal }, [], { runLoop });
    expect((await l.fertig).status).toBe('abgebrochen');
  });

  it('ein Flow mit KI-Schritt scheitert ohne Modell wie bisher', async () => {
    const l = starte({ schritte: [FREIGEBEN, SCHREIBEN] }, {}, [], {
      resolveModel: async () => null,
    });
    await expect(l.fertig).rejects.toThrow('Kein Modell verfügbar');
    expect(l.aufrufe).toEqual([]);
  });
});

// --- Ein wartender Lauf bleibt bei seiner KI (J79) --------------------------
// Die echte Schleife, gemessen an dem, was das Geraet abschickt.
const axios = require('axios');
const { runFlowLoop } = require('../../src/services/flows/toolLoop');

describe('nach einer Freigabe', () => {
  beforeEach(() => {
    const message = { role: 'assistant', content: '{"text": "Fertig."}' };
    axios.post.mockResolvedValue({ status: 200, data: { message, choices: [{ message }] } });
  });

  const GEMISCHT = {
    schritte: [FREIGEBEN, SCHREIBEN],
    rollen: [{ name: 'schreiber', prompt: 'x', ergebnis: { felder: ['text'] } }],
  };
  const BESTAETIGT = [
    {
      id: 1,
      parent_step_id: null,
      kind: 'werkzeug',
      name: 'freigabe_anfordern',
      status: 'fertig',
      output: ERTEILT,
    },
  ];
  const AM_FLOW = {
    anbieter: 'Flow-Anbieter',
    modell: 'flow-1',
    basisUrl: 'https://flow.example/v1',
    schluessel: null,
  };
  // So kommt der Flow aus `appFlows.lade`, wenn ein Anbieter an ihm steht.
  const MIT_ANBIETER = { extern: AM_FLOW, modell: 'flow-1', modellHier: 'paket-modell' };

  const weiter = (kiWeg, flow = {}) =>
    starte(
      { ...GEMISCHT, ...flow },
      { existingRunId: 7, fortsetzenAb: { schritt: 0, name: 'freigeben', kiWeg } },
      BESTAETIGT,
      { runLoop: runFlowLoop }
    );
  // Ein Eintrag je Aufruf: der Server draussen oder `hier`, und das Modell.
  const gefragt = () =>
    axios.post.mock.calls.map(([url, leib]) => [
      /example/.test(url) ? new URL(url).origin : 'hier',
      leib.model,
    ]);

  it.each([
    ['lokal', { ort: 'lokal', modell: 'qwen' }, /mit der KI an diesem Gerät begonnen/],
    ['ohne KI', { ort: 'ohne' }, /nicht bei einem KI-Anbieter begonnen/],
    ['vor dieser Fassung', null, /nicht bei einem KI-Anbieter begonnen/],
    ['bei einem anderen', { ort: 'extern', server: 'https://alt.example' }, /anderen KI-Anbieter/],
    ['extern ohne lesbaren Server', { ort: 'extern', server: null }, /anderen KI-Anbieter/],
  ])('%s begonnen: er hält an, statt zum Anbieter zu gehen', async (_was, kiWeg, satz) => {
    for (const [zugangDa, flow, name] of [
      [ZUGANG, {}, 'Probe'],
      [null, MIT_ANBIETER, 'Flow-Anbieter'],
      [ZUGANG, MIT_ANBIETER, 'Flow-Anbieter'],
    ]) {
      zugang = zugangDa;
      const l = weiter(kiWeg, flow);
      const fehler = await l.fertig.catch(err => err);
      expect(fehler.message).toMatch(satz);
      expect(fehler.message).toContain(
        `An „${name}“ geht er nicht von selbst. Bitte neu einreichen.`
      );
      expect(gefragt()).toEqual([]);
      expect(l.schritte).toHaveLength(1);
    }
  });

  it.each([
    ['lokal', { ort: 'lokal', modell: 'qwen' }, 'qwen'],
    ['vor dieser Fassung', null, 'paket-modell'],
  ])('%s begonnen, lokale KI da: er rechnet hier weiter', async (_was, kiWeg, modell) => {
    process.env.COMPOSE_PROFILES = 'lokale-ki';
    zugang = ZUGANG;
    const l = weiter(kiWeg, MIT_ANBIETER);
    expect((await l.fertig).status).toBe('fertig');
    expect(gefragt()).toEqual([
      ['hier', modell],
      ['hier', modell],
    ]);
  });

  it('beim Zugang des Geräts begonnen: er geht dort weiter, auch mit neuem Modell', async () => {
    zugang = { ...ZUGANG, modell_text: 'text-2' };
    const l = weiter({ ort: 'extern', server: 'https://ki.example' });
    expect((await l.fertig).status).toBe('fertig');
    expect(gefragt()).toEqual([
      ['https://ki.example', 'text-2'],
      ['https://ki.example', 'text-2'],
    ]);
  });

  it('und bleibt dort, wenn am Flow ein anderer Anbieter dazukommt', async () => {
    zugang = ZUGANG;
    const l = weiter({ ort: 'extern', server: 'https://ki.example' }, MIT_ANBIETER);
    expect((await l.fertig).status).toBe('fertig');
    expect(gefragt()).toEqual([
      ['https://ki.example', 'text-1'],
      ['https://ki.example', 'text-1'],
    ]);
  });

  it('beim Anbieter des Flows begonnen: er geht dort weiter, mit und ohne lokale KI', async () => {
    for (const profil of ['', 'lokale-ki']) {
      process.env.COMPOSE_PROFILES = profil;
      const l = weiter({ ort: 'extern', server: 'https://flow.example' }, MIT_ANBIETER);
      expect((await l.fertig).status).toBe('fertig');
      expect(gefragt().every(([server]) => server === 'https://flow.example')).toBe(true);
      expect(gefragt().length).toBeGreaterThan(0);
      axios.post.mockClear();
    }
  });

  it('ist weder lokale KI noch Anbieter da, sagt er das', async () => {
    await expect(weiter({ ort: 'lokal', modell: 'qwen' }).fertig).rejects.toThrow(
      modellWeg.KEIN_MODELL
    );
  });

  it.each([
    ['am Gerät', 'lokale-ki', GEMISCHT, { ort: 'lokal', modell: 'lokal-standard' }],
    ['beim Zugang', '', GEMISCHT, { ort: 'extern', server: 'https://ki.example' }],
    [
      'beim Anbieter des Flows',
      'lokale-ki',
      { ...GEMISCHT, ...MIT_ANBIETER },
      { ort: 'extern', server: 'https://flow.example' },
    ],
    ['nirgends, ohne KI-Schritt', '', { schritte: [FREIGEBEN] }, { ort: 'ohne' }],
  ])('der Start hält fest: %s, vor dem ersten Schritt', async (_was, profil, flow, soll) => {
    process.env.COMPOSE_PROFILES = profil;
    zugang = ZUGANG;
    const l = starte(flow, {}, [], { runLoop: runFlowLoop });
    l.store.merkeKiWeg.mockImplementation(async () => {
      expect(l.schritte).toEqual([]);
    });
    expect((await l.fertig).status).toBe('fertig');
    expect(l.store.merkeKiWeg.mock.calls).toEqual([[{ runId: 7, kiWeg: soll }]]);
  });

  it('die Wiederaufnahme schreibt es nicht um', async () => {
    zugang = ZUGANG;
    const l = weiter({ ort: 'extern', server: 'https://ki.example' });
    await l.fertig;
    expect(l.store.merkeKiWeg).not.toHaveBeenCalled();
  });
});
