/**
 * Die Schluessel fuer das Ara-Kit, nur fuer den Administrator (J83).
 *
 *   GET    /api/kit-schluessel      -- alle gueltigen, mit Herkunft und letzter Nutzung
 *   POST   /api/kit-schluessel      -- einen anlegen, auf Wunsch statt eines bisherigen
 *   DELETE /api/kit-schluessel/:id  -- einen davon widerrufen
 *
 * Den Klartext nennt nur die Antwort auf das Anlegen, und nur dieses eine Mal.
 */
const express = require('express');
const router = express.Router();
const { requireAuth, requireRole } = require('../../middleware/auth');
const { asyncHandler } = require('../../middleware/errorHandler');
const { validateBody, validateParams } = require('../../middleware/validate');
const { createUserRateLimiter } = require('../../middleware/rateLimit');
const { logSecurityEvent } = require('../../utils/auditLog');
const { NotFoundError } = require('../../utils/errors');
const { KitSchluesselBody, KitSchluesselParams } = require('../../schemas/kitSchluessel');
const kitSchluessel = require('../../services/auth/kitSchluessel');

const anlegenLimiter = createUserRateLimiter(20, 60 * 1000, 'kit-schluessel');

const vermerke = (req, action, details) =>
  logSecurityEvent({
    userId: req.user.id,
    action,
    details,
    ipAddress: req.ip,
    requestId: req.headers['x-request-id'],
  });

router.get(
  '/',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    res.json({ data: await kitSchluessel.liste(), timestamp: new Date().toISOString() });
  })
);

router.post(
  '/',
  requireAuth,
  requireRole('admin'),
  anlegenLimiter,
  validateBody(KitSchluesselBody),
  asyncHandler(async (req, res) => {
    const { name, bereich, ersetzt } = req.body;
    const neu = await kitSchluessel.legeAn({ name, bereich, ersetzt, durch: req.user.id });
    await vermerke(req, 'kit_schluessel_angelegt', {
      schluesselId: neu.id,
      name,
      praefix: neu.praefix,
      bereich,
      ...(neu.ersetzt && { ersetzt: neu.ersetzt }),
    });
    res.status(201).json({ data: neu, timestamp: new Date().toISOString() });
  })
);

router.delete(
  '/:id',
  requireAuth,
  requireRole('admin'),
  validateParams(KitSchluesselParams),
  asyncHandler(async (req, res) => {
    const weg = await kitSchluessel.widerrufe(req.params.id);
    if (!weg) {
      throw new NotFoundError('Diesen Schlüssel gibt es nicht, oder er gilt nicht mehr.');
    }
    await vermerke(req, 'kit_schluessel_widerrufen', {
      schluesselId: weg.id,
      name: weg.name,
      praefix: weg.praefix,
    });
    res.json({ data: weg, timestamp: new Date().toISOString() });
  })
);

module.exports = router;
