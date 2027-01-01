/**
 * License Service — Hardware-bound offline license validation
 *
 * License keys are signed JWT-like tokens (actually signed JSON) containing:
 *   - customer name, hardware fingerprint, feature tier, expiry
 *
 * The hardware fingerprint is derived from stable machine identifiers
 * (machine-id, CPU serial, board model) so that a license is bound to
 * a specific Jetson device and cannot be transferred without re-issuance.
 *
 * All validation is offline — no phone-home required.
 *
 * OHNE GUELTIGE SIGNATUR BLEIBT JEDES GERAET `community` (Auftrag J32,
 * 17.09.2026). Bis dahin gab es einen Grace-Mode: fehlte der oeffentliche
 * Schluessel am Geraet, galt jede Lizenzdatei mit einem Punkt darin als
 * `professional` -- ohne Kryptographie. Und ein Geraet ohne
 * `public_license_key.pem` war der Normalfall, nicht die Ausnahme: der Orin
 * trug keinen, das Artefakt lieferte keinen, also vergab jedes so
 * installierte Geraet die bezahlte Stufe an jeden Admin, der eine beliebige
 * Zeichenkette mit einem Punkt aktivierte.
 *
 * Seither kommt der oeffentliche Schluessel mit dem Artefakt
 * (`config/public_license_key.pem`, per Compose nach
 * `/arasul/config/public_license_key.pem` gereicht), und fehlt er trotzdem,
 * ist das ein Fehler mit Grund und keine Freischaltung. Der private
 * Schluessel liegt nie im Repo und nie am Geraet. Eine Lizenz wird GEPRUEFT,
 * BEVOR sie auf die Platte kommt: was nicht besteht, hinterlaesst keine Datei.
 * Der Grace-Mode, der bleibt, ist ein anderer: eine abgelaufene Lizenz
 * laeuft `LICENSE_GRACE_PERIOD_DAYS` lang weiter -- geprueft, nur abgelaufen.
 *
 * DAS ABO (J63, 30.11.2026). Eine Firma kauft ein Abo in einer von drei Stufen
 * (Beschluss 26.12.2026, Preise: https://www.arasul.de/preis), und das Geraet
 * prueft dafuer eine signierte Datei mit `art: "abo"`: Firma (`customer`),
 * Laufzeit (`issued_at` bis `expires_at`), unbegrenzt Apps (`maxApps: -1`),
 * Nutzer nach der Stufe (`maxUsers` 5, 25 oder -1), und PFLICHTGEMAESS an ein
 * Geraet gebunden (`hardware_id`). `tier` ist immer `professional`; den Namen
 * der Stufe (`stufe`: start, team, firma) ueberliest das Geraet. Eine Abo-Datei ohne Bindung lehnt das
 * Geraet ab: sonst schaltete eine Datei jedes Geraet jeder Firma frei. Eine
 * Datei, die an das Geraet einer anderen Firma gebunden ist, ebenso.
 *
 * NACH ABLAUF (Beschluss des Inhabers vom 30.11.2026, Vertrag Ziffer 4 Abs. 4):
 * 30 Tage Nachfrist mit Hinweis an den Admin, danach NUR LESEN -- Daten
 * ansehen und exportieren, nichts anlegen oder aendern, keine neuen Apps.
 * Das Geraet faellt dann NICHT auf `community` zurueck (das waere wieder
 * Schreiben mit drei Konten), sondern meldet `nurLesen: true`, und
 * `middleware/nurLesen.js` haelt jeden schreibenden Weg an. Die Daten bleiben
 * immer zugaenglich. DAS HAENGT NICHT AN DER DATEI (J74): das Geraet merkt sich
 * die Laufzeit seiner Lizenz in der Datenbank (`lizenzStand.js`) und bleibt nur
 * lesend, auch wenn die Datei fehlt oder nicht mehr zu ihm passt. Erst eine
 * gueltige Lizenz hebt es auf. Kein Aufruf nach aussen, an keiner Stelle dieses
 * Dienstes: geprueft wird nur gegen den oeffentlichen Schluessel am Geraet
 * und die Uhr des Geraets.
 */

const crypto = require('crypto');
const fs = require('fs').promises;
const path = require('path');
const logger = require('../../utils/logger');
const lizenzStand = require('./lizenzStand');

// Die Lizenzdatei liegt in einem EIGENEN MOUNT (`data/lizenz`, J32 vom
// 23.09.2026). Bis dahin stand sie unter `/arasul/config/license.key`, und
// dieser Pfad war kein Mount, sondern das Dateisystem des Containers: eine
// eingespielte Lizenz ueberlebte kein neues Erzeugen des Containers, also
// keinen Deploy. Und weil das Backend als `node` laeuft und Docker
// `/arasul/config` als root anlegt, kam sie dort gar nicht erst hin.
const LICENSE_FILE = process.env.LICENSE_FILE || '/arasul/lizenz/license.key';
const LICENSE_PUBLIC_KEY =
  process.env.LICENSE_PUBLIC_KEY_PATH || '/arasul/config/public_license_key.pem';
// Die machine-id des HOSTS, per Compose nur lesbar hereingereicht (J32).
const MACHINE_ID_DATEI = process.env.LICENSE_MACHINE_ID_PATH || '/arasul/host/machine-id';
const GRACE_PERIOD_DAYS = parseInt(process.env.LICENSE_GRACE_PERIOD_DAYS || '30', 10);

/**
 * Was eine Lizenzstufe freischaltet.
 *
 * DER BESCHLUSS VOM 25.09.2026 (J35): `community` traegt drei Konten und drei
 * Apps, und beides ist durchgesetzt. Die bezahlte Stufe ist `professional`,
 * ohne Grenzen. `enterprise` nimmt das Geraet weiter an -- eine Lizenz, die so
 * signiert ist, soll nicht an einem Wort scheitern --, mit denselben Rechten.
 * Zwei Stufen mit verschiedenen Rechten waeren zwei Produkte, und verkauft
 * wird eines.
 *
 * Bis dahin stand hier `maxUsers` (community 1, professional 5), und kein
 * Aufruf pruefte es: jedes Geraet ohne Lizenz trug beliebig viele Konten.
 * Seither zaehlt `benutzerService.pruefeKontenGrenze` die AKTIVEN Konten --
 * der Administrator zaehlt mit, ein stillgelegtes nicht. Stilllegen ist der
 * Weg, einen Platz freizumachen, ohne jemandes Laeufe und Protokolle zu
 * loeschen.
 *
 * `maxApps` ZAEHLT JEDE EINGESPIELTE APP, Test- und Livestand zusammen
 * (Entscheidung des Inhabers vom 30.08.2026, `appStore.pruefeAppGrenze`). Eine App
 * belegt einen Platz, sobald sie am Geraet steht -- sie hat dort ein Image,
 * einen Container, eine Datenbank je Stand und einen Ordner, und das alles
 * kostet das Geraet, ob ein Mitarbeiter sie benutzt oder nicht.
 *
 * Die Zahlen hier sind die VORGABE der Stufe. Traegt die signierte Nutzlast
 * selbst `maxApps` oder `maxUsers`, gilt deren Zahl (J32 fuer `maxApps`, J35
 * fuer `maxUsers`, `_pruefeLizenz`).
 *
 * `community` ist die Stufe eines Geraets OHNE Lizenzdatei. Sie ist kein
 * Verkaufspaket, sondern der Zustand vor dem ersten Schluessel.
 */
const UNBEGRENZT = {
  maxUsers: -1,
  maxApps: -1,
  externalApi: true,
  customModels: true,
};
const FEATURE_TIERS = {
  community: {
    maxUsers: 3,
    maxApps: 3,
    externalApi: false,
    customModels: false,
    priority: 0,
  },
  professional: { ...UNBEGRENZT, priority: 1 },
  enterprise: { ...UNBEGRENZT, priority: 1 },
};

/**
 * Die Grenzen, die eine signierte Nutzlast selbst nennen darf. Jede ist eine
 * ganze Zahl ab 1 oder -1 fuer unbegrenzt; eine Null oder ein Bruch waere
 * eine Lizenz, die weniger erlaubt als gar keine.
 */
const GRENZEN_AUS_NUTZLAST = ['maxApps', 'maxUsers'];

/** Ein Tag als `TT.MM.JJJJ`, in UTC -- so schreibt das Signierwerkzeug ihn. */
function tag(datum) {
  const d = new Date(datum);
  const zwei = n => String(n).padStart(2, '0');
  return `${zwei(d.getUTCDate())}.${zwei(d.getUTCMonth() + 1)}.${d.getUTCFullYear()}`;
}

/** Das Ende der Nachfrist zu einem Ablaufdatum. */
function nachfristEnde(ablauf) {
  return new Date(ablauf.getTime() + GRACE_PERIOD_DAYS * 86400_000);
}

/**
 * Das Ergebnis fuer eine Lizenz, deren Nachfrist vorbei ist (J63): nicht
 * gueltig, aber auch nicht `community` zum Schreiben.
 */
function nurLesenErgebnis({ art, firma, giltAb, giltBis }) {
  const ablauf = new Date(giltBis);
  const ende = nachfristEnde(ablauf);
  return {
    valid: false,
    error:
      `Die Lizenz ist am ${tag(ablauf)} abgelaufen, die Nachfrist endete am ` +
      `${tag(ende)}. Das Gerät steht nur zum Lesen bereit: Daten ansehen ` +
      'und exportieren geht, anlegen und ändern erst mit einer neuen Lizenz.',
    tier: 'community',
    features: FEATURE_TIERS.community,
    nurLesen: true,
    abgelaufen: true,
    art,
    customer: firma ?? undefined,
    issuedAt: giltAb ?? undefined,
    expiresAt: ablauf.toISOString(),
    expiredAt: ablauf.toISOString(),
    nachfristBis: ende.toISOString(),
  };
}

/** Wo es das Abo und die groessere Stufe gibt; steht in den Meldungen der Riegel. */
const PREIS_SEITE = 'https://www.arasul.de/preis';

class LicenseService {
  constructor() {
    this._cachedLicense = null;
    this._cacheExpiry = 0;
    this._cacheKennung = null;
    this._hardwareFingerprint = null;
    this._stand = null;
  }

  /**
   * Generate a stable hardware fingerprint from machine identifiers.
   * Uses machine-id + CPU serial + board model, hashed to a fixed-length string.
   * Falls back gracefully when identifiers aren't available (dev machines).
   */
  async getHardwareFingerprint() {
    if (this._hardwareFingerprint) {
      return this._hardwareFingerprint;
    }

    const components = [];

    // 1. Machine ID (systemd) -- DIE DES HOSTS, nicht die des Containers.
    //
    // Im Container gibt es weder `/etc/machine-id` noch den Device-Tree noch
    // eine CPU-Seriennummer (am Orin 23.09.2026 gemessen). Bis dahin fiel der
    // Fingerabdruck deshalb IMMER auf Hostname und MAC zurueck -- und die MAC
    // wuerfelt Docker bei jedem neuen Container neu. Eine an das Geraet
    // gebundene Lizenz galt damit bis zum naechsten Deploy und danach als
    // "bound to a different device" (J32). Compose reicht die machine-id des
    // Hosts nur lesbar herein; `/etc/machine-id` bleibt als Rueckfall fuer
    // einen Dienst, der ohne Container laeuft.
    for (const pfad of [MACHINE_ID_DATEI, '/etc/machine-id']) {
      try {
        const machineId = (await fs.readFile(pfad, 'utf8')).trim();
        if (machineId) {
          components.push(`mid:${machineId}`);
          break;
        }
      } catch {
        /* not available */
      }
    }

    // 2. CPU serial (Jetson-specific, from /proc/cpuinfo)
    try {
      const cpuinfo = await fs.readFile('/proc/cpuinfo', 'utf8');
      const serialMatch = cpuinfo.match(/Serial\s*:\s*([0-9a-fA-F]+)/);
      if (serialMatch) {
        components.push(`cpu:${serialMatch[1]}`);
      }
    } catch {
      /* not available */
    }

    // 3. Board model (device-tree)
    try {
      const model = (await fs.readFile('/proc/device-tree/model', 'utf8'))
        .replace(/\0/g, '')
        .trim();
      if (model) {
        components.push(`model:${model}`);
      }
    } catch {
      /* not available */
    }

    // 4. Board serial (Jetson)
    try {
      const serial = (await fs.readFile('/proc/device-tree/serial-number', 'utf8'))
        .replace(/\0/g, '')
        .trim();
      if (serial) {
        components.push(`serial:${serial}`);
      }
    } catch {
      /* not available */
    }

    // Fallback: hostname + MAC address
    if (components.length === 0) {
      const os = require('os');
      components.push(`host:${os.hostname()}`);
      const interfaces = os.networkInterfaces();
      for (const iface of Object.values(interfaces)) {
        for (const addr of iface) {
          if (!addr.internal && addr.mac !== '00:00:00:00:00:00') {
            components.push(`mac:${addr.mac}`);
            break;
          }
        }
      }
    }

    const raw = components.sort().join('|');
    this._hardwareFingerprint = crypto.createHash('sha256').update(raw).digest('hex').slice(0, 32);
    return this._hardwareFingerprint;
  }

  /**
   * Read and validate the license file.
   * License format: base64(JSON payload) + '.' + base64(RSA signature)
   * @returns {{ valid: boolean, license?: object, error?: string, graceMode?: boolean }}
   */
  async validateLicense() {
    // DER CACHE HAENGT AN DER DATEI (J35). Bis dahin galt er fuenf Minuten
    // ohne Rueckfrage, und das war richtig, solange nur dieser Prozess die
    // Datei schrieb. Seither schreibt auch `scripts/util/lizenz-geraet.sh`
    // sie, in einem EIGENEN Prozess im selben Container -- und das Backend
    // meldete danach fuenf Minuten lang die alte Stufe und liess das vierte
    // Konto nicht zu, obwohl die Lizenz schon dalag. Ein `stat` je Aufruf
    // kostet nichts; die Kryptographie bleibt im Cache. Die fuenf Minuten
    // bleiben daneben, weil ein Ablaufdatum auch ohne neue Datei eintritt.
    const kennung = await this._dateiKennung();
    if (this._cachedLicense && Date.now() < this._cacheExpiry && this._cacheKennung === kennung) {
      return this._cachedLicense;
    }

    let licenseData;
    try {
      licenseData = (await fs.readFile(LICENSE_FILE, 'utf8')).trim();
    } catch {
      /* keine Datei */
    }
    const ausDatei = licenseData
      ? await this._pruefeLizenz(licenseData)
      : {
          valid: false,
          error: 'No license file found',
          tier: 'community',
          features: FEATURE_TIERS.community,
        };
    return this._cacheResult(await this._mitStand(ausDatei), kennung);
  }

  /**
   * Die Datei und das, was das Geraet sich gemerkt hat (J74). Eine gueltige
   * Lizenz gilt, und eine abgelaufene haelt das Geraet an; beide werden
   * gemerkt. Liegt keine solche da, zaehlt die gemerkte: ist ihre Nachfrist
   * vorbei, bleibt das Geraet nur lesend. Ohne gemerkte bleibt es beim
   * Ergebnis der Datei, also `community` wie bei jedem frischen Geraet.
   *
   * Antwortet die Datenbank nicht, gilt der zuletzt in diesem Prozess gelesene
   * Stand, und das Ergebnis kommt nicht in den Cache (`fluechtig`).
   */
  async _mitStand(ausDatei) {
    if (ausDatei.valid || ausDatei.nurLesen) {
      await this._merkeStand(ausDatei);
      return ausDatei;
    }
    let fluechtig = false;
    try {
      this._stand = await lizenzStand.hole();
    } catch (error) {
      fluechtig = true;
      logger.warn(`Gemerkte Lizenz nicht lesbar: ${error.message}`);
    }
    const vorbei = this._stand && new Date() > nachfristEnde(this._stand.giltBis);
    const ergebnis = vorbei ? nurLesenErgebnis(this._stand) : ausDatei;
    return fluechtig ? { ...ergebnis, fluechtig } : ergebnis;
  }

  /**
   * Merkt sich die Lizenz. Ein Abo ab dem ersten Tag; jede andere Lizenz erst
   * nach ihrem Ablauf, denn eine laufende Testlizenz soll sich spurlos wieder
   * entfernen lassen (J32). Ein Fehler haelt die Lizenz nicht auf: die naechste
   * Pruefung, spaetestens nach fuenf Minuten, versucht es wieder.
   */
  async _merkeStand({ art, customer, issuedAt, expiresAt, valid, graceMode }) {
    if (art !== 'abo' && valid && !graceMode) {
      return;
    }
    const stand = {
      art,
      firma: customer === undefined || customer === null ? null : String(customer),
      giltAb: issuedAt === undefined || issuedAt === null ? null : String(issuedAt),
      giltBis: new Date(expiresAt),
    };
    this._stand = stand;
    try {
      await lizenzStand.merke(stand);
    } catch (error) {
      logger.warn(`Lizenz nicht gemerkt: ${error.message}`);
    }
  }

  /** Aenderungszeit und Groesse der Lizenzdatei, oder `fehlt`. */
  async _dateiKennung() {
    try {
      const st = await fs.stat(LICENSE_FILE);
      return `${st.mtimeMs}:${st.size}`;
    } catch {
      return 'fehlt';
    }
  }

  /**
   * Prueft eine Lizenz-Zeichenkette gegen den oeffentlichen Schluessel des
   * Geraets. Schreibt nichts und liest keinen Cache -- `validateLicense` und
   * `activateLicense` teilen sich diese eine Pruefung, damit eine Lizenz, die
   * nicht besteht, auch nie auf die Platte kommt.
   *
   * Jede Ablehnung nennt ihren Grund: die Meldung geht ueber
   * `POST /api/license/activate` als 400 an den Menschen, der den Schluessel
   * eingegeben hat.
   */
  async _pruefeLizenz(licenseData) {
    const abgelehnt = (error, extra = {}) => ({
      valid: false,
      error,
      tier: 'community',
      features: FEATURE_TIERS.community,
      ...extra,
    });

    try {
      // Parse license: payload.signature
      const parts = licenseData.split('.');
      if (parts.length !== 2) {
        return abgelehnt(
          'Die Lizenz hat nicht die Form <Nutzlast>.<Signatur>. Das Gerät bleibt ohne Lizenz.'
        );
      }

      const [payloadB64, signatureB64] = parts;
      const payloadBuffer = Buffer.from(payloadB64, 'base64');
      const signature = Buffer.from(signatureB64, 'base64');

      // Ohne oeffentlichen Schluessel gibt es keine Pruefung, und ohne
      // Pruefung keine Stufe. Kein Grace-Mode: der war die Freischaltung
      // fuer jeden, der einen Punkt tippen kann (J32).
      let publicKey;
      try {
        publicKey = await fs.readFile(LICENSE_PUBLIC_KEY, 'utf8');
      } catch {
        logger.warn(
          `Öffentlicher Lizenzschlüssel fehlt (${LICENSE_PUBLIC_KEY}); Gerät bleibt ohne Lizenz`
        );
        return abgelehnt(
          `Der öffentliche Lizenzschlüssel fehlt am Gerät (${LICENSE_PUBLIC_KEY}). ` +
            'Ohne ihn lässt sich keine Lizenz prüfen; das Gerät bleibt ohne Lizenz.'
        );
      }

      const isValid = crypto.verify(
        'sha256',
        payloadBuffer,
        { key: publicKey, padding: crypto.constants.RSA_PKCS1_PSS_PADDING },
        signature
      );

      if (!isValid) {
        return abgelehnt(
          'Die Signatur der Lizenz ist ungültig: sie stammt nicht vom Lizenzschlüssel ' +
            'dieses Produkts. Das Gerät bleibt ohne Lizenz.'
        );
      }

      // Parse payload
      const license = JSON.parse(payloadBuffer.toString('utf8'));
      const abo = license.art === 'abo';

      // DAS ABO IST AN EIN GERAET GEBUNDEN (J63). Ohne `hardware_id`
      // schaltete eine Abo-Datei jedes Geraet frei, auch das einer fremden
      // Firma; also gilt sie nicht. Fail-closed wie J32: was nicht passt,
      // ist abgelehnt, nicht durchgewunken.
      if (abo) {
        if (typeof license.customer !== 'string' || !license.customer.trim()) {
          return abgelehnt('Die Abo-Lizenz nennt keine Firma. Das Gerät bleibt ohne Lizenz.');
        }
        if (typeof license.hardware_id !== 'string' || !license.hardware_id) {
          return abgelehnt(
            'Die Abo-Lizenz ist an kein Gerät gebunden und gilt deshalb nicht. ' +
              'Bitte eine an dieses Gerät gebundene Datei anfordern.'
          );
        }
      }

      const expiresAt = new Date(license.expires_at);
      const abgelaufen = () =>
        nurLesenErgebnis({
          art: abo ? 'abo' : 'lizenz',
          firma: license.customer,
          giltAb: license.issued_at,
          giltBis: expiresAt,
        });

      // Check hardware fingerprint -- die Datei einer FREMDEN FIRMA ist an
      // deren Geraet gebunden und besteht hier nicht.
      const fingerprint = await this.getHardwareFingerprint();
      if (license.hardware_id && license.hardware_id !== fingerprint) {
        // Eine abgelaufene bleibt abgelaufen, auch wenn sich die Kennung des
        // Geraets geaendert hat (J74).
        if (new Date() > nachfristEnde(expiresAt)) {
          return abgelaufen();
        }
        return abgelehnt(
          `Die Lizenz gehört zu einem anderen Gerät${
            license.customer ? ` (ausgestellt für ${license.customer})` : ''
          }. Für dieses Gerät gilt sie nicht.`,
          {
            expectedDevice: license.hardware_id,
            currentDevice: fingerprint,
          }
        );
      }

      // Check expiry
      const now = new Date();
      if (Number.isNaN(expiresAt.getTime())) {
        return abgelehnt(
          'Die Lizenz nennt kein gültiges Ablaufdatum. Das Gerät bleibt ohne Lizenz.'
        );
      }
      const graceDeadline = nachfristEnde(expiresAt);

      // NACH DER NACHFRIST: NUR LESEN (Beschluss 30.11.2026). Die Lizenz ist
      // echt, nur abgelaufen; das Geraet faellt nicht auf community, sondern
      // haelt jedes Schreiben an (`middleware/nurLesen.js`).
      if (now > graceDeadline) {
        return abgelaufen();
      }

      const tier = license.tier || 'professional';
      if (!Object.prototype.hasOwnProperty.call(FEATURE_TIERS, tier)) {
        return abgelehnt(
          `Die Lizenz nennt die Stufe "${tier}", die dieses Gerät nicht kennt ` +
            `(bekannt: ${Object.keys(FEATURE_TIERS).join(', ')}). Das Gerät bleibt ohne Lizenz.`
        );
      }

      // DIE GRENZEN AUS DER NUTZLAST (`maxApps` seit J32, `maxUsers` seit
      // J35). Die Stufe gibt die Vorgabe, die signierte Lizenz darf die Zahl
      // selbst nennen -- sonst kennte die bezahlte Stufe nur -1, und ob eine
      // Lizenz eine Grenze wirklich hebt, liesse sich nie von oben messen. Die
      // Zahl ist unterschrieben wie alles andere darin.
      // Das Abo staffelt nach Nutzern (Beschluss 26.12.2026): die Grenze der
      // Stufe steht als `maxUsers` in der Datei. Ohne Angabe ist es unbegrenzt.
      const features = abo ? { ...UNBEGRENZT, priority: 1 } : { ...FEATURE_TIERS[tier] };
      for (const schluessel of GRENZEN_AUS_NUTZLAST) {
        if (license[schluessel] === undefined) {
          continue;
        }
        const zahl = license[schluessel];
        if (!Number.isInteger(zahl) || (zahl < 1 && zahl !== -1)) {
          return abgelehnt(
            `Die Lizenz nennt ${schluessel} ${JSON.stringify(zahl)}; erlaubt ist eine ganze ` +
              'Zahl ab 1 oder -1 für unbegrenzt. Das Gerät bleibt ohne Lizenz.'
          );
        }
        features[schluessel] = zahl;
      }

      const isExpired = now > expiresAt;

      return {
        valid: true,
        graceMode: isExpired,
        nurLesen: false,
        art: abo ? 'abo' : 'lizenz',
        tier,
        features,
        customer: license.customer,
        issuedAt: license.issued_at,
        expiresAt: license.expires_at,
        nachfristBis: graceDeadline.toISOString(),
        daysRemaining: isExpired
          ? -Math.ceil((now - expiresAt) / 86400_000)
          : Math.ceil((expiresAt - now) / 86400_000),
        warning: isExpired
          ? `Die Lizenz ist am ${tag(expiresAt)} abgelaufen. Bis ${tag(graceDeadline)} ` +
            'arbeitet das Gerät weiter, danach steht es nur zum Lesen bereit'
          : undefined,
      };
    } catch (error) {
      logger.error(`License validation error: ${error.message}`);
      return abgelehnt(error.message);
    }
  }

  /**
   * Steht das Geraet nur zum Lesen bereit? Wahr genau dann, wenn die Nachfrist
   * seiner letzten echt signierten Lizenz vorbei ist (J63) -- auch ohne deren
   * Datei (J74). Ein Geraet, das nie eine trug, ist `community`, nicht nur lesen.
   * @returns {Promise<boolean>}
   */
  async istNurLesen() {
    const lizenz = await this.validateLicense();
    return lizenz.nurLesen === true;
  }

  /**
   * Check if a numeric limit is exceeded.
   * @param {string} limitKey - Key from FEATURE_TIERS (e.g., 'maxUsers')
   * @param {number} currentCount - Current count
   * @returns {Promise<{ allowed: boolean, limit: number, current: number }>}
   */
  async checkLimit(limitKey, currentCount) {
    const result = await this.validateLicense();
    const limit = result.features[limitKey];
    if (limit === undefined) {
      return { allowed: true, limit: -1, current: currentCount };
    }
    if (limit === -1) {
      return { allowed: true, limit: -1, current: currentCount };
    }
    return { allowed: currentCount < limit, limit, current: currentCount };
  }

  /**
   * Der Anfang der Meldung, wenn eine Grenze erreicht ist: „Das Abo dieses
   * Geräts trägt 5 Konten". Ein Mensch kennt sein Abo, nicht die technische
   * Stufe `professional` oder `community`.
   */
  async grenzeInWorten(zahl, was) {
    const lizenz = await this.validateLicense();
    if (!lizenz.valid) {
      return `Dieses Gerät hat keine Lizenz und trägt ${zahl} ${was}`;
    }
    return `${lizenz.art === 'abo' ? 'Das Abo' : 'Die Lizenz'} dieses Geräts trägt ${zahl} ${was}`;
  }

  /**
   * Activate a license key: erst pruefen, dann schreiben.
   *
   * Bis J32 stand die Reihenfolge andersherum -- jede Zeichenkette zwischen
   * 10 und 4096 Zeichen kam roh auf die Platte und wurde bei Ablehnung wieder
   * geloescht. Was nicht besteht, hinterlaesst jetzt nichts, und die
   * Lizenz, die vorher galt, bleibt liegen.
   * @param {string} licenseKey - The license key string
   * @returns {{ success: boolean, license?: object, error?: string }}
   */
  async activateLicense(licenseKey) {
    const result = await this._pruefeLizenz(licenseKey.trim());
    if (result.abgelaufen) {
      // Eine Datei, deren Nachfrist schon vorbei ist, verlaengert nichts;
      // sie kommt nicht auf die Platte, und was vorher galt, gilt weiter.
      return {
        success: false,
        error:
          `Diese Lizenz ist am ${tag(result.expiresAt)} abgelaufen und verlängert nichts. ` +
          'Bitte die neue Lizenzdatei einspielen.',
      };
    }
    if (!result.valid && !result.graceMode) {
      return { success: false, error: result.error };
    }

    const dir = path.dirname(LICENSE_FILE);
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(LICENSE_FILE, licenseKey.trim(), 'utf8');
    this._cacheResult(result, await this._dateiKennung());
    await this._merkeStand(result);

    logger.info(`License activated: tier=${result.tier}, customer=${result.customer}`);
    return { success: true, license: result };
  }

  /**
   * Nimmt die Lizenz vom Geraet: die Datei faellt, der Cache auch, und das
   * Geraet steht danach auf `community` -- ausser ihre Nachfrist ist vorbei,
   * dann bleibt es nur lesend (J74). Der Weg zurueck fuer eine
   * Testlizenz (J32) -- und fuer einen Menschen, der eine falsche Lizenz
   * eingespielt hat. Ohne Datei ist das kein Fehler: das Ergebnis ist
   * dasselbe.
   * @returns {Promise<{ entfernt: boolean, license: object }>}
   */
  async deactivateLicense() {
    // Vorher einmal frisch pruefen: so ist die Lizenz gemerkt, bevor sie faellt.
    this._cachedLicense = null;
    await this.validateLicense();
    let entfernt = true;
    try {
      await fs.unlink(LICENSE_FILE);
    } catch (error) {
      if (error.code !== 'ENOENT') {
        throw error;
      }
      entfernt = false;
    }
    this._cachedLicense = null;
    this._cacheExpiry = 0;
    this._cacheKennung = null;
    const license = await this.validateLicense();
    logger.info(`License removed (file present: ${entfernt}); tier now ${license.tier}`);
    return { entfernt, license };
  }

  /**
   * Get license info for display (safe, no secrets).
   */
  async getLicenseInfo() {
    const fingerprint = await this.getHardwareFingerprint();
    const license = await this.validateLicense();

    return {
      ...license,
      hardwareFingerprint: fingerprint,
      featureTiers: Object.keys(FEATURE_TIERS),
    };
  }

  /**
   * Was die Lizenz traegt und was davon belegt ist: die eine Antwort fuer die
   * Seite Lizenz in den Einstellungen und fuer `lizenz-geraet.sh status`
   * (J35). Dieselben Zaehlungen wie die beiden Riegel -- aktive Konten
   * (`benutzerService.pruefeKontenGrenze`), jede Zeile in `apps`
   * (`appStore.pruefeAppGrenze`); eine Anzeige, die anders zaehlt als der
   * Riegel, zeigt "2 von 3" und weist trotzdem ab.
   *
   * `db` wird erst hier geholt: der Dienst selbst laeuft auch ohne Datenbank
   * (`scripts/test/lizenz-signatur.js` misst ihn in einem Wegwerfordner).
   * @returns {Promise<{stufe: string, konten: {belegt: number, grenze: number},
   *   apps: {belegt: number, grenze: number}}>} -1 heisst unbegrenzt
   */
  async nutzung() {
    const db = require('../../database');
    const lizenz = await this.validateLicense();
    const [konten, apps] = await Promise.all([
      db.query('SELECT COUNT(*)::int AS n FROM public.admin_users WHERE is_active = true'),
      db.query('SELECT COUNT(*)::int AS n FROM public.apps'),
    ]);
    return {
      stufe: lizenz.tier,
      // J63, additiv fuer `lizenz-geraet.sh status`: Abo oder nicht, bis
      // wann, und ob das Geraet nur zum Lesen bereitsteht.
      art: lizenz.art || null,
      bis: lizenz.expiresAt || null,
      nurLesen: lizenz.nurLesen === true,
      konten: { belegt: konten.rows[0].n, grenze: lizenz.features.maxUsers },
      apps: { belegt: apps.rows[0].n, grenze: lizenz.features.maxApps },
    };
  }

  /**
   * Cache result for 5 minutes, zusammen mit der Kennung der Datei, aus der es
   * stammt. Ein `fluechtig` Ergebnis (Datenbank antwortet nicht) bleibt draussen.
   */
  _cacheResult({ fluechtig, ...result }, kennung) {
    this._cachedLicense = fluechtig ? null : result;
    this._cacheKennung = kennung;
    this._cacheExpiry = Date.now() + 300_000;
    return result;
  }
}

module.exports = new LicenseService();
module.exports.FEATURE_TIERS = FEATURE_TIERS;
module.exports.PREIS_SEITE = PREIS_SEITE;
