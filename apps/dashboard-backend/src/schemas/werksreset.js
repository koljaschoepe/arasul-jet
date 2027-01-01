const { z } = require('zod');

const STUFEN = ['inhalte', 'auslieferung'];

/**
 * POST /api/werksreset
 *
 * `stufe` hat bewusst keinen Vorgabewert. Ein fehlendes Feld auf einen Wert zu
 * legen hiesse hier, im Zweifel die groessere Zerstoerung zu waehlen.
 * `.strict()` weist zusaetzliche Felder ab: ein Tippfehler wie `modelle` statt
 * `modelleLoeschen` soll auffallen, nicht still ignoriert werden.
 */
const WerksresetBody = z
  .object({
    stufe: z.enum(STUFEN, {
      error: `Stufe fehlt oder ist unbekannt. Erlaubt: ${STUFEN.join(', ')}`,
    }),
    bestaetigung: z
      .string({ error: 'Bestätigung fehlt: der Gerätename muss eingetippt werden' })
      .trim()
      .min(1, 'Bestätigung fehlt: der Gerätename muss eingetippt werden')
      .max(255),
    modelleLoeschen: z.boolean().optional().default(false),
  })
  .strict();

/** GET /api/werksreset/vorschau */
const WerksresetVorschauQuery = z
  .object({
    stufe: z.enum(STUFEN, {
      error: `Stufe fehlt oder ist unbekannt. Erlaubt: ${STUFEN.join(', ')}`,
    }),
    modelle: z.enum(['true', 'false']).optional(),
  })
  .strict();

/** GET /api/werksreset/weitergabe */
const WeitergabeVorschauQuery = z
  .object({ modelle: z.enum(['true', 'false']).optional() })
  .strict();

/**
 * POST /api/werksreset/weitergabe (J81). Strenger als die beiden Stufen: zum
 * Geraetenamen das Passwort, und die ausdrueckliche Antwort auf die Frage, die
 * das Skript von Hand mit dem Wiederherstellungscode stellt. Mit dem Geraet geht
 * der Schluessel aller Kopien ausserhalb.
 */
const WeitergabeBody = z
  .object({
    bestaetigung: WerksresetBody.shape.bestaetigung,
    passwort: z.string({ error: 'Passwort fehlt' }).min(1, 'Passwort fehlt').max(1024),
    kopienVerstanden: z.literal(true, {
      error:
        'Bitte bestätigen: Ohne den Wiederherstellungscode sind alle Kopien außerhalb des Geräts danach unlesbar.',
    }),
    modelleLoeschen: z.boolean().optional().default(false),
  })
  .strict();

/** POST /api/werksreset/weitergabe/stand und /abgeholt */
const WeitergabeKennungBody = z
  .object({ kennung: z.string().regex(/^[0-9a-f]{64}$/, 'Keine gültige Kennung') })
  .strict();

module.exports = {
  WeitergabeVorschauQuery,
  WeitergabeBody,
  WeitergabeKennungBody,
  WerksresetBody,
  WerksresetVorschauQuery,
  STUFEN,
};
