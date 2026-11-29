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
}

export function sichtbareTexte(pfad: string): Fund[] {
  const quelle = ts.createSourceFile(
    pfad,
    readFileSync(pfad, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
    pfad.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS
  );
  const funde: Fund[] = [];
  const zeile = (n: ts.Node) => quelle.getLineAndCharacterOfPosition(n.getStart()).line + 1;

  /** Wo steht diese Zeichenkette? `null` heißt: technisch, nicht prüfen. */
  function ort(n: ts.Node): 'sichtbar' | 'vielleicht' | null {
    let p: ts.Node | undefined = n.parent;
    while (p) {
      if (ts.isImportDeclaration(p) || ts.isExportDeclaration(p)) return null;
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

  function besuche(n: ts.Node) {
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
  return funde;
}

export const ALLE_TEXTE = (): Fund[] =>
  [...dateien(SRC), ...dateien(MARKEN), ...dateien(COCKPIT)].flatMap(sichtbareTexte);
