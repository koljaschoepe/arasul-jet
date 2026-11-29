/**
 * Firmenordner: der Baum der zwei Ebenen mit der Zahl der Personen, ein Klick
 * zeigt die Stufen je Person (M5, Verwaltung Firmenordner; gebaut in J33,
 * 22.09.2026, Auftrag firmenordner-rechte-im-frontend).
 *
 * Oben nur der Baum. Größe mit Grenze, letzte Änderungen, Papierkorb und
 * Wegwerfen stehen im aufgeklappten Ordner (`firmenordner/OrdnerBaum.tsx`),
 * der Abgleich in einem zugeklappten Abschnitt darunter. Adressen des
 * Dateidienstes stehen hier nirgends: wer einen Rechner verbindet, findet den
 * Befehl dazu in den Einstellungen unter „Angemeldete Rechner" (eine Stelle je
 * Funktion; der Administrator hat dieselben Einstellungen wie jeder).
 *
 * Die Stufen je Person gibt es nur hier, am Ordner (`RechteJeOrdner`); der
 * Bereich Personen zeigt sie nicht mehr.
 *
 * Die Rolle blendet aus, das Backend entscheidet: jeder Weg dieser Seite
 * trägt `requireRole('admin')`.
 */
import { useState } from 'react';
import type { ReactNode } from 'react';
import { Check, FolderPlus, FolderTree, ListOrdered, RefreshCw } from '@marken/symbole';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  Feldgruppe,
  Formularseite,
  Kopf,
  Leerzustand,
  Werkzeug,
} from '@marken';
import { SkeletonText } from '@/components/ui/Skeleton';
import { useToast } from '@/contexts/ToastContext';
import type { ApiError } from '@/hooks/useApi';
import { useApi } from '@/hooks/useApi';
import { useQueryClient } from '@tanstack/react-query';
import { useBenutzer } from './personen/usePersonen';
import { formatBytes } from '@/utils/formatting';
import { AenderungenDialog } from './firmenordner/AenderungenDialog';
import { GrenzeDialog } from './firmenordner/GrenzeDialog';
import { OrdnerAnlegenDialog } from './firmenordner/OrdnerAnlegenDialog';
import { OrdnerBaum } from './firmenordner/OrdnerBaum';
import { OrdnerEntfernenDialog } from './firmenordner/OrdnerEntfernenDialog';
import { PapierkorbDialog } from './firmenordner/PapierkorbDialog';
import {
  ORDNER_KEY,
  RECHTE_KEY,
  useOrdner,
  useOrdnerAnlegen,
  useOrdnerLoeschen,
  usePapierkorbUebersicht,
  usePlatz,
  useRechte,
  type Ordner,
} from './firmenordner/useFirmenordner';

export function FirmenordnerSettings() {
  const toast = useToast();
  const api = useApi();
  const qc = useQueryClient();
  const { data, isLoading, isError } = useOrdner();
  const { data: benutzer, isLoading: benutzerLaden } = useBenutzer();
  const anlegen = useOrdnerAnlegen();
  const loeschen = useOrdnerLoeschen();
  const { data: rechte } = useRechte();

  const [anlegenOffen, setAnlegenOffen] = useState(false);
  const [wegwerfen, setWegwerfen] = useState<Ordner | null>(null);
  const [wegwerfenFehler, setWegwerfenFehler] = useState<string | null>(null);
  const [aenderungen, setAenderungen] = useState<Ordner | null>(null);
  const [papierkorbFuer, setPapierkorbFuer] = useState<Ordner | null>(null);
  const [grenzeFuer, setGrenzeFuer] = useState<Ordner | null>(null);
  const [abgleichLaeuft, setAbgleichLaeuft] = useState(false);

  const ordner = data?.ordner ?? [];
  const zustand = data?.zustand ?? null;
  const wurzel = ordner.find(o => o.art === 'wurzel') ?? null;
  const bereiche = ordner.filter(o => o.ebene === 1 && o.art === 'geteilt');

  const handleAnlegen = (neu: Parameters<typeof anlegen.mutate>[0]) => {
    anlegen.mutate(neu, {
      onSuccess: o => {
        setAnlegenOffen(false);
        toast.success(
          o.raum_id
            ? `„${o.kennung}“ angelegt.`
            : `„${o.kennung}“ angelegt. Er kommt bei den Mitarbeitern an, sobald Sie „Jetzt nachholen“ wählen.`
        );
      },
    });
  };

  const handleWurzel = () => {
    anlegen.mutate(
      { kennung: 'firma', name: 'Firma', ebene: 0, art: 'wurzel' },
      {
        onSuccess: () =>
          toast.success(
            'Der Hauptordner „firma“ steht. Alle lesen ihn, Administratoren schreiben.'
          ),
      }
    );
  };

  const handleWegwerfen = (o: Ordner) => {
    setWegwerfenFehler(null);
    loeschen.mutate(
      { id: o.id, kennung: o.kennung },
      {
        onSuccess: () => {
          setWegwerfen(null);
          toast.success(`„${o.kennung}“ ist weg.`);
        },
        onError: err => setWegwerfenFehler((err as ApiError).message),
      }
    );
  };

  const handleAbgleich = async () => {
    setAbgleichLaeuft(true);
    try {
      const res = await api.post<{
        data: { an: boolean; nutzer: number; raeume: number; rechte: number; offen: string[] };
      }>('/firmenordner/abgleich');
      const b = res.data;
      const zahl = (n: number) => n.toLocaleString('de-DE');
      toast.success(
        `Nachgeholt: ${zahl(b.nutzer)} Konten, ${zahl(b.raeume)} Ordner, ${zahl(b.rechte)} Rechte` +
          (b.offen.length ? `; ${zahl(b.offen.length)} noch offen.` : '.')
      );
    } finally {
      setAbgleichLaeuft(false);
      void qc.invalidateQueries({ queryKey: ORDNER_KEY });
      void qc.invalidateQueries({ queryKey: RECHTE_KEY });
    }
  };

  const an = zustand?.an ?? true;
  const { data: papierkorb } = usePapierkorbUebersicht(Boolean(zustand?.an && zustand.erreichbar));
  const { data: platz } = usePlatz(Boolean(zustand?.an && zustand.erreichbar));
  // Die Warnung steht über dem Baum, bevor ein Abgleich an der Grenze scheitert
  // (J33): „knapp" ab 90 % der Grenze oder unter 10 GB frei auf dem Gerät.
  const eng = (platz?.ordner ?? []).filter(p => p.stufe !== 'gut');
  const voll = eng.some(p => p.stufe === 'voll');

  // Nachholen nur, wenn es etwas nachzuholen gibt (J35): ein Knopf, der immer
  // dasteht, fragt den Administrator, ob er ihn druecken muss -- und er weiss
  // es nicht. Offen ist, was der Dienst noch nicht kennt.
  const offen =
    (zustand?.nutzer_offen ?? 0) +
    (zustand?.rechte_offen ?? 0) +
    ordner.filter(o => !o.raum_id).length;

  // Die Schritte stehen, bis Hauptordner und ein Bereich da sind; danach ist
  // die Rechte-Matrix selbst die Anleitung.
  const eingerichtet = Boolean(wurzel) && bereiche.length > 0;

  return (
    <div className="animate-in fade-in" data-testid="firmenordner-seite">
      <Kopf
        titel="Firmenordner"
        beschreibung="Die Ordner der Firma auf dem Gerät, und wer darin liest oder schreibt."
        werkzeuge={
          an && !isError ? (
            <Werkzeug
              symbol={<FolderPlus />}
              beschriftung="Ordner anlegen"
              onClick={() => setAnlegenOffen(true)}
              data-testid="ordner-anlegen-oeffnen"
            />
          ) : null
        }
      />

      {isLoading || benutzerLaden ? (
        <SkeletonText lines={5} />
      ) : isError ? (
        <p className="text-sm text-muted-foreground" data-testid="firmenordner-fehler">
          Die Ordner ließen sich nicht laden.
        </p>
      ) : !an ? (
        <Leerzustand
          symbol={<FolderTree />}
          titel="Auf diesem Gerät läuft kein Firmenordner"
          beschreibung="Der Firmenordner ist auf diesem Gerät nicht eingeschaltet. Ihr Betreuer schaltet ihn ein."
        />
      ) : (
        <Formularseite>
          {zustand && !zustand.erreichbar && (
            <Alert variant="destructive" data-testid="firmenordner-nicht-erreichbar">
              <AlertTitle>Der Firmenordner ist gerade nicht erreichbar</AlertTitle>
              <AlertDescription>
                Ordner und Rechte lassen sich trotzdem anlegen. Sobald er wieder antwortet, steht
                unter „Abgleich“ „Jetzt nachholen“, und was fehlt, kommt bei den Mitarbeitern an.
              </AlertDescription>
            </Alert>
          )}

          {!eingerichtet && (
            <Feldgruppe titel="So richten Sie den Firmenordner ein" symbol={<ListOrdered />}>
              <ol className="flex flex-col gap-ui-3 text-sm" data-testid="firmenordner-schritte">
                <Schritt
                  nummer={1}
                  erledigt={Boolean(wurzel)}
                  titel="Hauptordner anlegen"
                  text="Der oberste Ordner „Firma“. Alle lesen ihn, Administratoren schreiben."
                  kennzeichen="schritt-hauptordner"
                >
                  <Button
                    size="sm"
                    onClick={handleWurzel}
                    disabled={anlegen.isPending}
                    data-testid="wurzel-anlegen"
                  >
                    Hauptordner anlegen
                  </Button>
                </Schritt>
                <Schritt
                  nummer={2}
                  erledigt={bereiche.length > 0}
                  titel="Einen Bereich anlegen"
                  text="Zum Beispiel „Projekte“ oder „Buchhaltung“. Darin lassen sich später Projekte anlegen."
                  kennzeichen="schritt-bereich"
                >
                  <Button size="sm" variant="outline" onClick={() => setAnlegenOffen(true)}>
                    Bereich anlegen
                  </Button>
                </Schritt>
                <Schritt
                  nummer={3}
                  erledigt={false}
                  titel="Rechte vergeben"
                  text="Im Baum einen Ordner aufklappen und je Mitarbeiter wählen: keine, lesen oder schreiben."
                  kennzeichen="schritt-rechte"
                />
              </ol>
            </Feldgruppe>
          )}

          <Feldgruppe
            titel="Ordner"
            symbol={<FolderTree />}
            beschreibung="Ein Klick auf einen Ordner zeigt, wer ihn mit welcher Stufe sieht. Rechte auf einem Bereich gelten für jedes Projekt darin."
          >
            {eng.length > 0 && (
              <Alert
                variant={voll ? 'destructive' : 'default'}
                data-testid="firmenordner-platz-warnung"
              >
                <AlertTitle>
                  {voll ? 'Ein Bereich ist voll' : 'Ein Bereich wird bald voll'}
                </AlertTitle>
                <AlertDescription>
                  <ul className="flex flex-col gap-1">
                    {eng.map(p => (
                      <li key={String(p.ordner_id)}>
                        „{p.kennung}“:{' '}
                        {p.begrenzt_durch === 'platte'
                          ? `auf dem Gerät sind nur noch ${formatBytes(p.frei)} frei.`
                          : `${formatBytes(p.belegt)} von ${formatBytes(p.grenze)} belegt, frei ${formatBytes(p.frei)}.`}
                      </li>
                    ))}
                  </ul>
                  <span className="mt-1 block">
                    {eng.some(p => p.begrenzt_durch === 'platte')
                      ? 'Ein Abgleich, der mehr bringt, wird abgewiesen. Heben Sie die Grenze in der Spalte „Platz“ an oder sprechen Sie mit Ihrem Betreuer über mehr Platz auf dem Gerät.'
                      : 'Ein Abgleich, der mehr bringt, wird abgewiesen. Heben Sie die Grenze in der Spalte „Platz“ an.'}
                  </span>
                </AlertDescription>
              </Alert>
            )}
            {ordner.length === 0 ? (
              <Leerzustand
                symbol={<FolderTree />}
                titel="Noch kein Ordner"
                beschreibung="Legen Sie einen Bereich an. Rechte darauf gelten für alles darunter; wer nur ein Projekt sehen soll, bekommt es einzeln."
              />
            ) : (
              <OrdnerBaum
                ordner={ordner}
                benutzer={benutzer ?? []}
                papierkorb={papierkorb}
                platz={platz?.ordner}
                onGrenze={setGrenzeFuer}
                onAenderungen={setAenderungen}
                onWegwerfen={setWegwerfen}
                onPapierkorb={setPapierkorbFuer}
              />
            )}
          </Feldgruppe>

          {zustand?.erreichbar !== false && (
            <Accordion type="multiple" data-testid="firmenordner-abgleich-abschnitt">
              <AccordionItem value="abgleich">
                <AccordionTrigger>
                  <span className="flex items-center gap-2">
                    <RefreshCw className="size-4 text-muted-foreground" aria-hidden="true" />
                    Abgleich
                    {offen > 0 && (
                      <span className="text-sm font-normal text-muted-foreground">
                        {`· ${offen.toLocaleString('de-DE')} offen`}
                      </span>
                    )}
                  </span>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="flex flex-col gap-ui-3 text-sm" data-testid="firmenordner-offen">
                    <p className="text-muted-foreground">
                      {offen === 0
                        ? 'Alles ist bei den Mitarbeitern angekommen.'
                        : offen === 1
                          ? 'Eine Änderung an Ordnern, Konten oder Rechten ist noch nicht im Firmenordner angekommen. Das passiert, wenn er kurz nicht erreichbar war.'
                          : `${offen.toLocaleString('de-DE')} Änderungen an Ordnern, Konten oder Rechten sind noch nicht im Firmenordner angekommen. Das passiert, wenn er kurz nicht erreichbar war.`}
                    </p>
                    {offen > 0 && (
                      <span>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => void handleAbgleich()}
                          disabled={abgleichLaeuft}
                          data-testid="firmenordner-abgleich"
                        >
                          <RefreshCw className="size-4" aria-hidden="true" />
                          {abgleichLaeuft ? 'Holt nach…' : 'Jetzt nachholen'}
                        </Button>
                      </span>
                    )}
                  </div>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          )}
        </Formularseite>
      )}

      <OrdnerAnlegenDialog
        offen={anlegenOffen}
        laeuft={anlegen.isPending}
        bereiche={bereiche}
        onSchliessen={() => setAnlegenOffen(false)}
        onAnlegen={handleAnlegen}
      />
      <OrdnerEntfernenDialog
        fuer={wegwerfen}
        rechte={
          wegwerfen ? (rechte ?? []).filter(r => String(r.ordner_id) === String(wegwerfen.id)) : []
        }
        laeuft={loeschen.isPending}
        fehler={wegwerfenFehler}
        onSchliessen={() => {
          setWegwerfen(null);
          setWegwerfenFehler(null);
        }}
        onWegwerfen={handleWegwerfen}
      />
      <AenderungenDialog fuer={aenderungen} onSchliessen={() => setAenderungen(null)} />
      <PapierkorbDialog fuer={papierkorbFuer} onSchliessen={() => setPapierkorbFuer(null)} />
      <GrenzeDialog
        fuer={grenzeFuer}
        platz={
          grenzeFuer
            ? (platz?.ordner.find(p => String(p.ordner_id) === String(grenzeFuer.id)) ?? null)
            : null
        }
        platteFrei={platz?.platte.frei ?? null}
        onSchliessen={() => setGrenzeFuer(null)}
      />
    </div>
  );
}

/**
 * Ein Schritt der Einrichtung: Nummer, was zu tun ist, und der Knopf dazu --
 * oder ein Haken, wenn er getan ist (J35). Drei Handlungen ohne Reihenfolge
 * standen vorher nebeneinander, und wer zum ersten Mal kam, wusste nicht, wo
 * anfangen.
 */
function Schritt({
  nummer,
  erledigt,
  titel,
  text,
  kennzeichen,
  children,
}: {
  nummer: number;
  erledigt: boolean;
  titel: string;
  text: string;
  kennzeichen: string;
  children?: ReactNode;
}) {
  return (
    <li
      className="flex items-start gap-ui-3"
      data-testid={kennzeichen}
      data-erledigt={erledigt ? 'ja' : 'nein'}
    >
      <span
        className="flex size-6 shrink-0 items-center justify-center rounded-full border border-border text-xs font-medium"
        aria-hidden="true"
      >
        {erledigt ? <Check className="size-3.5" /> : nummer}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="font-medium text-foreground">
          {titel}
          {erledigt && <span className="sr-only"> (erledigt)</span>}
        </span>
        <span className="text-muted-foreground">{text}</span>
        {!erledigt && children && <span className="mt-1">{children}</span>}
      </span>
    </li>
  );
}
