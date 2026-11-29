import { useCallback, useEffect } from 'react';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/contexts/AuthContext';
import { istSprache, spracheSpeicherSchreiben, spracheVonHier, type Sprache } from './sprache';

/** Die Sprache, in der diese Seite geladen wurde (ändert sich nur durch Neuladen). */
const GELADEN: Sprache = typeof window === 'undefined' ? 'de' : spracheVonHier();

/**
 * Die Sprache des Angemeldeten, lesen und setzen -- wie `useTheme`: die Quelle
 * ist der Benutzer aus dem `AuthContext`.
 *
 * Ändert sich die Sprache, lädt die Seite neu. Das Wörterbuch überschreibt
 * Texte im fertigen DOM; zurück auf Deutsch (oder in eine App im Rahmen, die
 * ihre Sprache beim Laden liest) geht nur mit einem frischen Aufbau.
 */
export function useSprache() {
  const { user, isAuthenticated, benutzerAktualisieren } = useAuth();
  const api = useApi();

  const gewaehlt: Sprache | null = istSprache(user?.sprache) ? user.sprache : null;
  const sprache: Sprache = gewaehlt ?? GELADEN;

  const setSprache = useCallback(
    async (neu: Sprache) => {
      const antwort = await api.put<{ data: { sprache: Sprache } }>('/darstellung', {
        sprache: neu,
      });
      const bestaetigt = antwort?.data?.sprache ?? neu;
      spracheSpeicherSchreiben(bestaetigt);
      benutzerAktualisieren({ sprache: bestaetigt });
      if (bestaetigt !== GELADEN) window.location.reload();
    },
    [api, benutzerAktualisieren]
  );

  // Hat die Sitzung eine andere Sprache als die geladene Seite (anderer
  // Rechner, anderer Browser), gilt die des Menschen: merken, einmal neu laden.
  useEffect(() => {
    if (!isAuthenticated || !gewaehlt) return;
    spracheSpeicherSchreiben(gewaehlt);
    if (gewaehlt !== GELADEN) window.location.reload();
  }, [isAuthenticated, gewaehlt]);

  return { sprache, gewaehlt, setSprache } as const;
}
