/**
 * Alte Sicherungen ohne Frist (J86): Stände, die mit einem anderen Schlüssel
 * verschlüsselt sind, und Tagesordner aus alten Fassungen. Beides räumt das
 * Gerät nie von selbst weg, deshalb steht es hier mit Alter und Größe, und ein
 * Administrator löscht es einzeln, mit seinem Passwort. Liegt nichts davon da,
 * gibt es den Abschnitt nicht.
 */
import { useState } from 'react';
import { Archive } from '@marken/symbole';
import { Button, Feldgruppe } from '@marken';
import { useToast } from '@/contexts/ToastContext';
import { formatBytes, formatDate, formatZahl } from '@/utils/formatting';
import { PasswortDialog } from './AusserHaus';
import { useAlteLoeschen, type AlteSicherung } from './useSicherung';

const TITEL = {
  schluessel: 'Stände mit einem anderen Schlüssel',
  tagesordner: 'Tagesordner aus einer alten Fassung',
} as const;

const HERKUNFT = {
  schluessel:
    'Von einer früheren Installation oder einem anderen Gerät. Lesbar nur mit dem Wiederherstellungscode von dort.',
  tagesordner:
    'So hat das Gerät gesichert, bevor es Stände gab. Seitdem kommt hier nichts mehr dazu.',
} as const;

const WARNUNG = {
  schluessel:
    'Diese Stände sind danach weg und lassen sich nicht zurückholen. Gehören sie zu einem anderen Gerät, fehlen sie dort. Die Stände dieses Geräts bleiben.',
  tagesordner:
    'Diese Dateien sind danach weg und lassen sich nicht zurückholen. Die Stände dieses Geräts bleiben.',
} as const;

function umfang({ art, anzahl, bytes }: AlteSicherung): string {
  if (art === 'schluessel') {
    return anzahl === 1
      ? `${formatBytes(bytes)} in ${formatZahl(1)} Stand`
      : `${formatBytes(bytes)} in ${formatZahl(anzahl)} Ständen`;
  }
  return anzahl === 1
    ? `${formatBytes(bytes)} in ${formatZahl(1)} Datei`
    : `${formatBytes(bytes)} in ${formatZahl(anzahl)} Dateien`;
}

function alter({ aeltester, neuester }: AlteSicherung): string | null {
  if (!aeltester || !neuester) return null;
  return aeltester === neuester
    ? formatDate(aeltester)
    : `vom ${formatDate(aeltester)} bis ${formatDate(neuester)}`;
}

export function AlteSicherungen({ alte, gesperrt }: { alte: AlteSicherung[]; gesperrt: boolean }) {
  const toast = useToast();
  const loeschen = useAlteLoeschen();
  const [wahl, setWahl] = useState<AlteSicherung | null>(null);
  if (alte.length === 0 && !wahl) return null;

  const zu = () => {
    setWahl(null);
    loeschen.reset();
  };

  return (
    <Feldgruppe
      titel="Ältere Sicherungen"
      symbol={<Archive />}
      beschreibung="Diese Sicherungen entfallen nie von selbst. Brauchen Sie sie nicht mehr, löschen Sie sie hier."
    >
      <ul className="rounded-md border border-border" data-testid="alte-sicherungen">
        {alte.map(a => (
          <li
            key={a.id}
            data-testid={`alte-${a.id}`}
            className="flex flex-wrap items-center gap-3 border-b border-border p-ui-3 last:border-b-0"
          >
            <div className="flex min-w-0 flex-1 basis-60 flex-col gap-1">
              <span className="text-sm font-medium text-foreground">{TITEL[a.art]}</span>
              <span className="flex flex-wrap gap-x-3 text-sm text-foreground">
                <span>{a.ort === 'extern' ? 'Auf dem Datenträger' : 'Auf diesem Gerät'}</span>
                <span>{umfang(a)}</span>
                {alter(a) && <span>{alter(a)}</span>}
              </span>
              <span className="text-xs text-muted-foreground">{HERKUNFT[a.art]}</span>
            </div>
            <Button
              variant="outline"
              size="sm"
              disabled={gesperrt || loeschen.isPending}
              onClick={() => setWahl(a)}
              data-testid={`alte-loeschen-${a.id}`}
            >
              Löschen
            </Button>
          </li>
        ))}
      </ul>
      {wahl && (
        <PasswortDialog
          titel={wahl.art === 'schluessel' ? 'Alte Stände löschen' : 'Tagesordner löschen'}
          erklaerung={WARNUNG[wahl.art]}
          knopf={loeschen.isPending ? 'Löscht …' : 'Endgültig löschen'}
          gefahr
          laeuft={loeschen.isPending}
          fehler={loeschen.error}
          absenden={passwort =>
            loeschen.mutate(
              { id: wahl.id, kennzeichen: wahl.kennzeichen, passwort },
              {
                onSuccess: () => {
                  toast.success('Alte Sicherung gelöscht');
                  zu();
                },
              }
            )
          }
          schliessen={zu}
        />
      )}
    </Feldgruppe>
  );
}
