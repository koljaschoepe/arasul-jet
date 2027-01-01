/**
 * Ein Skript im Sicherungs-Container laufen lassen: die eine Stelle, ueber die
 * `sicherungsdienst.js` und `ausserHaus.js` dorthin rufen.
 */

const logger = require('../../utils/logger');
const { entflechter } = require('../../utils/dockerAusgabe');
const { ServiceUnavailableError } = require('../../utils/errors');
const dockerService = require('../core/docker');

/**
 * Welcher Sicherungsdienst gemeint ist -- MIT dem Praefix des Stacks.
 *
 * Auf dem Orin laufen zwei Stacks: der Betrieb und der Pruefstand
 * (`compose/pruefstand.vars`, `CONTAINER_PREFIX=pruef-`). Containernamen sind
 * global und nicht je Projekt; ohne das Praefix wuerde das Backend des
 * PRUEFSTANDS den Sicherungsdienst des BETRIEBS ansprechen -- und die
 * Wiederherstellung, die eine Abnahme dort ausloest, traefe die Daten des
 * Kunden. Genau dafuer gibt es den Pruefstand nicht.
 */
const CONTAINER = `${process.env.CONTAINER_PREFIX || ''}backup-service`;

/**
 * Ein Skript im Sicherungs-Container laufen lassen.
 *
 * Ueber dockerode und den Proxy, nicht ueber ein `docker`-Programm: im
 * Backend-Image gibt es keines (`apk add git tzdata`), und ein Aufruf davon
 * scheitert mit ENOENT -- genau daran ist der Aktualisierungsweg jahrelang
 * still gescheitert.
 *
 * Die Ausgabe wird eingesammelt und gekuerzt zurueckgegeben: sie ist die
 * einzige Erklaerung, die ein Mensch bekommt, wenn etwas schiefgeht, und sie
 * gehoert deshalb in die Antwort und nicht nur ins Protokoll.
 *
 * `env` bekommt, was nicht in die Befehlszeile gehoert (der
 * Wiederherstellungscode, J37): Befehlszeilen stehen in der Prozessliste, die
 * Umgebung eines `exec` nicht.
 *
 * @param {string[]} befehl
 * @param {number} zeitlimitMs
 * @param {string[]} [env] Eintraege der Form `NAME=wert`
 * @param {{ungekuerzt?: boolean}} [optionen] `ungekuerzt`: fuer eine Ausgabe,
 *   die das Backend liest und die nie an einen Menschen geht
 */
async function imContainer(befehl, zeitlimitMs, env = [], { ungekuerzt = false } = {}) {
  const docker = dockerService.docker;
  const container = docker.getContainer(CONTAINER);

  let laeuft = false;
  try {
    const info = await container.inspect();
    laeuft = info.State?.Running === true;
  } catch (fehler) {
    if (fehler.statusCode === 404) {
      throw new ServiceUnavailableError(
        `Den Sicherungsdienst (${CONTAINER}) gibt es an diesem Gerät nicht. ` +
          'Ohne ihn lässt sich weder sichern noch wiederherstellen.'
      );
    }
    throw fehler;
  }
  if (!laeuft) {
    throw new ServiceUnavailableError(
      `Der Sicherungsdienst (${CONTAINER}) läuft nicht. ` + 'Erst starten, dann noch einmal.'
    );
  }

  const exec = await container.exec({
    Cmd: befehl,
    ...(env.length > 0 ? { Env: env } : {}),
    AttachStdout: true,
    AttachStderr: true,
    // Ausdruecklich ohne Terminal: mit einem schrieben Werkzeuge Farben und
    // Fortschrittsbalken, und gelesen wird das in der Oberflaeche.
    Tty: false,
  });
  const strom = await exec.start({ hijack: true, stdin: false });

  // Der Strom traegt je Block acht Byte Vorspann (J35, 25.09.2026): sie
  // werden entflochten, nicht gefiltert -- siehe `utils/dockerAusgabe.js`.
  const ausgabeStrom = entflechter();
  await new Promise((fertig, scheitern) => {
    const uhr = setTimeout(() => {
      // Befehl und Pfad nur im Log (J35).
      logger.warn(`${befehl[0]} hat nach ${Math.round(zeitlimitMs / 1000)}s nicht geantwortet`);
      scheitern(
        new ServiceUnavailableError(
          `Die Sicherung hat nach ${Math.round(zeitlimitMs / 60000).toLocaleString('de-DE')} ` +
            'Minuten nicht geantwortet. Sehen Sie später unter „Sicherung“ nach, ob sie noch ' +
            'fertig wurde.'
        )
      );
    }, zeitlimitMs);
    strom.on('data', stueck => ausgabeStrom.schreibe(stueck));
    strom.on('end', () => {
      clearTimeout(uhr);
      fertig();
    });
    strom.on('error', fehler => {
      clearTimeout(uhr);
      scheitern(fehler);
    });
  });

  const ergebnis = await exec.inspect();
  const ausgabe = ausgabeStrom.text().trim();
  return {
    code: ergebnis.ExitCode ?? -1,
    ausgabe: !ungekuerzt && ausgabe.length > 4000 ? `…${ausgabe.slice(-4000)}` : ausgabe,
  };
}

module.exports = { imContainer };
