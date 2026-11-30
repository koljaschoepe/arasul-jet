import { useEffect, useRef, type ReactNode } from 'react';
import {
  History,
  House,
  Inbox,
  MessageSquarePlus,
  Settings,
  ShieldCheck,
  ShoppingBag,
  SquareTerminal,
} from '@marken/symbole';
import { Ebene, Liste, ListenEintrag } from '@marken';
import { AppSymbol } from '@/components/AppSymbol';
import { useAuth } from '@/contexts/AuthContext';
import { useOffeneFreigaben } from '@/hooks/useOffeneFreigaben';
import { useWorkspaceStore, type Ansicht } from '@/stores/workspaceStore';
import { standFuerKlick, useMeineApps, zuLeiste } from '@/features/apps/meineApps';
import { springeZu } from './springeZu';

/** Ein Symbol der Seiten auf dem zarten Quadrat, wie das einer App. */
function SeitenSymbol({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex size-8 items-center justify-center rounded-lg bg-primary/12 text-primary [&>svg]:size-4">
      {children}
    </span>
  );
}

/**
 * Das Menü am Handy (Klickentwurf 8, `gestaltung.md`, Fassung vom
 * 30.11.2026): oben links auf Start und Store, ein Blatt von unten mit allen
 * Seiten und allen Apps, gruppiert. Es ersetzt das Dock unter 900 px; am
 * Rechner gibt es dieses Blatt nicht. Die Demo hängt ihre Punkte unten an
 * (`demo/kapsel.ts`, `data-testid="menue-blatt"`).
 */
export function MenueBlatt() {
  const offen = useWorkspaceStore(s => s.menueOffen);
  const setzeMenue = useWorkspaceStore(s => s.setzeMenue);
  const ansicht = useWorkspaceStore(s => s.ansicht);
  const oeffne = useWorkspaceStore(s => s.oeffne);
  const zuletztStand = useWorkspaceStore(s => s.zuletztStand);
  const stosseRueckmeldungAn = useWorkspaceStore(s => s.stosseRueckmeldungAn);
  const { user } = useAuth();
  const { data: apps } = useMeineApps();
  const { data: freigaben } = useOffeneFreigaben();
  const offeneZahl = freigaben?.length ?? 0;

  // Wechselt die Ansicht auf anderem Weg (Zurück im Browser, Suche), geht das Blatt zu.
  const vorige = useRef(ansicht);
  useEffect(() => {
    if (vorige.current === ansicht) return;
    vorige.current = ansicht;
    setzeMenue(false);
  }, [ansicht, setzeMenue]);

  const geh = (a: Ansicht, stelle?: string) => {
    setzeMenue(false);
    oeffne(a);
    if (stelle) springeZu(stelle);
  };

  return (
    <Ebene
      offen={offen}
      onSchliessen={() => setzeMenue(false)}
      titel="Menü"
      kennzeichen="menue-blatt"
    >
      <div className="flex flex-col gap-4 pb-2">
        <Liste beschriftung="Seiten">
          <ListenEintrag
            titel="Start"
            symbol={
              <SeitenSymbol>
                <House />
              </SeitenSymbol>
            }
            aktiv={ansicht.type === 'dashboard'}
            onKlick={() => geh({ type: 'dashboard' })}
            kennzeichen="menue-start"
          />
          <ListenEintrag
            titel="Für Sie"
            symbol={
              <SeitenSymbol>
                <Inbox />
              </SeitenSymbol>
            }
            hinweis={offeneZahl > 0 ? `${offeneZahl} offen` : undefined}
            onKlick={() => geh({ type: 'dashboard' }, 'fuer-sie')}
            kennzeichen="menue-fuer-sie"
          />
          <ListenEintrag
            titel="Store"
            symbol={
              <SeitenSymbol>
                <ShoppingBag />
              </SeitenSymbol>
            }
            aktiv={ansicht.type === 'store'}
            onKlick={() => geh({ type: 'store' })}
            kennzeichen="menue-store"
          />
          <ListenEintrag
            titel="Zuletzt"
            symbol={
              <SeitenSymbol>
                <History />
              </SeitenSymbol>
            }
            onKlick={() => geh({ type: 'dashboard' }, 'zuletzt')}
            kennzeichen="menue-zuletzt"
          />
          <ListenEintrag
            titel="Rückmeldung geben"
            symbol={
              <SeitenSymbol>
                <MessageSquarePlus />
              </SeitenSymbol>
            }
            onKlick={() => {
              setzeMenue(false);
              // Erst wenn das Blatt weg ist, damit es nicht mit aufs Foto kommt.
              window.setTimeout(stosseRueckmeldungAn, 260);
            }}
            kennzeichen="menue-rueckmeldung"
          />
          <ListenEintrag
            titel="Einstellungen"
            symbol={
              <SeitenSymbol>
                <Settings />
              </SeitenSymbol>
            }
            aktiv={ansicht.type === 'settings'}
            onKlick={() => geh({ type: 'settings' })}
            kennzeichen="menue-einstellungen"
          />
          {user?.role === 'admin' && (
            <ListenEintrag
              titel="Verwaltung"
              symbol={
                <SeitenSymbol>
                  <ShieldCheck />
                </SeitenSymbol>
              }
              aktiv={ansicht.type === 'verwaltung'}
              onKlick={() => geh({ type: 'verwaltung' })}
              kennzeichen="menue-verwaltung"
            />
          )}
          {user?.entwickler === true && (
            <ListenEintrag
              titel="Terminal"
              symbol={
                <SeitenSymbol>
                  <SquareTerminal />
                </SeitenSymbol>
              }
              aktiv={ansicht.type === 'terminal'}
              onKlick={() => geh({ type: 'terminal' })}
              kennzeichen="menue-terminal"
            />
          )}
        </Liste>
        {apps && apps.length > 0 && (
          <Liste beschriftung="Apps">
            {zuLeiste(apps).map(a => (
              <ListenEintrag
                key={a.id}
                titel={a.name}
                symbol={
                  <span className="inline-flex size-8 items-center justify-center rounded-lg bg-primary/12 text-primary">
                    <AppSymbol symbol={a.symbol} klasse="size-4" />
                  </span>
                }
                hinweis={
                  a.staende.length === 1 && a.staende[0] === 'test'
                    ? 'Test'
                    : (a.abteilung ?? undefined)
                }
                aktiv={ansicht.type === 'app' && ansicht.appId === a.id}
                onKlick={() =>
                  geh({
                    type: 'app',
                    appId: a.id,
                    stand: standFuerKlick(a, zuletztStand[a.id]),
                    title: a.name,
                  })
                }
                kennzeichen={`menue-app-${a.id}`}
              />
            ))}
          </Liste>
        )}
        <div data-testid="menue-blatt-anhang" className="contents" />
      </div>
    </Ebene>
  );
}
