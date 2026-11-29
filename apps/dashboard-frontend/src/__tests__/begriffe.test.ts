/**
 * Wächter über die Sprache der Oberfläche (J35, 26.09.2026).
 *
 * Liest jeden sichtbaren Text der Shell und der Bibliothek -- JSX-Text und
 * Zeichenketten, die ein Mensch zu sehen bekommt -- und meldet zwei Dinge:
 *
 *   1. ein Wort aus `statt` der Begriffsliste (`src/begriffe.ts`): an seiner
 *      Stelle steht das eine Wort der Liste;
 *   2. eine Umschreibung eines Umlauts (Laeufe, Geraet, pruefen): in einem
 *      sichtbaren Text steht ä, ö, ü.
 *
 * „Sichtbar" ist hier eine Näherung, und zwar eine vorsichtige: JSX-Text
 * immer; eine Zeichenkette nur, wenn sie ein Leerzeichen trägt oder an einer
 * Stelle steht, die ein Mensch liest (`titel`, `label`, `beschreibung` …).
 * Klassenketten (`className`, `cn()`, `cva()`), Importe, Testkennungen und
 * Kommentare zählen nicht. Tests und die Schauseite für Entwickler bleiben
 * draußen.
 */
import { describe, it, expect } from 'vitest';
import { join, relative } from 'node:path';
import { BEGRIFFE } from '../begriffe';
import { ALLE_TEXTE, SRC, type Fund } from './hilfen/sichtbareTexte';

const ALLE = ALLE_TEXTE();

/**
 * Umschreibungen, die in einem deutschen Satz nur als ä/ö/ü vorkommen. Eine
 * Liste von Stämmen und keine Regel „ae, oe, ue": die fände „Quelle",
 * „neue" und „Steuer".
 */
const UMSCHRIEBEN =
  /(aender|aelter|uebersicht|ueber|fuer|zurueck|geraet|laeuf|laesst|laed|pruef|moeglich|schluessel|loesch|waehl|spaeter|naechst|muess|koenn|groess|haeuf|oeffn|faell|haelt|traeg|zaehl|erklaer|bestaetig|fuehr|wuerd|duerf|noetig|taetig|verfueg|rueck|stueck|gruen|schoen|moecht|gehoer|stoer|zustaend|erhoeh|hoech|naeh|uebrig|koerper|koennt|aehnlich|gewaehr|natuerlich|zuverlaess|faehig|staend|staerk|aussen|ausser|schliess|heiss|weiss|liess|gross|dreiss|stoss|kuerzel|taet|saetz|ungefaehr|abhaeng|raeum|schraeg|wuensch|buendel|knuepf|ausdruec|gueltig|aufraeum|laeng|haett|ueblich|fuenf|genueg|zwoelf|gekuerz|ausloes|zusaetz|hoer|verschluess|entschluess|haeng|faehr|frueh|massen|massnahm|reiss|haeck|knoepf|persoen|engpaess|schlaeg|woech|waere|taeg|buero|aufloes|loest|flaech|gruess|stuerz|druec|faelsch|faeng|oeffentl|waehr)/i;

function kurz(f: Fund) {
  return `${relative(join(SRC, '..', '..', '..'), f.datei)}:${f.zeile}  ${f.text.slice(0, 90)}`;
}

describe('Die Sprache der Oberfläche', () => {
  it('findet überhaupt sichtbare Texte (sonst misst der Wächter nichts)', () => {
    expect(ALLE.length).toBeGreaterThan(500);
  });

  it.each(BEGRIFFE.map(b => [b.wort, b] as const))(
    'sagt %s und nicht, was an seiner Stelle stand',
    (_wort, begriff) => {
      const muster = new RegExp(`(^|[^\\p{L}])(${begriff.statt.join('|')})(?![\\p{L}])`, 'u');
      const befunde = ALLE.filter(f => muster.test(f.text)).map(kurz);
      expect(befunde, `statt „${begriff.wort}“`).toEqual([]);
    }
  );

  it('schreibt ä, ö und ü aus, wo ein Mensch liest', () => {
    const befunde = ALLE.filter(f => UMSCHRIEBEN.test(f.text)).map(kurz);
    expect(befunde).toEqual([]);
  });
});
