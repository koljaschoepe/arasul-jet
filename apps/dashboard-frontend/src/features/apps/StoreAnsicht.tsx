/**
 * Der Store (J60, `gestaltung.md`, Fassung vom 27.11.2026, „App-Start und
 * Store“): die Apps des Geräts nach Abteilung, ganz oben eine Reihe „Neu“.
 *
 * Jeder baut und reicht ein; eine neue App erscheint zuerst im Test, und ein
 * Admin gibt sie frei (Verwaltung, Apps). Wer den Test sehen darf, sieht sie
 * hier schon und erkennt sie am Wort „Im Test“.
 *
 * Die Abteilung kommt aus dem freiwilligen Feld `abteilung` in `app.json`
 * (Kontrakt 15, der Fingerabdruck in `appKontrakt.test.js` hält das fest).
 * Eine App ohne das Feld steht unter „Weitere“. Jede App steht genau einmal:
 * eine neue nur unter „Neu“ (mit ihrer Abteilung), sonst unter ihrer
 * Abteilung (ohne sie zu wiederholen).
 */
import { useEffect, useMemo } from 'react';
import { AppWindow } from '@marken/symbole';
import { Karte, Kopf, Leerzustand } from '@marken';
import { SkeletonText } from '@/components/ui/Skeleton';
import { AppSymbol } from '@/components/AppSymbol';
import { useWorkspaceStore } from '@/stores/workspaceStore';
import { ersterSchrittSetzen } from './ersteSchritte';
import { standFuerKlick, useMeineApps, zuLeiste, type LeistenApp } from './meineApps';

/** Wie lange eine App „neu“ heißt. */
const NEU_TAGE = 14;
const WEITERE = 'Weitere';

export function istNeu(app: Pick<LeistenApp, 'seit'>, jetzt = Date.now()): boolean {
  if (!app.seit) return false;
  const t = Date.parse(app.seit);
  return Number.isFinite(t) && jetzt - t < NEU_TAGE * 86_400_000;
}

/** Die Apps je Abteilung, alphabetisch, „Weitere“ zuletzt. */
export function nachAbteilung(apps: LeistenApp[]): [string, LeistenApp[]][] {
  const karte = new Map<string, LeistenApp[]>();
  for (const a of apps) {
    const k = a.abteilung?.trim() || WEITERE;
    karte.set(k, [...(karte.get(k) ?? []), a]);
  }
  return [...karte.entries()].sort(([x], [y]) =>
    x === WEITERE ? 1 : y === WEITERE ? -1 : x.localeCompare(y, 'de')
  );
}

/**
 * `mitAbteilung`: nur in der Reihe „Neu“. Unter der Überschrift einer
 * Abteilung stünde sie doppelt (Bildprüfung J62).
 */
function AppKarte({ app, mitAbteilung }: { app: LeistenApp; mitAbteilung: boolean }) {
  const oeffne = useWorkspaceStore(s => s.oeffne);
  const zuletztStand = useWorkspaceStore(s => s.zuletztStand);
  const nurTest = !app.staende.includes('live');
  return (
    <Karte
      titel={app.name}
      symbol={<AppSymbol symbol={app.symbol} klasse="size-5" />}
      kennzeichen={`store-app-${app.id}`}
      onKlick={() =>
        oeffne({
          type: 'app',
          appId: app.id,
          stand: standFuerKlick(app, zuletztStand[app.id]),
          title: app.name,
        })
      }
    >
      {nurTest ? (
        <span className="font-medium text-primary">Im Test</span>
      ) : mitAbteilung ? (
        (app.abteilung ?? '')
      ) : (
        ''
      )}
    </Karte>
  );
}

function Reihe({
  titel,
  apps,
  kennung,
  liste,
}: {
  titel: string;
  apps: LeistenApp[];
  kennung: string;
  /** Eine Abteilung steht als Liste, eine Zeile je App; „Neu“ als Reihe von Karten. */
  liste?: boolean;
}) {
  return (
    <section aria-labelledby={kennung} className="mb-8" data-testid={kennung}>
      <h2 id={kennung} className="mb-2 text-sm font-medium text-foreground">
        {titel}
      </h2>
      <div
        className={
          liste
            ? 'grid grid-cols-1 gap-ui-2'
            : 'grid grid-cols-[repeat(auto-fill,minmax(min(100%,240px),1fr))] gap-ui-2'
        }
      >
        {apps.map(a => (
          <AppKarte key={`${kennung}-${a.id}`} app={a} mitAbteilung={!liste} />
        ))}
      </div>
    </section>
  );
}

export function StoreAnsicht() {
  const { data, isLoading } = useMeineApps();
  useEffect(() => ersterSchrittSetzen('store'), []);
  const apps = useMemo(() => zuLeiste(data ?? []), [data]);
  const neu = apps.filter(a => istNeu(a));
  // Jede App steht einmal: was unter „Neu“ steht, fehlt in seiner Abteilung.
  const gruppen = nachAbteilung(apps.filter(a => !istNeu(a)));

  return (
    <div
      className="mx-auto max-w-[70rem] px-[clamp(16px,4vw,24px)] pt-[10px] pb-24"
      data-testid="store-seite"
    >
      <Kopf titel="Store" beschreibung="Alle Apps Ihres Geräts, nach Abteilung." />
      {isLoading ? (
        <SkeletonText lines={3} />
      ) : apps.length === 0 ? (
        <Leerzustand
          symbol={<AppWindow />}
          titel="Noch keine App"
          beschreibung="Eine neue App erscheint zuerst im Test. Ein Administrator gibt sie frei."
        />
      ) : (
        <>
          {neu.length > 0 && <Reihe titel="Neu" apps={neu} kennung="store-neu" />}
          {gruppen.map(([abteilung, liste]) => (
            <Reihe
              key={abteilung}
              titel={abteilung}
              apps={liste}
              liste
              kennung={`store-abt-${abteilung}`}
            />
          ))}
        </>
      )}
    </div>
  );
}
