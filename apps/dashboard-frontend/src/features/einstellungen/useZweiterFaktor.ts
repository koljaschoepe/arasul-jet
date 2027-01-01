/**
 * Der eigene zweite Faktor (J75): Zustand und die Handgriffe unter
 * `/api/auth/zweiter-faktor`. Geheimnis, Codes und Ordner-Passwort kommen je
 * einmal als Antwort und bleiben im Zustand der Seite, nie im Abfragespeicher.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useApi } from '@/hooks/useApi';

interface ZweiterFaktorStand {
  aktiv: boolean;
  aktivSeit: string | null;
  codesUebrig: number;
  /** Öffentliches Gerät und Administrator: ohne ihn öffnet sich nichts (J71). */
  pflicht?: boolean;
  /** Gibt es auf diesem Gerät einen Firmenordner mit eigener Anmeldung? */
  firmenordner: boolean;
}

export interface Einrichtung {
  geheimnis: string;
  /** `otpauth://…`, der Inhalt des QR-Codes. */
  adresse: string;
}

const WEG = '/auth/zweiter-faktor';
const KEY = ['zweiter-faktor'] as const;

export function useZweiterFaktor() {
  const api = useApi();
  return useQuery({
    queryKey: KEY,
    queryFn: async () =>
      (await api.get<{ data: ZweiterFaktorStand }>(WEG, { showError: false })).data,
    staleTime: 30_000,
  });
}

/** Ein Handgriff; danach ist der Zustand veraltet, auch nach einem Fehler. */
export function useZweiterFaktorTun<Antwort>(
  was: 'einrichten' | 'aktivieren' | 'codes' | 'ordner-passwort' | 'aus'
) {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (rumpf: { passwort?: string; einmalcode?: string }) =>
      (await api.post<{ data: Antwort }>(`${WEG}/${was}`, rumpf, { showError: false })).data,
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: KEY });
    },
  });
}
