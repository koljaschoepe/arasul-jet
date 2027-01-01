/**
 * Der Bericht des Löschens vor der Weitergabe (J81), an Stelle der ganzen
 * Oberfläche.
 *
 * Das Gerät löscht sich unter dieser Seite weg. Solange Backend und Proxy noch
 * stehen, holt sie den Stand; das Ergebnis ist nachgemessen, nicht behauptet.
 * Hat sie es, sagt sie dem Gerät Bescheid, und das entfernt auch die letzten
 * Dienste. Was hier steht, bleibt stehen, bis jemand den Tab schließt.
 *
 * Reißt die Verbindung vorher ab, behauptet die Seite nichts, sondern nennt den
 * Bericht am Gerät.
 */
import { useEffect, useState } from 'react';
import { CircleCheck, TriangleAlert } from '@marken/symbole';
import { Alert, AlertDescription, Ladezustand } from '@marken';
import { AuthCard } from '@/components/ui/AuthCard';
import { useApi } from '@/hooks/useApi';

interface Punkt {
  ok: boolean;
  was: string;
  gemessen: string;
}

interface Stand {
  status: 'laeuft' | 'fertig' | 'unvollstaendig';
  schritt: string;
  punkte: Punkt[];
}

const TAKT_MS = 2000;
/** So viele Fragen in Folge ohne Antwort (gut eine Minute), dann ist die Verbindung weg. */
const VERLOREN_AB = 30;

export function WeitergabeBericht({ kennung }: { kennung: string }) {
  const api = useApi();
  const [stand, setStand] = useState<Stand | null>(null);
  const [verloren, setVerloren] = useState(false);

  useEffect(() => {
    let aus = false;
    let fehlschlaege = 0;
    let uhr: ReturnType<typeof setTimeout>;
    const frage = async () => {
      try {
        const neu = await api.post<Stand>(
          '/werksreset/weitergabe/stand',
          { kennung },
          { showError: false, signal: AbortSignal.timeout(10_000) }
        );
        if (aus) return;
        fehlschlaege = 0;
        setVerloren(false);
        setStand(neu);
        if (neu.status !== 'laeuft') {
          // Kommt das nicht an, räumt das Gerät nach zehn Minuten von selbst auf.
          await api
            .post('/werksreset/weitergabe/abgeholt', { kennung }, { showError: false })
            .catch(() => undefined);
          return;
        }
      } catch {
        if (aus) return;
        fehlschlaege += 1;
        if (fehlschlaege >= VERLOREN_AB) setVerloren(true);
      }
      uhr = setTimeout(() => void frage(), TAKT_MS);
    };
    void frage();
    return () => {
      aus = true;
      clearTimeout(uhr);
    };
  }, [api, kennung]);

  const fertig = stand !== null && stand.status !== 'laeuft';
  const titel = !fertig
    ? 'Das Gerät wird gelöscht'
    : stand.status === 'fertig'
      ? 'Das Gerät ist leer'
      : 'Nicht alles ist gelöscht';

  return (
    <AuthCard title={titel} className="max-w-xl">
      <div className="flex flex-col gap-4 text-sm" data-testid="weitergabe-bericht">
        {!fertig && !verloren && (
          <>
            <Ladezustand meldung={stand?.schritt ?? 'Das Löschen beginnt'} />
            <p className="text-muted-foreground">
              Lassen Sie das Gerät eingeschaltet und diese Seite offen. Hier steht gleich, was
              wirklich gelöscht ist.
            </p>
          </>
        )}

        {!fertig && verloren && (
          <Alert variant="destructive">
            <TriangleAlert className="size-4" />
            <AlertDescription>
              Das Gerät antwortet nicht mehr. Ob alles gelöscht ist, kann diese Seite nicht sagen.
              Der Bericht steht am Gerät im Ordner der Installation, in der Datei
              WEITERGABE-BERICHT.txt.
            </AlertDescription>
          </Alert>
        )}

        {fertig && (
          <>
            {stand.status === 'unvollstaendig' && (
              <Alert variant="destructive">
                <TriangleAlert className="size-4" />
                <AlertDescription>
                  Geben Sie das Gerät so nicht weiter. Was noch da ist, steht unten. Am Gerät
                  wiederholt „sudo bash scripts/setup/factory-reset.sh“ das Löschen.
                </AlertDescription>
              </Alert>
            )}
            <ul className="flex flex-col gap-2">
              {stand.punkte.map(punkt => (
                <li key={punkt.was} className="flex items-start gap-2">
                  {punkt.ok ? (
                    <CircleCheck className="mt-0.5 size-4 shrink-0" aria-label="Gelöscht" />
                  ) : (
                    <TriangleAlert
                      className="mt-0.5 size-4 shrink-0 text-destructive"
                      aria-label="Noch da"
                    />
                  )}
                  <span className="min-w-0 break-words">
                    <span className="block">{punkt.was}</span>
                    <span className="block text-xs text-muted-foreground">{punkt.gemessen}</span>
                  </span>
                </li>
              ))}
            </ul>
            <p className="text-muted-foreground">
              Kopien auf Datenträgern, am Ziel außer Haus und auf verbundenen Rechnern gibt es
              weiter. Auf einer SSD lassen sich gelöschte Daten mit Spezialwerkzeug teils noch
              lesen, wenn sie nicht verschlüsselt war.
            </p>
            <p className="text-muted-foreground">
              Das Gerät schaltet jetzt die letzten Dienste ab und ist danach nicht mehr erreichbar.
              Den vollständigen Bericht finden Sie dort in der Datei WEITERGABE-BERICHT.txt.
            </p>
          </>
        )}
      </div>
    </AuthCard>
  );
}
