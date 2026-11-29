/**
 * Die Personen am Gerät, in zwei Formen (Phase D5, Fund der D4-Abnahme; M5).
 *
 * BEI 390 PX STAND DIE VERWALTUNG NICHT. Die Tabelle hat mehrere Spalten und
 * trägt deshalb eine Mindestbreite; darunter rollt sie in ihrem Kasten
 * waagerecht. Auf einem Arbeitsplatz ist das richtig, am Telefon ist es eine
 * Tabelle, von der man immer nur ein Drittel sieht.
 *
 * Deshalb zwei Formen und EIN Satz Daten: unter 900 px eine Liste, in der
 * jede Person untereinander steht, darüber die Tabelle. Die Grenze ist
 * dieselbe, unter der die Shell schon ihre dritte Spalte einklappt
 * (`useSchmalesFenster`); es gibt keinen zweiten Schwellenwert im Produkt.
 *
 * Nicht beides gleichzeitig im Dokument mit `hidden`: die Kennungen der
 * Abnahme (`person-<name>`, `verwaltung-<name>`) wären dann doppelt da, und
 * ein Klick träfe die unsichtbare Hälfte.
 */
import type { ReactNode } from 'react';
import { useSchmalesFenster } from '@marken';
import { PersonAvatar } from '@/components/PersonAvatar';
import { formatDate } from '@/utils/formatting';
import { anzeigeName, bildAdresse, type Benutzer } from './usePersonen';

interface ListeProps {
  liste: Benutzer[];
  istIchSelbst: (b: Benutzer) => boolean;
  /** Der Schalter „Verwaltung" je Zeile; lebt beim Aufrufer, samt Mutation. */
  verwaltung: (b: Benutzer) => ReactNode;
  /**
   * Der Schalter „Werkstatt" je Zeile (Recht in der Werkstatt, technisch das
   * Kennzeichen `entwickler`, an dem auch das Terminal hängt); lebt beim
   * Aufrufer, samt Mutation.
   */
  entwickler: (b: Benutzer) => ReactNode;
  /** Die Knöpfe je Zeile. Sie leben beim Aufrufer, samt Mutationen. */
  aktionen: (b: Benutzer) => ReactNode;
}

/** Bild, Name und die Vermerke, die an ihm hängen. */
function Person({ b, ichSelbst }: { b: Benutzer; ichSelbst: boolean }) {
  const name = anzeigeName(b);
  return (
    <span className="flex items-center gap-3">
      <PersonAvatar name={name} bild={b.hat_bild ? bildAdresse(b.id) : null} />
      <span className="min-w-0">
        <span className="text-foreground">{name}</span>
        {!b.is_active && (
          <span className="ml-2 rounded bg-muted-foreground/15 px-1.5 py-0.5 text-xs font-medium text-muted-foreground">
            gesperrt
          </span>
        )}
        {ichSelbst && <span className="ml-2 text-xs text-muted-foreground">Sie</span>}
        {b.funktion && (
          <span className="block truncate text-xs text-muted-foreground">{b.funktion}</span>
        )}
      </span>
    </span>
  );
}

/**
 * Was hier steht, ist keine Geheimnis-Preisgabe: es sagt nur, ob ein Zweiter
 * das Passwort kennt. Genau deshalb muss es gewechselt werden.
 */
function Passwort({ b }: { b: Benutzer }) {
  return b.passwort_vom_admin ? (
    <span
      className="text-muted-foreground"
      data-testid={`startpasswort-${b.username}`}
      title="Wird bei der nächsten Anmeldung gewechselt."
    >
      Startpasswort
    </span>
  ) : (
    <span className="text-muted-foreground">eigenes</span>
  );
}

export function PersonenListe({
  liste,
  istIchSelbst,
  verwaltung,
  entwickler,
  aktionen,
}: ListeProps) {
  const schmal = useSchmalesFenster();

  if (schmal) {
    return (
      <ul className="rounded-md border border-border" data-testid="personen-liste">
        {liste.map(b => (
          <li
            key={String(b.id)}
            data-testid={`person-${b.username}`}
            className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border p-ui-3 last:border-b-0"
          >
            <span className="w-full text-sm font-medium">
              <Person b={b} ichSelbst={istIchSelbst(b)} />
            </span>
            <span className="w-full truncate text-xs text-muted-foreground">{b.email || '—'}</span>
            <span className="w-full text-xs text-muted-foreground">
              {`Zuletzt angemeldet: ${b.last_login ? formatDate(b.last_login) : 'noch nie'}`}
            </span>
            <span className="flex items-center gap-2 text-xs text-muted-foreground">
              <span>Verwaltung</span> {verwaltung(b)}
            </span>
            <span className="flex items-center gap-2 text-xs text-muted-foreground">
              <span>Recht in der Werkstatt</span> {entwickler(b)}
            </span>
            <span className="text-xs">
              <Passwort b={b} />
            </span>
            <span className="ml-auto flex gap-1">{aktionen(b)}</span>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className="overflow-x-auto">
      {/* Die Tabelle rollt in SICH, nicht die Seite (Phase D4). */}
      <table className="w-full min-w-[52rem] border-collapse text-sm" data-testid="personen-liste">
        <thead>
          <tr className="border-b border-border text-left text-muted-foreground">
            <th scope="col" className="p-2 font-medium">
              Name
            </th>
            <th scope="col" className="p-2 font-medium">
              E-Mail
            </th>
            <th scope="col" className="p-2 font-medium">
              Verwaltung
            </th>
            <th
              scope="col"
              className="p-2 font-medium"
              title="Recht in der Werkstatt: alle Rückmeldungen, Apps von Test nach Live schalten, Terminal"
            >
              Werkstatt
            </th>
            <th scope="col" className="p-2 font-medium">
              Passwort
            </th>
            <th scope="col" className="p-2 font-medium">
              Zuletzt angemeldet
            </th>
            <th scope="col" className="p-2 text-right font-medium">
              <span className="sr-only">Aktionen</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {liste.map(b => (
            <tr
              key={String(b.id)}
              data-testid={`person-${b.username}`}
              className="border-b border-border last:border-b-0"
            >
              <td className="p-2">
                <Person b={b} ichSelbst={istIchSelbst(b)} />
              </td>
              <td className="p-2 text-muted-foreground">{b.email || '—'}</td>
              <td className="p-2">{verwaltung(b)}</td>
              <td className="p-2">{entwickler(b)}</td>
              <td className="p-2">
                <Passwort b={b} />
              </td>
              <td className="p-2 text-muted-foreground">
                {b.last_login ? formatDate(b.last_login) : 'noch nie'}
              </td>
              <td className="p-2">
                <div className="flex justify-end gap-1">{aktionen(b)}</div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
