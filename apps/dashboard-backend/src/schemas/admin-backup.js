const { z } = require('zod');
const { AppId } = require('./apps');

/**
 * POST /api/backup/wiederherstellung (Phase C9)
 *
 * `bestaetigung` muss das Wort `wiederherstellen` sein. Kein Wahlfeld, kein
 * `true`: dieser Aufruf ersetzt die GANZE Datenbank des Geraets, und ein
 * `{"bestaetigung": true}` schreibt sich in einem Skript versehentlich hin.
 * Ein Wort, das man tippen muss, tippt niemand aus Versehen -- dasselbe
 * Muster wie beim Werksreset und beim Entfernen einer App.
 *
 * `datei` ist ein NAME, kein Pfad. Der Sicherungsordner steht fest; ein Pfad
 * von aussen koennte auf alles zeigen, was der Sicherungs-Container sieht,
 * und das Ergebnis waere eine Datenbank aus unbekannter Quelle. Ohne Angabe
 * gilt die neueste Sicherung.
 *
 * `stand` (M5) nennt einen Stand der Sicherung mit seiner Kennung aus
 * `GET /api/backup/sicherungen` (Zeilen mit `art: "stand"`); die ersten acht
 * Zeichen reichen. Ohne `stand` und ohne `datei` gilt der neueste Stand.
 * `datei` nimmt eine Datei aus den Tagesordnern von vor M5. Beides zusammen
 * geht nicht.
 */
/**
 * Woher zurueckgeholt wird (J37): vom angesteckten Datentraeger, von diesem
 * Geraet oder vom Ziel ausser Haus (J76). Ein Wort aus einer festen Liste, kein Pfad.
 */
const Quelle = z.enum(['lokal', 'extern', 'ziel']);

/**
 * Der Wiederherstellungscode (J37): nur noetig, wenn der Schluessel dieses
 * Geraets nicht zur Sicherung passt. Buchstaben, Ziffern, Leerzeichen und
 * Striche -- nichts, was eine Shell oder ein Dateiname je deuten koennte. Er
 * geht nicht in die Befehlszeile, sondern in die Umgebung des Aufrufs.
 */
const Wiederherstellungscode = z
  .string()
  .trim()
  .max(100)
  .regex(
    /^[A-Za-z0-9 -]*$/,
    'Der Wiederherstellungscode besteht nur aus Buchstaben, Ziffern und Strichen'
  )
  .optional();

/**
 * Das Passwort des angemeldeten Administrators (Auftrag
 * sicherung-zurueckholen, M5). Jedes Zurueckholen verlangt es; geprueft wird
 * es in der Route (`passwordService.bestaetigePasswort`). Es geht nie in ein
 * Protokoll.
 */
const Passwort = z.string().min(1, 'Zum Bestätigen fehlt Ihr Passwort').max(256);

/** Die Kennung eines Stands (`GET /api/backup/staende`), die ersten acht Zeichen reichen. */
const StandKennung = z
  .string()
  .trim()
  .regex(/^[0-9a-f]{8,64}$/, 'Die Kennung eines Stands: 8 bis 64 Zeichen aus 0-9 und a-f');

const WiederherstellungBody = z
  .object({
    datei: z
      .string()
      .trim()
      .max(255)
      .regex(
        /^[A-Za-z0-9._-]+$/,
        'Nur der Name der Sicherung, kein Pfad (Buchstaben, Ziffern, Punkt, Strich, Unterstrich)'
      )
      .optional(),
    stand: StandKennung.optional(),
    quelle: Quelle.default('lokal'),
    wiederherstellungscode: Wiederherstellungscode,
    passwort: Passwort,
    bestaetigung: z.literal('wiederherstellen', {
      error:
        'Zum Bestätigen muss das Feld `bestaetigung` das Wort "wiederherstellen" enthalten. ' +
        'Dieser Aufruf ersetzt die ganze Datenbank.',
    }),
  })
  .strict()
  .refine(leib => !(leib.stand && leib.datei), {
    message: 'Entweder `stand` oder `datei`, nicht beides',
    path: ['stand'],
  });

/**
 * POST /api/backup/wiederherstellung/app/:id (J35, M5)
 *
 * Die Daten EINER App. Bestaetigt wird seit dem Auftrag
 * sicherung-zurueckholen mit dem PASSWORT des Administrators; `bestaetigung`
 * (die Kennung, abgetippt) geht noch, ist aber kein Ersatz dafuer. `stand_id`
 * nennt den Zeitpunkt (einen Stand aus `GET /api/backup/staende`), ohne ihn
 * gilt der neueste. `stand` engt auf Test oder Live ein; ohne ihn kommen
 * beide, soweit gesichert.
 */
const AppWiederherstellungParams = z.object({ id: AppId }).strict();

const AppWiederherstellungBody = z
  .object({
    passwort: Passwort,
    bestaetigung: z.string().trim().min(1).max(100).optional(),
    stand_id: StandKennung.optional(),
    stand: z.enum(['test', 'live']).optional(),
    quelle: Quelle.default('lokal'),
    // Mit dem Paket der App (ihr Frontend und Backend aus dem Archiv) oder nur
    // ihre Daten. Vorgabe: mit Paket -- eine App ohne ihr Paket laeuft nicht.
    paket: z.boolean().default(true),
    wiederherstellungscode: Wiederherstellungscode,
  })
  .strict();

/**
 * POST /api/backup/wiederherstellung/bereich/:kennung (Auftrag
 * sicherung-zurueckholen, M5): die Dateien EINES Bereichs des Firmenordners
 * auf den Stand `stand_id`. Die Kennung ist die des Bereichs
 * (`firmenordner_ordner.kennung`, zugleich sein Ordnername auf der Platte).
 */
const BereichWiederherstellungParams = z
  .object({
    kennung: z
      .string()
      .regex(/^[a-z0-9][a-z0-9-]{0,38}[a-z0-9]$/, 'Die Kennung eines Bereichs (a-z, 0-9, Strich)'),
  })
  .strict();

const BereichWiederherstellungBody = z
  .object({
    passwort: Passwort,
    stand_id: StandKennung.optional(),
    quelle: Quelle.default('lokal'),
    wiederherstellungscode: Wiederherstellungscode,
  })
  .strict();

/** GET /api/backup/staende: die Staende einer Quelle. */
const StaendeQuery = z.object({ quelle: Quelle.default('lokal') }).strict();

/**
 * Das Ziel ausser Haus (J76), ueber SFTP oder S3. Dieselben Regeln prueft
 * `ausser-haus.sh` noch einmal, bevor etwas davon in eine Konfiguration von ssh
 * oder in einen Aufruf von restic geht: kein Leerzeichen, kein Umbruch, kein
 * fuehrender Strich.
 */
const ZielPfad = z
  .string()
  .trim()
  .max(200)
  .regex(
    /^(?!-|~)(?!.*(?:^|\/)\.\.(?:\/|$))[A-Za-z0-9._~/-]*$/,
    'Der Ordner besteht aus Buchstaben, Ziffern, Punkt, Strich, Unterstrich und Schrägstrich'
  )
  .default('');

const ZielSftp = z
  .object({
    art: z.literal('sftp'),
    host: z
      .string()
      .trim()
      .regex(/^[A-Za-z0-9:][A-Za-z0-9.:-]{0,252}$/, 'Die Adresse des Servers, ohne sftp:// davor'),
    port: z.coerce.number().int().min(1).max(65535).default(22),
    benutzer: z
      .string()
      .trim()
      .regex(
        /^[A-Za-z0-9_][A-Za-z0-9._@+-]{0,63}$/,
        'Der Benutzername enthält Zeichen, die hier nicht gehen'
      ),
    pfad: ZielPfad,
    passwort: z
      .string()
      .max(1024)
      .regex(/^[^\r\n]*$/, 'Das Passwort steht in einer Zeile')
      .optional(),
    // Ein privater SSH-Schluessel ohne Passphrase, statt des Passworts.
    ssh_schluessel: z
      .string()
      .trim()
      .max(20000)
      .regex(
        /^(-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]+-----END [A-Z ]*PRIVATE KEY-----)?$/,
        'Der private Schlüssel beginnt mit „-----BEGIN“ und endet mit „PRIVATE KEY-----“'
      )
      .optional(),
    // Was der Mensch bestaetigt hat. Ohne ihn nennt die Pruefung den Fingerabdruck.
    fingerabdruck: z
      .string()
      .trim()
      .regex(/^(SHA256:[A-Za-z0-9+/=]{20,60})?$/, 'Ein Fingerabdruck beginnt mit SHA256:')
      .optional(),
  })
  .strict()
  .refine(ziel => Boolean(ziel.passwort || ziel.ssh_schluessel), {
    message: 'Es fehlt das Passwort oder ein SSH-Schlüssel',
    path: ['passwort'],
  });

const ZielS3 = z
  .object({
    art: z.literal('s3'),
    endpunkt: z
      .string()
      .trim()
      .transform(wert => wert.replace(/\/+$/, ''))
      .pipe(
        z
          .string()
          .regex(
            /^https:\/\/[A-Za-z0-9][A-Za-z0-9.-]{0,252}(:\d{1,5})?$/,
            'Die Adresse beginnt mit https:// und endet nach dem Namen des Servers'
          )
      ),
    bucket: z
      .string()
      .trim()
      .regex(
        /^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/,
        'Der Bucket besteht aus Kleinbuchstaben, Ziffern, Punkt und Strich'
      ),
    region: z
      .string()
      .trim()
      .regex(/^[A-Za-z0-9-]{0,64}$/, 'Die Region besteht aus Buchstaben, Ziffern und Strich')
      .default(''),
    pfad: ZielPfad,
    zugangs_id: z
      .string()
      .trim()
      .regex(/^[!-~]{1,256}$/, 'Die Zugangs-ID fehlt oder enthält Leerzeichen'),
    geheimnis: z
      .string()
      .trim()
      .regex(/^[!-~]{1,256}$/, 'Der geheime Schlüssel fehlt oder enthält Leerzeichen'),
  })
  .strict();

const Ziel = z.discriminatedUnion('art', [ZielSftp, ZielS3]);

/** POST /api/backup/ziel/pruefen */
const ZielPruefenBody = z.object({ ziel: Ziel }).strict();
/** PUT /api/backup/ziel */
const ZielSetzenBody = z.object({ ziel: Ziel, passwort: Passwort }).strict();
/** POST /api/backup/ziel/entfernen und /ziel/schluessel */
const NurPasswortBody = z.object({ passwort: Passwort }).strict();
/** POST /api/backup/ziel/uebertragen */
const ZielUebertragenBody = z.object({ fortsetzen: z.boolean().default(false) }).strict();
/** POST /api/backup/ziel/staende */
const ZielStaendeBody = z.object({ wiederherstellungscode: Wiederherstellungscode }).strict();

/** POST /api/backup/alte/loeschen (J86): Kennung und Kennzeichen aus `weitereKopien.alte`. */
const AlteLoeschenBody = z
  .object({
    id: z
      .string()
      .regex(
        /^(lokal|extern):(staende-[0-9a-f]{16}|tagesordner)$/,
        'Die Kennung einer alten Sicherung aus dem Status'
      ),
    kennzeichen: z
      .string()
      .regex(/^[0-9a-f]{16}$/, 'Das Kennzeichen der alten Sicherung aus dem Status'),
    passwort: Passwort,
  })
  .strict();

module.exports = {
  AlteLoeschenBody,
  ZielPruefenBody,
  ZielSetzenBody,
  ZielUebertragenBody,
  ZielStaendeBody,
  NurPasswortBody,
  WiederherstellungBody,
  AppWiederherstellungParams,
  AppWiederherstellungBody,
  BereichWiederherstellungParams,
  BereichWiederherstellungBody,
  StaendeQuery,
};
