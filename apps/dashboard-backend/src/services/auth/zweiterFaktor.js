/**
 * Der zweite Faktor eines Menschen (J75): Einmalcodes aus einer gewoehnlichen
 * Authenticator-App (RFC 6238, `utils/totp.js`) und Wiederherstellungscodes.
 *
 * Gerechnet wird alles am Geraet, kein fremder Dienst ist beteiligt. Das
 * Geheimnis liegt verschluesselt (`utils/tokenCrypto.js`), die
 * Wiederherstellungscodes nur als Pruefsumme; beides zeigt das Geraet genau
 * einmal.
 *
 * DER FIRMENORDNER hat eine eigene Anmeldung, die keinen Code kennt. Solange
 * der zweite Faktor an ist, gilt das Passwort der Anmeldung dort nicht; wer
 * einen neuen Rechner anbinden will, laesst sich hier ein eigenes Passwort fuer
 * den Firmenordner geben. Schon verbundene Rechner arbeiten weiter.
 *
 * VERLORENES TELEFON: ein Wiederherstellungscode, sonst am Server
 * `./arasul zweiter-faktor aus <benutzername>` (`cli/zweiterFaktor.js`).
 */

const crypto = require('crypto');
const db = require('../../database');
const logger = require('../../utils/logger');
const totp = require('../../utils/totp');
const { encryptToken, decryptToken } = require('../../utils/tokenCrypto');
const { blacklistAllUserTokens } = require('../../utils/jwt');
const { ConflictError, ForbiddenError, NotFoundError } = require('../../utils/errors');
const firmenordner = require('../firmenordner/ordnerVerwaltung');
const bekanntesGeraet = require('./bekanntesGeraet');
const schutz = require('./anmeldeSchutz');

const AUSSTELLER = 'Arasul';
const ANZAHL_CODES = 10;
/** Ohne die Paare, die sich verwechseln (0/o, 1/l/i): 31 Zeichen. */
const CODE_ZEICHEN = 'abcdefghjkmnpqrstuvwxyz23456789';

function zufallstext(gruppen, laenge) {
  const gruppe = () =>
    Array.from({ length: laenge }, () => CODE_ZEICHEN[crypto.randomInt(CODE_ZEICHEN.length)]).join(
      ''
    );
  return Array.from({ length: gruppen }, gruppe).join('-');
}

const ohneTrenner = code => String(code).replace(/[\s-]/g, '').toLowerCase();
const pruefsumme = code => crypto.createHash('sha256').update(ohneTrenner(code)).digest('hex');
/** Sechs Ziffern kommen aus der App, alles andere ist ein Wiederherstellungscode. */
const istAppCode = code => /^\d{6}$/.test(ohneTrenner(code));

async function zeileVon(userId) {
  const { rows } = await db.query(
    `SELECT geheimnis, aktiv_seit, letzter_zaehler FROM public.zweiter_faktor WHERE user_id = $1`,
    [userId]
  );
  return rows[0] || null;
}

async function istAktiv(userId) {
  return Boolean((await zeileVon(userId))?.aktiv_seit);
}

async function zustand(userId) {
  const { rows } = await db.query(
    `SELECT z.aktiv_seit,
            (SELECT COUNT(*)::int FROM public.zweiter_faktor_codes c WHERE c.user_id = z.user_id)
              AS codes
       FROM public.zweiter_faktor z
      WHERE z.user_id = $1 AND z.aktiv_seit IS NOT NULL`,
    [userId]
  );
  return {
    aktiv: rows.length > 0,
    aktivSeit: rows[0]?.aktiv_seit ?? null,
    codesUebrig: rows[0]?.codes ?? 0,
    firmenordner: firmenordner.istAn(),
  };
}

/**
 * Einen Code pruefen und verbrauchen. Beide Arten fallen in EINER Anweisung
 * weg, also gewinnt von zwei gleichzeitigen Versuchen mit demselben Code einer.
 */
async function verbraucheCode(userId, code, zeile) {
  if (!istAppCode(code)) {
    const { rowCount } = await db.query(
      `DELETE FROM public.zweiter_faktor_codes WHERE user_id = $1 AND pruefsumme = $2`,
      [userId, pruefsumme(code)]
    );
    return rowCount > 0;
  }
  let geheimnis;
  try {
    geheimnis = decryptToken(zeile.geheimnis);
  } catch (err) {
    // Etwa nach einer Wiederherstellung auf ein Geraet mit anderem Schluessel.
    // Wiederherstellungscodes und der Weg am Server gehen weiter.
    logger.error(`Zweiter Faktor von id=${userId} nicht lesbar: ${err.message}`);
    return false;
  }
  const zaehler = totp.findeZaehler(geheimnis, ohneTrenner(code), {
    letzter: zeile.letzter_zaehler,
  });
  if (zaehler === null) {
    return false;
  }
  const { rowCount } = await db.query(
    `UPDATE public.zweiter_faktor SET letzter_zaehler = $2
      WHERE user_id = $1 AND letzter_zaehler < $2`,
    [userId, zaehler]
  );
  return rowCount > 0;
}

/**
 * Der Code bei der Anmeldung, nach dem richtigen Passwort.
 * @returns {Promise<'richtig'|'falsch'|'gebremst'>}
 */
async function pruefeBeimAnmelden({ userId, code, bekannterBrowser }) {
  const zeile = await zeileVon(userId);
  const zaehltFremd = istAppCode(code) && !bekannterBrowser;
  const konto = schutz.kontoVon(userId);
  if (
    zaehltFremd &&
    !(await schutz.verbrauche(konto, schutz.HERKUNFT_CODES_FREMD, schutz.CODES_FREMD))
  ) {
    return 'gebremst';
  }
  if (!(await verbraucheCode(userId, code, zeile))) {
    return 'falsch';
  }
  if (zaehltFremd) {
    await schutz.gibZurueck(konto, schutz.HERKUNFT_CODES_FREMD);
  }
  return 'richtig';
}

/** Ein Code als Bestaetigung in den Einstellungen. 403: die Sitzung ist gueltig. */
async function verlangeCode(userId, code) {
  const zeile = await zeileVon(userId);
  if (!zeile?.aktiv_seit) {
    throw new ConflictError('Der zweite Faktor ist nicht eingeschaltet.');
  }
  if (!(await verbraucheCode(userId, code, zeile))) {
    throw new ForbiddenError(
      'Der Code stimmt nicht oder wurde schon benutzt. Nehmen Sie den nächsten.',
      'ZWEITER_FAKTOR_FALSCH'
    );
  }
}

/** Schritt eins: ein neues Geheimnis, das erst mit `aktiviere` gilt. */
async function richteEin({ userId, username }) {
  const geheimnis = totp.neuesGeheimnis();
  const { rowCount } = await db.query(
    `INSERT INTO public.zweiter_faktor AS z (user_id, geheimnis) VALUES ($1, $2)
     ON CONFLICT (user_id) DO UPDATE
       SET geheimnis = EXCLUDED.geheimnis, letzter_zaehler = 0, angelegt_am = NOW()
     WHERE z.aktiv_seit IS NULL`,
    [userId, encryptToken(geheimnis)]
  );
  if (rowCount === 0) {
    throw new ConflictError('Der zweite Faktor ist schon eingeschaltet.');
  }
  return {
    geheimnis,
    adresse: totp.otpauthAdresse({ geheimnis, konto: username, aussteller: AUSSTELLER }),
  };
}

async function schreibeCodes(client, userId) {
  const codes = Array.from({ length: ANZAHL_CODES }, () => zufallstext(4, 4));
  await client.query('DELETE FROM public.zweiter_faktor_codes WHERE user_id = $1', [userId]);
  await client.query(
    `INSERT INTO public.zweiter_faktor_codes (user_id, pruefsumme)
     SELECT $1, unnest($2::text[])`,
    [userId, codes.map(pruefsumme)]
  );
  return codes;
}

/**
 * Schritt zwei: der erste Code aus der App schaltet ein. Andere Sitzungen enden,
 * die eigene bleibt, und nur dieser Browser bleibt bekannt (`cookie`). Gibt die
 * Wiederherstellungscodes zurueck, dieses eine Mal.
 */
async function aktiviere({ userId, code, sitzung }) {
  const zeile = await zeileVon(userId);
  if (!zeile) {
    throw new NotFoundError('Die Einrichtung wurde noch nicht begonnen.');
  }
  if (zeile.aktiv_seit) {
    throw new ConflictError('Der zweite Faktor ist schon eingeschaltet.');
  }
  if (!istAppCode(code) || !(await verbraucheCode(userId, code, zeile))) {
    throw new ForbiddenError(
      'Der Code stimmt nicht. Nehmen Sie den nächsten und prüfen Sie, ob Telefon und Server ' +
        'dieselbe Uhrzeit haben.',
      'ZWEITER_FAKTOR_FALSCH'
    );
  }
  const { codes, cookie } = await db.transaction(async client => {
    const { rows } = await client.query(
      `UPDATE public.zweiter_faktor z SET aktiv_seit = NOW()
         FROM public.admin_users u
        WHERE z.user_id = $1 AND z.aktiv_seit IS NULL AND u.id = z.user_id
        RETURNING u.id, u.password_hash, z.aktiv_seit AS faktor_seit`,
      [userId]
    );
    if (rows.length === 0) {
      throw new ConflictError('Der zweite Faktor ist schon eingeschaltet.');
    }
    return {
      codes: await schreibeCodes(client, userId),
      cookie: bekanntesGeraet.cookieFuer(rows[0]),
    };
  });
  await blacklistAllUserTokens(userId, { ausser: sitzung });
  await firmenordner.trennePasswort(userId, { immer: true });
  return { codes, cookie };
}

async function neueCodes(userId) {
  return db.transaction(client => schreibeCodes(client, userId));
}

/** Ausschalten. Die Wiederherstellungscodes gehen mit (ON DELETE CASCADE). */
async function schalteAus(userId) {
  const { rowCount } = await db.query('DELETE FROM public.zweiter_faktor WHERE user_id = $1', [
    userId,
  ]);
  return rowCount > 0;
}

/**
 * Am Server ausschalten, ohne Code: der Weg fuer ein verlorenes Telefon. Beendet
 * auch die Sitzungen, denn eine davon kann auf diesem Telefon offen sein.
 */
async function schalteAusAmGeraet(username) {
  const { rows } = await db.query(
    'SELECT id, username FROM public.admin_users WHERE username = $1 OR email = $1',
    [username]
  );
  if (rows.length === 0) {
    throw new NotFoundError(`Benutzer ${username} gibt es nicht`);
  }
  const mensch = rows[0];
  const warAn = await schalteAus(mensch.id);
  await schutz.hebeAuf(mensch.id);
  // Nur die Zeile und nicht `blacklistAllUserTokens`: dies ist ein eigener
  // Prozess, und ohne Zeile lehnt `verifyToken` das Token spaetestens nach einer
  // Minute ab (wie `setzePasswortAmGeraet`).
  await db.query('DELETE FROM public.active_sessions WHERE user_id = $1', [mensch.id]);
  return { id: mensch.id, username: mensch.username, warAn };
}

/** Ein eigenes Passwort fuer den Firmenordner, einmal gezeigt. */
async function neuesOrdnerPasswort(userId) {
  const passwort = zufallstext(5, 4);
  await firmenordner.setzeEigenesPasswort(userId, passwort);
  return passwort;
}

module.exports = {
  istAktiv,
  zustand,
  pruefeBeimAnmelden,
  verlangeCode,
  richteEin,
  aktiviere,
  neueCodes,
  schalteAus,
  schalteAusAmGeraet,
  neuesOrdnerPasswort,
};
