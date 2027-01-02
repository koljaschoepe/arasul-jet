/**
 * Die Schluessel fuer das Ara-Kit, wie die Verwaltung sie zeigt (J83).
 *
 * Gemeint ist jeder gueltige Schluessel, egal welcher Administrator ihn angelegt
 * hat: auch der aus der Einrichtung und der, den `kit-schluessel.sh` am Geraet
 * anlegt. Seit J78 stehen auch die ohne einen Bereich des Kits darin
 * (`fuer_kit: false`): bis dahin galten sie, und niemand sah sie. Die Schluessel
 * der Apps gehoeren dem Geraet und stehen nicht hier (`appSchluessel.js`).
 *
 * ANSEHEN UND WIDERRUFEN TEILEN SICH EINE BEDINGUNG (`GUELTIG`): widerrufen laesst
 * sich genau das, was in der Liste steht.
 *
 * `/api/v1/external/api-keys` bleibt daneben, wie es ist. Das Kit liest dort die
 * Schluessel seines eigenen Kontos.
 */
const db = require('../../database');
const { generateApiKey } = require('../../middleware/apiKeyAuth');
const { KIT_BEREICHE } = require('../../config/apiBereiche');
const { ConflictError } = require('../../utils/errors');

const GUELTIG = `k.app_id IS NULL
        AND k.is_active AND (k.expires_at IS NULL OR k.expires_at > NOW())`;

const HERKUENFTE = ['einrichtung', 'geraet', 'verwaltung', 'schnittstelle'];

/**
 * Wo ein Schluessel entstand. Seit J83 steht es in `metadata.herkunft`; aeltere
 * verraten es durch Namen und Beschreibung, die der Installer und
 * `kit-schluessel.sh` ihnen gaben.
 */
function herkunftVon({ metadata, name, description }) {
  if (HERKUENFTE.includes(metadata?.herkunft)) {
    return metadata.herkunft;
  }
  if (/kit-schluessel\.sh/.test(description || '')) {
    return name === 'Ara-Kit (Erstinstallation)' ? 'einrichtung' : 'geraet';
  }
  return 'schnittstelle';
}

/** Alle gueltigen Schluessel fuer das Kit, der juengste zuerst. */
async function liste() {
  const { rows } = await db.query(
    `SELECT k.id, k.key_prefix, k.name, k.description, k.metadata, k.allowed_endpoints,
            k.created_at, k.last_used_at, k.expires_at, u.username
       FROM public.api_keys k
       LEFT JOIN public.admin_users u ON u.id = k.created_by
      WHERE ${GUELTIG}
      ORDER BY k.created_at DESC, k.id DESC`
  );
  return rows.map(k => ({
    id: k.id,
    praefix: k.key_prefix,
    name: k.name,
    bereiche: k.allowed_endpoints || [],
    fuer_kit: (k.allowed_endpoints || []).some(b => KIT_BEREICHE.includes(b)),
    herkunft: herkunftVon(k),
    konto: k.username || null,
    angelegt_am: k.created_at,
    zuletzt_benutzt_am: k.last_used_at,
    laeuft_ab_am: k.expires_at,
  }));
}

/**
 * Einen gueltigen Schluessel widerrufen. Er gilt ab der naechsten Anfrage
 * nicht mehr; die Zeile bleibt als Nachweis.
 * @returns {Promise<{id: number, name: string, praefix: string}|null>}
 */
async function widerrufe(id, verbindung = db) {
  const { rows } = await verbindung.query(
    `UPDATE public.api_keys k SET is_active = false
      WHERE ${GUELTIG} AND k.id = $1
      RETURNING k.id, k.name, k.key_prefix AS praefix`,
    [id]
  );
  return rows[0] || null;
}

/**
 * Einen Schluessel anlegen und auf Wunsch einen bisherigen ersetzen. Beides oder
 * keines: gilt der bisherige nicht mehr, entsteht auch kein neuer.
 */
async function legeAn({ name, bereich, ersetzt = null, durch }) {
  return db.transaction(async verbindung => {
    const alt = ersetzt ? await widerrufe(ersetzt, verbindung) : null;
    if (ersetzt && !alt) {
      throw new ConflictError(
        'Der Schlüssel, den Sie ersetzen wollten, gilt nicht mehr. Es wurde kein neuer angelegt.'
      );
    }
    const { key, keyPrefix, keyId } = await generateApiKey(
      name,
      `Schlüssel für das Ara-Kit (${bereich}), in der Verwaltung angelegt.`,
      durch,
      { allowedEndpoints: [bereich], herkunft: 'verwaltung', db: verbindung }
    );
    return { id: keyId, name, praefix: keyPrefix, schluessel: key, ersetzt: alt };
  });
}

module.exports = { liste, widerrufe, legeAn, herkunftVon };
