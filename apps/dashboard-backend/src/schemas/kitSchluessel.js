/** Die Schluessel fuer das Ara-Kit in der Verwaltung (J83). */
const { z } = require('zod');
const { KIT_BEREICHE } = require('../config/apiBereiche');

const Nummer = z.coerce.number().int().positive().max(2147483647);

const KitSchluesselBody = z
  .object({
    name: z
      .string({ error: 'Bitte einen Namen angeben.' })
      .trim()
      .min(1, 'Bitte einen Namen angeben.')
      .max(100, 'Der Name ist zu lang, höchstens 100 Zeichen.'),
    bereich: z.enum(KIT_BEREICHE, {
      error: `Unbekannter Bereich. Erlaubt: ${KIT_BEREICHE.join(', ')}`,
    }),
    // Die Nummer des Schluessels, den der neue abloest.
    ersetzt: Nummer.optional(),
  })
  .strict();

const KitSchluesselParams = z.object({ id: Nummer });

module.exports = { KitSchluesselBody, KitSchluesselParams };
