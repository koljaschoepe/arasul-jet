/**
 * Die Form jeder Fach-App der Demo, nach dem einen Muster (J61, M7,
 * Klickentwurf 7 und 8): oben der Seitenkopf, darunter die Reiter
 * „Übersicht“ (und „Kalender“, wo Termine das Wesentliche sind) und
 * „Auswertung“. Die Übersicht zeigt eine Zeile Kennzahlen und die Stufen
 * der App, am Rechner als Board, am Handy als Liste mit den Stufen als
 * Zwischenüberschrift; jede Karte nur mit Titel und Nummer. Karten lassen
 * sich frei auf jede Stufe ziehen (Maus sofort, Finger nach 400 ms), eine
 * Stufe neben dem Ablauf fragt nach dem Grund. Ein Klick öffnet den
 * Datensatz als Blatt: Stufenleiste, EINE Hauptaktion, Reiter „Daten |
 * Anhänge | Notizen“, kein Verlauf.
 *
 * Die Stufen legt fest, wer die App baut (`STAENDE`, `AUS_STAENDE`,
 * `FREIGABE_STAND`); eine Änderung ist eine neue Fassung, und die gibt ein
 * Admin frei. Mit `?neu=1` in der Adresse öffnet die App gleich „Neu“: so
 * kommt das Plus der Schale hierher.
 *
 * Jede App beschreibt nur ihre Fachlichkeit (`AppDef`). Alles, was sie tut,
 * geht an ihre eigene Schnittstelle (`api/…`); in der Demo antwortet der
 * Service Worker.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Anhaenge,
  Badge,
  Bestaetigung,
  Blatt,
  Board,
  Dialogform,
  Dokumentanzeige,
  Feld,
  Formular,
  Hauptkapsel,
  Icon,
  Kennzahlzeile,
  Knopf,
  Kopf,
  Meldung,
  Notizen,
  Reiter as ReiterLeiste,
  Stufenleiste,
  Werkzeug,
  useSchmalesFenster,
  type BoardKarte,
  type BoardStufe,
} from '@marken';
import {
  Ban,
  Download,
  FileText,
  Pencil,
  Plus,
  Printer,
  Trash2,
  type LucideIcon,
} from '@marken/symbole';
import type { AppKennung, Eintrag, Position, Wert } from '../bestand';
import {
  AUS_STAENDE,
  FREIGABE_STAND,
  NACH_FREIGABE,
  positionenSumme,
  positionenVon,
  STAENDE,
} from '../bestand';
import { name, PERSONEN } from '../firma';
import { Auswertung, type AuswertungDef } from './auswertung';
import { Druck } from './druck';
import { Kalender, type KalenderDef } from './kalender';
import {
  api,
  csvLaden,
  dateiAdresse,
  heuteIso,
  euro,
  pdfAdresse,
  SPRACHE,
  stammLaden,
  stammOeffnen,
  t,
  tagAus,
  tx,
  wann,
  zahl,
  type Sprache,
  type StammArt,
} from './gemeinsam';

export type { Teil, RanglistenZeile, AuswertungDef } from './auswertung';
export type { Termin, KalenderDef } from './kalender';

export interface Ctx {
  sp: Sprache;
  /** Die Fassung, die in diesem Stand läuft. */
  fassung: string | undefined;
  stand: 'live' | 'test';
}

export interface FeldDef {
  key: string;
  titel: string;
  art: 'text' | 'textlang' | 'zahl' | 'datum' | 'auswahl' | 'positionen';
  optionen?: [string, string][];
  pflicht?: boolean;
  hinweis?: string;
  /** Anzeige in der Einzelansicht; ohne Angabe der Text des Werts. */
  anzeigen?: (w: Wert, e: Eintrag) => ReactNode;
  /** Im Formular nicht gezeigt (berechnet oder vom Ablauf gesetzt). */
  nurAnzeige?: boolean;
  min?: number;
}

export interface Schritt {
  nach: string;
  text: string;
  symbol: LucideIcon;
  haupt?: boolean;
  /** Fragt vorher nach einem Satz, der als Grund am Eintrag steht. */
  mitGrund?: string;
}

export interface Diagramm {
  titel: string;
  satz: string;
  art: 'linie' | 'balken';
  data: { x: number; name: string; [k: string]: number | string }[];
  series: { key: string; name: string; unit?: string }[];
  formatY?: (n: number) => string;
  hoehe?: number;
}

export interface AppDef {
  id: AppKennung;
  titel: string;
  satz: (ctx: Ctx) => string;
  einzahl: string;
  neuText: string;
  felder: (ctx: Ctx) => FeldDef[];
  titelVon: (e: Eintrag) => string;
  nebenVon: (e: Eintrag) => string;
  /**
   * Das Feld mit der Frist (`JJJJ-MM-TT`): daraus zählt die Kennzahlzeile
   * „diese Woche“ und „überfällig“.
   */
  frist: string;
  schritte: (e: Eintrag, ctx: Ctx) => Schritt[];
  startStand: string;
  vorbelegung: (ctx: Ctx) => Record<string, Wert>;
  pruefen?: (f: Record<string, Wert>, ctx: Ctx) => Record<string, string>;
  /** Der Stand, mit dem ein neuer Eintrag anlegt wird, aus seinen Feldern. */
  standBeimAnlegen?: (f: Record<string, Wert>) => string;
  csv: (e: Eintrag) => Record<string, string>;
  /** Die Reihenfolge der Karten in einer Stufe. */
  ordnen?: (a: Eintrag, b: Eintrag) => number;
  /** Der Reiter „Auswertung" (J55): Zeitraum, Kennzahlen, Diagramme, Tabellen. */
  auswertung: AuswertungDef;
  /** Der Reiter „Kalender" (J55), nur wo Termine das Wesentliche sind. */
  kalender?: KalenderDef;
}

const VARIANTE: Record<
  string,
  'default' | 'primary' | 'success' | 'warning' | 'destructive' | 'outline'
> = {
  entwurf: 'outline',
  freigabe: 'warning',
  beantragt: 'warning',
  freigegeben: 'primary',
  versendet: 'default',
  angenommen: 'success',
  genehmigt: 'success',
  abgelehnt: 'destructive',
  erwartet: 'outline',
  eingegangen: 'default',
  geprueft: 'primary',
  eingelagert: 'success',
  reklamiert: 'destructive',
  geplant: 'outline',
  in_arbeit: 'warning',
  erledigt: 'success',
  offen: 'outline',
  nacharbeit: 'destructive',
};

/** Der Stand als Marke: nur in den Stammdaten, wo Vorgänge mehrerer Apps zusammenstehen. */
export function StandMarke({ app, stand }: { app: AppKennung; stand: string }) {
  const text = STAENDE[app].find(([k]) => k === stand)?.[1];
  return <Badge variant={VARIANTE[stand] ?? 'default'}>{text ? text[SPRACHE] : stand}</Badge>;
}

/**
 * Ein Verweis auf einen Stammsatz (J55): Kunde, Lieferant, Maschine oder
 * Person öffnet sich in den Stammdaten, mit allen Vorgängen dazu.
 */
export function StammLink({
  art,
  id,
  children,
}: {
  art: StammArt;
  id: number | string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className="fa-stammlink"
      onClick={ev => {
        ev.stopPropagation();
        stammOeffnen(art, id);
      }}
      data-testid={`fa-stamm-${art}`}
    >
      {children}
    </button>
  );
}

// Zahlen und Kennungen in der Schrift der Oberfläche (J61): ziffernbreit, nicht Monospace klein.
const MONO = { fontVariantNumeric: 'tabular-nums' } as const;
export const Mono = ({ children }: { children: ReactNode }) => <span style={MONO}>{children}</span>;

// ── Stufen ──────────────────────────────────────────────────────────────────

/** Die Stufen einer App: der Ablauf in Reihenfolge, dann die Stufen daneben. */
export function stufenVon(app: AppKennung): { ablauf: string[]; aus: string[] } {
  const aus = AUS_STAENDE[app];
  return {
    ablauf: STAENDE[app].map(([k]) => k).filter(k => !aus.includes(k)),
    aus,
  };
}

export function stufenName(app: AppKennung, stand: string): string {
  const text = STAENDE[app].find(([k]) => k === stand)?.[1];
  return text ? text[SPRACHE] : stand;
}

/**
 * Darf diese Person einen Eintrag aus `von` nach `nach` schieben? Wer nicht
 * prüfen darf, kommt nicht an der Freigabe vorbei (Klickentwurf 7: nichts
 * vor oder in der Freigabe landet dahinter). Zurück geht immer.
 */
export function darfVonNach(
  app: AppKennung,
  von: string,
  nach: string,
  darfPruefen: boolean
): boolean {
  const f = FREIGABE_STAND[app];
  if (!f || darfPruefen) return true;
  const { ablauf } = stufenVon(app);
  const fi = ablauf.indexOf(f);
  const i = ablauf.indexOf(von);
  const j = ablauf.indexOf(nach);
  return !(j > fi && i >= 0 && i <= fi);
}

/** Offen ist, was weder in der letzten Stufe des Ablaufs noch daneben steht. */
function offen(app: AppKennung, e: Eintrag): boolean {
  const { ablauf, aus } = stufenVon(app);
  return !aus.includes(e.stand) && e.stand !== ablauf[ablauf.length - 1];
}

/** „offen“, „diese Woche“, „überfällig“: die eine Zeile über dem Board. */
export function kennzahlenVon(
  def: Pick<AppDef, 'id' | 'frist'>,
  liste: Eintrag[],
  heute = heuteIso()
): { offen: number; woche: number; ueberfaellig: number } {
  const montag = tagAus(heute);
  montag.setDate(montag.getDate() - ((montag.getDay() + 6) % 7));
  const sonntag = new Date(montag);
  sonntag.setDate(sonntag.getDate() + 6);
  const iso = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const [von, bis] = [iso(montag), iso(sonntag)];
  const offene = liste.filter(e => offen(def.id, e));
  const frist = (e: Eintrag) => {
    const w = e.felder[def.frist];
    return typeof w === 'string' ? w.slice(0, 10) : '';
  };
  return {
    offen: offene.length,
    woche: offene.filter(e => frist(e) >= von && frist(e) <= bis).length,
    ueberfaellig: offene.filter(e => frist(e) !== '' && frist(e) < heute).length,
  };
}

// ── Neu aus der Schale ──────────────────────────────────────────────────────

/** Ein Auftrag aus der Startseite der Demo: „neu anlegen" (Schnellzugriff). */
const AUFTRAG = 'arasul-demo-auftrag';

function auftragLesen(app: AppKennung): { felder?: Record<string, Wert> } | null {
  try {
    const roh = window.localStorage.getItem(AUFTRAG);
    if (!roh) return null;
    const a = JSON.parse(roh) as { app?: string; aktion?: string; felder?: Record<string, Wert> };
    if (a.app !== app || a.aktion !== 'neu') return null;
    window.localStorage.removeItem(AUFTRAG);
    return { felder: a.felder };
  } catch {
    return null;
  }
}

/**
 * `?neu=1` (J61): das Plus der Schale öffnet die App gleich bei „Neu“. Der
 * Schlüssel geht danach aus der Adresse, damit Neuladen nicht noch einmal
 * ein Formular öffnet.
 */
function neuAusAdresse(): boolean {
  const url = new URL(window.location.href);
  if (url.searchParams.get('neu') !== '1') return false;
  url.searchParams.delete('neu');
  window.history.replaceState(null, '', url);
  return true;
}

/**
 * Wer prüfen darf, bestimmt am Gerät die Rolle. Die Demo zeigt die Sicht
 * eines Admins; `?rolle=mitarbeit` zeigt dieselbe App für jemanden, der
 * nicht freigeben darf (die Spalten hinter der Freigabe stehen beim Ziehen
 * blass).
 */
function darfPruefenAusAdresse(): boolean {
  return new URLSearchParams(window.location.search).get('rolle') !== 'mitarbeit';
}

/**
 * Eng ist die App unter 640 px: dann steht der Satz unter dem Kopf über die
 * volle Breite.
 */
function useEng(): boolean {
  const [eng, setEng] = useState(() => window.innerWidth < 640);
  useEffect(() => {
    const messen = () => setEng(window.innerWidth < 640);
    window.addEventListener('resize', messen);
    return () => window.removeEventListener('resize', messen);
  }, []);
  return eng;
}

type Toast = { art: 'erfolg' | 'fehler' | 'hinweis'; text: string } | null;

export type Reiter = 'uebersicht' | 'kalender' | 'auswertung';

/** Der Reiter steht in der Adresse der App (`?ansicht=`), damit Neuladen ihn hält. */
function reiterAusAdresse(mitKalender: boolean): Reiter {
  const r = new URLSearchParams(window.location.search).get('ansicht');
  if (r === 'auswertung') return r;
  if (r === 'kalender' && mitKalender) return r;
  return 'uebersicht';
}

function reiterInAdresse(r: Reiter): void {
  const url = new URL(window.location.href);
  if (r === 'uebersicht') url.searchParams.delete('ansicht');
  else url.searchParams.set('ansicht', r);
  url.searchParams.delete('freigabe');
  window.history.replaceState(null, '', url);
}

/** So viele Karten zeigt eine Stufe, bevor „N weitere“ kommt. */
const JE_STUFE = 8;

/** Was gerade nach einem Grund fragt: ein Schritt, eine gezogene Karte oder eine Ablehnung. */
type GrundFrage = {
  e: Eintrag;
  nach: string;
  titel: string;
  frage: string;
  pflicht: boolean;
  /** Eine Ablehnung der Freigabe: geht als Entscheidung, nicht als Stand. */
  ablehnen?: boolean;
};

function FachApp({ def }: { def: AppDef }) {
  const [liste, setListe] = useState<Eintrag[] | null>(null);
  const [fassung, setFassung] = useState<{ version: string; stand: 'live' | 'test' } | null>(null);
  const [reiter, setReiter] = useState<Reiter>(() => reiterAusAdresse(Boolean(def.kalender)));
  const [gewaehlt, setGewaehlt] = useState<number | null>(null);
  const [formular, setFormular] = useState<{
    e: Eintrag | null;
    vorbelegt?: Record<string, Wert>;
  } | null>(null);
  const [loeschen, setLoeschen] = useState<Eintrag | null>(null);
  const [grund, setGrund] = useState<GrundFrage | null>(null);
  const [druck, setDruck] = useState<Eintrag[] | null>(null);
  const [toast, setToast] = useState<Toast>(null);
  const [aufgeklappt, setAufgeklappt] = useState<Set<string>>(() => new Set());
  const [hervor, setHervor] = useState<string | null>(null);
  const [darfPruefen, setDarfPruefen] = useState(darfPruefenAusAdresse);
  // J55: wer prüfen darf, folgt der Sicht der Demo (Admin ja, Mitarbeiterin nein).
  useEffect(() => {
    void fetch('/api/auth/me', { cache: 'no-store' })
      .then(r => r.json())
      .then((j: { user?: { role?: string } }) => {
        if (j.user?.role === 'mitarbeiter') setDarfPruefen(false);
      })
      .catch(() => undefined);
  }, []);
  const uhr = useRef<number | undefined>(undefined);
  const leuchten = useRef<number | undefined>(undefined);
  const ctx: Ctx = useMemo(
    () => ({ sp: SPRACHE, fassung: fassung?.version, stand: fassung?.stand ?? 'live' }),
    [fassung]
  );
  const eng = useEng();
  // Die Fassung nennt die Seite nur in der Testfassung; im Alltag interessiert sie niemanden.
  const satz = `${def.satz(ctx)}${fassung?.stand === 'test' ? ` ${t('Testfassung', 'Test version')} ${fassung.version}.` : ''}`;
  const { ablauf, aus } = stufenVon(def.id);

  const wechseln = useCallback((r: Reiter) => {
    setReiter(r);
    reiterInAdresse(r);
  }, []);

  const melden = useCallback((art: NonNullable<Toast>['art'], text: string) => {
    setToast({ art, text });
    window.clearTimeout(uhr.current);
    uhr.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  const aufleuchten = useCallback((id: number) => {
    setHervor(String(id));
    window.clearTimeout(leuchten.current);
    leuchten.current = window.setTimeout(() => setHervor(null), 1600);
  }, []);

  const laden = useCallback(async () => {
    await stammLaden();
    const d = await api.daten();
    setListe(d.eintraege);
    return d.eintraege;
  }, []);

  useEffect(() => {
    void api
      .fassung()
      .then(setFassung)
      .catch(() => setFassung(null));
    const neu = neuAusAdresse();
    void laden().then(eintraege => {
      // Aus „Für Sie" auf der Startseite oder aus den Stammdaten: die App öffnet beim Vorgang.
      // Dazu ein Treffer der Suche (`?eintrag=<id>`, J58): derselbe Weg zum Datensatz.
      const abfrage = new URLSearchParams(window.location.search);
      const vorgang = Number(abfrage.get('freigabe') ?? abfrage.get('eintrag'));
      if (vorgang && eintraege.some(e => e.id === vorgang)) setGewaehlt(vorgang);
      const auftrag = auftragLesen(def.id);
      if (auftrag) setFormular({ e: null, vorbelegt: auftrag.felder });
      else if (neu) setFormular({ e: null });
    });
    const beiSpeicher = (ev: StorageEvent) => {
      if (ev.key === AUFTRAG) {
        const auftrag = auftragLesen(def.id);
        if (auftrag) setFormular({ e: null, vorbelegt: auftrag.felder });
      }
      if (ev.key === 'arasul-demo-neu') void laden();
    };
    window.addEventListener('storage', beiSpeicher);
    return () => window.removeEventListener('storage', beiSpeicher);
  }, [def.id, laden]);

  const bescheidGeben = () => {
    try {
      window.localStorage.setItem('arasul-demo-neu', String(Date.now()));
    } catch {
      /* ohne Speicher nur hier */
    }
  };

  /** Nach jeder Änderung: der Eintrag in der Liste, und die Startseite erfährt es. */
  const uebernehmen = useCallback((e: Eintrag) => {
    setListe(l =>
      l ? (l.some(x => x.id === e.id) ? l.map(x => (x.id === e.id ? e : x)) : [e, ...l]) : l
    );
    bescheidGeben();
  }, []);

  const eintraege = useMemo(
    () => (liste && def.ordnen ? [...liste].sort(def.ordnen) : (liste ?? [])),
    [liste, def]
  );
  const auswahl = eintraege.find(e => e.id === gewaehlt) ?? null;

  /** Einen Eintrag in eine Stufe setzen; über die Freigabe als Entscheidung. */
  const setzen = async (e: Eintrag, nach: string, satzDazu?: string, ablehnen?: boolean) => {
    const f = FREIGABE_STAND[def.id];
    const regel = NACH_FREIGABE[def.id];
    try {
      let neu: Eintrag;
      if (ablehnen) {
        neu = (await api.freigabe(e.id, 'nein', satzDazu)).eintrag;
      } else if (f && e.stand === f && regel && nach === regel.ja) {
        neu = (await api.freigabe(e.id, 'ja')).eintrag;
      } else {
        neu = await api.aendern(e.id, { stand: nach, notiz: satzDazu || undefined });
      }
      uebernehmen(neu);
      aufleuchten(neu.id);
      melden(
        'erfolg',
        ablehnen
          ? t(`${e.nr} abgelehnt.`, `${e.nr} declined.`)
          : t(
              `${e.nr} steht jetzt in ${stufenName(def.id, neu.stand)}.`,
              `${e.nr} is now in ${stufenName(def.id, neu.stand)}.`
            )
      );
    } catch (fe) {
      melden('fehler', (fe as Error).message);
    }
  };

  /** Ein Schritt aus dem Datensatz: mit Grund, wenn er einen verlangt. */
  const schrittAusfuehren = (e: Eintrag, s: Schritt) => {
    if (s.mitGrund || aus.includes(s.nach)) {
      setGrund({
        e,
        nach: s.nach,
        titel: s.text,
        frage: s.mitGrund ?? t('Was ist der Grund?', 'What is the reason?'),
        pflicht: aus.includes(s.nach),
      });
    } else void setzen(e, s.nach);
  };

  /** Eine Karte wurde auf eine Stufe gezogen. */
  const verschieben = (karte: BoardKarte, stufe: BoardStufe) => {
    const e = eintraege.find(x => String(x.id) === karte.id);
    if (!e || e.stand === stufe.id) return;
    const f = FREIGABE_STAND[def.id];
    const regel = NACH_FREIGABE[def.id];
    const name = stufenName(def.id, stufe.id);
    if (f && e.stand === f && regel && stufe.id === regel.nein) {
      setGrund({
        e,
        nach: stufe.id,
        titel: t('Ablehnen', 'Decline'),
        frage: t('Warum lehnen Sie ab?', 'Why are you declining?'),
        pflicht: true,
        ablehnen: true,
      });
    } else if (stufe.aus) {
      const schritt = def.schritte(e, ctx).find(s => s.nach === stufe.id && s.mitGrund);
      setGrund({
        e,
        nach: stufe.id,
        titel: t(`${e.nr} nach ${name}`, `${e.nr} to ${name}`),
        frage:
          schritt?.mitGrund?.replace(/\s*\((freiwillig|optional)\)$/, '') ??
          t('Was ist der Grund?', 'What is the reason?'),
        pflicht: true,
      });
    } else void setzen(e, stufe.id);
  };

  const exportieren = () => {
    const zeilen = eintraege.map(def.csv);
    const kopf = Object.keys(zeilen[0] ?? {});
    csvLaden(
      `${def.titel.toLowerCase().replace(/[^a-zäöü0-9]+/g, '-')}-${new Date().toISOString().slice(0, 10)}.csv`,
      kopf,
      zeilen.map(z => kopf.map(k => z[k] ?? ''))
    );
    melden(
      'erfolg',
      t(
        `${zeilen.length} Einträge als CSV exportiert.`,
        `${zeilen.length} entries exported as CSV.`
      )
    );
  };

  const zahlen = useMemo(() => kennzahlenVon(def, eintraege), [def, eintraege]);

  // Je Stufe höchstens JE_STUFE Karten, bis jemand „N weitere“ wählt; eine
  // eben angelegte oder verschobene Karte steht trotzdem da.
  const karten: BoardKarte[] = [];
  const boardStufen: BoardStufe[] = [...ablauf, ...aus].map(k => {
    const alle = eintraege.filter(e => e.stand === k);
    const gezeigt = aufgeklappt.has(k)
      ? alle
      : alle.filter((e, i) => i < JE_STUFE || String(e.id) === hervor);
    karten.push(
      ...gezeigt.map(e => ({
        id: String(e.id),
        stufe: e.stand,
        titel: def.titelVon(e),
        nummer: e.nr,
      }))
    );
    return {
      id: k,
      titel: stufenName(def.id, k),
      aus: aus.includes(k) || undefined,
      mehr: alle.length > gezeigt.length ? alle.length - gezeigt.length : undefined,
    };
  });

  const reiterEintraege = [
    { id: 'uebersicht', titel: t('Übersicht', 'Overview') },
    ...(def.kalender ? [{ id: 'kalender', titel: t('Kalender', 'Calendar') }] : []),
    { id: 'auswertung', titel: t('Auswertung', 'Report') },
  ];

  return (
    <div className={eng ? 'fa-seite fa-eng' : 'fa-seite'}>
      <Kopf
        titel={def.titel}
        beschreibung={eng ? undefined : satz}
        // „Neu“ kommt über das Plus der Schale (`?neu=1`), nicht über ein
        // zweites Plus hier (Klickentwurf 7 und 8, Prüfer J61).
        werkzeuge={
          <>
            <Werkzeug
              symbol={<Icon symbol={Download} />}
              beschriftung={t('Als CSV exportieren', 'Export as CSV')}
              onClick={exportieren}
              data-testid="fa-export"
            />
          </>
        }
      />
      {eng && <p className="fa-satz fa-satz-oben">{satz}</p>}

      <div className="fa-reiter fa-nicht-drucken">
        <ReiterLeiste
          eintraege={reiterEintraege}
          aktiv={reiter}
          onWaehlen={id => wechseln(id as Reiter)}
          beschriftung={t('Ansichten', 'Views')}
        />
      </div>

      <div
        className="fa-tab"
        role="tabpanel"
        aria-labelledby={`ara-reiter-${reiter}`}
        data-testid={`fa-tab-${reiter}`}
      >
        {reiter === 'uebersicht' &&
          (liste ? (
            <>
              <Kennzahlzeile
                kennzeichen="fa-kennzahlen"
                beschriftung={t('Kennzahlen', 'Key figures')}
                eintraege={[
                  { zahl: zahlen.offen, text: t('offen', 'open') },
                  { zahl: zahlen.woche, text: t('diese Woche', 'this week') },
                  {
                    zahl: zahlen.ueberfaellig,
                    text: t('überfällig', 'overdue'),
                    warnung: zahlen.ueberfaellig > 0,
                  },
                ]}
              />
              {eintraege.length === 0 ? (
                <p className="fa-satz fa-leer">
                  {t(
                    'Noch leer. Legen Sie den ersten Eintrag über das Plus an.',
                    'Nothing here yet. Create the first entry with the plus.'
                  )}
                </p>
              ) : (
                <Board
                  kennzeichen="fa-board"
                  beschriftung={t(`${def.titel} nach Stufe`, `${def.titel} by stage`)}
                  stufen={boardStufen}
                  karten={karten}
                  beiVerschieben={verschieben}
                  beiOeffnen={k => setGewaehlt(Number(k.id))}
                  darfNach={(k, s) => {
                    const e = eintraege.find(x => String(x.id) === k.id);
                    return !e || darfVonNach(def.id, e.stand, s.id, darfPruefen);
                  }}
                  beiMehr={s => setAufgeklappt(a => new Set(a).add(s.id))}
                  hervorheben={hervor}
                  leerText={t('Leer', 'Empty')}
                  mehrText={n => t(`${n} weitere`, `${n} more`)}
                />
              )}
            </>
          ) : (
            <div className="fa-platzhalter" />
          ))}

        {reiter === 'kalender' && def.kalender && (
          <section className="fa-flaeche">
            <Kalender def={def.kalender} liste={eintraege} oeffnen={setGewaehlt} />
          </section>
        )}

        {reiter === 'auswertung' && liste && (
          <Auswertung
            appId={def.id}
            titel={def.titel}
            def={def.auswertung}
            liste={eintraege}
            ctx={ctx}
            oeffnen={setGewaehlt}
          />
        )}
      </div>

      <Datensatz
        def={def}
        ctx={ctx}
        e={auswahl}
        darfPruefen={darfPruefen}
        schliessen={() => setGewaehlt(null)}
        bearbeiten={e => setFormular({ e })}
        loeschen={setLoeschen}
        schritt={schrittAusfuehren}
        freigeben={e => void setzen(e, NACH_FREIGABE[def.id]?.ja ?? e.stand)}
        ablehnen={e =>
          setGrund({
            e,
            nach: NACH_FREIGABE[def.id]?.nein ?? e.stand,
            titel: t('Ablehnen', 'Decline'),
            frage: t('Warum lehnen Sie ab?', 'Why are you declining?'),
            pflicht: true,
            ablehnen: true,
          })
        }
        drucken={e => setDruck([e])}
        uebernehmen={uebernehmen}
        melden={melden}
      />

      {formular && (
        <Eingabe
          def={def}
          ctx={ctx}
          e={formular.e}
          vorbelegt={formular.vorbelegt}
          schliessen={() => setFormular(null)}
          gespeichert={(e, neu) => {
            uebernehmen(e);
            setFormular(null);
            aufleuchten(e.id);
            if (neu && reiter !== 'uebersicht') wechseln('uebersicht');
            melden(
              'erfolg',
              neu
                ? t(`${def.einzahl} ${e.nr} angelegt.`, `${def.einzahl} ${e.nr} created.`)
                : t(`${e.nr} gespeichert.`, `${e.nr} saved.`)
            );
          }}
        />
      )}

      <Bestaetigung
        offen={loeschen !== null}
        beiSchliessen={() => setLoeschen(null)}
        titel={t(`${def.einzahl} löschen?`, `Delete ${def.einzahl.toLowerCase()}?`)}
        frage={
          loeschen
            ? t(
                `${loeschen.nr} „${def.titelVon(loeschen)}" wird mit Anhängen und Notizen gelöscht.`,
                `${loeschen.nr} “${def.titelVon(loeschen)}” is deleted with its attachments and notes.`
              )
            : ''
        }
        jaText={t('Löschen', 'Delete')}
        neinText={t('Abbrechen', 'Cancel')}
        art="gefahr"
        beiBestaetigen={async () => {
          if (!loeschen) return;
          const weg = loeschen;
          await api.loeschen(weg.id);
          setListe(l => (l ? l.filter(x => x.id !== weg.id) : l));
          if (gewaehlt === weg.id) setGewaehlt(null);
          setLoeschen(null);
          melden('erfolg', t(`${weg.nr} gelöscht.`, `${weg.nr} deleted.`));
          bescheidGeben();
        }}
      />

      {grund && (
        <GrundDialog
          titel={grund.titel}
          frage={grund.frage}
          pflicht={grund.pflicht}
          schliessen={() => setGrund(null)}
          bestaetigen={satzDazu => {
            const g = grund;
            setGrund(null);
            void setzen(g.e, g.nach, satzDazu, g.ablehnen);
          }}
        />
      )}

      {druck && <Druck def={def} ctx={ctx} eintraege={druck} fertig={druckFertig(setDruck)} />}

      {toast && (
        <div className="fa-toast" role="status" aria-live="polite">
          <Meldung art={toast.art}>{toast.text}</Meldung>
        </div>
      )}
    </div>
  );
}

/** Ein fester Rückruf je Setzer, damit der Druck nicht bei jedem Bild neu beginnt. */
const druckFertige = new WeakMap<object, () => void>();
function druckFertig(setzen: (x: null) => void): () => void {
  let f = druckFertige.get(setzen);
  if (!f) {
    f = () => setzen(null);
    druckFertige.set(setzen, f);
  }
  return f;
}

// ── Datensatz ───────────────────────────────────────────────────────────────

type DsReiter = 'daten' | 'positionen' | 'anhaenge' | 'notizen';

/** Die Namen, die man in einer Notiz mit @ erwähnen kann. */
const PERSONEN_NAMEN = PERSONEN.map(p => name(p.id));

function Datensatz({
  def,
  ctx,
  e,
  darfPruefen,
  schliessen,
  bearbeiten,
  loeschen,
  schritt,
  freigeben,
  ablehnen,
  drucken,
  uebernehmen,
  melden,
}: {
  def: AppDef;
  ctx: Ctx;
  e: Eintrag | null;
  darfPruefen: boolean;
  schliessen: () => void;
  bearbeiten: (e: Eintrag) => void;
  loeschen: (e: Eintrag) => void;
  schritt: (e: Eintrag, s: Schritt) => void;
  freigeben: (e: Eintrag) => void;
  ablehnen: (e: Eintrag) => void;
  drucken: (e: Eintrag) => void;
  uebernehmen: (e: Eintrag) => void;
  melden: (art: 'erfolg' | 'fehler' | 'hinweis', text: string) => void;
}) {
  const schmal = useSchmalesFenster();
  const [datei, setDatei] = useState<{
    id: string;
    name: string;
    art: 'pdf' | 'bild';
    adresse?: string;
  } | null>(null);
  const [bereich, setBereich] = useState<DsReiter>('daten');
  const [letzte, setLetzte] = useState<Eintrag | null>(e);
  const offenId = e?.id;
  useEffect(() => {
    if (e) setLetzte(e);
  }, [e]);
  // Ein anderer Datensatz fängt bei „Daten“ an.
  useEffect(() => {
    if (offenId !== undefined) setBereich('daten');
  }, [offenId]);
  const x = e ?? letzte;
  if (!x) return null;

  const { ablauf, aus } = stufenVon(def.id);
  const wartet = FREIGABE_STAND[def.id] === x.stand;
  const schritte = def.schritte(x, ctx).filter(s => !(wartet && s.nach === x.stand));
  const haupt = wartet ? null : schritte.find(s => s.haupt);
  const neben = wartet ? [] : schritte.filter(s => s !== haupt);
  const notizen = x.verlauf.filter(s => s.art === 'notiz');
  const grund = [...x.verlauf].reverse().find(s => s.art === 'grund');
  const nebenAblauf = aus.includes(x.stand);

  const hochladen = (liste: FileList) => {
    const f = liste[0];
    if (!f) return;
    if (f.size > 2_000_000) {
      melden('fehler', t('Die Datei ist größer als 2 MB.', 'The file is larger than 2 MB.'));
      return;
    }
    const leser = new FileReader();
    leser.onload = async () => {
      try {
        uebernehmen(await api.dateiAnhaengen(x.id, f.name, String(leser.result)));
        melden('erfolg', t(`${f.name} angehängt.`, `${f.name} attached.`));
      } catch (fe) {
        melden('fehler', (fe as Error).message);
      }
    };
    leser.readAsDataURL(f);
  };

  const felder = def
    .felder(ctx)
    .filter(
      f =>
        f.art !== 'positionen' &&
        x.felder[f.key] !== null &&
        x.felder[f.key] !== undefined &&
        x.felder[f.key] !== ''
    );

  const bereiche: { id: DsReiter; titel: string; zahl?: number }[] = [
    { id: 'daten', titel: t('Daten', 'Details') },
    ...(def.felder(ctx).some(f => f.art === 'positionen')
      ? [
          {
            id: 'positionen' as const,
            titel: t('Positionen', 'Line items'),
            zahl: positionenVon(x.felder, SPRACHE === 'en').length,
          },
        ]
      : []),
    { id: 'anhaenge', titel: t('Anhänge', 'Attachments'), zahl: x.dateien.length },
    { id: 'notizen', titel: t('Notizen', 'Notes'), zahl: notizen.length },
  ];

  let hauptAktion: ReactNode = null;
  if (wartet && darfPruefen) {
    hauptAktion = (
      <>
        <Hauptkapsel onKlick={() => freigeben(x)} kennzeichen="fa-freigeben">
          {t('Freigeben', 'Approve')}
        </Hauptkapsel>
        <Werkzeug
          symbol={<Icon symbol={Ban} />}
          beschriftung={t('Ablehnen', 'Decline')}
          onClick={() => ablehnen(x)}
          data-testid="fa-ablehnen"
        />
      </>
    );
  } else if (haupt) {
    hauptAktion = (
      <Hauptkapsel onKlick={() => schritt(x, haupt)} kennzeichen="fa-haupt">
        {haupt.text}
      </Hauptkapsel>
    );
  }

  return (
    <>
      <Blatt
        offen={e !== null}
        beiSchliessen={schliessen}
        oben={
          <span className="fa-blatt-nr">
            {x.nr}
            {wartet
              ? ` · ${darfPruefen ? t('wartet auf Ihre Freigabe', 'waiting for your approval') : t('wartet auf Freigabe', 'waiting for approval')}`
              : ''}
          </span>
        }
        titel={def.titelVon(x)}
        beschreibung={def.nebenVon(x)}
        breite="breit"
        kennzeichen="fa-blatt-flaeche"
      >
        <div className="fa-blatt-inhalt" data-testid="fa-blatt">
          <div className="ara-ds fa-ds">
            <Stufenleiste
              stufen={ablauf.map(k => stufenName(def.id, k))}
              aktuell={ablauf.indexOf(x.stand)}
              aus={nebenAblauf ? stufenName(def.id, x.stand) : undefined}
            />
            <div className="ara-ds__aktionen">
              {hauptAktion}
              {neben.map(s => (
                <Werkzeug
                  key={s.nach}
                  symbol={<Icon symbol={s.symbol} />}
                  beschriftung={s.text}
                  onClick={() => schritt(x, s)}
                  data-testid={`fa-schritt-${s.nach}`}
                />
              ))}
              <span className="ara-ds__rechts">
                <Werkzeug
                  symbol={<Icon symbol={Pencil} />}
                  beschriftung={t('Bearbeiten', 'Edit')}
                  onClick={() => bearbeiten(x)}
                  data-testid="fa-bearbeiten"
                />
                <Werkzeug
                  symbol={<Icon symbol={FileText} />}
                  beschriftung={t('Als PDF ansehen', 'View as PDF')}
                  onClick={() =>
                    setDatei({
                      id: 'pdf',
                      name: `${x.nr}.pdf`,
                      art: 'pdf',
                      adresse: pdfAdresse(x.id),
                    })
                  }
                  data-testid="fa-pdf"
                />
                <Werkzeug
                  symbol={<Icon symbol={Printer} />}
                  beschriftung={t('Drucken', 'Print')}
                  onClick={() => drucken(x)}
                  data-testid="fa-drucken"
                />
                <Werkzeug
                  symbol={<Icon symbol={Trash2} />}
                  beschriftung={t('Löschen', 'Delete')}
                  onClick={() => loeschen(x)}
                  data-testid="fa-loeschen"
                />
              </span>
            </div>
          </div>

          <ReiterLeiste
            eintraege={bereiche}
            aktiv={bereich}
            onWaehlen={id => setBereich(id as DsReiter)}
            beschriftung={t('Bereiche', 'Sections')}
          />
          <div
            className="fa-ds-inhalt"
            role="tabpanel"
            aria-labelledby={`ara-reiter-${bereich}`}
            data-testid={`fa-ds-${bereich}`}
          >
            {bereich === 'daten' && (
              <dl className="fa-felder">
                {felder.map(f => (
                  <div key={f.key}>
                    <dt>{f.titel}</dt>
                    <dd>
                      {f.anzeigen
                        ? f.anzeigen(x.felder[f.key] ?? null, x)
                        : f.optionen
                          ? (f.optionen.find(([k]) => k === String(x.felder[f.key]))?.[1] ??
                            tx(x.felder[f.key]))
                          : tx(x.felder[f.key])}
                    </dd>
                  </div>
                ))}
                {nebenAblauf && grund && (
                  <div>
                    <dt>{t('Grund', 'Reason')}</dt>
                    <dd>{tx(grund.text)}</dd>
                  </div>
                )}
              </dl>
            )}
            {bereich === 'positionen' && (
              <PositionenTabelle positionen={positionenVon(x.felder, SPRACHE === 'en')} />
            )}
            {bereich === 'anhaenge' && (
              <Anhaenge
                kennzeichen="fa-anhaenge"
                anhaenge={x.dateien.map(d => ({
                  id: d.id,
                  name: tx(d.name),
                  art: d.art,
                  vorschau: d.art === 'bild' ? dateiAdresse(x.id, d.id) : undefined,
                  unterzeile: `${name(d.wer)} · ${wann(d.am)}`,
                }))}
                beiOeffnen={a =>
                  setDatei({ id: a.id, name: a.name, art: a.art === 'pdf' ? 'pdf' : 'bild' })
                }
                beiHinzufuegen={hochladen}
                hinzufuegenText={t('Datei anhängen', 'Attach file')}
                fotoText={t('Foto aufnehmen', 'Take photo')}
                leerText={t(
                  'Noch kein Anhang. PDF oder Bild bis 2 MB.',
                  'No attachment yet. PDF or image up to 2 MB.'
                )}
              />
            )}
            {bereich === 'notizen' && (
              <Notizen
                kennzeichen="fa-notizen"
                notizen={notizen.map((s, i) => ({
                  id: `${s.am}-${i}`,
                  wer: name(s.wer),
                  wann: wann(s.am),
                  text: tx(s.text),
                }))}
                personen={PERSONEN_NAMEN}
                beiSenden={async text => {
                  try {
                    uebernehmen(await api.aendern(x.id, { notiz: text }));
                  } catch (fe) {
                    melden('fehler', (fe as Error).message);
                  }
                }}
                platzhalter={t('Notiz schreiben, @ erwähnt', 'Write a note, @ mentions')}
                sendenText={t('Senden', 'Send')}
                leerText={t('Noch keine Notiz.', 'No note yet.')}
                beschriftung={t('Notiz', 'Note')}
              />
            )}
          </div>
        </div>
      </Blatt>
      {datei && (
        <Dialogform
          offen
          beiSchliessen={() => setDatei(null)}
          titel={datei.name}
          groesse={schmal ? 'ganz' : 'gross'}
        >
          <Dokumentanzeige
            quelle={datei.adresse ?? dateiAdresse(x.id, datei.id)}
            art={datei.art}
            name={datei.name}
            hoehe="min(70dvh, 760px)"
            kennzeichen="fa-dokument"
          />
          <div className="fa-knoepfe fa-knoepfe-ende">
            <a
              className="fa-link"
              href={datei.adresse ?? dateiAdresse(x.id, datei.id)}
              download={datei.name}
            >
              <Icon symbol={Download} />
              {t('Herunterladen', 'Download')}
            </a>
          </div>
        </Dialogform>
      )}
    </>
  );
}

// ── Formular ────────────────────────────────────────────────────────────────

function Eingabe({
  def,
  ctx,
  e,
  vorbelegt,
  schliessen,
  gespeichert,
}: {
  def: AppDef;
  ctx: Ctx;
  e: Eintrag | null;
  vorbelegt?: Record<string, Wert>;
  schliessen: () => void;
  gespeichert: (e: Eintrag, neu: boolean) => void;
}) {
  const felder = def.felder(ctx).filter(f => !f.nurAnzeige);
  const [werte, setWerte] = useState<Record<string, string>>(() => {
    const quelle = e ? e.felder : { ...def.vorbelegung(ctx), ...(vorbelegt ?? {}) };
    const aus: Record<string, string> = {};
    for (const f of felder) {
      const w = quelle[f.key];
      aus[f.key] = w === null || w === undefined ? '' : tx(w);
    }
    return aus;
  });
  const hatPositionen = felder.some(f => f.art === 'positionen');
  const [zeilen, setZeilen] = useState<ZeileEingabe[]>(() => {
    if (!hatPositionen) return [];
    const quelle = e ? e.felder : {};
    const vorhanden = e ? positionenVon(quelle, SPRACHE === 'en') : [];
    const aus = vorhanden.map(p => ({
      text: p.text,
      menge: String(p.menge).replace('.', ','),
      preis: String(p.preis).replace('.', ','),
    }));
    // Beim Anlegen stehen zwei leere Positionen bereit.
    while (aus.length < 2) aus.push({ text: '', menge: '1', preis: '' });
    return aus;
  });
  const [fehler, setFehler] = useState<Record<string, string>>({});
  const [laeuft, setLaeuft] = useState(false);

  const umwandeln = (): Record<string, Wert> => {
    const aus: Record<string, Wert> = {};
    for (const f of felder) {
      const roh = werte[f.key]?.trim() ?? '';
      if (f.art === 'positionen') {
        const voll = zeilen.filter(z => z.text.trim() || z.preis.trim()).map(zeileLesen);
        aus.positionen = voll.length ? JSON.stringify(voll) : null;
        // Der Betrag folgt der Summe der Positionen.
        aus.betrag = voll.length ? positionenSumme(voll) : null;
        continue;
      }
      if (f.art === 'zahl')
        aus[f.key] = roh === '' ? null : Number(roh.replace(/\./g, '').replace(',', '.'));
      else if (f.art === 'auswahl' && /^\d+$/.test(roh) && f.optionen?.some(([k]) => k === roh))
        aus[f.key] = Number(roh);
      else aus[f.key] = roh === '' ? null : roh;
      // Unverändert gelassene Texte aus dem Bestand bleiben zweisprachig.
      const vorher = e?.felder[f.key];
      if (vorher && typeof vorher === 'object' && tx(vorher) === roh) aus[f.key] = vorher;
    }
    return aus;
  };

  const pruefen = (f: Record<string, Wert>): Record<string, string> => {
    const aus: Record<string, string> = {};
    for (const d of felder) {
      if (d.art === 'positionen') {
        const voll = zeilen.filter(z => z.text.trim() || z.preis.trim());
        if (!voll.length)
          aus.positionen = t('Mindestens eine Position.', 'At least one line item.');
        else if (
          voll.some(z => {
            const p = zeileLesen(z);
            return !p.text.trim() || !(p.menge > 0) || !Number.isFinite(p.preis) || p.preis < 0;
          })
        )
          aus.positionen = t(
            'Jede Position braucht Leistung, Menge und Preis.',
            'Each line item needs a description, quantity and price.'
          );
        continue;
      }
      const w = f[d.key];
      if (d.pflicht && (w === null || w === ''))
        aus[d.key] = t('Bitte ausfüllen.', 'Please fill in.');
      if (d.art === 'zahl' && w !== null && (typeof w !== 'number' || Number.isNaN(w)))
        aus[d.key] = t('Bitte eine Zahl.', 'Please enter a number.');
      if (d.art === 'zahl' && typeof w === 'number' && d.min !== undefined && w < d.min)
        aus[d.key] = t(`Mindestens ${d.min}.`, `At least ${d.min}.`);
    }
    return { ...aus, ...(def.pruefen?.(f, ctx) ?? {}) };
  };

  const absenden = async () => {
    const f = umwandeln();
    const fe = pruefen(f);
    setFehler(fe);
    if (Object.keys(fe).length) return;
    setLaeuft(true);
    try {
      const neu = e
        ? await api.aendern(e.id, { felder: f })
        : await api.anlegen(f, def.standBeimAnlegen?.(f) ?? def.startStand);
      gespeichert(neu, !e);
    } catch (fehlerObj) {
      setFehler({ _: (fehlerObj as Error).message });
    } finally {
      setLaeuft(false);
    }
  };

  return (
    <Dialogform
      offen
      beiSchliessen={schliessen}
      titel={e ? t(`${e.nr} bearbeiten`, `Edit ${e.nr}`) : def.neuText}
      groesse="mittel"
      schliesstBeiKlickDaneben={false}
    >
      <div className="fa-formular" data-testid="fa-formular">
        {fehler._ && <Meldung art="fehler">{fehler._}</Meldung>}
        {Object.keys(fehler).length > 0 && !fehler._ && (
          <Meldung art="fehler">
            {t('Bitte die markierten Felder prüfen.', 'Please check the marked fields.')}
          </Meldung>
        )}
        <Formular
          onAbsenden={() => void absenden()}
          aktionen={
            <>
              <Knopf art="still" onKlick={schliessen}>
                {t('Abbrechen', 'Cancel')}
              </Knopf>
              <Knopf art="haupt" typ="absenden" gesperrt={laeuft} kennzeichen="fa-speichern">
                {e ? t('Speichern', 'Save') : t('Anlegen', 'Create')}
              </Knopf>
            </>
          }
        >
          {felder.map(f => {
            const kennung = `feld-${f.key}`;
            if (f.art === 'positionen')
              return (
                <PositionenEingabe
                  key={f.key}
                  titel={f.titel}
                  zeilen={zeilen}
                  setZeilen={setZeilen}
                  fehler={fehler[f.key]}
                />
              );
            const gemeinsam = {
              id: kennung,
              value: werte[f.key] ?? '',
              'aria-invalid': fehler[f.key] ? true : undefined,
              'aria-describedby': fehler[f.key] ? `${kennung}-fehler` : undefined,
            };
            const setzen = (v: string) => setWerte(w => ({ ...w, [f.key]: v }));
            const eingabe =
              f.art === 'auswahl' ? (
                <select {...gemeinsam} onChange={ev => setzen(ev.target.value)}>
                  <option value="">{t('Bitte wählen', 'Please choose')}</option>
                  {f.optionen?.map(([k, text]) => (
                    <option key={k} value={k}>
                      {text}
                    </option>
                  ))}
                </select>
              ) : f.art === 'textlang' ? (
                <textarea {...gemeinsam} rows={3} onChange={ev => setzen(ev.target.value)} />
              ) : (
                <input
                  {...gemeinsam}
                  type={f.art === 'datum' ? 'date' : 'text'}
                  inputMode={f.art === 'zahl' ? 'decimal' : undefined}
                  onChange={ev => setzen(ev.target.value)}
                />
              );
            return (
              <Feld
                key={f.key}
                kennung={kennung}
                beschriftung={f.pflicht ? `${f.titel} *` : f.titel}
                hinweis={
                  fehler[f.key] ? (
                    <span id={`${kennung}-fehler`} className="fa-fehler">
                      {fehler[f.key]}
                    </span>
                  ) : (
                    f.hinweis
                  )
                }
              >
                {eingabe}
              </Feld>
            );
          })}
        </Formular>
      </div>
    </Dialogform>
  );
}

interface ZeileEingabe {
  text: string;
  menge: string;
  preis: string;
}

const zahlAus = (roh: string): number => Number(roh.trim().replace(/\./g, '').replace(',', '.'));
const zeileLesen = (z: ZeileEingabe): Position => ({
  text: z.text.trim(),
  menge: zahlAus(z.menge),
  preis: zahlAus(z.preis),
});

/** Positionen im Formular: Leistung, Menge, Einzelpreis; die Summe rechnet mit. */
function PositionenEingabe({
  titel,
  zeilen,
  setZeilen,
  fehler,
}: {
  titel: string;
  zeilen: ZeileEingabe[];
  setZeilen: (z: ZeileEingabe[]) => void;
  fehler?: string;
}) {
  const aendern = (i: number, teil: Partial<ZeileEingabe>) =>
    setZeilen(zeilen.map((z, j) => (j === i ? { ...z, ...teil } : z)));
  const summe = positionenSumme(
    zeilen.map(zeileLesen).filter(p => Number.isFinite(p.menge) && Number.isFinite(p.preis))
  );
  return (
    <fieldset className="fa-pos" data-testid="fa-positionen">
      <legend>{`${titel} *`}</legend>
      {zeilen.map((z, i) => (
        <div className="fa-pos-zeile" key={i} data-testid="fa-position">
          <input
            aria-label={t(`Position ${i + 1}, Leistung`, `Line ${i + 1}, description`)}
            placeholder={t('Leistung', 'Description')}
            value={z.text}
            onChange={ev => aendern(i, { text: ev.target.value })}
          />
          <input
            aria-label={t(`Position ${i + 1}, Menge`, `Line ${i + 1}, quantity`)}
            placeholder={t('Menge', 'Qty')}
            inputMode="decimal"
            value={z.menge}
            onChange={ev => aendern(i, { menge: ev.target.value })}
          />
          <input
            aria-label={t(`Position ${i + 1}, Preis in Euro`, `Line ${i + 1}, price in euros`)}
            placeholder={t('Preis €', 'Price €')}
            inputMode="decimal"
            value={z.preis}
            onChange={ev => aendern(i, { preis: ev.target.value })}
          />
          <button
            type="button"
            className="fa-pos-weg"
            aria-label={t(`Position ${i + 1} entfernen`, `Remove line ${i + 1}`)}
            disabled={zeilen.length <= 1}
            onClick={() => setZeilen(zeilen.filter((_, j) => j !== i))}
          >
            <Icon symbol={Trash2} />
          </button>
        </div>
      ))}
      <div className="fa-pos-fuss">
        <button
          type="button"
          className="fa-link"
          onClick={() => setZeilen([...zeilen, { text: '', menge: '1', preis: '' }])}
          data-testid="fa-pos-neu"
        >
          <Icon symbol={Plus} />
          {t('Position hinzufügen', 'Add line item')}
        </button>
        <span className="fa-pos-summe" data-testid="fa-pos-summe">
          {t('Summe netto', 'Net total')} <strong>{euro(summe, true)}</strong>
        </span>
      </div>
      {fehler && <span className="fa-fehler">{fehler}</span>}
    </fieldset>
  );
}

/** Die Positionen eines Datensatzes als Tabelle mit Summe. */
function PositionenTabelle({ positionen }: { positionen: Position[] }) {
  return (
    <table className="fa-pos-tabelle" data-testid="fa-pos-tabelle">
      <thead>
        <tr>
          <th>{t('Leistung', 'Description')}</th>
          <th>{t('Menge', 'Qty')}</th>
          <th>{t('Preis', 'Price')}</th>
          <th>{t('Summe', 'Total')}</th>
        </tr>
      </thead>
      <tbody>
        {positionen.map((p, i) => (
          <tr key={i}>
            <td>{p.text}</td>
            <td>{zahl(p.menge, Number.isInteger(p.menge) ? 0 : 2)}</td>
            <td>{euro(p.preis, true)}</td>
            <td>{euro(p.menge * p.preis, true)}</td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr>
          <th colSpan={3}>{t('Summe netto', 'Net total')}</th>
          <td>{euro(positionenSumme(positionen), true)}</td>
        </tr>
      </tfoot>
    </table>
  );
}

function GrundDialog({
  titel,
  frage,
  pflicht,
  schliessen,
  bestaetigen,
}: {
  titel: string;
  frage: string;
  pflicht: boolean;
  schliessen: () => void;
  bestaetigen: (satz: string) => void;
}) {
  const [satz, setSatz] = useState('');
  const [fehlt, setFehlt] = useState(false);
  return (
    <Dialogform offen beiSchliessen={schliessen} titel={titel} groesse="klein">
      <Formular
        onAbsenden={() => {
          if (pflicht && !satz.trim()) {
            setFehlt(true);
            return;
          }
          bestaetigen(satz.trim());
        }}
        aktionen={
          <>
            <Knopf art="still" onKlick={schliessen}>
              {t('Abbrechen', 'Cancel')}
            </Knopf>
            <Knopf art="haupt" typ="absenden" kennzeichen="fa-grund-ok">
              {titel}
            </Knopf>
          </>
        }
      >
        <Feld
          kennung="fa-grund"
          beschriftung={frage}
          hinweis={
            fehlt ? (
              <span className="fa-fehler">{t('Bitte einen Satz.', 'Please add a sentence.')}</span>
            ) : undefined
          }
        >
          <textarea id="fa-grund" rows={3} value={satz} onChange={ev => setSatz(ev.target.value)} />
        </Feld>
      </Formular>
    </Dialogform>
  );
}

/** Eine App an `#app` hängen. */
export function starten(def: AppDef): void {
  document.title = def.titel;
  const knoten = document.getElementById('app');
  // Erst die Stammdaten, dann das erste Bild: ein eben angelegter Kunde
  // steht sonst als „Kunde 26" in der Liste.
  if (knoten) void stammLaden().then(() => createRoot(knoten).render(<FachApp def={def} />));
  // Ändert der Rahmen den Platz der Kapsel (`--ara-kapsel-platz` am <html>),
  // misst der Seitenkopf neu; er hört sonst nur auf Größenänderungen.
  new MutationObserver(() => window.dispatchEvent(new Event('resize'))).observe(
    document.documentElement,
    { attributes: true, attributeFilter: ['style'] }
  );
}
