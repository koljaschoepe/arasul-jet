/**
 * Die Formen einer gespielten Antwort (J46, J55): Zeitstempel, Erfolg, Fehler.
 * Eigene Datei, weil `antworten.ts` und `verwaltung.ts` sie beide brauchen.
 */
import type { Antwort } from './antworten';

export const jetzt = () => new Date().toISOString();

export const ok = (data: unknown, status = 200, extra: Record<string, unknown> = {}): Antwort => ({
  status,
  json: { data, ...extra, timestamp: jetzt() },
});

export const fehler = (status: number, code: string, message: string): Antwort => ({
  status,
  json: { error: { code, message }, timestamp: jetzt() },
});
