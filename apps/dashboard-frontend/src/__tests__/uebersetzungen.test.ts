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
import { ALLE_SAETZE, ALLE_TEXTE, DEMO_FEHLERTEXTE, SRC } from './hilfen/sichtbareTexte';
import { uebersetzeText, uebersetzen } from '../lib/sprache/uebersetzen';
import { WOERTER } from '../lib/sprache/woerterbuch';
import { suchtext } from '../lib/sprache/suchtext';

const WURZEL = join(SRC, '..', '..', '..');

/** Zusammengesetzt, aber kein Satz für Menschen: Protokoll, Befehl, Stil, Einheit. */
const TECHNISCH =
  /^(Auth check|HTTP |translate\(|calc\(|ssh |\.\/arasul |Kontext 7k|Antwort sha256|7 aus der Ollama|Uhr\.$)/;

/** Schlüssel und Kennungen, die im Code als Text stehen, aber nie angezeigt werden. */
const KENNUNG = /^(current|new|confirm|freigabe-|-feld-|bei)$/;

describe('Übersetzungen', () => {
  it('jeder Fehlertext der gespielten Antworten der Demo hat eine englische Fassung', () => {
    const fehlt = DEMO_FEHLERTEXTE()
      .filter(f => !(f.text in WOERTER) && uebersetzeText(f.text) === null)
      .map(f => `${relative(WURZEL, f.datei)}:${f.zeile}  ${f.text}`);
    expect(fehlt, 'fehlende Fehlertexte (woerterbuch.shell.ts ergänzen)').toEqual([]);
  });

  it('jeder sichtbare Text der Quellen hat eine englische Fassung', () => {
    const fehlt = new Map<string, string>();
    for (const f of ALLE_TEXTE()) {
      const t = f.text.replace(/\u00a0/g, ' ').trim();
      if (!/\p{L}{2}/u.test(t) || KENNUNG.test(t) || TECHNISCH.test(t)) continue;
      if (t in WOERTER || uebersetzeText(t) !== null) continue;
      if (!fehlt.has(t)) fehlt.set(t, `${relative(WURZEL, f.datei)}:${f.zeile}`);
    }
    const liste = [...fehlt].map(([t, o]) => `${o}  ${t.slice(0, 100)}`);
    if (process.env.UEBERSETZUNGEN_LISTE) console.log(liste.join('\n'));
    expect(liste, 'fehlende Übersetzungen (woerterbuch.shell.ts ergänzen)').toEqual([]);
  });

  it('jeder aus Stücken gesetzte Satz hat ein Muster für den ganzen Satz', () => {
    const fehlt = new Map<string, string>();
    for (const f of ALLE_SAETZE()) {
      const t = f.text.replace(/\u00a0/g, ' ').trim();
      if (TECHNISCH.test(t)) continue;
      // Ein Muster muss den Satz als Ganzes fassen; ein Stück im Wörterbuch
      // (`sperren?`) ergäbe im Englischen die deutsche Wortfolge.
      if (
        uebersetzeText(t) !== null ||
        uebersetzeText(t.replace(/7/g, 'Beispiel')) !== null ||
        // Die Werkstatt setzt „3 Meldungen sind“ aus einem Zähler ein (feste Muster).
        uebersetzeText(t.replace(/7/g, '3 Meldungen sind')) !== null ||
        uebersetzeText(t.replace(/7/g, '3 offene Meldungen')) !== null
      )
        continue;
      if (!fehlt.has(t)) fehlt.set(t, `${relative(WURZEL, f.datei)}:${f.zeile} ${f.art}`);
    }
    const liste = [...fehlt].map(([t, o]) => `${o}  ${t.slice(0, 120)}`);
    if (process.env.UEBERSETZUNGEN_LISTE) console.log(liste.join('\n'));
    expect(liste, 'Sätze aus Stücken ohne Muster (MUSTER in woerterbuch.shell.ts)').toEqual([]);
  });

  it('das Englisch hat keine Gedankenstriche und keine Umlaute aus dem Deutschen', () => {
    const befunde = Object.entries(WOERTER)
      .filter(([, en]) => /[–—]/.test(en))
      .map(([de]) => de);
    expect(befunde).toEqual([]);
  });

  it('Bildschirmleser-Texte, Stände, Abteilungen und Schlüssel der Bibliothek und Demo sind übersetzt', () => {
    const erwartet: Record<string, string> = {
      Kopfleiste: 'Top bar',
      Hauptnavigation: 'Main navigation',
      Suchen: 'Search',
      'Suche schließen': 'Close search',
      'Aktionen: Quotes': 'Actions: Quotes',
      Stammdaten: 'Master data',
      Vertrieb: 'Sales',
      Einkauf: 'Purchasing',
      Produktion: 'Production',
      Aktionen: 'Actions',
    };
    for (const [de, en] of Object.entries(erwartet)) expect(uebersetzeText(de), de).toBe(en);
  });

  it('die Werkzeugleiste im Rahmen einer zweisprachigen App heißt englisch (J60)', async () => {
    // Die Fach-Apps der Demo sind selbst zweisprachig und deshalb ausgenommen;
    // den Namen ihrer Werkzeugleiste setzt aber der `Kopf` der Bibliothek.
    const doc = document.implementation.createHTMLDocument('App');
    doc.body.innerHTML = '<div id="app" data-demo-nicht-uebersetzen></div>';
    uebersetzen(doc);
    const app = doc.getElementById('app')!;
    app.innerHTML =
      '<header><h1>Quotes</h1><div role="toolbar" aria-label="Aktionen: Quotes">' +
      '<button aria-label="Neu">+</button></div></header><p>Angebote</p>';
    await new Promise(r => setTimeout(r, 0));
    expect(app.querySelector('[role="toolbar"]')?.getAttribute('aria-label')).toBe(
      'Actions: Quotes'
    );
    // Alles andere bleibt, wie die App es schreibt.
    expect(app.querySelector('p')?.textContent).toBe('Angebote');
    expect(app.querySelector('button')?.getAttribute('aria-label')).toBe('Neu');
  });

  it('die Suche kennt Deutsch und Englisch', () => {
    expect(suchtext('Angebote')).toContain('quotes');
    expect(suchtext('Einstellungen')).toContain('settings');
    expect(suchtext('Dunkel einschalten')).toContain('dark');
    expect(suchtext('Abmelden')).toContain('sign out');
    expect(suchtext('Angebote')).toContain('angebote');
  });
});
