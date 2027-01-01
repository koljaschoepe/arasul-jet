/**
 * Werksreset, Plan 023 B5.
 *
 * Zwei Endpunkte fuer die beiden Stufen, beide nur für Administratoren. Die Vorschau ist kein Beiwerk,
 * sie ist der Nachweis: sie sagt vorher, welche Tabelle wie viele Zeilen
 * verliert, und sie meldet, wenn der Reset etwas nicht einordnen kann.
 *
 * Die Stufe hat in beiden Verträgen keinen Vorgabewert. Ein fehlendes Feld auf
 * einen Wert zu legen hieße hier, im Zweifel die größere Zerstörung zu wählen.
 */

const express = require('express');
const router = express.Router();
const { requireAuth, requireRole } = require('../../middleware/auth');
const { createUserRateLimiter, probeLimiter } = require('../../middleware/rateLimit');
const { validateBody, validateQuery } = require('../../middleware/validate');
const { asyncHandler } = require('../../middleware/errorHandler');
const { logSecurityEvent } = require('../../utils/auditLog');
const logger = require('../../utils/logger');
const werksreset = require('../../services/werksreset/werksreset');
const weitergabe = require('../../services/werksreset/weitergabe');
const { bestaetigeMitProtokoll } = require('../../services/auth/passwortBestaetigung');
const {
  WerksresetBody,
  WerksresetVorschauQuery,
  WeitergabeVorschauQuery,
  WeitergabeBody,
  WeitergabeKennungBody,
} = require('../../schemas/werksreset');

// Fünf Aufrufe je Stunde und Nutzer. Der Gerätename als Bestätigung schützt
// gegen den Fehlgriff, nicht gegen eine übernommene Sitzung, die den Endpunkt in
// einer Schleife aufruft. Gezählt werden ALLE Aufrufe, auch die mit falsch
// getipptem Gerätenamen: die Bremse steht vor der Prüfung. Deshalb fünf und
// nicht zwei, sonst sperrt sich aus, wer sich zweimal vertippt, ohne dass je
// etwas gelöscht wurde.
const werksresetLimiter = createUserRateLimiter(5, 60 * 60 * 1000, 'werksreset');

// Die Vorschau ändert nichts, zählt aber achtzig Tabellen ab. Zwanzig Aufrufe
// in fünf Minuten sind für einen Menschen reichlich und für eine Schleife wenig.
const vorschauLimiter = createUserRateLimiter(20, 5 * 60 * 1000, 'werksreset-vorschau');

// GET /api/werksreset/vorschau?stufe=auslieferung&modelle=true
router.get(
  '/vorschau',
  requireAuth,
  requireRole('admin'),
  vorschauLimiter,
  validateQuery(WerksresetVorschauQuery),
  asyncHandler(async (req, res) => {
    res.json(
      await werksreset.vorschau({
        stufe: req.query.stufe,
        modelleLoeschen: req.query.modelle === 'true',
      })
    );
  })
);

// POST /api/werksreset
router.post(
  '/',
  requireAuth,
  requireRole('admin'),
  werksresetLimiter,
  validateBody(WerksresetBody),
  asyncHandler(async (req, res) => {
    const { stufe, bestaetigung, modelleLoeschen } = req.body;

    const bericht = await werksreset.ausfuehren({
      stufe,
      bestaetigung,
      modelleLoeschen,
      ausgeloestVon: req.user?.username || `id ${req.user?.id}`,
    });

    // Nach `auslieferung` ist das Prüfprotokoll selbst geleert. Der Eintrag
    // danach ist die erste Zeile des neuen Geräts und hält fest, warum es leer ist.
    // Best-Effort (.catch): der Reset ist gelaufen; ein fehlender Prüfeintrag
    // steht im Log, die Antwort mit dem Bericht geht trotzdem.
    await logSecurityEvent({
      userId: req.user?.id ?? null,
      action: 'werksreset',
      ipAddress: req.ip,
      details: {
        stufe,
        modelleLoeschen,
        zeilen: bericht.zeilenGesamt,
        dauerMs: bericht.dauerMs,
        ausgeloestVon: bericht.ausgeloestVon,
      },
    }).catch(err => logger.warn(`[werksreset] Prüfeintrag nicht geschrieben: ${err.message}`));

    res.json(bericht);
  })
);

/*
 * Der dritte Weg (J81): alles loeschen vor Rueckgabe oder Verkauf. Eigene Pfade
 * statt einer dritten Stufe, damit sich niemand mit einem Wort vertut, das zwei
 * Buchstaben neben dem gemeinten steht.
 */

// GET /api/werksreset/weitergabe?modelle=true — was geht, was bleibt.
router.get(
  '/weitergabe',
  requireAuth,
  requireRole('admin'),
  vorschauLimiter,
  validateQuery(WeitergabeVorschauQuery),
  asyncHandler(async (req, res) => {
    res.json(await weitergabe.vorschau({ modelleLoeschen: req.query.modelle === 'true' }));
  })
);

// POST /api/werksreset/weitergabe — startet das Loeschen am Host.
router.post(
  '/weitergabe',
  requireAuth,
  requireRole('admin'),
  werksresetLimiter,
  validateBody(WeitergabeBody),
  asyncHandler(async (req, res) => {
    const { bestaetigung, passwort, modelleLoeschen } = req.body;
    await weitergabe.pruefe({ bestaetigung });
    await bestaetigeMitProtokoll({
      userId: req.user.id,
      passwort,
      action: 'weitergabe',
      ipAddress: req.ip,
    });
    const { kennung } = await weitergabe.starte({
      bestaetigung,
      modelleLoeschen,
      ausgeloestVon: req.user.username,
    });
    res.status(202).json({ kennung });
  })
);

// POST /api/werksreset/weitergabe/stand — ohne Anmeldung, die gibt es dann nicht
// mehr. Als POST, damit die Kennung in keinem Zugriffsprotokoll steht.
router.post(
  '/weitergabe/stand',
  probeLimiter,
  validateBody(WeitergabeKennungBody),
  asyncHandler(async (req, res) => {
    res.json(await weitergabe.stand(req.body.kennung));
  })
);

// POST /api/werksreset/weitergabe/abgeholt — das Ergebnis steht im Browser.
router.post(
  '/weitergabe/abgeholt',
  probeLimiter,
  validateBody(WeitergabeKennungBody),
  asyncHandler(async (req, res) => {
    await weitergabe.abgeholt(req.body.kennung);
    res.json({ ok: true });
  })
);

module.exports = router;
