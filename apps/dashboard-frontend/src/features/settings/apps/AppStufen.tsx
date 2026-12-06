/**
 * Die Freigabestufen einer App und wer in jeder zuerst gefragt wird (M5).
 *
 * Die Stufen nennt der Entwickler im Kopf seiner Flows (`stufen`, Kontrakt 8),
 * die Person nie: die setzt der Administrator hier, je App und Stufe, an genau
 * dieser einen Stelle (frontend.md, Verwaltung, Apps). Jede neue Freigabe der
 * Stufe liegt zuerst bei ihr; jeder mit Zugang kann sie übernehmen oder
 * weitergeben.
 *
 * OHNE STANDARDPERSON liegt eine neue Freigabe bei allen mit Zugang, und das
 * steht als Hinweis da — bei zwanzig Menschen fühlt sich sonst niemand gemeint.
 * Zur Wahl stehen nur Menschen mit Zugang; wer ihn verliert, fällt als
 * Standardperson aus, und der Hinweis sagt es.
 *
 * ENTSCHEIDER (J64): daneben je Stufe, wer sie ALLEIN entscheidet, eine
 * Person oder die Administratoren. Dann zählt der Kreis nicht mehr: jeder
 * andere hört beim Versuch, wer dran ist.
 */
import { Meldung, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@marken';
import { SkeletonText } from '@/components/ui/Skeleton';
import { useToast } from '@/contexts/ToastContext';
import {
  useAppStufen,
  useStufeEntscheiderSetzen,
  useStufePersonSetzen,
  type AppStufe,
} from './useAppVerwaltung';

const NIEMAND = '__niemand__';
const JEDER = '__jeder__';
const ADMINS = '__admins__';

/** Der Wert der Auswahl „Entscheidet“ aus dem, was das Backend nennt. */
function entscheiderWert(s: AppStufe): string {
  if (!s.entscheider) return JEDER;
  if ('rolle' in s.entscheider) return ADMINS;
  return String(s.entscheider.id);
}

export function AppStufen({ appId }: { appId: string }) {
  const toast = useToast();
  const { data, isLoading, isError } = useAppStufen(appId);
  const setzen = useStufePersonSetzen(appId);
  const entscheiderSetzen = useStufeEntscheiderSetzen(appId);

  if (isLoading) return <SkeletonText lines={2} />;
  if (isError || !data) {
    return (
      <p className="text-sm text-muted-foreground" data-testid="stufen-fehler">
        Die Stufen ließen sich nicht laden.
      </p>
    );
  }
  if (data.stufen.length === 0) {
    return (
      <p className="text-sm text-muted-foreground" data-testid="stufen-leer">
        Kein Flow dieser App nennt eine Freigabestufe.
      </p>
    );
  }

  const waehle = (s: AppStufe, wert: string) => {
    const benutzerId = wert === NIEMAND ? null : Number(wert);
    const name = s.bezeichnung || s.stufe;
    setzen.mutate(
      { stufe: s.stufe, benutzerId },
      {
        onSuccess: () => {
          const wer = data.personen.find(p => p.id === benutzerId)?.username;
          toast.success(
            wer
              ? `Neue Freigaben der Stufe ${name} liegen zuerst bei ${wer}.`
              : `Neue Freigaben der Stufe ${name} liegen bei allen mit Zugang.`
          );
        },
      }
    );
  };

  const waehleEntscheider = (s: AppStufe, wert: string) => {
    const name = s.bezeichnung || s.stufe;
    const rolle = wert === ADMINS ? 'admin' : null;
    const benutzerId = wert === JEDER || wert === ADMINS ? null : Number(wert);
    entscheiderSetzen.mutate(
      { stufe: s.stufe, benutzerId, rolle },
      {
        onSuccess: () => {
          const wer = data.personen.find(p => p.id === benutzerId)?.username;
          toast.success(
            wer
              ? `Die Stufe ${name} entscheidet ab jetzt nur ${wer}.`
              : rolle
                ? `Die Stufe ${name} entscheiden ab jetzt nur Administratoren.`
                : `Die Stufe ${name} darf ab jetzt jeder mit Zugang entscheiden.`
          );
        },
      }
    );
  };

  return (
    <ul className="flex flex-col rounded-md border border-border" data-testid="stufen-liste">
      {data.stufen.map(s => (
        <li
          key={s.stufe}
          className="flex flex-col gap-2 border-b border-border p-ui-3 last:border-b-0"
          data-testid={`stufe-${s.stufe}`}
        >
          <div className="flex flex-wrap items-center gap-3">
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium text-foreground">
                {s.bezeichnung || s.stufe}
                {s.bezeichnung && (
                  <span className="ml-2 font-mono text-xs text-muted-foreground">{s.stufe}</span>
                )}
              </span>
              <span className="block text-xs text-muted-foreground">
                {s.flows.length === 1 ? 'Flow' : 'Flows'} {s.flows.join(', ')}
              </span>
            </span>
            <Select
              value={s.person && s.gilt ? String(s.person.id) : NIEMAND}
              disabled={setzen.isPending}
              onValueChange={wert => waehle(s, wert)}
            >
              <SelectTrigger
                size="sm"
                className="w-48"
                aria-label={`Standardperson der Stufe ${s.bezeichnung || s.stufe}`}
                data-testid={`stufe-${s.stufe}-person`}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NIEMAND} data-testid={`stufe-${s.stufe}-niemand`}>
                  alle mit Zugang
                </SelectItem>
                {data.personen.map(p => (
                  <SelectItem
                    key={p.id}
                    value={String(p.id)}
                    data-testid={`stufe-${s.stufe}-${p.username}`}
                  >
                    {p.username}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={entscheiderWert(s)}
              disabled={entscheiderSetzen.isPending}
              onValueChange={wert => waehleEntscheider(s, wert)}
            >
              <SelectTrigger
                size="sm"
                className="w-48"
                aria-label={`Wer die Stufe ${s.bezeichnung || s.stufe} entscheidet`}
                data-testid={`stufe-${s.stufe}-entscheider`}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={JEDER} data-testid={`stufe-${s.stufe}-entscheider-jeder`}>
                  entscheidet: jeder mit Zugang
                </SelectItem>
                <SelectItem value={ADMINS} data-testid={`stufe-${s.stufe}-entscheider-admins`}>
                  entscheidet: nur Administratoren
                </SelectItem>
                {data.personen.map(p => (
                  <SelectItem
                    key={p.id}
                    value={String(p.id)}
                    data-testid={`stufe-${s.stufe}-entscheider-${p.username}`}
                  >
                    {`entscheidet: nur ${p.username}`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {s.hinweis && (
            <Meldung art="warnung" kennzeichen={`stufe-${s.stufe}-hinweis`}>
              {s.hinweis}
            </Meldung>
          )}
        </li>
      ))}
    </ul>
  );
}
