/**
 * Lauf-Verwalter für Flows (Plan 011, Schritt 12).
 *
 * Bisher lief ein Flow SYNCHRON im Request: schloss der Browser den Tab, war
 * der Lauf weg. Ab hier läuft er SERVERSEITIG weiter, losgelöst vom Request.
 *
 * LOSGELÖST STARTEN. `starten` legt den Lauf an, stößt `runFlow` im
 * Hintergrund an (NICHT awaited) und gibt sofort die Lauf-ID zurück. Der
 * Request ist damit fertig; der Lauf läuft weiter. Seinen Stand liest man aus
 * der DB (Schritt 9). Den Ereignis-Bus für die Live-Übertragung gibt es seit
 * dem 06.10.2026 nicht mehr: die SSE-Route, die als einzige zuhörte, ist mit
 * der Totcode-Prüfung gefallen.
 *
 * ABBRUCH ist damit echt: `abbrechen` setzt das AbortSignal des Laufs. Die
 * Werkzeug-Schleife prüft es VOR jedem Modell-Aufruf und hört dann auf — statt
 * nur in der DB als „abgebrochen" zu stehen, während sie heimlich weiterrechnet.
 * GRENZE: Ein bereits LAUFENDER Werkzeug-Aufruf (ein langer Terminal-Befehl, ein
 * hängender Web-Abruf) wird nicht mitten drin unterbrochen — er läuft bis zu
 * seinem eigenen Zeitlimit, erst danach greift der Abbruch. Der Abbruch wirkt
 * also spätestens vor dem nächsten Modell-Aufruf, nicht zwingend sofort.
 *
 * NEUSTART. Ein Lauf, der LÄUFT, überlebt einen Neustart des Backends nicht: er
 * wird beim Hochfahren als „fehler" markiert (`verwaisteAufraeumen`), damit kein
 * Lauf für immer als laufend gilt. Ein Lauf, der auf eine FREIGABE WARTET,
 * überlebt ihn (M5): sein Halt steht in der Datenbank (`flow_runs.fortsetzung`,
 * `approvals`), und `fortsetzen` führt ihn nach der Bestätigung ab dem
 * angehaltenen Schritt zu Ende. Das gilt für die deklarierte Schritt-Kette; ein
 * wartender Lauf der Werkzeug-Schleife hat keinen Prüfpunkt und endet wie bisher.
 */

const logger = require('../../utils/logger');
const runStore = require('./runStore');
const { runFlow } = require('./runFlow');
const flowSettings = require('./flowSettings');
const { FlowInaktivError, ConflictError } = require('../../utils/errors');

// Aktive Läufe: runId → { controller }. Der controller bricht den Lauf ab.
const aktive = new Map();

/**
 * Startet einen Flow-Lauf LOSGELÖST vom Request.
 *
 * @param {object} p - siehe runFlow: flowName, args, userId.
 * @param {object} [deps] - für Tests austauschbar (`run` = runFlow).
 * @returns {Promise<{runId:number}>} die ID des angelegten Laufs.
 */
async function starten(
  {
    flowName,
    args = {},
    userId,
    // Die App, deren Flow das ist (C6). Ohne sie ist es ein Flow der
    // Plattform. Nur durchgereicht: was sie bedeutet, weiss `runFlow`.
    appId = null,
    stand = null,
    // Einreicher und Freigaberegel (J35) -- nur festgehalten, siehe `createRun`.
    einreicherId = null,
    freigabeRegel = null,
    // Wodurch der Lauf entsteht: `hand`, `zeitplan` (Migration 203) oder
    // `ereignis` mit dem Namen des Ereignisses (Migration 204).
    ausloeser = 'hand',
    ereignis = null,
    // Ein kurzer Titel fuer die Freigabekarten (Kontrakt 14, Migration 211).
    titel = null,
  },
  deps = {}
) {
  const { run = runFlow, store = runStore, flowAn = flowSettings.istAktiv } = deps;

  // Ein ausgeschalteter Flow einer App startet nicht (M5, Migration 200). HIER
  // und nicht an jeder Route: jeder Start eines Laufs geht durch diese
  // Funktion, auch einer, den es heute noch nicht gibt (ein Zeitplan, ein
  // Ereignis der App). Ein Lauf, der schon laeuft oder wartet, geht weiter --
  // er wird fortgesetzt, nicht gestartet.
  if (appId && !(await flowAn({ appId, flowName }))) {
    throw new FlowInaktivError(
      `Der Flow "${flowName}" ist ausgeschaltet. Ein Administrator schaltet ihn in der Verwaltung auf der Seite der App wieder ein.`
    );
  }

  // Den Lauf ZUERST anlegen, damit die zurückgegebene ID sofort lesbar ist.
  const angelegt = await store.createRun({
    userId,
    flowName,
    appId,
    stand,
    arguments: args,
    einreicherId,
    freigabeRegel,
    ausloeser,
    ereignis,
    titel,
  });
  // WICHTIG: Postgres liefert BIGSERIAL als STRING ("7"), die Routen wandeln
  // ihren Pfad-Parameter dagegen in eine ZAHL. Würde die Registry unter dem
  // String verschlüsselt, fände `abbrechen(7)` den Lauf nie. Deshalb hier und
  // in allen Registry-Zugriffen konsequent als Zahl.
  const runId = Number(angelegt.id);

  anstossen(
    {
      runId,
      flowName,
      args,
      userId,
      appId,
      stand,
      einreicherId,
    },
    { run, store }
  );
  return { runId };
}

/**
 * Stößt `runFlow` für einen schon angelegten Lauf im Hintergrund an und hängt
 * das Abbruch-Signal an. Gemeinsam für `starten` und `fortsetzen`.
 */
function anstossen(
  { runId, flowName, args, userId, appId, stand, einreicherId, ...weitere },
  { run = runFlow, store = runStore } = {}
) {
  const controller = new AbortController();
  aktive.set(runId, { controller });

  // BEWUSST NICHT await: Der Lauf läuft im Hintergrund weiter.
  run(
    {
      flowName,
      args,
      userId,
      appId,
      stand,
      existingRunId: runId,
      signal: controller.signal,
      // Fuer das Protokoll der Modellaufrufe (J35, Migration 189): jeder
      // Modellschritt steht dort mit dem Menschen, fuer den der Lauf laeuft.
      einreicherId,
      ...weitere,
    },
    {}
  )
    .catch(err => {
      logger.error(`Flow-Lauf ${runId} (${flowName}) im Hintergrund gescheitert: ${err.message}`);
      // Der Lauf konnte nicht sauber abschließen — Status hart auf Fehler setzen,
      // damit er nicht ewig als „laeuft" gilt.
      return store.finishRun({ runId, status: 'fehler', error: err.message }).catch(() => {});
    })
    .finally(() => {
      aktive.delete(runId);
    });
}

/**
 * Setzt einen wartenden Lauf nach der Bestätigung ab dem angehaltenen Schritt
 * fort (M5) -- in derselben Lauf-Zeile, nicht in einer neuen.
 *
 * Gebraucht, wenn der Faden im Speicher fehlt: das Backend wurde seit der
 * Anfrage neu gestartet (Update, Absturz). Der Prüfpunkt steht in
 * `flow_runs.fortsetzung`.
 *
 * Der Lauf wird ATOMAR übernommen (`wartend` → `laeuft`): wer zuerst kommt,
 * bekommt ihn, ein zweiter Aufruf (Entscheidung und Hochfahren zugleich) findet
 * nichts mehr. Der offene Freigabe-Schritt wird mit demselben Text geschlossen,
 * den das Werkzeug im Prozess zurückgegeben hätte.
 *
 * @returns {Promise<boolean>} Ob dieser Aufruf den Lauf übernommen hat.
 */
async function fortsetzen({ runId }, deps = {}) {
  const { db = require('../../database'), store = runStore, run = runFlow } = deps;
  const id = Number(runId);
  if (aktive.has(id)) {
    return false;
  }
  const { rows } = await db.query(
    `UPDATE flow_runs
        SET status = 'laeuft'
      WHERE id = $1 AND status = 'wartend' AND fortsetzung IS NOT NULL
      RETURNING user_id, flow_name, app_id, stand, arguments, einreicher_id, fortsetzung, ki_weg`,
    [id]
  );
  if (rows.length === 0) {
    return false;
  }
  const lauf = rows[0];
  const fortsetzung = lauf.fortsetzung;

  try {
    const { rows: entscheidung } = await db.query(
      `SELECT a.entschieden_am, a.korrekturen, a.ausgang, a.ausgaenge,
              COALESCE(u.username, 'einem Menschen') AS benutzer
         FROM public.approvals a
         LEFT JOIN public.admin_users u ON u.id = a.entschieden_von
        WHERE a.run_id = $1 AND a.status = 'bestaetigt'
        ORDER BY a.id DESC
        LIMIT 1`,
      [id]
    );
    if (entscheidung.length === 0) {
      throw new ConflictError('keine bestätigte Freigabe zu diesem Lauf');
    }
    if (fortsetzung.schritt_id != null) {
      await store.finishStep({
        stepId: fortsetzung.schritt_id,
        output: require('./freigabeAnfragen').erteiltText(
          entscheidung[0].benutzer,
          entscheidung[0].entschieden_am,
          entscheidung[0].korrekturen,
          // Die Weiche (J64): derselbe Satz wie im Prozess, mit dem Ausgang.
          (entscheidung[0].ausgang &&
            (entscheidung[0].ausgaenge || []).find(a => a.name === entscheidung[0].ausgang)) ||
            null
        ),
      });
    }
  } catch (err) {
    logger.error(`Flow-Lauf ${id}: Wiederaufnahme nicht vorbereitbar: ${err.message}`);
    await store.finishRun({
      runId: id,
      status: 'fehler',
      error: `Wiederaufnahme nach der Freigabe gescheitert: ${err.message}`,
    });
    return true;
  }

  logger.info(
    `Flow-Lauf ${id} (${lauf.flow_name}) wird nach der Freigabe ab Schritt ` +
      `"${fortsetzung.name}" fortgesetzt`
  );
  anstossen(
    {
      runId: id,
      flowName: lauf.flow_name,
      args: lauf.arguments || {},
      userId: lauf.user_id,
      appId: lauf.app_id,
      stand: lauf.stand,
      einreicherId: lauf.einreicher_id,
      fortsetzenAb: {
        schritt: fortsetzung.schritt,
        name: fortsetzung.name,
        kiWeg: lauf.ki_weg ?? null,
        // Wartete der Lauf auf sein Ergebnis (M5), steht es im Pruefpunkt.
        ...(fortsetzung.ende ? { ende: true, ergebnis: fortsetzung.ergebnis } : {}),
      },
    },
    { run, store }
  );
  return true;
}

/**
 * Bricht einen laufenden Lauf ab: erst in der DB (Eigentümer-geprüft, Schritt 9),
 * dann das Abort-Signal setzen, damit die Schleife wirklich aufhört.
 *
 * @returns {Promise<object|null>} der abgebrochene Lauf, oder null wenn nichts
 *   abzubrechen war (fremd/unbekannt/schon beendet).
 */
async function abbrechen({ runId, userId = null }, deps = {}) {
  const { store = runStore } = deps;
  const abgebrochen = await store.cancelRun({ runId, userId });
  if (!abgebrochen) {
    return null;
  }
  const eintrag = aktive.get(Number(runId));
  if (eintrag) {
    eintrag.controller.abort();
  } else {
    // Kein Prozess hält den Lauf (er wartete über einen Neustart hinweg): seine
    // offene Freigabe-Anfrage wäre sonst weiter zu bestätigen, obwohl nichts
    // mehr läuft. Mit Faden schließt `freigabeAnfragen.beiAbbruch` sie selbst.
    await require('./freigabeAnfragen')
      .schliesseOffeneDesLaufs({ runId: Number(runId) })
      .catch(err =>
        logger.warn(`flowRunner: Freigabe zu Lauf ${runId} nicht geschlossen: ${err.message}`)
      );
  }
  return abgebrochen;
}

/**
 * Das Abort-Signal eines aktiven Laufs setzen, ohne Eigentuemerpruefung und
 * ohne die DB anzufassen (die schreibt der Aufrufer). Fuer das Entfernen einer
 * App: ihre Laeufe gehoeren niemandem mehr.
 *
 * @returns {boolean} ob ein Prozess den Lauf hielt
 */
function signalAbbruch(runId) {
  const eintrag = aktive.get(Number(runId));
  if (!eintrag) {
    return false;
  }
  eintrag.controller.abort();
  return true;
}

/**
 * Markiert beim Hochfahren alle noch als „laeuft" stehenden Läufe als Fehler.
 * Nach einem Backend-Neustart gibt es keinen Prozess mehr, der sie fortsetzt —
 * sie würden sonst für immer als laufend gelten.
 */
async function verwaisteAufraeumen(deps = {}) {
  const { db = require('../../database') } = deps;
  // `laeuft`: kein Prozess führt den Lauf mehr. `wartend` ohne Prüfpunkt
  // (Phase C7): ein Lauf der Werkzeug-Schleife oder einer Rolle hängt an einem
  // Versprechen in DIESEM Prozess; nach dem Neustart gibt es das nicht mehr, und
  // er stünde für immer wartend da. Die offenen Anfragen dazu schließt
  // `freigabeAnfragen.verwaisteSchliessen` unmittelbar danach.
  //
  // `wartend` MIT Prüfpunkt (M5) bleibt stehen: seine Anfrage steht in der
  // Datenbank, `freigabeAnfragen.wiederaufnehmen` stellt die Frist neu.
  //
  // AUSGENOMMEN sind Läufe, die DIESER Prozess schon führt (`aktive`). Das
  // Hochfahren braucht mehrere Sekunden (Modell-Vorwärmen, Warteschlange), und
  // der Server nimmt Anfragen schon an: eine Bestätigung in diesem Fenster
  // setzt einen wartenden Lauf fort, und der Aufräumer, der danach liefe,
  // hielte ihn für verwaist (an der Orin-Abnahme am 03.10.2026 gesehen: Lauf
  // fortgesetzt um :04, als `fehler` markiert um :12).
  const meine = [...aktive.keys()];
  // Ein Lauf mit begonnener Uebergabe (`abschluss` gesetzt, M5) hat sein
  // Ergebnis schon in der Datenbank: er ist `nicht_uebergeben` und laesst sich
  // mit „erneut" abschliessen, nicht `fehler`.
  const uebergabe = await db.query(
    `UPDATE flow_runs
        SET status = 'nicht_uebergeben',
            error = 'Backend wurde neu gestartet, während das Ergebnis an die App übergeben wurde',
            finished_at = NOW()
      WHERE status = 'laeuft' AND abschluss IS NOT NULL
        AND NOT (id = ANY($1::bigint[]))
      RETURNING id`,
    [meine]
  );
  if (uebergabe.rowCount > 0) {
    logger.warn(
      `flowRunner: ${uebergabe.rowCount} Läufe beim Start auf 'nicht_uebergeben' gesetzt`
    );
  }
  const res = await db.query(
    `UPDATE flow_runs
        SET status = 'fehler',
            error = CASE WHEN status = 'wartend'
                         THEN 'Backend wurde neu gestartet, während der Lauf auf eine Freigabe wartete; ein Lauf der Werkzeug-Schleife lässt sich nicht fortsetzen'
                         ELSE 'Backend wurde neu gestartet, während der Lauf lief' END,
            finished_at = NOW()
      WHERE (status = 'laeuft'
         OR (status = 'wartend' AND fortsetzung IS NULL))
        AND NOT (id = ANY($1::bigint[]))
      RETURNING id`,
    [meine]
  );
  if (res.rowCount > 0) {
    logger.warn(`flowRunner: ${res.rowCount} verwaiste Läufe beim Start auf 'fehler' gesetzt`);
  }
  return res.rowCount;
}

/** Nur für Tests: den Registry-Zustand zurücksetzen. */
function _reset() {
  aktive.clear();
}

module.exports = {
  starten,
  fortsetzen,
  abbrechen,
  signalAbbruch,
  verwaisteAufraeumen,
  _reset,
};
