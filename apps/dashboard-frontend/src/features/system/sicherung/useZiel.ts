/**
 * Das Ziel außer Haus (J76): prüfen, eintragen, übertragen, entfernen, und der
 * Schlüssel zum Wegschließen. Der Zustand selbst kommt mit `useSicherungStatus`
 * (`status.ziel`); nach jedem Ausgang wird er neu gelesen.
 */
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useApi } from '@/hooks/useApi';
import { SICHERUNG_STATUS_KEY, STAENDE_KEY, type Stand } from './useSicherung';

export type ZielAngaben =
  | {
      art: 'sftp';
      host: string;
      port: number;
      benutzer: string;
      pfad: string;
      passwort?: string;
      ssh_schluessel?: string;
      fingerabdruck?: string;
    }
  | {
      art: 's3';
      endpunkt: string;
      bucket: string;
      region: string;
      pfad: string;
      zugangs_id: string;
      geheimnis: string;
    };

/** Was `POST /api/backup/ziel/pruefen` sagt. */
export interface Pruefergebnis {
  erfolg: boolean;
  /** Stände, die zum Schlüssel dieses Geräts schon am Ziel liegen. */
  staende?: number;
  art?: string;
  text?: string;
  fingerabdruck?: string | null;
}

/** Ein Ziel, das nicht antwortet, hält das Gerät bis zu einigen Minuten hin. */
const PRUEFEN_ZEITGRENZE_MS = 11 * 60_000;
const STAENDE_ZEITGRENZE_MS = 31 * 60_000;

/** Ein Aufruf unter `/backup/ziel`, danach sind Status und Stände zu erneuern. */
function useZielAufruf<Ein, Aus>(
  rufe: (api: ReturnType<typeof useApi>, ein: Ein) => Promise<{ data: Aus }>
) {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (ein: Ein) => (await rufe(api, ein)).data,
    onSettled: () => {
      qc.invalidateQueries({ queryKey: SICHERUNG_STATUS_KEY });
      qc.invalidateQueries({ queryKey: [...STAENDE_KEY, 'ziel'] });
    },
  });
}

export const useZielPruefen = () =>
  useZielAufruf<ZielAngaben, Pruefergebnis>((api, ziel) =>
    api.post(
      '/backup/ziel/pruefen',
      { ziel },
      { showError: false, signal: AbortSignal.timeout(PRUEFEN_ZEITGRENZE_MS) }
    )
  );

export const useZielSetzen = () =>
  useZielAufruf<{ ziel: ZielAngaben; passwort: string }, { wartet: boolean }>((api, body) =>
    api.put('/backup/ziel', body, {
      showError: false,
      signal: AbortSignal.timeout(PRUEFEN_ZEITGRENZE_MS),
    })
  );

export const useZielEntfernen = () =>
  useZielAufruf<string, { erfolg: boolean }>((api, passwort) =>
    api.post('/backup/ziel/entfernen', { passwort }, { showError: false })
  );

export const useZielUebertragen = () =>
  useZielAufruf<{ fortsetzen: boolean }, { angestossen: boolean }>((api, body) =>
    api.post('/backup/ziel/uebertragen', body, { showError: false })
  );

export const useSchluesselZeigen = () =>
  useZielAufruf<string, { code: string }>((api, passwort) =>
    api.post('/backup/ziel/schluessel', { passwort }, { showError: false })
  );

export const useSchluesselVerwahrt = () =>
  useZielAufruf<void, { erfolg: boolean }>(api =>
    api.post('/backup/ziel/schluessel/bestaetigt', null, { showError: false })
  );

/** Die Stände am Ziel frisch lesen, mit Code die einer früheren Installation. */
export function useZielStaendeLesen() {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (wiederherstellungscode: string) => {
      const code = wiederherstellungscode.trim();
      const res = await api.post<{ data: Stand[] }>(
        '/backup/ziel/staende',
        code ? { wiederherstellungscode: code } : {},
        { showError: false, signal: AbortSignal.timeout(STAENDE_ZEITGRENZE_MS) }
      );
      return res.data ?? [];
    },
    onSuccess: staende => qc.setQueryData([...STAENDE_KEY, 'ziel'], staende),
  });
}
