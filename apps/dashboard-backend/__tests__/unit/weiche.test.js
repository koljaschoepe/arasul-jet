/**
 * Die Weiche (J64, Kontrakt 16): benannte Ausgaenge statt Ja/Nein.
 *
 * Was ohne Datenbank pruefbar ist: die Form der Ausgaenge, die Abweisung beim
 * Einspielen, der Satz am Schritt und die Abweisung eines Ausgangs bei einer
 * Ablehnung. Kreis und Ausgang in der schreibenden Anweisung stehen in
 * `__tests__/pg/weicheUndEntscheider.test.js` gegen echtes Postgres.
 */

process.env.POSTGRES_PASSWORD = process.env.POSTGRES_PASSWORD || 'test';
process.env.JWT_SECRET =
  process.env.JWT_SECRET || 'test-secret-key-for-jwt-testing-minimum-32-chars';

jest.mock('../../src/database', () => ({ query: jest.fn() }));
jest.mock('../../src/utils/logger', () => ({
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
  debug: jest.fn(),
}));

const db = require('../../src/database');
const { ausgaengeAus, ausgangKennung } = require('../../src/services/flows/ausgaenge');
const freigabeAnfragen = require('../../src/services/flows/freigabeAnfragen');
const { FlowDefinition } = require('../../src/schemas/flows');
const { ValidationError, ForbiddenError } = require('../../src/utils/errors');

beforeEach(() => {
  db.query.mockReset();
  freigabeAnfragen._reset();
});

describe('ausgaengeAus', () => {
  it('macht aus Wörtern Kennung und Bezeichnung', () => {
    expect(ausgaengeAus(['Labor', 'Praxis'])).toEqual([
      { name: 'labor', bezeichnung: 'Labor' },
      { name: 'praxis', bezeichnung: 'Praxis' },
    ]);
    expect(ausgangKennung('Zurück zur Klärung')).toBe('zurueck_zur_klaerung');
    expect(ausgaengeAus('Hausmeister, Handwerker')).toEqual([
      { name: 'hausmeister', bezeichnung: 'Hausmeister' },
      { name: 'handwerker', bezeichnung: 'Handwerker' },
    ]);
    expect(ausgaengeAus([{ name: 'lab', bezeichnung: 'Labor' }, 'Praxis'])[0]).toEqual({
      name: 'lab',
      bezeichnung: 'Labor',
    });
  });

  it('ohne Ausgaenge ist es eine Freigabe wie bisher', () => {
    expect(ausgaengeAus(null)).toBeNull();
    expect(ausgaengeAus(undefined)).toBeNull();
  });

  it('weist einen, sechs und doppelte Ausgaenge ab', () => {
    expect(() => ausgaengeAus(['Labor'])).toThrow(/zwei bis fünf/);
    expect(() => ausgaengeAus(['a', 'b', 'c', 'd', 'e', 'f'])).toThrow(/zwei bis fünf/);
    expect(() => ausgaengeAus(['Labor', 'labor'])).toThrow(/zweimal/);
    expect(() => ausgaengeAus(['!!', 'Praxis'])).toThrow(ValidationError);
  });
});

describe('Weiche im Flow-Kopf', () => {
  function flow(ausgaenge) {
    return {
      name: 'reklamation',
      beschreibung: 'Prüfung Labor oder Praxis',
      systemPrompt: 'Prüfe die Reklamation.',
      werkzeuge: ['freigabe_anfordern'],
      schritte: [
        {
          name: 'pruefen',
          typ: 'werkzeug',
          werkzeug: 'freigabe_anfordern',
          parameter: { titel: 'Labor oder Praxis?', ausgaenge },
        },
      ],
    };
  }

  it('nimmt zwei bis fünf Ausgänge', () => {
    const r = FlowDefinition.safeParse(flow(['Labor', 'Praxis']));
    expect(r.success).toBe(true);
  });

  it('weist einen einzigen Ausgang beim Einspielen ab', () => {
    const r = FlowDefinition.safeParse(flow(['Labor']));
    expect(r.success).toBe(false);
    expect(JSON.stringify(r.error.issues)).toMatch(/Schritt \\"pruefen\\": Eine Weiche hat zwei/);
  });
});

describe('der Satz am Schritt', () => {
  it('nennt den Ausgang mit Kennung', () => {
    expect(
      freigabeAnfragen.erteiltText('probe', '2026-12-06T10:00:00Z', null, {
        name: 'labor',
        bezeichnung: 'Labor',
      })
    ).toBe('Ausgang „Labor" (labor) gewählt von probe am 2026-12-06T10:00:00.000Z.');
    expect(freigabeAnfragen.erteiltText('probe', '2026-12-06T10:00:00Z')).toMatch(
      /^Freigabe erteilt von probe/
    );
  });
});

describe('entscheide mit Ausgang', () => {
  it('eine Ablehnung trägt keinen Ausgang, ohne die Datenbank zu fragen', async () => {
    await expect(
      freigabeAnfragen.entscheide({
        id: 1,
        benutzerId: 2,
        status: 'abgelehnt',
        begruendung: 'nein',
        ausgang: 'labor',
      })
    ).rejects.toThrow(/Ablehnung trägt keinen/);
    expect(db.query).not.toHaveBeenCalled();
  });

  it('schreibt die Kennung, auch wenn das Wort kam, und prüft sie in der Anweisung', async () => {
    db.query.mockResolvedValueOnce({ rows: [] }).mockResolvedValueOnce({
      rows: [
        {
          status: 'offen',
          app_id: 'kanzlei',
          abgelaufen: false,
          darf: true,
          eingereicht: false,
          im_kreis: true,
          bei_ihm: true,
          ausgaenge: [
            { name: 'labor', bezeichnung: 'Labor' },
            { name: 'praxis', bezeichnung: 'Praxis' },
          ],
          kreis: ['bernd'],
        },
      ],
    });
    await expect(
      freigabeAnfragen.entscheide({ id: 1, benutzerId: 2, status: 'bestaetigt', ausgang: 'Werk' })
    ).rejects.toThrow(/Möglich: labor, praxis/);
    const [sql, params] = db.query.mock.calls[0];
    expect(params[5]).toBe('werk');
    expect(sql).toMatch(/jsonb_array_elements\(a\.ausgaenge\)/);
    expect(sql).toMatch(/UPDATE flow_runs r SET ausgang = e\.ausgang/);
  });

  it('wer nicht Entscheider der Stufe ist, hört, wer dran ist', async () => {
    db.query.mockResolvedValueOnce({ rows: [] }).mockResolvedValueOnce({
      rows: [
        {
          status: 'offen',
          app_id: 'kanzlei',
          abgelaufen: false,
          darf: true,
          eingereicht: false,
          im_kreis: false,
          bei_ihm: false,
          stufe_entscheider: { konto: 'probe-j36-a' },
          stufe_name: 'Inhaber',
          kreis: ['probe-j36-a'],
        },
      ],
    });
    const fehler = await freigabeAnfragen
      .entscheide({ id: 1, benutzerId: 2, status: 'bestaetigt' })
      .catch(e => e);
    expect(fehler).toBeInstanceOf(ForbiddenError);
    expect(fehler.message).toBe(
      'Die Stufe „Inhaber" entscheidet nur probe-j36-a, und Sie sind es nicht.'
    );
  });
});
