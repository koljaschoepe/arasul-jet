/**
 * Verwaltung → KI-Zugang (J68): der Anbieter, bei dem dieses Gerät rechnet,
 * solange es keine lokale KI hat. Steht an der Stelle von „Modelle".
 *
 * OBEN STEHT, AN WEN INHALTE GEHEN, und im Formular noch einmal, bevor jemand
 * speichert: das ist die Entscheidung, die hier fällt, der Rest sind Angaben.
 * Gespeichert wird mit Prüfung, damit ein Tippfehler hier auffällt und nicht
 * erst in einem Lauf. Der Schlüssel kommt nie zurück, nur seine letzten Zeichen.
 */
import { useState, type FormEvent, type ReactNode } from 'react';
import { Check, CircleAlert, Cloud, Info } from '@marken/symbole';
import {
  Bestaetigung,
  Button,
  Feldgruppe,
  Formularseite,
  Input,
  Kopf,
  Label,
  Meldung,
} from '@marken';
import { SkeletonText } from '@/components/ui/Skeleton';
import { useToast } from '@/contexts/ToastContext';
import {
  andererServer,
  serverVon,
  useKiLage,
  useKiZugangAktionen,
  type KiZugang,
  type KiZugangWunsch,
  type Pruefung,
} from './kizugang/useKiZugang';

function Feld({
  id,
  titel,
  hinweis,
  children,
}: {
  id: string;
  titel: string;
  hinweis?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{titel}</Label>
      {children}
      {hinweis && (
        <p id={`${id}-hinweis`} className="text-xs text-muted-foreground">
          {hinweis}
        </p>
      )}
    </div>
  );
}

function ZugangFormular({
  zugang,
  laeuft,
  onSpeichern,
  onAbbrechen,
}: {
  zugang: KiZugang | null;
  laeuft: boolean;
  onSpeichern: (wunsch: KiZugangWunsch) => void;
  onAbbrechen?: () => void;
}) {
  const [name, setName] = useState(zugang?.name ?? '');
  const [adresse, setAdresse] = useState(zugang?.basis_url ?? '');
  const [schluessel, setSchluessel] = useState('');
  const [modellText, setModellText] = useState(zugang?.modell_text ?? '');
  const [modellBild, setModellBild] = useState(zugang?.modell_bild ?? '');
  const [gleichzeitig, setGleichzeitig] = useState(String(zugang?.gleichzeitig ?? 4));

  const server = serverVon(adresse);
  const zahl = Number(gleichzeitig);
  const umgezogen = andererServer(zugang?.basis_url, adresse);
  const hinterlegt = zugang?.schluessel_hinterlegt === true && !umgezogen;
  const bereit =
    name.trim() !== '' &&
    server !== null &&
    modellText.trim() !== '' &&
    Number.isInteger(zahl) &&
    zahl >= 1 &&
    zahl <= 32;

  const absenden = (e: FormEvent) => {
    e.preventDefault();
    if (!bereit || laeuft) return;
    onSpeichern({
      name: name.trim(),
      basis_url: adresse.trim(),
      modell_text: modellText.trim(),
      modell_bild: modellBild.trim() || null,
      gleichzeitig: zahl,
      ...(schluessel.trim()
        ? { schluessel: schluessel.trim() }
        : hinterlegt
          ? {}
          : { schluessel: null }),
    });
  };

  return (
    <form
      className="flex max-w-xl flex-col gap-4"
      onSubmit={absenden}
      data-testid="ki-zugang-formular"
    >
      <Feld
        id="ki-name"
        titel="Name des Anbieters"
        hinweis="So heißt er in Läufen und Meldungen. Sie wählen ihn selbst."
      >
        <Input
          id="ki-name"
          value={name}
          maxLength={60}
          onChange={e => setName(e.target.value)}
          aria-describedby="ki-name-hinweis"
        />
      </Feld>
      <Feld
        id="ki-adresse"
        titel="Adresse (OpenAI-kompatibel)"
        hinweis="Steht in der Anleitung des Anbieters als „Base URL“ und endet meist auf /v1. Ohne /chat/completions, das hängt das Gerät an."
      >
        <Input
          id="ki-adresse"
          type="url"
          inputMode="url"
          value={adresse}
          maxLength={300}
          placeholder="https://"
          autoCapitalize="none"
          spellCheck={false}
          onChange={e => setAdresse(e.target.value)}
          aria-describedby="ki-adresse-hinweis"
        />
      </Feld>
      {server && /^http:/i.test(adresse.trim()) && (
        <Meldung art="warnung" kennzeichen="ki-zugang-http">
          Diese Adresse ist nicht verschlüsselt. Das passt nur zu einem Server im eigenen Netz.
        </Meldung>
      )}
      <Feld
        id="ki-schluessel"
        titel="Schlüssel"
        hinweis={
          umgezogen && zugang?.schluessel_hinterlegt
            ? 'Die Adresse zeigt auf einen anderen Server. Der bisherige Schlüssel gilt dort nicht, tragen Sie den neuen ein. Leer heißt: dieser Server braucht keinen.'
            : hinterlegt
              ? `Hinterlegt, endet auf ${zugang?.endet_auf ?? ''}. Leer lassen, um ihn zu behalten.`
              : 'Der API-Schlüssel aus Ihrem Konto beim Anbieter. Er wird verschlüsselt abgelegt und nie wieder angezeigt.'
        }
      >
        <Input
          id="ki-schluessel"
          type="password"
          value={schluessel}
          maxLength={500}
          autoComplete="off"
          onChange={e => setSchluessel(e.target.value)}
          aria-describedby="ki-schluessel-hinweis"
        />
      </Feld>
      <Feld
        id="ki-modell-text"
        titel="Modell für Text"
        hinweis="Genau so, wie der Anbieter das Modell in seiner Liste nennt."
      >
        <Input
          id="ki-modell-text"
          value={modellText}
          maxLength={120}
          autoCapitalize="none"
          spellCheck={false}
          onChange={e => setModellText(e.target.value)}
          aria-describedby="ki-modell-text-hinweis"
        />
      </Feld>
      <Feld
        id="ki-modell-bild"
        titel="Modell für Bilder (freiwillig)"
        hinweis="Für Apps, die Fotos oder Scans ansehen. Liest dasselbe Modell auch Bilder, tragen Sie es hier noch einmal ein."
      >
        <Input
          id="ki-modell-bild"
          value={modellBild}
          maxLength={120}
          autoCapitalize="none"
          spellCheck={false}
          onChange={e => setModellBild(e.target.value)}
          aria-describedby="ki-modell-bild-hinweis"
        />
      </Feld>
      <Feld
        id="ki-gleichzeitig"
        titel="Anfragen zugleich"
        hinweis="1 bis 32, weitere warten. 4 passt für die meisten Verträge."
      >
        <Input
          id="ki-gleichzeitig"
          type="number"
          min={1}
          max={32}
          className="w-24"
          value={gleichzeitig}
          onChange={e => setGleichzeitig(e.target.value)}
          aria-describedby="ki-gleichzeitig-hinweis"
        />
      </Feld>

      {server && name.trim() && (
        <p className="text-sm text-foreground" data-testid="ki-zugang-vorschau">
          {`Nach dem Speichern gehen Inhalte aus Apps und Flows an „${name.trim()}“ (${server}).`}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={!bereit} loading={laeuft} data-testid="ki-zugang-speichern">
          Speichern und prüfen
        </Button>
        {onAbbrechen && (
          <Button type="button" variant="ghost" onClick={onAbbrechen}>
            Abbrechen
          </Button>
        )}
      </div>
    </form>
  );
}

function PruefErgebnis({ pruefung }: { pruefung: Pruefung }) {
  return (
    <ul
      className="flex flex-col gap-1.5"
      role="status"
      data-testid="ki-zugang-pruefung"
      data-ok={pruefung.ok ? 'true' : 'false'}
    >
      {pruefung.geprueft.map(g => (
        <li key={g.modell} className="flex items-start gap-2 text-sm">
          {g.ok ? (
            <Check className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          ) : (
            <CircleAlert className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden="true" />
          )}
          <span className="min-w-0 break-words">
            <span className="font-mono">{g.modell}</span>{' '}
            <span className={g.ok ? 'text-muted-foreground' : 'text-destructive'}>
              {g.ok ? 'antwortet.' : g.fehler}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}

function ZugangAnzeige({ zugang }: { zugang: KiZugang }) {
  const zeilen: Array<[string, string]> = [
    ['Adresse', zugang.basis_url],
    ['Modell für Text', zugang.modell_text],
    ['Modell für Bilder', zugang.modell_bild ?? 'keines'],
    ['Schlüssel', zugang.endet_auf ? `endet auf ${zugang.endet_auf}` : 'keiner'],
    ['Anfragen zugleich', String(zugang.gleichzeitig)],
  ];
  return (
    <dl
      className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm"
      data-testid="ki-zugang-angaben"
    >
      {zeilen.map(([beschriftung, wert]) => (
        <div key={beschriftung} className="contents">
          <dt className="text-muted-foreground">{beschriftung}</dt>
          <dd className="min-w-0 break-words text-foreground">{wert}</dd>
        </div>
      ))}
    </dl>
  );
}

export function KiZugangSettings() {
  const toast = useToast();
  const { laedt, zugang } = useKiLage();
  const { speichern, entfernen, pruefen } = useKiZugangAktionen();
  const [bearbeiten, setBearbeiten] = useState(false);
  const [entfernenOffen, setEntfernenOffen] = useState(false);
  const [pruefung, setPruefung] = useState<Pruefung | null>(null);

  const handlePruefen = () => {
    setPruefung(null);
    // Kommt gar keine Antwort, hat useApi den Fehler schon gezeigt.
    pruefen.mutate(undefined, { onSuccess: setPruefung });
  };
  const handleSpeichern = (wunsch: KiZugangWunsch) =>
    speichern.mutate(wunsch, {
      onSuccess: () => {
        setBearbeiten(false);
        toast.success('Der KI-Zugang ist gespeichert.');
        handlePruefen();
      },
    });
  const handleEntfernen = () =>
    entfernen.mutate(undefined, {
      onSuccess: () => {
        setEntfernenOffen(false);
        setBearbeiten(false);
        setPruefung(null);
        toast.success('Der KI-Zugang ist entfernt.');
      },
    });

  return (
    <div className="min-w-0 animate-in fade-in" data-testid="ki-zugang-seite">
      <Kopf
        titel="KI-Zugang"
        beschreibung="Dieses Gerät hat keine lokale KI. Apps und Flows rechnen bei dem Anbieter, den Sie hier eintragen."
      />
      {laedt ? (
        <SkeletonText lines={5} />
      ) : (
        <Formularseite>
          <Feldgruppe titel="Anbieter" symbol={<Cloud />}>
            <div className="flex flex-col gap-4">
              <p
                className="text-sm font-medium text-foreground"
                data-testid="ki-zugang-satz"
                data-betriebsart={zugang ? 'extern' : 'ohne'}
              >
                {zugang
                  ? `Inhalte, die Apps und Flows an die KI geben, gehen an „${zugang.name}“ (${serverVon(zugang.basis_url) ?? zugang.basis_url}).`
                  : 'Kein KI-Modell eingerichtet. Apps laufen, aber ihre KI-Schritte melden, dass ein Modell fehlt.'}
              </p>
              {zugang && !bearbeiten ? (
                <>
                  <ZugangAnzeige zugang={zugang} />
                  {pruefung && <PruefErgebnis pruefung={pruefung} />}
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      loading={pruefen.isPending}
                      onClick={handlePruefen}
                      data-testid="ki-zugang-pruefen"
                    >
                      Verbindung prüfen
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setBearbeiten(true)}
                      data-testid="ki-zugang-bearbeiten"
                    >
                      Bearbeiten
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setEntfernenOffen(true)}
                      data-testid="ki-zugang-entfernen"
                    >
                      Entfernen
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Die Prüfung stellt jedem Modell eine kurze Frage ohne Inhalte aus Ihren Apps.
                  </p>
                </>
              ) : (
                <ZugangFormular
                  zugang={zugang}
                  laeuft={speichern.isPending}
                  onSpeichern={handleSpeichern}
                  {...(zugang ? { onAbbrechen: () => setBearbeiten(false) } : {})}
                />
              )}
            </div>
          </Feldgruppe>
          <Feldgruppe titel="Was hier nicht geht" symbol={<Info />}>
            <ul className="flex flex-col gap-1.5 text-sm text-muted-foreground">
              <li>
                Suche nach ähnlichen Inhalten (Einbettungen): das rechnet nur eine lokale KI. Apps,
                die sie brauchen, bekommen eine Fehlermeldung.
              </li>
              {zugang && !zugang.modell_bild && (
                <li data-testid="ki-zugang-ohne-bild">
                  Bilder ansehen: dafür fehlt oben ein Modell für Bilder. Text aus Fotos und Scans
                  liest das Gerät trotzdem selbst.
                </li>
              )}
            </ul>
          </Feldgruppe>
        </Formularseite>
      )}
      <Bestaetigung
        offen={entfernenOffen}
        beiSchliessen={() => setEntfernenOffen(false)}
        beiBestaetigen={handleEntfernen}
        titel="KI-Zugang entfernen?"
        frage="Der Schlüssel wird gelöscht. KI-Schritte in Apps und Flows gehen erst wieder, wenn ein neuer Zugang eingetragen ist."
        jaText="Entfernen"
        art="gefahr"
        laeuft={entfernen.isPending}
      />
    </div>
  );
}
