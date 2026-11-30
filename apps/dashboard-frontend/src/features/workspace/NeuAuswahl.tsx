import { useEffect, useRef } from 'react';
import { AppSymbol } from '@/components/AppSymbol';
import { Popup, PopupEintrag, PopupGruppe } from '@marken';
import { useAuth } from '@/contexts/AuthContext';
import { useWorkspaceStore } from '@/stores/workspaceStore';
import { standFuerKlick, useMeineApps, zuLeiste, type LeistenApp } from '@/features/apps/meineApps';

/** Wie viele Apps ganz oben stehen. */
const OBEN = 3;

/** Wie viele Apps sich „Neu“ je Person merkt. */
const GEDAECHTNIS = 12;

const schluessel = (person: number | undefined) => `arasul-neu-zuletzt:${person ?? 0}`;

/**
 * Wo diese Person zuletzt über „Neu“ angelegt hat, die jüngste zuerst. Es
 * steht im Browser und nicht am Gerät: es ist eine Abkürzung, kein Datum,
 * und ein anderer Rechner fängt eben ohne an.
 */
export function zuletztAngelegt(person: number | undefined): string[] {
  try {
    const roh = window.localStorage.getItem(schluessel(person));
    const liste: unknown = roh ? JSON.parse(roh) : [];
    return Array.isArray(liste) ? liste.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function merken(person: number | undefined, appId: string): void {
  try {
    const neu = [appId, ...zuletztAngelegt(person).filter(x => x !== appId)].slice(0, GEDAECHTNIS);
    window.localStorage.setItem(schluessel(person), JSON.stringify(neu));
  } catch {
    /* ohne Speicher eben ohne Gedächtnis */
  }
}

/**
 * Zuerst, wo die Person zuletzt angelegt hat; dann die jüngsten Apps (nach
 * `seit`), ohne Datum hinten in der Ordnung des Geräts.
 */
export function nachZuletzt(apps: LeistenApp[], zuletzt: string[]): LeistenApp[] {
  const rang = (a: LeistenApp) => {
    const i = zuletzt.indexOf(a.id);
    return i < 0 ? Infinity : i;
  };
  const zeit = (a: LeistenApp) => {
    const t = a.seit ? Date.parse(a.seit) : NaN;
    return Number.isFinite(t) ? t : -Infinity;
  };
  return apps
    .map((a, i) => ({ a, i }))
    .sort(
      (x, y) =>
        (rang(x.a) === rang(y.a) ? 0 : rang(x.a) < rang(y.a) ? -1 : 1) ||
        zeit(y.a) - zeit(x.a) ||
        x.i - y.i
    )
    .map(x => x.a);
}

/**
 * Die Auswahl „Neu“ (J60, J61, `gestaltung.md`, Fassung vom 27.11.2026, Plus
 * im Dock und am Handy oben rechts): ein Glas-Popup ohne Suchfeld. Oben die
 * drei Apps, in denen diese Person zuletzt angelegt hat, darunter alle
 * weiteren. Ein Eintrag öffnet die App mit `?neu=1`: eine App, die das kennt,
 * öffnet gleich ihr Formular „Neu“ (`docs/features/APPS.md`); eine andere
 * zeigt ihre Startseite.
 */
export function NeuAuswahl() {
  const offen = useWorkspaceStore(s => s.neuOffen);
  const setzeNeu = useWorkspaceStore(s => s.setzeNeu);
  const oeffne = useWorkspaceStore(s => s.oeffne);
  const zuletztStand = useWorkspaceStore(s => s.zuletztStand);
  const ansicht = useWorkspaceStore(s => s.ansicht);
  // Wechselt die Ansicht auf anderem Weg, geht die Auswahl zu.
  const vorige = useRef(ansicht);
  useEffect(() => {
    if (vorige.current === ansicht) return;
    vorige.current = ansicht;
    setzeNeu(false);
  }, [ansicht, setzeNeu]);
  const { user } = useAuth();
  const { data } = useMeineApps();
  // Neu gelesen, wann immer die Auswahl aufgeht: eben angelegt zählt sofort.
  const zuletzt = offen ? zuletztAngelegt(user?.id) : [];
  const sortiert = nachZuletzt(zuLeiste(data ?? []), zuletzt);
  const oben = sortiert.slice(0, OBEN);
  const weitere = sortiert.slice(OBEN);

  const geh = (a: LeistenApp) => {
    setzeNeu(false);
    merken(user?.id, a.id);
    oeffne({
      type: 'app',
      appId: a.id,
      stand: standFuerKlick(a, zuletztStand[a.id]),
      title: a.name,
      ziel: '/?neu=1',
    });
  };

  return (
    <Popup
      offen={offen}
      onSchliessen={() => setzeNeu(false)}
      titel="Neu aus jeder App"
      leer={sortiert.length === 0}
      leerText="Noch keine App."
      kennzeichen="neu-popup"
    >
      <p className="px-3 pt-1 pb-2 text-lg font-medium text-foreground">Neu aus jeder App</p>
      {oben.length > 0 && (
        <PopupGruppe titel="Zuletzt angelegt">
          {oben.map(a => (
            <PopupEintrag
              key={a.id}
              bild={<AppSymbol symbol={a.symbol} klasse="size-4" />}
              titel={a.name}
              onWaehlen={() => geh(a)}
            />
          ))}
        </PopupGruppe>
      )}
      {weitere.length > 0 && (
        <PopupGruppe titel="Weitere">
          {weitere.map(a => (
            <PopupEintrag
              key={a.id}
              bild={<AppSymbol symbol={a.symbol} klasse="size-4" />}
              titel={a.name}
              onWaehlen={() => geh(a)}
            />
          ))}
        </PopupGruppe>
      )}
    </Popup>
  );
}
