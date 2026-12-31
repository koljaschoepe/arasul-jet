const { z } = require('zod');
const { FLOW_NAME_RE } = require('./flows');

/**
 * Das Manifest `app.json`, Fassung 1 (Phase C3 des Umbaus vom 26.08.2026).
 *
 * Eine App ist das, was ein Partner mit dem Ara-Kit baut und auf das Geraet
 * rollt: ein statisches Frontend, das Arasul unter `/apps/<id>/` ausliefert,
 * und ein Backend-Container, den Traefik unter `/apps/<id>/api/` erreicht.
 * `app.json` ist die einzige Beschreibung davon. Es gibt keinen zweiten Ort,
 * an dem steht, wie eine App heisst, welchen Port sie hoert oder wie viel
 * Speicher sie bekommt.
 *
 * Diese Datei ist die Durchsetzung, `docs/features/APPS.md` die Erklaerung.
 * Wer eines von beiden aendert, aendert beides.
 */

/**
 * Die Kennung einer App. Sie steht an vier Stellen, und jede hat ihre eigenen
 * Regeln: im Pfad (`/apps/<id>/`), im Containernamen (`arasul-app-<id>-live`),
 * im Namen des Traefik-Routers (`app-<id>-live`) und im Fremdschluessel der
 * Freigaben. Erlaubt ist deshalb nur, was an ALLEN vier Stellen geht:
 * Kleinbuchstaben, Ziffern, Bindestrich.
 *
 * Bis C3 waren auch Punkt und Unterstrich erlaubt (`schemas/freigaben.js`, C2).
 * Ein Punkt im Namen eines Traefik-Routers trennt dort die Schluesselteile
 * (`traefik.http.routers.<name>.rule`), die Kennung `a.b` haette also einen
 * Router `a` mit einem Feld `b` erzeugt. Ihn beim Bauen des Namens zu ersetzen
 * waere der naheliegende Ausweg und der falsche: `a.b` und `a-b` faenden sich
 * danach unter demselben Router wieder.
 *
 * `test` ist keine gueltige Kennung: der Teststand einer App liegt unter
 * `/apps/<id>/test/`, und eine App namens `test` haette einen Pfad, der zweimal
 * etwas anderes bedeutet.
 */
const AppId = z
  .string({ error: 'App-Kennung fehlt' })
  .trim()
  .min(1, 'App-Kennung fehlt')
  .max(64, 'App-Kennung ist zu lang')
  .regex(
    /^[a-z0-9][a-z0-9-]*$/,
    'App-Kennung: Kleinbuchstaben, Ziffern und Bindestrich; beginnt mit Buchstabe oder Ziffer'
  )
  .refine(v => v !== 'test', 'App-Kennung „test" ist vergeben: /apps/<id>/test/ ist der Teststand');

/**
 * Die Apps, die mit Arasul selbst kommen (J44, M7): seit 20.11.2026 genau eine,
 * die Werkstatt (bis 22.11.2026 Entwickler-Cockpit, J52). Ihre Kennung ist vergeben -- ein Paket mit derselben
 * Kennung haette denselben Pfad `/apps/<id>/` wie die mitgelieferte App. Die
 * Kennung bleibt trotzdem eine gueltige `AppId` (Pfad, Parameter, Zugang);
 * abgewiesen wird nur ein MANIFEST, das sie nennt. Der Dienst dazu:
 * `services/app/mitgeliefert.js`.
 */
const MITGELIEFERTE_APPS = Object.freeze(['werkstatt']);

/**
 * Alte Kennungen mitgelieferter Apps und ihre neuen (J52). Die alte Adresse
 * `/apps/<alt>/` leitet um (`routes/appAusliefern.js`), also ist auch die alte
 * Kennung fuer Pakete vergeben: eine App darunter waere nie erreichbar.
 */
const ALTE_KENNUNGEN = Object.freeze({ 'entwickler-cockpit': 'werkstatt' });

/**
 * Die Kennung der Schale selbst (J60, M7): eine Rueckmeldung von der
 * Startseite oder aus dem Store gilt keiner App, sondern Arasul. Sie steht
 * unter dieser Kennung in `rueckmeldungen` (dort ohne Fremdschluessel), also
 * ist sie fuer Pakete vergeben.
 */
const SCHALE = 'arasul';

/** Der Stand, in dem eine Version laeuft. Genau zwei, wie in `app_staende`. */
const Stand = z.enum(['test', 'live'], { error: 'Stand ist „test" oder „live"' });

/**
 * Die Version. Drei Zahlen mit Punkten, optional ein Zusatz. Sie steht im
 * Ordnernamen am Geraet (`/arasul/apps/<id>/<version>/`), also gilt fuer sie
 * dieselbe Vorsicht wie fuer die Kennung: kein Schraegstrich, kein Punkt
 * allein, nichts, was aus dem Ordner herausfuehrt.
 */
const Version = z
  .string({ error: 'Version fehlt' })
  .trim()
  .max(64, 'Version ist zu lang')
  .regex(
    /^\d+\.\d+\.\d+([-+][0-9A-Za-z.-]+)?$/,
    'Version: drei Zahlen mit Punkten, z. B. 1.0.0 oder 1.0.0-rc1'
  );

/** Eine Speichergrenze, wie Docker sie versteht: `512m`, `2g`. */
const Speicher = z
  .string()
  .trim()
  .regex(/^\d+(\.\d+)?[kmg]$/i, 'Speicher: Zahl mit Einheit k, m oder g, z. B. 512m');

/** Ein Pfad im Paket, relativ und ohne Ausbruch. */
const PaketPfad = z
  .string()
  .trim()
  .min(1)
  .max(200)
  .regex(/^[A-Za-z0-9._-]+(\/[A-Za-z0-9._-]+)*$/, 'Pfad: relativ, ohne „..", ohne führenden /')
  .refine(v => !v.split('/').includes('..'), 'Pfad darf nicht aus dem Paket herausführen');

const Frontend = z
  .object({
    // Wo im Paket die fertigen Dateien liegen. Ein Build passiert am Geraet
    // nicht: das Kit baut, das Geraet liefert aus.
    verzeichnis: PaketPfad.default('frontend'),
  })
  .strict();

/**
 * Wo im Paket das Dockerfile liegt, aus dem das Geraet baut (Phase C5).
 *
 * Bis C4 musste das Image fertig am Geraet liegen; das Kit baute es dort ueber
 * SSH und `app.json` nannte nur seinen Namen. Der Deploy-Endpunkt nimmt statt
 * dessen ein Paket mit dem Quelltext, und das Geraet baut selbst -- „Paket nur
 * mit Dockerfile, Bau am Geraet, keine Image-Tars" (Entscheidung des Inhabers vom
 * 27.08.2026).
 *
 * Der Grund ist nicht Bequemlichkeit: ein Image-Tar ist ein fertiges
 * Dateisystem, das niemand mehr liest, bevor es laeuft. Ein Dockerfile mit
 * seinem Kontext ist ein Bauplan, und was daraus wird, entsteht auf dem
 * Geraet, fuer dessen Architektur es gedacht ist -- ein Partner mit einem
 * x86-Laptop kann fuer einen ARM64-Jetson gar kein brauchbares Tar bauen,
 * ohne es zu merken.
 */
const Bauen = z
  .object({
    // Der Ordner im Paket, der als Bau-Kontext an Docker geht.
    verzeichnis: PaketPfad.default('backend'),
    // Das Dockerfile IN diesem Ordner. Relativ dazu, nicht zum Paket: Docker
    // versteht es genauso, und ein Pfad, der aus dem Kontext herausfuehrt,
    // waere ohnehin keiner.
    dockerfile: PaketPfad.default('Dockerfile'),
  })
  .strict();

const Backend = z
  .object({
    // Der Name des Images. Mit `bauen` ist er der Name, unter dem das Geraet
    // das Ergebnis ablegt; ohne `bauen` der Name eines Images, das schon da
    // ist (oder geholt wird). In beiden Faellen steht genau dieser Name im
    // Container -- eine App hat einen Image-Namen, nicht zwei.
    image: z.string().trim().min(1, 'Image fehlt').max(200),
    // Woraus das Geraet dieses Image baut (C5). Ohne die Angabe baut es
    // nichts und erwartet das Image vor.
    bauen: Bauen.optional(),
    // Ein Pfad IM Backend, den der Gesundheitscheck aufruft. Ohne Angabe gilt
    // ein Container als gesund, sobald er laeuft -- das ist Dockers Antwort,
    // nicht unsere.
    gesundheit: z.string().trim().max(200).regex(/^\//, 'Gesundheitspfad beginnt mit /').optional(),
    // Umgebungsvariablen der App. Geheimnisse gehoeren NICHT hierher: das
    // Manifest liegt im Paket und im Kit-Repository des Partners. Den
    // API-Schluessel je App setzt das Geraet beim Deploy (C4).
    umgebung: z.record(z.string().regex(/^[A-Z][A-Z0-9_]*$/), z.string().max(1024)).optional(),
  })
  .strict();

/**
 * Wo im Paket die Flows liegen (Phase C6).
 *
 * Bis C5 war `flows` eine Liste von NAMEN und damit eine Forderung: "diese
 * Flows muessen am Geraet liegen". Das Paket brachte keine mit, und wer eine
 * App ausrollte, baute sie getrennt davon von Hand nach.
 *
 * Jetzt ist es ein Verzeichnis, genau wie `frontend` -- eine Lieferung. Die
 * Dateien darin sind Markdown mit YAML-Kopf (`services/flows/flowFile.js`),
 * eine je Flow, der Dateiname ist der Name. Das Geraet registriert sie beim
 * Einspielen je App und Stand; der Namensraum ist die App.
 *
 * Das Standardmodell steht im Kopf jeder Flow-Datei (`modell:`). Der
 * Administrator am Geraet darf es ueberschreiben, und seine Ueberschreibung
 * liegt in `flow_settings` und NICHT in der Datei -- sonst waere sie beim
 * naechsten Update weg (Entscheidung des Inhabers vom 27.08.2026).
 */
const Flows = z
  .object({
    verzeichnis: PaketPfad.default('flows'),
  })
  .strict();

/**
 * Die Fassung des Designsystems, auf der diese App steht (Phase H6).
 *
 * Eine App traegt die Bibliothek des Geraets als KOPIE -- entweder als
 * Spiegel der Quelle in ihrem Frontend (Kit-Vorlage, Bau) oder als
 * beigelegtes `marken.js` (kein Bau). Eine Kopie veraltet lautlos: die Shell
 * zieht mit jedem Deploy nach, die App bleibt auf dem Stand ihres letzten
 * Paketbaus, und der Mensch sieht beides in EINEM Rahmen uebereinander --
 * also genau die zwei Erscheinungsbilder, gegen die die Bibliothek gebaut ist.
 * Nichts an einer laufenden App wuerde davon rot.
 *
 * Deshalb sagt sie es selbst. Die Angabe ist FREIWILLIG: jede App, die vor
 * H6 gebaut wurde, hat sie nicht, und ein Manifest deswegen abzuweisen hiesse,
 * eine laufende App an einer Auskunft scheitern zu lassen, die es zu ihrer
 * Bauzeit nicht gab. Fehlt sie, sagt die Verwaltung genau das: die App nennt
 * ihre Fassung nicht.
 *
 * Das Geraet VERGLEICHT hier nicht -- die Fassung der Bibliothek kennt die
 * Shell, weil sie sie mituebersetzt (`FASSUNG` aus `@marken`). Das Backend
 * liest, was im Manifest steht, und reicht es weiter.
 *
 * ZWEI FORMEN seit Kontrakt 9 (M5, 03.10.2026):
 *
 *   "6.0.0"   drei Zahlen: die App traegt eine KOPIE dieser Fassung. Die
 *             Verwaltung meldet sie, sobald das Geraet weiter ist.
 *   "6"       nur die Hauptzahl: die App laedt die Bibliothek ZUR LAUFZEIT
 *             vom Geraet (`/marken/6/`) und hat keine Kopie. Sie steht damit
 *             immer auf der Fassung des Geraets, solange die Hauptzahl
 *             dieselbe ist; die Verwaltung meldet nur eine fremde Hauptzahl.
 */
const MarkenFassung = z
  .string({ error: 'Fassung des Designsystems fehlt' })
  .trim()
  .max(64, 'Fassung ist zu lang')
  .regex(
    /^(\d+|\d+\.\d+\.\d+([-+][0-9A-Za-z.-]+)?)$/,
    'Fassung des Designsystems: drei Zahlen mit Punkten (Kopie, z. B. 6.0.0) oder nur die Hauptzahl (zur Laufzeit, z. B. 6)'
  );

/**
 * Das Feld `agent`: was eine App einem Agenten von sich erzaehlt (Bruecke,
 * 21.09.2026, Vertrag aus `company/plattform.md` des Ueberordners).
 *
 * Eine App laeuft am Geraet hinter der Forward-Auth, und ein Mensch kommt mit
 * dem Browser hinein. Ein Agent an seinem Rechner kommt nicht hinein, solange
 * er nicht weiss, WELCHE Wege es gibt und was sie tun -- eine Schnittstelle,
 * die man erraten muss, ist keine. `agent` ist diese Auskunft, und sie steht
 * im Manifest, weil sie zur App gehoert und nicht zum Geraet: das Geraet
 * schreibt sie nicht und aendert sie nicht, es nimmt sie an und gibt sie
 * weiter.
 *
 * AUSGELIEFERT WIRD SIE VON DER APP SELBST, unter `GET agent` an ihrer
 * Schnittstelle -- also durch dieselbe Forward-Auth wie alles andere. Das
 * Geraet haelt hier keine zweite Kopie bereit: eine App, die ihre Wege aendert
 * und ihr Manifest nachzieht, saehe sonst zwei verschiedene Beschreibungen
 * ihrer selbst, je nachdem, wen man fragt.
 *
 * WAS DORT NICHT STEHT, RUFT DAS CLI NICHT AUF. Das ist der Grund fuer die
 * Strenge unten: die Liste ist keine Dokumentation, sondern die Erlaubnis.
 *
 * DIE FORM IST NICHT HIER ENTSCHIEDEN WORDEN. Sie steht im Vertrag der
 * Bruecke und ist in zwei anderen Repositorien bereits gebaut: das Ara-Kit
 * liest sie in `arasul.mjs` (`readAgent`), die Werkstatt schreibt sie in
 * `apps/belege/app.json`. Dieses Schema ist die dritte Stelle, und die drei
 * muessen dasselbe sagen -- deshalb steht hier Zeichen fuer Zeichen, was das
 * Kit prueft, und nicht eine grosszuegigere Fassung davon. Ein Geraet, das
 * mehr annimmt als das Kit, laesst ein Manifest durch, mit dem das CLI
 * nichts anfangen kann.
 */

/** Die Verben, die eine Route tragen darf. */
const AGENT_METHODEN = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

/** Die Verben, die etwas aendern. Sie MUESSEN `writes: true` tragen. */
const AGENT_METHODEN_SCHREIBEND = ['PUT', 'PATCH', 'DELETE'];

/**
 * Ein Weg relativ zur Schnittstelle der App.
 *
 * Ohne fuehrenden Schraegstrich, ohne Anfrage, ohne `..`: das CLI haengt ihn
 * an `/apps/<id>/api/` an, und ein absoluter Weg oder ein `..` darin zeigte
 * damit irgendwohin am Geraet -- am ehesten auf die Plattform selbst. Ein
 * fuehrender Schraegstrich wird abgeschnitten und nicht abgewiesen, genau wie
 * im Kit: `"/lage"` und `"lage"` meinen dasselbe, und wer das eine schreibt,
 * hat nichts falsch gemacht.
 */
const AgentPfad = z
  .string({ error: 'path fehlt' })
  .transform(v => v.replace(/^\/+/, ''))
  .refine(v => v.length > 0 && v.length <= 200, 'path ist leer oder länger als 200 Zeichen')
  .refine(
    v => /^[A-Za-z0-9._~\-/]+$/.test(v),
    'path: Buchstaben, Ziffern, Punkt, Unterstrich, Tilde, Bindestrich und Schrägstrich; keine Anfrage'
  )
  .refine(
    v => !v.split('/').some(teil => teil === '' || teil === '.' || teil === '..'),
    'path führt aus der Schnittstelle der App heraus oder hat ein leeres Stück'
  );

/**
 * Ein Parameter einer Route: Name, Art, Pflicht.
 *
 * `type` kennt vier Arten und keine Objekte. Ein Agent tippt diese Werte auf
 * einer Kommandozeile ab; was sich dort nicht als ein Wort schreiben laesst,
 * gehoert in den Rumpf der Anfrage und nicht in die Beschreibung.
 */
const AgentParam = z
  .object({
    name: z
      .string({ error: 'name fehlt' })
      .regex(
        /^[A-Za-z_][A-Za-z0-9_]{0,63}$/,
        'name muss eine einfache Kennung sein: Buchstabe oder Unterstrich, dann Buchstaben, Ziffern, Unterstriche'
      ),
    type: z.enum(['string', 'number', 'integer', 'boolean'], {
      error: 'type ist string, number, integer oder boolean',
    }),
    required: z.boolean({ error: 'required ist true oder false' }),
  })
  .strict();

const AgentRoute = z
  .object({
    method: z.enum(AGENT_METHODEN, {
      error: `method ist eines von ${AGENT_METHODEN.join(', ')}`,
    }),
    path: AgentPfad,
    // Ein Satz, eine Zeile. Der Zweck steht in der Ausgabe des CLI neben dem
    // Weg; was ueber zwei Zeilen geht, ist eine Anleitung und gehoert in die
    // README der App.
    purpose: z
      .string({ error: 'purpose fehlt' })
      .trim()
      .min(1, 'purpose fehlt')
      .max(200, 'purpose ist ein Satz in einer Zeile, höchstens 200 Zeichen')
      .refine(v => !/[\r\n]/.test(v), 'purpose steht in einer Zeile'),
    // Eine Liste, leer wenn die Route keine nimmt. NICHT `.optional()`: das
    // Kit verlangt das Feld, und ein Manifest, das hier durchkaeme und dort
    // nicht, waere genau die Abweichung, gegen die dieses Schema steht.
    params: z.array(AgentParam).max(30, 'höchstens 30 Parameter je Route'),
    writes: z.boolean({ error: 'writes ist true oder false' }),
  })
  .strict()
  .refine(r => !AGENT_METHODEN_SCHREIBEND.includes(r.method) || r.writes === true, {
    message: `${AGENT_METHODEN_SCHREIBEND.join(', ')} ändern etwas: writes muss true sein`,
    path: ['writes'],
  })
  .refine(r => new Set(r.params.map(p => p.name)).size === r.params.length, {
    message: 'Ein Parametername steht zweimal da',
    path: ['params'],
  });

/**
 * Die Liste selbst. `method` und `path` zusammen duerfen nur einmal
 * vorkommen: zwei Eintraege fuer denselben Weg waeren zwei Zwecke fuer
 * dieselbe Sache, und das CLI muesste sich einen aussuchen.
 */
const AgentRouten = z
  .array(AgentRoute)
  .max(50, 'höchstens 50 Routen im Feld `agent`')
  .refine(
    routen => new Set(routen.map(r => `${r.method} ${r.path}`)).size === routen.length,
    'Dieselbe Route steht zweimal da (method und path zusammen)'
  );

/**
 * Ein Hostname, zu dem eine App von sich aus verbinden will (J38). Nur der
 * Name: kein Schema, kein Port, kein Pfad, keine Adresse. Was hier steht, ist
 * spaeter die Liste, die der Ausgangs-Proxy fuer diese App freigibt (zweite
 * Karte zu J38), und eine Freigabe soll an einem Namen haengen, den ein Mensch
 * lesen und beurteilen kann -- an einer IP-Adresse oder einem Platzhalter nicht.
 */
const Verbindung = z
  .string()
  .trim()
  .toLowerCase()
  .max(253, 'Hostname ist zu lang')
  .regex(
    /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$/,
    'Hostname: nur der Name, z. B. api.example.com (ohne https://, Port, Pfad oder Platzhalter)'
  )
  .refine(v => !/^\d+$/.test(v.split('.').pop()), 'Eine IP-Adresse ist kein Hostname');

const Verbindungen = z
  .array(Verbindung)
  .max(20, 'höchstens 20 Hostnamen im Feld `verbindungen`')
  .refine(liste => new Set(liste).size === liste.length, 'Ein Hostname steht zweimal da');

/**
 * Die Reihenfolge der Apps in der Leiste: `<kennung>:<stand>`, hoechstens 200.
 * Das Geraet prueft die Form, nicht, ob die Person die App noch sieht -- eine
 * Freigabe kommt und geht, die Reihenfolge bleibt.
 */
const ReihenfolgeBody = z
  .object({
    reihenfolge: z
      .array(z.string().regex(/^[a-z0-9][a-z0-9-]{0,63}:(live|test)$/, 'Form: <kennung>:<stand>'))
      .max(200, 'höchstens 200 Einträge')
      .refine(l => new Set(l).size === l.length, 'Ein Eintrag steht zweimal da'),
  })
  .strict();

/**
 * Das Symbol einer App in der Aktivitaetsleiste (M5, Kontrakt 8).
 *
 * Zwei Schreibweisen, die sich nicht ueberschneiden, damit das Geraet am Wert
 * allein erkennt, was gemeint ist:
 *
 *   "file-text"   ein Name aus dem Lucide-Satz, klein, mit Bindestrichen
 *   "BE"          ein Kuerzel, ein bis drei Zeichen, GROSS (Buchstaben, Ziffern)
 *
 * Das Geraet prueft die FORM, nicht ob der Name im Lucide-Satz steht: der Satz
 * waechst mit der Bibliothek der Shell, und ein Backend, das ihn nachbaut,
 * wiese morgen ein Symbol ab, das die Shell zeichnen kann. Kennt die Shell den
 * Namen nicht, zeigt sie das Kuerzel aus dem Namen der App -- ein Tippfehler
 * kostet ein Bild, nie eine App. Fehlt `symbol`, gilt dasselbe Kuerzel.
 */
const AppSymbol = z
  .string({ error: 'symbol muss ein Text sein' })
  .trim()
  .refine(
    v => /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(v) || /^[A-Z0-9]{1,3}$/.test(v),
    'symbol: ein Lucide-Name in Kleinbuchstaben mit Bindestrichen (z. B. file-text) ' +
      'oder ein Kürzel aus 1 bis 3 Großbuchstaben oder Ziffern (z. B. BE)'
  )
  .refine(v => v.length <= 50, 'symbol ist zu lang (höchstens 50 Zeichen)');

/** Die Abteilung einer App im Store (J60, Kontrakt 15): ein kurzer Name, z. B. „Vertrieb". */
const Abteilung = z
  .string({ error: 'abteilung muss ein Text sein' })
  .trim()
  .min(1, 'abteilung darf nicht leer sein')
  .max(40, 'abteilung ist zu lang (höchstens 40 Zeichen)')
  .refine(
    v => ![...v].some(c => c.charCodeAt(0) < 32),
    'abteilung darf keine Steuerzeichen enthalten'
  );

/**
 * Der Aenderungstext beim Ausrollen (M5, Kontrakt 8): ein paar Saetze, was in
 * dieser Version neu ist. Er gehoert NICHT ins Manifest -- er gehoert zu einem
 * Ausrollen, nicht zu einer Version: dieselbe Version kann zweimal in den Test
 * gehen, mit zwei Texten. Er reist als Feld `aenderungstext` neben dem Paket.
 * Der Admin liest ihn in der Verwaltung, bevor er live schaltet.
 */
const Aenderungstext = z
  .string({ error: 'aenderungstext muss ein Text sein' })
  .trim()
  .min(1, 'aenderungstext ist leer: ein paar Sätze, was neu ist, oder das Feld weglassen')
  .max(1000, 'aenderungstext ist zu lang (höchstens 1000 Zeichen): ein paar Sätze genügen');

const Ressourcen = z
  .object({
    speicher: Speicher.default('512m'),
    cpus: z.coerce.number().positive().max(64).default(1),
  })
  .strict();

/**
 * Das Manifest selbst.
 *
 * `.strict()`: ein unbekanntes Feld ist ein Tippfehler oder eine Erwartung an
 * eine Fassung, die es noch nicht gibt. Beides still zu schlucken hiesse, dem
 * Partner zu bestaetigen, dass etwas wirkt, das nichts tut.
 */
const AppManifest = z
  .object({
    schema: z.literal(1, { error: 'Nur `"schema": 1` wird verstanden' }),
    id: AppId.refine(
      v => !MITGELIEFERTE_APPS.includes(v) && !Object.hasOwn(ALTE_KENNUNGEN, v) && v !== SCHALE,
      'App-Kennung ist vergeben: unter diesem Namen kommt eine App mit Arasul selbst'
    ),
    name: z.string({ error: 'Name fehlt' }).trim().min(1, 'Name fehlt').max(120),
    version: Version,
    beschreibung: z.string().trim().max(500).optional(),
    frontend: Frontend.optional(),
    backend: Backend.optional(),
    // Der Port, auf dem das App-Backend IM Container lauscht. Nach aussen gibt
    // es ihn nicht: erreichbar ist die App unter `/apps/<id>/api/`, sonst
    // nirgends. Ein Port am Host waere eine zweite Tuer neben Traefik.
    ports: z
      .object({ backend: z.coerce.number().int().min(1).max(65535) })
      .strict()
      .optional(),
    // `prefault` statt `default`: `default` legt den Wert UNGEPRUEFT ab, das
    // leere Objekt bliebe also leer und die Grenzen fehlten. `prefault`
    // schickt es durch `Ressourcen` und damit durch dessen Vorgaben.
    ressourcen: Ressourcen.prefault({}),
    // Welche Sprachmodelle die App braucht. Das Geraet installiert sie nicht
    // nach; es sagt beim Einspielen, welches fehlt.
    modelle: z.array(z.string().trim().min(1).max(120)).max(10).default([]),
    // Die Flows, die die App MITBRINGT (C6). Anders als `modelle` ist das
    // eine Lieferung: die Dateien liegen im Paket und werden beim Einspielen
    // je App und Stand registriert (`services/app/appFlows.js`).
    flows: Flows.optional(),
    // Auf welcher Fassung des Designsystems die App steht (H6). Siehe oben.
    marken: MarkenFassung.optional(),
    // Was die App einem Agenten von sich erzaehlt (Bruecke, 21.09.2026).
    // FREIWILLIG, aus demselben Grund wie `marken`: jede App vor der Bruecke
    // hat das Feld nicht, und ein Manifest daran scheitern zu lassen hiesse,
    // eine laufende App an einer Auskunft zu messen, die es zu ihrer Bauzeit
    // nicht gab. Eine App ohne `agent` ist eine App, die ein Mensch bedient.
    agent: AgentRouten.optional(),
    // Wohin die App von sich aus ins Internet will (J38, Kontrakt 7). FREIWILLIG:
    // keine App vor J38 kennt das Feld, und die allermeisten brauchen es nicht --
    // eine App im Netz `arasul-apps` erreicht ihre Datenbank, die Plattform-API
    // und sonst nichts. Das Feld ist die Freigabe: der Ausgangs-Proxy
    // (`services/egress-proxy`) laesst fuer diese App genau diese Namen durch
    // und zaehlt, was er abweist. Die Verbindungsseite zeigt es dem Admin.
    verbindungen: Verbindungen.optional(),
    // Das Bild der App in der Aktivitaetsleiste (M5, Kontrakt 8). FREIWILLIG.
    symbol: AppSymbol.optional(),
    // Die Abteilung, unter der die App im Store steht (J60, Kontrakt 15).
    // FREIWILLIG: ohne das Feld steht die App unter „Weitere". Der Bauende
    // kennt die Abteilung, das Geraet liest sie nur.
    abteilung: Abteilung.optional(),
    // Zeigt die App ihre Freigaben selbst (M5, Kontrakt 12)? FREIWILLIG, und
    // ohne das Feld gilt: nein. Dann oeffnet ein Klick in „Für Sie" die
    // Freigabe im Geraet selbst (Baustein `Freigabe`); mit `true` bekommt die
    // App den Tieflink `?freigabe=<nummer>` und entscheidet dort.
    zeigt_freigaben: z.boolean({ error: 'zeigt_freigaben muss true oder false sein' }).optional(),
  })
  .strict()
  .refine(m => m.frontend || m.backend, {
    message: 'Eine App ohne Frontend und ohne Backend ist nichts: mindestens eines von beiden',
    path: ['frontend'],
  })
  .refine(m => !m.backend || m.ports?.backend, {
    message: 'Mit `backend` braucht es `ports.backend`: sonst weiß Traefik nicht, wohin',
    path: ['ports'],
  })
  .refine(m => !m.ports || m.backend, {
    message: '`ports` ohne `backend`: es gibt nichts, was auf diesem Port lauscht',
    path: ['ports'],
  });

// --- Routen -----------------------------------------------------------------

const AppParams = z.object({ id: AppId });

const EinspielenBody = z
  .object({
    version: Version,
    stand: Stand.default('test'),
  })
  .strict();

/**
 * Wohin der Schalter zeigt (Phase C5).
 *
 * `live` nimmt die Version aus dem Teststand und macht sie zur Livestand-
 * Version. `zurueck` holt die Version, die vorher live war
 * (`app_staende.vorige_version`, Migration 172).
 *
 * Beides ist derselbe Vorgang -- „welche Version ist ab jetzt live" -- und
 * deshalb ein Endpunkt und nicht zwei. Zwei waeren zwei Stellen, an denen die
 * Buchfuehrung ueber die vorige Version steht, und die eine wuerde die andere
 * eines Tages vergessen.
 */
const SchaltenBody = z
  .object({ ziel: z.enum(['live', 'zurueck'], { error: 'Ziel ist „live" oder „zurueck"' }) })
  .strict();

/**
 * Die Rueckfrage vor dem Entfernen (Phase C5).
 *
 * Ein `DELETE`, das ein `curl` aus Versehen ausloest, nimmt beide Container
 * mitsamt ihren Volumes -- also alles, was die App je gespeichert hat. Die
 * Rueckfrage einer Schnittstelle ist kein Dialog, sondern ein Wort, das der
 * Aufrufer abtippen muss: die Kennung der App selbst. Wer sie hinschreibt, hat
 * gelesen, was er loescht.
 *
 * `dateien` nimmt zusaetzlich die Ordner unter `/arasul/apps/<id>/`. Ohne die
 * Angabe bleiben sie liegen, so wie es C3 fuer die Sitzungsroute entschieden
 * hat; der Deploy-Endpunkt hat sie aber selbst dorthin gelegt, und ein Kit,
 * das aus der Ferne einspielen kann, muss auch aus der Ferne aufraeumen
 * koennen.
 */
/**
 * Dasselbe ohne Rueckfrage, fuer die Sitzungsroute (Auftrag app-leiche): dort
 * fragt der Dialog in der Oberflaeche, und ein zweites Wort in der Adresse
 * waere eine Rueckfrage hinter der Rueckfrage.
 */
const EntfernenSitzungQuery = z
  .object({
    dateien: z
      .enum(['true', 'false'])
      .default('true')
      .transform(v => v === 'true'),
  })
  .strict();

const EntfernenQuery = z
  .object({
    bestaetigung: z.string().trim().min(1, 'Rückfrage: die Kennung der App als `bestaetigung`'),
    dateien: z
      .enum(['true', 'false'])
      .default('true')
      .transform(v => v === 'true'),
  })
  .strict();

/**
 * Ein Flow einer App: Kennung plus Flow-Name (Phase C6).
 *
 * Der Name gehorcht derselben Regel wie jeder Flow-Name am Geraet
 * (`schemas/flows.js`, `FLOW_NAME_RE`) -- er ist im Paket ein Dateiname
 * gewesen und hier ein Pfadstueck.
 */
const AppFlowParams = z.object({
  id: AppId,
  name: z
    .string()
    .trim()
    .regex(FLOW_NAME_RE, 'Flow-Name: Kleinbuchstaben, Ziffern und Bindestriche'),
});

/**
 * Das Modell, mit dem ein Flow auf DIESEM Geraet laufen soll (Phase C6, um
 * das externe Modell erweitert in D4).
 *
 * ZWEI ARME, EINE ENTSCHEIDUNG. Die Frage lautet "welches Modell treibt diesen
 * Flow", und sie hat drei Antworten:
 *
 *   {"modell": "gemma4:e4b"}   eines vom Geraet, aus der Kurzliste (C8)
 *   {"modell": null}           keines -- es gilt wieder das Paket
 *   {"extern": {...}}          eines bei einem Anbieter draussen
 *
 * Ein Weg und nicht zwei, weil die drei einander ausschliessen: ein Flow
 * laeuft auf EINEM Modell. Zwei Endpunkte nebeneinander liessen offen, was
 * gilt, wenn beide beschickt wurden, und die Antwort darauf stuende dann im
 * Service statt im Vertrag.
 *
 * `null` und nicht `.optional()`: „das Feld fehlt" und „setz es auf nichts"
 * muessen sich unterscheiden lassen, sonst gaebe es keinen Weg zurueck.
 */
const ExternesModell = z
  .object({
    /** Der Name des Anbieters, wie ihn ein Mensch liest ("OpenAI", "Azure"). */
    anbieter: z.string().trim().min(1, 'Anbieter fehlt').max(60),
    /** Der Name des Modells BEIM ANBIETER, nicht am Geraet. */
    modell: z.string().trim().min(1, 'Modellname fehlt').max(120),
    /**
     * Die OpenAI-kompatible Basis-Adresse OHNE `/chat/completions`, z. B.
     * `https://api.openai.com/v1`. Keine Anbieter-Liste im Code: ein Kunde
     * waehlt sein eigenes Gateway an, und eine gepflegte Liste waere am Tag
     * ihres Schreibens veraltet.
     */
    basis_url: z
      .string()
      .trim()
      .min(1, 'Basis-Adresse fehlt')
      .max(300)
      .regex(/^https?:\/\//i, 'Die Basis-Adresse beginnt mit http:// oder https://'),
    /**
     * Der Schluessel im Klartext -- einmal, auf dem Weg hinein. Er wird
     * verschluesselt abgelegt und kommt nie wieder heraus (`flow_settings`).
     * FEHLT ER, bleibt ein hinterlegter stehen: wer nur den Modellnamen
     * aendert, soll ihn nicht erneut abtippen muessen, und er kann es auch
     * nicht -- er sieht ihn nirgends. Zeigt die Adresse auf einen anderen
     * Server, muss er dabei sein; `null` heisst keiner.
     */
    schluessel: z.string().trim().min(1).max(300).nullable().optional(),
  })
  .strict();

/**
 * Die Art eines Flows (M5): `{"art": "autonom"}`, `{"art": "ergebnis_bestaetigen"}`
 * oder `{"art": null}` fuer die Vorgabe des Pakets. Ob der Flow die Art kann,
 * entscheidet die Route gegen seinen Kopf (`arten`).
 */
const FlowArtBody = z
  .object({
    art: z
      .enum(['autonom', 'ergebnis_bestaetigen'], {
        error: 'Art ist "autonom", "ergebnis_bestaetigen" oder null (zurück zum Paket)',
      })
      .nullable(),
  })
  .strict();

// Das Modell eines Schritts (M5, Migration 205). `null` nimmt die Wahl zurueck,
// es gilt wieder das Modell des Pakets. Der Schrittname hat dieselbe Form wie im
// Flow-Kopf.
const AppSchrittParams = z.object({
  id: AppId,
  name: z
    .string()
    .trim()
    .regex(FLOW_NAME_RE, 'Flow-Name: Kleinbuchstaben, Ziffern und Bindestriche'),
  schritt: z
    .string()
    .trim()
    .regex(/^[a-z][a-z0-9_]{0,30}$/, 'Schrittname: Kleinbuchstaben, Ziffern, Unterstrich'),
});

const SchrittModellBody = z
  .object({
    modell: z.string().trim().min(1).max(100).nullable(),
  })
  .strict();

// Der Schalter "aktiv" eines Flows (M5, Migration 200).
const FlowAktivBody = z
  .object({
    aktiv: z.boolean({ error: '"aktiv" ist true oder false' }),
  })
  .strict();

// Die Pause des Zeitplans eines Flows (M5, Migration 203).
const FlowZeitplanBody = z
  .object({
    pausiert: z.boolean({ error: '"pausiert" ist true oder false' }),
  })
  .strict();

const FlowModellBody = z.union(
  [
    z.object({ modell: z.string().trim().max(100).nullable() }).strict(),
    z.object({ extern: ExternesModell }).strict(),
  ],
  {
    // Zod meldet fuer eine Vereinigung nur „Invalid input" und haengt die
    // Fehler beider Arme daran. Der Fehlerbehandler nimmt den ERSTEN Befund
    // (`middleware/validate.js`, `summarizeIssues`), und der lautete damit
    // „expected string, received undefined" -- eine Auskunft ueber den einen
    // Arm, nicht ueber die Frage. Hier steht sie ganz.
    error:
      'Erwartet wird {"modell": "<name>"}, {"modell": null} (zurück zum Paket) ' +
      'oder {"extern": {anbieter, modell, basis_url, schluessel?}}. Beides zugleich gibt es nicht.',
  }
);

/**
 * Die Laeufe einer App: welcher Stand, welcher Flow, wie viele (Phase D4).
 *
 * OHNE Vorgabe fuer `stand`, im Unterschied zu `LogsQuery`. Ein Container hat
 * je Stand einen eigenen Logstrom, ein Lauf dagegen ist Geschichte: die Frage
 * "was hat diese App getan" meint zuerst beide Staende, und wer nur den einen
 * sucht, sagt es.
 */
// GET /api/apps/:id/ki-aufrufe — das Protokoll der Modellaufrufe (J35).
const KiAufrufeQuery = z
  .object({
    stand: Stand.optional(),
    limit: z.coerce.number().int().min(1).max(500).default(100),
  })
  .strict();

/** Ein Lauf einer App. Die Nummer kommt aus der Adresse, also als Text. */
const AppLaufParams = z.object({
  id: AppId,
  runId: z.coerce.number().int().positive('Lauf-Nummer ist eine positive Zahl'),
});

/**
 * Die Rohdaten der Schritte mitliefern? (Phase D4, wie `?raw=1` bei den Laeufen
 * der Plattform.) Sie koennen je Subagent einige Dutzend Kilobyte sein.
 */
const LaufQuery = z
  .object({
    raw: z
      .enum(['0', '1', 'true', 'false'])
      .default('0')
      .transform(v => v === '1' || v === 'true'),
  })
  .strict();

/**
 * Welche Fassung eines Flows gelesen werden soll (Phase D4).
 *
 * Vorgabe `live`, wie bei den Logs: der Livestand ist die Fassung, die gilt.
 * Wer den Teststand meint, sagt es -- er ist die Ausnahme, nicht der Normalfall.
 */
const FlowQuery = z.object({ stand: Stand.default('live') }).strict();

const LogsQuery = z
  .object({
    stand: Stand.default('live'),
    zeilen: z.coerce.number().int().min(1).max(2000).default(200),
  })
  .strict();

/**
 * Das Protokoll eines App-Containers fuer das Kit (M5, app-protokoll-abrufen).
 *
 * Vorgabe `test`, anders als `LogsQuery`: wer hier fragt, hat gerade
 * eingespielt und sieht im Teststand eine leere Seite. Die Obergrenze ist
 * kleiner als in der Verwaltung, denn die Antwort landet im Verlauf eines
 * Agenten; sie steht als `PROTOKOLL_MAX_ZEILEN` in `services/app/appContainer.js`.
 */
const ProtokollQuery = z
  .object({
    stand: Stand.default('test'),
    zeilen: z.coerce
      .number({ error: 'zeilen ist eine Zahl' })
      .int('zeilen ist eine ganze Zahl')
      .min(1, 'zeilen: mindestens 1')
      .max(1000, 'zeilen: höchstens 1000')
      .default(200),
  })
  .strict();

/**
 * Der Stand, fuer den die Forward-Auth fragt (Phase C4).
 *
 * Ohne Angabe der Livestand. Die Frage stellt Traefik, und zwar aus dem
 * Etikett des Containers heraus (`services/app/appContainer.js`), also mit
 * einem festen `?stand=`; die Vorgabe deckt den Aufruf von Hand ab.
 *
 * OHNE `.strict()`, als einziges Schema in dieser Datei. Das Manifest weist
 * ein unbekanntes Feld ab, weil dahinter ein Mensch mit einem Tippfehler
 * steht. Hier steht ein Proxy: sollte Traefik eines Tages die Suchparameter
 * der urspruenglichen Anfrage anhaengen (heute tut es das nicht, sie stehen
 * in `X-Forwarded-Uri`), waere ein 400 die Antwort auf JEDEN Aufruf an JEDE
 * App, die ihre Schnittstelle mit einem Parameter aufruft. Zod verwirft
 * Unbekanntes hier still; der Wert von `stand` wird geprueft wie ueberall.
 */
const ZugangQuery = z.object({ stand: Stand.default('live') });

/**
 * `:id/stufen/:stufe` (M5): die Stufe ist ein Name aus `stufen` im Flow-Kopf,
 * also dieselbe Form wie dort (`FlowStufe` in `schemas/flows.js`).
 */
const AppStufeParams = z.object({
  id: AppId,
  stufe: z
    .string()
    .trim()
    .regex(/^[a-z][a-z0-9_]{0,30}$/, 'Stufenname: Kleinbuchstaben, Ziffern, Unterstrich'),
});

/** Die Standardperson einer Stufe setzen; `null` nimmt sie zurueck. */
const StufePersonBody = z
  .object({
    benutzer_id: z.coerce.number().int().positive().nullable(),
  })
  .strict();

/**
 * Den Entscheider einer Stufe setzen (J64): eine Person ODER die Rolle `admin`;
 * beides `null` (oder weggelassen) nimmt ihn zurueck, dann entscheidet jeder im Kreis.
 */
const StufeEntscheiderBody = z
  .object({
    benutzer_id: z.coerce.number().int().positive().nullable().optional(),
    rolle: z.enum(['admin']).nullable().optional(),
  })
  .strict()
  .refine(b => b.benutzer_id == null || b.rolle == null, {
    message: 'Entscheider ist ENTWEDER eine Person (benutzer_id) ODER eine Rolle (rolle).',
  });

/**
 * Das Symbol, das der Administrator einer App gibt (J51): dieselbe Form wie
 * im Manifest, oder `null`, um es zurueckzunehmen.
 */
const SymbolErsatzBody = z.object({ symbol: AppSymbol.nullable() }).strict();

module.exports = {
  AppId,
  SymbolErsatzBody,
  MITGELIEFERTE_APPS,
  ALTE_KENNUNGEN,
  SCHALE,
  ReihenfolgeBody,
  Stand,
  Version,
  AppManifest,
  Aenderungstext,
  AgentRouten,
  AppParams,
  AppFlowParams,
  AppStufeParams,
  StufePersonBody,
  StufeEntscheiderBody,
  AppLaufParams,
  FlowModellBody,
  AppSchrittParams,
  SchrittModellBody,
  FlowArtBody,
  FlowAktivBody,
  FlowZeitplanBody,
  FlowQuery,
  KiAufrufeQuery,
  LaufQuery,
  EinspielenBody,
  SchaltenBody,
  EntfernenQuery,
  EntfernenSitzungQuery,
  LogsQuery,
  ProtokollQuery,
  ZugangQuery,
};
