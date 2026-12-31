/**
 * Womit rechnet dieses Geraet? (J68) Die Auskunft fuer Kontrakt, Schnittstelle
 * und Oberflaeche; ENTSCHIEDEN wird je Aufruf in `modellWeg.js`.
 *
 *   lokal   die lokale KI ist gewaehlt. Ein eingetragener Zugang ruht dann.
 *   extern  keine lokale KI, aber ein KI-Zugang (`ki_zugang`)
 *   ohne    keines von beidem: ein Aufruf bekommt einen Satz statt einer Antwort
 *
 * „Verfuegbar" heisst eingerichtet, nicht: antwortet gerade. Eine Einstellung an
 * einem einzelnen Flow (D4) steht hier nicht, sie gilt nur fuer ihn.
 *
 * `flows_ohne_ki` (J73) ist keine Lage, sondern eine Faehigkeit dieser Fassung:
 * ein Flow ohne KI-Schritt laeuft auch bei `ohne`. Fehlt das Feld, ist das
 * Geraet aelter und bricht dort jeden Lauf ab.
 */

const db = require('../../database');
const { lokaleKiAn } = require('../../utils/bausteine');
const modelService = require('./modelService');
const kiZugang = require('./kiZugang');

const BETRIEBSARTEN = Object.freeze(['lokal', 'extern', 'ohne']);

/** Was die Modelle am Geraet koennen. Dieselbe Regel wie `getDefaultModel`. */
async function lokalVerfuegbar() {
  const { rows } = await db.query(
    `SELECT COALESCE(bool_or(COALESCE(c.task, 'text') IN ('text', 'coding')
                             AND c.model_type IS DISTINCT FROM 'embedding'), false) AS text,
            COALESCE(bool_or(c.supports_vision_input), false) AS bild
       FROM llm_installed_models i
       LEFT JOIN llm_model_catalog c ON c.id = i.id
      WHERE i.status = 'available'`
  );
  return { text: rows[0]?.text === true, bild: rows[0]?.bild === true };
}

/**
 * @returns {Promise<{betriebsart: 'lokal'|'extern'|'ohne', lokal: boolean,
 *   extern: boolean, text: boolean, bild: boolean, einbettung: boolean,
 *   anbieter: string|null, flows_ohne_ki: true}>} `extern`: Anfragen gehen an den Zugang des Geraets
 */
async function lage() {
  if (lokaleKiAn()) {
    return {
      betriebsart: 'lokal',
      lokal: true,
      extern: false,
      ...(await lokalVerfuegbar()),
      einbettung: true,
      anbieter: null,
      flows_ohne_ki: true,
    };
  }
  const zugang = await kiZugang.hole();
  return {
    betriebsart: zugang ? 'extern' : 'ohne',
    lokal: false,
    extern: Boolean(zugang),
    text: Boolean(zugang),
    bild: Boolean(zugang?.modell_bild),
    // Einbettungen rechnet nur die lokale KI (`openaiAuftrag.einbetten`).
    einbettung: false,
    anbieter: zugang?.name ?? null,
    flows_ohne_ki: true,
  };
}

/**
 * Die Modelle, mit denen dieses Geraet rechnet, fuer `GET models` und
 * `GET /v1/models`. Ohne lokale KI sind es die des Zugangs: was von frueher noch
 * in der Tabelle der installierten Modelle steht, antwortet niemandem.
 *
 * @returns {Promise<{modelle: object[], standard: string|null}>}
 */
async function modelle() {
  if (lokaleKiAn()) {
    return {
      modelle: await modelService.getInstalledModels(),
      standard: await modelService.getDefaultModel(),
    };
  }
  const zugang = await kiZugang.hole();
  if (!zugang) {
    return { modelle: [], standard: null };
  }
  const namen = [...new Set([zugang.modell_text, zugang.modell_bild].filter(Boolean))];
  return {
    modelle: namen.map(id => ({
      id,
      name: id,
      category: 'extern',
      ram_required_gb: null,
      supports_vision_input: id === zugang.modell_bild,
      anbieter: zugang.name,
    })),
    standard: zugang.modell_text,
  };
}

module.exports = { lage, modelle, BETRIEBSARTEN };
