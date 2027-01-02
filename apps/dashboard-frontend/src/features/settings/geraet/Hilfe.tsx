/**
 * „Hilfe" im Bereich Gerät (J85): der Export für uns, und was darin steht.
 *
 * Gezeigt wird die Datei selbst, nicht eine Beschreibung von ihr: „Herunterladen"
 * speichert den Text, der im Blatt steht, ohne ihn neu zu holen. Was er enthalten
 * darf, entscheidet `services/hilfe/` im Backend. Verschicken tut ihn ein Mensch.
 */
import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { LifeBuoy } from '@marken/symbole';
import { Alert, AlertDescription, Blatt, Button, Feldgruppe } from '@marken';
import { SUPPORT_EMAIL } from '@/config/branding';
import { useApi } from '@/hooks/useApi';

interface HilfeExport {
  dateiname: string;
  text: string;
  enthaelt: string[];
  enthaeltNicht: string[];
}

function speichere({ dateiname, text }: HilfeExport) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = dateiname;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

function Punkte({ titel, punkte }: { titel: string; punkte: string[] }) {
  return (
    <div className="text-sm">
      <p className="font-medium text-foreground">{titel}</p>
      <ul className="mt-1 list-disc pl-5 text-muted-foreground">
        {punkte.map(punkt => (
          <li key={punkt}>{punkt}</li>
        ))}
      </ul>
    </div>
  );
}

export function Hilfe() {
  const api = useApi();
  const [offen, setOffen] = useState(false);
  const holen = useMutation({
    // Das Backend gibt jedem Abschnitt 15 Sekunden.
    mutationFn: () =>
      api.get<{ data: HilfeExport }>('/ops/hilfe-export', { showError: false }).then(r => r.data),
    onSuccess: () => setOffen(true),
  });
  const inhalt = holen.data;

  return (
    <Feldgruppe
      titel="Hilfe"
      symbol={<LifeBuoy />}
      beschreibung="Wenn etwas nicht läuft, hilft uns der Export weiter: eine Textdatei mit dem Zustand des Geräts, ohne Passwörter und ohne Daten von Personen."
    >
      <div className="flex flex-col gap-3" data-abschnitt="hilfe" data-testid="hilfe">
        {holen.isError && (
          <Alert variant="destructive">
            <AlertDescription>
              Der Export ließ sich nicht erzeugen. Am Gerät selbst geht es mit
              „./scripts/util/export-support-logs.sh“.
            </AlertDescription>
          </Alert>
        )}
        <div>
          <Button variant="outline" disabled={holen.isPending} onClick={() => holen.mutate()}>
            {holen.isPending ? 'Wird zusammengestellt …' : 'Export ansehen'}
          </Button>
        </div>
      </div>
      {inhalt && (
        <Blatt
          offen={offen}
          beiSchliessen={() => setOffen(false)}
          titel="Export für die Hilfe"
          beschreibung="Das ist die ganze Datei. Das Gerät verschickt sie nicht, das tun Sie."
          breite="breit"
          kennzeichen="hilfe-export"
          fuss={
            <Button variant="solid" onClick={() => speichere(inhalt)}>
              Herunterladen
            </Button>
          }
        >
          <div className="flex flex-col gap-4">
            <Punkte titel="Darin steht" punkte={inhalt.enthaelt} />
            <Punkte titel="Nicht darin" punkte={inhalt.enthaeltNicht} />
            <pre
              className="rounded-md border border-border bg-muted p-3 font-mono text-xs whitespace-pre-wrap break-words"
              data-testid="hilfe-export-text"
            >
              {inhalt.text}
            </pre>
            <p className="text-sm text-muted-foreground">
              Schicken Sie die Datei an{' '}
              <a href={`mailto:${SUPPORT_EMAIL}`} className="text-primary hover:underline">
                {SUPPORT_EMAIL}
              </a>{' '}
              und schreiben Sie dazu, was nicht geht und seit wann.
            </p>
          </div>
        </Blatt>
      )}
    </Feldgruppe>
  );
}
