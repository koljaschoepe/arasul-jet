/**
 * Der zweite Faktor (J75): bei der Anmeldung kommt zum Passwort ein Code aus
 * einer Authenticator-App. Einrichten kann ihn die Verwaltung, freiwillig, auf
 * einem öffentlichen Gerät muss sie (J71, `ZweiterFaktorPflicht.tsx`); wer
 * ihn hat, bekommt hier neue Wiederherstellungscodes, ein eigenes Passwort für
 * den Firmenordner und schaltet ihn aus.
 *
 * Geheimnis, Codes und Ordner-Passwort zeigt das Gerät genau einmal.
 */
import { useState, type FormEvent, type ReactNode } from 'react';
import { encode } from 'uqr';
import { Check, Copy, Download, FolderLock, KeyRound, ShieldCheck } from '@marken/symbole';
import { Alert, AlertDescription, Button, Feldgruppe, Input, Kopf, Label } from '@marken';
import { useAuth } from '@/contexts/AuthContext';
import { fehlertext } from '@/utils/fehlertext';
import { formatDate } from '@/utils/formatting';
import { useZweiterFaktor, useZweiterFaktorTun, type Einrichtung } from './useZweiterFaktor';

/** Schwarz auf Weiß in jedem Theme: umgekehrt liest ihn nicht jede App. */
function QrCode({ inhalt }: { inhalt: string }) {
  const { data, size } = encode(inhalt, { ecc: 'M', border: 4 });
  const pfad = data
    .flatMap((zeile, y) => zeile.map((an, x) => (an ? `M${x} ${y}h1v1h-1z` : '')))
    .join('');
  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="size-48 shrink-0 rounded-md border border-border"
      role="img"
      aria-label="QR-Code für die Authenticator-App"
      shapeRendering="crispEdges"
      data-testid="zweiter-faktor-qr"
    >
      <rect width={size} height={size} fill="white" />
      <path d={pfad} fill="black" />
    </svg>
  );
}

function Kopieren({ text }: { text: string }) {
  const [kopiert, setKopiert] = useState(false);
  const kopieren = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setKopiert(true);
      window.setTimeout(() => setKopiert(false), 2000);
    } catch {
      // Ohne Zwischenablage bleibt der Text markierbar.
    }
  };
  return (
    <Button type="button" variant="outline" size="sm" onClick={() => void kopieren()}>
      {kopiert ? (
        <Check className="size-4" aria-hidden="true" />
      ) : (
        <Copy className="size-4" aria-hidden="true" />
      )}
      {kopiert ? 'Kopiert' : 'Kopieren'}
    </Button>
  );
}

function Feld({
  id,
  label,
  wert,
  setze,
  art,
}: {
  id: string;
  label: string;
  wert: string;
  setze: (wert: string) => void;
  art: 'passwort' | 'code';
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type={art === 'passwort' ? 'password' : 'text'}
        autoComplete={art === 'passwort' ? 'current-password' : 'one-time-code'}
        autoCapitalize="none"
        spellCheck={false}
        maxLength={art === 'passwort' ? 256 : 64}
        value={wert}
        onChange={e => setze(e.target.value)}
      />
    </div>
  );
}

function Fehler({ fehler }: { fehler: unknown }) {
  if (!fehler) return null;
  return (
    <Alert variant="destructive" role="alert">
      <AlertDescription>{fehlertext(fehler)}</AlertDescription>
    </Alert>
  );
}

/** Die Wiederherstellungscodes, einmal. Erst „Ich habe sie gesichert" schließt. */
export function CodesEinmal({ codes, beiFertig }: { codes: string[]; beiFertig: () => void }) {
  const text = codes.join('\n');
  const herunterladen = () => {
    const url = URL.createObjectURL(new Blob([`${text}\n`], { type: 'text/plain' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'arasul-wiederherstellungscodes.txt';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  };
  return (
    <Feldgruppe
      titel="Ihre Wiederherstellungscodes"
      symbol={<KeyRound />}
      beschreibung="Ist das Telefon weg, kommen Sie mit einem davon herein. Jeder gilt einmal. Sie stehen nur jetzt hier: bewahren Sie sie getrennt vom Telefon auf."
      className="border-b-0"
    >
      <div className="flex flex-col gap-4" data-testid="zweiter-faktor-codes">
        <ul className="grid grid-cols-1 gap-x-6 gap-y-1 rounded-md border border-border bg-muted p-3 font-mono text-sm select-all sm:max-w-[480px] sm:grid-cols-2">
          {codes.map(code => (
            <li key={code}>{code}</li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-2">
          <Kopieren text={text} />
          <Button type="button" variant="outline" size="sm" onClick={herunterladen}>
            <Download className="size-4" aria-hidden="true" />
            Herunterladen
          </Button>
          <Button type="button" size="sm" onClick={beiFertig} data-testid="zweiter-faktor-fertig">
            Ich habe sie gesichert
          </Button>
        </div>
      </div>
    </Feldgruppe>
  );
}

/** Einrichten in zwei Schritten: Passwort, dann QR-Code und erster Code. */
export function Einrichten({ beiCodes }: { beiCodes: (codes: string[]) => void }) {
  const einrichten = useZweiterFaktorTun<Einrichtung>('einrichten');
  const aktivieren = useZweiterFaktorTun<{ codes: string[] }>('aktivieren');
  const [passwort, setPasswort] = useState('');
  const [code, setCode] = useState('');
  const einrichtung = einrichten.data;

  const beginne = (e: FormEvent) => {
    e.preventDefault();
    einrichten.mutate({ passwort }, { onSuccess: () => setPasswort('') });
  };
  const schalteEin = (e: FormEvent) => {
    e.preventDefault();
    aktivieren.mutate(
      { einmalcode: code.trim() },
      { onSuccess: antwort => beiCodes(antwort.codes), onError: () => setCode('') }
    );
  };

  if (!einrichtung) {
    return (
      <Feldgruppe
        titel="Einrichten"
        symbol={<ShieldCheck />}
        beschreibung="Sie brauchen eine Authenticator-App auf dem Telefon, zum Beispiel die, die Sie schon für andere Konten nutzen."
        className="border-b-0"
      >
        <form onSubmit={beginne} className="flex flex-col gap-4 sm:max-w-[400px]">
          <Feld
            id="zf-passwort"
            label="Ihr Passwort"
            art="passwort"
            wert={passwort}
            setze={setPasswort}
          />
          <Fehler fehler={einrichten.error} />
          <div>
            <Button type="submit" loading={einrichten.isPending} disabled={!passwort}>
              Einrichten
            </Button>
          </div>
        </form>
      </Feldgruppe>
    );
  }

  return (
    <Feldgruppe
      titel="Mit der App verbinden"
      symbol={<ShieldCheck />}
      beschreibung="Scannen Sie den QR-Code in der App und geben Sie den Code ein, den sie danach zeigt. Erst damit ist der zweite Faktor an."
      className="border-b-0"
    >
      <div className="flex flex-wrap items-start gap-6">
        <QrCode inhalt={einrichtung.adresse} />
        <form
          onSubmit={schalteEin}
          className="flex min-w-0 flex-1 basis-[260px] flex-col gap-4 sm:max-w-[400px]"
        >
          <div className="space-y-1.5">
            <p className="text-sm font-medium text-foreground">Oder von Hand eintippen</p>
            <div className="flex flex-wrap items-center gap-2">
              <code
                className="font-mono text-xs break-all text-muted-foreground select-all"
                data-testid="zweiter-faktor-geheimnis"
              >
                {einrichtung.geheimnis.match(/.{1,4}/g)?.join(' ')}
              </code>
              <Kopieren text={einrichtung.geheimnis} />
            </div>
          </div>
          <Feld id="zf-code" label="Code aus der App" art="code" wert={code} setze={setCode} />
          <Fehler fehler={aktivieren.error} />
          <div>
            <Button type="submit" loading={aktivieren.isPending} disabled={!code.trim()}>
              Einschalten
            </Button>
          </div>
        </form>
      </div>
    </Feldgruppe>
  );
}

/** Ein Handgriff, der Passwort und Code verlangt. Auf, sobald man ihn wählt. */
function Handgriff<Antwort>({
  was,
  titel,
  symbol,
  beschreibung,
  knopf,
  gefahr = false,
  beiErfolg,
  children,
}: {
  was: 'codes' | 'ordner-passwort' | 'aus';
  titel: string;
  symbol: ReactNode;
  beschreibung: string;
  knopf: string;
  gefahr?: boolean;
  beiErfolg: (antwort: Antwort) => void;
  children?: ReactNode;
}) {
  const tun = useZweiterFaktorTun<Antwort>(was);
  const [offen, setOffen] = useState(false);
  const [passwort, setPasswort] = useState('');
  const [code, setCode] = useState('');

  const schliesse = () => {
    setOffen(false);
    setPasswort('');
    setCode('');
    tun.reset();
  };
  const absenden = (e: FormEvent) => {
    e.preventDefault();
    tun.mutate(
      { passwort, einmalcode: code.trim() },
      {
        onSuccess: antwort => {
          schliesse();
          beiErfolg(antwort);
        },
        onError: () => setCode(''),
      }
    );
  };

  return (
    <Feldgruppe titel={titel} symbol={symbol} beschreibung={beschreibung}>
      {children}
      {offen ? (
        <form onSubmit={absenden} className="flex flex-col gap-4 sm:max-w-[400px]">
          <Feld
            id={`zf-${was}-passwort`}
            label="Ihr Passwort"
            art="passwort"
            wert={passwort}
            setze={setPasswort}
          />
          <Feld
            id={`zf-${was}-code`}
            label="Code aus der App"
            art="code"
            wert={code}
            setze={setCode}
          />
          <Fehler fehler={tun.error} />
          <div className="flex gap-2">
            <Button
              type="submit"
              variant={gefahr ? 'destructive' : 'default'}
              loading={tun.isPending}
              disabled={!passwort || !code.trim()}
            >
              {knopf}
            </Button>
            <Button type="button" variant="ghost" onClick={schliesse}>
              Abbrechen
            </Button>
          </div>
        </form>
      ) : (
        <Button
          type="button"
          variant="outline"
          onClick={() => setOffen(true)}
          data-testid={`zweiter-faktor-${was}`}
        >
          {knopf}
        </Button>
      )}
    </Feldgruppe>
  );
}

export function ZweiterFaktor() {
  const { data, isLoading, isError } = useZweiterFaktor();
  const { checkAuth } = useAuth();
  const [codes, setCodes] = useState<string[] | null>(null);
  const [ordnerPasswort, setOrdnerPasswort] = useState<string | null>(null);

  let inhalt: ReactNode;
  if (codes) {
    inhalt = <CodesEinmal codes={codes} beiFertig={() => setCodes(null)} />;
  } else if (isLoading) {
    inhalt = <p className="text-sm text-muted-foreground">Wird geladen …</p>;
  } else if (isError || !data) {
    inhalt = <p className="text-sm text-muted-foreground">Der Zustand ließ sich nicht laden.</p>;
  } else if (!data.aktiv) {
    inhalt = <Einrichten beiCodes={setCodes} />;
  } else {
    inhalt = (
      <div className="flex flex-col gap-6">
        <p className="text-sm text-foreground" data-testid="zweiter-faktor-an">
          {`Eingeschaltet seit ${formatDate(data.aktivSeit ?? '')}.`}
        </p>
        <Handgriff<{ codes: string[] }>
          was="codes"
          titel="Wiederherstellungscodes"
          symbol={<KeyRound />}
          beschreibung="Für den Fall, dass das Telefon weg ist. Neue Codes ersetzen die alten."
          knopf="Neue Codes"
          beiErfolg={antwort => setCodes(antwort.codes)}
        >
          <p className="mb-4 text-sm text-muted-foreground">
            {`Noch ${data.codesUebrig} von 10 übrig.`}
          </p>
        </Handgriff>
        {data.firmenordner && (
          <Handgriff<{ passwort: string }>
            was="ordner-passwort"
            titel="Passwort für den Firmenordner"
            symbol={<FolderLock />}
            beschreibung="Der Firmenordner kennt keinen Code und nimmt Ihr Anmeldepasswort deshalb nicht mehr. Verbundene Rechner arbeiten weiter. Wer sich dort selbst anmeldet, braucht dieses eigene Passwort; ein neues ersetzt das alte."
            knopf="Passwort erzeugen"
            beiErfolg={antwort => setOrdnerPasswort(antwort.passwort)}
          >
            {ordnerPasswort && (
              <div className="mb-4 flex flex-col gap-2">
                <div className="flex flex-wrap items-center gap-3">
                  <code
                    className="rounded-md border border-border bg-muted px-3 py-2 font-mono text-sm select-all"
                    data-testid="zweiter-faktor-ordnerpasswort"
                  >
                    {ordnerPasswort}
                  </code>
                  <Kopieren text={ordnerPasswort} />
                </div>
                <p className="text-xs text-muted-foreground">Es steht nur jetzt hier.</p>
              </div>
            )}
          </Handgriff>
        )}
        <Handgriff<{ aktiv: boolean }>
          was="aus"
          titel="Ausschalten"
          symbol={<ShieldCheck />}
          beschreibung={
            data.pflicht
              ? 'Zum Beispiel für ein neues Telefon. Danach richten Sie ihn sofort wieder ein, vorher öffnet sich nichts anderes.'
              : 'Danach genügt zum Anmelden wieder das Passwort.'
          }
          knopf="Ausschalten"
          gefahr
          beiErfolg={() => {
            setOrdnerPasswort(null);
            if (data.pflicht) void checkAuth();
          }}
        />
      </div>
    );
  }

  return (
    <>
      <Kopf
        titel="Zweiter Faktor"
        beschreibung={
          data?.pflicht
            ? 'Zum Passwort kommt bei der Anmeldung ein Code von Ihrem Telefon. Dieses Gerät ist aus dem Internet erreichbar, deshalb ist er für Administratoren Pflicht.'
            : 'Zum Passwort kommt bei der Anmeldung ein Code von Ihrem Telefon. Freiwillig, und empfohlen, wenn das Gerät aus dem Internet erreichbar ist.'
        }
      />
      {inhalt}
    </>
  );
}
