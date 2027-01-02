/**
 * Der Export fuer die Hilfe am Geraet, ohne Anmeldung (J85).
 *
 * Hinter `scripts/util/export-support-logs.sh`. STDOUT traegt nur die Datei,
 * deshalb erst der Logger still (siehe `cli/lizenz.js`).
 */
const logger = require('../utils/logger');
logger.silent = true;
for (const t of logger.transports) {
  t.silent = true;
}

require('../services/hilfe/hilfeExport')
  .erzeuge()
  .then(({ text }) => process.stdout.write(text, () => process.exit(0)))
  .catch(() => {
    // Die Meldung koennte einen Wert tragen; am Geraet genuegt der Ausgang.
    process.stderr.write('Der Export ließ sich nicht erzeugen.\n');
    process.exit(1);
  });
