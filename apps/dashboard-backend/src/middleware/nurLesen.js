/**
 * Nur lesen nach Ablauf der Lizenz (J63, Beschluss des Inhabers vom 30.11.2026,
 * Vertrag Endkunde Ziffer 4 Abs. 4).
 *
 * Laeuft die Lizenzdatei ab, arbeitet das Geraet 30 Tage weiter und zeigt dem
 * Admin einen Hinweis. Danach steht es nur zum Lesen bereit: Daten ansehen und
 * exportieren, nichts anlegen oder aendern, keine neuen Apps. Ob das gilt,
 * sagt `licenseService.istNurLesen()` -- wahr nur nach einer ECHT signierten,
 * abgelaufenen Lizenz, auch wenn ihre Datei nicht mehr da liegt (J74), nie fuer
 * ein Geraet, das keine trug.
 *
 * Gehalten wird an EINER Regel, an drei Stellen:
 *   - `/api` und `/v1` (diese Middleware): jede Methode ausser GET, HEAD und
 *     OPTIONS, mit wenigen Ausnahmen unten;
 *   - die Forward-Auth vor dem Backend jeder App (`GET /api/apps/:id/zugang`)
 *     liest `X-Forwarded-Method` und laesst nur lesende Anfragen durch
 *     (`pruefeMethode`);
 *   - der Zeitplaner startet keinen Flow, und die Tuer zum Terminal bleibt zu.
 *
 * DIE AUSNAHMEN sind genau die Wege, ohne die das Geraet nicht aus dem
 * Zustand herauskaeme oder die Daten nicht mitnehmen liesse: anmelden und
 * abmelden (`/auth`), die neue Lizenz einspielen (`/license/activate`), eine
 * Sicherung ziehen (`/backup/sicherung`, das ist der Export des ganzen
 * Geraets) und den Schluessel dazu zeigen lassen (`/backup/ziel/schluessel`,
 * ohne ihn oeffnet sie niemand), der Ausweis fuer den Rechner eines Menschen (`/ausweise`, damit
 * liest das CLI den Firmenordner), die eigene Darstellung (Hell oder
 * Dunkel aendert keine Daten) und das Loeschen vor der Weitergabe (J81): wer
 * nicht verlaengert, gibt das Geraet zurueck, und gerade dann muss es leer sein.
 * Dazu das Widerrufen eines Kit-Schluessels (J83): einen Zugang zu schliessen
 * haengt an keiner Lizenz. Einen neuen anlegen geht nicht.
 */

const licenseService = require('../services/app/licenseService');
const { NurLesenError } = require('../utils/errors');

const LESEND = new Set(['GET', 'HEAD', 'OPTIONS']);

/** Pfade unter `/api`, die auch im Zustand nur lesen schreiben duerfen. */
const AUSNAHMEN = [
  /^\/auth(\/|$)/,
  /^\/license\/activate\/?$/,
  /^\/backup\/sicherung\/?$/,
  /^\/backup\/ziel\/schluessel(\/bestaetigt)?\/?$/,
  /^\/ausweise(\/|$)/,
  /^\/darstellung(\/|$)/,
  /^\/werksreset\/weitergabe(\/|$)/,
  /^\/kit-schluessel\/\d+\/?$/,
];

// Ohne Methode ist es die Anfrage an die Forward-Auth selbst, und die ist GET.
function istLesend(methode) {
  return !methode || LESEND.has(String(methode).toUpperCase());
}

/**
 * Wirft `NurLesenError`, wenn das Geraet nur zum Lesen bereitsteht und die
 * Methode schreibt. Fuer die Forward-Auth der Apps und andere Stellen, die
 * keine Express-Kette sind.
 * @param {string} methode HTTP-Methode der eigentlichen Anfrage
 */
async function pruefeMethode(methode) {
  if (istLesend(methode)) {
    return;
  }
  if (await licenseService.istNurLesen()) {
    throw new NurLesenError();
  }
}

/**
 * Express-Middleware fuer `/api` und `/v1`. `ausnahmen` gilt nur unter `/api`.
 * @param {{ ausnahmen?: boolean }} [optionen]
 */
function nurLesen({ ausnahmen = true } = {}) {
  return (req, res, next) => {
    if (istLesend(req.method)) {
      return next();
    }
    if (ausnahmen && AUSNAHMEN.some(muster => muster.test(req.path))) {
      return next();
    }
    licenseService
      .istNurLesen()
      .then(an => next(an ? new NurLesenError() : undefined))
      .catch(next);
    return undefined;
  };
}

module.exports = { nurLesen, pruefeMethode, istLesend, AUSNAHMEN };
