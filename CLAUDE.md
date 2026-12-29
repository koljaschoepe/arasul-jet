# CLAUDE.md — Arasul Platform

## Vision

**Arasul ist Standardsoftware, die auf einem Server im Unternehmen interne
Apps hostet.** Die Apps baut ein Partner oder ein tech-affiner Mensch im
Unternehmen mit dem **Ara-Kit** (offen, Apache 2.0, eigenes Repo) und rollt sie
auf das Gerät, einen NVIDIA Jetson. Mitarbeiter melden sich mit E-Mail und
Passwort an und sehen die Apps, die ein Admin ihnen freigegeben hat. Die Lizenz
kauft drei Dinge: Anmelden und Zuweisen, die Flow-Engine mit
Nachvollziehbarkeit, den Betrieb (Updates, Backup, Wiederherstellung,
Wartung); dazu Freigaben als Plattformdienst. Alles läuft lokal und
DSGVO-konform, Ziel: fünf Jahre unbeaufsichtigter Betrieb. Ein Wort für alles,
was auf dem Gerät läuft: **App**.

## Architecture at a glance

```
Internet (443) → Traefik → Dashboard-Frontend (React 19 SPA)
                         → Dashboard-Backend (Express API :3001)
                              ├─ PostgreSQL 16 (migrations in services/postgres/init/)
                              ├─ Ollama / LLM-Service (:11434/:11436) [GPU]
                              ├─ Document-Indexer (:9102, nur Text-Extraktion)
                              └─ Docker-Proxy → Self-Healing, Metrics, Backup
```

Dreizehn Container, `docker compose ps` ist die Wahrheit. Vollständige Topologie
und Design-Prioritäten: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — die
einzige kanonische Quelle, dieses Diagramm ist ein vereinfachter Spiegel.

Das Backend ist der radikal gekürzte Express-Kern des Umbaus vom 26.08.2026:
keine Dokumente, kein RAG, kein Chat in der Oberfläche, kein Editor, keine
Sandbox, kein n8n, kein Erweiterungs-Baukasten. Was bleibt:
Anmeldung, Modelle, Flows mit Läufen und Schritten, die externe API mit
Schlüssel (`/api/v1/external`, OpenAI-kompatibel unter `/v1`), Betrieb
(Updates, Backup, Selbstheilung, Werksreset, Fernzugriff, Lizenz). Eine App
bringt ihr Frontend und optional ein Backend mit, meldet sich über
Forward-Auth an, hat einen Test- und einen Livestand und einen eigenen
Datenbank-Zugang je Stand; ihre Flows können anhalten und eine Freigabe
verlangen. Um die Ansicht steht die Schale (Glasleiste oben, am Rechner ein Dock
unten), offen ist genau eine Ansicht, mit Hell/Dunkel-Theme, das der App im iframe folgt. Seit der Karte
terminal-im-frontend (M5) hat die Rolle Entwickler dort zusätzlich ein
Terminal: eine Shell als eigener Linux-Nutzer am Gerät, hinter einem
compose-Profil, Standard aus.

**Wie es zu diesem Stand kam** — jede Phase C1 bis H7 und jeder J-Auftrag,
einzeln mit Datum, Fund und Messung — steht vollständig im Journal
[`docs/plans/HISTORIE.md`](docs/plans/HISTORIE.md#feature-chronik-c1-bis-j35).
Nicht aus dem Gedächtnis zitieren, dort nachlesen.

| Layer    | Stack                                                               | Path                                                                                               |
| -------- | ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Frontend | React 19 + Vite 6 + Tailwind v4 + shadcn/ui + TypeScript            | `apps/dashboard-frontend/`, Designsystem `packages/marken/` (47 Primitive, 12 Muster, 6 Bausteine) |
| Backend  | Node.js/Express + PostgreSQL + WebSocket/SSE                        | `apps/dashboard-backend/`                                                                          |
| AI       | Ollama (LLM) + Text-Extraktion (Indexer) + Embeddings               | `services/llm-service/`, `services/document-indexer/`                                              |
| Infra    | Docker Compose V2 + NVIDIA Container Runtime + Traefik v2.11        | `compose/`, `config/traefik/`                                                                      |
| Ops      | Self-Healing Agent + Metrics Collector + Backup Service             | `services/self-healing-agent/`, `services/metrics-collector/`                                      |
| DB       | PostgreSQL 16 (sequential migrations; next = highest on disk + 1)   | `services/postgres/init/`                                                                          |
| Hardware | Jetson AGX Orin / Thor, DGX Spark (ARM64, 32–128 GB, CUDA 8.7–12.1) | Detection: `scripts/setup/detect-platform.sh`                                                      |

## Non-negotiable rules

1. **Backend** — every route uses `asyncHandler` and throws custom errors from
   `utils/errors.js`. Never `try/catch` at route level, never `throw new Error`.
   Details: [`apps/dashboard-backend/CLAUDE.md`](apps/dashboard-backend/CLAUDE.md).
2. **Frontend** — every call goes through `useApi`. TypeScript only, theme
   tokens via CSS variables (no hex literals). Details:
   [`apps/dashboard-frontend/CLAUDE.md`](apps/dashboard-frontend/CLAUDE.md).
3. **Tests before commit** — `./scripts/test/run-tests.sh --backend|--frontend|--all`.
4. **The device is the reference.** `make dev-frontend` (Vite, proxies to a
   backend on `:3001`), `make dev-backend` and the demo build
   ([`docs/features/DEMO.md`](docs/features/DEMO.md)) run on a laptop and are
   fine for a quick look, but without GPU services. What counts is the rebuilt
   container on the device: `docker compose up -d --build <service>`, then the
   browser.
5. **Docs stay in sync**: API change → `docs/api/API_REFERENCE.md`,
   schema change → `docs/api/DATABASE_SCHEMA.md`,
   new env var → `docs/ENVIRONMENT_VARIABLES.md`.
6. **Conventional commits** — `feat|fix|docs|refactor|test|chore: <subject>`.
7. **Lockfile strategy: root-only.** This is an npm-workspaces monorepo with
   exactly **one** lockfile — `/package-lock.json`. Never add a per-workspace
   `package-lock.json` (they drift from the root lock and break `npm ci` on
   `main`).
   Install with `npm ci` from the repo root; Dockerfiles install via
   `npm ci --workspace=<name> --include-workspace-root`. CI's **Lockfile drift
   guard** fails any PR whose root lock is out of sync. **Dependabot is off**:
   dependencies move only inside a task that needs them, never by a bot's PR.
8. **PR hygiene** — keep the queue clean: one active PR per work-stream (finish
   what's open before starting the next related change), always merge/close with
   `--delete-branch` (no branch outlives its PR), and sweep stale/merged/superseded
   PRs on sight. Details: [`CONTRIBUTING.md`](CONTRIBUTING.md#pr-hygiene).

9. **Gestalt und Sprache** — Farben nur aus Tokens (`theme.css` ist die Quelle),
   drei Schriftgrößen, zwei Gewichte, eine Stelle je Funktion in der Navigation,
   echte Umlaute in allem Sichtbaren (Oberfläche, Meldungen, Kontrakt-Prosa,
   Admin-Handbuch). CI schlägt fehl, sonst nichts erinnert daran. Details:
   [`apps/dashboard-frontend/CLAUDE.md`](apps/dashboard-frontend/CLAUDE.md#8-gestalt-und-sprache--vier-sätze-die-ein-wächter-hält).

## Task router — what to read first

Each subfolder owns its own `CLAUDE.md`. Read the closest one to where you're
working, then the topic doc:

- Backend route, service, middleware: [`apps/dashboard-backend/CLAUDE.md`](apps/dashboard-backend/CLAUDE.md)
- React component, hook, shell, roles, settings: [`apps/dashboard-frontend/CLAUDE.md`](apps/dashboard-frontend/CLAUDE.md), patterns in [`docs/development/FRONTEND_HANDBOOK.md`](docs/development/FRONTEND_HANDBOOK.md)
- Design system `packages/marken/`: [`docs/development/DESIGN.md`](docs/development/DESIGN.md)
- New service, Dockerfile, Compose, Traefik: [`services/CLAUDE.md`](services/CLAUDE.md), [`docs/ops/DEPLOYMENT.md`](docs/ops/DEPLOYMENT.md)
- SQL migration: [`services/postgres/CLAUDE.md`](services/postgres/CLAUDE.md)
- App model (manifest, two states, forward auth): [`docs/features/APPS.md`](docs/features/APPS.md); package, deploy endpoint and contract for the Ara-Kit: [`docs/features/APP-PAKET.md`](docs/features/APP-PAKET.md)
- Flows, runs, approvals: [`docs/features/FLOWS.md`](docs/features/FLOWS.md)
- Firmenordner: [`docs/features/FIRMENORDNER.md`](docs/features/FIRMENORDNER.md); developer terminal: [`docs/features/TERMINAL.md`](docs/features/TERMINAL.md); feedback icon: [`docs/features/RUECKMELDUNG.md`](docs/features/RUECKMELDUNG.md)
- Release artefact, network name, certificate: [`docs/ops/AUSLIEFERUNG.md`](docs/ops/AUSLIEFERUNG.md), [`docs/ops/NETZNAME_UND_ZERTIFIKAT.md`](docs/ops/NETZNAME_UND_ZERTIFIKAT.md); model catalogue, backup, self-healing: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md); licence: [`docs/ops/ADMIN_HANDBUCH.md`](docs/ops/ADMIN_HANDBUCH.md)
- Tests: `./scripts/test/run-tests.sh`, strategy in [`docs/development/TESTING.md`](docs/development/TESTING.md)
- Shell commands and debugging: [`docs/development/DEVELOPMENT.md`](docs/development/DEVELOPMENT.md), [`docs/ops/TROUBLESHOOTING.md`](docs/ops/TROUBLESHOOTING.md), `make help`
- Everything else: [`docs/INDEX.md`](docs/INDEX.md); one-off topics (LLM queue, security checklist): `.claude/context/`

Entry points: `apps/dashboard-backend/src/index.js` → `routes/index.js`,
`apps/dashboard-frontend/src/App.tsx`, `services/llm-service/api_server.py`,
`scripts/interactive_setup.sh`, `./arasul bootstrap`.

## Auftrag, Merge und Abnahme

- **Ziele kommen von außen**, aus dem Steuer-Repo (nicht öffentlich); hier steht,
  _wie_ gebaut wird. Liegt im Wurzelverzeichnis eine `AUFTRAG.md`, ist sie der
  Auftrag: nach dieser Datei lesen, nie committen.
- **Nie direkt auf `main`.** Das Ruleset verlangt PR und grünes `CI Summary`, und
  jeder Merge deployt über `deploy.yml` auf den Orin. Deshalb ein Merge je
  fertigem Paket, nicht je Einzelschritt.
- **Erledigt ist etwas erst, wenn die Abnahme live auf dem Orin belegt ist**,
  nicht mit dem Merge. Den Stand der acht Abnahmen trägt `#roadmap-meta` in
  [`docs/plans/ROADMAP.html`](docs/plans/ROADMAP.html), gesetzt aus einer
  Messung, nie von Hand. Der Themenspeicher auf derselben Seite ist älter und
  nicht der laufende Faden.
- Einzelaufträge laufen über die Skills `/plan`, `/work`, `/audit`, `/status`
  ([`CONTRIBUTING.md`](CONTRIBUTING.md)); in `docs/plans/active/` liegt höchstens
  ein Plan (`plan-faden.py` prüft das). Nichts läuft nach Uhrzeit, einen langen
  Lauf startet man von Hand mit `./scripts/util/autonom-run.sh`.
- Vor Arbeit am Gerät die acht Fallen lesen: Abschnitt 6 in
  [`docs/plans/done/023-feature-audit/UEBERGABE.md`](docs/plans/done/023-feature-audit/UEBERGABE.md).
