/**
 * Die Apps am Geraet (Phase C3 des Umbaus vom 26.08.2026).
 *
 * Hier laufen die drei Wahrheiten zusammen, aus denen eine App besteht:
 *
 *   die Platte      `/arasul/apps/<id>/<version>/` — was da ist  (appManifest.js)
 *   die Datenbank   `apps` und `app_staende`      — was gilt
 *   Docker          `arasul-app-<id>-<stand>`     — was laeuft   (appContainer.js)
 *
 * Keine davon ist Kopie einer anderen. Die Datenbank sagt nicht, ob ein
 * Container laeuft (das weiss Docker), und Docker sagt nicht, welche Version
 * live ist (das weiss die Datenbank). Der alte AppStore fuehrte beides in einer
 * Spalte `status` mit zehn Werten mit; sie stand regelmaessig auf `running`,
 * waehrend es den Container nicht mehr gab.
 *
 * Zwei Staende je App: `live` ist der Stand fuer alle Freigegebenen,
 * `test` der fuer die Tester. Umgeschaltet wird mit `schalte` (Phase C5).
 */

const db = require('../../database');
const logger = require('../../utils/logger');
const { ConflictError, NotFoundError, ServiceUnavailableError } = require('../../utils/errors');
const appManifest = require('./appManifest');
const appContainer = require('./appContainer');
const appSchluessel = require('./appSchluessel');
const appDatenbank = require('./appDatenbank');
const appFlows = require('./appFlows');
const appAbschluss = require('./appAbschluss');
const mitgeliefert = require('./mitgeliefert');
const appStandard = require('./appStandard');
const kiZugang = require('../llm/kiZugang');
const { lokaleKiAn } = require('../../utils/bausteine');

/** Die Staende einer App, als `{ test, live }` mit `null`, wo keiner ist. */
async function staendeVon(appId) {
  const result = await db.query(
    `SELECT stand, version, vorige_version, manifest, eingespielt_am, eingespielt_von, aenderungstext
       FROM public.app_staende WHERE app_id = $1`,
    [appId]
  );
  const staende = { test: null, live: null };
  for (const zeile of result.rows) {
    staende[zeile.stand] = zeile;
  }
  return staende;
}

/**
 * Was einem Stand fehlt, um ausgeliefert zu werden -- oder `null`, wenn nichts.
 *
 * Die Reihenfolge ist die der Sicherheit der Aussage: die Platte zuerst, denn
 * ohne Dateien ist ein Container, der gesund meldet, genau die Luege aus dem
 * Auftrag vom 28.08.2026. Ein Satz, kein Katalog: wer ihn liest, soll wissen,
 * was zu tun ist (entfernen oder neu einspielen), nicht eine Liste abhaken.
 */
function beschreibeMangel({ manifest, backend, dateien, datenbankFehlt = false }) {
  if (!dateien.manifest) {
    return 'Die Dateien dieser Version fehlen am Gerät (kein app.json).';
  }
  if (dateien.frontend === false) {
    return 'Das Frontend fehlt am Gerät; es gibt nichts, was sich ausliefern ließe.';
  }
  if (manifest.backend) {
    if (!backend) {
      return 'Der Container fehlt.';
    }
    if (!backend.laeuft) {
      return `Der Container läuft nicht (${backend.status}).`;
    }
    // Vor dem Healthcheck (J35, 26.09.2026): eine App ohne ihre Datenbank
    // laeuft ohne ihre Daten, und ob ihre eigene Pruefung das merkt, liegt am
    // Geruest der App. Das Geraet weiss es selbst und sagt es.
    if (datenbankFehlt) {
      return 'Die Datenbank dieser App fehlt am Gerät; sie läuft ohne ihre Daten.';
    }
    if (backend.gesundheit === 'unhealthy') {
      return 'Der Container meldet sich krank.';
    }
  }
  return null;
}

/**
 * Der Zustand eines Standes, aus BEIDEN Quellen, die dafuer zaehlen (Auftrag
 * app-leiche, 28.08.2026): Docker sagt, ob der Container laeuft und was seine
 * eigene Pruefung meldet; die Platte sagt, ob die Dateien da sind, die Arasul
 * ausliefert. Der Healthcheck im Container prueft `backend.gesundheit` am
 * Port der App -- sein Backend, sonst nichts. Das Frontend liegt nicht im
 * Container, und dass es fehlt, kann der Container gar nicht wissen.
 *
 * `lieferbar` ist die Antwort auf die eine Frage, die ein Betreiber stellt:
 * bekommt ein Mensch, der auf die Kachel klickt, diese App? `mangel` sagt,
 * warum nicht.
 */
async function standZustand(appId, stand, manifest) {
  const backend = manifest.backend ? await appContainer.zustand(appId, stand) : null;
  const dateien = await appManifest.dateienVorhanden(manifest);
  const datenbankFehlt = manifest.backend ? await appDatenbank.fehlt(appId, stand) : false;
  const mangel = beschreibeMangel({ manifest, backend, dateien, datenbankFehlt });
  return {
    backend,
    dateien,
    lieferbar: mangel === null,
    mangel,
    // Auf welcher Fassung des Designsystems dieser Stand steht (Phase H6) --
    // `null`, wenn das Manifest es nicht sagt. Und NICHT Teil von `mangel`:
    // eine App mit einer alten Bibliothek laeuft, sie sieht nur nicht mehr
    // aus wie das Geraet um sie herum. Wer das mit "nicht lieferbar" in einen
    // Topf wuerfe, haette einen roten Punkt, der zweierlei heisst.
    marken: manifest.marken ?? null,
    // Erfuellt dieser Stand den App-Standard (J45)? Ebenfalls NICHT Teil von
    // `mangel`: die Pruefung greift beim Ausrollen, ein Stand, der vorher kam,
    // laeuft weiter. Die Verwaltung sagt, was ihm fehlt.
    standard: await appStandard.befund(
      appManifest.verzeichnisFuer(manifest.id, manifest.version),
      manifest
    ),
  };
}

/**
 * Alle Apps mit ihren beiden Staenden.
 *
 * Der Zustand der Container kommt aus Docker und wird je Stand einzeln
 * geholt. Bei einem Geraet mit einer Handvoll Apps sind das eine Handvoll
 * Abfragen an den Docker-Proxy; sie zwischenzuspeichern hiesse, eine gestorbene
 * App noch eine Minute lang als laufend zu melden.
 */
async function listeApps() {
  const result = await db.query(
    `SELECT a.id, a.name, a.beschreibung, a.angelegt_am, a.geaendert_am,
            s.stand, s.version, s.manifest, s.eingespielt_am
       FROM public.apps a
       LEFT JOIN public.app_staende s ON s.app_id = a.id
      ORDER BY a.id, s.stand`
  );

  const apps = new Map();
  for (const zeile of result.rows) {
    if (!apps.has(zeile.id)) {
      apps.set(zeile.id, {
        id: zeile.id,
        name: zeile.name,
        beschreibung: zeile.beschreibung,
        angelegt_am: zeile.angelegt_am,
        geaendert_am: zeile.geaendert_am,
        staende: { test: null, live: null },
      });
    }
    if (zeile.stand) {
      apps.get(zeile.id).staende[zeile.stand] = {
        version: zeile.version,
        eingespielt_am: zeile.eingespielt_am,
        ...(await standZustand(zeile.id, zeile.stand, zeile.manifest)),
      };
    }
  }
  return [...apps.values()];
}

/**
 * Gibt es diese App? Wirft NotFound, wenn nicht (Phase D4).
 *
 * EINE ZEILE STATT `holeApp`, und das ist der Punkt: `holeApp` liest die
 * Versionen von der Platte, fragt fuer jeden Stand den Docker-Proxy nach dem
 * Container und holt Modelle und Flows aus der Datenbank. Das ist richtig fuer
 * eine Ansicht und falsch fuer eine Route, die nur wissen will, ob die Kennung
 * in der Adresse eine App meint -- die Lauf-Liste fragt genau das, und sie
 * fragt es bei jedem Blick auf die App-Ansicht.
 *
 * Warum ueberhaupt gefragt wird: sonst waere eine leere Liste die Antwort auf
 * eine Kennung mit Tippfehler.
 */
async function pruefeVorhanden(appId) {
  const { rows } = await db.query('SELECT 1 FROM public.apps WHERE id = $1', [appId]);
  if (rows.length === 0) {
    throw new NotFoundError(`App ${appId} gibt es am Gerät nicht`);
  }
}

/**
 * Eine App mit allem, was das Geraet ueber sie weiss: beide Staende, die
 * Versionen auf der Platte, ob die geforderten Modelle da sind und welche
 * Flows in welchem Stand registriert sind.
 */
/**
 * Der letzte Versuch, diese App live zu schalten, oder `null`. Ein Versuch,
 * der seit einer halben Stunde `laeuft`, hat einen Neustart des Backends nicht
 * ueberlebt und wird nicht gezeigt. Geschrieben von `liveSchalten.js` (M5).
 */
async function letzteSchaltung(appId) {
  // Eine Auskunft neben der App, keine Bedingung fuer sie: fehlt sie, steht
  // die App trotzdem da.
  try {
    const ergebnis = await db.query(
      `SELECT id, von_version, nach_version, ergebnis, sicherung_id, satz, hilfe, technik,
              begonnen_am, beendet_am
         FROM public.app_schaltungen
        WHERE app_id = $1
          AND (ergebnis <> 'laeuft' OR begonnen_am > NOW() - INTERVAL '30 minutes')
        ORDER BY begonnen_am DESC, id DESC
        LIMIT 1`,
      [appId]
    );
    return ergebnis?.rows?.[0] ?? null;
  } catch (fehler) {
    logger.warn(`Letzte Schaltung von ${appId} nicht lesbar: ${fehler.message}`);
    return null;
  }
}

async function holeApp(appId) {
  const zeile = await db.query('SELECT * FROM public.apps WHERE id = $1', [appId]);
  if (zeile.rows.length === 0) {
    throw new NotFoundError(`App ${appId} gibt es am Gerät nicht`);
  }
  const staende = await staendeVon(appId);
  const ergebnis = {
    ...zeile.rows[0],
    versionen: await appManifest.listeVersionen(appId),
    staende: { test: null, live: null },
    letzte_schaltung: null,
  };
  for (const stand of ['test', 'live']) {
    if (!staende[stand]) {
      continue;
    }
    const manifest = staende[stand].manifest;
    ergebnis.staende[stand] = {
      version: staende[stand].version,
      vorige_version: staende[stand].vorige_version,
      eingespielt_am: staende[stand].eingespielt_am,
      eingespielt_von: staende[stand].eingespielt_von,
      aenderungstext: staende[stand].aenderungstext ?? null,
      manifest,
      pfad: manifest.frontend
        ? stand === 'test'
          ? `/apps/${appId}/test/`
          : `/apps/${appId}/`
        : null,
      api: manifest.backend ? `${appContainer.apiPfad(appId, stand)}/` : null,
      ...(await standZustand(appId, stand, manifest)),
      modelle: await modellStand(manifest.modelle),
      // Die Flows dieses Standes -- registriert, nicht gefordert (C6). Bis C5
      // stand hier die Antwort auf "liegt der Flow, den das Manifest nennt,
      // am Geraet"; seit C6 bringt das Paket sie mit, und die Frage stellt
      // sich nicht mehr.
      flows: await appFlows.liste({ appId, stand }),
    };
  }
  ergebnis.letzte_schaltung = await letzteSchaltung(appId);
  return ergebnis;
}

/**
 * Welche der im Manifest genannten Modelle am Geraet installiert sind.
 *
 * Nachinstalliert wird nichts: ein Deploy, der nebenbei sieben Gigabyte laedt,
 * ist keine Installation mehr, sondern ein Abend. Das Geraet sagt, was fehlt;
 * der Administrator holt es ueber die Modellverwaltung.
 *
 * `laeuft_mit` sagt, womit die App stattdessen rechnet (J68): ohne lokale KI mit
 * dem externen Zugang, wenn es einen gibt. `null` heisst: gar nicht oder, mit
 * lokaler KI, mit einem anderen Modell des Geraets.
 */
async function modellStand(namen) {
  if (!namen || namen.length === 0) {
    return [];
  }
  if (!lokaleKiAn()) {
    const laeuftMit = (await kiZugang.hole()) ? 'extern' : null;
    return namen.map(name => ({ name, vorhanden: false, laeuft_mit: laeuftMit }));
  }
  const result = await db.query(
    `SELECT id FROM public.llm_installed_models
      WHERE id = ANY($1::text[]) AND status = 'available'`,
    [namen]
  );
  const da = new Set(result.rows.map(r => r.id));
  return namen.map(name => ({
    name,
    vorhanden: da.has(name),
    laeuft_mit: da.has(name) ? 'lokal' : null,
  }));
}

/**
 * Eine Version in einen Stand einspielen.
 *
 * Die Reihenfolge ist die vorsichtige: erst lesen und pruefen, was auf der
 * Platte liegt, dann den Container starten, erst danach den STAND schreiben.
 * Ein Stand, der in der Datenbank steht, ist damit einer, der wirklich
 * hochgekommen ist. Andersherum haette ein kaputtes Image eine Zeile
 * hinterlassen, die eine App verspricht, die es nicht gibt.
 *
 * Die Zeile in `apps` selbst ist seit C4 die eine Ausnahme davon, und sie hat
 * einen Grund: der API-Schluessel der App haengt als Fremdschluessel an ihr,
 * und er muss im Container stehen, bevor der startet. Scheitert der Start,
 * wird sie wieder weggeraeumt -- aber nur, wenn dieser Aufruf sie angelegt
 * hat.
 *
 * Der Container wird ersetzt, nicht neu gestartet — die Begruendung steht in
 * `appContainer.starte`.
 */
/**
 * Etwas aufraeumen, ohne den eigentlichen Fehler zu verlieren.
 *
 * Im `catch` eines fehlgeschlagenen Einspielens: wirft das Aufraeumen selbst,
 * stuende im Protokoll und in der Antwort sein Fehler statt dem, weswegen das
 * Einspielen scheiterte -- und der Partner suchte an der falschen Stelle.
 */
async function stillEntfernen(tun) {
  try {
    await tun();
  } catch (err) {
    logger.warn(`Aufräumen nach fehlgeschlagenem Einspielen misslang: ${err.message}`);
  }
}

async function spieleEin({ appId, version, stand, durch, aenderungstext }) {
  const manifest = await appManifest.leseManifest(appId, version);
  const neueApp = await istNeueApp(manifest.id);
  // Die Lizenzgrenze greift HIER, bei jedem Stand -- siehe `pruefeAppGrenze`.
  // `neueApp` ist schon da, also kostet sie bei einer bekannten App nichts.
  if (neueApp) {
    await pruefeAppGrenze(manifest.id);
  }
  if (manifest.frontend) {
    await appManifest.frontendVerzeichnis(manifest);
  }

  // Die Flows LESEN, bevor irgendetwas angefasst wird (C6); geschrieben werden
  // sie erst ganz unten. Ein Flow mit einem Tippfehler im YAML-Kopf soll
  // diesen Aufruf HIER zum Stehen bringen -- nicht erst, nachdem der Container
  // ersetzt und der Stand geschrieben ist. Dann waere der Stand neu und seine
  // Flows die alten, und niemand saehe der App an, welche Fassung gilt.
  const flowDateien = await appFlows.leseAusPaket(
    manifest,
    appManifest.verzeichnisFuer(manifest.id, manifest.version)
  );

  // Das Image, bevor irgendetwas Bestehendes angefasst wird (Phase C4).
  // `starte` sorgt ohnehin dafuer, aber erst nachdem der Schluessel schon
  // gewechselt ist -- und ein Image, das nicht kommt, haette dann einer
  // laufenden App den Schluessel unter den Fuessen weggezogen. Der zweite
  // Aufruf in `starte` findet es dann da und tut nichts.
  //
  // Seit C5 kann „sorgen fuer" heissen: hier bauen. Welcher der beiden Wege
  // gilt, sagt das Manifest (`backend.bauen`), nicht der Aufrufer.
  const versionsPfad = appManifest.verzeichnisFuer(manifest.id, manifest.version);
  if (manifest.backend) {
    await appContainer.sorgeFuerImage(manifest, versionsPfad);
  }

  // Die Zeile in `apps` muss VOR den Schluessel: der haengt als
  // Fremdschluessel an ihr (Migration 171).
  await db.query(
    `INSERT INTO public.apps (id, name, beschreibung)
     VALUES ($1, $2, $3)
     ON CONFLICT (id) DO UPDATE
        SET name = EXCLUDED.name,
            beschreibung = EXCLUDED.beschreibung,
            geaendert_am = NOW()`,
    [manifest.id, manifest.name, manifest.beschreibung ?? null]
  );

  try {
    if (manifest.backend) {
      // Die Datenbank dieses Standes (Phase H7). VOR dem Schluessel, weil
      // beide in dieselbe Umgebung gehen und ein Container ohne seinen
      // Speicher nicht starten soll. Idempotent: beim zweiten Einspielen
      // steht sie schon da, mit ihren Daten -- angelegt wird nur, was fehlt.
      const zugang = await appDatenbank.sorgeFuer({ appId: manifest.id, stand });
      // Je Stand ein frischer Schluessel, und er geht nur in EINE Richtung:
      // in die Umgebung dieses Containers. Danach gibt es ihn nur noch als
      // bcrypt-Abdruck (`services/app/appSchluessel.js`).
      const schluessel = await appSchluessel.erneuere({ appId: manifest.id, stand, durch });
      await appContainer.starte(
        manifest,
        stand,
        {
          ...appSchluessel.umgebungFuer(schluessel),
          ...appDatenbank.umgebungFuer(zugang),
          ...appAbschluss.umgebungFuer(manifest.id, stand),
        },
        versionsPfad
      );
    }
  } catch (fehler) {
    // Was nur wegen dieses Versuchs entstanden ist, faellt wieder weg: eine
    // App, die es vorher nicht gab, wuerde sonst als leere Zeile stehen
    // bleiben und dauerhaft einen Platz der Lizenzgrenze belegen. Der DELETE
    // nimmt ueber ON DELETE CASCADE auch den eben angelegten Schluessel mit.
    //
    // Die DATENBANK nimmt er nicht mit -- sie ist kein Eintrag, sondern ein
    // Ding im Cluster. Sie faellt deshalb ausdruecklich, und nur bei einer
    // App, die es vorher nicht gab: eine bestehende App, deren Update
    // scheitert, behaelt ihre Daten.
    if (neueApp) {
      await stillEntfernen(() => appDatenbank.entferne(manifest.id));
      await db.query('DELETE FROM public.apps WHERE id = $1', [manifest.id]);
    }
    throw fehler;
  }

  // `vorige_version` (Migration 172) entsteht HIER und nicht im Schalter: sie
  // gilt fuer jeden Weg, auf dem sich ein Stand aendert -- Deploy, Schalter,
  // Sitzungsroute -- und eine Buchfuehrung, die nur einer der drei Wege
  // fuehrt, waere beim naechsten Weg falsch. Nur wenn sich die Version
  // wirklich aendert: dieselbe Version noch einmal einzuspielen (der Schalter
  // nach live tut genau das) darf die Erinnerung nicht ueberschreiben.
  const gespeichert = await db.query(
    `INSERT INTO public.app_staende (app_id, stand, version, manifest, eingespielt_von, aenderungstext)
     VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (app_id, stand) DO UPDATE
        SET version = EXCLUDED.version,
            vorige_version = CASE
              WHEN public.app_staende.version <> EXCLUDED.version
                THEN public.app_staende.version
              ELSE public.app_staende.vorige_version
            END,
            manifest = EXCLUDED.manifest,
            eingespielt_am = NOW(),
            eingespielt_von = EXCLUDED.eingespielt_von,
            aenderungstext = CASE WHEN $7::boolean THEN EXCLUDED.aenderungstext
                                  ELSE public.app_staende.aenderungstext END
     RETURNING app_id, stand, version, vorige_version, eingespielt_am, aenderungstext`,
    // Der Aenderungstext (Migration 199) nur, wenn der Aufrufer einen nennt
    // (auch `null`): der Deploy und das Schalten tun es, das Zurueckholen und
    // das Neu-Verbinden nach einer Wiederherstellung nicht -- dort bleibt der
    // Text, der zum Stand gehoert.
    [
      manifest.id,
      stand,
      manifest.version,
      manifest,
      durch ?? null,
      aenderungstext ?? null,
      aenderungstext !== undefined,
    ]
  );

  // Die oben gelesenen Flows eintragen (C6). NACH dem Stand und nicht davor:
  // sie gehoeren zu einer Version, die wirklich eingespielt ist. Waere es
  // andersherum, haette ein Container, der nicht hochkommt, die Flows der
  // neuen Fassung hinterlassen und den Stand der alten -- und der naechste
  // Aufruf haette den Flow einer Version gestartet, die nirgends laeuft.
  //
  // Die Ueberschreibungen des Administrators (`flow_settings`) fasst das
  // NICHT an. Genau dafuer stehen sie in einer eigenen Tabelle.
  //
  // Auch OHNE `flows` im Manifest laeuft der Aufruf -- dann mit einer leeren
  // Liste. Er raeumt damit weg, was eine VORIGE Version in diesem Stand
  // mitgebracht hat; ohne ihn blieben Flows startbar, die die laufende
  // Fassung nicht mehr kennt.
  const flows = await appFlows.registriere({
    appId: manifest.id,
    stand,
    version: manifest.version,
    flows: flowDateien,
  });

  logger.info(
    `App eingespielt: ${appId} ${version} nach ${stand}` +
      `${flows.length ? ` (${flows.length} Flow(s))` : ''}`
  );
  return { ...gespeichert.rows[0], flows };
}

/**
 * Den Livestand schalten (Phase C5).
 *
 * Zwei Richtungen, ein Vorgang:
 *
 *   `live`     die Version aus dem Teststand wird die Version des Livestandes
 *   `zurueck`  die Version, die vor der jetzigen live war, wird es wieder
 *
 * Beides geht durch `spieleEin` und nicht an ihm vorbei. Ein Schalter, der
 * nur eine Zeile in `app_staende` umschriebe, haette einen Livestand
 * versprochen, dessen Container noch die alte Version faehrt -- und der
 * API-Schluessel des Standes gehoerte weiter zum Container, der eben ersetzt
 * wurde. „Schalten" heisst: diese Version laeuft jetzt im Livestand, mit
 * allem, was dazugehoert.
 *
 * `zurueck` ist ein TAUSCH und keine Einbahnstrasse: was live war, wird die
 * vorige Version, und wer ein zweites Mal `zurueck` ruft, ist wieder da, wo er
 * angefangen hat. Die Alternative -- die Erinnerung nach dem Zurueckschalten
 * zu loeschen -- haette den Fall „ich habe zu frueh zurueckgeschaltet"
 * unumkehrbar gemacht, und genau in diesem Fall drueckt jemand hastig Knoepfe.
 *
 * @param {{appId: string, ziel: 'live'|'zurueck', durch: number|string|null}} was
 */
async function schalte({ appId, ziel, durch }) {
  const staende = await staendeVon(appId);
  if (ziel === 'live') {
    if (!staende.test) {
      throw new ConflictError(
        `App ${appId} hat keinen Teststand. Erst ein Paket einspielen, dann live schalten.`
      );
    }
    const eingespielt = await spieleEin({
      appId,
      version: staende.test.version,
      stand: 'live',
      durch,
      // Der Text des Entwicklers wandert mit der Fassung nach live.
      aenderungstext: staende.test.aenderungstext ?? null,
    });
    logger.info(`App ${appId} live geschaltet: ${staende.test.version}`);
    return eingespielt;
  }

  if (!staende.live) {
    throw new ConflictError(`App ${appId} hat keinen Livestand, es gibt nichts zurückzunehmen.`);
  }
  if (!staende.live.vorige_version) {
    throw new ConflictError(
      `Im Livestand von ${appId} lief nie eine andere Version als ${staende.live.version}.`
    );
  }
  const eingespielt = await spieleEin({
    appId,
    version: staende.live.vorige_version,
    stand: 'live',
    durch,
    // Der Text gehoerte zur Fassung, die jetzt geht; den der vorigen kennt
    // der Stand nicht mehr.
    aenderungstext: null,
  });
  logger.info(
    `App ${appId} zurückgeschaltet: ${staende.live.version} -> ${staende.live.vorige_version}`
  );
  return eingespielt;
}

/**
 * Ob es diese App am Geraet noch gar nicht gibt.
 *
 * `spieleEin` braucht die Antwort, um bei einem Fehlschlag zu wissen, ob es
 * die Zeile in `apps` wieder wegraeumen darf -- sie an zweiter Stelle noch
 * einmal zu erfragen waere dieselbe Abfrage und ein Fenster dazwischen.
 */
async function istNeueApp(appId) {
  const vorhanden = await db.query('SELECT 1 FROM public.apps WHERE id = $1', [appId]);
  return vorhanden.rows.length === 0;
}

/**
 * Die Lizenzgrenze fuer die Zahl der Apps.
 *
 * JEDE EINGESPIELTE APP BELEGT EINEN PLATZ, Test- und Livestand zusammen
 * (Entscheidung des Inhabers vom 30.08.2026). Geprueft wird beim EINSPIELEN, also an
 * der Stelle, an der eine App auf das Geraet kommt -- und nur bei einer NEUEN
 * App: eine neue Version einer App, die schon da ist, aendert die Zahl nicht,
 * und ein abgelaufener Schluessel darf kein Update blockieren, das vielleicht
 * genau den Fehler behebt, wegen dem jemand anruft.
 *
 * H7 hatte den Riegel auf das Schalten nach live verschoben, mit dem Argument,
 * die Lizenz kaufe den BETRIEB und der Teststand sei die Werkbank des
 * Partners. Das Argument stimmt fuer den Menschen und nicht fuer das Geraet:
 * eine App im Teststand hat dort ein Image, einen Container, eine Datenbank je
 * Stand und einen Ordner. Vor allem aber war der Riegel damit da, wo ihn
 * niemand trifft -- am 30.08.2026 lagen drei Apps am Orin, die Lizenz traegt
 * drei, und `--deploy` einer vierten ging ohne Widerspruch durch. Eine Grenze,
 * die beim Einspielen nicht greift, ist kein Verkaufsargument, sondern ein
 * Fund, den ein Partner als Erster meldet.
 *
 * Gezaehlt werden die Zeilen in `apps` und nicht die Staende: eine App mit
 * beiden Staenden ist eine App und kein Paar. `<> $1` LAESST DIE EIGENE WEG,
 * und daran haengt die Regel oben: eine App, die schon am Geraet steht, zaehlt
 * sich bei ihrem eigenen Update nicht mit und geht auch auf einem vollen Geraet
 * durch. `appPaket.nimmAn` verlaesst sich darauf -- es ruft hier an, bevor es
 * baut, und weiss zu dem Zeitpunkt nicht, ob die App neu ist.
 *
 * WAS ZU TUN IST, STEHT IN DER MELDUNG, und die Zahlen stehen zusaetzlich in
 * `details`: das Kit gibt beides wortgleich aus (`reason()` in seinem
 * `lib/arasul.mjs`), und ein Partner soll nicht raten muessen, welche App er
 * wegnehmen kann.
 *
 * `maxApps` ist die einzige Zahl aus `FEATURE_TIERS`, hinter der ein Riegel
 * steht. Die anderen sind Angaben; diese ist eine Zusage.
 */
async function pruefeAppGrenze(appId) {
  // Die NAMEN und nicht `count(*)`: gezaehlt wird ihre Anzahl, und im Fall der
  // Abweisung stehen sie in der Meldung. Zwei Abfragen waeren zwei Augenblicke
  // und eine Meldung, deren Zahl nicht zu ihrer Liste passt.
  const { rows } = await db.query('SELECT id FROM public.apps WHERE id <> $1 ORDER BY id', [appId]);
  const licenseService = require('./licenseService');
  const grenze = await licenseService.checkLimit('maxApps', rows.length);
  if (grenze.allowed) {
    return;
  }
  const namen = rows.map(z => z.id);
  throw new ConflictError(
    `${await licenseService.grenzeInWorten(grenze.limit, 'Apps')}, es sind ${grenze.current}: ` +
      `${namen.join(', ')}. „${appId}“ kommt nicht dazu. Test und Live zählen zusammen, ` +
      'jede eingespielte App belegt einen Platz. Entfernen Sie eine App (Einstellungen → Apps → ' +
      `App entfernen) oder spielen Sie die Lizenzdatei eines Abos ein (${licenseService.PREIS_SEITE}, ` +
      'Verwaltung → Gerät → Lizenz).',
    { grenze: grenze.limit, belegt: grenze.current, apps: namen, abgewiesen: appId }
  );
}

/**
 * Die Namen aller Images, die zu dieser App gehoeren koennen.
 *
 * Gefragt werden die beiden Stellen, an denen der Name WIRKLICH steht: die
 * Manifeste der beiden Staende (was gerade laeuft) und jedes `app.json` auf
 * der Platte (jede Version, die je eingespielt wurde). Eine dritte Quelle --
 * die Etiketten der Images selbst -- fragt `appContainer.entferneImages`
 * daneben ab; sie findet, was diese beiden nicht mehr kennen.
 *
 * Ein kaputtes oder fehlendes `app.json` einer alten Version haelt das
 * Entfernen NICHT auf: es ist ein Grund, dieses eine Image stehen zu lassen,
 * und keiner, die App zu behalten.
 */
async function imageNamenVon(appId, staende) {
  const namen = new Set();
  for (const stand of ['test', 'live']) {
    const image = staende[stand]?.manifest?.backend?.image;
    if (image) {
      namen.add(image);
    }
  }
  for (const version of await appManifest.listeVersionen(appId)) {
    try {
      const manifest = await appManifest.leseManifest(appId, version);
      if (manifest.backend?.image) {
        namen.add(manifest.backend.image);
      }
    } catch (fehler) {
      logger.warn(`App ${appId} ${version}: app.json nicht lesbar (${fehler.message})`);
    }
  }
  return [...namen];
}

/**
 * Eine App entfernen: beide Container mitsamt ihren Volumes, die am Geraet
 * gebauten Images, beide Staende, alle Freigaben, die Zeile.
 *
 * Die Ordner unter `/arasul/apps/<id>/` gehen MIT, wenn niemand etwas anderes
 * sagt (Auftrag app-entfernen-raeumt-auf, 04.10.2026). Vorher war die Vorgabe
 * umgekehrt, und nur wer `?dateien=true` anhaengte, raeumte auf: die
 * Abnahmen am Jet taten das, das Kit (`app.mjs --remove`) nicht -- sechsmal
 * blieb ein Paketordner liegen. Eine Vorgabe, die der haeufigste Aufrufer
 * vergisst, ist die falsche Vorgabe. Wer die Dateien behalten will, sagt
 * `dateien: false` (`?dateien=false`).
 *
 * Der Deploy-Endpunkt aus C5 hat sie selbst dorthin gelegt, und ein Kit, das
 * aus der Ferne einspielen kann, muss auch aus der Ferne aufraeumen koennen --
 * sonst waechst das Geraet mit jeder verworfenen Version, ohne dass jemand
 * ohne SSH etwas dagegen tun kann.
 *
 * Laufende und wartende Laeufe der App enden als `abgebrochen` mit dem Grund
 * „App entfernt", ihre offenen Freigaben als `verfallen`.
 *
 * DIE IMAGES GEHEN IMMER MIT, auch ohne `dateien` (Phase C6). Sie sind nicht
 * die Quelle, aus der sich ein zweiter Deploy bedient -- das ist der Ordner --
 * sondern ihr Ergebnis, und ein Ergebnis ohne App ist Belegung ohne Nutzen.
 * Am Orin waren das je Version 228 MB.
 *
 * DIE REIHENFOLGE: erst lesen, was weg soll, dann entfernen. Die Namen der
 * Images stehen in den Manifesten, und `dateien: true` wirft die Manifeste
 * weg -- wer erst loescht, weiss danach nicht mehr, was er gebaut hat.
 *
 * @param {string} appId
 * @param {{dateien?: boolean}} [wie]
 */
async function entferneApp(appId, { dateien = true } = {}) {
  const vorhanden = await db.query('SELECT id FROM public.apps WHERE id = $1', [appId]);
  if (vorhanden.rows.length === 0) {
    throw new NotFoundError(`App ${appId} gibt es am Gerät nicht`);
  }
  const images = await imageNamenVon(appId, await staendeVon(appId));

  // Laeufe und Freigaben zuerst: solange der Container steht, kann ein Lauf
  // noch ein Werkzeug der App rufen.
  const abgebrochen = await require('../flows/freigabeAnfragen').brecheLaeufeDerAppAb(appId);

  for (const stand of ['test', 'live']) {
    await appContainer.entferne(appId, stand);
  }
  // Erst der Container, dann sein Image: andersherum weist Docker mit 409 ab.
  const entfernteImages = await appContainer.entferneImages(appId, images);

  // Und die Datenbanken beider Staende (Phase H7). VOR dem DELETE auf `apps`:
  // die Zeile in `app_datenbanken` haengt mit ON DELETE CASCADE daran, und
  // danach wuesste niemand mehr, wie sie hiessen. Nach dem Container, damit
  // keine Verbindung mehr offen ist.
  //
  // Sie gehen IMMER mit, auch ohne `dateien`. `dateien` entscheidet ueber die
  // Pakete auf der Platte -- die kann ein Partner neu einspielen. Eine
  // Datenbank, die zu einer App gehoert, die es nicht mehr gibt, koennte
  // niemand mehr benutzen und niemand mehr finden.
  const entfernteDatenbanken = await appDatenbank.entferne(appId);

  // `app_staende`, `app_members`, `app_flows`, `flow_settings` und die
  // App-Schluessel haengen mit ON DELETE CASCADE daran: wer eine App
  // entfernt, entfernt sie ganz.
  await db.query('DELETE FROM public.apps WHERE id = $1', [appId]);
  let versionen = [];
  if (dateien) {
    versionen = await appManifest.entferneDateien(appId);
  }
  logger.info(
    `App entfernt: ${appId}` +
      `${dateien ? ` (samt ${versionen.length} Version(en))` : ''}` +
      `${entfernteImages.length ? `, ${entfernteImages.length} Image(s)` : ''}` +
      `${entfernteDatenbanken.length ? `, ${entfernteDatenbanken.length} Datenbank(en)` : ''}`
  );
  return {
    id: appId,
    dateien_entfernt: dateien ? versionen : null,
    images_entfernt: entfernteImages,
    datenbanken_entfernt: entfernteDatenbanken,
    laeufe_abgebrochen: abgebrochen.laeufe,
    freigaben_geschlossen: abgebrochen.freigaben,
  };
}

/**
 * Nennt das Manifest die Suchroute (J58, M7)? Ein Eintrag im Feld `agent` mit
 * `GET` und dem Weg `suche`: die App beantwortet `GET suche?q=&limit=` mit
 * `{ data: [{ titel, unterzeile, art, pfad }] }`. Kein neues Manifestfeld, die
 * Route steht dort, wo die App ihre Wege nennt. Die Shell fragt sie nur, wenn
 * hier `true` steht.
 */
function hatSuchroute(manifest) {
  return (
    Array.isArray(manifest?.agent) &&
    manifest.agent.some(r => r?.method === 'GET' && r?.path === 'suche')
  );
}

/**
 * Die Apps, die dieser Mensch sehen darf, mit dem Stand, der fuer ihn gilt.
 *
 * Das ist die Liste aus der Vision: „Mitarbeiter melden sich an und sehen die
 * Apps, die ein Admin ihnen freigegeben hat." Eine App ohne Livestand steht
 * nicht darin — freigegeben zu sein heisst nichts, wenn nichts laeuft; ein
 * Tester sieht zusaetzlich den Teststand, wenn es einen gibt.
 *
 * JE STAND ZWEI ADRESSEN (Bruecke, 21.09.2026): `pfad` ist die Seite, die ein
 * Mensch im Browser aufmacht, `api` die Schnittstelle, die ein Agent anruft.
 * Bis hierher stand nur die erste da, und das CLI der Bruecke rechnete sich
 * die zweite aus -- also stand dieselbe Regel in zwei Repositorien, und die
 * eine haette die andere eines Tages vergessen. `api` ist `null`, wenn die
 * App kein Backend hat: dann gibt es dort nichts anzurufen, und eine Adresse,
 * hinter der nichts lauscht, waere eine Zusage, die nicht haelt.
 */
async function appsFuerNutzer(benutzerId) {
  const result = await db.query(
    `SELECT a.id, a.name, a.beschreibung, a.symbol_ersatz, a.angelegt_am, f.stand AS freigegeben_bis,
            l.version AS live_version, t.version AS test_version,
            l.manifest AS live_manifest, t.manifest AS test_manifest
       FROM public.app_members f
       JOIN public.apps a ON a.id = f.app_id
       LEFT JOIN public.app_staende l ON l.app_id = a.id AND l.stand = 'live'
       LEFT JOIN public.app_staende t ON t.app_id = a.id AND t.stand = 'test'
      WHERE f.user_id = $1
      ORDER BY a.name`,
    [benutzerId]
  );
  const apps = [];
  for (const z of result.rows) {
    apps.push({
      id: z.id,
      name: z.name,
      beschreibung: z.beschreibung,
      // Das Symbol der Leiste (Kontrakt 8): der Livestand gilt, der Test nur,
      // wenn es keinen gibt; bringt keiner eines mit, das des Administrators
      // (J51, `symbol_ersatz`). Fehlt alles, zeichnet die Shell ein Fenster.
      symbol: z.live_manifest?.symbol ?? z.test_manifest?.symbol ?? z.symbol_ersatz ?? null,
      // Die Abteilung im Store (J60, Kontrakt 15): Livestand vor Test; ohne
      // sie steht die App unter „Weitere“.
      abteilung: z.live_manifest?.abteilung ?? z.test_manifest?.abteilung ?? null,
      // Seit wann es die App auf dem Geraet gibt: daraus die Reihe „Neu“.
      seit: z.angelegt_am ?? null,
      live:
        z.live_version && (await seiteDa(z.live_manifest))
          ? {
              version: z.live_version,
              pfad: `/apps/${z.id}/`,
              api: z.live_manifest?.backend ? `/apps/${z.id}/api/` : null,
              suche: z.live_manifest?.backend ? hatSuchroute(z.live_manifest) : false,
            }
          : null,
      test:
        z.freigegeben_bis === 'test' && z.test_version && (await seiteDa(z.test_manifest))
          ? {
              version: z.test_version,
              pfad: `/apps/${z.id}/test/`,
              api: z.test_manifest?.backend ? `/apps/${z.id}/test/api/` : null,
              suche: z.test_manifest?.backend ? hatSuchroute(z.test_manifest) : false,
            }
          : null,
    });
  }
  // Dazu die Apps, die mit Arasul kommen (J44): nur mit dem Kennzeichen
  // Entwickler, hinten angehaengt; die Reihenfolge ordnet der Mensch selbst.
  const mitgelieferte = await mitgeliefert.fuerNutzer(benutzerId);
  return [...apps.filter(a => a.live || a.test), ...mitgelieferte];
}

/**
 * Das Symbol, das der Administrator einer App gibt (J51, Migration 217).
 * `null` nimmt es zurueck. Es gilt, bis die App in app.json eines mitbringt.
 */
async function setzeSymbolErsatz(appId, symbol) {
  const { rows } = await db.query(
    `UPDATE public.apps a SET symbol_ersatz = $2
       FROM (SELECT symbol_ersatz AS vorher FROM public.apps WHERE id = $1) alt
      WHERE a.id = $1
     RETURNING a.id, a.symbol_ersatz, alt.vorher`,
    [appId, symbol]
  );
  if (rows.length === 0) {
    throw new NotFoundError(`App ${appId} gibt es am Gerät nicht`);
  }
  return { app_id: rows[0].id, symbol_ersatz: rows[0].symbol_ersatz, vorher: rows[0].vorher };
}

/**
 * Die Reihenfolge der Apps in der Aktivitaetsleiste dieses Menschen (M5).
 * Eintraege sind `<kennung>:<stand>`; was nicht drinsteht, kommt dahinter in
 * der Ordnung des Geraets. Sie gehoert dem Menschen und liegt am Geraet, damit
 * sie an jedem Rechner gilt.
 */
async function leseReihenfolge(benutzerId) {
  const { rows } = await db.query('SELECT app_reihenfolge FROM public.admin_users WHERE id = $1', [
    benutzerId,
  ]);
  return rows[0]?.app_reihenfolge ?? [];
}

async function setzeReihenfolge(benutzerId, liste) {
  const { rows } = await db.query(
    'UPDATE public.admin_users SET app_reihenfolge = $2::jsonb WHERE id = $1 RETURNING app_reihenfolge',
    [benutzerId, JSON.stringify(liste)]
  );
  return rows[0]?.app_reihenfolge ?? [];
}

/**
 * Ist die Seite dieses Standes am Geraet? Fuer die Kachel eines Mitarbeiters
 * (Auftrag app-leiche): ein Stand, dessen Frontend fehlt, ist kein Stand, den
 * jemand benutzen kann -- dieselbe Regel wie „eine App ohne Livestand steht
 * nicht darin". Ohne Manifest oder ohne Frontend gibt es nichts zu pruefen.
 */
async function seiteDa(manifest) {
  if (!manifest?.frontend) {
    return true;
  }
  return (await appManifest.dateienVorhanden(manifest)).frontend;
}

/**
 * Welche Version in diesem Stand ausgeliefert wird, samt Ordner der statischen
 * Dateien. `null`, wenn es den Stand nicht gibt oder die App kein Frontend hat.
 */
async function ausliefernAus(appId, stand) {
  const result = await db.query(
    'SELECT version, manifest FROM public.app_staende WHERE app_id = $1 AND stand = $2',
    [appId, stand]
  );
  if (result.rows.length === 0) {
    return null;
  }
  const { version, manifest } = result.rows[0];
  if (!manifest.frontend) {
    return null;
  }
  // Ein Stand, dessen Dateien fehlen, ist eine Aussage und kein Absturz
  // (Auftrag app-leiche, 28.08.2026): bis dahin lief `sendFile` in ENOENT und
  // der Besucher bekam INTERNAL_ERROR -- als haette Arasul einen Fehler, wo
  // Arasul nur die Wahrheit ueber diese App nicht sagte.
  const dateien = await appManifest.dateienVorhanden(manifest);
  if (!dateien.frontend) {
    throw new ServiceUnavailableError(
      `${appId} ${version} steht als ${stand}, aber die Dateien fehlen am Gerät. ` +
        'Die App entfernen oder neu einspielen (Einstellungen → Apps).',
      { code: 'APP_DATEIEN_FEHLEN' }
    );
  }
  return { version, verzeichnis: appManifest.frontendOrdner(manifest) };
}

/**
 * Beim Start nachsehen, ob jeder Stand hat, was er verspricht, und es sagen.
 *
 * NUR SAGEN, nicht raeumen. Docker legt eine fehlende Bind-Quelle beim Start
 * als leeren Ordner an (Falle aus dem Werksreset vom 28.08.2026): ein
 * Backend, das bei leerem `/arasul/apps` jeden Stand loeschte, haette nach
 * einem verrutschten Mount das Geraet leergeraeumt. Entfernen tut ein Mensch,
 * ueber `DELETE /api/apps/:id`, und die Ansicht sagt ihm, welche.
 *
 * @returns {Promise<Array<{app_id: string, stand: string, version: string, mangel: string}>>}
 */
async function pruefeStaende() {
  const { rows } = await db.query(
    'SELECT app_id, stand, version, manifest FROM public.app_staende ORDER BY app_id, stand'
  );
  const maengel = [];
  for (const zeile of rows) {
    const dateien = await appManifest.dateienVorhanden(zeile.manifest);
    const mangel = beschreibeMangel({ manifest: zeile.manifest, backend: null, dateien });
    if (mangel && (!dateien.manifest || dateien.frontend === false)) {
      maengel.push({ app_id: zeile.app_id, stand: zeile.stand, version: zeile.version, mangel });
      logger.warn(
        `App ${zeile.app_id} ${zeile.version} steht als ${zeile.stand}, ist aber nicht lieferbar: ${mangel}`
      );
    }
  }
  return maengel;
}

module.exports = {
  listeApps,
  pruefeVorhanden,
  holeApp,
  spieleEin,
  schalte,
  entferneApp,
  appsFuerNutzer,
  hatSuchroute,
  leseReihenfolge,
  setzeSymbolErsatz,
  setzeReihenfolge,
  ausliefernAus,
  pruefeStaende,
  standZustand,
  staendeVon,
  pruefeAppGrenze,
  letzteSchaltung,
};
