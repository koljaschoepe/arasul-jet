const { z } = require('zod');

/** Code aus der App oder Wiederherstellungscode. Der Name steht in `middleware/audit.js`. */
const Einmalcode = z
  .string({ error: 'Der Code fehlt.' })
  .trim()
  .min(1, 'Der Code fehlt.')
  .max(64, 'Der Code ist zu lang.');

const Passwort = z.string({ error: 'Das Passwort fehlt.' }).min(1, 'Das Passwort fehlt.').max(256);

const EinrichtenBody = z.object({ passwort: Passwort }).strict();
const AktivierenBody = z.object({ einmalcode: Einmalcode }).strict();
const BestaetigenBody = z.object({ passwort: Passwort, einmalcode: Einmalcode }).strict();

module.exports = { Einmalcode, EinrichtenBody, AktivierenBody, BestaetigenBody };
