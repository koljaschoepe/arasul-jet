import { Menu, Plus } from '@marken/symbole';
import { Glasleiste, IconKnopf, TextKnopf, Linie, useSchmalesFenster } from '@marken';
import { Mascot } from '@/components/mascot/Mascot';
import { useWorkspaceStore, ansichtTitel } from '@/stores/workspaceStore';
import { RueckmeldungKnopf } from '@/features/apps/rueckmeldung/RueckmeldungKnopf';

/** Die Fläche der Ansicht: sie kommt aufs Foto, wenn auf Start oder im Store gemeldet wird. */
const flaecheDerAnsicht = () =>
  document.querySelector<HTMLElement>('[data-testid="workspace-ansicht"]');

/**
 * Die Glasleiste der App (J60, `gestaltung.md`, Fassungen vom 27. und
 * 30.11.2026): durchgehend oben.
 *
 * AM RECHNER links der Vogel, der zur Startseite führt, oder ab der zweiten
 * Ebene „‹ vorige Ebene“. Rechts flache Icons: ist eine App offen, schiebt
 * ihr Rahmen Live und Test (nur für Prüfende) und die Rückmeldung in
 * `leistenSlot` (`features/apps/Kapsel.tsx`); sonst steht hier die
 * Rückmeldung zu Arasul selbst. Die Suche steht immer da.
 *
 * AM HANDY (unter 900 px, Klickentwurf 8) gibt es kein Dock. Links auf Start
 * und Store das Menü (alle Seiten und Apps als Blatt, `MenueBlatt`), auf
 * Unterseiten der Zurück-Pfeil; rechts nach der Rückmeldung und der Suche das
 * blaue Plus für „Neu aus jeder App“ (`NeuAuswahl`).
 *
 * Im Test trägt die Leiste einen 2 px blauen Streifen am unteren Rand.
 * Ebene 1 sind Start und Store; alles, was darunter aufgeht (App,
 * Verwaltung, Einstellungen, Terminal), ist Ebene 2.
 */
export function SchalenKopf() {
  const ansicht = useWorkspaceStore(s => s.ansicht);
  const oeffne = useWorkspaceStore(s => s.oeffne);
  const setzePalette = useWorkspaceStore(s => s.setzePalette);
  const setzeNeu = useWorkspaceStore(s => s.setzeNeu);
  const setzeMenue = useWorkspaceStore(s => s.setzeMenue);
  const anstoss = useWorkspaceStore(s => s.rueckmeldungAnstoss);
  const setzeSlot = useWorkspaceStore(s => s.setzeLeistenSlot);
  const schmal = useSchmalesFenster();
  const ebene2 = ansicht.type !== 'dashboard' && ansicht.type !== 'store';
  const test = ansicht.type === 'app' && ansicht.stand === 'test';
  const titel = ansichtTitel(ansicht);

  const links = schmal ? (
    ebene2 ? (
      <IconKnopf
        symbol="zurueck"
        hinweis="Zurück zur Startseite"
        art="flach"
        kennzeichen="schale-zurueck"
        onKlick={() => oeffne({ type: 'dashboard' })}
      />
    ) : (
      <button
        type="button"
        className="ara-iknopf"
        data-art="flach"
        aria-label="Menü: alle Apps und Seiten"
        aria-haspopup="dialog"
        data-testid="schale-menue"
        onClick={() => setzeMenue(true)}
      >
        <Menu className="size-5" aria-hidden="true" />
      </button>
    )
  ) : ebene2 ? (
    <TextKnopf onKlick={() => oeffne({ type: 'dashboard' })}>
      <span className="inline-flex items-center gap-1 whitespace-nowrap">
        <Linie name="zurueck" groesse={16} /> vorige Ebene
      </span>
    </TextKnopf>
  ) : (
    <button
      type="button"
      className="ara-iknopf"
      aria-label="Startseite"
      data-testid="schale-vogel"
      onClick={() => oeffne({ type: 'dashboard' })}
    >
      <Mascot className="h-6 w-6" />
    </button>
  );

  return (
    <Glasleiste
      kennzeichen="schale-kopf"
      test={test}
      links={links}
      mitte={
        // Eine App trägt ihren Titel selbst im Seitenkopf: nicht doppelt.
        ebene2 && ansicht.type !== 'app' ? (
          <span className="block truncate" title={titel} data-testid="schale-titel">
            {titel}
          </span>
        ) : undefined
      }
      rechts={
        <>
          <div className="contents" ref={setzeSlot} data-testid="schale-leisten-slot" />
          {ansicht.type !== 'app' && (
            <RueckmeldungKnopf
              appId="arasul"
              stand="live"
              flaeche={flaecheDerAnsicht}
              anstoss={anstoss}
            />
          )}
          <IconKnopf
            symbol="suche"
            hinweis="Suchen"
            art="flach"
            kennzeichen="schale-suche"
            onKlick={() => setzePalette(true)}
          />
          {schmal && (
            <button
              type="button"
              className="ara-iknopf bg-[var(--ara-blau)] text-[var(--ara-akzent-text)] hover:bg-[var(--ara-blau)] hover:brightness-110"
              aria-label="Neu aus jeder App"
              aria-haspopup="dialog"
              data-testid="schale-plus"
              onClick={() => setzeNeu(true)}
            >
              <Plus className="size-5" aria-hidden="true" />
            </button>
          )}
        </>
      }
    />
  );
}
