/**
 * Freigaben und Ablaeufe ohne KI-Schritt laufen ohne jede KI (J73).
 *
 * Der Runner mit der ECHTEN Entscheidung, wohin gerechnet wird (`modellWeg`,
 * nur die Datenbank ist eine Attrappe), auf einem Geraet ohne lokale KI und ohne
 * Zugang. Daneben: ein Flow mit KI-Schritt scheitert davor, und mit KI aendert
 * sich nichts.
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
function starte(flow, lauf = {}, bisher = []) {
  const schritte = [...bisher];
  const ende = {};
  const aufrufe = [];
  const runLoop = jest.fn(async () => ({ result: 'Ein Satz vom Modell.', runden: 1 }));
  const resolveModel = jest.fn(async () => 'lokal-standard');
  const store = {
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

describe('mit KI ändert sich nichts', () => {
  it('lokal schreibt das Modell den Satz zum Schluss', async () => {
    process.env.COMPOSE_PROFILES = 'lokale-ki';
    const l = starte({ schritte: [FREIGEBEN] });
    const r = await l.fertig;
    expect(r.result).toBe('Ein Satz vom Modell.');
    expect(l.runLoop.mock.calls[0][0]).toMatchObject({ model: 'lokal-standard', extern: null });
    expect(r.steps.some(s => s.kind === 'hinweis')).toBe(false);
  });

  it('extern ebenso, über den Zugang des Geräts', async () => {
    zugang = { name: 'Probe', basis_url: 'https://ki.example/v1', modell_text: 'text-1' };
    const l = starte({ schritte: [FREIGEBEN] });
    expect((await l.fertig).result).toBe('Ein Satz vom Modell.');
    expect(l.runLoop.mock.calls[0][0].model).toBe('text-1');
    expect(l.resolveModel).not.toHaveBeenCalled();
  });
});
