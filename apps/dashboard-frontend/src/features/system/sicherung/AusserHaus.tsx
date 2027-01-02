/**
 * Das Ziel außer Haus (J76): SFTP oder S3, für einen gemieteten Server, an dem
 * keine SSD steckt. Ohne Ziel steht hier ein Satz und ein Knopf, sonst Ziel,
 * letzte Übertragung und der Fehler, wenn es einen gibt.
 *
 * EINTRAGEN GEHT IN SCHRITTEN, und jeder zeigt, was der vorige ergab: Angaben,
 * bei SFTP der Fingerabdruck des Servers (den bestätigt ein Mensch, bevor ein
 * Passwort hinausgeht), die Verbindung, das eigene Passwort. Wer danach eine
 * Angabe ändert, prüft neu.
 *
 * DER SCHLÜSSEL steht hier, bis jemand bestätigt, dass er verwahrt ist: die
 * Kopie am Ziel ist ohne ihn wertlos, und der Server, der ihn kennt, ist genau
 * der, der dann fehlt.
 */
import { useState, type FormEvent, type ReactNode } from 'react';
import { Archive, KeyRound, Loader2, ShieldAlert, Upload } from '@marken/symbole';
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  Checkbox,
  Dialogform,
  Feldgruppe,
  Input,
  Kennzahl,
  Kennzahlen,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from '@marken';
import { formatDate, formatZahl } from '@/utils/formatting';
import { fehlertext } from '@/utils/fehlertext';
import { inStaenden, zeitraum } from './umfang';
import { useSicherungStatus, type ZielZustand } from './useSicherung';
import {
  useSchluesselVerwahrt,
  useSchluesselZeigen,
  useZielEntfernen,
  useZielPruefen,
  useZielSetzen,
  useZielUebertragen,
  type Pruefergebnis,
  type ZielAngaben,
} from './useZiel';

const LEER = {
  art: 'sftp' as 'sftp' | 's3',
  host: '',
  port: '22',
  benutzer: '',
  anmeldung: 'passwort' as 'passwort' | 'schluessel',
  zugangswort: '',
  sshSchluessel: '',
  endpunkt: '',
  bucket: '',
  region: '',
  zugangsId: '',
  geheimnis: '',
  pfad: '',
};
type Formular = typeof LEER;

function angaben(f: Formular, fingerabdruck: string): ZielAngaben {
  if (f.art === 's3') {
    return {
      art: 's3',
      endpunkt: f.endpunkt.trim(),
      bucket: f.bucket.trim(),
      region: f.region.trim(),
      pfad: f.pfad.trim(),
      zugangs_id: f.zugangsId.trim(),
      geheimnis: f.geheimnis.trim(),
    };
  }
  return {
    art: 'sftp',
    host: f.host.trim(),
    port: Number(f.port) || 22,
    benutzer: f.benutzer.trim(),
    pfad: f.pfad.trim(),
    ...(f.anmeldung === 'passwort'
      ? { passwort: f.zugangswort }
      : { ssh_schluessel: f.sshSchluessel.trim() }),
    ...(fingerabdruck ? { fingerabdruck } : {}),
  };
}

const vollstaendig = (f: Formular) =>
  f.art === 's3'
    ? Boolean(f.endpunkt && f.bucket && f.zugangsId && f.geheimnis)
    : Boolean(
        f.host && f.benutzer && (f.anmeldung === 'passwort' ? f.zugangswort : f.sshSchluessel)
      );

function Feld({
  id,
  beschriftung,
  hinweis,
  children,
}: {
  id: string;
  beschriftung: string;
  hinweis?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Label htmlFor={id}>{beschriftung}</Label>
      {children}
      {hinweis && <p className="text-xs text-muted-foreground">{hinweis}</p>}
    </div>
  );
}

/** Ein Textfeld des Formulars, mit Beschriftung. */
function Textfeld({
  feld,
  stand,
  beschriftung,
  hinweis,
  geheim = false,
  mehrzeilig = false,
  platzhalter,
}: {
  feld: keyof Formular;
  stand: { f: Formular; aendere: (teil: Partial<Formular>) => void };
  beschriftung: string;
  hinweis?: string;
  geheim?: boolean;
  mehrzeilig?: boolean;
  platzhalter?: string;
}) {
  const id = `ziel-${feld}`;
  const eigenschaften = {
    id,
    value: stand.f[feld],
    onChange: (e: { target: { value: string } }) => stand.aendere({ [feld]: e.target.value }),
    placeholder: platzhalter,
    autoComplete: geheim ? 'new-password' : 'off',
    spellCheck: false,
    'data-testid': id,
  };
  return (
    <Feld id={id} beschriftung={beschriftung} hinweis={hinweis}>
      {mehrzeilig ? (
        <Textarea {...eigenschaften} rows={4} className="font-mono text-xs" />
      ) : (
        <Input {...eigenschaften} type={geheim ? 'password' : 'text'} />
      )}
    </Feld>
  );
}

function Fehler({ text }: { text: string }) {
  return (
    <Alert variant="destructive" data-testid="ziel-dialog-fehler">
      <AlertDescription>{text}</AlertDescription>
    </Alert>
  );
}

function EinrichtenDialog({ schliessen }: { schliessen: () => void }) {
  const [f, setF] = useState<Formular>(LEER);
  const [fingerabdruck, setFingerabdruck] = useState('');
  const [ergebnis, setErgebnis] = useState<Pruefergebnis | null>(null);
  const [passwort, setPasswort] = useState('');
  const [fehler, setFehler] = useState<string | null>(null);
  const pruefen = useZielPruefen();
  const setzen = useZielSetzen();
  const beschaeftigt = pruefen.isPending || setzen.isPending;

  const aendere = (teil: Partial<Formular>) => {
    setF(alt => ({ ...alt, ...teil }));
    setErgebnis(null);
    setFehler(null);
    // Ein anderer Server ist ein anderer Fingerabdruck.
    if ('host' in teil || 'port' in teil || 'art' in teil) setFingerabdruck('');
  };
  const pruefe = (abdruck: string) => {
    setFehler(null);
    setErgebnis(null);
    pruefen.mutate(angaben(f, abdruck), {
      onSuccess: setErgebnis,
      onError: e => setFehler(fehlertext(e)),
    });
  };
  const absenden = (e: FormEvent) => {
    e.preventDefault();
    if (beschaeftigt || !vollstaendig(f)) return;
    if (!ergebnis?.erfolg) {
      pruefe(fingerabdruck);
      return;
    }
    if (!passwort) return;
    setFehler(null);
    setzen.mutate(
      { ziel: angaben(f, fingerabdruck), passwort },
      { onSuccess: schliessen, onError: e2 => setFehler(fehlertext(e2)) }
    );
  };
  const stand = { f, aendere };
  const neuerAbdruck =
    ergebnis?.art === 'hostschluessel_bestaetigen' || ergebnis?.art === 'hostschluessel'
      ? ergebnis.fingerabdruck
      : null;

  return (
    <Dialogform
      offen
      beiSchliessen={schliessen}
      titel="Ziel außer Haus einrichten"
      fuss={
        <div className="flex w-full justify-end gap-3">
          <Button type="button" variant="outline" onClick={schliessen}>
            Abbrechen
          </Button>
          <Button
            type="submit"
            form="ziel-einrichten"
            disabled={
              beschaeftigt ||
              !vollstaendig(f) ||
              Boolean(neuerAbdruck) ||
              (ergebnis?.erfolg && !passwort)
            }
            data-testid="ziel-absenden"
          >
            {beschaeftigt && <Loader2 className="size-4 animate-spin" />}
            {ergebnis?.erfolg ? 'Eintragen' : 'Verbindung prüfen'}
          </Button>
        </div>
      }
    >
      <form id="ziel-einrichten" className="flex flex-col gap-4" onSubmit={absenden}>
        <Feld id="ziel-art" beschriftung="Art">
          <Select value={f.art} onValueChange={v => aendere({ art: v as Formular['art'] })}>
            <SelectTrigger id="ziel-art" data-testid="ziel-art">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="sftp">SFTP</SelectItem>
              <SelectItem value="s3">S3</SelectItem>
            </SelectContent>
          </Select>
        </Feld>

        {f.art === 'sftp' ? (
          <>
            <div className="grid gap-4 sm:grid-cols-[1fr_6rem]">
              <Textfeld
                feld="host"
                stand={stand}
                beschriftung="Server"
                platzhalter="ablage.example.de"
              />
              <Textfeld feld="port" stand={stand} beschriftung="Port" />
            </div>
            <Textfeld feld="benutzer" stand={stand} beschriftung="Benutzer" />
            <Feld id="ziel-anmeldung" beschriftung="Anmeldung am Ziel">
              <Select
                value={f.anmeldung}
                onValueChange={v => aendere({ anmeldung: v as Formular['anmeldung'] })}
              >
                <SelectTrigger id="ziel-anmeldung" data-testid="ziel-anmeldung">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="passwort">Mit Passwort</SelectItem>
                  <SelectItem value="schluessel">Mit SSH-Schlüssel</SelectItem>
                </SelectContent>
              </Select>
            </Feld>
            {f.anmeldung === 'passwort' ? (
              <Textfeld feld="zugangswort" stand={stand} beschriftung="Passwort am Ziel" geheim />
            ) : (
              <Textfeld
                feld="sshSchluessel"
                stand={stand}
                beschriftung="Privater SSH-Schlüssel"
                hinweis="Ein eigener Schlüssel nur für diese Sicherung, ohne Passphrase."
                mehrzeilig
              />
            )}
          </>
        ) : (
          <>
            <Textfeld
              feld="endpunkt"
              stand={stand}
              beschriftung="Adresse des Dienstes"
              platzhalter="https://s3.example.de"
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Textfeld feld="bucket" stand={stand} beschriftung="Bucket" />
              <Textfeld
                feld="region"
                stand={stand}
                beschriftung="Region (wenn der Anbieter eine nennt)"
              />
            </div>
            <Textfeld feld="zugangsId" stand={stand} beschriftung="Zugangs-ID" />
            <Textfeld feld="geheimnis" stand={stand} beschriftung="Geheimer Schlüssel" geheim />
          </>
        )}
        <Textfeld
          feld="pfad"
          stand={stand}
          beschriftung="Ordner am Ziel (freiwillig)"
          hinweis="Arasul legt darin einen eigenen Ordner an und löscht nur, was es selbst dort abgelegt hat."
        />

        {pruefen.isPending && (
          <p className="text-sm text-muted-foreground" role="status">
            Verbindet und legt zur Probe etwas an. Das dauert bis zu einer Minute.
          </p>
        )}
        {neuerAbdruck && (
          <Alert data-testid="ziel-fingerabdruck">
            <ShieldAlert className="size-4" />
            <AlertTitle>Ist das der richtige Server?</AlertTitle>
            <AlertDescription>
              <p>{ergebnis?.text}</p>
              <p className="break-all font-mono text-xs text-foreground">{neuerAbdruck}</p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setFingerabdruck(neuerAbdruck);
                  pruefe(neuerAbdruck);
                }}
                data-testid="ziel-fingerabdruck-stimmt"
              >
                Fingerabdruck stimmt
              </Button>
            </AlertDescription>
          </Alert>
        )}
        {ergebnis && !ergebnis.erfolg && !neuerAbdruck && <Fehler text={ergebnis.text ?? ''} />}
        {ergebnis?.erfolg && (
          <>
            <p className="text-sm font-medium text-foreground" data-testid="ziel-verbindung-steht">
              Die Verbindung steht, das Ziel nimmt Daten an.
            </p>
            {(ergebnis.staende ?? 0) > 0 && (
              <p className="text-sm text-muted-foreground">
                Dort liegen schon Sicherungen mit dem Schlüssel dieses Geräts.
              </p>
            )}
            <Feld id="ziel-passwort" beschriftung="Ihr Passwort">
              <Input
                id="ziel-passwort"
                type="password"
                value={passwort}
                onChange={e => setPasswort(e.target.value)}
                autoComplete="current-password"
                data-testid="ziel-passwort"
              />
            </Feld>
          </>
        )}
        {fehler && <Fehler text={fehler} />}
      </form>
    </Dialogform>
  );
}

/** Ein Dialog, der nur das eigene Passwort verlangt. */
export function PasswortDialog({
  titel,
  erklaerung,
  knopf,
  gefahr = false,
  laeuft,
  fehler,
  absenden,
  schliessen,
}: {
  titel: string;
  erklaerung: string;
  knopf: string;
  /** Der Knopf löscht etwas endgültig. */
  gefahr?: boolean;
  laeuft: boolean;
  fehler: unknown;
  absenden: (passwort: string) => void;
  schliessen: () => void;
}) {
  const [passwort, setPasswort] = useState('');
  return (
    <Dialogform
      offen
      beiSchliessen={schliessen}
      titel={titel}
      groesse="klein"
      fuss={
        <div className="flex w-full justify-end gap-3">
          <Button type="button" variant="outline" onClick={schliessen}>
            Abbrechen
          </Button>
          <Button
            type="submit"
            form="ziel-passwort-form"
            variant={gefahr ? 'destructive' : 'default'}
            disabled={!passwort || laeuft}
            data-testid="ziel-passwort-absenden"
          >
            {knopf}
          </Button>
        </div>
      }
    >
      <form
        id="ziel-passwort-form"
        className="flex flex-col gap-4"
        onSubmit={e => {
          e.preventDefault();
          if (passwort && !laeuft) absenden(passwort);
        }}
      >
        <p className="text-sm text-foreground">{erklaerung}</p>
        <Feld id="ziel-eigenes-passwort" beschriftung="Ihr Passwort">
          <Input
            id="ziel-eigenes-passwort"
            type="password"
            value={passwort}
            onChange={e => setPasswort(e.target.value)}
            autoComplete="current-password"
            data-testid="ziel-eigenes-passwort"
          />
        </Feld>
        {Boolean(fehler) && <Fehler text={fehlertext(fehler)} />}
      </form>
    </Dialogform>
  );
}

const OHNE_SCHLUESSEL =
  'Ohne diesen Code kommt aus der Kopie am Ziel nichts zurück. Niemand kann ihn nachträglich herstellen, auch Arasul nicht.';

function SchluesselDialog({ schliessen }: { schliessen: () => void }) {
  const zeigen = useSchluesselZeigen();
  const verwahrt = useSchluesselVerwahrt();
  const [haken, setHaken] = useState(false);
  const code = zeigen.data?.code;
  if (!code) {
    return (
      <PasswortDialog
        titel="Wiederherstellungscode anzeigen"
        erklaerung={OHNE_SCHLUESSEL}
        knopf="Anzeigen"
        laeuft={zeigen.isPending}
        fehler={zeigen.error}
        absenden={passwort => zeigen.mutate(passwort)}
        schliessen={schliessen}
      />
    );
  }
  return (
    <Dialogform
      offen
      beiSchliessen={schliessen}
      titel="Wiederherstellungscode wegschließen"
      groesse="klein"
      fuss={
        <div className="flex w-full justify-end">
          <Button
            type="button"
            disabled={!haken || verwahrt.isPending}
            onClick={() => verwahrt.mutate(undefined, { onSuccess: schliessen })}
            data-testid="ziel-code-verwahrt"
          >
            Fertig
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        <p
          className="select-all break-all rounded-md border border-border p-ui-3 font-mono text-sm text-foreground"
          data-testid="ziel-code"
        >
          {code}
        </p>
        <p className="text-sm font-medium text-foreground">{OHNE_SCHLUESSEL}</p>
        <p className="text-sm text-muted-foreground">
          Drucken Sie ihn aus oder legen Sie ihn in den Passwortmanager der Firma, nicht auf diesen
          Server und nicht ans Ziel. Nach „Fertig“ zeigt ihn diese Seite nicht noch einmal.
        </p>
        <Label htmlFor="ziel-code-haken" className="flex items-center gap-2 font-normal">
          <Checkbox
            id="ziel-code-haken"
            checked={haken}
            onCheckedChange={v => setHaken(v === true)}
            data-testid="ziel-code-haken"
          />
          Der Code liegt jetzt sicher außerhalb dieses Servers.
        </Label>
        {verwahrt.error && <Fehler text={fehlertext(verwahrt.error)} />}
      </div>
    </Dialogform>
  );
}

function zielName(ziel: NonNullable<ZielZustand['ziel']>): string {
  return ziel.art === 's3'
    ? `${(ziel.endpunkt ?? '').replace('https://', '')}/${ziel.bucket ?? ''}`
    : (ziel.host ?? '');
}

/**
 * Stände eines anderen Schlüssels am Ziel (J87). Löschen kann sie nur, wer den
 * Speicher verwaltet, deshalb steht hier der Ordner und kein Knopf.
 */
function FremdeStaende({ liste }: { liste: NonNullable<ZielZustand['fremde']>['liste'] }) {
  return (
    <Alert data-testid="ziel-fremde">
      <Archive className="size-4" />
      <AlertTitle>Am Ziel liegen auch Stände mit einem anderen Schlüssel</AlertTitle>
      <AlertDescription>
        <p>
          Von einer früheren Installation oder einem anderen Gerät. Sie entfallen nie von selbst,
          und dieses Gerät kann sie nicht löschen. Brauchen Sie sie nicht mehr, löschen Sie den
          Ordner beim Anbieter.
        </p>
        <ul className="flex flex-col gap-2">
          {liste.map(s => (
            <li key={s.ordner} className="flex flex-col gap-1">
              <span className="break-all font-mono text-xs text-foreground">{s.ordner}</span>
              <span className="flex flex-wrap gap-x-3 text-sm text-foreground">
                <span>{inStaenden(s.bytes, s.anzahl)}</span>
                <span>{zeitraum(s.aeltester, s.neuester)}</span>
              </span>
            </li>
          ))}
        </ul>
      </AlertDescription>
    </Alert>
  );
}

const STATUS_WORT: Record<string, string> = {
  neu: 'noch keine',
  laeuft: 'läuft',
  wartet: 'wartet',
};

export function AusserHaus() {
  const { data: status } = useSicherungStatus();
  const [dialog, setDialog] = useState<'einrichten' | 'entfernen' | 'schluessel' | null>(null);
  const uebertragen = useZielUebertragen();
  const entfernen = useZielEntfernen();
  const zu = () => setDialog(null);
  const z = status?.ziel;
  const da = Boolean(z?.eingerichtet && z.ziel);
  const gestoert = Boolean(z?.fehler) && z?.status !== 'laeuft';

  return (
    <Feldgruppe
      titel="Ziel außer Haus"
      symbol={<Upload />}
      beschreibung="Für einen Server ohne Datenträger: Nach jeder Sicherung geht der neue Stand verschlüsselt an einen Speicher der Firma, über SFTP oder S3."
      aktion={
        da ? (
          <Button
            variant="outline"
            onClick={() => uebertragen.mutate({ fortsetzen: false })}
            disabled={uebertragen.isPending || z?.status === 'laeuft' || z?.status === 'wartet'}
            data-testid="ziel-uebertragen"
          >
            {z?.status === 'laeuft' ? 'Überträgt …' : 'Jetzt übertragen'}
          </Button>
        ) : (
          <Button
            variant="outline"
            onClick={() => setDialog('einrichten')}
            data-testid="ziel-einrichten"
          >
            Ziel einrichten
          </Button>
        )
      }
    >
      <div className="flex flex-col gap-4" data-testid="ausser-haus">
        {!da && (
          <p className="text-sm text-muted-foreground" data-testid="ziel-keins">
            Kein Ziel eingerichtet. Die Sicherung bleibt auf diesem Gerät und auf dem Datenträger.
          </p>
        )}
        {da && z?.ziel && (
          <>
            {!z.schluesselVerwahrt && (
              <Alert data-testid="ziel-schluessel-offen">
                <KeyRound className="size-4" />
                <AlertTitle>Schließen Sie den Wiederherstellungscode weg</AlertTitle>
                <AlertDescription>
                  <p>{OHNE_SCHLUESSEL}</p>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setDialog('schluessel')}
                    data-testid="ziel-schluessel-zeigen"
                  >
                    Code anzeigen
                  </Button>
                </AlertDescription>
              </Alert>
            )}
            {z.status === 'wartet' && (
              <Alert data-testid="ziel-wartet">
                <ShieldAlert className="size-4" />
                <AlertTitle>Am Ziel liegen Sicherungen, die dieses Gerät nicht kennt</AlertTitle>
                <AlertDescription>
                  <p>
                    Soll dieses Gerät ein früheres ersetzen, holen Sie dessen Stand unten zurück.
                    Bis dahin wird nichts übertragen.
                  </p>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => uebertragen.mutate({ fortsetzen: true })}
                    disabled={uebertragen.isPending}
                    data-testid="ziel-fortsetzen"
                  >
                    Ohne Zurückholen weiter sichern
                  </Button>
                </AlertDescription>
              </Alert>
            )}
            {gestoert && (
              <Alert
                variant="destructive"
                className="border border-destructive"
                data-testid="ziel-fehler"
              >
                <ShieldAlert className="size-4" />
                <AlertTitle>Die letzte Übertragung ist fehlgeschlagen</AlertTitle>
                <AlertDescription>
                  <p>{z.fehler?.text}</p>
                  <p>Die Sicherung auf diesem Gerät läuft weiter.</p>
                </AlertDescription>
              </Alert>
            )}
            {!gestoert && z.veraltet && z.status !== 'wartet' && (
              <Alert variant="destructive" data-testid="ziel-veraltet">
                <ShieldAlert className="size-4" />
                <AlertDescription>
                  Seit über 48 Stunden ist keine Sicherung mehr am Ziel angekommen.
                </AlertDescription>
              </Alert>
            )}
            {uebertragen.error && (
              <p className="text-sm text-destructive" role="alert">
                {fehlertext(uebertragen.error)}
              </p>
            )}
            <Kennzahlen>
              <Kennzahl
                beschriftung="Ziel"
                wert={z.ziel.art === 's3' ? 'S3' : 'SFTP'}
                fussnote={zielName(z.ziel)}
              />
              <Kennzahl
                beschriftung="Letzte Übertragung"
                wert={
                  z.letzte
                    ? formatDate(z.letzte.zeitpunkt)
                    : (STATUS_WORT[z.status ?? ''] ?? 'noch keine')
                }
                fussnote={
                  z.status === 'laeuft'
                    ? 'Gerade läuft eine Übertragung.'
                    : gestoert
                      ? 'Der letzte Versuch ist gescheitert.'
                      : z.letzte
                        ? 'Angekommen und verschlüsselt.'
                        : 'Die erste kann je nach Leitung Stunden dauern.'
                }
              />
              <Kennzahl
                beschriftung="Stände am Ziel"
                wert={z.staende != null ? formatZahl(z.staende) : 'unbekannt'}
                fussnote={
                  z.aufraeumenOffen
                    ? 'Ältere ließen sich zuletzt nicht entfernen.'
                    : 'Aufbewahrt werden 7 Tage, 12 Wochen und 60 Monate.'
                }
              />
            </Kennzahlen>
            {z.fremde && z.fremde.liste.length > 0 && <FremdeStaende liste={z.fremde.liste} />}
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setDialog('einrichten')}
                data-testid="ziel-aendern"
              >
                Ziel ändern
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setDialog('entfernen')}
                data-testid="ziel-entfernen"
              >
                Ziel entfernen
              </Button>
            </div>
          </>
        )}
      </div>
      {dialog === 'einrichten' && <EinrichtenDialog schliessen={zu} />}
      {dialog === 'schluessel' && <SchluesselDialog schliessen={zu} />}
      {dialog === 'entfernen' && (
        <PasswortDialog
          titel="Ziel entfernen"
          erklaerung="Ab jetzt wird nichts mehr übertragen. Was am Ziel liegt, bleibt dort; den Zugang vergisst dieses Gerät."
          knopf="Entfernen"
          laeuft={entfernen.isPending}
          fehler={entfernen.error}
          absenden={passwort => entfernen.mutate(passwort, { onSuccess: zu })}
          schliessen={zu}
        />
      )}
    </Feldgruppe>
  );
}
