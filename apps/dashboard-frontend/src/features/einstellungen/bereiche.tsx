import { Lock, Monitor, Palette, ShieldCheck, User } from '@marken/symbole';

/**
 * Die Bereiche der Einstellungen, in dieser Reihenfolge (`frontend.md`).
 * Eine eigene Datei, weil zwei sie lesen: die Einstellungen selbst und die
 * Befehlspalette der Shell (J51), die dafür nicht die ganze Seite laden soll.
 */
const BEREICHE = [
  { id: 'profil', name: 'Profil', symbol: <User />, gruppe: 'Konto' },
  { id: 'passwort', name: 'Passwort', symbol: <Lock />, gruppe: 'Konto' },
  { id: 'zweiter-faktor', name: 'Zweiter Faktor', symbol: <ShieldCheck />, gruppe: 'Konto' },
  { id: 'rechner', name: 'Angemeldete Rechner', symbol: <Monitor />, gruppe: 'Konto' },
  { id: 'erscheinungsbild', name: 'Erscheinungsbild', symbol: <Palette />, gruppe: 'Darstellung' },
] as const;

export type BereichId = (typeof BEREICHE)[number]['id'];

/** Den zweiten Faktor richtet die Verwaltung ein; wer ihn hat, behält den Weg dorthin. */
export function bereicheFuerPerson(rolle: string | undefined, hatZweitenFaktor = false) {
  return BEREICHE.filter(b => b.id !== 'zweiter-faktor' || rolle === 'admin' || hatZweitenFaktor);
}
