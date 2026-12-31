/**
 * Womit dieses Gerät rechnet, und der externe KI-Zugang (J68).
 *
 * EINE Abfrage (`GET /api/ki-zugang`) für alles, was sich nach der Betriebsart
 * richtet: die Bereiche der Verwaltung, die Flows einer App, die Fußzeile im
 * Bereich Gerät. Solange die Antwort fehlt, gilt lokale KI: so sah die
 * Oberfläche aus, bevor es eine zweite Betriebsart gab.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useApi } from '@/hooks/useApi';

const KI_ZUGANG_KEY = ['ki-zugang'] as const;

export interface KiZugang {
  name: string;
  basis_url: string;
  modell_text: string;
  modell_bild: string | null;
  gleichzeitig: number;
  /** Die letzten vier Zeichen des Schlüssels; mehr gibt das Gerät nicht heraus. */
  endet_auf: string | null;
  schluessel_hinterlegt: boolean;
}

interface Uebersicht {
  zugang: KiZugang | null;
  lokale_ki: boolean;
}

/** `schluessel` fehlt: der hinterlegte bleibt. `null`: der Anbieter braucht keinen. */
export interface KiZugangWunsch {
  name: string;
  basis_url: string;
  modell_text: string;
  modell_bild: string | null;
  gleichzeitig: number;
  schluessel?: string | null;
}

export interface Pruefung {
  ok: boolean;
  geprueft: Array<{ modell: string; ok: boolean; fehler: string | null; dauer_ms: number }>;
}

export interface KiLage {
  laedt: boolean;
  lokal: boolean;
  /** Der Zugang, den das Gerät benutzt; mit lokaler KI immer `null`. */
  zugang: KiZugang | null;
}

/** `fragen: false` für einen Aufrufer, der auch bei Mitarbeitern steht: der Weg gehört dem Administrator. */
export function useKiLage(fragen = true): KiLage {
  const api = useApi();
  const { data, isPending } = useQuery({
    queryKey: KI_ZUGANG_KEY,
    queryFn: async () =>
      (await api.get<{ data?: Uebersicht }>('/ki-zugang', { showError: false })).data ?? null,
    enabled: fragen,
    staleTime: 60_000,
    retry: false,
  });
  const lokal = data?.lokale_ki !== false;
  return { laedt: isPending, lokal, zugang: lokal ? null : (data?.zugang ?? null) };
}

export function useKiZugangAktionen() {
  const api = useApi();
  const qc = useQueryClient();
  const entwerten = () => {
    void qc.invalidateQueries({ queryKey: KI_ZUGANG_KEY });
    void qc.invalidateQueries({ queryKey: ['apps', 'modell-hinweise'] });
  };

  const speichern = useMutation({
    mutationFn: (wunsch: KiZugangWunsch) => api.put('/ki-zugang', { ...wunsch }),
    onSettled: entwerten,
  });
  const entfernen = useMutation({
    mutationFn: () => api.del('/ki-zugang'),
    onSettled: entwerten,
  });
  // Ein Modell, das beim Anbieter erst anläuft, braucht länger als die 30
  // Sekunden, nach denen `useApi` sonst aufgibt.
  const pruefen = useMutation({
    mutationFn: async () =>
      (
        await api.post<{ data: Pruefung }>('/ki-zugang/pruefen', undefined, {
          signal: AbortSignal.timeout(120_000),
        })
      ).data,
  });
  return { speichern, entfernen, pruefen };
}

/** Der Server einer Adresse, so wie ihn ein Mensch liest; `null`, wenn sie keine ist. */
export function serverVon(adresse: string): string | null {
  try {
    const url = new URL(adresse.trim());
    return /^https?:$/.test(url.protocol) ? url.host : null;
  } catch {
    return null;
  }
}

/**
 * Zeigt die neue Adresse auf einen anderen Server? Dann gilt der hinterlegte
 * Schlüssel dort nicht, und das Gerät verlangt eine Angabe dazu.
 */
export function andererServer(bisher: string | undefined, neu: string): boolean {
  if (!bisher || !serverVon(neu)) return false;
  return !serverVon(bisher) || new URL(bisher).origin !== new URL(neu.trim()).origin;
}
