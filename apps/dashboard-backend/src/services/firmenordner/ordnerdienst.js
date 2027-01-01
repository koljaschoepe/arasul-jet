/**
 * Der Dateidienst des Firmenordners, von aussen gesehen (J33, 22.09.2026).
 *
 * DIESE DATEI IST DIE EINZIGE, DIE OPENCLOUD KENNT. Alles darueber
 * (`ordnerVerwaltung.js`, die Routen) spricht in den Begriffen des Geraets --
 * Ordner, Ebene, Recht, Mensch -- und weiss nicht, dass es Raeume, Laufwerke
 * und Einladungen gibt. Das ist kein Schoenheitsgedanke, sondern die
 * Bedingung aus dem Zielbild: „So bleibt der Dienst austauschbar." Wer ihn
 * eines Tages tauscht, tauscht diese Datei.
 *
 * WARUM ES DIESEN WEG UEBERHAUPT GIBT. Am 21.09.2026 am Orin gemessen: der
 * Dienst ignoriert die Kopfzeile `X-Arasul-User` der Forward-Auth und
 * antwortet 401. Er hat seine eigene Anmeldung, und ein fremder
 * OIDC-Anbieter -- was Arasul nicht ist und ohne ein eigenes Vorhaben nicht
 * wird -- ist der einzige Weg, ihm einen Menschen von aussen zu nennen.
 * Bleibt: Arasul legt den Menschen im Dienst an und setzt dort dasselbe
 * Passwort. Das ist EINE ZWEITE PASSWORTABLAGE, sie steht in
 * `docs/features/FIRMENORDNER.md` mit Namen, und sie ist einseitig: das
 * Geraet schreibt, der Dienst antwortet.
 *
 * DAS KLARTEXTPASSWORT KOMMT HIER NUR DURCH, ES BLEIBT NICHT. Das Geraet
 * kennt es in genau den zwei Augenblicken, in denen es gesetzt wird (der
 * Administrator vergibt ein Startpasswort, der Mensch wechselt es) -- also
 * kostet die Spiegelung eine Anfrage mehr und keinen neuen Ort, an dem ein
 * Geheimnis liegt. In `firmenordner_nutzer` steht kein Passwort.
 *
 * DER DIENST DARF AUSFALLEN, DIE PLATTFORM NICHT. Jede Funktion hier wirft
 * bei einem Fehler des Dienstes -- aber der Aufrufer
 * (`ordnerVerwaltung.spiegle*`) faengt und vermerkt. Ein Mitarbeiter wird
 * angelegt, auch wenn der Firmenordner gerade neu startet oder gar nicht
 * laeuft; was fehlt, steht in `abgleich_offen` und wird nachgeholt.
 */

const logger = require('../../utils/logger');
const { UpstreamError } = require('../../utils/errors');
const { profilAn } = require('../../utils/bausteine');

/**
 * Ein Fehler des Dienstes, wie ihn jeder Weg hier wirft.
 *
 * Der Satz ist fuer den Menschen; `roh` traegt Methode, Weg, Status und den
 * Koerper der Antwort (siehe `anfrage`) fuer das Log und fuer `abgleich_offen`
 * -- nie fuer eine Antwort an den Klienten. 500 wie bis zum Auftrag
 * jet-fehlerklassen (M5), als hier ein schlichtes `Error` flog: der
 * Fehlerbehandler machte daraus 500 ohne Aussage. `dienstStatus` ist der
 * Status der Antwort, damit niemand ihn aus dem Text lesen muss.
 */
function dienstFehler(
  roh,
  { dienstStatus = null, satz = null, code = 'FIRMENORDNER_FEHLER' } = {}
) {
  return new UpstreamError(
    satz ||
      'Der Firmenordner hat eine Anfrage des Geräts abgelehnt. Die Einzelheiten stehen im Protokoll des Geräts.',
    { statusCode: 500, code, roh, dienstStatus }
  );
}

/** Der technische Text eines Fehlers fuer Log und `abgleich_offen`. */
function fehlerText(err) {
  return err?.roh || err?.message || String(err);
}

/** Ohne `FIRMENORDNER_INTERN` gibt es keinen Dienst, den man fragen koennte. */
function keinDienst() {
  return dienstFehler('FIRMENORDNER_INTERN fehlt', {
    satz: 'Auf diesem Gerät läuft kein Firmenordner.',
    code: 'FIRMENORDNER_AUS',
  });
}

/** Wie lange eine Anfrage an den Dienst hoechstens dauern darf. */
const ZEITGRENZE_MS = Number(process.env.FIRMENORDNER_ZEITGRENZE_MS || 10000);

/**
 * WEGWERFEN IST KEINE ANFRAGE WIE DIE ANDEREN, und deshalb hat es eine eigene
 * Zahl.
 *
 * Jeder andere Aufruf hier fragt oder traegt etwas ein -- ein Nutzer, eine
 * Einladung, ein Ordner --, und zehn Sekunden sind dafuer reichlich. Das
 * Wegwerfen eines Raums loescht dagegen jede Datei darin, und seine Dauer
 * haengt an ihrer Zahl: am 22.09.2026 am Orin gemessen (Nebeninstanz, 6.000
 * Dateien in zwanzig Ordnern) brauchte der Purge **11,4 s** -- also knapp
 * ueber der alten Grenze, und ein Arbeitsbaum ist schnell doppelt so gross.
 *
 * DAS WAR DER FEHLER VOM 22.09.2026, und er sah nicht nach einer Zeitgrenze
 * aus: das Backend schnitt nach zehn Sekunden ab, der Dienst raeumte
 * weiter zu Ende, und was hinterher dastand, war ein Raum ohne Dateien, eine
 * Zeile am Geraet, die ihn weiter fuehrte, und ein `500 grpc error` auf jeden
 * zweiten Versuch. Nachgestellt, beide Richtungen.
 *
 * 15 MINUTEN, UND NICHT „SO LANGE ES DAUERT". Bei gemessenen ~1,9 ms je Datei
 * reicht das fuer ein paar hunderttausend; was darueber hinausgeht, ist kein
 * Ordner mehr, den jemand aus Versehen wegwirft, und soll anschlagen. Die
 * Route setzt dieselbe Zahl noch einmal auf ihre Antwort (`res.setTimeout`) --
 * sonst schnitte das Sicherheitsnetz aus `index.js` nach 60 s ab, und die
 * Grenze hier waere eine Behauptung.
 */
const ZEITGRENZE_LOESCHEN_MS = Number(
  process.env.FIRMENORDNER_ZEITGRENZE_LOESCHEN_MS || 15 * 60 * 1000
);

/** Wo der Dienst im Docker-Netz liegt. */
function basisIntern() {
  const wert = (process.env.FIRMENORDNER_INTERN || '').trim();
  return wert ? wert.replace(/\/+$/, '') : null;
}

/**
 * Die Adresse, die ein MENSCH und sein Klient benutzen -- die, die im
 * Zertifikat steht und durch Traefik geht. Sie ist etwas anderes als
 * `basisIntern()`: das Backend spricht den Container direkt an, ein Klient
 * am Mac kommt von aussen.
 */
function basisAussen() {
  const wert = (process.env.FIRMENORDNER_ADRESSE || '').trim();
  return wert ? wert.replace(/\/+$/, '') : null;
}

/**
 * Ein Name, unter dem ein Rechner das Geraet erreicht hat -- oder `null`, wenn
 * er nicht im Zertifikat des Geraets steht.
 *
 * DAS ZERTIFIKAT ENTSCHEIDET, NICHT DIE ANFRAGE. Es traegt den Netznamen, ihn
 * mit `.local`, `localhost` und die Adressen des Geraets
 * (`scripts/security/geraete-zertifikat.sh`); ein Name ausserhalb davon --
 * ein MagicDNS-Name von Tailscale, eine oeffentliche Adresse hinter einer
 * Portweiterleitung -- waere eine Adresse, an der der Klient das Schloss
 * verweigert. Eine IP gilt deshalb nur aus den privaten Bereichen und dem von
 * Tailscale (100.64.0.0/10): das sind die, die das Zertifikat kennen kann.
 * Die eigene Domain (J71) hat ihr eigenes, oeffentliches Zertifikat.
 */
function nameImZertifikat(host) {
  const name = String(host || '')
    .trim()
    .toLowerCase()
    .replace(/:\d+$/, '')
    .replace(/\.$/, '');
  if (!name) {
    return null;
  }
  const netzname = (process.env.MDNS_NAME || 'arasul')
    .trim()
    .toLowerCase()
    .replace(/\.local$/, '');
  if (
    name === netzname ||
    name === `${netzname}.local` ||
    name === 'localhost' ||
    name === process.env.ARASUL_DOMAIN
  ) {
    return name;
  }
  const teile = name.split('.').map(Number);
  if (teile.length !== 4 || !/^[\d.]+$/.test(name) || teile.some(t => t > 255)) {
    return null;
  }
  const [a, b] = teile;
  const privat =
    a === 10 ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 100 && b >= 64 && b <= 127);
  return privat ? name : null;
}

/**
 * Die Adressen des Firmenordners, die dem Aufrufer genannt werden --
 * die erste ist die, die er nehmen soll.
 *
 * DER BEFUND (Generalprobe 27.09.2026): das Geraet nannte allein
 * `https://arasul:8443`, und `arasul` loeste am Mac nur ueber Tailscale
 * MagicDNS auf. Der DHCP-Name braucht einen Router, der ihn in seinen DNS
 * eintraegt, und nicht jeder tut das (`docs/ops/NETZNAME_UND_ZERTIFIKAT.md`).
 * Ein Rechner im Firmennetz ohne Tailscale kam also an den Firmenordner
 * nicht heran, obwohl er das Geraet selbst erreichte.
 *
 * DESHALB ZUERST DER NAME, UNTER DEM DER AUFRUFER GERADE HIER IST. Wer das
 * Dashboard oder die Schnittstelle unter `https://192.168.0.197` erreicht,
 * erreicht auch Port 8443 unter derselben Adresse -- das ist dieselbe
 * Traefik-Instanz, dasselbe Zertifikat (am Orin gemessen: `arasul`,
 * `arasul.local` und die LAN-IP antworten auf 8443 alle mit `207`). Danach
 * die eingestellte Adresse und danach der mDNS-Name, der ohne mitspielenden
 * Router aufloest. Doppelte fallen weg.
 *
 * Ohne Aufrufer (oder mit einem Namen ausserhalb des Zertifikats) steht die
 * eingestellte Adresse vorn -- das ist genau das Verhalten vor dem Auftrag.
 */
function adressenFuer(host) {
  const eingestellt = basisAussen();
  if (!eingestellt) {
    return [];
  }
  let url;
  try {
    url = new URL(eingestellt);
  } catch {
    return [eingestellt];
  }
  const mitName = name => {
    const neu = new URL(url.href);
    neu.hostname = name;
    return neu.href.replace(/\/+$/, '');
  };
  const netzname = (process.env.MDNS_NAME || 'arasul').trim().replace(/\.local$/, '');
  const aufrufer = nameImZertifikat(host);
  const liste = [
    ...(aufrufer && aufrufer !== 'localhost' ? [mitName(aufrufer)] : []),
    eingestellt,
    mitName(`${netzname}.local`),
  ];
  return [...new Set(liste)];
}

/**
 * Gibt es auf diesem Geraet einen Firmenordner?
 *
 * EINE FRAGE AN EINEN SCHALTER, NICHT AN ZWEI. Der Dienst faehrt hoch, wenn
 * `COMPOSE_PROFILES` ihn nennt -- also ist genau das die Frage. Ein zweiter
 * Schalter daneben („und ausserdem FIRMENORDNER_AN=true") waere ein Zustand,
 * in dem der Container laeuft und das Backend ihn nicht kennt, und den
 * bemerkt niemand: die Benutzer werden angelegt, nur eben nicht dort.
 *
 * `false` heisst: jede Spiegelung ist ein stilles Nichts statt eines
 * Fehlers -- kein Aufruf, kein Zeitablauf, kein Vermerk.
 */
function istAn() {
  return profilAn('firmenordner') && Boolean(basisIntern());
}

/**
 * Der Name des Dienst-Administrators -- fest, und KEIN Name eines Menschen.
 *
 * OPENCLOUD NENNT SEINEN ADMINISTRATOR `admin`, UND DAS LAESST SICH NICHT
 * EINSTELLEN (`services/idm/pkg/command/server.go`, 8.0.1: `Name: "admin"`
 * steht dort als Literal; einstellbar sind nur Kennung und Passwort). Der
 * Installer nennt den ersten Administrator des Geraets aber ebenfalls `admin`
 * -- also war genau der Mensch, mit dem ein Geraet eingerichtet wird, im
 * Dateidienst schon vergeben: sein Konto dort anzulegen endete mit 409 („a
 * user with that name already exists"), und `arasul.mjs sync` mit 401
 * (Kundendurchlauf 2, 25.09.2026, am Orin).
 *
 * DESHALB WIRD DER DIENST-ADMINISTRATOR UMBENANNT, UND NICHT DER MENSCH. Der
 * Mensch meldet sich am Dateidienst mit demselben Namen an wie am Geraet --
 * das CLI kennt nur einen (`benutzer` in `GET /api/firmenordner`), und ein
 * zweiter Name nur fuer den Firmenordner waere einer, den er sich merken
 * muss. Das Konto des Dienstes dagegen benutzt ausser diesem Backend niemand.
 * Die Graph-API benennt einen Nutzer um (`PATCH …/users/<id>` mit
 * `onPremisesSamAccountName`); die Rolle haengt an der Kennung
 * (`IDM_ADMIN_USER_ID`), also bleibt er Administrator. Am 26.09.2026 am Orin
 * an einem Wegwerf-Container gemessen: umbenannt 200, `admin` danach 401 fuer
 * den Dienst und frei, ein Mensch `admin` 201 mit WebDAV 207 und OHNE
 * Administratorrechte (einen Raum anlegen: 403), und nach einem Neustart
 * alles noch so -- das Anlegen des Administrators laeuft nur, wenn es die
 * Datenbank des Dienstes noch nicht gibt.
 *
 * `umbenennenWennNoetig` tut es beim ersten Kontakt, auf einem frischen Geraet
 * wie auf einem, das seinen Firmenordner schon hatte: ein und derselbe Weg.
 * Reserviert ist der Name auch am Geraet (`benutzerService.legeBenutzerAn`).
 */
const DIENST_ADMIN = 'arasul-dienst';
/** So heisst er, wie OpenCloud ihn anlegt. */
const ANFANGS_ADMIN = 'admin';

/**
 * Der Kopf fuer den Dienst-Administrator.
 *
 * BASIC UND NICHT OIDC, und das ist gemessen: der Dienst laeuft mit
 * `PROXY_ENABLE_BASIC_AUTH=true` (siehe `compose/compose.firmenordner.yaml`),
 * weil weder dieses Backend noch der Kommandozeilen-Klient am Rechner eines
 * Menschen ein Anmeldefenster oeffnen kann.
 */
function adminKopf(name = DIENST_ADMIN) {
  const wort = process.env.FIRMENORDNER_ADMIN_PASSWORT || '';
  return `Basic ${Buffer.from(`${name}:${wort}`).toString('base64')}`;
}

/** Laeuft gerade eine Umbenennung, warten alle anderen auf dieselbe. */
let umbenennung = null;

/**
 * Wie lange nach der Frage an `admin` niemand den Namen neu bekommen darf.
 *
 * DER DIENST HAELT EINEN NAMEN IM ZWISCHENSPEICHER, UND ZWAR DEN ALTEN. Am
 * 26.09.2026 am Orin gemessen, zweimal (einmal am Geraet, einmal an einem
 * Wegwerf-Container): wer sich nach der Umbenennung als der NEUE Mensch
 * `admin` anmeldet, mit SEINEM Passwort, bekommt rund zehn Sekunden lang das
 * Konto des Dienstes zurueck -- samt dessen Rolle. Die Anmeldung prueft das
 * Passwort richtig, die Zuordnung Name -> Konto kommt aber aus dem Speicher,
 * den die Frage `GET /me` als `admin` gerade gefuellt hat (bei 7 s noch das
 * alte Konto, bei 10 s das neue). Einmal im Leben eines Geraets, aber genau
 * dann meldet sich der Administrator ueber `arasul.mjs` an und gleicht ab.
 * Deshalb wartet die Umbenennung, bevor sie zurueckkehrt, und mit ihr jeder,
 * der den Namen gleich darauf anlegen wuerde. 20 s ist das Doppelte des
 * Gemessenen; eine Frage, an der man das Ende erkennen koennte, gibt es ohne
 * das Passwort des Menschen nicht.
 */
let wartenNachUmbenennenMs = 20000;

/**
 * Den Dienst-Administrator von `admin` auf `DIENST_ADMIN` umbenennen, falls er
 * noch so heisst. Gibt `true` zurueck, wenn umbenannt wurde.
 *
 * GEFRAGT WIRD NUR NACH EINEM 401, nicht vor jeder Anfrage: auf einem Geraet,
 * das einmal umgestellt ist, kostet das nichts mehr. Und der 401 ist genau die
 * Auskunft, die beide Faelle traegt -- ein frisch angelegter Dienst (er kennt
 * `DIENST_ADMIN` noch nicht) und ein zurueckgesetzter (`data/firmenordner`
 * geleert, waehrend das Backend lief).
 *
 * `admin` MIT DEM PASSWORT DES DIENSTES, und nur damit: ist `admin` schon ein
 * Mensch, passt dieses Passwort nicht, und es wird nichts angefasst.
 */
function umbenennenWennNoetig() {
  if (!umbenennung) {
    umbenennung = (async () => {
      const basis = basisIntern();
      const kopf = { Authorization: adminKopf(ANFANGS_ADMIN), Accept: 'application/json' };
      const gefragt = Date.now();
      const ich = await fetch(`${basis}/graph/v1.0/me`, {
        headers: kopf,
        signal: AbortSignal.timeout(ZEITGRENZE_MS),
      });
      if (ich.status === 401) {
        return false;
      }
      if (!ich.ok) {
        throw dienstFehler(`Firmenordner: GET /graph/v1.0/me antwortete ${ich.status}`, {
          dienstStatus: ich.status,
        });
      }
      const { id } = await ich.json();
      const weg = `/graph/v1.0/users/${encodeURIComponent(id)}`;
      const antwort = await fetch(`${basis}${weg}`, {
        method: 'PATCH',
        headers: { ...kopf, 'Content-Type': 'application/json' },
        body: JSON.stringify({ onPremisesSamAccountName: DIENST_ADMIN }),
        signal: AbortSignal.timeout(ZEITGRENZE_MS),
      });
      if (!antwort.ok) {
        throw dienstFehler(
          `Firmenordner: den Dienst-Administrator in ${DIENST_ADMIN} umbenennen ging nicht -- ` +
            `PATCH ${weg} antwortete ${antwort.status} ${(await antwort.text()).slice(0, 400)}`,
          { dienstStatus: antwort.status }
        );
      }
      logger.info(
        `Firmenordner: Dienst-Administrator von ${ANFANGS_ADMIN} in ${DIENST_ADMIN} umbenannt ` +
          `-- der Name ${ANFANGS_ADMIN} gehört jetzt dem Menschen am Gerät`
      );
      const rest = gefragt + wartenNachUmbenennenMs - Date.now();
      if (rest > 0) {
        await new Promise(fertig => {
          setTimeout(fertig, rest);
        });
      }
      return true;
    })().finally(() => {
      umbenennung = null;
    });
  }
  return umbenennung;
}

/**
 * `fetch` als Dienst-Administrator, mit EINER Wiederholung nach der
 * Umbenennung. Der Koerper ist eine Zeichenkette, also ein zweites Mal
 * sendbar.
 */
async function alsAdmin(adresse, init, grenze = ZEITGRENZE_MS) {
  const versuch = () =>
    fetch(adresse, {
      ...init,
      signal: AbortSignal.timeout(grenze),
      headers: { ...init.headers, Authorization: adminKopf() },
    });
  const antwort = await versuch();
  if (antwort.status !== 401 || !(await umbenennenWennNoetig())) {
    return antwort;
  }
  return versuch();
}

/**
 * Eine Anfrage an den Dienst.
 *
 * WIRFT MIT DEM KOERPER IM ROHTEXT (`err.roh`). Die Graph-API antwortet auf
 * einen abgelehnten Aufruf mit einer Begruendung, und die ist das Einzige,
 * was hinterher sagt, WARUM eine Einladung nicht ging (am 21.09.2026 war es
 * `Field validation for 'Roles' failed on the 'available_role' tag` -- genau
 * die Zeile, an der sich „nur erweitern" gezeigt hat). Ein Fehler ohne sie
 * waere eine Stelle weniger, an der man das naechste Mal nachsehen kann. Sie
 * steht im Log und in `abgleich_offen`; der Klient liest nur den Satz.
 */
async function anfrage(weg, { methode = 'GET', koerper = null } = {}) {
  const basis = basisIntern();
  if (!basis) {
    throw keinDienst();
  }
  const antwort = await alsAdmin(`${basis}${weg}`, {
    method: methode,
    headers: {
      Accept: 'application/json',
      ...(koerper ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(koerper ? { body: JSON.stringify(koerper) } : {}),
  });
  const text = await antwort.text();
  if (!antwort.ok) {
    throw dienstFehler(
      `Firmenordner: ${methode} ${weg} antwortete ${antwort.status} ${text.slice(0, 400)}`,
      { dienstStatus: antwort.status }
    );
  }
  if (!text) {
    return null;
  }
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Menschen
// ---------------------------------------------------------------------------

/**
 * Einen Menschen im Dienst anlegen. Gibt seine Kennung dort zurueck.
 *
 * `onPremisesSamAccountName` ist der Anmeldename -- genau der Name, mit dem
 * sich der Mensch am Geraet anmeldet. `displayName` steht daneben, weil der
 * Dienst ihn verlangt; ohne Anzeigenamen lehnt er ab.
 */
async function legeNutzerAn({ name, anzeige, email, passwort }) {
  const daten = await anfrage('/graph/v1.0/users', {
    methode: 'POST',
    koerper: {
      onPremisesSamAccountName: name,
      displayName: anzeige || name,
      // Der Dienst verlangt eine Adresse. Hat der Mensch keine am Geraet,
      // bekommt er eine, die nirgendwohin fuehrt -- `.invalid` ist dafuer
      // reserviert (RFC 2606), es gibt also keinen Fall, in dem eine Mail
      // dorthin doch ankommt.
      mail: email || `${name}@arasul.invalid`,
      passwordProfile: { password: passwort },
      accountEnabled: true,
    },
  });
  return { id: daten.id, name: daten.onPremisesSamAccountName || name };
}

/** Das Passwort eines Menschen im Dienst setzen. */
async function setzePasswort(dienstId, passwort) {
  await anfrage(`/graph/v1.0/users/${encodeURIComponent(dienstId)}`, {
    methode: 'PATCH',
    koerper: { passwordProfile: { password: passwort } },
  });
}

/**
 * Sperren oder wieder zulassen.
 *
 * SPERREN IST NICHT LOESCHEN, und beides gibt es aus demselben Grund wie am
 * Geraet (`benutzerService`): stillgelegt kommt der Mensch nicht mehr herein,
 * seine Dateien bleiben liegen; geloescht ist er weg.
 */
async function setzeAktiv(dienstId, aktiv) {
  await anfrage(`/graph/v1.0/users/${encodeURIComponent(dienstId)}`, {
    methode: 'PATCH',
    koerper: { accountEnabled: Boolean(aktiv) },
  });
}

/**
 * Einen Menschen aus dem Dienst entfernen.
 *
 * Ein 404 ist hier KEIN Fehler: „gibt es nicht" ist das Ziel dieses Aufrufs.
 * Ohne diese Zeile bliebe eine Zeile in `firmenordner_nutzer` fuer immer als
 * offen stehen, weil der Nachholversuch jedes Mal am selben 404 scheitert.
 */
async function loescheNutzer(dienstId) {
  try {
    await anfrage(`/graph/v1.0/users/${encodeURIComponent(dienstId)}`, { methode: 'DELETE' });
  } catch (err) {
    if (err.dienstStatus !== 404) {
      throw err;
    }
  }
}

// ---------------------------------------------------------------------------
// Raeume und Ordner
// ---------------------------------------------------------------------------

/**
 * Einen Raum anlegen -- im Geraetemodell ein Ordner der Ebene 1.
 *
 * Der NAME ist hier wichtiger als sonst: mit
 * `STORAGE_USERS_POSIX_GENERAL_SPACE_PATH_TEMPLATE=projects/{{.SpaceName}}`
 * wird er zum Ordnernamen auf der Platte des Geraets. Deshalb bekommt der
 * Dienst die KENNUNG als Namen und nicht den Anzeigenamen des Menschen --
 * Kleinbuchstaben und Bindestriche, sonst haette jeder Klient einen anderen
 * Pfad.
 */
async function legeRaumAn(kennung) {
  const daten = await anfrage('/graph/v1.0/drives', {
    methode: 'POST',
    koerper: {
      name: kennung,
      description: 'Arasul Firmenordner',
      quota: { total: GRENZE_VORGABE_BYTES },
    },
  });
  return daten.id;
}

// ---------------------------------------------------------------------------
// Groessengrenze je Raum (J33, 28.09.2026)
// ---------------------------------------------------------------------------

/**
 * DIE VORGABE FUER EINEN NEUEN RAUM: 100 GB, und sie steht HIER und nicht in
 * der Konfiguration des Dienstes.
 *
 * Bis zum 28.09.2026 bekam jeder Raum still die Vorgabe des Dienstes,
 * **1 GB** (`GRAPH_SPACES_DEFAULT_QUOTA`), und niemand am Geraet wusste es.
 * Ein gewachsener Ordner eines Kunden ist schnell groesser: am selben Tag
 * scheiterte ein Abgleich des Kits aus launchd mit „exceeds the quota for
 * the folder", weil zwei Datensaetze nicht mehr hineinpassten.
 *
 * WARUM 100 GB UND NICHT „OHNE GRENZE". Eine Grenze schuetzt das GERAET, nicht
 * den Ordner: ohne sie kann ein einziger Bereich, in den jemand aus Versehen
 * ein Festplattenabbild zieht, die Platte fuellen, und dann stehen Datenbank,
 * Sicherung und Modelle mit ihm -- das Gegenteil von fuenf Jahren ohne
 * Aufsicht. 100 GB tragen den gewachsenen Aktenbestand einer Kanzlei oder
 * eines Planungsbueros (typisch 10 bis 60 GB), und fuenf Bereiche damit
 * belegen auf dem Orin (1,8 TB) weniger als ein Drittel. Wer mehr braucht,
 * hebt die Grenze in der Verwaltung an oder nimmt sie weg; die Oberflaeche
 * und `GET /api/firmenordner` warnen, lange bevor sie erreicht ist.
 *
 * AM ANLEGEN UND NICHT IN DER COMPOSE-DATEI: die Umgebung des Dienstes
 * aendern hiesse, den Container des Firmenordners bei einem Deploy neu zu
 * erzeugen, und ein Raum, den das Backend anlegt, soll nicht davon abhaengen,
 * welche Vorgabe dort gerade steht. Bestehende Raeume behalten ihre Grenze --
 * sie gehoert dem Administrator, nicht dem Deploy.
 *
 * Dezimal wie der Dienst selbst: seine 1 GB sind 1.000.000.000 Bytes.
 */
const GRENZE_VORGABE_BYTES = 100 * 1000 * 1000 * 1000;

/**
 * Was der Dienst fuer „ohne Grenze" meldet: `total: 0`, und `remaining` ist
 * dann die groesste Zahl eines int64 (am Orin gemessen, 28.09.2026) -- in
 * JavaScript nicht einmal genau darstellbar und keine Auskunft ueber die
 * Platte.
 */
function grenzeAus(quota) {
  const total = Number(quota?.total);
  return Number.isFinite(total) && total > 0 ? total : null;
}

/**
 * Belegt und Grenze JEDES Raums, aus EINER Liste des Dienstes.
 *
 * Aus der Liste und nicht je Raum: eine Frage fuer alle, und
 * `GET /graph/v1.0/drives/<id>` antwortet auf einen gerade weggeworfenen
 * Raum `500` (siehe `raumSteht`). Geblaettert wird wie dort.
 *
 * Gibt eine `Map` von Raum-Kennung auf `{ belegt, grenze, zustand }` zurueck;
 * `grenze: null` heisst ohne Grenze. `zustand` ist das Wort des Dienstes
 * (`normal`, `nearing`, `critical`, `exceeded`) und steht nur fuer das Log
 * da -- die Schwelle, ab der das Geraet warnt, rechnet es selbst.
 */
async function groessen() {
  const ergebnis = new Map();
  let weg = '/graph/v1.0/drives';
  for (let seite = 0; weg && seite < 50; seite += 1) {
    const daten = await anfrage(weg);
    for (const raum of daten?.value || []) {
      if (raum?.driveType !== 'project' || !raum.quota) {
        continue;
      }
      ergebnis.set(raum.id, {
        belegt: Number(raum.quota.used) || 0,
        grenze: grenzeAus(raum.quota),
        zustand: raum.quota.state || null,
      });
    }
    weg = naechsteSeite(daten);
  }
  return ergebnis;
}

/**
 * Die Grenze eines Raums setzen, in Bytes; `null` nimmt sie weg.
 *
 * `PATCH` mit `quota.total`, und `0` heisst beim Dienst „ohne Grenze" -- am
 * 28.09.2026 am Orin gemessen, beide Richtungen: bei 2 MB wies er ein
 * `PUT` von 3 MB mit `507` ab, nach `total: 0` nahm er es an. Gibt zurueck,
 * was der Dienst DANACH meldet, nicht was hier verlangt wurde.
 */
async function setzeGrenze(raumId, bytes) {
  const daten = await anfrage(`/graph/v1.0/drives/${pfadTeil(raumId)}`, {
    methode: 'PATCH',
    koerper: { quota: { total: bytes === null ? 0 : bytes } },
  });
  return {
    belegt: Number(daten?.quota?.used) || 0,
    grenze: grenzeAus(daten?.quota),
  };
}

/**
 * Einen Ordner in einem Raum anlegen (Ebene 2).
 *
 * UEBER WEBDAV UND NICHT UEBER DIE GRAPH-API, und das ist gemessen:
 * `POST /graph/v1.0/drives/<raum>/root/children` antwortet 404 -- den Weg aus
 * Microsofts Graph gibt es hier nicht. `MKCOL` auf `/dav/spaces/<raum>/<pfad>`
 * antwortet 201, und der Ordner liegt danach als echter Ordner auf der Platte
 * (am 22.09.2026 am Orin nachgesehen).
 *
 * `405 Method Not Allowed` heisst „gibt es schon" und ist hier kein Fehler:
 * `holeNach()` legt einen Ordner nach, von dem es nicht weiss, ob er da ist.
 */
async function legeOrdnerAn(raumId, kennung) {
  await davAnfrage('MKCOL', `/dav/spaces/${pfadTeil(raumId)}/${pfadTeil(kennung)}`, [405]);
}

/**
 * Einen Raum wegwerfen -- im Geraetemodell ein Ordner der Ebene 1 samt allem
 * darin.
 *
 * ZWEI AUFRUFE, UND BEIDE IMMER. Das erste `DELETE` antwortet `204` und sieht
 * damit aus wie Erfolg -- der Raum steht danach aber mit
 * `root.deleted.state = "trashed"` weiter in der Liste, und seine Dateien
 * liegen unveraendert auf der Platte. Erst ein zweites `DELETE` mit
 * `Purge: T` nimmt ihn wirklich weg. Am 22.09.2026 am Orin nachgemessen,
 * beide Richtungen: nach dem ersten Aufruf lag `projects/projekte` noch da,
 * nach dem zweiten war der Ordner weg.
 *
 * DAS IST DIE GEFAEHRLICHE SORTE FEHLER, und deshalb steht sie hier so
 * ausfuehrlich: ein `204` auf einen Loeschbefehl liest sich als „erledigt",
 * und wer nicht auf der Platte nachsieht, merkt jahrelang nichts.
 *
 * Ein `404` ist kein Fehler: „gibt es nicht" ist das Ziel.
 *
 * UND AM ENDE WIRD NACHGESEHEN, NICHT GEGLAUBT. Ein Raum mit tausenden
 * Dateien braucht dafuer Sekunden bis Minuten, und in dieser Zeit kann
 * zwischen hier und dem Dienst alles Moegliche schiefgehen -- am 22.09.2026
 * war es die eigene Zeitgrenze, danach ein `500 grpc error` auf den zweiten
 * Versuch. Die einzige Frage, die zaehlt, ist trotzdem eine andere: steht der
 * Raum noch in der Liste des Dienstes? Steht er nicht, ist er weg, und was
 * die Antwort dazu sagte, ist eine Fussnote fuer das Protokoll. Steht er
 * noch, fliegt der Fehler weiter und die Zeile am Geraet bleibt.
 *
 * Das ist derselbe Satz wie oben, eine Stufe spaeter: ein Statuscode ist
 * keine Auskunft ueber die Platte.
 */
async function loescheRaum(raumId) {
  const weg = `/graph/v1.0/drives/${pfadTeil(raumId)}`;
  try {
    await davAnfrage('DELETE', weg, [404], {}, ZEITGRENZE_LOESCHEN_MS);
    await davAnfrage('DELETE', weg, [404], { Purge: 'T' }, ZEITGRENZE_LOESCHEN_MS);
  } catch (err) {
    if (await raumSteht(raumId)) {
      throw err;
    }
    logger.warn(
      `Firmenordner: das Wegwerfen von ${raumId} meldete „${fehlerText(err)}" -- ` +
        'der Raum steht aber nicht mehr in der Liste des Dienstes, ist also weg.'
    );
  }
}

/**
 * Steht dieser Raum noch in der Liste des Dienstes?
 *
 * UEBER DIE LISTE UND NICHT UEBER DEN EINZELNEN RAUM, und das ist gemessen:
 * `GET /graph/v1.0/drives/<weggeworfener raum>` antwortet `500 grpc error`
 * und nicht `404` -- aus dieser Antwort laesst sich „gibt es nicht" nicht von
 * „ging gerade schief" unterscheiden. Die Liste antwortet auf beide Fragen
 * dasselbe: er ist darin oder er ist es nicht.
 *
 * Kommt die Liste selbst nicht, ist das ein `true`: wer nicht nachsehen
 * konnte, behauptet nicht, es sei weg.
 *
 * UND SIE WIRD BIS ZUM ENDE GELESEN. Die Graph-API darf ihre Antwort in
 * Seiten schneiden (`@odata.nextLink`); wer nur die erste liest, haelt auf
 * einem Geraet mit vielen Raeumen einen Raum fuer weggeworfen, der auf Seite
 * zwei steht -- und wirft die letzte Zeile weg, die ihn noch kennt. Das ist
 * genau die Sorte Leiche aus dem Auftrag `app-leiche`, also wird hier
 * geblaettert, solange der Dienst eine naechste Seite nennt.
 */
async function raumSteht(raumId) {
  try {
    let weg = '/graph/v1.0/drives';
    // Eine Schranke, damit ein Dienst, der immer dieselbe Seite nennt, dieses
    // Backend nicht im Kreis laufen laesst.
    for (let seite = 0; weg && seite < 50; seite += 1) {
      const daten = await anfrage(weg);
      if ((daten?.value || []).some(raum => raum?.id === raumId)) {
        return true;
      }
      weg = naechsteSeite(daten);
    }
    return false;
  } catch (err) {
    logger.warn(`Firmenordner: die Liste der Räume kam nicht (${fehlerText(err)})`);
    return true;
  }
}

/**
 * Der Weg zur naechsten Seite, relativ zum Dienst -- oder `null`.
 *
 * `@odata.nextLink` ist eine ganze Adresse; `anfrage()` will einen Weg. Zeigt
 * sie woandershin als zu diesem Dienst, wird ihr nicht gefolgt: eine Liste,
 * die auf einen fremden Rechner verweist, ist keine Antwort auf unsere Frage.
 */
function naechsteSeite(daten) {
  const link = daten?.['@odata.nextLink'];
  if (!link) {
    return null;
  }
  if (link.startsWith('/')) {
    return link;
  }
  const basis = basisIntern();
  return basis && link.startsWith(`${basis}/`) ? link.slice(basis.length) : null;
}

/**
 * Ein Aufruf, der keine JSON-Antwort erwartet: WebDAV-Methoden und die
 * Loeschwege. `erlaubt` nennt die Fehlercodes, die hier eine ANTWORT sind und
 * kein Fehler -- `404` bei „weg damit", `405` bei „gibt es schon".
 *
 * Eine eigene Funktion neben `anfrage`, weil sie eine andere Frage stellt:
 * `anfrage` will einen Koerper und gibt ihn zurueck, diese will nur wissen,
 * ob es geklappt hat.
 */
async function davAnfrage(methode, weg, erlaubt = [], kopfzeilen = {}, grenze = ZEITGRENZE_MS) {
  const basis = basisIntern();
  if (!basis) {
    throw keinDienst();
  }
  const antwort = await alsAdmin(
    `${basis}${weg}`,
    { method: methode, headers: kopfzeilen },
    grenze
  );
  if (!antwort.ok && !erlaubt.includes(antwort.status)) {
    throw dienstFehler(
      `Firmenordner: ${methode} ${weg} antwortete ${antwort.status} ` +
        `${(await antwort.text()).slice(0, 400)}`,
      { dienstStatus: antwort.status }
    );
  }
  return antwort;
}

/**
 * Ein Stueck Pfad, wie es in eine Adresse gehoert.
 *
 * `encodeURIComponent` und nicht `encodeURI`: eine Raumkennung traegt ein
 * `$` und ein `!` (`9eb604df-…$2c2c511d-…!155b8d0e-…`), und ein Ordnername
 * darf alles enthalten, was ein Dateisystem hergibt. `/` gehoert dabei NICHT
 * dazu -- ein Weg mit mehreren Teilen wird Teil fuer Teil zusammengesetzt.
 */
function pfadTeil(wert) {
  return encodeURIComponent(String(wert));
}

/**
 * Einen Ordner in einem Raum wegwerfen (Ebene 2).
 *
 * Auch hier ueber WebDAV: `DELETE` auf den Graph-Weg des Elements antwortet
 * `405` (gemessen). `404` heisst „gibt es nicht" und ist das Ziel.
 *
 * ZWEI SCHRITTE, AUS DEMSELBEN GRUND WIE BEIM RAUM. Ein `DELETE` ueber WebDAV
 * ist kein Wegwerfen, sondern ein Verschieben: der Ordner liegt danach unter
 * `<raum>/.Trash/files/<kennung>.trashitem/` und jede Datei darin ist noch da
 * (am 22.09.2026 am Orin nachgesehen, beide Richtungen). Die Route verspricht
 * „samt allem, was darin liegt"; ein Papierkorb, den niemand leert, ist genau
 * das Gegenteil -- die naechtliche Sicherung traegt ihn Nacht fuer Nacht mit,
 * und auf der Platte steht ein Ordner, den am Geraet keine Zeile mehr nennt.
 */
async function loescheOrdner(raumId, pfad) {
  await davAnfrage(
    'DELETE',
    `/dav/spaces/${pfadTeil(raumId)}/${pfadTeil(pfad)}`,
    [404],
    {},
    ZEITGRENZE_LOESCHEN_MS
  );
  await leerePapierkorb(raumId, pfad);
}

/**
 * Den einen Eintrag aus dem Papierkorb des Raums nehmen, der gerade
 * hineingefallen ist.
 *
 * NUR DEN EINEN, und nicht den Papierkorb. Darin liegt auch, was ein Mensch
 * geloescht hat und morgen zurueckholen will -- den Papierkorb ganz zu leeren
 * waere ein zweites Wegwerfen, das niemand bestellt hat.
 *
 * Gefunden wird er ueber `oc:trashbin-original-location`: das ist der Weg, an
 * dem er lag, und bei einem Ordner der Ebene 2 ist das genau seine Kennung.
 * Die Kennung IM PAPIERKORB ist eine andere (eine UUID), sie steht im `href`.
 *
 * GELESEN WIRD MIT EINEM MUSTER UND NICHT MIT EINEM XML-BAUM, und das ist
 * eine Abwaegung: eine XML-Bibliothek waere eine neue Abhaengigkeit des
 * Backends fuer vier Zeilen Antwort eines Dienstes, dessen Form wir kennen
 * und messen. Was das Muster nicht findet, wird nicht geloescht -- der Fehler
 * dieser Richtung ist ein Ordner, der im Papierkorb liegen bleibt, und nicht
 * einer, der faelschlich verschwindet.
 */
async function leerePapierkorb(raumId, pfad) {
  const wurzel = `/dav/spaces/trash-bin/${pfadTeil(raumId)}`;
  const antwort = await davAnfrage(
    'PROPFIND',
    wurzel,
    [404],
    { Depth: '1' },
    ZEITGRENZE_LOESCHEN_MS
  );
  if (antwort.status === 404) {
    return;
  }
  for (const eintrag of papierkorbEintraege(await antwort.text())) {
    if (eintrag.ort === pfad) {
      await davAnfrage(
        'DELETE',
        `${wurzel}/${pfadTeil(eintrag.id)}`,
        [404],
        {},
        ZEITGRENZE_LOESCHEN_MS
      );
    }
  }
}

/**
 * Die Eintraege einer Papierkorb-Antwort: ihre Kennung, wo sie herkamen, und
 * seit dem Auftrag papierkorb-und-adresse-des-firmenordners (27.09.2026, J34)
 * auch Name, Zeitpunkt, Groesse und ob es ein Ordner war -- fuer die
 * Verwaltung, die sie einem Menschen zeigt.
 *
 * Die Form ist am Orin gemessen (27.09.2026, OpenCloud 8.0.1, PROPFIND ohne
 * Koerper): `oc:trashbin-original-filename`, `…-original-location`,
 * `…-delete-timestamp` (Sekunden), `d:getcontentlength` bei einer Datei,
 * `d:collection` in `d:resourcetype` bei einem Ordner -- dessen `oc:size` ist
 * 4096 und damit die Groesse des Eintrags, nicht seines Inhalts; sie wird
 * deshalb nicht genannt. Die erste Antwort ist der Papierkorb selbst, mit
 * leerem Ort, und faellt weg.
 */
function papierkorbEintraege(xml) {
  const eintraege = [];
  const feld = (block, name) =>
    block.match(new RegExp(`<[a-z0-9]*:?${name}[^>]*>([^<]*)<`, 'i'))?.[1];
  // Der Namensraum-Vorsatz wird nicht festgenagelt (`d:response`): er ist die
  // Wahl des Servers und keine Zusage.
  for (const block of String(xml)
    .split(/<[a-z0-9]*:?response[\s>]/i)
    .slice(1)) {
    const weg = feld(block, 'href');
    const ort = feld(block, 'trashbin-original-location');
    if (!weg || !ort) {
      continue;
    }
    const id = weg.replace(/\/+$/, '').split('/').pop();
    const sekunden = Number(feld(block, 'trashbin-delete-timestamp'));
    const ordner = /<[a-z0-9]*:?collection\s*\/?>/i.test(block);
    const laenge = feld(block, 'getcontentlength');
    eintraege.push({
      id: sicherEntschluesseln(id),
      ort: sicherEntschluesseln(ort),
      name: sicherEntschluesseln(feld(block, 'trashbin-original-filename') || ort.split('/').pop()),
      geloescht_am:
        Number.isFinite(sekunden) && sekunden > 0 ? new Date(sekunden * 1000).toISOString() : null,
      ordner,
      groesse: !ordner && laenge !== undefined && laenge !== '' ? Number(laenge) : null,
    });
  }
  return eintraege;
}

/** Der Weg zum Papierkorb eines Raums, fuer WebDAV. */
function papierkorbWeg(raumId) {
  return `/dav/spaces/trash-bin/${pfadTeil(raumId)}`;
}

/**
 * Was im Papierkorb eines Raums liegt.
 *
 * NUR DAS KONTO DES GERAETS SIEHT IHN GANZ. Ein Mensch mit „schreiben" ist im
 * Raum Editor, und ein Editor darf den Papierkorb weder leeren noch einzelne
 * Eintraege endgueltig loeschen (Generalprobe 27.09.2026: 38-mal `403
 * Permission denied to delete`); ein Leser sieht ihn gar nicht (`207` ohne
 * Eintraege). Der Raum gehoert dem Konto, das ihn angelegt hat -- also diesem
 * Backend --, und deshalb laeuft der Papierkorb ueber diesen Weg und nicht
 * ueber den Menschen.
 *
 * Ein `404` ist ein leerer Papierkorb: einen Raum, den es im Dienst nicht
 * (mehr) gibt, hat auch keinen.
 */
async function papierkorb(raumId) {
  const antwort = await davAnfrage('PROPFIND', papierkorbWeg(raumId), [404], { Depth: '1' });
  if (antwort.status === 404) {
    return [];
  }
  return papierkorbEintraege(await antwort.text());
}

/**
 * Den ganzen Papierkorb eines Raums leeren -- endgueltig.
 *
 * EIN AUFRUF AUF DEN PAPIERKORB SELBST, nicht einer je Eintrag. Am 27.09.2026
 * am Orin gemessen: `DELETE` auf `/dav/spaces/trash-bin/<raum>` antwortet
 * `204`, danach ist das `PROPFIND` leer und `.Trash/files` und `.Trash/info`
 * auf der Platte auch. Eintrag fuer Eintrag waere bei den 116 Eintraegen der
 * Generalprobe 116 Anfragen gewesen, und dazwischen koennte jemand etwas
 * Neues hineinwerfen, das dann stehen bliebe oder nicht, je nach Reihenfolge.
 *
 * UND DANACH WIRD NACHGESEHEN, NICHT GEGLAUBT -- derselbe Satz wie bei
 * `loescheRaum`: ein Statuscode ist keine Auskunft ueber die Platte. Die
 * Zeitgrenze ist die des Wegwerfens, denn die Dauer haengt auch hier an der
 * Zahl der Dateien (am Orin lagen 700 MB darin).
 */
async function leereGanzenPapierkorb(raumId) {
  await davAnfrage('DELETE', papierkorbWeg(raumId), [404], {}, ZEITGRENZE_LOESCHEN_MS);
  return papierkorb(raumId);
}

/**
 * Einen einzelnen Eintrag endgueltig aus dem Papierkorb nehmen. `false`, wenn
 * es ihn nicht (mehr) gibt.
 */
async function entferneAusPapierkorb(raumId, eintragId) {
  const antwort = await davAnfrage(
    'DELETE',
    `${papierkorbWeg(raumId)}/${pfadTeil(eintragId)}`,
    [404],
    {},
    ZEITGRENZE_LOESCHEN_MS
  );
  return antwort.status !== 404;
}

/**
 * Einen Eintrag an die Stelle zurueckholen, an der er lag.
 *
 * `MOVE` VOM PAPIERKORB AN DEN ALTEN ORT, mit `Overwrite: F`: am 27.09.2026 am
 * Orin gemessen, `201` und die Datei liegt wieder da. Ueberschrieben wird
 * nichts -- liegt an der Stelle inzwischen etwas anderes, ist das eine Frage
 * an den Menschen und keine, die dieses Backend fuer ihn beantwortet.
 *
 * Gibt zurueck, was geschah: `wiederhergestellt`, `fehlt` (den Eintrag gibt
 * es nicht mehr), `besetzt` (am alten Ort liegt etwas) oder `eltern_fehlt`
 * (der Ordner darueber ist selbst weg -- WebDAV sagt dazu `409`).
 */
async function stelleWiederHer(raumId, eintragId, ort) {
  const teile = String(ort).split('/').filter(Boolean).map(pfadTeil).join('/');
  const antwort = await davAnfrage(
    'MOVE',
    `${papierkorbWeg(raumId)}/${pfadTeil(eintragId)}`,
    [404, 409, 412],
    {
      Destination: `${basisIntern()}/dav/spaces/${pfadTeil(raumId)}/${teile}`,
      Overwrite: 'F',
    },
    ZEITGRENZE_LOESCHEN_MS
  );
  if (antwort.status === 404) {
    return 'fehlt';
  }
  if (antwort.status === 412) {
    return 'besetzt';
  }
  if (antwort.status === 409) {
    return 'eltern_fehlt';
  }
  return 'wiederhergestellt';
}

/** `%20` zurueck zu einem Leerzeichen -- und ein einzelnes `%` bleibt, was es ist. */
function sicherEntschluesseln(wert) {
  try {
    return decodeURIComponent(wert);
  } catch {
    return wert;
  }
}

/** Die Kennung eines Ordners im Raum, ueber seinen Weg. */
async function ordnerKennung(raumId, pfad) {
  const daten = await anfrage(
    `/graph/v1.0/drives/${encodeURIComponent(raumId)}/root:/${encodeURI(pfad)}`
  );
  return daten.id;
}

/**
 * Die Kennung der Rolle, die der Dienst fuer ein Recht des Geraets kennt --
 * UND FUER DIE EBENE, auf der es gelten soll.
 *
 * ZWEI RECHTE MAL ZWEI EBENEN, UND KEINE STUFE „KEINE". Letztere gibt es im
 * Dienst nicht -- die Rolle „Denied" aus seiner Abstammung lehnt die Graph-API
 * ab (`Field validation for 'Roles' failed on the 'available_role' tag`,
 * gemessen am 21.09.2026). Genau deshalb ist ein Ordner ohne Recht hier eine
 * ABWESENHEIT und keine Zeile, und genau deshalb ist Ebene 1 ein Raum: wer
 * nicht Mitglied ist, sieht ihn nicht.
 *
 * DIE EBENE GEHOERT DAZU, und das ist der Fund vom 22.09.2026 am Orin: der
 * Dienst fuehrt „Can view" ZWEIMAL und „Can edit" DREIMAL, mit demselben
 * Anzeigenamen und verschiedenen Kennungen. Was sie unterscheidet, steht in
 * der Bedingung ihrer Berechtigungen:
 *
 *     Can view  exists @Resource.Root      -> ein ganzer Raum   (Ebene 1)
 *     Can view  exists @Resource.Folder    -> ein Ordner darin  (Ebene 2)
 *     Can edit  exists @Resource.Root      -> ein ganzer Raum
 *     Can edit  exists @Resource.Folder    -> ein Ordner darin
 *     Can edit  exists @Resource.File      -> eine einzelne Datei (nie hier)
 *
 * Die erste passende zu nehmen waere also eine Wette darauf, in welcher
 * Reihenfolge der Dienst sie aufzaehlt -- und die Wette waere schon beim
 * ersten Lauf verloren gewesen: dort stand die Ordner-Rolle vor der
 * Raum-Rolle.
 *
 * DIE KENNUNGEN STEHEN NICHT IM CODE, sondern werden geholt. Eine UUID einer
 * eingebauten Rolle ist die Sorte Wert, die so lange stimmt, bis der Dienst
 * eine Fassung weiter ist -- und dann sagt niemand Bescheid, die Einladung
 * wird nur abgelehnt. Findet sich keine passende, ist das ein Fehler mit Satz
 * und keine stille Einladung mit der falschen Rolle.
 *
 * `v1beta1` UND NICHT `v1.0`: der Weg unter `v1.0` antwortet 404 (gemessen).
 */
const ROLLENNAMEN = {
  lesen: ['can view', 'viewer'],
  schreiben: ['can edit', 'editor'],
};

/** Welche Bedingung eine Rolle tragen muss, damit sie fuer diese Ebene gilt. */
const EBENENMARKE = { raum: '@resource.root', ordner: '@resource.folder' };

let rollenZwischenspeicher = null;
async function rolleFuer(recht, ebene) {
  if (!rollenZwischenspeicher) {
    const daten = await anfrage('/graph/v1beta1/roleManagement/permissions/roleDefinitions');
    const liste = Array.isArray(daten) ? daten : daten?.value || [];
    const gefunden = {};
    for (const rolle of liste) {
      const name = String(rolle.displayName || '').toLowerCase();
      const bedingungen = (rolle.rolePermissions || [])
        .map(p => String(p.condition || '').toLowerCase())
        .join(' ');
      for (const [wasNennen, namen] of Object.entries(ROLLENNAMEN)) {
        if (!namen.includes(name)) {
          continue;
        }
        for (const [wo, marke] of Object.entries(EBENENMARKE)) {
          // `@Resource.Root` steht nie in derselben Rolle wie
          // `@Resource.Folder` -- der Dienst trennt sie. Eine Rolle, die
          // beides naennte, waere hier zweimal eingetragen, und das waere
          // richtig: sie gilt dann auch fuer beides.
          if (bedingungen.includes(marke)) {
            gefunden[`${wasNennen}:${wo}`] ??= rolle.id;
          }
        }
      }
    }
    rollenZwischenspeicher = gefunden;
  }
  const id = rollenZwischenspeicher[`${recht}:${ebene}`];
  if (!id) {
    throw dienstFehler(
      `Der Firmenordner nennt keine Rolle für „${recht}" auf einem ${ebene}. ` +
        `Bekannt sind: ${Object.keys(rollenZwischenspeicher).join(', ') || '(keine)'}`,
      { satz: `Der Firmenordner nennt keine Rolle für „${recht}" auf einem ${ebene}.` }
    );
  }
  return id;
}

/**
 * Einen Menschen auf einen Raum oder einen Ordner darin einladen.
 *
 * `ordnerId` leer heisst: der ganze Raum (Ebene 1). Sonst der Ordner darin
 * (Ebene 2). Das ist die eine Stelle, an der die zwei Ebenen des Geraets
 * wirklich verschiedene Dinge im Dienst sind.
 */
async function ladeEin({ raumId, ordnerId, dienstNutzerId, recht }) {
  const ziel = ordnerId
    ? `/graph/v1beta1/drives/${encodeURIComponent(raumId)}/items/${encodeURIComponent(ordnerId)}/invite`
    : `/graph/v1beta1/drives/${encodeURIComponent(raumId)}/root/invite`;
  await anfrage(ziel, {
    methode: 'POST',
    koerper: {
      recipients: [{ objectId: dienstNutzerId, '@libre.graph.recipient.type': 'user' }],
      roles: [await rolleFuer(recht, ordnerId ? 'ordner' : 'raum')],
    },
  });
}

/**
 * Eine Einladung wieder wegnehmen.
 *
 * DAS IST KEIN ENTZIEHEN NACH UNTEN. Es nimmt genau das Recht zurueck, das
 * hier vergeben wurde -- wer auf dem Raum darueber eins hat, behaelt es. Die
 * Regel des Zielbildes („nie unterhalb wieder entzogen") ist damit gewahrt,
 * und sie wird eine Ebene hoeher durchgesetzt (`ordnerVerwaltung.gibRecht`).
 */
async function nimmEinladungZurueck({ raumId, ordnerId, dienstNutzerId }) {
  const wurzel = ordnerId
    ? `/graph/v1beta1/drives/${encodeURIComponent(raumId)}/items/${encodeURIComponent(ordnerId)}`
    : `/graph/v1beta1/drives/${encodeURIComponent(raumId)}/root`;
  const daten = await anfrage(`${wurzel}/permissions`);
  const liste = daten?.value || [];
  for (const recht of liste) {
    if (recht?.grantedToV2?.user?.id === dienstNutzerId) {
      await anfrage(`${wurzel}/permissions/${encodeURIComponent(recht.id)}`, {
        methode: 'DELETE',
      });
    }
  }
}

/**
 * Wer in einem Raum Mitglied ist -- als Liste der Berechtigungen an seiner
 * Wurzel.
 *
 * FUER DIE WURZEL DES FIRMENORDNERS (Auftrag firmenordner-rechte-im-frontend,
 * 22.09.2026): dort steht kein Mensch in `firmenordner_rechte`, jeder aktive
 * Mensch liest, jeder Administrator schreibt. Was der Dienst davon schon
 * weiss, sagt nur er selbst -- und wer das nicht fragt, laedt bei jedem
 * Abgleich jeden Menschen noch einmal ein.
 *
 * Gibt je Berechtigung die Kennung des Menschen im Dienst und die Rollen
 * zurueck; Berechtigungen ohne Menschen (Links, Gruppen) fallen weg.
 */
async function mitglieder(raumId) {
  const daten = await anfrage(
    `/graph/v1beta1/drives/${encodeURIComponent(raumId)}/root/permissions`
  );
  return (daten?.value || [])
    .filter(recht => recht?.grantedToV2?.user?.id)
    .map(recht => ({
      permissionId: recht.id,
      dienstNutzerId: recht.grantedToV2.user.id,
      rollen: Array.isArray(recht.roles) ? recht.roles : [],
    }));
}

/** Eine einzelne Berechtigung an der Wurzel eines Raums wegnehmen. */
async function entferneMitglied(raumId, permissionId) {
  await anfrage(
    `/graph/v1beta1/drives/${encodeURIComponent(raumId)}/root/permissions/${encodeURIComponent(permissionId)}`,
    { methode: 'DELETE' }
  );
}

/**
 * Wer zuletzt wann etwas geaendert hat -- aus dem Aenderungsprotokoll des
 * Dienstes.
 *
 * DER DIENST WEISS ES, DAS GERAET NICHT. Auf der Platte gehoert jede Datei
 * dem Konto des Geraets (uid 1000, `posix`); wer sie hochgeladen hat, steht
 * nirgends im Dateisystem. Der Dienst fuehrt dagegen je Element ein
 * Protokoll (`activitylog`), und die Graph-Erweiterung
 * `org.libregraph/activities` gibt es heraus -- am 22.09.2026 am Orin
 * gemessen: nach einem `PUT` eines Menschen steht dort binnen Sekunden
 * `{user} added {resource} to {folder}` mit seinem Anzeigenamen und der
 * Zeit. Ein `PROPFIND` dagegen nennt nur `getlastmodified` und den
 * EIGENTUEMER des Raums, nie den, der geschrieben hat.
 *
 * `kql=itemid:<kennung>` -- fuer einen Raum die Kennung des Raums, fuer einen
 * Ordner darin die Kennung des Ordners. Die Antwort ist eine Vorlage mit
 * Platzhaltern (`{user}`, `{resource}`, `{folder}`, `{space}`, `{sharee}`)
 * und ihren Werten; hier wird sie zu einem Satz aufgeloest, damit die
 * Oberflaeche nichts von dieser Form wissen muss.
 *
 * Neueste zuerst, hoechstens `grenze` Eintraege.
 *
 * DIE ABFRAGE WIRD ENGER GESTELLT, NICHT DIE GRENZE DES DIENSTES GEHOBEN.
 * Am 01.10.2026 antwortete der Dienst bei `firma` mit 500 ("trying to send
 * message larger than max (5099597 vs. 4194304)"): rund 9 600 Knoten in
 * `locks/` stehen im Protokoll, und `activitylog` holt zu ALLEN passenden
 * Eintraegen die Ereignisse in EINER gRPC-Nachricht (Quelltext von
 * `services/activitylog/pkg/service/http/service.go`). Ein `limit:` allein
 * hilft nicht -- er wird erst NACH dem Holen angewendet. Was vor dem Holen
 * greift, ist ein Zeitfenster (`mtime>=<Datum>`, ein Vorfilter auf die
 * Zeit des Eintrags). Am Orin gemessen (`firma`): ab dem 28.09. 1 888
 * Eintraege (200), ab dem 26.09. 500. Also von eng nach weit: ein Tag, drei,
 * sieben, ... und weiter, bis genug beisammen sind. Scheitert ein weiteres
 * Fenster, gilt, was das engere schon brachte; scheitert schon das erste,
 * ist es ein Fehler. Die Grenze der Nachricht per Einstellung zu heben haette
 * das Problem nur auf den naechsten, groesseren Ordner verschoben.
 */
/**
 * Der Dienst liefert je Eintrag einen englischen Satz mit Platzhaltern und
 * deren Werte (`template.message`, `template.variables`) -- strukturiert ist
 * nur das; eine Art oder ein Ziel als eigenes Feld gibt es nicht (am
 * 01.10.2026 gegen die Antwort gelesen: `id`, `times`, `template`). Also
 * werden die bekannten Saetze des Dienstes hier in Kundensprache gesetzt;
 * was wir nicht kennen, wird zu einem neutralen Satz, nie zu englischem Text.
 * Ein Konto, das es nicht mehr gibt, heisst beim Dienst `DeletedUser`.
 */
const GELOESCHTES_KONTO = 'ein gelöschtes Konto';
const KONTO_VOR_NEUINSTALLATION = 'ein Konto vor der Neuinstallation';
const KONTO_UNBEKANNT = 'ein Konto, das sich nicht zuordnen lässt';

/**
 * DER DIENST LOEST DEN NAMEN BEIM LESEN AUF, NICHT BEIM SCHREIBEN, und er
 * irrt dabei: am 02.10.2026 am Orin gelesen, trugen 390 Eintraege vom
 * 26.09.2026 die Kennung des bestehenden Kontos `admin` und trotzdem den
 * Namen `DeletedUser`. Die Kennung stimmt also, der Name nicht. Deshalb gilt
 * zuerst, was das Geraet selbst weiss: `namen` ordnet Kennungen im Dienst
 * (`firmenordner_nutzer.dienst_id`) dem Anmeldenamen zu. Erst wenn die
 * Kennung dort fehlt, zaehlt die Angabe des Dienstes: `DeletedUser` heisst
 * weiter „ein gelöschtes Konto"; kein Name und keine bekannte Kennung ist ein
 * Konto, das es vor einer Neuinstallation gab (die Kennung wurde mit dem
 * Dienst neu vergeben).
 */
function aenderungName(wert, namen) {
  if (!wert || typeof wert !== 'object') {
    return null;
  }
  const eigener = wert.id && namen ? namen.get(wert.id) : null;
  if (eigener) {
    return eigener;
  }
  const name = wert.displayName || wert.name || null;
  if (name === 'DeletedUser') {
    // Ohne Kennung ist nicht zu sagen, ob es das Konto je gab: Mitglieder-
    // eintraege tragen `DeletedUser` und keine Kennung, auch fuer bestehende.
    return wert.id ? GELOESCHTES_KONTO : KONTO_UNBEKANNT;
  }
  return name || null;
}

function aenderungWer(user, namen) {
  return aenderungName(user, namen) || (user?.id ? KONTO_VOR_NEUINSTALLATION : null);
}

const AENDERUNG_SAETZE = [
  [
    /^\{user\} added \{sharee\} as member of \{space\}$/,
    '{user} hat {sharee} zu {space} hinzugefügt',
  ],
  [/^\{user\} removed \{sharee\} from \{space\}$/, '{user} hat {sharee} aus {space} entfernt'],
  [/^\{user\} added \{resource\} to \{folder\}$/, '{user} hat {resource} in {folder} abgelegt'],
  [/^\{user\} added \{resource\}$/, '{user} hat {resource} abgelegt'],
  [/^\{user\} updated \{resource\} in \{folder\}$/, '{user} hat {resource} in {folder} geändert'],
  [/^\{user\} updated \{resource\}$/, '{user} hat {resource} geändert'],
  [
    /^\{user\} deleted \{resource\} from \{folder\}$/,
    '{user} hat {resource} aus {folder} gelöscht',
  ],
  [/^\{user\} deleted \{resource\}$/, '{user} hat {resource} gelöscht'],
  [
    /^\{user\} moved \{resource\} (?:from \{oldFolder\} )?to \{folder\}$/,
    '{user} hat {resource} nach {folder} verschoben',
  ],
  [
    /^\{user\} renamed \{oldResource\} to \{resource\}$/,
    '{user} hat {oldResource} in {resource} umbenannt',
  ],
  [/^\{user\} renamed \{resource\}.*$/, '{user} hat {resource} umbenannt'],
  [
    /^\{user\} shared \{resource\} with \{sharee\}$/,
    '{user} hat {resource} für {sharee} freigegeben',
  ],
  [
    /^\{user\} unshared \{resource\} with \{sharee\}$/,
    '{user} hat die Freigabe von {resource} für {sharee} aufgehoben',
  ],
  [/^\{user\} restored \{resource\}.*$/, '{user} hat {resource} wiederhergestellt'],
];

function aenderungSatz(nachricht, platzhalter, namen) {
  const roh = String(nachricht || '').trim();
  const treffer = AENDERUNG_SAETZE.find(([muster]) => muster.test(roh));
  const vorlage = treffer ? treffer[1] : '{user} hat etwas geändert';
  const satz = vorlage.replace(/\{(\w+)\}/g, (_, name) => {
    if (name === 'user') {
      return aenderungWer(platzhalter.user, namen) || 'Jemand';
    }
    return (
      aenderungName(platzhalter[name], namen) ||
      (name === 'folder' || name === 'space' ? 'diesem Ordner' : 'einer Datei')
    );
  });
  return satz.charAt(0).toUpperCase() + satz.slice(1);
}

const AENDERUNGEN_FENSTER_TAGE = [1, 3, 7, 30, 90, 365, null];

/**
 * Die Kennung des Dienstkontos `arasul-dienst`. Es steht nicht in
 * `firmenordner_nutzer` (es ist kein Mensch), schreibt aber selbst, etwa wenn
 * das Geraet jemanden in einen Raum aufnimmt. Am Orin am 02.10.2026 gemessen:
 * 4 Eintraege vom 26.09. nannten es `DeletedUser`, obwohl es besteht.
 */
let dienstKennung = null;

async function ergaenzeDienstkonto(namen, werte) {
  const fehlt = werte.some(e => {
    const id = e?.template?.variables?.user?.id;
    return id && !namen.has(id);
  });
  if (!fehlt) {
    return;
  }
  try {
    dienstKennung ||= (await anfrage('/graph/v1.0/me'))?.id || null;
  } catch {
    return;
  }
  if (dienstKennung && !namen.has(dienstKennung)) {
    namen.set(dienstKennung, DIENST_ADMIN);
  }
}

async function aenderungen(itemId, grenze = 20, namen = null) {
  let werte = [];
  for (const tage of AENDERUNGEN_FENSTER_TAGE) {
    const teile = [`itemid:${itemId}`, 'sort:desc'];
    if (tage !== null) {
      const ab = new Date(Date.now() - tage * 24 * 3600 * 1000).toISOString().slice(0, 10);
      teile.push(`mtime>=${ab}`);
    }
    let daten;
    try {
      daten = await anfrage(
        `/graph/v1beta1/extensions/org.libregraph/activities?kql=${encodeURIComponent(teile.join(' AND '))}`
      );
    } catch (fehler) {
      if (werte.length > 0) {
        break;
      }
      throw fehler;
    }
    werte = daten?.value || [];
    if (werte.length >= grenze) {
      break;
    }
  }
  if (namen) {
    namen = new Map(namen);
    await ergaenzeDienstkonto(namen, werte);
  }
  const liste = werte
    .map(eintrag => {
      const vorlage = eintrag?.template || {};
      const platzhalter = vorlage.variables || {};
      return {
        wann: eintrag?.times?.recordedTime || null,
        wer: aenderungWer(platzhalter.user, namen),
        text: aenderungSatz(vorlage.message, platzhalter, namen),
        datei: platzhalter.resource?.name || null,
      };
    })
    .filter(e => e.wann)
    .sort((a, b) => String(b.wann).localeCompare(String(a.wann)));
  return liste.slice(0, grenze);
}

/**
 * Eine Datei aus einem Raum lesen, als Text. `null`, wenn es sie nicht gibt.
 *
 * Fuer `places.json` in der Wurzel (`sicht.md`, Regel 3 des Zielbildes): die
 * Orte pflegt das Haus in seiner Wurzel, das Geraet liest sie nur. Ueber
 * WebDAV mit dem Konto des Geraets, weil der Firmenordner-Mount des Backends
 * den Raum nur unter dem Namen kennt, den der Dienst ihm auf der Platte
 * gegeben hat -- und der ist bei einem Raum, der vor der Pfadvorlage
 * angelegt wurde, eine UUID.
 */
async function leseDatei(raumId, pfad, grenzeBytes = 64 * 1024) {
  const teile = String(pfad).split('/').filter(Boolean).map(pfadTeil).join('/');
  const antwort = await davAnfrage('GET', `/dav/spaces/${pfadTeil(raumId)}/${teile}`, [404]);
  if (antwort.status === 404) {
    return null;
  }
  const text = await antwort.text();
  return text.length > grenzeBytes ? text.slice(0, grenzeBytes) : text;
}

/**
 * Was der Dienst gerade von sich gibt: die Fassung und ob er antwortet.
 *
 * FUER DIE OBERFLAECHE UND FUER DIE ABNAHME, nicht fuer den Betrieb. Wer
 * fragt, ob der Firmenordner LAEUFT, fragt Docker; wer fragt, ob Arasul mit
 * ihm SPRECHEN kann, fragt hier -- und das sind zwei verschiedene Fragen,
 * die schon einmal verwechselt worden sind (der Healthcheck einer App, der
 * ihr Backend prueft und ihr Frontend nicht, Auftrag `app-leiche`).
 */
async function zustand() {
  if (!istAn()) {
    return { an: false, erreichbar: false, grund: 'Auf diesem Gerät läuft kein Firmenordner.' };
  }
  if (!process.env.FIRMENORDNER_ADMIN_PASSWORT) {
    // EIGENE ANTWORT UND KEIN „AUS". Das Profil laeuft, der Container steht
    // da -- es fehlt nur das Geheimnis, mit dem das Backend an seine
    // Graph-API kommt. Das als „gibt es hier nicht" zu melden waere die
    // falsche Auskunft an genau den Menschen, der sie beheben kann.
    logger.warn('Firmenordner: config/secrets/firmenordner_admin_password fehlt oder ist leer');
    return {
      an: true,
      erreichbar: false,
      // Pfad und Datei nur im Log (J35); vor dem Menschen steht, was folgt.
      grund:
        'Der Firmenordner ist noch nicht vollständig eingerichtet. Ihr Betreuer richtet ihn ein.',
    };
  }
  try {
    await anfrage('/graph/v1.0/users?$top=1');
    return { an: true, erreichbar: true, grund: null };
  } catch (err) {
    logger.warn(`Firmenordner nicht erreichbar: ${fehlerText(err)}`);
    // Die rohe Antwort (Methode, Pfad, Status) steht im Log (J35).
    return {
      an: true,
      erreichbar: false,
      grund: 'Der Firmenordner antwortet gerade nicht. Er läuft vermutlich gerade an.',
    };
  }
}

module.exports = {
  ZEITGRENZE_LOESCHEN_MS,
  DIENST_ADMIN,
  fehlerText,
  istAn,
  basisAussen,
  adressenFuer,
  basisIntern,
  legeNutzerAn,
  setzePasswort,
  setzeAktiv,
  loescheNutzer,
  legeRaumAn,
  GRENZE_VORGABE_BYTES,
  groessen,
  setzeGrenze,
  legeOrdnerAn,
  loescheRaum,
  loescheOrdner,
  ordnerKennung,
  raumSteht,
  papierkorb,
  leereGanzenPapierkorb,
  entferneAusPapierkorb,
  stelleWiederHer,
  ladeEin,
  nimmEinladungZurueck,
  mitglieder,
  entferneMitglied,
  rolleFuer,
  aenderungen,
  leseDatei,
  zustand,
  // Nur fuer die Tests: der Zwischenspeicher der Rollen haelt sonst ueber
  // Testfaelle hinweg, und ein Test faende die Antwort des vorigen.
  _rollenVergessen: () => {
    rollenZwischenspeicher = null;
  },
  // Nur fuer die Tests: zwanzig Sekunden je Testfall misst niemand.
  _wartenNachUmbenennen: ms => {
    wartenNachUmbenennenMs = ms;
  },
};
