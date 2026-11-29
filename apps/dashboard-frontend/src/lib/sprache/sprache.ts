/**
 * Die Sprache der Oberfläche (J62, M7): Deutsch oder Englisch.
 *
 * Die Quellen stehen deutsch im Code; Englisch kommt aus EINEM Wörterbuch
 * (`woerterbuch.ts`), das `uebersetzen.ts` über das fertige DOM legt. Es gibt
 * also keine zweite Pflege pro Text, und `__tests__/uebersetzungen.test.ts`
 * findet jeden sichtbaren Satz, der im Wörterbuch fehlt.
 *
 * Welche Sprache gilt, in dieser Reihenfolge:
 *  1. die Wahl des Menschen (`admin_users.sprache`, Migration 219), mit der
 *     Sitzung geliefert;
 *  2. die letzte Wahl in diesem Browser (`localStorage`, nur als Zwischenspeicher,
 *     damit Anmeldeseite und Seitenaufbau vor der Sitzungsprobe schon stimmen);
 *  3. die Sprache des Browsers: Englisch nur, wenn die erste bekannte
 *     Browsersprache Englisch ist, sonst Deutsch.
 */
export type Sprache = 'de' | 'en';

export const SPRACHE_SCHLUESSEL = 'arasul-sprache';

export function istSprache(w: unknown): w is Sprache {
  return w === 'de' || w === 'en';
}

/** Die erste Browsersprache, die wir kennen; ohne Treffer Deutsch. */
export function spracheAusBrowser(
  sprachen: readonly string[] = typeof navigator === 'undefined'
    ? []
    : navigator.languages?.length
      ? navigator.languages
      : [navigator.language]
): Sprache {
  for (const s of sprachen) {
    const kurz = (s ?? '').toLowerCase().slice(0, 2);
    if (istSprache(kurz)) return kurz;
  }
  return 'de';
}

export function spracheSpeicherLesen(): Sprache | null {
  try {
    const w = window.localStorage.getItem(SPRACHE_SCHLUESSEL);
    return istSprache(w) ? w : null;
  } catch {
    return null;
  }
}

export function spracheSpeicherSchreiben(s: Sprache): void {
  try {
    window.localStorage.setItem(SPRACHE_SCHLUESSEL, s);
  } catch {
    /* ohne Speicher gilt die Wahl der Sitzung */
  }
}

/** Was jetzt gilt, ohne Sitzung: Zwischenspeicher, dann Browser. */
export function spracheVonHier(): Sprache {
  return spracheSpeicherLesen() ?? spracheAusBrowser();
}
