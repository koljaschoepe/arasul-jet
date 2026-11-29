import { uebersetzeText } from './uebersetzen';

/**
 * Der Text, in dem die Suche (`features/workspace/Suche.tsx`) nachschlägt
 * (J62, M7): die deutschen Namen aus den Quellen und dazu ihre englische Fassung
 * aus dem Wörterbuch. So findet „Quotes“ die App „Angebote“ und „settings“ die
 * Einstellungen, in welcher Sprache die Oberfläche auch steht.
 */
export function suchtext(...worte: string[]): string {
  const alle: string[] = [];
  for (const w of worte) {
    if (!w) continue;
    alle.push(w);
    const en = uebersetzeText(w);
    if (en !== null && en !== w) alle.push(en);
  }
  return alle.join(' ').toLowerCase();
}
