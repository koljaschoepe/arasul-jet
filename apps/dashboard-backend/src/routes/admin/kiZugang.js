/**
 * Der externe KI-Zugang des Geraets (J67), nur fuer den Administrator.
 *
 *   GET    /api/ki-zugang          -- was eingetragen ist, ohne Schluessel
 *   PUT    /api/ki-zugang          -- setzen
 *   DELETE /api/ki-zugang          -- entfernen, samt Schluessel
 *   POST   /api/ki-zugang/pruefen  -- eine kurze Frage an jedes Modell
 *
 * Benutzt wird er nur ohne lokale KI (`services/llm/modellWeg.js`).
 */

const express = require('express');
const router = express.Router();
const { requireAuth, requireRole } = require('../../middleware/auth');
const { asyncHandler } = require('../../middleware/errorHandler');
const { validateBody } = require('../../middleware/validate');
const { createUserRateLimiter } = require('../../middleware/rateLimit');
const { logSecurityEvent } = require('../../utils/auditLog');
const { KiZugangBody } = require('../../schemas/kiZugang');
const kiZugang = require('../../services/llm/kiZugang');

// Jede Pruefung ist eine bezahlte Anfrage beim Anbieter.
const pruefLimiter = createUserRateLimiter(10, 60 * 1000, 'ki-zugang');

router.get(
  '/',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    res.json({ data: await kiZugang.uebersicht(), timestamp: new Date().toISOString() });
  })
);

router.put(
  '/',
  requireAuth,
  requireRole('admin'),
  validateBody(KiZugangBody),
  asyncHandler(async (req, res) => {
    const zugang = await kiZugang.setze({
      name: req.body.name,
      basisUrl: req.body.basis_url,
      schluessel: req.body.schluessel,
      modellText: req.body.modell_text,
      modellBild: req.body.modell_bild,
      gleichzeitig: req.body.gleichzeitig,
      durch: req.user.id,
    });
    // Der Schluessel steht in keinem Protokoll, nur seine letzten vier Zeichen.
    logSecurityEvent({
      userId: req.user.id,
      action: 'ki_zugang_gesetzt',
      details: {
        anbieter: zugang.name,
        basis_url: zugang.basis_url,
        modell_text: zugang.modell_text,
        modell_bild: zugang.modell_bild,
        schluessel_endet_auf: zugang.endet_auf,
      },
      ipAddress: req.ip,
      requestId: req.headers['x-request-id'],
    });
    res.json({ data: await kiZugang.uebersicht(), timestamp: new Date().toISOString() });
  })
);

router.delete(
  '/',
  requireAuth,
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const data = await kiZugang.entferne();
    logSecurityEvent({
      userId: req.user.id,
      action: 'ki_zugang_entfernt',
      details: data,
      ipAddress: req.ip,
      requestId: req.headers['x-request-id'],
    });
    res.json({ data, timestamp: new Date().toISOString() });
  })
);

router.post(
  '/pruefen',
  requireAuth,
  requireRole('admin'),
  pruefLimiter,
  asyncHandler(async (req, res) => {
    res.json({ data: await kiZugang.pruefe(), timestamp: new Date().toISOString() });
  })
);

module.exports = router;
