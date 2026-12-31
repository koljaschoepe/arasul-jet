const { z } = require('zod');

function adresseLesen(wert) {
  try {
    return new URL(wert);
  } catch {
    return null;
  }
}

/**
 * PUT /api/ki-zugang (J67). Jeder Anbieter mit OpenAI-kompatibler Schnittstelle;
 * keiner ist voreingestellt. Eine interne Adresse ist erlaubt: ein Modellserver
 * im eigenen Netz ist ein guter Grund fuer diesen Zugang.
 */
const KiZugangBody = z
  .object({
    /** Wie der Anbieter in Verwaltung und Protokoll heisst. */
    name: z.string().trim().min(1, 'Name fehlt').max(60),
    /** Basis-Adresse OHNE `/chat/completions`, z. B. `https://anbieter.example/v1`. */
    basis_url: z
      .string()
      .trim()
      .min(1, 'Basis-Adresse fehlt')
      .max(300)
      .transform(v => v.replace(/\/+$/, ''))
      .refine(v => ['http:', 'https:'].includes(adresseLesen(v)?.protocol), {
        message: 'Die Basis-Adresse beginnt mit http:// oder https://',
      })
      .refine(
        v => {
          const a = adresseLesen(v);
          return !a || !(a.username || a.password || a.search || a.hash);
        },
        { message: 'Die Basis-Adresse enthält keine Zugangsdaten und keine Parameter' }
      ),
    /** Fehlt: der hinterlegte bleibt. `null`: keiner. Er kommt nie wieder heraus. */
    schluessel: z
      .string()
      .trim()
      .min(1)
      .max(500)
      .regex(/^[\x21-\x7e]+$/, 'Der Schlüssel enthält Zeichen, die kein Schlüssel hat')
      .nullable()
      .optional(),
    modell_text: z.string().trim().min(1, 'Modell für Text fehlt').max(120),
    /** Ohne Angabe weist das Geraet Bilder mit einem Satz ab. */
    modell_bild: z.string().trim().min(1).max(120).nullable().default(null),
    /** Wie viele Anfragen zugleich hinausgehen; weitere warten. */
    gleichzeitig: z.number().int().min(1).max(32).default(4),
  })
  .strict();

module.exports = { KiZugangBody };
