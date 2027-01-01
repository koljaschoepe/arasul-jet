/**
 * Der Kontrakt zwischen Geraet und Ara-Kit (Phase C5).
 *
 * Der eigentliche Zweck dieser Datei steht ganz unten: der Fingerabdruck. Eine
 * Kontraktversion, die niemand erhoeht, ist schlimmer als keine -- ein Kit
 * verlaesst sich darauf, dass „1" ueberall dasselbe bedeutet. Diese Pruefung
 * ist die einzige Stelle, an der diese Zahl ueberhaupt eine Bedeutung bekommt.
 */
const crypto = require('crypto');

process.env.APPS_DIR = '/tmp/arasul-kontrakt-test';

jest.mock('../../src/database', () => ({ query: jest.fn() }));
jest.mock('../../src/utils/logger', () => ({
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
  debug: jest.fn(),
}));

const appKontrakt = require('../../src/services/app/appKontrakt');
const { KOPF_BENUTZER, KOPF_ROLLE } = require('../../src/services/app/appZugang');
const { VORGABE_ENDPUNKTE, ALLE_ENDPUNKTE } = require('../../src/config/apiBereiche');

describe('Der Kontrakt sagt, was das Kit wissen muss', () => {
  const k = appKontrakt.kontrakt();

  it('traegt eine Kontraktversion', () => {
    expect(k.kontrakt).toBe(appKontrakt.KONTRAKT_VERSION);
    expect(Number.isInteger(k.kontrakt)).toBe(true);
  });

  it('gibt app.json als JSON-Schema aus, aus der Sicht dessen, der es schreibt', () => {
    expect(k.app_json.schema.type).toBe('object');
    // Pflicht ist genau das, was ein Mensch tippen MUSS. Felder mit Vorgabe
    // (`ressourcen`, `modelle`) und optionale (`flows`) stehen nicht dabei --
    // das ist der Unterschied zwischen der Eingabe- und der Ausgabesicht.
    expect(k.app_json.schema.required.sort()).toEqual(['id', 'name', 'schema', 'version']);
    expect(k.app_json.schema.properties.backend.properties.bauen).toBeDefined();
    expect(k.app_json.schema.additionalProperties).toBe(false);
  });

  it('nennt die Regeln, die kein JSON-Schema traegt', () => {
    // `z.toJSONSchema` uebergeht jede `.refine`-Regel still. Genau die
    // interessanten sind Refinements -- ohne diesen Text haelt ein Kit ein
    // Manifest fuer gueltig, das das Geraet abweist.
    expect(k.app_json.schema.properties.id.pattern).toBeDefined();
    expect(JSON.stringify(k.app_json.schema)).not.toContain('Teststand');
    expect(k.app_json.regeln.join(' ')).toMatch(/Teststand/);
    expect(k.app_json.regeln.join(' ')).toMatch(/Mindestens eines/);
  });

  it('gibt das Flow-Frontmatter als JSON-Schema aus', () => {
    expect(k.flow_frontmatter.schema.type).toBe('object');
    expect(k.flow_frontmatter.schema.properties.werkzeuge).toBeDefined();
    expect(k.flow_frontmatter.rumpf).toMatch(/systemPrompt/);
  });

  it('nennt die Regeln, die nur fuer einen Flow AUS EINEM PAKET gelten (C6)', () => {
    // Sie stehen nicht im JSON-Schema, weil sie keine sind: der Dateiname als
    // Name, das verbotene `ordner`, der Namensraum je App. Ein Kit, das nur
    // `FlowDefinition` prueft, schickte ein Paket, das das Geraet abweist.
    const regeln = k.flow_frontmatter.regeln.join(' ');
    expect(regeln).toMatch(/Dateiname/);
    expect(regeln).toMatch(/ordner/);
    expect(regeln).toMatch(/Namensraum/);
  });

  it('sagt, dass `flows` eine Lieferung ist und `modelle` eine Forderung (C6)', () => {
    // Der eigentliche Unterschied zwischen Kontrakt 1 und 2. Ein Kit, das
    // `"flows": ["a"]` schreibt, bekommt vom Geraet ein 400 -- es soll das
    // hier lesen koennen, bevor es packt.
    expect(k.app_json.regeln.join(' ')).toMatch(/`flows` ist umgekehrt eine LIEFERUNG/);
    expect(k.paket.wurzel).toContain('<flows.verzeichnis>/');
  });

  it('nennt die Kopfzeilen mit denselben Namen, die die Anmeldung setzt', () => {
    expect(k.koepfe.benutzer).toBe(KOPF_BENUTZER);
    expect(k.koepfe.rolle).toBe(KOPF_ROLLE);
    expect(k.koepfe.rollen).toEqual(['admin', 'mitarbeiter']);
  });

  it('nennt die Bereiche eines Schluessels so, wie die Pruefung sie kennt', () => {
    expect(k.schluessel.bereiche).toEqual([...ALLE_ENDPUNKTE]);
    expect(k.schluessel.vorgabe).toEqual([...VORGABE_ENDPUNKTE]);
    // Der entscheidende Satz der Phase: was das Geraet einer App mitgibt,
    // erlaubt kein Deployen.
    expect(k.schluessel.vorgabe).not.toContain('app:deploy');
  });

  it('nennt zu jedem Endpunkt den Bereich, den er verlangt', () => {
    const bekannt = new Set(ALLE_ENDPUNKTE);
    for (const e of k.endpunkte) {
      // PATCH seit J43 (Stand einer Rueckmeldung); das Kit kennt alle fuenf
      // Verben (`.ara/tools/lib/docroutes.mjs`).
      expect(e.verb).toMatch(/^(GET|POST|PATCH|DELETE)$/);
      expect(e.pfad.startsWith('/api/v1/external')).toBe(true);
      if (e.bereich !== null) {
        expect(bekannt.has(e.bereich)).toBe(true);
      }
    }
    const deploy = k.endpunkte.find(e => e.verb === 'POST' && e.pfad === '/api/v1/external/apps');
    expect(deploy.bereich).toBe('app:deploy');
  });

  it('sagt, wie ein Paket zu packen ist', () => {
    expect(k.paket.format).toBe('tar.gz');
    expect(k.paket.packen).toMatch(/-C <ordner> \./);
    expect(k.paket.regeln.join(' ')).toMatch(/Teststand/);
  });
});

/**
 * Der Fingerabdruck.
 *
 * Er faellt um, sobald sich am Kontrakt irgendetwas aendert -- ein Feld, ein
 * Endpunkt, eine Regel, ein Name. Das ist Absicht und keine Schikane: wer
 * hier vorbeikommt, hat gerade den Vertrag mit einem fremden Repository
 * geaendert und muss eine von zwei Entscheidungen treffen.
 *
 *   1. Es ist eine Aenderung, auf die sich ein Kit verlassen hat
 *      -> `KONTRAKT_VERSION` erhoehen UND diesen Wert nachziehen.
 *   2. Es ist nur eine Beschreibung, die praeziser wurde
 *      -> nur diesen Wert nachziehen, mit einem Satz im Commit, warum.
 *
 * Der neue Wert steht in der Fehlermeldung dieses Tests.
 *
 * `arasul` bleibt aussen vor: das ist die Systemversion, sie aendert sich mit
 * jedem Release und sagt nichts ueber den Vertrag.
 */
describe('Daten und Freigaben im Kontrakt (J35)', () => {
  it('nennt den einen dauerhaften Ort und was ihn nicht ueberlebt', () => {
    const { daten } = appKontrakt.kontrakt();
    expect(daten.ort).toBe('datenbank');
    expect(daten.je_stand).toBe(true);
    expect(daten.ueberlebt).toEqual(expect.arrayContaining(['einspielen', 'schalten']));
    expect(daten.ueberlebt_nicht).toContain('dateisystem_des_containers');
    expect(daten.regeln.join(' ')).toMatch(/SQLite/);
    expect(daten.wiederherstellen).toBe('/api/backup/wiederherstellung/app/:id');
  });

  it('nennt Einreicher und Entscheider als Schema und als Satz', () => {
    const { freigaben } = appKontrakt.kontrakt();
    expect(freigaben.start.properties).toHaveProperty('einreicher');
    expect(freigaben.start.properties).toHaveProperty('freigabe');
    expect(freigaben.regel.properties).toHaveProperty('ohne_einreicher');
    expect(freigaben.regel.properties.entscheider.properties.rolle.enum).toEqual(['admin']);
    expect(freigaben.regeln.join(' ')).toMatch(/403/);
  });

  it('sagt, wo eine App zum Lauf liest, wer entscheidet', () => {
    const { freigaben } = appKontrakt.kontrakt();
    expect(freigaben.lauf.weg).toBe('/api/v1/external/flows/runs/:id');
    expect(freigaben.lauf.felder).toEqual(
      expect.arrayContaining(['einreicher', 'entscheider', 'kreis', 'satz'])
    );
  });
});

describe('Das Protokoll der Modellaufrufe im Kontrakt (J35)', () => {
  it('nennt die Wege, den Kopf und dass kein Inhalt gespeichert wird', () => {
    const { protokoll } = appKontrakt.kontrakt();
    expect(protokoll.wege).toContain('document/extract-structured');
    expect(protokoll.einreicher.kopf).toBe('X-Arasul-User');
    expect(protokoll.regeln.join(' ')).toMatch(/Ohne Inhalt/);
  });
});

describe('Auslesen und Bilder im Kontrakt (J35)', () => {
  it('nennt Anfrage, Antwort und Fehlschlag des Auslesens als JSON-Schema', () => {
    const { auslesen } = appKontrakt.kontrakt();
    expect(auslesen.weg).toBe('document/extract-structured');
    expect(auslesen.anfrage.required).toEqual(['schema']);
    expect(auslesen.antwort.properties).toHaveProperty('data');
    expect(auslesen.antwort.properties).toHaveProperty('job_id');
    expect(auslesen.antwort.additionalProperties).toBe(false);
    expect(auslesen.fehlschlag.properties.success.const).toBe(false);
    expect(auslesen.regeln.join(' ')).toMatch(/NICHT gegen `schema` geprüft/);
    // Der Weg steht auch unter `endpunkte`, mit demselben Bereich.
    const e = appKontrakt.ENDPUNKTE.find(x => x.relativ === `/${auslesen.weg}`);
    expect(e.bereich).toBe(auslesen.bereich);
  });

  it('sagt, wie ein Bild an ein Bildmodell geht', () => {
    const { bilder } = appKontrakt.kontrakt();
    expect(bilder.weg).toBe('llm/chat');
    expect(bilder.feld).toBe('images');
    expect(bilder.formate).toEqual(['png', 'jpeg']);
    expect(bilder.regeln.join(' ')).toMatch(/400/);
  });
});

describe('Die Bibliothek zur Laufzeit im Kontrakt (Kontrakt 9)', () => {
  it('nennt Adresse, Verzeichnis, Eingaenge und die Versionsregel', () => {
    const { marken, app_json: manifest } = appKontrakt.kontrakt();
    expect(marken.adresse).toBe('/marken/<haupt>/');
    expect(marken.verzeichnis).toBe('/marken/marken.json');
    expect(Object.keys(marken.eingaenge)).toEqual(
      expect.arrayContaining(['marken.js', 'marken.css', 'react.js', 'jsx-runtime.js'])
    );
    expect(marken.regeln.join(' ')).toMatch(/VERSIONSREGEL/);
    expect(marken.regeln[0]).toMatch(/KANN/);
    // Die Form im Manifest steht auch im JSON-Schema: die Hauptzahl allein.
    expect(new RegExp(manifest.schema.properties.marken.pattern).test('5')).toBe(true);
    expect(new RegExp(manifest.schema.properties.marken.pattern).test('5.2.1')).toBe(true);
  });
});

describe('Die Rueckmeldungen im Kontrakt (J43)', () => {
  it('nennt Bereich, Wege, Staende und dass das Bild nur mit Erlaubnis kommt', () => {
    const { rueckmeldungen } = appKontrakt.kontrakt();
    expect(rueckmeldungen.bereich).toBe('feedback:agent');
    expect(rueckmeldungen.staende).toEqual(['neu', 'angenommen', 'umgesetzt', 'abgelehnt']);
    expect(rueckmeldungen.bild_nur_mit_erlaubnis).toEqual(['bild']);
    expect(rueckmeldungen.felder).not.toContain('bild');
    expect(rueckmeldungen.regeln.join(' ')).toMatch(/fehlt das Feld `bild`/);
    // Jeder Weg steht auch unter `endpunkte`, mit demselben Bereich, und
    // `app:deploy` oeffnet keinen davon.
    for (const weg of Object.values(rueckmeldungen.wege)) {
      const e = appKontrakt.ENDPUNKTE.find(x => x.pfad.split('?')[0] === weg);
      expect(e).toBeDefined();
      expect(e.bereich).toBe('feedback:agent');
    }
  });
});

describe('Die Betriebsart der KI im Kontrakt (J68)', () => {
  it('nennt Betriebsarten, Felder und Regeln, aber nicht den Stand dieses Geraets', () => {
    const { ki, kontrakt } = appKontrakt.kontrakt();
    expect(ki.betriebsarten).toEqual(['lokal', 'extern', 'ohne']);
    expect(Object.keys(ki.felder)).toEqual(
      expect.arrayContaining(['lokal', 'extern', 'text', 'bild', 'einbettung', 'anbieter'])
    );
    // Daran erkennt das Kit, dass eine Freigabe auch ohne KI laeuft (J73).
    expect(ki.felder).toHaveProperty('flows_ohne_ki');
    expect(ki.regeln.join(' ')).toMatch(/`flows_ohne_ki`.*typ: subagent.*ausgabe\.format/);
    // Was eine App nach einem Wechsel des Anbieters zu tun hat (J79).
    expect(ki.regeln.join(' ')).toMatch(
      /bleibt bei der KI, mit der er begonnen hat.*neu einreichen/
    );
    // Den Stand setzt die Route ein; hier waere er im Fingerabdruck.
    expect(ki).not.toHaveProperty('stand');
    // Ein Kit, das bis 17 zaehlt, spielt an einer 18 nichts mehr ein.
    expect(kontrakt).toBe(17);
  });
});

describe('Der Fingerabdruck des Kontraktes', () => {
  /** JSON mit sortierten Schluesseln -- sonst haengt der Abdruck an der Reihenfolge. */
  function stabil(wert) {
    if (Array.isArray(wert)) {
      return `[${wert.map(stabil).join(',')}]`;
    }
    if (wert && typeof wert === 'object') {
      return `{${Object.keys(wert)
        .sort()
        .map(s => `${JSON.stringify(s)}:${stabil(wert[s])}`)
        .join(',')}}`;
    }
    return JSON.stringify(wert);
  }

  it('ist unveraendert, oder die Kontraktversion ist mitgegangen', () => {
    const ohneSystemversion = { ...appKontrakt.kontrakt() };
    delete ohneSystemversion.arasul;
    const abdruck = crypto.createHash('sha256').update(stabil(ohneSystemversion)).digest('hex');

    // Phase H7 (Kontrakt 5): `umgebung` nennt die Namen in ihrer Rolle statt
    // als Schluessel einer Abbildung, jeder Endpunkt traegt seinen Weg auch
    // relativ zur Basis, und `umgebung.datenbank` kommt dazu. Alle drei sind
    // Zusagen, auf die sich ein Kit verlassen soll, also ist die Zahl
    // mitgegangen.
    // (Davor H6, Kontrakt 4: `marken` im Manifest. Davor C7, Kontrakt 3:
    // `freigabe_anfordern` im Werkzeug-Schema und `GET /freigaben`.)
    //
    // 30.08.2026 (J30): `paket.regeln` hat einen Satz dazubekommen -- die
    // Lizenzgrenze greift wieder beim Einspielen, und das Geraet sagt es jetzt
    // vorher. Die Kontraktversion geht NICHT mit, und der Grund steht in
    // `appKontrakt.js`: ein Kit ohne diesen Satz bekommt dieselbe Abweisung mit
    // derselben Begruendung, aber ein Kit vor einer hoeheren Nummer als es
    // kennt haelt an und spielt gar nichts mehr ein.
    //
    // 21.09.2026 (Bruecke, Kontrakt 6): das Manifest kennt `agent`, die Liste
    // der Routen, die eine App einem Agenten nennt. Die Zahl geht mit, und
    // zwar aus dem Grund, aus dem J30 sie stehen liess -- hier IST ein Kit auf
    // der alten Fassung falsch: es wiese das Feld als unbekannt ab, so wie das
    // Geraet es bis heute tat.
    //
    // 25.09.2026 (J35): zwei Abschnitte kommen dazu, `daten` und `freigaben`,
    // dazu zwei Saetze an Endpunkten und einer in den Flow-Regeln. Die Zahl
    // bleibt bei 6: beides ist freiwillig und additiv, ein Kit ohne die
    // Abschnitte startet Laeufe wie bisher -- und eine 7 hielte das Kit am
    // Orin an, an dem an diesem Tag ein anderer Agent damit baute.
    //
    // 26.09.2026 (J35, ki-aufrufe-einer-app-im-protokoll): der Abschnitt
    // `protokoll` kommt dazu -- welche Wege protokolliert werden und wie eine
    // App den Menschen nennt. Die Zahl bleibt bei 6, aus demselben Grund wie
    // am Vortag: freiwillig und additiv, eine App ohne den Kopf wird
    // trotzdem protokolliert.
    //
    // 26.09.2026 (J35, kontrakt-auslesen-schema-und-bilder): `auslesen`
    // (Anfrage, Antwort und Fehlschlag von document/extract-structured als
    // JSON-Schema) und `bilder` (`images` an llm/chat) kommen dazu, zwei
    // Endpunkte sagen genauer, was sie tun. Die Zahl bleibt bei 6: additiv,
    // eine App, die raet, bekommt dieselbe Antwort wie gestern. Am selben
    // Tag ein Satz in `bilder.regeln` praeziser: gemessen am Orin liest das
    // Bildmodell der Aufgabe `vision` ein Quittungsfoto schlechter als
    // gemma4:e4b, also sagt der Kontrakt nicht mehr, welcher Weg genauer ist,
    // sondern dass eine App `model` nennt und misst. Nur Beschreibung.
    //
    // 26.09.2026 (J35, freigabe-sagt-wer-entscheidet): `GET /flows/runs/:id`
    // nennt unter `freigabe`, wer eingereicht hat, wer entscheidet und wo
    // (`freigaben.lauf`, ein Satz in `freigaben.regeln`, der Endpunkt sagt
    // es), und `GET /freigaben` fuehrt `kreis` mit. Die Zahl bleibt bei 6:
    // additiv, eine App, die das Feld nicht liest, bekommt dieselbe Antwort.
    //
    // 26.09.2026 (J35, bildmodell-vorgabe-und-format): ohne `model` bekommt
    // ein Bild die gemessene Bildvorgabe `gemma4:e4b` (Migration 188) statt
    // `llava-phi3`; zwei Saetze in `bilder.regeln` sagen das. Die Zahl bleibt
    // bei 6: dieselbe Anfrage, dieselbe Form der Antwort, nur ein besseres Modell.
    //
    // 26.09.2026 (J35, flows-im-ki-protokoll-und-auslesen-408): rechnet das
    // Modell nach `timeout_seconds` noch, antworten `llm/chat`,
    // `document/analyze` und `document/extract-structured` mit 202 und
    // `abholen` statt mit 500 (oder nach 60 s mit 408); neu sind `warten`,
    // `auslesen.laeuft`/`abholen`/`abgeholt`, der Abholweg unter `endpunkte`
    // und `flows/:name/run` unter `protokoll.wege`; `llm/job` sieht mit dem
    // Schluessel einer App nur deren Auftraege. Die Zahl bleibt bei 6:
    // eine App, die nur 200 liest, bekam vorher an dieser Stelle einen Fehler,
    // und eine 7 hielte das Kit an.
    //
    // 02.10.2026 (J38, Kontrakt 7): Apps laufen im Netz `arasul-apps` ohne
    // Internet; das Manifest kennt `verbindungen`, der Kontrakt den Abschnitt
    // `netz`. Hier geht die Zahl MIT: eine App, die beim Start ins Internet
    // ruft, laeuft ab dem Update nicht mehr, und das Kit soll es vorher sagen.
    //
    // 02.10.2026 (J38, ausgang-proxy-und-verbindungsseite): der Proxy steht,
    // `verbindungen` wird durchgesetzt; vier Saetze in `netz.regeln` und einer
    // in `MANIFEST_REGELN` sagen es. Die Zahl bleibt bei 7: dieselbe Fassung,
    // die am selben Tag erschien, nur nicht mehr als Absicht, sondern als Regel.
    //
    // 02.10.2026 (J39, update-ueber-die-schnittstelle): vier Endpunkte unter
    // `/api/v1/external/update` und der Bereich `system:update` in
    // `schluessel.bereiche`. Die Zahl bleibt bei 7: nichts, was eine App oder
    // das Kit bisher tat, aendert sich; ein Kit, das die Wege nicht kennt, ruft
    // sie nicht. Die Kit-Seite folgt als K28.
    //
    // 02.10.2026 (J40, last-zwoelf-personen): der Abschnitt `last` nennt, was
    // das Geraet an Last traegt (eine Anfrage rechnet, 20 warten, Wartezeiten
    // fuer zwoelf Personen). Die Zahl bleibt bei 7: rein additiv, eine App oder
    // ein Kit, das den Abschnitt nicht liest, merkt nichts.
    //
    // 02.10.2026 (M5, Kontrakt 8): `symbol` im Manifest, `arten`, `ausloeser`
    // und `stufen` je Flow, `faehigkeiten` je Schritt und `aenderungstext` beim
    // Ausrollen. Alle freiwillig; die Zahl geht mit, weil ein Kit auf Fassung 7
    // sie als unbekannt abwiese.
    //
    // 03.10.2026 (M5, Kontrakt 9): die Bibliothek zur Laufzeit unter
    // `/marken/<haupt>/`, der Abschnitt `marken`, und `marken` im Manifest
    // nimmt die Hauptzahl allein. Die Zahl geht mit, weil ein Kit auf
    // Fassung 8 `"marken": "5"` als ungueltig abwiese.
    //
    // 04.10.2026 (M5, Auftrag sicherung-zurueckholen): die Regel zum
    // Zurueckholen einer App nennt das Passwort statt der abgetippten Kennung
    // und den Stand davor. Nur eine Beschreibung -- den Weg ruft ein
    // Administrator in der Oberflaeche, kein Kit --, die Zahl bleibt bei 9.
    //
    // 04.10.2026 (M5, Stufen mit Standardperson): `freigaben.lauf.felder`
    // nennt `liegt_bei`, zwei Regeln sagen, dass der Einreicher nie entscheidet
    // und bei wem eine Freigabe liegt. Additiv und vom Geraet durchgesetzt:
    // ein Kit, das die Saetze nicht liest, rollt und startet wie bisher, und
    // eine hoehere Nummer hielte jedes Kit an. Die Zahl bleibt bei 9.
    //
    // 04.10.2026 (M5, Kontrakt 10, Korrekturfelder): `ergebnis.aenderbar` an
    // der Rolle und `original` am erkennenden Schritt, zwei Regeln im Kopf und
    // eine unter `freigaben`. Die Zahl geht mit, weil Rolle und Schritt
    // `.strict()` sind und ein Kit auf Fassung 9 beide Felder abwiese.
    //
    // 04.10.2026 (M5, Kontrakt 11, Abschluss ueber die App): `abschluss` im
    // Flow-Kopf, eine Regel dazu und `ARASUL_ABSCHLUSS_TOKEN` in der Umgebung.
    // Die Zahl geht mit, weil der Kopf `.strict()` ist.
    // 04.10.2026 (M5, Live schalten mit Sicherung): eine Regel unter `daten`
    // (vorher sichern, Rueckfall, 409 LIVE_ZURUECKGESCHALTET), praezisere
    // Beschreibung des Schalters und des Aenderungstexts. Kein Feld, die Zahl
    // bleibt bei 11.
    //
    // 04.10.2026 (M5, Kontrakt 12, Rueckfall im Geraet): `zeigt_freigaben` im
    // Manifest und eine Regel dazu. Die Zahl geht mit, weil das Manifest
    // `.strict()` ist und ein Kit auf Fassung 11 das Feld abwiese.
    //
    // 04.10.2026 (M5, Auftrag pruefung-einheit-umlaute): die Prosa des
    // Kontraktes und die Texte der Pruefungen stehen mit echten Umlauten
    // (Geraet wird Gerät, hoechstens wird höchstens). Kein Feld, keine Regel,
    // kein Name: Feldnamen wie `aenderungstext` bleiben. Die Zahl bleibt bei 12.
    //
    // 04.10.2026 (M5, Auftrag zeitplaner-im-geraet): die Regel zu `ausloeser`
    // sagt, dass `zeitplan` wirkt (Livestand, Zeitzone des Geräts, einmal je
    // Termin, Nachholen, Pause) und dass das Gerät einen Ausdruck, den es nicht
    // lesen kann, beim Einspielen abweist. Kein Feld, kein Name: das Feld
    // `zeitplan` gab es seit Fassung 8. Die Zahl bleibt bei 12; das Kit darf
    // den Bereich der Felder (Minute 0 bis 59 usw.) vor dem Einspielen prüfen.
    //
    // 04.10.2026 (M5, Kontrakt 13, Auftrag ereignis-und-app-routen):
    // `ausloeser: ereignis` wirkt (neuer Endpunkt `ereignisse/:name`), `routen`
    // im Flow-Kopf und das Werkzeug `route_aufrufen`. Die Zahl geht mit, weil
    // der Kopf `.strict()` ist und die Werkzeuge eine feste Liste sind.
    //
    // 06.10.2026 (M5, Kontrakt 14, Auftrag erkennung-liest-das-original): das
    // Modell liest das Original (Regel zu `original`), ein erkennender Flow in
    // `ergebnis_bestaetigen` hat genau eine Pruefung, `titel` beim Start und
    // eine Fassung dazu, wo und von wem entschieden wird. Die Zahl geht mit,
    // weil der Start `.strict()` ist und sich ein Verhalten aendert.
    //
    // 06.10.2026 (M5, Auftrag jet-totcode-entfernen): das Werkzeug
    // `frage_nutzer` faellt aus der Liste. Beantworten liess sich die
    // Rueckfrage nur ueber eine Route, die niemand rief, und kein Kit-Werkzeug
    // und keine Vorlage nennt es. Die Liste wird enger, nicht weiter: ein Kit
    // auf Fassung 14 weist nichts ab, was das Geraet annimmt, und eine hoehere
    // Nummer hielte jedes Kit an. Die Zahl bleibt bei 14.
    //
    // 06.10.2026 (M5, Auftrag app-protokoll-abrufen): ein Endpunkt dazu,
    // `GET apps/:id/protokoll` mit `app:deploy`. Kein Feld, kein Name, nichts
    // wird enger: ein Kit, das ihn nicht kennt, spielt ein wie bisher, und
    // `app.mjs --logs` fragt nach dem Eintrag unter `endpunkte`, nicht nach
    // der Nummer. Eine hoehere hielte jedes Kit an. Die Zahl bleibt bei 14.
    //
    // 14.10.2026 (M5, Auftrag last-zweiter-lauf): `last` traegt die Zahlen des
    // zweiten Laufs am Orin (`gemessen`, Wartezeiten) und die Saetze nennen
    // beide Laeufe. Keine neue Faehigkeit, kein Name, nichts wird enger: die
    // Zahl bleibt bei 14.
    //
    // 20.11.2026 (M7, J43, Auftrag rueckmeldung-schnittstelle): drei Wege mit
    // dem neuen Bereich `feedback:agent` und der Abschnitt `rueckmeldungen`.
    // Nichts wird enger, kein Feld aendert seine Bedeutung: ein Kit, das sie
    // nicht kennt, spielt ein wie bisher, und der Befehl, der sie braucht
    // (K29), fragt nach den Eintraegen, nicht nach der Nummer. Die Zahl bleibt
    // bei 14.
    //
    // 20.11.2026 (M7, J45, Auftrag standard-pflicht-beim-ausrollen): der
    // App-Standard ist Pflicht, eine Regel in `paket.regeln` und der Block
    // `paket.nachweis`. Das wird enger, aber nicht fuer das Kit: es schreibt
    // den Nachweis seit Kit-PR 119 und prueft ihn vor jedem `--deploy` mit
    // denselben Codes. Eine 15 hielte jedes Kit an, das nur bis 14 zaehlt,
    // ohne dass ihm etwas fehlte. Die Zahl bleibt bei 14.
    //
    // 21.11.2026 (M7, J51, Auftrag palette-symbol-und-demo): `symbol` gehoert
    // zum Standard, Code `symbol-fehlt`, ein Satz in den Regeln und im
    // Manifest. Enger wird es nur beim Ausrollen, und das Geraet sagt in einem
    // Satz, was fehlt. Ein Kit, das bis 14 zaehlt, spielt sonst ein wie
    // bisher; eine 15 hielte es ohne Not an. Die Zahl bleibt bei 14.
    //
    // 22.11.2026 (M7, J52, Auftrag werkstatt-und-rechte): die mitgelieferte
    // App heisst `werkstatt` statt `entwickler-cockpit` (`paket.nachweis.
    // ausgenommen`), und eine Regel der Rueckmeldungen sagt neu, dass der
    // Melder Stand und Grund in der Werkstatt sieht. Kein Weg, kein Feld,
    // kein Bereich aendert sich; das Kit baut die ausgenommene App nie. Die
    // Zahl bleibt bei 14.
    //
    // 27.11.2026 (M7, J59, Auftrag bibliothek-hauptfassung-6): die Bibliothek
    // ist in Hauptfassung 6, die Adresse heisst `/marken/6/`, und die Saetze
    // des Abschnitts `marken` nennen sie so. Kein Weg, kein Feld, kein Bereich
    // aendert sich. Eine App, die `/marken/5/` laedt, findet dort nichts mehr
    // und meldet die Verwaltung; die Vorlage des Kits zieht nach. Die Zahl
    // bleibt zunaechst bei 14.
    //
    // 27.11.2026 (M7, J60, Entscheidung der Hauptsitzung im Auftrag des Inhabers):
    // Kontrakt 15, `abteilung` im Manifest, freiwillig. Der Store gruppiert
    // danach, ohne das Feld steht eine App unter „Weitere“. Ein Kit, das nur
    // bis 14 zaehlt, meldet „Geraet ist neuer“; die Kit-Seite ist eine
    // Folgekarte fuer ara-kit.
    // 29.11.2026 (J58, M7, suche-ueber-app-inhalte): ein Satz in den Manifest-
    // Regeln beschreibt die Suchroute (`GET suche` im Feld `agent`, Antwort
    // `{ data: [{ titel, unterzeile, art, pfad }] }`). Kein neues Feld, die
    // Zahl bleibt bei 15: nur Beschreibung, das Schema ist unveraendert.
    // 29.11.2026 (J59, M7): die Beispiele fuer `marken` nennen Bibliothek 6
    // (`"6"`, `6.0.0`) statt 5. Nur Beispieltext, kein Feld, kein Weg.
    // 06.12.2026 (J64): Kontrakt 16, Weiche und Entscheider je Stufe.
    // `parameter.ausgaenge` an `freigabe_anfordern`, `ausgang` beim Bestaetigen,
    // an der Anfrage und am Lauf, `stufe_entscheider` an der Anfrage, dazu
    // `freigaben.weiche` und `freigaben.stufe_entscheider`. Ein Kit, das gegen
    // 15 prueft, liest diese Felder nicht; die Zahl geht mit.
    // 07.12.2026 (J65): Kontrakt 17, Begruendung zum Ausgang. `begruendung` beim
    // Bestaetigen, an der Anfrage und `ausgang_begruendung` am Lauf, dazu
    // `freigaben.weiche.begruendung`. Ein Kit, das gegen 16 prueft, liest sie nicht.
    // 31.12.2026 (J68): Abschnitt `ki` (Betriebsart, Text und Bild verfuegbar)
    // und angepasste Saetze zu Modellen und Bildern. Additiv, die Zahl bleibt
    // bei 17: ein Kit, das nur bis 17 zaehlt, spielte sonst nichts mehr ein.
    // J73 (31.12.2026): `ki.felder.flows_ohne_ki` und zwei Regeln dazu, additiv.
    // J77 (01.01.2027): dieselbe Regel sagt, dass auch bei `extern` nichts hinausgeht.
    // J79 (01.01.2027): `ki.regeln` sagt, dass ein wartender Lauf bei seiner KI bleibt.
    expect(abdruck).toBe('40bb982c1ddd697f7baddf9893380a4ead05cfe07dcdd54ad7a5d553c054ad48');
  });

  /**
   * Das Praefix steht an zwei Stellen, und es muss beide Male dasselbe sein.
   *
   * `appKontrakt.PRAEFIX` rechnet jeden `relativ`-Weg aus; `appSchluessel.API_URL`
   * ist die Adresse, die die App wirklich bekommt. Laufen die beiden
   * auseinander, ist `relativ` ueberall falsch -- und zwar auf genau die Art,
   * die am Orin einen 404 erzeugt hat: ein Weg, den es nicht gibt, aus zwei
   * Angaben, die einzeln stimmen.
   */
  it('das Praefix des Kontraktes ist das Ende der Adresse, die eine App bekommt', () => {
    const appSchluessel = require('../../src/services/app/appSchluessel');
    expect(appSchluessel.API_URL.endsWith(appKontrakt.PRAEFIX)).toBe(true);
  });

  it('jeder Endpunkt unter dem Praefix nennt seinen Weg auch relativ', () => {
    for (const e of appKontrakt.ENDPUNKTE) {
      expect(`${appKontrakt.PRAEFIX}${e.relativ}`).toBe(e.pfad);
    }
  });
});
