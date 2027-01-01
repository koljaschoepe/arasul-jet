/**
 * Benutzerverwaltung (Phasen C1 und C2 des Umbaus vom 26.08.2026).
 *
 * Das Geraet kennt zwei Rollen, `admin` und `mitarbeiter` (Migration 167).
 * Der Administrator legt Mitarbeiter an, setzt ihr Passwort
 * (`services/auth/passwordService.js`), legt sie still und loescht sie.
 *
 * Die Loeschung ist dieselbe wie die nach Art. 17 ueber `DELETE /api/gdpr/me`,
 * nur dass hier ein anderer sie ausloest. Deshalb liegt sie hier und nicht in
 * der Route: eine Loeschung, zwei Wege.
 *
 * Stilllegen und Loeschen sind zwei verschiedene Dinge und beide gewollt:
 * stillgelegt kommt der Mensch nicht mehr herein, seine Laeufe und Protokolle
 * bleiben; geloescht ist er weg. Wer nur sperren will, soll nicht loeschen
 * muessen.
 */

const db = require('../../database');
const crypto = require('crypto');
const { hashPassword } = require('../../utils/password');
const { PROFIL_SPALTEN } = require('../../utils/profil');
const { blacklistAllUserTokens } = require('../../utils/jwt');
const { invalidateUserCache } = require('../../middleware/auth');
const { ConflictError, NotFoundError, ValidationError } = require('../../utils/errors');
const licenseService = require('../app/licenseService');
const logger = require('../../utils/logger');
// Der Firmenordner (J33, 22.09.2026). Ein Mensch am Geraet ist auch ein
// Mensch im Dateidienst -- der hat seine eigene Anmeldung und nimmt die
// Kopfzeile der Forward-Auth nicht an (21.09.2026 gemessen). Drei der vier
// Ereignisse eines Kontos gehen deshalb hier mit; das vierte (Passwort)
// haengt an `passwordService`, weil nur dort der Klartext vorbeikommt.
// JEDER Aufruf faengt seinen Fehler selbst: ein Dateidienst, der gerade nicht
// laeuft, darf die Benutzerverwaltung nicht aufhalten.
const firmenordner = require('../firmenordner/ordnerVerwaltung');
const { DIENST_ADMIN } = require('../firmenordner/ordnerdienst');

/**
 * Platzhalter fuer anonymisierte Spalten, die NOT NULL sind.
 *
 * Kein Name, den jemand haben koennte, und kein leerer String: ein
 * leerer Wert sieht in einer Auswertung aus wie ein Fehler, ein
 * sprechender Platzhalter sagt, was geschehen ist.
 */
const ANONYM = '(geloescht)';

/**
 * Die Spalten, die ein Benutzer nach aussen hat.
 *
 * `passwort_vom_admin` steht seit Phase D3 dabei: die Mitarbeiterliste des
 * Administrators zeigt, wer sein STARTPASSWORT noch traegt. Ohne diese Spalte
 * sieht ein gesetztes Passwort genauso aus wie ein selbst gewaehltes, und der
 * Administrator kann nicht erkennen, ob der Mensch sich ueberhaupt schon
 * angemeldet hat. Ein Geheimnis ist das nicht: es sagt nur, ob ein Zweiter das
 * Passwort kennt, und genau das ist der Grund, warum es gewechselt werden muss.
 */
const SPALTEN = `id, username, email, role, is_active, passwort_vom_admin, created_at, last_login, ${PROFIL_SPALTEN}`;

async function listeBenutzer() {
  const result = await db.query(`SELECT ${SPALTEN} FROM admin_users ORDER BY id`);
  return result.rows;
}

async function holeBenutzer(userId) {
  const result = await db.query(`SELECT ${SPALTEN} FROM admin_users WHERE id = $1`, [userId]);
  if (result.rows.length === 0) {
    throw new NotFoundError(`Benutzer ${userId} gibt es nicht`);
  }
  return result.rows[0];
}

/**
 * Der Riegel der Lizenz fuer Konten (J35, Beschluss vom 25.09.2026).
 *
 * `FEATURE_TIERS.maxUsers` stand seit Jahren im Lizenzdienst, und kein Aufruf
 * pruefte es: ein Geraet ohne Lizenz trug beliebig viele Konten. Gezaehlt
 * werden die AKTIVEN -- der Administrator zaehlt mit (er ist ein Mensch, der
 * sich anmeldet), ein stillgelegtes Konto nicht. Stilllegen ist damit der Weg,
 * einen Platz freizumachen, ohne die Laeufe und Protokolle eines Menschen
 * wegzuwerfen; wer ihn wieder zulaesst, geht durch denselben Riegel.
 *
 * GEZAEHLT WIRD UNTER EINER SPERRE, in derselben Transaktion wie das
 * Schreiben: zwei Administratoren, die in derselben Sekunde das dritte Konto
 * anlegen, saehen sonst beide die Zwei und kaemen beide durch. Der Riegel ist
 * eine Zusage an den, der die Lizenz verkauft; eine, die bei gleichzeitigen
 * Klicks nicht gilt, ist keine. Die Sperre ist benannt und transaktionsweit
 * (`pg_advisory_xact_lock`), sie faellt mit dem COMMIT.
 *
 * Was zu tun ist, steht in der Meldung, und die Zahlen stehen in `details`
 * -- dieselbe Form wie bei der App-Grenze (`appStore.pruefeAppGrenze`).
 *
 * @param {object} client ein Client in einer offenen Transaktion
 * @param {string} wer    der Name, der dazukommen soll (fuer die Meldung)
 */
async function pruefeKontenGrenze(client, wer) {
  await client.query("SELECT pg_advisory_xact_lock(hashtext('arasul:kontengrenze'))");
  const { rows } = await client.query(
    'SELECT username FROM public.admin_users WHERE is_active = true ORDER BY id'
  );
  const grenze = await licenseService.checkLimit('maxUsers', rows.length);
  if (grenze.allowed) {
    return;
  }
  const { tier } = await licenseService.validateLicense();
  const namen = rows.map(z => z.username);
  throw new ConflictError(
    `${await licenseService.grenzeInWorten(grenze.limit, 'Konten')}, aktiv sind ` +
      `${grenze.current}: ${namen.join(', ')}. ${wer} kommt nicht dazu. Der Administrator ` +
      'zählt mit, stillgelegte Konten nicht. Ein Konto stilllegen (Verwaltung → ' +
      `Personen) oder die größere Stufe nehmen (${licenseService.PREIS_SEITE}) und die neue ` +
      'Lizenzdatei einspielen (Verwaltung → Gerät → Lizenz).',
    { grenze: grenze.limit, belegt: grenze.current, stufe: tier, konten: namen, abgewiesen: wer }
  );
}

/**
 * Ein Startpasswort, das sich vorlesen und abtippen laesst: drei Gruppen zu je
 * vier Zeichen, ohne die Paare, die sich verwechseln (0/O, 1/l/I). 12 Zeichen
 * aus 31 sind rund 59 Bit; es lebt bis zur ersten Anmeldung und wird dann
 * durch ein eigenes ersetzt.
 */
const STARTPASSWORT_ZEICHEN = 'abcdefghjkmnpqrstuvwxyz23456789';
function erzeugeStartpasswort() {
  const gruppen = [];
  for (let g = 0; g < 3; g++) {
    let gruppe = '';
    for (let i = 0; i < 4; i++) {
      gruppe += STARTPASSWORT_ZEICHEN[crypto.randomInt(STARTPASSWORT_ZEICHEN.length)];
    }
    gruppen.push(gruppe);
  }
  return gruppen.join('-');
}

/**
 * Eine Person anlegen (M5): Vorname, Nachname, E-Mail. Der Benutzername ist die
 * E-Mail in Kleinschrift, das Startpasswort erzeugt das Geraet und gibt es HIER
 * EINMAL zurueck (`startpasswort`); danach steht es nirgends mehr. Ein doppelter
 * Name wird vom Fehler-Handler als 409 CONFLICT gemeldet (PG 23505), vorab
 * geprueft wird nur die Grenze der Lizenz (`pruefeKontenGrenze`).
 */
async function legeBenutzerAn({ vorname, nachname, email, verwaltung }) {
  const rolle = verwaltung ? 'admin' : 'mitarbeiter';
  const username = String(email).trim().toLowerCase();
  // Der Name des Kontos, mit dem das Geraet den Firmenordner verwaltet
  // (`ordnerdienst.DIENST_ADMIN`). Ein Mensch dieses Namens kaeme dort nie
  // hinein -- dieselbe Falle, derentwegen der Dienst-Administrator nicht mehr
  // `admin` heisst.
  if (username === DIENST_ADMIN) {
    throw new ConflictError(
      `Der Name ${DIENST_ADMIN} ist vergeben: so heißt das Konto, mit dem das Gerät ` +
        'den Firmenordner verwaltet. Bitte eine andere E-Mail-Adresse wählen.'
    );
  }
  const password = erzeugeStartpasswort();
  const passwordHash = await hashPassword(password);
  // `passwort_vom_admin = true`: die Oberflaeche verlangt beim ersten Anmelden
  // einen Wechsel, danach kennt es nur noch die Person selbst (Migration 178).
  const zeile = await db.transaction(async client => {
    await pruefeKontenGrenze(client, username);
    const result = await client.query(
      `INSERT INTO admin_users (username, password_hash, email, role, is_active,
                                passwort_vom_admin, vorname, nachname, created_at, updated_at)
       VALUES ($1, $2, $3, $4, true, true, $5, $6, NOW(), NOW())
       RETURNING ${SPALTEN}`,
      [username, passwordHash, username, rolle, vorname, nachname]
    );
    return result.rows[0];
  });
  logger.info(`Benutzer ${username} angelegt (Rolle ${rolle})`);
  // Mit dem Startpasswort: es ist der einzige Augenblick, in dem das Geraet
  // es im Klartext hat. Wer hier spaeter etwas umbaut und diese Zeile
  // vergisst, legt einen Menschen an, der in den Firmenordner nicht
  // hineinkommt -- sichtbar wird das erst an seinem Rechner.
  await firmenordner.spiegleNutzer({
    benutzerId: zeile.id,
    username,
    email: username,
    passwort: password,
  });
  return { ...zeile, startpasswort: password };
}

/**
 * Ist das der letzte Administrator, der das Geraet noch bedienen kann?
 *
 * Der Single-Box-Schutz (Plan 023 J4) haengt an dieser einen Frage, und zwei
 * Wege stellen sie: die Loeschung und die Stilllegung. Sie steht deshalb
 * einmal hier und nicht zweimal dort.
 *
 * OFFEN, und ausdruecklich eine Entscheidung und keine Auslassung (Review zu
 * Phase C2, 27.08.2026): gepruet wird VOR der Aenderung, ohne Sperre dazwischen.
 * Bei genau zwei aktiven Administratoren und zwei GLEICHZEITIGEN Anfragen
 * koennen beide die Zwei sehen, beide durchkommen und am Ende keiner uebrig
 * sein -- genau das, was der Schutz verhindern soll.
 *
 * Nicht hier behoben, weil eine halbe Sperre schlechter waere als keine: die
 * Stilllegung allein zu sperren hilft nicht, wenn die Loeschung nebenher
 * dieselbe Zeile anfasst, und die Loeschung hat eine sorgfaeltig begruendete
 * Reihenfolge aus Phase C1, die eine eigene Abnahme verdient. Der Weg dahin
 * ist kurz: `SELECT pg_advisory_xact_lock(<Konstante>)` als erste Zeile in
 * BEIDEN Transaktionen, dann diese Pruefung darin. Ein einzelner benannter
 * Riegel, kein Verklemmen moeglich.
 *
 * Bis dahin getragenes Risiko: zwei Administratoren muessen in derselben
 * Sekunde handeln. Auf einem Geraet mit ein bis zwei Zugaengen ist das selten,
 * die Folge waere aber ein unbedienbares Geraet.
 */
async function istLetzterAktiverAdmin(role, client = db) {
  if (role !== 'admin') {
    return false;
  }
  const adminCount = await client.query(
    `SELECT COUNT(*)::int AS n FROM admin_users WHERE role = 'admin' AND is_active = true`
  );
  return (adminCount.rows[0]?.n ?? 0) <= 1;
}

/**
 * Der Riegel fuer alles, was die Zahl der aktiven Administratoren senken kann
 * (Stilllegen, Recht entziehen). Benannt und transaktionsweit: zwei
 * Administratoren, die in derselben Sekunde einander das Recht nehmen, sehen
 * sonst beide die Zwei und kommen beide durch.
 */
async function sperreAdminRiegel(client) {
  await client.query("SELECT pg_advisory_xact_lock(hashtext('arasul:letzteradmin'))");
}

/**
 * Der Schalter „Verwaltung" (M5): macht eine Person zum Administrator oder
 * nimmt es ihr. Das BACKEND weist ab, nicht nur die Oberflaeche: wer der letzte
 * aktive Administrator ist, behaelt das Recht, auch wenn er selbst klickt.
 *
 * Danach muessen Sitzung und Zwischenspeicher neu entscheiden: die Rolle steht
 * in der Zeile, die `requireAuth` 60 s haelt.
 */
async function setzeVerwaltung({ userId, verwaltung }) {
  const rolle = verwaltung ? 'admin' : 'mitarbeiter';
  const result = await db.transaction(async client => {
    await sperreAdminRiegel(client);
    const vorher = await client.query('SELECT role, is_active FROM admin_users WHERE id = $1', [
      userId,
    ]);
    if (vorher.rows.length === 0) {
      throw new NotFoundError(`Benutzer ${userId} gibt es nicht`);
    }
    const { role, is_active: aktiv } = vorher.rows[0];
    if (!verwaltung && role === 'admin' && aktiv && (await istLetzterAktiverAdmin(role, client))) {
      throw new ValidationError(
        'Der letzte Administrator behält das Recht „Verwaltung“; das Gerät wäre sonst unbedienbar'
      );
    }
    return client.query(
      `UPDATE admin_users SET role = $2, updated_at = NOW() WHERE id = $1 RETURNING ${SPALTEN}`,
      [userId, rolle]
    );
  });
  invalidateUserCache(userId);
  // Im oeffentlichen Betrieb gilt das Passwort eines Administrators ohne zweiten
  // Faktor auch im Firmenordner nicht (J71). Wirft nie.
  if (verwaltung) {
    await firmenordner.trenneUebrige();
  }
  logger.warn(`Benutzer ${result.rows[0].username} (id=${userId}) hat jetzt die Rolle ${rolle}`);
  return result.rows[0];
}

/**
 * Der Schalter „Entwickler" (Karte terminal-im-frontend, M5): darf diese
 * Person das Terminal oeffnen. Standard aus, nur der Administrator schaltet.
 *
 * Ein offenes Terminal endet damit nicht von selbst: die Tuer
 * (`GET /intern/terminal/tor`) fragt bei jedem neuen Aufbau, nicht waehrend der
 * Sitzung. Wer jemanden sofort heraushaben will, entfernt den Linux-Nutzer
 * (`scripts/terminal/nutzer.sh entfernen`), das beendet seine Prozesse.
 */
async function setzeEntwickler({ userId, entwickler }) {
  const result = await db.query(
    `UPDATE admin_users SET entwickler = $2, updated_at = NOW() WHERE id = $1 RETURNING ${SPALTEN}`,
    [userId, entwickler]
  );
  if (result.rows.length === 0) {
    throw new NotFoundError(`Benutzer ${userId} gibt es nicht`);
  }
  invalidateUserCache(userId);
  logger.warn(
    `Benutzer ${result.rows[0].username} (id=${userId}) ist ${entwickler ? 'jetzt' : 'nicht mehr'} Entwickler (Terminal)`
  );
  return result.rows[0];
}

/** Die Profilfelder einer Person setzen (nur sie selbst, `routes/profil.js`). */
async function aktualisiereProfil(userId, { vorname, nachname, funktion, kuerzel }) {
  const result = await db.query(
    `UPDATE admin_users
        SET vorname = $2, nachname = $3, funktion = $4, kuerzel = $5, updated_at = NOW()
      WHERE id = $1 RETURNING ${SPALTEN}`,
    [userId, vorname, nachname, funktion ?? null, kuerzel ?? null]
  );
  if (result.rows.length === 0) {
    throw new NotFoundError(`Benutzer ${userId} gibt es nicht`);
  }
  invalidateUserCache(userId);
  return result.rows[0];
}

/** Das Bild setzen (`dataUrl`: `data:image/<typ>;base64,...`) oder mit `null` entfernen. */
async function setzeBild(userId, dataUrl) {
  let typ = null;
  let daten = null;
  if (dataUrl) {
    const treffer = /^data:(image\/(?:png|jpeg|webp));base64,(.+)$/.exec(dataUrl);
    typ = treffer[1];
    daten = Buffer.from(treffer[2], 'base64');
  }
  const result = await db.query(
    `UPDATE admin_users SET bild_typ = $2, bild_daten = $3, updated_at = NOW()
      WHERE id = $1 RETURNING ${SPALTEN}`,
    [userId, typ, daten]
  );
  if (result.rows.length === 0) {
    throw new NotFoundError(`Benutzer ${userId} gibt es nicht`);
  }
  invalidateUserCache(userId);
  return result.rows[0];
}

/** Das Bild einer Person als `{ typ, daten }`; `NotFoundError`, wenn es keins gibt. */
async function holeBild(userId) {
  const result = await db.query('SELECT bild_typ, bild_daten FROM admin_users WHERE id = $1', [
    userId,
  ]);
  const zeile = result.rows[0];
  if (!zeile || !zeile.bild_daten) {
    throw new NotFoundError('Kein Bild hinterlegt');
  }
  return { typ: zeile.bild_typ, daten: zeile.bild_daten };
}

/**
 * Einen Benutzer stilllegen oder wieder zulassen (Phase C2).
 *
 * Stilllegen ist die kleinere Schwester der Loeschung: der Mensch kommt nicht
 * mehr herein (`login` antwortet 403, `requireAuth` ebenfalls), seine Daten
 * bleiben aber stehen. Fuer einen Mitarbeiter, der das Unternehmen verlaesst,
 * ist das der richtige erste Schritt — was mit seinen Laeufen geschieht,
 * entscheidet man danach in Ruhe.
 *
 * Zwei Dinge muessen dabei mitgehen, sonst ist die Stilllegung erst in einer
 * Minute wirksam: die Sitzungen (sonst laeuft sein Token weiter) und der
 * Identitaets-Zwischenspeicher in `auth.js` (60 s TTL, prueft `is_active` auf
 * dem zwischengespeicherten Stand).
 *
 * @returns {Promise<object>} die Benutzerzeile nach der Aenderung
 */
async function setzeAktiv({ userId, aktiv }) {
  const ziel = await holeBenutzer(userId);

  // Wieder zulassen belegt einen Platz der Lizenz (J35): ein Konto, das
  // stillgelegt nicht zaehlte, zaehlt danach wieder. Ohne den Riegel hier
  // waere Stilllegen, Anlegen, Wiederzulassen der Weg um die Grenze herum.
  // Stilllegen prueft den letzten Administrator unter dem Riegel
  // `arasul:letzteradmin`, in derselben Transaktion wie das Schreiben.
  const result = await db.transaction(async client => {
    if (!aktiv) {
      await sperreAdminRiegel(client);
      if (await istLetzterAktiverAdmin(ziel.role, client)) {
        throw new ValidationError(
          'Der letzte aktive Administrator kann nicht stillgelegt werden; das Gerät wäre unbedienbar'
        );
      }
    }
    if (aktiv && !ziel.is_active) {
      await pruefeKontenGrenze(client, ziel.username);
    }
    return client.query(
      `UPDATE admin_users SET is_active = $2, updated_at = NOW() WHERE id = $1 RETURNING ${SPALTEN}`,
      [userId, aktiv]
    );
  });

  if (!aktiv) {
    await blacklistAllUserTokens(userId);
  }
  invalidateUserCache(userId);

  await firmenordner.spiegleAktiv({ benutzerId: userId, aktiv });

  logger.warn(
    `Benutzer ${ziel.username} (id=${userId}) ${aktiv ? 'wieder zugelassen' : 'stillgelegt'}`
  );
  return result.rows[0];
}

/**
 * Einen Benutzer samt seiner Daten loeschen.
 *
 * Single-Box-Schutz (Plan 023 J4): der letzte aktive Administrator darf seine
 * Zugangs-Zeile nicht verlieren, sonst ist das Geraet unbedienbar. Seine
 * DATEN werden trotzdem geloescht, und `zugangBleibt` sagt es dem Aufrufer.
 * Mit einem Zugang je Geraet war er sonst immer der letzte, und Art. 17 lief
 * grundsaetzlich in einen 403.
 *
 * DIE SCHLUESSEL DER APPS BLEIBEN (Befund 18 der zweiten Pruefung,
 * 05.10.2026). Wer eine App einspielt, legt ihre Schluessel an (`created_by`).
 * Bis zum 07.10.2026 gingen sie mit der Person, und die App verlor mitten im
 * Betrieb den Zugang zum Geraet, bis jemand sie neu einspielte. Ein Geraet
 * muss eine Uebergabe ueberleben: die Schluessel gehoeren der App, nicht dem
 * Menschen. Sie bleiben und gehen auf `uebernehmer` ueber (den Admin, der
 * loescht), sonst auf den aeltesten aktiven Admin. Die EIGENEN Schluessel der
 * Person (ohne App, etwa der des Kits) gehen mit; die Zusammenfassung nennt
 * beide Zahlen, damit der Admin weiss, dass ein Kit einen neuen braucht.
 *
 * @param {{userId: number, username: string, role: string, uebernehmer?: number|null}} p
 * @returns {Promise<{summary: object, zugangBleibt: boolean}>}
 */
async function loescheBenutzer({ userId, username, role, uebernehmer = null }) {
  const letzterAdmin = await istLetzterAktiverAdmin(role);

  logger.warn(`[benutzer-löschung] ${username} (id=${userId}) wird gelöscht`);

  // Auth-Invalidierung MUSS vor der Loesch-Transaktion laufen:
  // blacklistAllUserTokens liest active_sessions, um alle JTIs zu ermitteln,
  // sie in token_blacklist einzutragen UND den in-memory verifiedTokenCache
  // (60s TTL) sofort zu leeren. Die Transaktion loescht active_sessions weiter
  // unten; liefe der Aufruf danach, faende er keine Sessions mehr und der
  // aktuelle Token bliebe bis zu 60s aus dem Cache gueltig. Bei Rollback der
  // Transaktion ist der Nutzer nur ausgeloggt (Konto bleibt): sicheres Fail.
  await blacklistAllUserTokens(userId);

  // VOR der Transaktion, und zwar aus demselben Grund wie die Zeile darueber:
  // die Zeile in `firmenordner_nutzer` faellt gleich per ON DELETE CASCADE,
  // und mit ihr die Kennung im Dateidienst. Danach stuende dort ein Konto, von
  // dem niemand mehr weiss, wem es gehoerte. Seine DATEIEN bleiben liegen --
  // sie gehoeren der Firma, nicht ihm.
  await firmenordner.spiegleLoeschung(userId);

  const summary = await db.transaction(async client => {
    const counts = {};

    // Reihenfolge folgt FK-Abhaengigkeiten: erst Kinder, dann Parents. Eine
    // fehlende Tabelle (Schema-Drift) laesst die Transaktion absichtlich
    // scheitern und zurueckrollen, damit nichts halb geloescht zurueckbleibt.
    const del = async (label, sql, params) => {
      const result = await client.query(sql, params);
      counts[label] = result.rowCount || 0;
    };

    // 1) Flow-Laeufe des Nutzers (die Schritte haengen per ON DELETE CASCADE
    //    daran). Chats (bis B6) sowie Dokumente, Wissensraeume und Projekte
    //    (bis B4) standen hier bis zum 26.08.2026; ihre Tabellen sind mit
    //    163 und 165 gefallen.
    await del('flow_runs', `DELETE FROM flow_runs WHERE user_id = $1`, [userId]);

    // 2) Seine eigenen API-Schluessel (ohne App). Der FK stuende sonst auf
    //    NULL (037), und ein Schluessel ohne Eigentuemer oeffnete die externe
    //    API weiter, obwohl der Mensch dahinter weg ist.
    await del('api_keys', `DELETE FROM api_keys WHERE created_by = $1 AND app_id IS NULL`, [
      userId,
    ]);

    // 2a) Die Schluessel der Apps, die er eingespielt hat, bleiben und gehen
    //     auf einen aktiven Admin ueber (siehe oben). Bleibt seine Zeile
    //     stehen (letzter Admin), bleiben sie ohnehin bei ihr.
    if (!letzterAdmin) {
      const neu =
        uebernehmer ??
        (
          await client.query(
            `SELECT id FROM admin_users
              WHERE role = 'admin' AND is_active = TRUE AND id <> $1
              ORDER BY id ASC LIMIT 1`,
            [userId]
          )
        ).rows[0]?.id ??
        null;
      const uebernommen = await client.query(
        `UPDATE api_keys SET created_by = $2 WHERE created_by = $1 AND app_id IS NOT NULL`,
        [userId, neu]
      );
      counts.api_keys_uebernommen = uebernommen.rowCount || 0;
      if (counts.api_keys_uebernommen > 0 && neu === null) {
        logger.warn(
          `[benutzer-löschung] ${counts.api_keys_uebernommen} App-Schlüssel ohne aktiven Admin, der sie übernimmt`
        );
      }
    } else {
      counts.api_keys_uebernommen = 0;
    }

    // 3) Seine Freigaben (Phase C2). `app_members.user_id` haengt per
    //    ON DELETE CASCADE an der Zeile in admin_users, waere also auch ohne
    //    diese Zeile weg. Sie steht hier, weil die Zusammenfassung sonst
    //    schweigt: eine Loeschung, die eine Kategorie nicht nennt, sieht in
    //    der Auskunft aus wie eine, zu der es nichts gab.
    await del('app_members', `DELETE FROM public.app_members WHERE user_id = $1`, [userId]);

    // 4) Aktive Sessions invalidieren
    await del('active_sessions', `DELETE FROM active_sessions WHERE user_id = $1`, [userId]);

    // 5) Compliance-Trails anonymisieren (siehe DSGVO Art. 17 (3) (b))
    const anon = async (label, sql, params) => {
      const result = await client.query(sql, params);
      counts[`anon_${label}`] = result.rowCount || 0;
    };
    await anon('audit_logs', `UPDATE audit_logs SET user_id = NULL WHERE user_id = $1`, [userId]);
    await anon('api_audit_logs', `UPDATE api_audit_logs SET user_id = NULL WHERE user_id = $1`, [
      userId,
    ]);
    // `login_attempts.username` ist NOT NULL (23.08.2026 auf dem Pruefstand
    // gefunden). Ein `SET username = NULL` liess die ganze Transaktion
    // zurueckrollen:
    //
    //   null value in column "username" of relation "login_attempts"
    //   violates not-null constraint
    //
    // Da jedes Geraet Anmeldeversuche hat, ist das kein Sonderfall: die
    // Loeschung nach Art. 17 scheiterte daran immer. Anonymisiert wird
    // deshalb mit einem festen Platzhalter statt mit NULL; die Zeile bleibt
    // fuer die Aufbewahrungspflicht erhalten und zeigt auf niemanden mehr.
    //
    // OFFEN, und ausdruecklich eine Entscheidung und keine Auslassung: die
    // Spalte `ip_address` ist ebenfalls NOT NULL und bleibt stehen. Eine
    // IP-Adresse ist ein personenbezogenes Datum. Ob die
    // Aufbewahrungspflicht (Art. 17 (3) (b)) sie deckt oder ob auch sie zu
    // ersetzen ist, ist eine Rechtsfrage und keine Frage an den Code.
    await client.query('DELETE FROM public.anmelde_sperren WHERE konto = $1', [`id:${userId}`]);
    await anon('login_attempts', `UPDATE login_attempts SET username = $2 WHERE username = $1`, [
      username,
      ANONYM,
    ]);

    // 5a) Seine Rueckmeldungen aus dem Rahmen (J42, M7) bleiben fuer den
    //     Entwickler stehen, zeigen aber auf niemanden mehr. Der Fremdschluessel
    //     taete das mit ON DELETE SET NULL auch; hier steht es, damit die
    //     Zusammenfassung es nennt -- und damit es auch beim letzten Admin
    //     gilt, dessen Zeile bleibt.
    await anon(
      'rueckmeldungen',
      `UPDATE public.rueckmeldungen SET person_id = NULL WHERE person_id = $1`,
      [userId]
    );

    // 6) admin_users: die Zeile bleibt beim letzten Admin stehen, siehe oben.
    if (letzterAdmin) {
      counts.admin_users = 0;
    } else {
      await del('admin_users', `DELETE FROM admin_users WHERE id = $1`, [userId]);
    }

    return counts;
  });

  // userCache (auth.js, 60s TTL) leeren, damit eine warme Cache-Entry den
  // geloeschten Nutzer nicht weiter als aktiv authentifiziert, obwohl die
  // admin_users-Zeile bereits weg ist. Ergaenzt die Token-Invalidierung oben.
  invalidateUserCache(userId);

  logger.warn(
    `[benutzer-löschung] ${username} (id=${userId}) gelöscht; summary: ${JSON.stringify(summary)}`
  );
  return { summary, zugangBleibt: letzterAdmin };
}

module.exports = {
  listeBenutzer,
  holeBenutzer,
  legeBenutzerAn,
  pruefeKontenGrenze,
  setzeAktiv,
  setzeVerwaltung,
  setzeEntwickler,
  aktualisiereProfil,
  setzeBild,
  holeBild,
  erzeugeStartpasswort,
  loescheBenutzer,
  ANONYM,
};
