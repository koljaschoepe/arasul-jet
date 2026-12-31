/**
 * Subagent-Werkzeug (Plan 011, Schritt 11).
 *
 * Der Orchestrator eines Flows bekommt dieses Werkzeug, wenn der Flow Rollen
 * deklariert. Ruft das Modell `subagent(rolle, auftrag)` auf, dann:
 *
 *   1. wird die genannte Rolle nachgeschlagen (ihr Prompt, ihre Werkzeuge, ihr
 *      Modell, ihr Ergebnis-Vertrag),
 *   2. eine Notbremse geprüft (Gesamtzahl, Zeit, Tiefe — geteilt über den
 *      ganzen Lauf, siehe limits.js),
 *   3. die Rolle in einer EIGENEN Werkzeug-Schleife ausgeführt — sie darf
 *      lesen, suchen, rechnen, und (auf Ebene 1) selbst delegieren,
 *   4. ihr roher Schluss-Text gegen den Ergebnis-Vertrag geprüft und hart
 *      gedeckelt (resultContract.js),
 *   5. an den Orchestrator NUR das vertragskonforme, gekürzte Ergebnis
 *      zurückgegeben. Die Rohdaten der Rolle erreichen den Orchestrator NIE;
 *      sie gehen ausschließlich ins Lauf-Protokoll (raw_output).
 *
 * Genau dieser Schnitt zwischen „was die Rolle gelesen hat" und „was der
 * Orchestrator sieht" ist der Grund, warum ein 7B-Modell hier wie ein großes
 * wirken kann.
 */

const BaseTool = require('../../tools/baseTool');
const logger = require('../../utils/logger');
const { enforceContract } = require('./resultContract');
const { kannDenken, thinkingGewuenscht } = require('../llm/agentConfig');
const modellWeg = require('../llm/modellWeg');

/** Werkzeuge, deren erfolgreicher Aufruf als „hat wirklich geschrieben" zählt. */
const SCHREIB_WERKZEUGE = new Set(['dateien_schreiben', 'dateien_bearbeiten', 'dateien_anhaengen']);

/**
 * Eine gescheiterte Rolle als Hinweis in den Lauf schreiben (J67).
 *
 * Dass der Lauf danach weitergeht, ist Absicht: der Orchestrator bekommt den
 * Fehler als Text und darf einen anderen Weg nehmen. Endet er aber auf
 * „fertig", stand das Scheitern nur am Schritt der Rolle, und niemand sah es.
 * SOFORT geschrieben und nicht am Ende: ein Lauf, der auf eine Freigabe wartet,
 * ueberlebt so einen Neustart mit seinem Hinweis. Einmal je Rolle und Lauf.
 */
async function rolleGescheitert({ context, rolleName, grund }) {
  const { stepRecorder, gemeldeteRollen } = context;
  if (!stepRecorder || gemeldeteRollen?.has(rolleName)) {
    return;
  }
  gemeldeteRollen?.add(rolleName);
  const text = `Die Rolle „${rolleName}" ist gescheitert: ${String(grund).slice(0, 500)} Das Ergebnis des Laufs entstand ohne ihren Beitrag.`;
  try {
    const step = await stepRecorder.beginnen({
      kind: 'hinweis',
      name: 'rolle_gescheitert',
      input: { text, rolle: rolleName },
    });
    await stepRecorder.abschliessen({ stepId: step.id, output: text });
  } catch (err) {
    logger.warn(`Subagent "${rolleName}": Hinweis nicht gespeichert: ${err.message}`);
  }
}

class SubagentTool extends BaseTool {
  get name() {
    return 'subagent';
  }

  get description() {
    return (
      'Delegiert eine Teilaufgabe an eine im Flow deklarierte Rolle. ' +
      'Zurück kommt NUR das vertraglich vereinbarte, gekürzte Ergebnis, nie die Rohdaten.'
    );
  }

  get parameters() {
    return {
      rolle: {
        type: 'string',
        description: 'Name der Rolle, an die delegiert wird',
        required: true,
      },
      auftrag: {
        type: 'string',
        description: 'Was die Rolle konkret tun soll',
        required: true,
      },
    };
  }

  /**
   * @param {{rolle?:string, auftrag?:string}} params
   * @param {object} context - Vom Runner gestellt:
   *   `rollen` (Rollen-Deklarationen), `limits` (RunLimits, geteilt),
   *   `depth` (Tiefe des Aufrufers, Orchestrator = 0), `model` (Vorgabe-Modell),
   *   `werkzeugRunden`, `roleContextBase` (Ordner/Wissensraum/Container für die
   *   Werkzeuge der Rolle), `stepRecorder` (persistiert Schritte als Baum:
   *   `beginnen`/`abschliessen`, siehe runFlow.js), `parentStepId` (Schritt des
   *   AUFRUFENDEN Subagenten, falls verschachtelt), `makeTools`, `runLoop`
   *   (austauschbar für Tests).
   */
  async execute(params = {}, context = {}) {
    const {
      rollen = [],
      limits,
      depth = 0,
      model: defaultModel,
      werkzeugRunden = 10,
      roleContextBase = {},
      stepRecorder,
      parentStepId = null,
      makeTools = require('./toolRegistry').buildTools,
      runLoop = require('./toolLoop').runFlowLoop,
    } = context;

    const rolleName = String(params.rolle || '').trim();
    const auftrag = String(params.auftrag || '').trim();

    if (!rolleName) {
      return 'Fehler: "rolle" darf nicht leer sein.';
    }
    const rolle = rollen.find(r => r.name === rolleName);
    if (!rolle) {
      const namen = rollen.map(r => r.name).join(', ') || '(keine)';
      return `Fehler: Rolle "${rolleName}" ist nicht deklariert. Verfügbar: ${namen}.`;
    }
    if (!auftrag) {
      return 'Fehler: "auftrag" darf nicht leer sein.';
    }
    if (!limits) {
      return 'Fehler: Für diesen Lauf sind keine Grenzen gesetzt, Delegation nicht möglich.';
    }

    // Das Rundenbudget DIESER Rolle (Plan 023 I5, gemessen am 22.08.2026).
    //
    // Ohne eigene Angabe erbt die Rolle das Budget des Flows. Beim
    // `recherche`-Flow waren das 12 Runden JE Delegation, und die Rolle
    // `sucher` rief `web_suche` 26-mal auf, obwohl ihr Prompt drei bis fünf
    // URLs verlangt. Der Lauf lief nach 1216 Sekunden ins Zeitlimit, ohne je
    // eine Antwort zu schreiben.
    //
    // Groesser als das Budget des Flows wird es nie: eine Rolle darf nicht
    // mehr Luft haben als der Lauf, in dem sie steckt.
    const rollenRunden = rolle.runden ? Math.min(rolle.runden, werkzeugRunden) : werkzeugRunden;

    // Notbremse: zählt den Aufruf nur, wenn er erlaubt ist.
    const grund = limits.subagentErlaubt(depth);
    if (grund) {
      return `Abgebrochen: ${grund}.`;
    }

    // Werkzeuge der Rolle. Enthält die Rolle selbst `subagent`, bekommt sie
    // wieder ein SubagentTool — die nächste Ebene. Die Tiefe wird unten erhöht,
    // die Notbremse fängt eine zu tiefe Verschachtelung ab.
    const roleTools = makeTools(rolle.werkzeuge);
    // Ein Modell, das der Schritt vorgibt (M5, Modell je Schritt), sticht das der
    // Rolle: der Admin hat den Schritt umgestellt.
    //
    // Draussen oder hier: `modellWeg.fuerRolle`. Draussen gilt das Modell des
    // Zugangs, und genau das soll am Schritt stehen.
    let extern = modellWeg.fuerRolle({
      rolle,
      extern: context.extern || null,
      modellErzwungen: context.modellErzwungen === true,
    });
    if (extern && context.bilder?.length > 0) {
      extern = modellWeg.fuerBilder(extern);
    }
    const rollenModell =
      extern?.modell || (context.modellErzwungen ? defaultModel : rolle.modell || defaultModel);

    // Den Subagent-Schritt VOR der Ausführung anlegen — so zeigt die Lauf-Ansicht
    // den arbeitenden Agenten live, nicht erst nach seinem Abschluss. Alles, was
    // die Rolle an Werkzeugen aufruft, hängt sich als Kind-Schritt darunter
    // (parent_step_id) — der aufklappbare Agenten-Baum.
    let eigenerSchritt = null;
    if (stepRecorder) {
      try {
        eigenerSchritt = await stepRecorder.beginnen({
          kind: 'subagent',
          name: rolleName,
          // Was die Rolle an Bildern bekam (M5, Kontrakt 14): Pfad, Art, Seiten
          // und Groesse des Originals, nie die Bilder selbst.
          input: context.originalInfo ? { auftrag, original: context.originalInfo } : { auftrag },
          parentStepId,
          modell: rollenModell,
        });
      } catch (err) {
        logger.warn(`Subagent "${rolleName}": Schritt nicht angelegt: ${err.message}`);
      }
    }

    // Kontext der Rolle: die Basis (Ordner, Wissensraum, Container) für ihre
    // eigenen Werkzeuge, PLUS die geteilten Lauf-Daten mit ERHÖHTER Tiefe.
    const roleContext = {
      ...roleContextBase,
      rollen,
      limits,
      depth: depth + 1,
      model: defaultModel,
      werkzeugRunden,
      roleContextBase,
      stepRecorder,
      // Delegiert die Rolle selbst weiter, hängt sich DEREN Schritt unter diesen.
      parentStepId: eigenerSchritt ? eigenerSchritt.id : parentStepId,
      makeTools,
      runLoop,
      // Auch die naechste Ebene rechnet dort, wo der Lauf rechnet.
      extern: context.extern || null,
      // Abbruch-Signal weiterreichen, damit auch Ebene 2 es prüft.
      signal: context.signal,
    };

    // Der Rolle den Ergebnis-Vertrag ansagen. Das ist die Bitte an das Modell,
    // sich daran zu halten; erzwungen wird er anschließend hart durch
    // enforceContract — der Prompt allein genügt kleinen Modellen nicht.
    //
    // AUSSER bei Schreib-Rollen (Harness v2): Der „antworte nur mit JSON"-
    // Vertrag drängte autor/entwickler nachweislich dazu, den Dateiinhalt als
    // JSON-TEXT zurückzugeben, statt dateien_schreiben zu rufen — die Wurzel
    // des „Subagent schreibt nicht selbst"-Problems. Schreib-Rollen bekommen
    // deshalb einen Schreib-Vertrag; enforceContract deckelt ihren Bericht
    // über den Nicht-JSON-Rückfall trotzdem hart.
    const felder = rolle.ergebnis.felder;
    const schreibRolle =
      rolle.schreibend === true || (rolle.werkzeuge || []).some(w => SCHREIB_WERKZEUGE.has(w));
    const vertragsHinweis = schreibRolle
      ? `\n\nWICHTIG: Führe die Schreibarbeit SELBST mit deinen Werkzeugen aus ` +
        `(dateien_schreiben, dateien_anhaengen, dateien_bearbeiten), gib den Inhalt ` +
        `NIEMALS nur als Antwort-Text zurück. Antworte am Ende mit einem kurzen Bericht ` +
        `(1-3 Sätze): welche Dateien du geschrieben oder geändert hast.`
      : `\n\nAntworte AM ENDE ausschließlich mit einem JSON-Objekt mit genau diesen Feldern: ` +
        `${felder.join(', ')}. Kein Text davor oder danach, keine weiteren Felder.` +
        (context.erkennend
          ? ` Ein Feld, das du nicht sicher lesen kannst, lässt du leer; ein Feld, bei dem du ` +
            `unsicher bist, nennst du zusätzlich in "unsicher" (Liste der Feldnamen).`
          : '');

    // Thinking (Interview 2026-07-30): Wenn der Aufrufer es wünscht
    // (Chat-Agent setzt denkenSubagenten) und das Rollen-Modell denken kann,
    // läuft die Rolle mit Reasoning — Flows bleiben unverändert schnell.
    // require erst hier statt am Modulkopf: toolLoop wird oben bereits als
    // Default für context.runLoop lazy geholt — derselbe Stil vermeidet eine
    // Import-Verflechtung beim Modul-Load (subagent ↔ toolLoop-Umfeld).
    const denkt =
      context.denkenSubagenten === true &&
      thinkingGewuenscht() &&
      kannDenken(await require('./toolLoop').zuOllamaName(rollenModell));

    // Mitschreiben, WAS die Rolle liest. Genau das ist das Rohmaterial, das der
    // Orchestrator nie sehen darf, das aber laut §6 im Lauf-Protokoll sichtbar
    // sein soll. Der Werkzeug-Verlauf der Rolle (ihre Seiten, Dateien, Treffer)
    // wird hier gesammelt und unten als `raw` weitergegeben — er landet im
    // raw_output des Subagent-Schritts, nicht in der Antwort an den Orchestrator.
    // Gedeckelt: ein einzelnes Werkzeug-Ergebnis kann 256 KB groß sein
    // (dateien_lesen), eine Rolle darf bis zu `werkzeugRunden` Aufrufe machen —
    // ungedeckelt liefe raw_output in den zweistelligen MB-Bereich (Speicher +
    // flow_run_steps). Pro Eintrag und in Summe hart begrenzen.
    const RAW_EINTRAG_MAX = 4000;
    const RAW_GESAMT_MAX = 64_000;
    const gelesenes = [];
    let rawBytes = 0;
    let rawVoll = false;
    const rawPush = zeile => {
      if (rawVoll) {
        return;
      }
      const kurz =
        zeile.length > RAW_EINTRAG_MAX ? `${zeile.slice(0, RAW_EINTRAG_MAX)} … [gekürzt]` : zeile;
      if (rawBytes + kurz.length > RAW_GESAMT_MAX) {
        gelesenes.push('… [weitere Werkzeug-Ausgaben gekürzt]');
        rawVoll = true;
        return;
      }
      rawBytes += kurz.length;
      gelesenes.push(kurz);
    };
    // Innere Werkzeug-Aufrufe der Rolle als ECHTE Kind-Schritte mitschreiben
    // (parent_step_id = dieser Subagent-Schritt) — zusätzlich zum Text-Verlauf
    // in raw_output. Delegiert die Rolle an einen weiteren Subagenten, schreibt
    // DESSEN execute den Schritt selbst — hier nicht doppelt anlegen.
    const offeneKinder = new Map(); // toolName → stepId
    let hatGeschrieben = false; // Platten-Wahrheit: kam ein ERFOLGREICHER Schreib-Aufruf?
    const rolleOnEvent = async evt => {
      if (
        evt.type === 'tool_result' &&
        SCHREIB_WERKZEUGE.has(evt.tool) &&
        !/^Fehler/.test(String(evt.result || ''))
      ) {
        hatGeschrieben = true;
      }
      if (evt.type === 'tool_start') {
        rawPush(`→ ${evt.tool}(${JSON.stringify(evt.params || {})})`);
        if (stepRecorder && eigenerSchritt && evt.tool !== 'subagent') {
          try {
            const kind = await stepRecorder.beginnen({
              kind: 'werkzeug',
              name: evt.tool || '',
              input: evt.params || {},
              parentStepId: eigenerSchritt.id,
            });
            offeneKinder.set(evt.tool, kind.id);
          } catch (err) {
            logger.warn(`Subagent "${rolleName}": Kind-Schritt nicht angelegt: ${err.message}`);
          }
        }
      } else if (evt.type === 'tool_result') {
        rawPush(`← ${evt.tool}: ${evt.result}`);
        if (stepRecorder && evt.tool !== 'subagent') {
          const kindId = offeneKinder.get(evt.tool);
          if (kindId) {
            offeneKinder.delete(evt.tool);
            try {
              await stepRecorder.abschliessen({ stepId: kindId, output: evt.result });
            } catch (err) {
              logger.warn(
                `Subagent "${rolleName}": Kind-Schritt nicht abgeschlossen: ${err.message}`
              );
            }
          }
        }
      }
    };

    let ergebnis;
    try {
      ergebnis = await runLoop({
        model: rollenModell,
        extern,
        systemPrompt: rolle.prompt + vertragsHinweis,
        userInput: auftrag,
        tools: roleTools,
        // Eine Rolle darf ihr eigenes, kleineres Budget nennen (Plan 023 I5).
        // Groesser als das des Flows wird es nie: sonst haette eine Rolle mehr
        // Luft als der Lauf, in dem sie steckt.
        maxRunden: rollenRunden,
        // Die geteilte Frist als verbleibende Sekunden — so gilt EIN Zeitlimit
        // über den ganzen Lauf, nicht je Ebene neu.
        zeitlimitS: limits.restSekunden(),
        context: roleContext,
        think: denkt,
        // Das Original eines erkennenden Schritts als Bilder (M5, Kontrakt 14).
        bilder: context.bilder || null,
        // Dasselbe Abbruch-Signal wie der Orchestrator: ein Abbruch stoppt auch
        // eine gerade laufende Rolle vor ihrem nächsten Modell-Aufruf.
        signal: context.signal,
        onEvent: rolleOnEvent,
      });

      // Schreib-Verifikation IN der Rolle (Harness v2): Hat eine Schreib-Rolle
      // den Lauf beendet, ohne je erfolgreich zu schreiben, bekommt sie EINE
      // harte Nachfass-Schleife — statt dass erst der Orchestrator die Lüge
      // per Platten-Diff entdeckt und die Arbeit selbst nachholen muss.
      if (schreibRolle && !hatGeschrieben && !(context.signal && context.signal.aborted)) {
        const nachfass = await runLoop({
          model: rollenModell,
          extern,
          systemPrompt: rolle.prompt + vertragsHinweis,
          userInput:
            `${auftrag}\n\nDu hast beim ersten Versuch KEINE Datei geschrieben, dein ` +
            `Bericht war eine bloße Behauptung. Führe den Auftrag JETZT aus: rufe ` +
            `dateien_schreiben (bzw. dateien_anhaengen/dateien_bearbeiten) mit dem ` +
            `vollständigen Inhalt auf und berichte erst danach.`,
          tools: roleTools,
          maxRunden: Math.min(rollenRunden, 6),
          zeitlimitS: limits.restSekunden(),
          context: roleContext,
          think: denkt,
          signal: context.signal,
          onEvent: rolleOnEvent,
        });
        if (hatGeschrieben) {
          // Auch wenn die Nachfass-Schleife ohne Schluss-Text endete (z. B.
          // maxRunden mitten im Werkzeug): der Schreib-Erfolg zählt — die
          // ursprüngliche „ich habe geschrieben"-Behauptung darf nicht als
          // Ergebnis stehen bleiben (Review PR #278).
          ergebnis =
            nachfass && nachfass.result
              ? nachfass
              : { result: 'Dateien wurden in der Nachfass-Runde geschrieben.' };
        }
      }
    } catch (err) {
      logger.warn(`Subagent-Rolle "${rolleName}" fehlgeschlagen: ${err.message}`);
      // Auch der Fehlertext geht gedeckelt zurück — die eine Rückgabe, die nicht
      // durch enforceContract läuft, darf den Orchestrator-Kontext nicht fluten.
      const msg = `Fehler: Rolle "${rolleName}" konnte nicht ausgeführt werden: ${err.message}`;
      const gekappt =
        msg.length > rolle.ergebnis.max_zeichen ? msg.slice(0, rolle.ergebnis.max_zeichen) : msg;
      if (stepRecorder && eigenerSchritt) {
        try {
          await stepRecorder.abschliessen({
            stepId: eigenerSchritt.id,
            output: gekappt,
            rawOutput: gelesenes.length
              ? `[Werkzeug-Verlauf der Rolle]\n${gelesenes.join('\n')}`
              : null,
            status: 'fehler',
          });
        } catch (e) {
          logger.warn(`Subagent "${rolleName}": Fehler-Schritt nicht gespeichert: ${e.message}`);
        }
      }
      await rolleGescheitert({ context, rolleName, grund: err.message });
      return gekappt;
    }

    // Ein gescheiterter Modell-Aufruf ist kein leeres Ergebnis (22.08.2026).
    //
    // `runLoop` WIRFT bei einem Fehler nicht, sondern gibt
    // `{ result: '', runden: 0, error: '...' }` zurueck. Der `catch` oben
    // greift deshalb nie, `error` wurde nirgends gelesen, und der Schritt ging
    // als `fertig` mit leerem Ergebnis durch.
    //
    // Am Orin gemessen: der `handbuch-bau`-Flow verlangt je Abschnitt
    // "mindestens 80 Zeilen ausfuehrlichem HTML-Inhalt" in EINEM
    // Werkzeugaufruf. Das Standardmodell schafft bei rund zehn Token je
    // Sekunde keine 80 Zeilen in den 120 Sekunden von FLOW_LLM_TIMEOUT_MS.
    // Acht Delegationen liefen ins Zeitlimit, acht Schritte standen auf
    // `fertig`, und die Datei blieb bei 373 Bytes. Der Lauf meldete Erfolg.
    //
    // Ein Flow, der Erfolg meldet und ein kaputtes Ergebnis hinterlaesst, ist
    // schlimmer als einer, der abbricht.
    if (ergebnis && ergebnis.error && !String(ergebnis.result || '').trim()) {
      const msg =
        `Fehler: Rolle "${rolleName}" hat nichts geliefert: ${ergebnis.error}. ` +
        `Bei einem Zeitlimit hilft ein kleinerer Auftrag je Delegation.`;
      const gekappt =
        msg.length > rolle.ergebnis.max_zeichen ? msg.slice(0, rolle.ergebnis.max_zeichen) : msg;
      logger.warn(`Subagent-Rolle "${rolleName}" ohne Ergebnis: ${ergebnis.error}`);
      if (stepRecorder && eigenerSchritt) {
        try {
          await stepRecorder.abschliessen({
            stepId: eigenerSchritt.id,
            output: gekappt,
            rawOutput: gelesenes.length
              ? `[Werkzeug-Verlauf der Rolle]\n${gelesenes.join('\n')}`
              : null,
            status: 'fehler',
          });
        } catch (err) {
          logger.warn(`Subagent "${rolleName}": Schritt nicht gespeichert: ${err.message}`);
        }
      }
      await rolleGescheitert({ context, rolleName, grund: ergebnis.error });
      return gekappt;
    }

    const schlussText = ergebnis && ergebnis.result ? String(ergebnis.result) : '';
    // `raw` fürs Protokoll = was die Rolle gelesen hat PLUS ihr Schluss-Text.
    const raw = [
      gelesenes.length ? `[Werkzeug-Verlauf der Rolle]\n${gelesenes.join('\n')}` : null,
      `[Schluss-Text der Rolle]\n${schlussText}`,
    ]
      .filter(Boolean)
      .join('\n\n');

    // Der Vertrag wird gegen den SCHLUSS-Text geprüft (dort steht das JSON), nicht
    // gegen den Werkzeug-Verlauf.
    const {
      text,
      felder: felderObj,
      json,
      unsicher,
    } = enforceContract(schlussText, rolle.ergebnis);
    // Wer erkennt (M5), bekommt die Felder mit: der Executor legt bei fehlender
    // oder unsicherer Erkennung eine Freigabe an.
    if (typeof context.onErgebnis === 'function') {
      context.onErgebnis({ felder: felderObj, json, unsicher });
    }

    // Rohdaten INS PROTOKOLL, nicht in die Antwort: Der Schritt hält beide
    // Seiten fest — das Verdichtete (output) und das Rohe (raw_output).
    if (stepRecorder && eigenerSchritt) {
      try {
        await stepRecorder.abschliessen({
          stepId: eigenerSchritt.id,
          output: text,
          rawOutput: raw,
          status: 'fertig',
          felder: felderObj,
        });
      } catch (err) {
        logger.warn(`Subagent "${rolleName}": Schritt nicht gespeichert: ${err.message}`);
      }
    }

    // An den Orchestrator geht AUSSCHLIESSLICH das vertragskonforme Ergebnis.
    return text;
  }
}

module.exports = SubagentTool;
