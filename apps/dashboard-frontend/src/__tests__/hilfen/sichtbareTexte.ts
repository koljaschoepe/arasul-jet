/**
 * Die sichtbaren Texte der Shell, der Bibliothek und der Werkstatt, aus den
 * Quellen gelesen (geteilt von `begriffe.test.ts` und `uebersetzungen.test.ts`).
 * „Sichtbar" ist eine vorsichtige Näherung, siehe `begriffe.test.ts`.
 */
import * as ts from 'typescript';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

export const SRC = join(__dirname, '..', '..');
export const MARKEN = join(SRC, '..', '..', '..', 'packages', 'marken', 'src');
// Die Werkstatt (J44, bis J52 Entwickler-Cockpit), die mitgelieferte App, spricht dieselbe Sprache.
export const COCKPIT = join(SRC, '..', '..', 'werkstatt', 'src');

export function dateien(wurzel: string): string[] {
  const aus: string[] = [];
  for (const name of readdirSync(wurzel)) {
    const pfad = join(wurzel, name);
    if (statSync(pfad).isDirectory()) {
      if (name === '__tests__' || name === 'entwickler' || name === 'node_modules') continue;
      aus.push(...dateien(pfad));
    } else if (/\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) && !name.endsWith('.d.ts')) {
      if (pfad === join(SRC, 'begriffe.ts') || pfad.includes(join(SRC, 'lib', 'sprache'))) continue;
      aus.push(pfad);
    }
  }
  return aus;
}

/** Attribute und Schlüssel, deren Wert ein Mensch liest. */
const SICHTBAR = new Set([
  'titel',
  'title',
  'label',
  'beschriftung',
  'beschreibung',
  'description',
  'desc',
  'unterzeile',
  'hinweis',
  'erklaerung',
  'placeholder',
  'aria-label',
  'meldung',
  'fussnote',
  'text',
  'satz',
  'gruppe',
  'confirmText',
  'cancelText',
  'message',
]);

/** Attribute, deren Wert nie ein Mensch liest. */
const TECHNISCH = new Set([
  'className',
  'data-testid',
  'kennzeichen',
  'key',
  'id',
  'href',
  'to',
  'type',
  'variant',
  'size',
  'htmlFor',
  'value',
  'name',
  'role',
  'src',
  'side',
  'align',
  'queryKey',
]);

const KLASSEN_AUFRUFE = new Set(['cn', 'cva', 'clsx', 'twMerge']);

export interface Fund {
  datei: string;
  zeile: number;
  text: string;
  /** Bei zusammengesetzten Sätzen: Vorlage (ein Text) oder JSX (mehrere Textknoten). */
  art?: 'vorlage' | 'jsx';
}

export function sichtbareTexte(pfad: string): Fund[] {
  return lies(pfad).funde;
}

/**
 * Sätze, die zur Laufzeit aus Stücken entstehen (Vorlage mit `${…}` oder Text
 * und `{…}` im selben Element). `text` ist der Satz mit `7` für jeden Platz.
 * Das Wörterbuch muss sie als Ganzes kennen (ein Muster), sonst steht im
 * Englischen ein Satz aus Stücken in deutscher Wortfolge.
 */
export function zusammengesetzteSaetze(pfad: string): Fund[] {
  return lies(pfad).gesetzt;
}

/** Der Text zwischen Markup, wie JSX ihn liest: Zeilen getrimmt, Umbrüche fallen weg. */
function jsxText(roh: string): string {
  const zeilen = roh.split(/\r\n|\n|\r/);
  let aus = '';
  zeilen.forEach((z, i) => {
    let t = z.replace(/\t/g, ' ');
    if (i !== 0) t = t.replace(/^ +/, '');
    if (i !== zeilen.length - 1) t = t.replace(/ +$/, '');
    if (t) aus += (aus && i !== 0 ? ' ' : '') + t;
  });
  return aus;
}

function lies(pfad: string): { funde: Fund[]; gesetzt: Fund[] } {
  const quelle = ts.createSourceFile(
    pfad,
    readFileSync(pfad, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
    pfad.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS
  );
  const funde: Fund[] = [];
  const gesetzt: Fund[] = [];
  const zeile = (n: ts.Node) => quelle.getLineAndCharacterOfPosition(n.getStart()).line + 1;

  /** Wo steht diese Zeichenkette? `null` heißt: technisch, nicht prüfen. */
  function ort(n: ts.Node): 'sichtbar' | 'vielleicht' | null {
    let p: ts.Node | undefined = n.parent;
    while (p) {
      if (ts.isImportDeclaration(p) || ts.isExportDeclaration(p)) return null;
      // Zeichenkette als Kind (`{ok ? 'Anmelden' : 'Weiter'}`): ein Mensch liest sie.
      if (ts.isJsxExpression(p) && !ts.isJsxAttribute(p.parent)) return 'sichtbar';
      if (ts.isJsxAttribute(p)) {
        const name = p.name.getText(quelle);
        if (TECHNISCH.has(name)) return null;
        return SICHTBAR.has(name) ? 'sichtbar' : 'vielleicht';
      }
      if (ts.isPropertyAssignment(p)) {
        const name = p.name.getText(quelle).replace(/['"]/g, '');
        if (TECHNISCH.has(name)) return null;
        if (SICHTBAR.has(name)) return 'sichtbar';
      }
      if (ts.isCallExpression(p)) {
        const wer = p.expression.getText(quelle);
        if (KLASSEN_AUFRUFE.has(wer)) return null;
        if (
          /^(console|logger)\.|querySelector|addEventListener|getItem|setItem|matchMedia/.test(wer)
        )
          return null;
      }
      // `['app', 'bereich'] as Was[]`: eine Liste von Schlüsseln, kein Text.
      if (ts.isArrayLiteralExpression(p) && p.parent && ts.isAsExpression(p.parent)) return null;
      if (ts.isElementAccessExpression(p) || ts.isTypeNode(p)) return null;
      if (
        ts.isBinaryExpression(p) &&
        [
          ts.SyntaxKind.EqualsEqualsEqualsToken,
          ts.SyntaxKind.ExclamationEqualsEqualsToken,
          ts.SyntaxKind.EqualsEqualsToken,
        ].includes(p.operatorToken.kind)
      )
        return null;
      if (ts.isCaseClause(p) && p.expression === n) return null;
      p = p.parent;
    }
    return 'vielleicht';
  }

  const hatWorte = (t: string) => /\p{L}{3}/u.test(t);

  function besuche(n: ts.Node) {
    if (ts.isTemplateExpression(n) && ort(n) !== null) {
      const stuecke = [n.head.text, ...n.templateSpans.map(s => s.literal.text)];
      const roh = stuecke.join('§');
      // Mindestens ein Stück mit einem Wort, und es liest ein Mensch.
      if (
        hatWorte(roh) &&
        /\s/.test(roh.replace(/§/g, '').trim()) &&
        !/^[a-z0-9\s:/_.#-]+$/.test(roh.replace(/§/g, ''))
      ) {
        const text = stuecke.join('7');
        if (
          !/(^|\s)[a-z-]+:[a-z]|(^|\s)(flex|grid|text|bg|border|px|py|gap|size|w|h|rounded)-/.test(
            text
          )
        )
          gesetzt.push({ datei: pfad, zeile: zeile(n), text, art: 'vorlage' });
      }
    }
    if (ts.isJsxElement(n) || ts.isJsxFragment(n)) {
      const kinder = n.children;
      const ausdruecke = kinder.filter(ts.isJsxExpression);
      const hatElement = kinder.some(k => ts.isJsxElement(k) || ts.isJsxSelfClosingElement(k));
      // Ein Ausdruck mit Elementen darin (Symbol, Bedingung mit Markup) ist kein Satz.
      const markup = ausdruecke.some(k => k.expression && /</.test(k.expression.getText(quelle)));
      const textTeile = kinder.filter(ts.isJsxText).map(k => k.getText(quelle));
      if (
        ausdruecke.some(k => k.expression) &&
        !hatElement &&
        !markup &&
        textTeile.some(hatWorte)
      ) {
        const text = kinder
          .map(k => {
            if (ts.isJsxText(k)) return jsxText(quelle.text.slice(k.pos, k.end));
            const e = (k as ts.JsxExpression).expression;
            return e && (ts.isStringLiteral(e) || ts.isNoSubstitutionTemplateLiteral(e))
              ? e.text
              : '¤';
          })
          .join('')
          .replace(/¤/g, '7')
          .replace(/\s+/g, ' ')
          .trim();
        if (text !== '7' && hatWorte(text))
          gesetzt.push({ datei: pfad, zeile: zeile(n), text, art: 'jsx' });
      }
    }
    if (ts.isJsxText(n)) {
      const text = n.getText(quelle).replace(/\s+/g, ' ').trim();
      if (text) funde.push({ datei: pfad, zeile: zeile(n), text });
    } else if (
      ts.isStringLiteral(n) ||
      ts.isNoSubstitutionTemplateLiteral(n) ||
      ts.isTemplateHead(n) ||
      ts.isTemplateMiddle(n) ||
      ts.isTemplateTail(n)
    ) {
      const text = n.text;
      const wo = ort(n);
      // Eine Zeichenkette ohne Leerzeichen ist fast immer ein Schlüssel,
      // ein Pfad oder ein Wert -- es sei denn, sie steht, wo man liest.
      if (wo === 'sichtbar' || (wo === 'vielleicht' && /\s/.test(text.trim()))) {
        // Tailwind-Ketten ausserhalb von `className`/`cn()` (etwa in einem
        // Objekt mit Varianten): nur Kleinbuchstaben, Ziffern und Zeichen.
        if (
          !/[A-ZÄÖÜ]/.test(text) &&
          /(^|\s)[a-z-]+:[a-z]|(^|\s)(flex|grid|text|bg|border|px|py|p|m|mt|gap|size|w|h|rounded)-/.test(
            text
          )
        )
          return;
        funde.push({ datei: pfad, zeile: zeile(n), text });
      }
    }
    ts.forEachChild(n, besuche);
  }
  besuche(quelle);
  return { funde, gesetzt };
}

export const ALLE_SAETZE = (): Fund[] =>
  [...dateien(SRC), ...dateien(MARKEN), ...dateien(COCKPIT)].flatMap(zusammengesetzteSaetze);

export const ALLE_TEXTE = (): Fund[] =>
  [...dateien(SRC), ...dateien(MARKEN), ...dateien(COCKPIT)].flatMap(sichtbareTexte);

/**
 * Die Fehlertexte der gespielten Antworten der Demo (J55, M7): jede deutsche
 * Zeichenkette, die `fehler(status, code, text)` oder die Prüfung der
 * Stammsätze (`stammFelder`) zurückgibt. Sie erscheinen in Meldungen; im
 * Englischen müssen sie englisch sein. Texte, die der Aufruf selbst nach
 * `sprache` wählt (`sprache === 'en' ? … : …`), sind schon zweisprachig.
 */
export const DEMO_ORDNER = join(SRC, '..', 'demo');

export const DEMO_FEHLERTEXTE = (): Fund[] => {
  const aus: Fund[] = [];
  for (const name of ['antworten.ts', 'verwaltung.ts', 'betrieb.ts', 'antwortform.ts']) {
    const pfad = join(DEMO_ORDNER, name);
    const quelle = ts.createSourceFile(
      pfad,
      readFileSync(pfad, 'utf8'),
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TS
    );
    const nimm = (n: ts.Node) => {
      if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) {
        aus.push({
          datei: pfad,
          zeile: quelle.getLineAndCharacterOfPosition(n.getStart()).line + 1,
          text: n.text,
        });
      }
    };
    const besuche = (n: ts.Node, inPruefung: boolean) => {
      if (
        ts.isCallExpression(n) &&
        ts.isIdentifier(n.expression) &&
        n.expression.text === 'fehler' &&
        n.arguments[2]
      ) {
        nimm(n.arguments[2]);
      }
      const jetztPruefung =
        inPruefung || (ts.isFunctionDeclaration(n) && n.name?.text === 'stammFelder');
      if (jetztPruefung && ts.isReturnStatement(n) && n.expression) nimm(n.expression);
      ts.forEachChild(n, k => besuche(k, jetztPruefung));
    };
    besuche(quelle, false);
  }
  return aus;
};
