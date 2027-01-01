/**
 * Die Pruefung einer Anmeldung mit Name und Passwort, und mit Code, wenn der
 * zweite Faktor an ist (J75). Die Route stellt danach die Sitzung aus.
 *
 * Name, Adresse und Passwort werden fuer jedes Konto gleich behandelt, auch
 * fuer eines, das es nicht gibt: gleiche Antwort, gleiche Rechenzeit.
 */

const db = require('../../database');
const logger = require('../../utils/logger');
const { PROFIL_SPALTEN } = require('../../utils/profil');
const { verifyPassword } = require('../../utils/password');
const { UnauthorizedError, ForbiddenError, ZweiterFaktorError } = require('../../utils/errors');
const bekanntesGeraet = require('./bekanntesGeraet');
const schutz = require('./anmeldeSchutz');
const zweiterFaktor = require('./zweiterFaktor');

/** bcrypt (12 Runden) eines weggeworfenen Zufallswerts: kein Passwort passt darauf. */
const KEIN_KONTO = '$2b$12$rXzo9Tqw.oTQ0fJ6AAOZyuAH0GJ.0aQpapEYY2VyYErvxSESLt3p6';

const CODE_SAETZE = {
  falsch: ['ZWEITER_FAKTOR_FALSCH', 'Der Code stimmt nicht oder wurde schon benutzt.'],
  gebremst: [
    'ZWEITER_FAKTOR_GEBREMST',
    'Für dieses Konto gab es zu viele falsche Codes. Nehmen Sie einen Wiederherstellungscode ' +
      'oder einen Browser, in dem Sie sich schon mit Code angemeldet haben.',
  ],
};

/** `login_attempts.username` fasst 50 Zeichen, eine E-Mail-Adresse kann laenger sein. */
async function protokolliere({ name, ipAddress, userAgent, erfolg }) {
  await db.query(
    `INSERT INTO public.login_attempts (username, ip_address, success, user_agent)
     VALUES (left($1, 50), $2, $3, $4)`,
    [name, ipAddress, erfolg, userAgent]
  );
}

/**
 * @returns {Promise<{user: object, mitCode: boolean, cookie: object}>} der Mensch
 *   und das Cookie, an dem dieser Browser kuenftig zu erkennen ist
 */
async function pruefeAnmeldung({ username, password, einmalcode, ipAddress, userAgent, cookies }) {
  // `username` ist hier Benutzername ODER E-Mail (Phase C1): der Mitarbeiter
  // bekommt beides und soll sich nicht merken muessen, was das Merkmal ist.
  const { rows } = await db.query(
    `SELECT id, username, password_hash, email, role, is_active, passwort_vom_admin, theme,
            transparenz_reduziert, sprache, ${PROFIL_SPALTEN},
            (SELECT z.aktiv_seit FROM public.zweiter_faktor z WHERE z.user_id = admin_users.id)
              AS faktor_seit
       FROM admin_users WHERE username = $1 OR email = $1`,
    [username]
  );
  const user = rows[0] || null;
  const name = user ? user.username : username;
  const konto = user ? schutz.kontoVon(user.id) : `name:${username.toLowerCase()}`;
  const kennung = user ? bekanntesGeraet.kennungFuer(cookies, user) : null;
  const herkunft = kennung ? `browser:${kennung}` : schutz.herkunftVonAdresse(ipAddress);

  if (!(await schutz.verbrauche(konto, herkunft, schutz.ANMELDUNG))) {
    logger.warn(`Login attempt for locked account: ${name} from ${ipAddress}`);
    throw new ForbiddenError(
      'Von hier aus gab es für dieses Konto zu viele Fehlversuche. Es ist hier für 15 Minuten gesperrt.',
      'ACCOUNT_LOCKED'
    );
  }

  const passwortStimmt = await verifyPassword(password, user ? user.password_hash : KEIN_KONTO);
  if (!user || !passwortStimmt) {
    await protokolliere({ name, ipAddress, userAgent, erfolg: false });
    logger.warn(`Failed login attempt for user: ${name} from ${ipAddress}`);
    throw new UnauthorizedError('Benutzername oder Passwort stimmt nicht.');
  }

  if (!user.is_active) {
    await schutz.gibZurueck(konto, herkunft);
    logger.warn(`Login attempt for inactive account: ${name} from ${ipAddress}`);
    throw new ForbiddenError('Dieses Konto ist stillgelegt.', 'ACCOUNT_DISABLED');
  }

  const mitCode = await zweiterFaktor.istAktiv(user.id);
  user.zweiter_faktor = mitCode;
  if (mitCode && !einmalcode) {
    await schutz.gibZurueck(konto, herkunft);
    throw new ZweiterFaktorError('Bitte geben Sie den Code aus Ihrer Authenticator-App ein.');
  }
  if (mitCode) {
    const urteil = await zweiterFaktor.pruefeBeimAnmelden({
      userId: user.id,
      code: einmalcode,
      bekannterBrowser: Boolean(kennung),
    });
    if (urteil !== 'richtig') {
      await protokolliere({ name, ipAddress, userAgent, erfolg: false });
      logger.warn(`Second factor rejected (${urteil}) for user: ${name} from ${ipAddress}`);
      const [code, satz] = CODE_SAETZE[urteil];
      throw new ZweiterFaktorError(satz, code);
    }
  }

  await schutz.vergiss(konto, herkunft);
  await protokolliere({ name, ipAddress, userAgent, erfolg: true });
  await db.query(
    `UPDATE admin_users SET last_login = NOW(), login_attempts = 0, locked_until = NULL
      WHERE id = $1`,
    [user.id]
  );
  return { user, mitCode, cookie: bekanntesGeraet.cookieFuer(user, kennung) };
}

module.exports = { pruefeAnmeldung };
