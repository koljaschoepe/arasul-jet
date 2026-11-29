import { useEffect, useState } from 'react';
import { useApi } from '@/hooks/useApi';
import { zielSaeubern, type AppStand } from '@/stores/workspaceStore';
import type { MeineApp } from '@/features/apps/meineApps';

/**
 * Die Suche über die Datensätze der Apps (J58, M7, Gruppe „Inhalte“).
 *
 * Kein Proxy: das Frontend fragt die Apps aus `/api/apps/meine` parallel
 * selbst (gleiche Herkunft, Forward-Auth). Jede App filtert nach Person und
 * Rolle genau wie in ihren Listen; was sie nicht liefert, gibt es hier nicht.
 * Eine langsame oder kaputte App stört die übrigen nicht: nach etwa 800 ms
 * bricht ihre Anfrage ab, ihr Fehler zählt als „keine Treffer“.
 *
 * Gefragt wird im Livestand jeder App, die `suche: true` meldet; für die
 * gerade im Test offene App zusätzlich ihr Teststand (Treffer tragen „Test“).
 */

const MIN_ZEICHEN = 2;
const ENTPRELLEN_MS = 200;
const ABBRUCH_MS = 800;
/** Der Vertrag: höchstens zehn Treffer je App, mehr nimmt die Shell nicht an. */
const JE_APP = 10;
/**
 * Im Popup stehen je App höchstens drei: eine App mit vielen Treffern
 * verdrängt sonst alle anderen und die Gruppen darunter.
 */
const ANZEIGE_JE_APP = 3;
/** Höchstens so viele Treffer insgesamt im Popup. */
const INSGESAMT = 20;

export interface InhaltsTreffer {
  /** Eindeutig über alle Apps: `<app>:<stand>:<nr>`. */
  schluessel: string;
  appId: string;
  appName: string;
  stand: AppStand;
  titel: string;
  unterzeile?: string;
  art?: string;
  /** Relativ zur App, mit führendem `/` (schon gesäubert). */
  pfad: string;
}

interface Ziel {
  appId: string;
  appName: string;
  stand: AppStand;
}

/**
 * Wohin die Frage geht. Die Werkstatt hat kein Backend: ihre Meldungen
 * durchsucht das Gerät (`GET /api/werkstatt/suche`). Der Weg geht durch
 * `useApi` (Basis `/api`), ein `..` führt aus der Basis zu den Apps; der
 * Browser löst ihn vor dem Senden auf.
 */
export function sucheWeg(appId: string, stand: AppStand, q: string, limit = JE_APP): string {
  const abfrage = `?q=${encodeURIComponent(q)}&limit=${limit}`;
  if (appId === 'werkstatt') return `/werkstatt/suche${abfrage}`;
  const test = stand === 'test' ? '/test' : '';
  return `/../apps/${encodeURIComponent(appId)}${test}/api/suche${abfrage}`;
}

/** Die Stände, die zu fragen sind. */
export function suchZiele(apps: MeineApp[], testOffen?: string | null): Ziel[] {
  const ziele: Ziel[] = [];
  for (const app of apps) {
    if (app.live?.suche) ziele.push({ appId: app.id, appName: app.name, stand: 'live' });
    if (testOffen === app.id && app.test?.suche) {
      ziele.push({ appId: app.id, appName: app.name, stand: 'test' });
    }
  }
  return ziele;
}

/** Die Antwort einer App in Treffer: was nicht passt, fällt weg, nichts wirft. */
export function zuTreffern(ziel: Ziel, antwort: unknown): InhaltsTreffer[] {
  const liste = (antwort as { data?: unknown } | null)?.data;
  if (!Array.isArray(liste)) return [];
  const treffer: InhaltsTreffer[] = [];
  for (const [i, roh] of liste.slice(0, JE_APP).entries()) {
    const z = roh as Record<string, unknown> | null;
    if (!z || typeof z.titel !== 'string' || !z.titel.trim()) continue;
    const pfad = zielSaeubern(typeof z.pfad === 'string' ? z.pfad : '/');
    if (!pfad) continue;
    treffer.push({
      schluessel: `${ziel.appId}:${ziel.stand}:${i}`,
      appId: ziel.appId,
      appName: ziel.appName,
      stand: ziel.stand,
      titel: z.titel.trim().slice(0, 120),
      unterzeile: typeof z.unterzeile === 'string' ? z.unterzeile.slice(0, 160) : undefined,
      art: typeof z.art === 'string' ? z.art.slice(0, 40) : undefined,
      pfad,
    });
  }
  return treffer;
}

/**
 * Die Treffer zur Frage. Unter zwei Zeichen: keine Anfrage. Jede neue Frage
 * bricht die alten Anfragen ab; die Antworten laufen einzeln ein, damit die
 * schnelle App nicht auf die langsame wartet.
 */
export function useInhaltsSuche(
  frage: string,
  apps: MeineApp[],
  aktiv: boolean,
  testOffen?: string | null
): { treffer: InhaltsTreffer[]; laedt: boolean } {
  const api = useApi();
  const [ergebnis, setErgebnis] = useState<{ q: string; treffer: InhaltsTreffer[] }>({
    q: '',
    treffer: [],
  });
  const [laedt, setLaedt] = useState(false);
  const q = frage.trim();
  const ziele = suchZiele(apps, testOffen);
  const zielSchluessel = ziele.map(z => `${z.appId}:${z.stand}`).join(',');

  useEffect(() => {
    if (!aktiv || q.length < MIN_ZEICHEN || !zielSchluessel) {
      setErgebnis(alt => (alt.treffer.length ? { q: '', treffer: [] } : alt));
      setLaedt(false);
      return;
    }
    const abbruch = new AbortController();
    setLaedt(true);
    const timer = setTimeout(() => {
      let offen = ziele.length;
      const nach = new Map<string, InhaltsTreffer[]>();
      const zeige = () =>
        setErgebnis({
          q,
          // In der Reihenfolge der Apps, nicht der Ankunft: sonst springt die Liste.
          treffer: ziele
            .flatMap(z => (nach.get(`${z.appId}:${z.stand}`) ?? []).slice(0, ANZEIGE_JE_APP))
            .slice(0, INSGESAMT),
        });
      for (const ziel of ziele) {
        const einzeln = new AbortController();
        const frist = setTimeout(() => einzeln.abort(), ABBRUCH_MS);
        const ende = () => {
          clearTimeout(frist);
          if (abbruch.signal.aborted) return;
          offen -= 1;
          if (offen <= 0) setLaedt(false);
        };
        abbruch.signal.addEventListener('abort', () => einzeln.abort());
        api
          .get<unknown>(sucheWeg(ziel.appId, ziel.stand, q), {
            signal: einzeln.signal,
            showError: false,
          })
          .then(antwort => {
            if (abbruch.signal.aborted) return;
            nach.set(`${ziel.appId}:${ziel.stand}`, zuTreffern(ziel, antwort));
            zeige();
          })
          .catch(() => {
            /* Eine App, die nicht antwortet, stört die übrigen nicht. */
          })
          .finally(ende);
      }
    }, ENTPRELLEN_MS);
    return () => {
      clearTimeout(timer);
      abbruch.abort();
    };
    // `ziele` hängt an `zielSchluessel`; die Liste selbst ist bei jedem Render neu.
  }, [q, aktiv, zielSchluessel, api]);

  return { treffer: ergebnis.q === q ? ergebnis.treffer : [], laedt };
}

/** Eine Gruppe im Popup: die Treffer einer App in einem Stand. */
export interface InhaltsGruppe {
  schluessel: string;
  titel: string;
  symbol: string | null;
  treffer: InhaltsTreffer[];
}

/**
 * Die Treffer je App und Stand zu Gruppen „Inhalte · <App>“, in der Reihenfolge
 * der Antworten. Die App steht in der Überschrift und nicht in jeder Zeile:
 * so bleibt die Unterzeile für Nummer, Stand und den Grund des Treffers.
 */
export function gruppiereInhalte(
  treffer: InhaltsTreffer[],
  apps: { id: string; symbol: string | null }[]
): InhaltsGruppe[] {
  const gruppen: InhaltsGruppe[] = [];
  for (const t of treffer) {
    const schluessel = `${t.appId}:${t.stand}`;
    let g = gruppen.find(x => x.schluessel === schluessel);
    if (!g) {
      g = {
        schluessel,
        titel: `Inhalte · ${t.appName}${t.stand === 'test' ? ' (Test)' : ''}`,
        symbol: apps.find(a => a.id === t.appId)?.symbol ?? null,
        treffer: [],
      };
      gruppen.push(g);
    }
    g.treffer.push(t);
  }
  return gruppen;
}
