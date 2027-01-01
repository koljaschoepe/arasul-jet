/**
 * Der eigene zweite Faktor (J75), unter `/api/auth/zweiter-faktor`.
 *
 * Einrichten darf ihn die Verwaltung; im oeffentlichen Betrieb muss sie (J71,
 * `services/auth/oeffentlich.js`). Ansehen und ausschalten darf ihn jeder,
 * der einen hat, auch wer das Recht „Verwaltung" inzwischen abgegeben hat.
 * Die Codes bei der Anmeldung prueft `services/auth/anmeldung.js`.
 */

const express = require('express');
const router = express.Router();
const { requireAuth, requireRole, invalidateUserCache } = require('../middleware/auth');
const { createUserRateLimiter } = require('../middleware/rateLimit');
const { asyncHandler } = require('../middleware/errorHandler');
const { validateBody } = require('../middleware/validate');
const { EinrichtenBody, AktivierenBody, BestaetigenBody } = require('../schemas/zweiterFaktor');
const zweiterFaktor = require('../services/auth/zweiterFaktor');
const { setzeCookie } = require('../services/auth/bekanntesGeraet');
const { bestaetigeMitProtokoll } = require('../services/auth/passwortBestaetigung');
const { istOeffentlich } = require('../services/auth/oeffentlich');
const firmenordner = require('../services/firmenordner/ordnerVerwaltung');
const { logSecurityEvent } = require('../utils/auditLog');

const bremse = createUserRateLimiter(10, 15 * 60 * 1000, 'zweiter-faktor');

const merke = (req, action) =>
  logSecurityEvent({
    userId: req.user.id,
    action,
    ipAddress: req.ip,
    requestId: req.headers['x-request-id'],
  });

const mitPasswort = (req, action) =>
  bestaetigeMitProtokoll({
    userId: req.user.id,
    passwort: req.body.passwort,
    action,
    ipAddress: req.ip,
    requestId: req.headers['x-request-id'],
  });

/** Was hier einmal gezeigt wird, soll in keinem Zwischenspeicher liegen. */
function antworte(res, data) {
  res.set('Cache-Control', 'no-store');
  res.json({ data, timestamp: new Date().toISOString() });
}

/** GET / — ist er an, seit wann, wie viele Wiederherstellungscodes sind uebrig. */
router.get(
  '/',
  requireAuth,
  requireRole('admin', 'mitarbeiter'),
  asyncHandler(async (req, res) => {
    const zustand = await zweiterFaktor.zustand(req.user.id);
    // Pflicht im oeffentlichen Betrieb (J71): die Oberflaeche nennt ihn dann nicht freiwillig.
    antworte(res, { ...zustand, pflicht: istOeffentlich() && req.user.role === 'admin' });
  })
);

/** POST /einrichten — Geheimnis und Adresse fuer den QR-Code. Gilt erst nach `/aktivieren`. */
router.post(
  '/einrichten',
  requireAuth,
  requireRole('admin'),
  bremse,
  validateBody(EinrichtenBody),
  asyncHandler(async (req, res) => {
    await mitPasswort(req, 'zweiter_faktor_einrichten');
    antworte(
      res,
      await zweiterFaktor.richteEin({ userId: req.user.id, username: req.user.username })
    );
  })
);

/** POST /aktivieren — der erste Code schaltet ein und gibt die Wiederherstellungscodes. */
router.post(
  '/aktivieren',
  requireAuth,
  requireRole('admin'),
  bremse,
  validateBody(AktivierenBody),
  asyncHandler(async (req, res) => {
    const { codes, cookie } = await zweiterFaktor.aktiviere({
      userId: req.user.id,
      code: req.body.einmalcode,
      sitzung: req.tokenData.jti,
    });
    // Im oeffentlichen Betrieb oeffnet sich jetzt der Rest (J71), ohne eine Minute Warten.
    invalidateUserCache(req.user.id);
    // Dieser Browser hat eben einen Code gezeigt und bleibt deshalb bekannt.
    setzeCookie(res, cookie);
    merke(req, 'zweiter_faktor_an');
    antworte(res, { codes });
  })
);

/** POST /codes — neue Wiederherstellungscodes, die alten gelten nicht mehr. */
router.post(
  '/codes',
  requireAuth,
  requireRole('admin', 'mitarbeiter'),
  bremse,
  validateBody(BestaetigenBody),
  asyncHandler(async (req, res) => {
    await mitPasswort(req, 'zweiter_faktor_codes');
    await zweiterFaktor.verlangeCode(req.user.id, req.body.einmalcode);
    const codes = await zweiterFaktor.neueCodes(req.user.id);
    merke(req, 'zweiter_faktor_codes_neu');
    antworte(res, { codes });
  })
);

/** POST /ordner-passwort — ein eigenes Passwort fuer den Firmenordner, einmal gezeigt. */
router.post(
  '/ordner-passwort',
  requireAuth,
  requireRole('admin', 'mitarbeiter'),
  bremse,
  validateBody(BestaetigenBody),
  asyncHandler(async (req, res) => {
    await mitPasswort(req, 'zweiter_faktor_ordner_passwort');
    await zweiterFaktor.verlangeCode(req.user.id, req.body.einmalcode);
    const passwort = await zweiterFaktor.neuesOrdnerPasswort(req.user.id);
    merke(req, 'zweiter_faktor_ordner_passwort');
    antworte(res, { passwort });
  })
);

/** POST /aus — ausschalten, mit Passwort und Code. */
router.post(
  '/aus',
  requireAuth,
  requireRole('admin', 'mitarbeiter'),
  bremse,
  validateBody(BestaetigenBody),
  asyncHandler(async (req, res) => {
    await mitPasswort(req, 'zweiter_faktor_aus');
    await zweiterFaktor.verlangeCode(req.user.id, req.body.einmalcode);
    await zweiterFaktor.schalteAus(req.user.id);
    invalidateUserCache(req.user.id);
    // Ab jetzt gilt im Firmenordner wieder das Passwort der Anmeldung.
    await firmenordner.spiegleBeiAnmeldung({
      benutzerId: req.user.id,
      username: req.user.username,
      email: req.user.email,
      passwort: req.body.passwort,
    });
    merke(req, 'zweiter_faktor_aus');
    antworte(res, { aktiv: false });
  })
);

module.exports = router;
