/**
 * Alles löschen vor Rückgabe oder Verkauf (J81).
 *
 * Der dritte Weg neben den beiden Stufen des Werksresets, und mit Absicht eine
 * eigene Gruppe: wer dort den Auslieferungszustand wählt, hält das Gerät für
 * leer, und das ist es nicht. Erst kommt die Übersicht, was geht und was bleibt,
 * dann Gerätename, Passwort und der Haken zum Wiederherstellungscode.
 *
 * Nach dem Start übernimmt `WeitergabeBericht` die ganze Seite.
 */
import { useState } from 'react';
import { TriangleAlert } from '@marken/symbole';
import { Alert, AlertDescription, Button, Checkbox, Input, Label } from '@marken';
import { useApi } from '@/hooks/useApi';
import { useWeitergabeStore } from '@/stores/weitergabeStore';
import { useKiLage } from '../kizugang/useKiZugang';

interface Uebersicht {
  geraetename: string;
  geht: string[];
  bleibt: string[];
  moeglich: boolean;
  grund: string | null;
}

export function Liste({ titel, punkte }: { titel: string; punkte: string[] }) {
  if (punkte.length === 0) return null;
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

export function Weitergabe() {
  const api = useApi();
  const ki = useKiLage();
  const beginne = useWeitergabeStore(s => s.beginne);

  const [uebersicht, setUebersicht] = useState<Uebersicht | null>(null);
  const [modelle, setModelle] = useState(false);
  const [name, setName] = useState('');
  const [passwort, setPasswort] = useState('');
  const [verstanden, setVerstanden] = useState(false);
  const [arbeitet, setArbeitet] = useState(false);

  const laden = async (mitModellen: boolean) => {
    setArbeitet(true);
    try {
      setUebersicht(await api.get<Uebersicht>(`/werksreset/weitergabe?modelle=${mitModellen}`));
    } catch {
      setUebersicht(null);
    } finally {
      setArbeitet(false);
    }
  };

  const starten = async () => {
    setArbeitet(true);
    try {
      const { kennung } = await api.post<{ kennung: string }>('/werksreset/weitergabe', {
        bestaetigung: name.trim(),
        passwort,
        kopienVerstanden: true,
        modelleLoeschen: modelle,
      });
      beginne(kennung);
    } catch {
      // Die Meldung zeigt useApi; es ist nichts gelöscht.
      setPasswort('');
      setArbeitet(false);
    }
  };

  const bereit =
    uebersicht !== null &&
    name.trim() === uebersicht.geraetename &&
    passwort.length > 0 &&
    verstanden &&
    !arbeitet;

  return (
    <div className="flex max-w-3xl flex-col gap-4" data-testid="weitergabe">
      {!uebersicht && (
        <div>
          <Button
            type="button"
            variant="outline"
            disabled={arbeitet}
            onClick={() => void laden(modelle)}
          >
            {arbeitet ? 'Wird geprüft …' : 'Zeigen, was gelöscht wird'}
          </Button>
        </div>
      )}

      {uebersicht && !uebersicht.moeglich && (
        <Alert variant="destructive">
          <TriangleAlert className="size-4" />
          <AlertDescription>{uebersicht.grund}</AlertDescription>
        </Alert>
      )}

      {uebersicht && uebersicht.moeglich && (
        <form
          className="flex flex-col gap-4 rounded-lg border border-border p-4"
          onSubmit={e => {
            e.preventDefault();
            if (bereit) void starten();
          }}
        >
          <Liste titel="Wird gelöscht" punkte={uebersicht.geht} />
          <Liste titel="Bleibt" punkte={uebersicht.bleibt} />
          <p className="text-sm text-muted-foreground">
            Gelöscht heißt nicht überschrieben. Auf einer SSD lassen sich Reste mit Spezialwerkzeug
            teils noch lesen, wenn sie nicht verschlüsselt war. Wer das ausschließen muss, löscht
            die SSD mit dem Werkzeug des Herstellers oder baut sie aus.
          </p>
          <p className="text-sm text-muted-foreground">
            Danach ist das Gerät aus dem Netz verschwunden, bis es jemand neu installiert. Diese
            Seite zeigt vorher, was wirklich gelöscht ist.
          </p>

          {ki.lokal && (
            <div className="flex items-start gap-2">
              <Checkbox
                id="weitergabe-modelle"
                className="mt-0.5"
                checked={modelle}
                onCheckedChange={an => {
                  setModelle(an === true);
                  void laden(an === true);
                }}
              />
              <Label htmlFor="weitergabe-modelle" className="font-normal leading-normal">
                Auch die KI-Modelle löschen. Sie enthalten keine Ihrer Daten.
              </Label>
            </div>
          )}

          <div className="flex flex-col gap-2">
            <Label htmlFor="weitergabe-name">
              Zum Bestätigen den Gerätenamen eintippen: <strong>{uebersicht.geraetename}</strong>
            </Label>
            <Input
              id="weitergabe-name"
              value={name}
              autoComplete="off"
              spellCheck={false}
              onChange={e => setName(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="weitergabe-passwort">Ihr Passwort</Label>
            <Input
              id="weitergabe-passwort"
              type="password"
              value={passwort}
              autoComplete="current-password"
              onChange={e => setPasswort(e.target.value)}
            />
          </div>
          <div className="flex items-start gap-2">
            <Checkbox
              id="weitergabe-code"
              className="mt-0.5"
              checked={verstanden}
              onCheckedChange={an => setVerstanden(an === true)}
            />
            <Label htmlFor="weitergabe-code" className="font-normal leading-normal">
              Ich habe den Wiederherstellungscode oder brauche die Kopien außerhalb des Geräts nicht
              mehr. Ohne ihn sind sie danach unlesbar.
            </Label>
          </div>
          <div>
            <Button type="submit" variant="destructive" disabled={!bereit}>
              {arbeitet ? 'Läuft …' : 'Alles endgültig löschen'}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
