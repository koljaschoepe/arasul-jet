/**
 * Ganze Sätze mit Platzhaltern (J62, M7). Ein Satz, den die Oberfläche aus
 * Stücken setzt (`„${name}“ abmelden?`), wird als Ganzes übersetzt, damit das
 * Englisch seine eigene Wortfolge hat. Schlüssel: der deutsche Satz, `{}` für
 * jeden eingesetzten Wert; Wert: der englische Satz mit `{}` in der Reihenfolge,
 * in der sie im Englischen stehen sollen (`{1}`, `{2}` … nennen die Stelle im
 * Deutschen, wenn die Reihenfolge wechselt). Namen und Zahlen bleiben, wie sie
 * sind; bekannte Wörter (Rollen, Zustände) übersetzt das Wörterbuch.
 *
 * Die Teile liegen je Bereich in einer Datei; `uebersetzungen.test.ts` meldet
 * jeden gesetzten Satz der Quellen, der hier fehlt.
 */
import { SAETZE_FREIGABEN } from './freigaben';
import { SAETZE_APPS } from './apps';
import { SAETZE_BETRIEB } from './betrieb';

const ALLE: Record<string, string> = { ...SAETZE_FREIGABEN, ...SAETZE_APPS, ...SAETZE_BETRIEB };

const maskiere = (s: string) => s.replace(/[.*+?^$()|[\]\\]/g, '\\$&');

export function saetzeAlsMuster(
  name: (s: string) => string
): Array<[RegExp, (...teile: string[]) => string]> {
  // Der längste Satz zuerst: er ist der genauere.
  const eintraege = Object.entries(ALLE).sort(
    ([a], [b]) => b.replace(/\{\d*\}/g, '').length - a.replace(/\{\d*\}/g, '').length
  );
  return eintraege.map(([de, en]): [RegExp, (...teile: string[]) => string] => {
    const regel = new RegExp(
      `^${de
        .split(/\{\d*\}/)
        .map(maskiere)
        .join('(.+?)')}$`
    );
    return [
      regel,
      (_all, ...fang) => {
        let nr = 0;
        return en.replace(/\{(\d*)\}/g, (_m, i: string) => {
          const stelle = i ? Number(i) - 1 : nr++;
          return name(fang[stelle] ?? '');
        });
      },
    ];
  });
}
