/**
 * Den zweiten Faktor eines Menschen am Server ausschalten, ohne Sitzung (J75).
 *
 * Der Einstieg hinter `scripts/security/zweiter-faktor-aus.sh`, nach dem Muster
 * von `cli/passwort.js`: das Skript ruft ihn per `docker exec` im Backend-
 * Container. Wer hier ankommt, hat Zugang zum Server selbst.
 *
 *   zweiterFaktor.js <benutzername oder e-mail>
 *     {"ok":true,"benutzer":"admin","warAn":true}
 *     {"ok":false,"fehler":"..."} mit Rueckgabe 1
 */
const logger = require('../utils/logger');
logger.silent = true;
for (const t of logger.transports) {
  t.silent = true;
}

function antworte(objekt, code = 0) {
  process.stdout.write(`${JSON.stringify(objekt)}\n`);
  process.exit(code);
}

async function main(benutzername) {
  if (!benutzername) {
    return antworte({ ok: false, fehler: 'Benutzername fehlt' }, 2);
  }
  const { schalteAusAmGeraet } = require('../services/auth/zweiterFaktor');
  const { id, username, warAn } = await schalteAusAmGeraet(benutzername);
  const { logSecurityEvent } = require('../utils/auditLog');
  await logSecurityEvent({
    userId: id,
    action: 'zweiter_faktor_aus_geraet',
    details: { quelle: 'zweiter-faktor-aus.sh', warAn },
  });
  return antworte({ ok: true, benutzer: username, warAn });
}

main(process.argv[2]).catch(fehler => antworte({ ok: false, fehler: fehler.message }, 1));
