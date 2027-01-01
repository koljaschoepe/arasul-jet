/**
 * Ein Skript dieses Geraets am HOST laufen lassen.
 *
 * Aus `fassungsdienst.js` (J39) hierher gezogen, seit es zwei Aufrufer gibt: das
 * Einspielen einer Fassung und das Loeschen vor der Weitergabe (J81). Beide
 * brauchen den Host (`docker`, `systemctl`, das Verzeichnis des Benutzers), und
 * beide schalten dieses Backend ab. Warum ein Hilfscontainer und warum das keine
 * neue Berechtigung ist, steht im Kopf von `fassungsdienst.js`.
 */

const dockerService = require('../core/docker');
const logger = require('../../utils/logger');
const { ValidationError } = require('../../utils/errors');

const PRAEFIX = process.env.CONTAINER_PREFIX || '';
/** Pfade, die in eine Befehlszeile am Host wandern: nur das hier, nichts sonst. */
const SICHERER_PFAD = /^\/[A-Za-z0-9_./-]+$/;

/**
 * Das Verzeichnis am Host, aus dem dieser Stapel laeuft, und die Angaben zum
 * eigenen Container -- aus Dockers eigenen Etiketten, nicht aus einer Annahme
 * (dieselbe Regel wie `scripts/lib/installation.sh`).
 */
async function ermittleHost() {
  const info = await dockerService.docker.getContainer(`${PRAEFIX}dashboard-backend`).inspect();
  return { wurzel: info.Config?.Labels?.['com.docker.compose.project.working_dir'], info };
}

/**
 * Das Skript starten, losgeloest von diesem Backend.
 *
 * Alles, was in die Befehlszeile kommt, wird gegen ein enges Muster geprueft:
 * hier steht ein Befehl, der als root am Host laeuft.
 *
 * @param {{wurzel: string, info: object}} host aus `ermittleHost`
 * @param {object} p
 * @param {string} p.name Name des Hilfscontainers
 * @param {string} p.etikett sein Etikett
 * @param {string} p.skript Pfad unter der Installation
 * @param {string[]} [p.argumente]
 * @param {boolean} [p.alsRoot] sonst als der Benutzer, dem das Verzeichnis gehoert
 */
async function starteAmHost(host, { name, etikett, skript, argumente = [], alsRoot = false }) {
  const pfad = `${host.wurzel}/${skript}`;
  for (const teil of [pfad, ...argumente]) {
    if (!/^[A-Za-z0-9_./-]+$/.test(teil)) {
      throw new ValidationError('Ein Wert für den Aufruf am Gerät enthält unerlaubte Zeichen.');
    }
  }
  const befehl = ['bash', pfad, ...argumente].join(' ');
  const huelle = alsRoot
    ? `exec ${befehl}`
    : `u=$(stat -c %U ${host.wurzel}); exec su -l "$u" -c '${befehl}'`;

  const docker = dockerService.docker;
  try {
    await docker.getContainer(name).remove({ force: true });
  } catch {
    // war keiner da
  }
  const container = await docker.createContainer({
    name,
    Image: host.info.Image,
    User: 'root',
    Cmd: ['nsenter', '-t', '1', '-m', '-u', '-i', '-n', '-p', '--', 'bash', '-c', huelle],
    Labels: { [etikett]: '1' },
    // Das Image des Backends bringt dessen Healthcheck mit; im Hilfscontainer
    // wird er nie gruen und liesse ihn „unhealthy" melden (J39, Orin 02.10.2026).
    Healthcheck: { Test: ['NONE'] },
    HostConfig: {
      Privileged: true,
      PidMode: 'host',
      RestartPolicy: { Name: 'no' },
      // Nach dem Lauf weg: ein stehengebliebener Container ist ein Ziel fuer den
      // Selbstheilungsdienst.
      AutoRemove: true,
    },
  });
  await container.start();
  logger.info(`Hilfscontainer ${name} gestartet`);
}

module.exports = { ermittleHost, starteAmHost, SICHERER_PFAD, PRAEFIX };
