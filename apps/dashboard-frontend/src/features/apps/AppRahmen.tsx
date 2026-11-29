/**
 * Eine App in der Mitte der Shell (Phase D1).
 *
 * Die App läuft in einem iframe auf ihrem eigenen Weg (`/apps/<id>/`, C3) und
 * nicht als eingebundenes React-Modul. Das ist eine Entscheidung über die
 * Grenze zwischen Plattform und App und keine Bequemlichkeit: eine App kommt
 * vom Partner, wird mit dem Ara-Kit gebaut und bringt ihr eigenes Frontend mit.
 * Liefe sie im selben Dokument, teilte sie sich mit Arasul den globalen
 * Zustand, das Stylesheet und jeden Fehler, den sie wirft.
 *
 * Die Anmeldung geht trotzdem mit: die Anfragen des iframes tragen dasselbe
 * `httpOnly`-Sitzungscookie, und vor dem Backend der App steht die Forward-Auth
 * aus C4. Deshalb steht hier auch **kein** `sandbox`-Attribut — es nähme dem
 * iframe die eigene Herkunft, und damit ginge genau dieses Cookie verloren.
 * Der Rahmen dafür ist die Content-Security-Policy des Geräts
 * (`frame-src 'self'`, `config/traefik/dynamic/middlewares.yml`): eingebettet
 * wird nur, was von diesem Gerät kommt.
 *
 * WER DARF, ENTSCHEIDET DAS BACKEND. Die Prüfung unten ist keine zweite
 * Berechtigung, sondern eine bessere Meldung: ein Tab, der im localStorage
 * liegen geblieben ist, zeigte sonst die 403-Seite des Servers im Rahmen. Wer
 * die Prüfung hier umgeht, bekommt vom Server dieselbe 403.
 *
 * DIE APP FOLGT DEM THEME (Phase H2). CSS-Variablen reichen nicht über eine
 * Dokumentgrenze: die App stand deshalb bis H2 immer auf den Rückfallwerten
 * von `packages/marken/src/marken.css`, auch wenn der Mensch die Shell hell
 * eingestellt hatte — zwei Erscheinungsbilder auf einem Bildschirm, und der
 * Mensch sieht sie als eines. Reichen kann man es nur, weil der Rahmen
 * dieselbe Herkunft hat wie die Shell, und genau deshalb steht hier kein
 * `sandbox` (s. o.). Zwei Wege hinein, für zwei Arten von App:
 *
 *   `data-theme` im Dokument des Rahmens
 *       Die App muss NICHTS tun. `marken.css` trägt seit H2 einen Block
 *       `[data-theme='dark']`, also färbt sich alles, was aus der Bibliothek
 *       gebaut ist, von selbst um. Das ist der Weg der Beispielapp.
 *   `postMessage` an das Fenster des Rahmens
 *       `{ typ: 'arasul:theme', theme: 'light' | 'dark' }`, bei jedem Wechsel
 *       und bei jedem Laden. Für eine App, die mehr tut als Farben tauschen
 *       (ein Bild, ein Diagramm) — und der einzige Weg, der den Wert
 *       AUSDRÜCKLICH nennt: am Dokument steht Hell ohne Attribut (H1).
 *
 * Die Vorlage des Ara-Kits liest zusätzlich `data-theme` am `<html>` des
 * Elternfensters und hört mit einem `MutationObserver` darauf. Das ist
 * derselbe Zustand aus einer dritten Richtung gelesen und braucht von hier
 * nichts — die Shell setzt das Attribut seit H1 an ihrem eigenen Dokument.
 *
 * UND DER WECHSEL LÄDT DEN RAHMEN NICHT NEU. Das Theme gehört deshalb weder
 * in den `key` noch in die Adresse: beides tauschte das iframe-Element aus,
 * die App finge von vorn an, und ein halb ausgefülltes Formular wäre weg.
 * Geschrieben wird in das Dokument, das schon dasteht.
 *
 * UND ÜBER JEDER APP DAS ICON DER RÜCKMELDUNG (J42, M7). Dieselbe Herkunft,
 * die das Theme hineinreicht, lässt den Rahmen auch heraus lesen: die Adresse
 * der Seite und ein Bildschirmfoto des Dokuments (`rueckmeldung/`). Vertrag:
 * `docs/features/RUECKMELDUNG.md`.
 */
import { useCallback, useEffect, useRef } from 'react';
import { AppWindow } from '@marken/symbole';
import { useTheme, themeAmDokument, transparenzAmDokument } from '@/hooks/useTheme';
import { useAuth } from '@/contexts/AuthContext';
import {
  appAdresse,
  istPalettenTaste,
  useWorkspaceStore,
  type AppStand,
} from '@/stores/workspaceStore';
import { useMeineApps } from './meineApps';
import { Ladezustand, Leerzustand } from '@marken';
import { RueckmeldungKnopf } from './rueckmeldung/RueckmeldungKnopf';
import { Kapsel } from './Kapsel';

interface AppRahmenProps {
  appId: string;
  stand: AppStand;
  /**
   * Der Vorgang, bei dem die App aufgehen soll (die Nummer einer Freigabe).
   * Die App liest ihn als `?freigabe=<nummer>` aus ihrer Adresse (Kontrakt in
   * `docs/features/APP-PAKET.md`); ein anderer Vorgang lädt den Rahmen neu.
   */
  vorgang?: number;
  /** Wohin in der App (Treffer der Suche, J58): Pfad relativ zur App, etwa `/?nr=17`. */
  ziel?: string;
}

export function AppRahmen({ appId, stand, vorgang, ziel }: AppRahmenProps) {
  const { data: apps, isLoading, isError } = useMeineApps();
  const { theme, transparenzReduziert } = useTheme();
  // Die Kapsel schwebt seit J60 nicht mehr über der App, sondern steht in der
  // Glasleiste der Shell: die App muss oben rechts nichts mehr freihalten.
  const kapselPlatz = 0;
  const istAdmin = useAuth().user?.role === 'admin';
  const rahmen = useRef<HTMLIFrameElement>(null);

  /**
   * Das Theme in den Rahmen reichen — an das Dokument und an das Fenster.
   *
   * Der Zugriff auf `contentDocument` steht in einem `try`, obwohl er heute
   * nicht werfen kann (`frame-src 'self'`, gleiche Herkunft): eine App, die
   * den Rahmen doch einmal auf eine fremde Herkunft schickt, soll die Shell
   * nicht mitreißen. Ohne Rahmen ist hier nichts zu tun, und das ist kein
   * Fehler, sondern die Antwort.
   */
  const themeReichen = useCallback(() => {
    const element = rahmen.current;
    if (!element) return;
    try {
      const dokument = element.contentDocument;
      if (dokument?.documentElement) {
        themeAmDokument(dokument, theme);
        transparenzAmDokument(dokument, transparenzReduziert);
        // Wie viel Platz oben rechts die Kapsel braucht, vom rechten Rand der
        // App gemessen: ein Seitenkopf hält ihn frei, damit Kapsel und
        // Werkzeugleiste sich nie überdecken (`docs/features/APPS.md`).
        dokument.documentElement.style.setProperty('--ara-kapsel-platz', `${kapselPlatz}px`);
      }
      element.contentWindow?.postMessage({ typ: 'arasul:theme', theme }, window.location.origin);
    } catch {
      /* fremde Herkunft — dann gilt in der App, was ihr Stylesheet sagt. */
    }
  }, [theme, transparenzReduziert, kapselPlatz]);

  /**
   * Die Tastenkombination der Befehlspalette auch IN der App (J51): ein
   * Tastendruck im iframe erreicht die Shell nicht. Dieselbe Herkunft erlaubt,
   * am Dokument der App zuzuhören; jedes `load` bringt ein neues Dokument.
   */
  const paletteReichen = useCallback(() => {
    try {
      const dokument = rahmen.current?.contentDocument;
      dokument?.addEventListener('keydown', ev => {
        if (istPalettenTaste({ ...ev, target: null })) {
          ev.preventDefault();
          useWorkspaceStore.getState().setzePalette(true);
        }
      });
    } catch {
      /* fremde Herkunft — dann öffnet die Palette nur außerhalb der App. */
    }
  }, []);

  // Bei jedem Wechsel. Nicht bei jedem Rendern: `themeReichen` hängt am Theme
  // und sonst an nichts.
  useEffect(themeReichen, [themeReichen]);

  // Der NAME der App, sobald die Liste ihn kennt (J35, 26.09.2026). Ein Tab,
  // der über eine Adresse kam (`/workspace/app/<id>`), hieß bis dahin „App",
  // und Rahmen und Meldungen nannten die Kennung — einen Pfad, kein Wort.
  const app = apps?.find(a => a.id === appId);
  const name = app?.name ?? null;
  const setzeAppTitel = useWorkspaceStore(s => s.setzeAppTitel);
  useEffect(() => {
    if (name) setzeAppTitel(appId, stand, name);
  }, [name, appId, stand, setzeAppTitel]);

  // Alle Hooks stehen oben, also darf ab hier vorzeitig zurueckgekehrt werden.
  if (isLoading) {
    return <Ladezustand meldung="Die App wird geöffnet …" />;
  }

  // Ein Fehler beim Laden der Liste ist KEIN „nicht freigegeben". Die App
  // trotzdem zu zeigen ist hier das Richtige: entscheiden tut ohnehin der
  // Server, der den Rahmen füllt.
  const bekannt = isError || (apps ?? []).some(a => a.id === appId && a[stand]);

  if (!bekannt) {
    // Die Kennung ist kein Wort für einen Menschen: der Name kommt aus der
    // Liste, und fehlt er (die App ist dieser Person gar nicht freigegeben),
    // heißt sie „Diese App". Steht nur der Test bereit, fehlt keine Freigabe,
    // die App ist nur noch nicht live.
    const appName = app?.name ?? 'Diese App';
    const nurTest = stand === 'live' && Boolean(app?.test);
    return (
      <Leerzustand
        symbol={<AppWindow />}
        titel={
          nurTest ? `${appName} ist noch nicht live` : `${appName} ist Ihnen nicht freigegeben`
        }
        beschreibung={
          nurTest
            ? 'Zurzeit steht nur der Test bereit. Sobald die App live geschaltet ist, steht sie hier.'
            : stand === 'test'
              ? istAdmin
                ? 'Test sieht nur, wer als Testperson eingetragen ist. Tragen Sie sich unter Verwaltung › Personen ein.'
                : 'Test sieht nur, wer als Testperson eingetragen ist. Ein Administrator kann das ändern.'
              : istAdmin
                ? 'Geben Sie die App unter Verwaltung › Personen für sich frei.'
                : 'Ein Administrator gibt Apps für einzelne Menschen frei. Sprechen Sie ihn an, wenn Sie sie brauchen.'
        }
      />
    );
  }

  // Oben rechts schwebt die Kapsel (Karte glas-rahmen-und-leiste) mit dem
  // Umschalter Live und Test und dem Icon der Rückmeldung (J42). Sie gehört
  // dem Rahmen, nicht der App: keine App bekommt dafür Code, und keine kann
  // sie abschalten. Die Hülle trägt nur die Lage, das iframe bleibt dasselbe
  // Element (der Schlüssel unten tauscht es wie bisher). Die Testfassung trägt
  // den blauen Rand mit dem Wort Test (gesetzt von der Shell, er gehört zur
  // Fläche, nicht zur App).
  const staende = (['live', 'test'] as const).filter(s => app?.[s]);
  return (
    // Am Handy endet die App über der schwebenden Leiste (`--ara-leiste-platz`,
    // gesetzt von der Shell): eine App, die ihn nicht kennt, verliert so
    // nichts unter dem Glas.
    <div className="relative h-full w-full pb-(--ara-leiste-platz,0px)">
      <iframe
        // Der Schlüssel bindet den Rahmen an App UND Stand: ohne ihn behielte
        // React beim Wechsel dasselbe iframe-Element und lüde die neue Adresse
        // in dessen Verlauf — ein „Zurück" im Browser landete dann in der
        // vorigen App statt im vorigen Tab. Das THEME steht bewusst nicht darin
        // (siehe Kopf).
        key={`${appId}:${stand}:${vorgang ?? ''}:${ziel ?? ''}`}
        ref={rahmen}
        src={appAdresse(appId, stand, { vorgang, ziel })}
        title={name ?? appId}
        // Jedes Dokument, das in diesem Rahmen ankommt, bekommt das Theme —
        // auch das zweite, wenn die App in sich weiternavigiert. Ein Effekt
        // allein reichte dafür nicht: er läuft, wenn sich das Theme ändert,
        // und nicht, wenn der Rahmen etwas Neues lädt.
        onLoad={() => {
          themeReichen();
          paletteReichen();
        }}
        className="h-full w-full border-0 bg-background"
        data-testid={`app-rahmen-${appId}`}
      />
      <Kapsel appId={appId} name={name} stand={stand} staende={staende}>
        <RueckmeldungKnopf appId={appId} stand={stand} rahmen={rahmen} />
      </Kapsel>
    </div>
  );
}
