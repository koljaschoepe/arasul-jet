import { describe, expect, it } from 'vitest';
import type { Eintrag } from '../bestand';
import { darfVonNach, kennzahlenVon, stufenVon } from './fachapp';

const eintrag = (stand: string, frist: string | null): Eintrag => ({
  id: Math.floor(Math.random() * 1e9),
  nr: 'AN-1',
  stand,
  felder: { gueltig: frist },
  dateien: [],
  verlauf: [],
  angelegt_am: '2026-11-01T08:00:00Z',
  geaendert_am: '2026-11-01T08:00:00Z',
});

describe('Stufen einer Fach-App (J61)', () => {
  it('trennen den Ablauf von den Stufen daneben', () => {
    expect(stufenVon('angebote')).toEqual({
      ablauf: ['entwurf', 'freigabe', 'freigegeben', 'versendet', 'angenommen'],
      aus: ['abgelehnt'],
    });
    expect(stufenVon('wartungsplan').aus).toEqual([]);
  });

  it('lassen niemanden ohne Prüfrecht an der Freigabe vorbei, zurück geht immer', () => {
    // Wer prüfen darf, schiebt frei.
    expect(darfVonNach('angebote', 'entwurf', 'versendet', true)).toBe(true);
    // Wer nicht prüfen darf: bis in die Freigabe ja, dahinter nein.
    expect(darfVonNach('angebote', 'entwurf', 'freigabe', false)).toBe(true);
    expect(darfVonNach('angebote', 'entwurf', 'freigegeben', false)).toBe(false);
    expect(darfVonNach('angebote', 'freigabe', 'angenommen', false)).toBe(false);
    expect(darfVonNach('angebote', 'freigabe', 'entwurf', false)).toBe(true);
    // Was schon hinter der Freigabe steht, bewegt sich dort frei.
    expect(darfVonNach('angebote', 'versendet', 'angenommen', false)).toBe(true);
    // In eine Stufe neben dem Ablauf geht es (mit Grund, das fragt die App).
    expect(darfVonNach('angebote', 'entwurf', 'abgelehnt', false)).toBe(true);
    // Eine App ohne Freigabe kennt keine Sperre.
    expect(darfVonNach('wartungsplan', 'geplant', 'erledigt', false)).toBe(true);
  });

  it('zählen offen, diese Woche und überfällig aus der Frist', () => {
    // Mittwoch, 25.11.2026: die Woche läuft vom 23. bis 29.11.
    const liste = [
      eintrag('entwurf', '2026-11-24'), // überfällig, diese Woche
      eintrag('freigabe', '2026-11-27'), // diese Woche
      eintrag('versendet', '2026-12-20'), // offen
      eintrag('versendet', null), // offen, ohne Frist
      eintrag('angenommen', '2026-11-01'), // letzte Stufe: nicht offen
      eintrag('abgelehnt', '2026-11-01'), // daneben: nicht offen
    ];
    expect(kennzahlenVon({ id: 'angebote', frist: 'gueltig' }, liste, '2026-11-25')).toEqual({
      offen: 4,
      woche: 2,
      ueberfaellig: 1,
    });
  });
});
