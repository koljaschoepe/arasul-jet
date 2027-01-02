/** Größe und Alter alter Sicherungen in Worten, am Gerät (J86) und am Ziel (J87). */
import { formatBytes, formatDate, formatZahl } from '@/utils/formatting';

export function inStaenden(bytes: number, anzahl: number): string {
  return anzahl === 1
    ? `${formatBytes(bytes)} in ${formatZahl(1)} Stand`
    : `${formatBytes(bytes)} in ${formatZahl(anzahl)} Ständen`;
}

export function zeitraum(aeltester: string | null, neuester: string | null): string | null {
  if (!aeltester || !neuester) return null;
  return aeltester === neuester
    ? formatDate(aeltester)
    : `vom ${formatDate(aeltester)} bis ${formatDate(neuester)}`;
}
