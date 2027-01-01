/**
 * Die Flows einer App (Phase C6 des Umbaus vom 26.08.2026).
 *
 * Bis C5 war ein Flow eine Datei unter `/arasul/flows/`, die ein Mensch am
 * Geraet anlegte, und `app.json` nannte in `flows: [...]` nur die Namen derer,
 * die eine App VORAUSSETZT. Wer eine App ausrollte, baute ihre Flows getrennt
 * davon von Hand nach; ob beides zusammenpasste, zeigte sich beim ersten Lauf.
 *
 * Ab C6 bringt das Paket seine Flows mit:
 *
 *     app.json                     "flows": { "verzeichnis": "flows" }
 *     flows/bericht.md             ein Flow, YAML-Kopf + Markdown-Rumpf
 *     flows/pruefen.md             noch einer
 *
 * Beim Einspielen werden sie JE APP UND STAND registriert (`app_flows`). Der
 * Namensraum ist damit die App: zwei Apps duerfen beide einen `bericht` haben,
 * ohne voneinander zu wissen, und der `bericht` des Teststandes ist ein
 * anderer Gegenstand als der des Livestandes -- der Teststand ist eine andere
 * Version.
 *
 * WAS DER ADMINISTRATOR AENDERT, LIEGT NICHT IN DER DATEI (`flow_settings`,
 * `services/flows/flowSettings.js`). Die Datei gehoert dem Partner und kommt
 * mit jedem Paket neu; eine Aenderung darin waere beim naechsten Update weg.
 * Deshalb ueberlebt die Ueberschreibung ein App-Update, ohne dass der Deploy
 * eine Datei aussparen muesste.
 *
 * ORIENTIERUNG AN `.claude/`: eine Datei je Flow, der Auftrag im Rumpf, die
 * Werkzeuge im Kopf, Rollen als Unteragenten. Was dort ein Projekt ist, ist
 * hier eine App.
 */

const fs = require('fs').promises;
const path = require('path');

const db = require('../../database');
const logger = require('../../utils/logger');
const { NotFoundError, ValidationError } = require('../../utils/errors');
const { parseFlowFile } = require('../flows/flowFile');
const { FLOW_NAME_RE } = require('../../schemas/flows');
const flowSettings = require('../flows/flowSettings');
const zeitplaner = require('../flows/zeitplaner');
const { brauchtModell } = require('../flows/modellbedarf');

/** Wie viele Flows ein Paket hoechstens mitbringen darf. */
const MAX_FLOWS = 50;

/**
 * Die Flow-Dateien eines ausgepackten oder abgelegten Standes lesen und
 * pruefen.
 *
 * Ein Aufruf, zwei Benutzer: `appPaket.pruefePaketInhalt` ruft ihn gegen den
 * Eingang, BEVOR gebaut wird (ein Paket, dessen Flow nicht parst, soll gar
 * nicht erst ankommen), und `registriere` gegen den fertigen Versionsordner.
 * Zwei Pruefungen mit unterschiedlicher Strenge waeren zwei Meinungen darueber,
 * was ein gueltiger Flow ist.
 *
 * @param {object} manifest das gepruefte `app.json`
 * @param {string} ordner der Ordner, in dem `manifest.flows.verzeichnis` liegt
 * @returns {Promise<{name: string, definition: object}[]>} leer, wenn das
 *   Manifest keine Flows ankuendigt
 */
async function leseAusPaket(manifest, ordner) {
  if (!manifest.flows) {
    return [];
  }
  const flowOrdner = path.join(ordner, manifest.flows.verzeichnis);

  let eintraege;
  try {
    eintraege = await fs.readdir(flowOrdner, { withFileTypes: true });
  } catch (err) {
    if (err.code === 'ENOENT') {
      throw new ValidationError(
        `Das Manifest verspricht Flows in ${manifest.flows.verzeichnis}/, im Paket gibt es den Ordner nicht.`
      );
    }
    throw err;
  }

  const dateien = eintraege
    .filter(e => e.isFile() && e.name.toLowerCase().endsWith('.md'))
    .map(e => e.name)
    .sort();

  if (dateien.length === 0) {
    throw new ValidationError(
      `${manifest.flows.verzeichnis}/ enthält keine einzige .md-Datei. ` +
        'Ein Manifest, das Flows ankündigt, soll welche mitbringen -- sonst gehört `flows` nicht hinein.'
    );
  }
  if (dateien.length > MAX_FLOWS) {
    throw new ValidationError(`${dateien.length} Flows im Paket, erlaubt sind ${MAX_FLOWS}.`);
  }

  const gelesen = [];
  for (const datei of dateien) {
    const name = datei.slice(0, -3);
    if (!FLOW_NAME_RE.test(name)) {
      throw new ValidationError(
        `Der Dateiname ${datei} ist kein Flow-Name: Kleinbuchstaben, Ziffern und Bindestriche.`
      );
    }
    const text = await fs.readFile(path.join(flowOrdner, datei), 'utf8');
    // `parseFlowFile` wirft einen ValidationError mit der Stelle im Kopf. Der
    // Dateiname geht als Vorgabe mit, damit ein Kopf ohne `name:` ladbar
    // bleibt -- genauso, wie es die Flows der Plattform halten.
    const definition = parseFlowFile(text, { name });

    // Der Dateiname gewinnt nicht ueber den Kopf, aber er muss zu ihm passen.
    // Dieselbe Regel wie beim Manifest (`id`/`version` gegen den Ordner): ein
    // Flow mit zwei Namen ist einer, den man beim naechsten Mal nicht
    // wiederfindet -- die Datenbank kennt ihn unter dem einen, der Partner
    // sucht ihn unter dem anderen.
    if (definition.name !== name) {
      throw new ValidationError(
        `${datei} nennt sich im Kopf "${definition.name}". Dateiname und "name" müssen dasselbe sagen.`
      );
    }

    // KEINE ORDNER FUER APP-FLOWS (C6). `ordner` sind absolute Pfade am
    // Geraet, und ein Flow aus einem Paket koennte damit `/arasul/config`
    // deklarieren und mit `dateien_lesen` die Umgebungsdatei ausliefern.
    //
    // Den Speicher einer App gibt es seit H7, und er ist ihre DATENBANK
    // (`services/app/appDatenbank.js`). Das aendert an dieser Abweisung
    // nichts: die Datenbank erreicht die APP, aus ihrem eigenen Container --
    // ein Flow laeuft im Backend des Geraets, und die Datei-Werkzeuge wollen
    // einen Pfad DORT. Einen abgeschirmten Ordner daneben zu stellen hiesse,
    // einen zweiten Ort einzufuehren, an dem Daten einer App liegen, und damit
    // jede Frage des Betriebs zweimal zu beantworten.
    //
    // Praktisch trifft das nur Flows mit Datei-Werkzeugen: `schemas/flows.js`
    // verlangt fuer die ohnehin einen Ordner, und wer keine benutzt, nennt
    // auch keinen.
    if (definition.ordner.length > 0) {
      throw new ValidationError(
        `${datei} deklariert Ordner (${definition.ordner.join(', ')}). Ein Flow aus einem ` +
          'App-Paket arbeitet ohne Ordner am Gerät; die Datei-Werkzeuge kommen mit den D-Phasen.'
      );
    }

    // Eine Abschluss-Route (Kontrakt 11) ruft das Geraet am Backend der App
    // auf. Ohne Backend gaebe es dort niemanden, der den Empfang bestaetigt:
    // der Lauf stuende fuer immer auf „nicht uebergeben".
    if (definition.abschluss && !manifest.backend) {
      throw new ValidationError(
        `${datei} nennt eine Abschluss-Route (${definition.abschluss.route}), aber die App hat ` +
          'kein Backend. Die Route gehört dem Backend der App; ohne `backend` im Manifest gibt es sie nicht.'
      );
    }
    // Dasselbe fuer eine Route der EIGENEN App unter `routen` (Kontrakt 13).
    // Eine Route einer anderen App prueft das Geraet erst beim Aufruf: die
    // andere App darf spaeter kommen, gehen oder ihren Stand wechseln.
    const eigene = (definition.routen || []).find(r => !r.app || r.app === manifest.id);
    if (eigene && !manifest.backend) {
      throw new ValidationError(
        `${datei} nennt unter "routen" eine Route der eigenen App (${eigene.methode} ${eigene.pfad}), ` +
          'aber die App hat kein Backend. Ohne `backend` im Manifest gibt es sie nicht.'
      );
    }

    gelesen.push({ name, definition });
  }
  return gelesen;
}

/**
 * Die gelesenen Flows eines Standes eintragen.
 *
 * GETRENNT VOM LESEN, und das ist die eigentliche Aussage dieser beiden
 * Funktionen: `leseAusPaket` prueft und kann scheitern, `registriere`
 * schreibt und soll es nicht mehr. Der Aufrufer liest deshalb FRUEH -- bevor
 * er einen Container anfasst -- und schreibt SPAET, wenn der Stand steht.
 * Waeren beide ein Aufruf, faellt ein Flow mit einem Tippfehler erst auf,
 * nachdem die App schon laeuft: der Stand waere neu und seine Flows die alten.
 *
 * ERSETZEN, NICHT ERGAENZEN: was der Stand hat, sagt das Paket, das gerade
 * eingespielt wird. Ein Flow, den die neue Version nicht mehr mitbringt, ist
 * weg -- stehen zu lassen hiesse, einen Flow anzubieten, den niemand mehr
 * pflegt und den kein Paket je wieder aktualisiert.
 *
 * Die Ueberschreibungen des Administrators (`flow_settings`) fasst dieser
 * Aufruf NICHT an. Genau das ist ihr Zweck: sie ueberleben ein App-Update.
 *
 * @param {{appId: string, stand: 'test'|'live', version: string, flows: {name: string, definition: object}[]}} was
 * @returns {Promise<string[]>} die Namen der registrierten Flows
 */
async function registriere({ appId, stand, version, flows: gelesen = [] }) {
  // IN EINER TRANSAKTION, und das ist keine Formsache: erst faellt alles weg,
  // was der Stand hatte, dann kommt das Neue. Risse die Verbindung dazwischen,
  // stuende `app_staende` auf der neuen Version und `app_flows` waere leer
  // oder halb gefuellt -- ein Flow, den der Partner mitgeliefert hat, waere
  // still verschwunden, und niemand bekaeme davon eine Fehlermeldung. Dieser
  // Aufruf steht hinter dem Stand und dem Container; ein Fehler HIER darf
  // deshalb nichts Halbes hinterlassen.
  await db.transaction(async client => {
    await client.query('DELETE FROM public.app_flows WHERE app_id = $1 AND stand = $2', [
      appId,
      stand,
    ]);
    for (const { name, definition } of gelesen) {
      await client.query(
        `INSERT INTO public.app_flows (app_id, stand, name, version, definition)
         VALUES ($1, $2, $3, $4, $5::jsonb)`,
        [appId, stand, name, version, JSON.stringify(definition)]
      );
    }
  });
  if (gelesen.length > 0) {
    logger.info(
      `App-Flows registriert: ${appId}/${stand} ${version} -> ${gelesen.map(f => f.name).join(', ')}`
    );
  }
  return gelesen.map(f => f.name);
}

/**
 * Die Flows eines Standes, wie ein Aufrufer sie sehen soll: Name, Beschreibung,
 * Argumente und das Modell, das sie WIRKLICH treibt (Ueberschreibung
 * eingerechnet).
 *
 * Der Prompt steht nicht darin. Er ist der Auftrag des Partners an das Modell
 * und geht den Aufrufer nichts an; wer ihn braucht, hat das Paket.
 */
async function liste({ appId, stand }) {
  const { rows } = await db.query(
    `SELECT f.name, f.version, f.definition, f.registriert_am, ${zeitplaner.LETZTER_TERMIN_SQL}
       FROM public.app_flows f
      WHERE f.app_id = $1 AND f.stand = $2
      ORDER BY f.name`,
    [appId, stand]
  );
  const einstellungen = await flowSettings.listeFuer(appId);
  return rows.map(z => ({
    name: z.name,
    beschreibung: z.definition.beschreibung || '',
    argumente: (z.definition.argumente || []).map(a => ({
      name: a.name,
      typ: a.typ,
      pflicht: a.pflicht === true,
      beschreibung: a.beschreibung || '',
      optionen: a.optionen || undefined,
    })),
    ...modellAngabe(z, einstellungen.get(z.name)),
    ...artAngabe(z.definition, einstellungen.get(z.name)),
    ...ablaufAngabe(z.definition),
    // Laeuft er auch ohne jede KI (J73), und ohne je einen Anbieter zu fragen (J77)?
    braucht_ki: brauchtModell(z.definition),
    aktiv: einstellungen.get(z.name)?.aktiv !== false,
    // Der Zeitplan (M5): wann, ob pausiert, der naechste Termin, was zuletzt
    // daraus wurde. `null`, wenn der Kopf keinen nennt.
    zeitplan: zeitplaner.angabe({
      definition: z.definition,
      stand,
      einstellung: einstellungen.get(z.name),
      letzter: z.letzter_termin,
    }),
    version: z.version,
    registriert_am: z.registriert_am,
  }));
}

/**
 * Womit ein Flow laeuft, in drei Feldern -- geteilt von `liste` und der
 * Einzelansicht, damit beide dieselbe Auskunft geben (Phase D4).
 *
 *   modell                 der Name, der gilt. Bei einem externen Modell der
 *                          Name beim Anbieter.
 *   modell_ueberschrieben  hat der Administrator etwas entschieden, oder gilt
 *                          das Paket?
 *   extern                 null, solange der Flow hier rechnet; sonst wer, wo
 *                          und welcher Schluessel (nur die letzten vier
 *                          Zeichen -- der Schluessel selbst verlaesst
 *                          `flowSettings` nie).
 *
 * `extern` ist ein eigenes Feld und kein Praefix im Namen. Ein `extern:openai/…`
 * im Modellnamen waere ein zusammengesetzter Schluessel in einem Textfeld, und
 * jeder, der ihn zerlegt, zerlegt ihn ein bisschen anders.
 */
function modellAngabe(zeile, einstellung) {
  const extern = einstellung?.extern_anbieter
    ? {
        anbieter: einstellung.extern_anbieter,
        modell: einstellung.extern_modell,
        basis_url: einstellung.extern_basis_url,
        endet_auf: einstellung.extern_endet_auf,
      }
    : null;
  return {
    modell: extern?.modell || einstellung?.modell || zeile.definition.modell || null,
    modell_ueberschrieben: Boolean(extern || einstellung?.modell),
    extern,
  };
}

/**
 * Die Art eines Flows (M5, Kontrakt 8): was der Kopf erlaubt, und was gilt.
 *
 *   arten              die Arten, die der Partner im Flow-Kopf nennt; ohne
 *                      Angabe nur `autonom` (so lief jeder Flow bisher)
 *   art                die Art, mit der der naechste Lauf startet: die Wahl des
 *                      Administrators, sonst die erste genannte Art
 *   art_ueberschrieben hat der Administrator gewaehlt?
 *
 * Eine gewaehlte Art, die der Kopf nach einem App-Update nicht mehr nennt, gilt
 * nicht mehr: der Partner hat sie dem Flow abgesprochen.
 */
function artAngabe(definition, einstellung) {
  const arten = definition.arten?.length ? definition.arten : ['autonom'];
  const gewaehlt = einstellung?.art && arten.includes(einstellung.art) ? einstellung.art : null;
  return { arten, art: gewaehlt || arten[0], art_ueberschrieben: Boolean(gewaehlt) };
}

/**
 * Wie ein Flow ablaeuft, knapp genug fuer die Liste (M5, Seite der App): die
 * Schritte mit Name und Typ, die Ausloeser und die Freigabestufen aus dem Kopf.
 * Ohne Auftrag und Parameter der Schritte -- die stehen in der Datei (`hole`).
 *
 * Ohne `ausloeser` startet ein Flow von Hand in der App (Kontrakt 8); die
 * Liste sagt das ausdruecklich, damit die Oberflaeche nichts raten muss.
 */
function ablaufAngabe(definition) {
  return {
    schritte: (definition.schritte || []).map(s => ({
      name: s.name,
      typ: s.typ,
      ...(s.werkzeug ? { werkzeug: s.werkzeug } : {}),
      ...(s.rolle ? { rolle: s.rolle } : {}),
    })),
    ausloeser: definition.ausloeser?.length ? definition.ausloeser : [{ typ: 'hand' }],
    stufen: (definition.stufen || []).map(st => ({
      name: st.name,
      bezeichnung: st.bezeichnung || null,
    })),
  };
}

/**
 * EIN Flow eines Standes, so ausfuehrlich, wie ein Administrator ihn lesen
 * will (Phase D4): mit dem Prompt, den Werkzeugen, den Rollen und den Schritten.
 *
 * WARUM HIER DER PROMPT STEHT UND IN `liste` NICHT. Die Liste beantwortet
 * "was hat dieser Stand" und wird bei jedem Blick auf die App geholt; der
 * Prompt gehoert nicht in eine Uebersicht. Diese Antwort dagegen ist die
 * Flow-Datei selbst -- die Frage dahinter lautet "was tut dieser Flow
 * eigentlich", und sie laesst sich ohne den Auftrag an das Modell nicht
 * beantworten.
 *
 * DASS DER PARTNER SIE GESCHRIEBEN HAT, MACHT SIE NICHT GEHEIM. Sie liegt als
 * Datei im Paket, das auf diesem Geraet ausgepackt wurde, und der
 * Administrator, der dieses Geraet verwaltet, darf wissen, was darauf laeuft --
 * er haftet dafuer. Die Route traegt `requireRole('admin')`; ein Mitarbeiter
 * sieht sie nicht.
 *
 * `systemPrompt` heisst nach aussen `prompt`, wie bei den Flows der Plattform
 * (`routes/flows.js`, `toApi`).
 */
async function hole({ appId, stand, name }) {
  const { rows } = await db.query(
    `SELECT f.name, f.version, f.definition, f.registriert_am, ${zeitplaner.LETZTER_TERMIN_SQL}
       FROM public.app_flows f
      WHERE f.app_id = $1 AND f.stand = $2 AND f.name = $3`,
    [appId, stand, name]
  );
  if (rows.length === 0) {
    throw new NotFoundError(`App ${appId} hat im ${stand}-Stand keinen Flow "${name}"`);
  }
  const zeile = rows[0];
  const einstellung = await flowSettings.hole({ appId, flowName: name });
  const { systemPrompt, modell: paketModell, ...rest } = zeile.definition;
  return {
    ...rest,
    prompt: systemPrompt || '',
    app_id: appId,
    stand,
    version: zeile.version,
    registriert_am: zeile.registriert_am,
    // Was das PAKET wollte, neben dem, was GILT. Ohne die erste Angabe sieht
    // ein Administrator nach dem Umstellen nicht mehr, wovon er abgewichen ist.
    paket_modell: paketModell || null,
    ...modellAngabe(zeile, einstellung),
    ...artAngabe(zeile.definition, einstellung),
    braucht_ki: brauchtModell(zeile.definition),
    aktiv: einstellung?.aktiv !== false,
    zeitplan: zeitplaner.angabe({
      definition: zeile.definition,
      stand,
      einstellung,
      letzter: zeile.letzter_termin,
    }),
  };
}

/**
 * Einen Flow einer App laden, fertig fuer den Runner.
 *
 * Hier faellt die Ueberschreibung ein: steht in `flow_settings` ein Modell,
 * gilt es, sonst das aus dem Frontmatter. Der Runner bekommt eine Definition
 * und muss nicht wissen, aus welchen zwei Quellen sie zusammengesetzt ist.
 *
 * NotFound und nicht Forbidden, wenn es den Flow in diesem Stand nicht gibt:
 * derselbe Schnitt wie ueberall am Geraet -- wer nicht darf, erfaehrt nicht,
 * was es gibt.
 *
 * `mitZugang` entschluesselt den Schluessel des externen Modells (D4) und ist
 * deshalb AUSGESCHALTET, solange niemand ihn braucht. Genau ein Aufrufer setzt
 * ihn: der Runner, kurz bevor er das Modell anwaehlt. Die zweite Stelle, die
 * diese Funktion ruft (`routes/external/externalApi.js`, fuer die Argumente
 * eines Flows), bekommt den Klartext damit gar nicht erst in ihren Speicher --
 * eine Zeile weniger, in der ein Geheimnis liegt, und eine Abfrage weniger je
 * Flow-Start.
 */
async function lade({ appId, stand, name, mitZugang = false }) {
  const { rows } = await db.query(
    `SELECT name, version, definition
       FROM public.app_flows
      WHERE app_id = $1 AND stand = $2 AND name = $3`,
    [appId, stand, name]
  );
  if (rows.length === 0) {
    throw new NotFoundError(`App ${appId} hat im ${stand}-Stand keinen Flow "${name}"`);
  }
  const einstellung = await flowSettings.hole({ appId, flowName: name });
  const definition = rows[0].definition;

  // Ein externes Modell (Phase D4) faellt hier genauso ein wie ein lokales,
  // und zwar MIT seinem Schluessel: der Runner bekommt einen fertigen Flow und
  // soll nicht wissen muessen, aus welchen zwei Quellen er zusammengesetzt ist.
  // Der Klartext-Schluessel lebt ab hier nur noch im Speicher dieses Laufs --
  // er wird nicht protokolliert und steht in keiner Antwort.
  //
  // Ein Flow ohne KI-Schritt geht nie an den Anbieter (J77): sein Schluessel
  // wird gar nicht erst entschluesselt. `extern` sagt dem Runner dann nur, dass
  // der Administrator ihn vom Modell dieses Geraets weggestellt hat.
  let zugang = null;
  if (mitZugang && einstellung?.extern_anbieter) {
    zugang = brauchtModell(definition)
      ? await flowSettings.externerZugang({ appId, flowName: name })
      : { anbieter: einstellung.extern_anbieter, modell: null };
  }
  const { art } = artAngabe(definition, einstellung);
  if (zugang) {
    // `modellHier`: womit der Flow an diesem Geraet rechnete. Ein Lauf, der vor
    // dem Anbieter begann, rechnet hier weiter (J79).
    return {
      ...definition,
      art,
      modell: zugang.modell,
      modellHier: definition.modell ?? null,
      extern: zugang,
    };
  }
  return {
    ...definition,
    art,
    ...(einstellung?.modell ? { modell: einstellung.modell } : {}),
  };
}

module.exports = {
  MAX_FLOWS,
  artAngabe,
  leseAusPaket,
  registriere,
  liste,
  hole,
  lade,
};
