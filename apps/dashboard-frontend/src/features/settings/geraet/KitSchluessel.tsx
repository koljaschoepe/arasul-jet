/**
 * „Schlüssel für das Ara-Kit" im Bereich Gerät (J83): jeder gültige Schlüssel,
 * mit dem das Kit auf dieses Gerät kommt, woher er stammt und wann ihn zuletzt
 * jemand benutzte. Hier wird er auch widerrufen.
 *
 * DER SCHLÜSSEL AUS DER EINRICHTUNG STEHT OBEN ALS HINWEIS. Die Installation legt
 * ihn an, bevor es jemanden gibt, der ihn bestellt hätte, und er läuft nicht ab.
 *
 * DIE ÜBRIGEN STEHEN DARUNTER (J78): ein Schlüssel ohne Bereich des Kits gilt genauso
 * ohne Anmeldung. Hier lässt er sich sehen und widerrufen, angelegt wird er anderswo.
 *
 * ERSETZEN IST EINE FRAGE IM FORMULAR, mit „behalten" als Vorgabe: ein ersetzter
 * Schlüssel gilt sofort nicht mehr, und wer ihn noch benutzt, steht sonst ohne
 * Vorwarnung draußen.
 */
import { useState, type FormEvent } from 'react';
import { Check, Copy, Package } from '@marken/symbole';
import {
  Button,
  Dialogform,
  Feldgruppe,
  Input,
  Label,
  Meldung,
  RadioGroup,
  RadioGroupItem,
} from '@marken';
import { SkeletonText } from '@/components/ui/Skeleton';
import { useToast } from '@/contexts/ToastContext';
import useConfirm from '@/hooks/useConfirm';
import { formatDate } from '@/utils/formatting';
import {
  useKitSchluessel,
  useKitSchluesselAktionen,
  type KitBereich,
  type KitSchluessel as Schluessel,
  type NeuerSchluessel,
} from './useKitSchluessel';

const ZWECKE: Array<{ wert: KitBereich; titel: string; text: string }> = [
  {
    wert: 'app:deploy',
    titel: 'Apps einspielen',
    text: 'Der übliche Schlüssel: Apps in den Test bringen, live schalten und entfernen.',
  },
  {
    wert: 'system:update',
    titel: 'Gerät aktualisieren',
    text: 'Arasul auf eine neue Fassung bringen. Danach wieder widerrufen.',
  },
  {
    wert: 'feedback:agent',
    titel: 'Rückmeldungen lesen',
    text: 'Meldungen aus den Apps lesen, mit den Namen der Personen.',
  },
];

const HERKUNFT: Record<Schluessel['herkunft'], string> = {
  einrichtung: 'bei der Einrichtung entstanden',
  geraet: 'am Gerät angelegt',
  verwaltung: 'in der Verwaltung angelegt',
  schnittstelle: 'über die Schnittstelle angelegt',
};

// Ohne Bereich des Kits stehen die Kennungen da, die auch die Schnittstelle nennt.
const zweckVon = (s: Schluessel) =>
  s.fuer_kit
    ? ZWECKE.filter(z => s.bereiche.includes(z.wert))
        .map(z => z.titel)
        .join(', ')
    : s.bereiche.join(', ') || 'ohne Bereich';

function Zeile({
  s,
  gesperrt,
  onWiderrufen,
}: {
  s: Schluessel;
  gesperrt: boolean;
  onWiderrufen: () => void;
}) {
  return (
    <li
      className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border p-ui-3 last:border-b-0"
      data-testid={`kit-schluessel-${s.id}`}
    >
      <div className="flex min-w-0 flex-1 basis-60 flex-col gap-0.5">
        <span className="text-sm font-medium break-words text-foreground">{s.name}</span>
        <span className="text-xs text-muted-foreground">
          <span>{zweckVon(s)}</span>
          {' · '}
          <span className="font-mono">{`${s.praefix}…`}</span>
        </span>
        <span className="text-xs text-muted-foreground">
          <span>{HERKUNFT[s.herkunft]}</span>
          {' · '}
          <span>{formatDate(s.angelegt_am)}</span>
          {s.konto && (
            <>
              {' · '}
              <span>{`Konto: ${s.konto}`}</span>
            </>
          )}
        </span>
        <span className="text-xs text-muted-foreground">
          <span>
            {s.zuletzt_benutzt_am
              ? `zuletzt benutzt ${formatDate(s.zuletzt_benutzt_am)}`
              : 'noch nie benutzt'}
          </span>
          {' · '}
          <span>
            {s.laeuft_ab_am ? `läuft ab ${formatDate(s.laeuft_ab_am)}` : 'läuft nicht ab'}
          </span>
        </span>
      </div>
      <Button
        variant="ghost"
        size="sm"
        disabled={gesperrt}
        onClick={onWiderrufen}
        aria-label={`„${s.name}“ widerrufen`}
        data-testid={`kit-schluessel-widerrufen-${s.id}`}
      >
        Widerrufen
      </Button>
    </li>
  );
}

function Wahl({
  id,
  wert,
  titel,
  text,
}: {
  id: string;
  wert: string;
  titel: string;
  text?: string;
}) {
  return (
    <div className="flex items-start gap-2">
      <RadioGroupItem value={wert} id={id} className="mt-0.5" />
      <div className="flex min-w-0 flex-col gap-0.5">
        <Label htmlFor={id} className="break-words">
          {titel}
        </Label>
        {text && <p className="text-xs text-muted-foreground">{text}</p>}
      </div>
    </div>
  );
}

/** Steht nur, solange der Dialog offen ist: jede Öffnung beginnt frisch. */
function NeuDialog({
  liste,
  vorschlag,
  onSchliessen,
}: {
  liste: Schluessel[];
  /** Der Schlüssel, den „Ersetzen“ gemeint hat. */
  vorschlag: Schluessel | null;
  onSchliessen: () => void;
}) {
  const { anlegen } = useKitSchluesselAktionen();
  const [name, setName] = useState('');
  const [bereich, setBereich] = useState<KitBereich>('app:deploy');
  const [ersetzt, setErsetzt] = useState(vorschlag ? String(vorschlag.id) : '');
  const [neu, setNeu] = useState<NeuerSchluessel | null>(null);
  const [kopiert, setKopiert] = useState(false);

  const bisherige = liste.filter(s => s.bereiche.includes(bereich));
  const alt = bisherige.find(s => String(s.id) === ersetzt);

  const absenden = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || anlegen.isPending) return;
    anlegen.mutate(
      { name: name.trim(), bereich, ...(alt ? { ersetzt: alt.id } : {}) },
      { onSuccess: setNeu, onError: () => setErsetzt('') }
    );
  };

  const kopieren = async () => {
    if (!neu) return;
    try {
      await navigator.clipboard.writeText(neu.schluessel);
      setKopiert(true);
    } catch {
      // Ohne Zwischenablage: der Schlüssel steht da und lässt sich markieren.
    }
  };

  if (neu) {
    return (
      <Dialogform
        offen
        // Nur „Fertig" schließt: der Schlüssel ist danach nirgends nachzulesen.
        beiSchliessen={() => undefined}
        titel="Neuer Schlüssel"
        fuss={
          <Button onClick={onSchliessen} data-testid="kit-schluessel-fertig">
            Fertig
          </Button>
        }
      >
        <div className="flex flex-col gap-4">
          <p className="text-sm text-muted-foreground">
            Tragen Sie ihn jetzt im Ara-Kit ein. Er wird nur dieses eine Mal angezeigt.
          </p>
          <p
            className="rounded-md border border-border bg-muted p-3 font-mono text-sm break-all select-all"
            data-testid="kit-schluessel-wert"
          >
            {neu.schluessel}
          </p>
          <div>
            <Button variant="outline" onClick={() => void kopieren()}>
              {kopiert ? (
                <Check className="size-4" aria-hidden="true" />
              ) : (
                <Copy className="size-4" aria-hidden="true" />
              )}
              {kopiert ? 'Kopiert' : 'Kopieren'}
            </Button>
          </div>
          {neu.ersetzt && (
            <p className="text-sm text-foreground" data-testid="kit-schluessel-ersetzt">
              {`„${neu.ersetzt.name}“ gilt ab jetzt nicht mehr.`}
            </p>
          )}
        </div>
      </Dialogform>
    );
  }

  return (
    <Dialogform
      offen
      beiSchliessen={onSchliessen}
      titel="Neuer Schlüssel"
      schliesstBeiKlickDaneben={false}
      fuss={
        <>
          <Button type="button" variant="ghost" onClick={onSchliessen}>
            Abbrechen
          </Button>
          <Button
            type="submit"
            form="kit-schluessel-formular"
            disabled={!name.trim()}
            loading={anlegen.isPending}
            data-testid="kit-schluessel-anlegen"
          >
            {alt ? 'Anlegen und ersetzen' : 'Anlegen'}
          </Button>
        </>
      }
    >
      <form id="kit-schluessel-formular" className="flex flex-col gap-5" onSubmit={absenden}>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="kit-schluessel-name">Name</Label>
          <Input
            id="kit-schluessel-name"
            value={name}
            maxLength={100}
            autoComplete="off"
            onChange={e => setName(e.target.value)}
            aria-describedby="kit-schluessel-name-hinweis"
          />
          <p id="kit-schluessel-name-hinweis" className="text-xs text-muted-foreground">
            Wer ihn benutzt, zum Beispiel der Partner oder der Rechner.
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <p id="kit-schluessel-zweck" className="text-sm font-medium text-foreground">
            Wofür
          </p>
          <RadioGroup
            value={bereich}
            onValueChange={wert => {
              setBereich(wert as KitBereich);
              setErsetzt('');
            }}
            aria-labelledby="kit-schluessel-zweck"
          >
            {ZWECKE.map(z => (
              <Wahl key={z.wert} id={`zweck-${z.wert}`} {...z} />
            ))}
          </RadioGroup>
        </div>
        {bisherige.length > 0 && (
          <div className="flex flex-col gap-2" data-testid="kit-schluessel-ersetzen">
            <p id="kit-schluessel-bisher" className="text-sm font-medium text-foreground">
              Einen bisherigen ersetzen?
            </p>
            <RadioGroup
              value={ersetzt}
              onValueChange={setErsetzt}
              aria-labelledby="kit-schluessel-bisher"
            >
              <Wahl id="ersetzt-keinen" wert="" titel="Nein, alle bisherigen gelten weiter" />
              {bisherige.map(s => (
                <Wahl
                  key={s.id}
                  id={`ersetzt-${s.id}`}
                  wert={String(s.id)}
                  titel={`„${s.name}“ ersetzen`}
                  text={
                    s.zuletzt_benutzt_am
                      ? `zuletzt benutzt ${formatDate(s.zuletzt_benutzt_am)}`
                      : 'noch nie benutzt'
                  }
                />
              ))}
            </RadioGroup>
            {alt && (
              <p className="text-sm text-foreground">
                Der bisherige gilt sofort nicht mehr. Wer ihn benutzt, braucht dann den neuen.
              </p>
            )}
          </div>
        )}
      </form>
    </Dialogform>
  );
}

export function KitSchluessel() {
  const toast = useToast();
  const { confirm, ConfirmDialog } = useConfirm();
  const { data, isLoading, isError } = useKitSchluessel();
  const { widerrufen } = useKitSchluesselAktionen();
  const [dialog, setDialog] = useState<{ vorschlag: Schluessel | null } | null>(null);
  const alle = data ?? [];
  const liste = alle.filter(s => s.fuer_kit);
  const uebrige = alle.filter(s => !s.fuer_kit);
  const einrichtung = liste.find(s => s.herkunft === 'einrichtung');

  const handleWiderrufen = async (s: Schluessel) => {
    const ok = await confirm({
      title: `„${s.name}“ widerrufen?`,
      message:
        'Der Schlüssel gilt sofort nicht mehr, und das lässt sich nicht zurücknehmen. Wer ihn benutzt, braucht einen neuen. Ihre Apps laufen weiter.',
      confirmText: 'Widerrufen',
      cancelText: 'Abbrechen',
      confirmVariant: 'danger',
    });
    if (!ok) return;
    widerrufen.mutate(s.id, { onSuccess: () => toast.success(`„${s.name}“ ist widerrufen.`) });
  };

  return (
    <Feldgruppe
      titel="Schlüssel für das Ara-Kit"
      symbol={<Package />}
      beschreibung="Mit einem solchen Schlüssel kommt das Ara-Kit ohne Anmeldung auf dieses Gerät. Widerrufen Sie, was niemand mehr braucht."
      aktion={
        <Button
          variant="outline"
          size="sm"
          onClick={() => setDialog({ vorschlag: null })}
          data-testid="kit-schluessel-neu"
        >
          Neuer Schlüssel
        </Button>
      }
    >
      <div
        className="flex flex-col gap-4"
        data-abschnitt="kit-schluessel"
        data-testid="kit-schluessel"
      >
        {isLoading ? (
          <SkeletonText lines={3} />
        ) : isError ? (
          <p className="text-sm text-muted-foreground">Die Schlüssel ließen sich nicht laden.</p>
        ) : liste.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Es gilt kein Schlüssel. Das Ara-Kit kommt erst mit einem neuen auf dieses Gerät.
          </p>
        ) : (
          <>
            {einrichtung && (
              <Meldung
                art="hinweis"
                titel="Der Schlüssel aus der Einrichtung gilt noch"
                kennzeichen="kit-schluessel-einrichtung"
              >
                <p>
                  Er stand nach der Installation auf dem Bildschirm und läuft nicht ab. Ersetzen Sie
                  ihn durch einen eigenen, oder widerrufen Sie ihn, wenn ihn niemand benutzt.
                </p>
                <div className="mt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setDialog({ vorschlag: einrichtung })}
                    data-testid="kit-schluessel-einrichtung-ersetzen"
                  >
                    Ersetzen
                  </Button>
                </div>
              </Meldung>
            )}
            <ul className="rounded-md border border-border" data-testid="kit-schluessel-liste">
              {liste.map(s => (
                <Zeile
                  key={s.id}
                  s={s}
                  gesperrt={widerrufen.isPending}
                  onWiderrufen={() => void handleWiderrufen(s)}
                />
              ))}
            </ul>
          </>
        )}
        {uebrige.length > 0 && (
          <div className="flex flex-col gap-2" data-testid="kit-schluessel-uebrige">
            <p className="text-sm font-medium text-foreground">Andere Schlüssel</p>
            <p className="text-sm text-muted-foreground">
              Mit ihnen rufen andere Programme dieses Gerät auf, ebenfalls ohne Anmeldung. Nach dem
              Widerrufen kommt das Programm nicht mehr heran.
            </p>
            <ul className="rounded-md border border-border">
              {uebrige.map(s => (
                <Zeile
                  key={s.id}
                  s={s}
                  gesperrt={widerrufen.isPending}
                  onWiderrufen={() => void handleWiderrufen(s)}
                />
              ))}
            </ul>
          </div>
        )}
      </div>
      {dialog && (
        <NeuDialog
          liste={liste}
          vorschlag={dialog.vorschlag}
          onSchliessen={() => setDialog(null)}
        />
      )}
      {ConfirmDialog}
    </Feldgruppe>
  );
}
