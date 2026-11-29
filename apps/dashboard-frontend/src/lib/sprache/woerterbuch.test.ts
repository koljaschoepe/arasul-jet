/**
 * Das englische Wörterbuch der Demo (J46, M7): die Sätze, die der Weg der
 * Demo zeigt, kommen englisch heraus, und Englisch bleibt Englisch.
 */
import { describe, expect, it } from 'vitest';
import { uebersetzeText } from './uebersetzen';
import { WOERTER } from './woerterbuch';

describe('Wörterbuch', () => {
  it('übersetzt feste Sätze und behält den Rand', () => {
    expect(uebersetzeText('  Test nach Live ')).toBe('  Test to live ');
    expect(uebersetzeText('Rückmeldung zu dieser Seite')).toBe('Feedback on this page');
  });

  it('übersetzt Sätze mit Zahlen und Namen', () => {
    expect(uebersetzeText('Guten Tag, Miriam')).toBe('Hello, Miriam');
    expect(uebersetzeText('Sieben Freigaben warten auf Sie')).toBe(
      'Seven approvals are waiting for you'
    );
    expect(uebersetzeText('wartet seit 13 Stunden')).toBe('waiting for 13 hours');
    expect(uebersetzeText('Freitag, 20. November 2026')).toBe('Friday, 20 November 2026');
    expect(uebersetzeText('1\u00a0Meldung umgesetzt')).toBe('1 feedback item done');
    expect(uebersetzeText('Angebote live schalten?')).toBe('Switch Quotes live?');
    expect(uebersetzeText('Es läuft jetzt Fassung 1.5.0.')).toBe('Version 1.5.0 is now running.');
    expect(
      uebersetzeText(
        'Was in den Apps über das Icon oben rechts gemeldet wurde. 3 Meldungen sind offen.'
      )
    ).toBe('What was reported in the apps via the icon at the top right. 3 items are open.');
  });

  it('lässt Englisches und Unbekanntes stehen', () => {
    for (const englisch of Object.values(WOERTER)) {
      const wieder = uebersetzeText(englisch);
      // Einige Wörter sind in beiden Sprachen gleich (App, Live, Test).
      expect(wieder === null || wieder === englisch).toBe(true);
    }
    expect(uebersetzeText('Hotel Seeblick')).toBeNull();
  });

  it('jeder Weg der Demo ist erfasst', () => {
    // Gemessen am Bau (`demo/abnahme.mjs --sammeln`, 20.11.2026).
    const gemessen = [
      'Aktivitätsleiste',
      'Alles erledigt',
      'Für Sie',
      'Keine Freigabe liegt bei Ihnen.',
      'Keine offene Freigabe',
      'Was fehlt oder stimmt nicht?',
      'Bildschirmfoto mitschicken',
      'Ihre Rückmeldung ist angekommen. Sie steht mit ihrem Stand in der Werkstatt.',
      'Offen (neu und angenommen)',
      'Wer gemeldet hat, sieht Stand und Grund in der eigenen Werkstatt.',
      'Meine Meldungen',
      'Noch keine Meldung von Ihnen',
      'Ihre Meldung ist angenommen und wird umgesetzt.',
      'Werkstatt',
      'Stand speichern',
      'Was in der Testfassung neuer ist als live. Ein Klick schaltet live, mit Sicherung vorher und Rückweg.',
      'Keine App hat im Test eine Fassung, die live noch fehlt.',
      'Zuletzt live geschaltet',
      'Erscheinungsbild',
    ];
    for (const satz of gemessen) expect(uebersetzeText(satz), satz).not.toBeNull();
  });

  it('schreibt ein Datum englisch, auch mitten im Satz', () => {
    expect(uebersetzeText('21.11.2026, 01:27')).toBe('21/11/2026, 01:27');
    expect(uebersetzeText('Brückentage 03.12.2026')).toBe('Brückentage 03/12/2026');
  });

  it('übersetzt eingesetzte Werte mit Muster (Stand mit Datum)', () => {
    expect(uebersetzeText('Die Fassung davor (Stand 02.10.2026) lässt sich wieder holen.')).toBe(
      'The previous version (version of 02/10/2026) can be restored.'
    );
  });
});
