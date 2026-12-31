/**
 * Der externe KI-Zugang des Geraets (J67, Migration 222): EINE Zeile mit
 * Adresse, Schluessel und Modellen, gesetzt vom Administrator.
 *
 * Ob er benutzt wird, entscheidet nicht dieses Modul, sondern `modellWeg.js`.
 *
 * DER SCHLUESSEL LIEGT VERSCHLUESSELT (`utils/tokenCrypto.js`) und verlaesst
 * dieses Modul nur in `fuerAufruf`, kurz vor dem Aufruf. Die Abfrage fuer die
 * Anzeige holt ihn gar nicht erst.
 */

const db = require('../../database');
const logger = require('../../utils/logger');
const { encryptToken, decryptToken } = require('../../utils/tokenCrypto');
const {
  ValidationError,
  NotFoundError,
  ConflictError,
  ServiceUnavailableError,
} = require('../../utils/errors');
const { lokaleKiAn } = require('../../utils/bausteine');
const externesModell = require('./externesModell');

const SICHTBAR = `name, basis_url, modell_text, modell_bild, gleichzeitig, endet_auf,
            (schluessel IS NOT NULL) AS schluessel_hinterlegt, geaendert_am`;

/** Der Zugang fuer die Anzeige, ohne Schluessel; `null`, wenn keiner da ist. */
async function hole() {
  const { rows } = await db.query(`SELECT ${SICHTBAR} FROM public.ki_zugang WHERE id = 1`);
  return rows[0] || null;
}

/** Was die Verwaltung liest: der Zugang und ob das Geraet ihn benutzt. */
async function uebersicht() {
  const zugang = await hole();
  const lokal = lokaleKiAn();
  return { zugang, lokale_ki: lokal, wird_benutzt: Boolean(zugang) && !lokal };
}

/**
 * Den Zugang setzen. `schluessel` hat drei Bedeutungen:
 *   fehlt   der hinterlegte bleibt (niemand kann ihn abtippen, er wird nie gezeigt)
 *   null    keiner, etwa fuer einen Modellserver im eigenen Netz
 *   Text    der neue
 *
 * ZIEHT DIE ADRESSE AUF EINEN ANDEREN SERVER UM, muss der Schluessel neu
 * gesagt werden: der alte ginge sonst an jemanden, fuer den er nicht gedacht ist.
 */
async function setze({ name, basisUrl, schluessel, modellText, modellBild, gleichzeitig, durch }) {
  const vorher = await hole();
  if (
    schluessel === undefined &&
    vorher?.schluessel_hinterlegt &&
    new URL(vorher.basis_url).origin !== new URL(basisUrl).origin
  ) {
    throw new ValidationError(
      'Die Adresse zeigt auf einen anderen Server. Bitte den Schlüssel dafür neu eintragen, oder null, wenn er keinen braucht.'
    );
  }
  const behalten = schluessel === undefined;
  const { rows } = await db.query(
    `INSERT INTO public.ki_zugang
       (id, name, basis_url, schluessel, endet_auf, modell_text, modell_bild, gleichzeitig, geaendert_von)
     VALUES (1, $1, $2, $3, $4, $5, $6, $7, $8)
     ON CONFLICT (id) DO UPDATE
        SET name = EXCLUDED.name,
            basis_url = EXCLUDED.basis_url,
            schluessel = CASE WHEN $9 THEN ki_zugang.schluessel ELSE EXCLUDED.schluessel END,
            endet_auf = CASE WHEN $9 THEN ki_zugang.endet_auf ELSE EXCLUDED.endet_auf END,
            modell_text = EXCLUDED.modell_text,
            modell_bild = EXCLUDED.modell_bild,
            gleichzeitig = EXCLUDED.gleichzeitig,
            geaendert_am = NOW(),
            geaendert_von = EXCLUDED.geaendert_von
     RETURNING ${SICHTBAR}`,
    [
      name,
      basisUrl,
      schluessel ? encryptToken(schluessel) : null,
      schluessel ? schluessel.slice(-4) : null,
      modellText,
      modellBild || null,
      gleichzeitig,
      durch ?? null,
      behalten,
    ]
  );
  logger.info(`KI-Zugang gesetzt: ${name}/${modellText}`);
  return rows[0];
}

/** Den Zugang samt Schluessel entfernen. */
async function entferne() {
  const { rowCount } = await db.query('DELETE FROM public.ki_zugang WHERE id = 1');
  if (rowCount > 0) {
    logger.info('KI-Zugang entfernt');
  }
  return { entfernt: rowCount > 0 };
}

/** Der Zugang MIT Schluessel im Klartext, fuer den Aufruf. `null`, wenn keiner da ist. */
async function fuerAufruf() {
  const { rows } = await db.query(
    `SELECT name, basis_url, schluessel, modell_text, modell_bild, gleichzeitig
       FROM public.ki_zugang WHERE id = 1`
  );
  const z = rows[0];
  if (!z) {
    return null;
  }
  let schluessel = null;
  try {
    schluessel = z.schluessel ? decryptToken(z.schluessel) : null;
  } catch (err) {
    // Nach einer Wiederherstellung mit anderem Geraetegeheimnis.
    logger.error(`KI-Zugang: Schlüssel nicht lesbar: ${err.message}`);
    throw new ServiceUnavailableError(
      'Der Schlüssel des externen KI-Zugangs ist nicht mehr lesbar. Ein Administrator trägt ihn neu ein.'
    );
  }
  return {
    quelle: 'geraet',
    anbieter: z.name,
    modell: z.modell_text,
    modellBild: z.modell_bild || null,
    basisUrl: z.basis_url,
    schluessel,
    gleichzeitig: z.gleichzeitig,
  };
}

/**
 * „Verbindung pruefen": jedes eingetragene Modell bekommt eine kurze Frage ohne
 * Inhalt. Ein Anbieter, der nein sagt, ist ein Ergebnis und kein Fehler der
 * Route, und der Satz dazu spricht den Administrator an, denn nur er sieht die
 * Seite. Mit lokaler KI wird nicht gefragt: dann geht nichts hinaus.
 */
async function pruefe() {
  if (lokaleKiAn()) {
    throw new ConflictError(
      'Auf diesem Gerät ist lokale KI gewählt. Der externe Zugang wird nicht benutzt und deshalb nicht geprüft.'
    );
  }
  const zugang = await fuerAufruf();
  if (!zugang) {
    throw new NotFoundError('Es ist kein externer KI-Zugang eingetragen.');
  }
  const modelle = [...new Set([zugang.modell, zugang.modellBild].filter(Boolean))];
  const geprueft = await Promise.all(
    modelle.map(async modell => {
      const beginn = Date.now();
      let fehler = null;
      try {
        await externesModell.frage({
          zugang: { ...zugang, modell },
          messages: [{ role: 'user', content: 'Antworte mit OK.' }],
          maxTokens: 16,
        });
      } catch (err) {
        fehler = err.fuerAdmin || err.message;
      }
      return { modell, ok: fehler === null, fehler, dauer_ms: Date.now() - beginn };
    })
  );
  return { ok: geprueft.every(g => g.ok), geprueft };
}

module.exports = { hole, uebersicht, setze, entferne, fuerAufruf, pruefe };
