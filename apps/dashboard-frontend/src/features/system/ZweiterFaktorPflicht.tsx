/**
 * Den zweiten Faktor einrichten, bevor die Shell aufgeht (J71).
 *
 * Ist das Gerät öffentlich erreichbar, braucht ihn jeder Administrator. Das
 * Backend lässt bis dahin nur die Wege der Einrichtung zu
 * (`services/auth/oeffentlich.js`), und diese Seite zeigt genau die. Ausgesperrt
 * ist damit niemand: die Anmeldung geht, und die Einrichtung steht hier.
 *
 * Erst „Ich habe sie gesichert" führt weiter, denn die Wiederherstellungscodes
 * zeigt das Gerät nur dieses eine Mal.
 */
import { useState } from 'react';
import { AuthCard } from '@/components/ui/AuthCard';
import { CodesEinmal, Einrichten } from '@/features/einstellungen/ZweiterFaktor';

interface ZweiterFaktorPflichtProps {
  onFertig: () => void;
  onAbmelden: () => void;
}

function ZweiterFaktorPflicht({ onFertig, onAbmelden }: ZweiterFaktorPflichtProps) {
  const [codes, setCodes] = useState<string[] | null>(null);
  return (
    <AuthCard
      title="Zweiter Faktor"
      description="Dieses Gerät ist aus dem Internet erreichbar. Administratoren melden sich deshalb mit Passwort und Code an."
      className="max-w-xl"
      footer={
        codes ? null : (
          <button
            type="button"
            onClick={onAbmelden}
            className="text-xs text-muted-foreground hover:text-foreground hover:underline"
          >
            Abmelden
          </button>
        )
      }
    >
      <div data-testid="zweiter-faktor-pflicht">
        {codes ? (
          <CodesEinmal codes={codes} beiFertig={onFertig} />
        ) : (
          <Einrichten beiCodes={setCodes} />
        )}
      </div>
    </AuthCard>
  );
}

export default ZweiterFaktorPflicht;
