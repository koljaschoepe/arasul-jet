import { create } from 'zustand';

/**
 * Läuft auf diesem Gerät gerade das Löschen vor der Weitergabe (J81)?
 *
 * Steht hier eine Kennung, zeigt `App.tsx` nur noch den Bericht: Anmeldung,
 * Datenbank und Shell gibt es dann nicht mehr. Mit der Kennung, die der Start
 * einmal ausgab, fragt die Seite den Stand ab.
 */
interface WeitergabeZustand {
  kennung: string | null;
  beginne: (kennung: string) => void;
}

export const useWeitergabeStore = create<WeitergabeZustand>(set => ({
  kennung: null,
  beginne: kennung => set({ kennung }),
}));
