/**
 * API Key Authentication Middleware
 * Provides authentication for external apps and automations
 *
 * API Key format: aras_<random32chars>
 * Header: X-API-Key: aras_abc12345...
 */

const bcrypt = require('bcrypt');
const database = require('../database');
const logger = require('../utils/logger');
const crypto = require('crypto');
// Die Bereiche liegen in `config/`, nicht hier: das Schema, gegen das ein
// Administrator einen Schluessel anlegt, braucht dieselbe Liste, und ein
// Schema, das eine Middleware einbindet, waere die Ordnung dieses Backends auf
// den Kopf gestellt (`config/apiBereiche.js`).
const { VORGABE_ENDPUNKTE } = require('../config/apiBereiche');

// Cache for rate limiting (in-memory, resets on restart)
const rateLimitCache = new Map();

/**
 * Generate a new API key
 * @param {string} name - Key name/label
 * @param {string} description - Key description
 * @param {number} createdBy - User ID who created this key
 * @param {Object} options - Additional options. `appId`/`stand` binden den
 *   Schluessel an eine App (Phase C4); ohne sie gehoert er einem Menschen.
 *   `herkunft` sagt, wo er entstand (`services/auth/kitSchluessel.js`), `db` ist
 *   die Verbindung einer laufenden Transaktion.
 * @returns {Promise<{key: string, keyPrefix: string, keyId: number}>}
 */
async function generateApiKey(name, description, createdBy, options = {}) {
  const {
    rateLimitPerMinute = 60,
    allowedEndpoints = VORGABE_ENDPUNKTE,
    expiresAt = null,
    appId = null,
    stand = null,
    herkunft = null,
    db = database,
  } = options;

  // Generate random key: aras_ + 32 random hex chars
  const randomPart = crypto.randomBytes(16).toString('hex');
  const key = `aras_${randomPart}`;
  const keyPrefix = key.substring(0, 12); // aras_abc1234

  // Hash the key for storage
  const keyHash = await bcrypt.hash(key, 10);

  // Store in database
  const result = await db.query(
    `
        INSERT INTO public.api_keys (key_hash, key_prefix, name, description, created_by, rate_limit_per_minute, allowed_endpoints, expires_at, metadata, app_id, stand)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
        RETURNING id
    `,
    [
      keyHash,
      keyPrefix,
      name,
      description,
      createdBy,
      rateLimitPerMinute,
      allowedEndpoints,
      expiresAt,
      JSON.stringify(herkunft ? { herkunft } : {}),
      appId,
      stand,
    ]
  );

  logger.info(`API key created: ${keyPrefix}*** for "${name}"`);

  return {
    key, // Only returned once - store securely!
    keyPrefix,
    keyId: result.rows[0].id,
  };
}

/**
 * Validate API key from request
 * @param {string} apiKey - Full API key from header
 * @returns {Promise<{valid: boolean, keyData?: Object, error?: string}>}
 */
async function validateApiKey(apiKey) {
  if (!apiKey || !apiKey.startsWith('aras_')) {
    return { valid: false, error: 'Invalid API key format' };
  }

  const keyPrefix = apiKey.substring(0, 12);

  try {
    // Get key data by prefix
    const result = await database.query(
      `
            SELECT id, key_hash, name, rate_limit_per_minute, allowed_endpoints, expires_at, is_active, created_by,
                   last_used_at, app_id, stand
            FROM api_keys
            WHERE key_prefix = $1
        `,
      [keyPrefix]
    );

    if (result.rows.length === 0) {
      return { valid: false, error: 'API key not found' };
    }

    const keyData = result.rows[0];

    // Check if active
    if (!keyData.is_active) {
      return { valid: false, error: 'API key is deactivated' };
    }

    // Check expiration
    if (keyData.expires_at && new Date(keyData.expires_at) < new Date()) {
      return { valid: false, error: 'API key has expired' };
    }

    // Verify hash
    const isValid = await bcrypt.compare(apiKey, keyData.key_hash);
    if (!isValid) {
      return { valid: false, error: 'Invalid API key' };
    }

    return { valid: true, keyData };
  } catch (err) {
    logger.error(`API key validation error: ${err.message}`);
    return { valid: false, error: 'Validation error' };
  }
}

/**
 * Wie lange „zuletzt benutzt" stehen bleiben darf, bevor es neu geschrieben
 * wird. Eine Minute ist grob genug, um aus einer Anfrage je Sekunde nicht
 * einen Schreibvorgang je Sekunde zu machen, und genau genug fuer die Frage,
 * die ein Administrator vor einer Schluesselliste hat: benutzt das noch
 * jemand?
 */
const GEBRAUCH_GENAUIGKEIT_MS = 60 * 1000;

/**
 * „Zuletzt benutzt" nachtragen (Phase C6).
 *
 * Die Spalte `api_keys.last_used_at` gibt es seit Migration 023, und bis
 * hierher schrieb sie NIEMAND: die einzige Stelle, die es tut, ist die
 * Datenbankfunktion `log_api_key_usage()`, und die ruft im ganzen Repo kein
 * Aufrufer (nachgesehen am 27.08.2026, notiert in der Messung zu C4). Die
 * Schluesselliste in `scripts/util/kit-schluessel.sh` und
 * `GET /api/v1/external/api-keys` meldeten deshalb „nie benutzt", waehrend
 * ein Schluessel gerade eine App auf das Geraet rollte. Eine Angabe, die
 * immer dasselbe sagt, ist keine Angabe.
 *
 * NICHT AWAITED, und das ist Absicht: die Anfrage soll nicht auf eine
 * Buchhaltungszeile warten. Scheitert der Schreibvorgang, ist der Schluessel
 * trotzdem gueltig -- der Fehler gehoert ins Protokoll, nicht in die Antwort.
 */
function vermerkeGebrauch(keyData) {
  const zuletzt = keyData.last_used_at ? new Date(keyData.last_used_at).getTime() : 0;
  if (Date.now() - zuletzt < GEBRAUCH_GENAUIGKEIT_MS) {
    return;
  }
  database
    .query('UPDATE public.api_keys SET last_used_at = NOW() WHERE id = $1', [keyData.id])
    .catch(err =>
      logger.warn(`API-Schlüssel ${keyData.id}: zuletzt-benutzt nicht gesetzt: ${err.message}`)
    );
}

/**
 * Check rate limit for API key
 * @param {string} keyPrefix - Key prefix for identification
 * @param {number} limit - Requests per minute limit
 * @returns {{allowed: boolean, remaining: number, resetIn: number}}
 */
function checkRateLimit(keyPrefix, limit) {
  const now = Date.now();
  const windowMs = 60 * 1000; // 1 minute window

  let usage = rateLimitCache.get(keyPrefix);

  // Reset if window expired
  if (!usage || now - usage.windowStart > windowMs) {
    usage = { count: 0, windowStart: now };
    rateLimitCache.set(keyPrefix, usage);
  }

  const remaining = Math.max(0, limit - usage.count);
  const resetIn = Math.ceil((usage.windowStart + windowMs - now) / 1000);

  if (usage.count >= limit) {
    return { allowed: false, remaining: 0, resetIn };
  }

  usage.count++;
  return { allowed: true, remaining: remaining - 1, resetIn };
}

/**
 * API Key authentication middleware
 * Use this instead of requireAuth for external app endpoints
 */
async function requireApiKey(req, res, next) {
  const apiKey = req.headers['x-api-key'];

  if (!apiKey) {
    return res.status(401).json({
      error: {
        code: 'UNAUTHORIZED',
        message: 'API key required. Use X-API-Key header.',
      },
      timestamp: new Date().toISOString(),
    });
  }

  const validation = await validateApiKey(apiKey);

  if (!validation.valid) {
    return res.status(401).json({
      error: { code: 'UNAUTHORIZED', message: validation.error },
      timestamp: new Date().toISOString(),
    });
  }

  const { keyData } = validation;
  const keyPrefix = apiKey.substring(0, 12);

  // Check rate limit
  const rateLimit = checkRateLimit(keyPrefix, keyData.rate_limit_per_minute);

  res.setHeader('X-RateLimit-Limit', keyData.rate_limit_per_minute);
  res.setHeader('X-RateLimit-Remaining', rateLimit.remaining);
  res.setHeader('X-RateLimit-Reset', rateLimit.resetIn);

  if (!rateLimit.allowed) {
    return res.status(429).json({
      error: {
        code: 'RATE_LIMITED',
        message: 'Rate limit exceeded',
        details: { retryAfter: rateLimit.resetIn },
      },
      timestamp: new Date().toISOString(),
    });
  }

  // Erst NACH der Drossel: ein abgewiesener Aufruf ist kein Gebrauch des
  // Schluessels, sondern ein Aufrufer, der zu schnell fragt.
  vermerkeGebrauch(keyData);

  // Attach key data to request
  req.apiKey = {
    id: keyData.id,
    prefix: keyPrefix,
    name: keyData.name,
    userId: keyData.created_by,
    allowedEndpoints: keyData.allowed_endpoints,
    // Wem der Schluessel gehoert, wenn nicht einem Menschen (C4): der App und
    // ihrem Stand. Beide sind zusammen gesetzt oder beide null (Migration
    // 171). Die Flow-Engine (C6) entscheidet daran, WELCHE Flows dieser
    // Schluessel starten darf.
    appId: keyData.app_id || null,
    stand: keyData.stand || null,
  };

  next();
}

/**
 * Check if endpoint is allowed for API key
 * @param {string[]} allowedEndpoints - Array of allowed endpoint patterns
 * @param {string} endpoint - Endpoint to check (e.g., 'llm:chat')
 * @returns {boolean}
 */
function isEndpointAllowed(allowedEndpoints, endpoint) {
  return allowedEndpoints.includes(endpoint) || allowedEndpoints.includes('*');
}

/**
 * Middleware factory to restrict endpoints
 * @param {string} endpoint - Endpoint identifier (e.g., 'llm:chat')
 */
function requireEndpoint(endpoint) {
  return (req, res, next) => {
    if (!req.apiKey) {
      return res.status(401).json({
        error: { code: 'UNAUTHORIZED', message: 'API key required' },
        timestamp: new Date().toISOString(),
      });
    }

    if (!isEndpointAllowed(req.apiKey.allowedEndpoints, endpoint)) {
      return res.status(403).json({
        error: {
          code: 'FORBIDDEN',
          message: `Access to '${endpoint}' not allowed for this API key`,
        },
        timestamp: new Date().toISOString(),
      });
    }

    next();
  };
}

module.exports = {
  generateApiKey,
  validateApiKey,
  requireApiKey,
  requireEndpoint,
  checkRateLimit,
};
