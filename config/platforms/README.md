# config/platforms — Plattform-Profile (HAL-Katalog)

Deklarativer Katalog je Zielgerät. **Eine Stelle** beschreibt die Hardware,
alle anderen fragen sie ab — der Kern der Hardware-Abstraktionsschicht aus
Plan 020 (Schritt 2).

`scripts/setup/detect-platform.sh` erkennt die laufende Plattform und liefert
über das Kommando `platform-profile` den passenden Profilnamen bzw. die
zugehörige JSON. Von hier aus konsumieren spätere Schritte (Engine +
Modell-Manager in Schritt 3, Emulations-Validierung in Schritt 6) dieselbe
Quelle, statt Hardware-Wissen erneut zu verteilen.

## Schema

| Feld                 | Bedeutung                                                                                                                                                               |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                 | Profil-/Dateiname (ohne `.json`)                                                                                                                                        |
| `display_name`       | Menschenlesbarer Gerätename                                                                                                                                             |
| `arch`               | `arm64` oder `amd64` (Docker-Build-Target)                                                                                                                              |
| `compute_capability` | CUDA `sm_*`. `confirmed:false` = spekulativ, **am echten Gerät zu bestätigen** (Plan 020 §6)                                                                            |
| `memory_budget_gb`   | Für die Engine nutzbares Speicherbudget (unified/VRAM)                                                                                                                  |
| `default_model`      | Standard-Modell: der Standard der Kurzliste, auf jedem Ziel derselbe                                                                                                    |
| `models`             | Die Kurzliste (`config/modelle/kurzliste.json`), auf jedem Ziel dieselbe                                                                                                |
| `precision`          | Zielpräzision (`nvfp4`, `fp8`, `q4_gguf`, …)                                                                                                                            |
| `engine`             | `ollama` (Orin, Spark) oder `vllm` (Thor/x86, nicht gebaut). Einzige Engine-Quelle (Plan 021)                                                                           |
| `gpu_query`          | Kommando zum Auslesen des GPU-Status (`nvidia-smi` vs. `tegrastats`)                                                                                                    |
| `ld_library_path`    | CUDA-Bibliothekspfad des Ziels; am Spark wird er `OLLAMA_LD_LIBRARY_PATH` in der `.env`                                                                                 |
| `bau`                | Nur wo ein Ziel eigene Abbilder baut: `dockerfile` (Name neben dem Jetson-`Dockerfile` von `llm-service` und `embedding-service`, wird `GPU_DOCKERFILE`) und `platform` |
| `max_num_seqs`       | Parallel-Grenze der Engine (Continuous-Batching-Slots)                                                                                                                  |
| `verification`       | Nachweisstufe in Plan 020 (`live`, `emulation`, `follow-up`)                                                                                                            |
| `notes`              | Kontext/Vorbehalte                                                                                                                                                      |

## Eine Modell-Liste fuer alle Ziele (Phase C8)

`models` traegt in jedem Profil dieselben vier Kennungen, und `default_model`
denselben Standard. Das ist keine Nachlaessigkeit, sondern die Entscheidung vom
27.08.2026: der Katalog ist eine **Zusage** ueber vier gemessene Modelle, kein
Vorschlag je Hardware. Ein Profil, das ein fuenftes nennt, waere ein Modell, das
niemand gemessen hat und dessen Fehlschlag Arasul erklaeren muesste.

Die Quelle ist `config/modelle/kurzliste.json`; `scripts/test/kurzliste.py`
haelt Profile, Migration 175, `utils/hardware.js` und die beiden Skripte daran.

**Ehrlich dazu**: nachgewiesen ist das nur auf `orin-64`, dem einzigen
vorhandenen Geraet, und dort auf dem GGUF-Track ueber Ollama. Auf den
vllm-Zielen muessen dieselben vier Modelle in der jeweiligen Praezision
bereitgestellt werden; gebaut und gemessen ist das nicht.

## `default_model` und der Rueckfall `gemma4:e4b` (geklaert in J41)

Zwei Zahlen sehen nach einem Widerspruch aus und sind keiner. `default_model`
jedes Profils, auch das des Spark, ist der Standard der Kurzliste
(`qwen3.8:27b-q4_K_M`). Der Rueckfall `gemma4:e4b` in `compose/compose.ai.yaml`,
`services/llm-service/entrypoint.sh`, `api_server.py`, `.env.template` und den
Setup-Skripten ist das kleine Modell, das **jedes** Geraet traegt; er gilt nur,
wo keine `.env` einen `LLM_MODEL` setzt. Die Installation schreibt ihn aus dem
Profil (`spark_konfiguration` fuer den Spark), also greift der Rueckfall auf
einem installierten Geraet nie. Gemessen wird das bei jedem Zug im Job
Spark-Trockenlauf (`LLM_MODEL` der `.env` = `default_model` = Standard der
Kurzliste); am Geraet steht es als Punkt 3 in
[`docs/ops/spark-erster-tag.md`](../../docs/ops/spark-erster-tag.md).

## Engine-Routing (Plan 021)

Das Feld `engine` ist die **einzige Quelle der Wahrheit** für die Inferenz-Engine
eines Ziels. Es gilt genau:

- `orin-64` → **`ollama`** (GGUF/llama.cpp-Track, Idle-Unload; einziges Live-Gerät).
- `dgx-spark` → **`ollama`** seit dem 01.10.2026 (J4, Beschluss R1 vom
  25.09.2026: Minimalpfad, vllm wird nicht gebaut). Er ist das einzige Ziel
  neben dem Orin, das eine Installation wirklich nimmt:
  `detect-platform.sh` schreibt aus diesem Profil die `.env`
  (`spark_konfiguration`), und `bau.dockerfile` waehlt die Abbilder ohne
  Jetson-Basis. `verification` bleibt `follow-up`, bis am Geraet gemessen ist.
- `server-ohne-ki` → **`null`** (J69): ein Server ohne lokale KI, ohne Engine
  und ohne Modelle. `kurzliste.py` verlangt dort genau das.
- Die übrigen Ziele (Thor/x86) → **`vllm`** (löst die SGLang-Wahl aus Plan 020
  ab). Im Code gibt es seit dem 26.08.2026 keine vllm-Anbindung mehr
  (`engineGateway.js` ist gefallen); das Feld beschreibt dort einen Plan.

Der Modell-/Engine-Router liest ausschließlich dieses Feld — `models` und
`default_model` sagen, WELCHE Modelle es gibt, nicht, womit sie geladen werden.
`RECOMMENDED_MODELS` in `scripts/setup/detect-platform.sh` trägt dieselbe
Kurzliste und ist ebenfalls **keine** Engine-Autorität.

## Ehrlichkeit

Nur `orin-64` ist physisch vorhanden und wird live grün nachgewiesen. Alle
`compute_capability`-Werte mit `confirmed:false` sind aus den Repo-Unterlagen
abgeleitet und werden **nicht** hart in Code verdrahtet, sondern erst am echten
Gerät bestätigt (Echt-Hardware-Folge-Plan).
