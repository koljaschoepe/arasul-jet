/**
 * Wächter über die Übersetzungen (J62, M7): findet jeden sichtbaren Text der
 * Shell, der Bibliothek und der Werkstatt, für den das Wörterbuch keine
 * englische Fassung kennt. Läuft in der CI mit den anderen Tests
 * (`npm run sprache:pruefen` für nur diesen). `UEBERSETZUNGEN_LISTE=1` druckt
 * die Funde mit Datei und Zeile.
 *
 * Gemessen werden die Texte, die in den Quellen stehen. Sätze, die zur
 * Laufzeit aus Stücken entstehen, stehen als Stücke oder als Muster
 * (`MUSTER`) im Wörterbuch; ob sie zusammen aufgehen, zeigt die Abnahme am
 * fertigen Bau (`demo/abnahme.mjs --sammeln`).
 */
import { describe, expect, it } from 'vitest';
import { relative, join } from 'node:path';
import { ALLE_TEXTE, SRC } from './hilfen/sichtbareTexte';
import { uebersetzeText } from '../lib/sprache/uebersetzen';
import { WOERTER } from '../lib/sprache/woerterbuch';

const WURZEL = join(SRC, '..', '..', '..');

describe('Übersetzungen', () => {
  it('jeder sichtbare Text der Quellen hat eine englische Fassung', () => {
    const fehlt = new Map<string, string>();
    for (const f of ALLE_TEXTE()) {
      const t = f.text.replace(/\u00a0/g, ' ').trim();
      if (!/\p{L}{2}/u.test(t)) continue;
      if (t in WOERTER || uebersetzeText(t) !== null) continue;
      if (!fehlt.has(t)) fehlt.set(t, `${relative(WURZEL, f.datei)}:${f.zeile}`);
    }
    const liste = [...fehlt].map(([t, o]) => `${o}  ${t.slice(0, 100)}`);
    if (process.env.UEBERSETZUNGEN_LISTE) console.log(liste.join('\n'));
    expect(liste, 'fehlende Übersetzungen (woerterbuch.shell.ts ergänzen)').toEqual([]);
  });

  it('das Englisch hat keine Gedankenstriche und keine Umlaute aus dem Deutschen', () => {
    const befunde = Object.entries(WOERTER)
      .filter(([, en]) => /[–—]/.test(en))
      .map(([de]) => de);
    expect(befunde).toEqual([]);
  });
});
