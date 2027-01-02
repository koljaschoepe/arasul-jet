/**
 * Die Schlüssel für das Ara-Kit (J83): alle gültigen, anlegen, widerrufen.
 *
 * Den Klartext nennt nur die Antwort auf das Anlegen. Er geht an den Dialog und
 * bleibt nicht im Zwischenspeicher der Abfragen.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useApi } from '@/hooks/useApi';

const KIT_SCHLUESSEL_KEY = ['kit-schluessel'] as const;

export type KitBereich = 'app:deploy' | 'system:update' | 'feedback:agent';

export interface KitSchluessel {
  id: number;
  /** Die ersten Zeichen. Kein Geheimnis, nur ein Wiedererkennen. */
  praefix: string;
  name: string;
  bereiche: string[];
  /** `false`: ohne einen Bereich des Kits, für andere Programme an der Schnittstelle. */
  fuer_kit: boolean;
  herkunft: 'einrichtung' | 'geraet' | 'verwaltung' | 'schnittstelle';
  /** Das Konto, dem er gehört. */
  konto: string | null;
  angelegt_am: string;
  /** `null` heißt „noch nie benutzt“. */
  zuletzt_benutzt_am: string | null;
  /** `null` heißt „läuft nicht ab“. */
  laeuft_ab_am: string | null;
}

export interface NeuerSchluessel {
  name: string;
  schluessel: string;
  ersetzt: { name: string } | null;
}

export interface SchluesselWunsch {
  name: string;
  bereich: KitBereich;
  ersetzt?: number;
}

export function useKitSchluessel() {
  const api = useApi();
  return useQuery({
    queryKey: KIT_SCHLUESSEL_KEY,
    queryFn: async () =>
      (await api.get<{ data?: KitSchluessel[] }>('/kit-schluessel', { showError: false })).data ??
      [],
  });
}

export function useKitSchluesselAktionen() {
  const api = useApi();
  const qc = useQueryClient();
  // Auch nach einem Fehler: ein 404 oder 409 heißt, dass die Liste veraltet ist.
  const entwerten = () => void qc.invalidateQueries({ queryKey: KIT_SCHLUESSEL_KEY });
  const anlegen = useMutation({
    mutationFn: async (wunsch: SchluesselWunsch) =>
      (await api.post<{ data: NeuerSchluessel }>('/kit-schluessel', { ...wunsch })).data,
    onSettled: entwerten,
    gcTime: 0,
  });
  const widerrufen = useMutation({
    mutationFn: (id: number) => api.del(`/kit-schluessel/${id}`),
    onSettled: entwerten,
  });
  return { anlegen, widerrufen };
}
