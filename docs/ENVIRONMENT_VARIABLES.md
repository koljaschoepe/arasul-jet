# Environment Variables

Complete reference for all Arasul Platform configuration variables.

All variables are defined in `.env` file at repository root.

## Eine Variable in der `.env` wirkt nur, wenn `compose/` sie durchreicht

Die Container bekommen ihre Umgebung ausschliesslich ueber den
`environment:`-Block in `compose/*.yaml`. Es gibt kein `env_file:`. Steht eine
Variable hier in der Dokumentation und im Quelltext, aber in keiner
Compose-Datei, dann erreicht ein Wert aus der `.env` den Container nie, und der
Code faellt still auf seinen eingebauten Vorgabewert zurueck. Es wird nichts
rot, es passiert nur nichts.

Am 22.08.2026 gemessen: **88 der hier beschriebenen Variablen** werden im
Backend gelesen und von `compose/` nicht durchgereicht. Sie sind damit auf
einem ausgelieferten Geraet nicht einstellbar. Die Liste steht in
`scripts/test/durchreichung.py`; derselbe Waechter laesst keine neue
dazukommen. Wer eine davon braucht, ergaenzt eine Zeile in
`compose/compose.app.yaml` und streicht sie dort aus der Liste.

Geheimnisse sind die Ausnahme und richtig verdrahtet: `JWT_SECRET` kommt als
`JWT_SECRET_FILE` aus `compose.secrets.yaml` und wird von
`utils/resolveSecrets.js` beim Start eingelesen.

---

## System

| Variable        | Default       | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| --------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SYSTEM_NAME     | arasul        | System identifier                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| SYSTEM_VERSION  | (aus dem Bau) | Die Fassung dieses Geräts. **Wird nicht von Hand gepflegt.** Seit Phase C10 (27.08.2026) setzt sie der Bau: `install.sh` aus `arasul-release.json` im Artefakt, `scripts/deploy/deploy-local.sh` aus Git (Tag auf HEAD, sonst `JJJJMMTT-<sha>`); beide schreiben sie in die `.env`. Form und Reihenfolge stehen in `scripts/lib/fassung.sh`. Ungesetzt liest ein Mensch überall `Vorserie` (`utils/version.js`), und das Gerät nimmt **keine** Aktualisierung über die Schnittstelle an (`validateManifest`: es kann nichts über die Verträglichkeit sagen). Siehe [ops/AUSLIEFERUNG.md](ops/AUSLIEFERUNG.md) |
| BUILD_HASH      | dev-build     | Git commit hash. **The default is a literal value, not a fallback** — it is shown verbatim as "Build" on the settings page. Gesetzt wird er zusammen mit `SYSTEM_VERSION` von `install.sh` und vom Deploy; von Hand: `BUILD_HASH=$(git rev-parse --short HEAD) docker compose up -d --build`                                                                                                                                                                                                                                                                                                                  |
| JETPACK_VERSION | 6.0           | JetPack version                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| NODE_ENV        | production    | Node.js environment                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| NODE_VERSION    | 22            | Node.js version (Docker build arg)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| PYTHON_VERSION  | 3.11.12       | Python version (Docker build arg)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| TZ              | Europe/Berlin | Zeitzone des Dashboard-Backends — Flow-Zeitpläne (Cron) rechnen in dieser Lokalzeit; ohne sie liefe der Container in UTC und „täglich 8 Uhr" feuerte um 10 Uhr deutscher Zeit; ebenso das Nachtfenster der Aktualisierung (02:00 bis 04:00, Start bis 03:30, `nachtUpdate.js`), das sonst um 04:00 deutscher Zeit begänne                                                                                                                                                                                                                                                                                     |

---

## Authentication

| Variable               | Default            | Description                                                                                                                                                                                                                                                               |
| ---------------------- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ADMIN_USERNAME         | admin              | Dashboard admin username                                                                                                                                                                                                                                                  |
| ADMIN_PASSWORD         | (required)         | Dashboard admin password (redacted after bootstrap)                                                                                                                                                                                                                       |
| ADMIN_EMAIL            | admin@arasul.local | Bootstrap admin email                                                                                                                                                                                                                                                     |
| JWT_SECRET             | (required)         | JWT signing key (32+ chars)                                                                                                                                                                                                                                               |
| JWT_EXPIRY             | 4h                 | Lebensdauer eines Tokens (`24h`, `4h`, `30m`, oder Sekunden als Zahl). Das Sitzungs-Cookie folgt diesem Wert seit dem 23.08.2026; vorher stand dort fest 4h, und bei `JWT_EXPIRY=24h` lief die Sitzung im Browser nach vier Stunden still aus, weil er nur das Cookie hat |
| LOGIN_LOCKOUT_ATTEMPTS | 5                  | Failed attempts before lockout                                                                                                                                                                                                                                            |
| LOGIN_LOCKOUT_MINUTES  | 15                 | Lockout duration                                                                                                                                                                                                                                                          |
| FORCE_HTTPS            | false              | HTTPS erzwingen                                                                                                                                                                                                                                                           |
| FORCE_SECURE_COOKIES   | false              | Secure-Flag für Cookies                                                                                                                                                                                                                                                   |

---

## PostgreSQL

| Variable                    | Default     | Description                |
| --------------------------- | ----------- | -------------------------- |
| POSTGRES_HOST               | postgres-db | Database hostname          |
| POSTGRES_PORT               | 5432        | Database port              |
| POSTGRES_USER               | arasul      | Database username          |
| POSTGRES_PASSWORD           | (required)  | Database password          |
| POSTGRES_DB                 | arasul_db   | Database name              |
| POSTGRES_MAX_CONNECTIONS    | 100         | Max connections            |
| POSTGRES_POOL_MIN           | 2           | Min pool connections       |
| POSTGRES_POOL_MAX           | 20          | Max pool connections       |
| POSTGRES_IDLE_TIMEOUT       | 30000       | Idle timeout (ms)          |
| POSTGRES_CONNECTION_TIMEOUT | 10000       | Connection timeout (ms)    |
| POSTGRES_STATEMENT_TIMEOUT  | 30000       | SQL statement timeout (ms) |

---

## LLM Service

> **Hinweis:** `LLM_HOST`, `LLM_PORT` und `LLM_MANAGEMENT_PORT` sind **deprecated**. Der interne Code verwendet `LLM_SERVICE_HOST`, `LLM_SERVICE_PORT` und `LLM_SERVICE_MANAGEMENT_PORT`. Die alten Namen werden noch als Fallback akzeptiert, sollten aber in neuen Konfigurationen nicht mehr verwendet werden.

| Variable                    | Default              | Description                                                                                                                                                                             |
| --------------------------- | -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| LLM_SERVICE_HOST            | llm-service          | Hostname des LLM-Service                                                                                                                                                                |
| LLM_SERVICE_PORT            | 11434                | Port des LLM-Service                                                                                                                                                                    |
| LLM_SERVICE_MANAGEMENT_PORT | 11436                | Management-Port des LLM-Service                                                                                                                                                         |
| LLM_HOST                    | llm-service          | _(deprecated)_ Alias für `LLM_SERVICE_HOST`                                                                                                                                             |
| LLM_PORT                    | 11434                | _(deprecated)_ Alias für `LLM_SERVICE_PORT`                                                                                                                                             |
| LLM_MANAGEMENT_PORT         | 11436                | _(deprecated)_ Alias für `LLM_SERVICE_MANAGEMENT_PORT`                                                                                                                                  |
| LLM_MODEL                   | `qwen3.8:27b-q4_K_M` | Standard der Kurzliste (seit J35 aus der Ollama-Bibliothek); unter 64 GB setzt `detect-platform.sh` `gemma4:e4b` (siehe `config/modelle/kurzliste.json`)                                |
| LLM_MAX_TOKENS              | 2048                 | Max response tokens                                                                                                                                                                     |
| LLM_CONTEXT_SIZE            | 4096                 | Context window size                                                                                                                                                                     |
| LLM_MAX_RAM_GB              | 40                   | Max RAM allocation (GB)                                                                                                                                                                 |
| LLM_GPU_LAYERS              | 33                   | GPU layers                                                                                                                                                                              |
| LLM_KEEP_ALIVE_SECONDS      | 3600                 | Seconds Ollama keeps a loaded model resident (default 1h after migration 094)                                                                                                           |
| LLM_MAX_QUEUE_SIZE          | 20                   | Wie viele KI-Anfragen warten dürfen, bevor das Gerät eine mit 503 abweist. Voll ab 22 gleichzeitigen Anfragen (eine läuft, 20 warten); Begründung in [LAST.md](features/LAST.md)        |
| OLLAMA_NUM_PARALLEL         | 1                    | Ollama-Slots je Modell. 1, weil ein zweiter Slot am Orin keinen Durchsatz bringt und das Backend nur einen Aufruf zur Zeit schickt ([LAST.md](features/LAST.md))                        |
| OLLAMA_KV_CACHE_TYPE        | q8_0                 | KV-Cache-Quantisierung (seit Harness v2; vorher fest q4_0). q8_0 = halber f16-Speicher bei praktisch verlustfreier Qualität; auf knappen 32-GB-Orins via `.env` auf q4_0 zurückstellbar |
| OLLAMA_CONTEXT_LENGTH       | 32768                | Default-Kontextfenster aller Ollama-Modelle (≥32k, sonst kürzt Ollama Werkzeugaufrufe still). Auf knappen 32-GB-Orins via `.env` absenkbar                                              |
| OLLAMA_STARTUP_TIMEOUT      | 120                  | Ollama startup timeout (seconds)                                                                                                                                                        |
| MAX_STORED_MODELS           | 10                   | Maximale Anzahl gespeicherter Modelle                                                                                                                                                   |

---

## Model Management

Dynamic LLM model management with smart batching for Jetson devices.

| Variable                        | Default | Description                                               |
| ------------------------------- | ------- | --------------------------------------------------------- |
| MODEL_BATCHING_ENABLED          | true    | Enable smart model batching                               |
| MODEL_MAX_WAIT_SECONDS          | 120     | Max wait before forcing model switch                      |
| MODEL_SWITCH_COOLDOWN_SECONDS   | 5       | Cooldown between model switches                           |
| JETSON_TOTAL_RAM_GB             | 64      | Total Jetson RAM (GB)                                     |
| JETSON_RESERVED_RAM_GB          | 10      | RAM reserved for system (GB)                              |
| OLLAMA_READY_TIMEOUT            | 300000  | Ollama startup timeout (ms, 5 min)                        |
| OLLAMA_RETRY_INTERVAL           | 5000    | Retry interval for Ollama connection (ms)                 |
| MODEL_SYNC_INTERVAL             | 60000   | Sync models with DB interval (ms, 1 min)                  |
| MODEL_INACTIVITY_THRESHOLD      | 1800000 | Auto-unload model after inactivity (ms, 30 min)           |
| RAM_CRITICAL_THRESHOLD          | 95      | RAM threshold for auto model unload (%)                   |
| LONG_REQUEST_THRESHOLD          | 180000  | Long request threshold (ms, 3 min)                        |
| LLM_BURST_WINDOW_MS             | 1000    | Burst window for rate limiting (ms)                       |
| LLM_MAX_CONCURRENT_ENQUEUE      | 10      | Max parallel enqueue operations                           |
| OLLAMA_MAX_LOADED_MODELS        | 3       | Max models loaded simultaneously in RAM                   |
| MODEL_LIFECYCLE_ENABLED         | true    | Enable adaptive model lifecycle management                |
| MODEL_PEAK_KEEP_ALIVE_MINUTES   | 30      | Keep-alive during peak usage hours (minutes)              |
| MODEL_NORMAL_KEEP_ALIVE_MINUTES | 10      | Keep-alive during normal usage hours (minutes)            |
| MODEL_IDLE_KEEP_ALIVE_MINUTES   | 2       | Keep-alive during idle hours (minutes)                    |
| MODEL_PEAK_THRESHOLD            | 2       | Avg requests/hour to classify as peak                     |
| MODEL_ACTIVITY_WINDOW_MINUTES   | 10      | Fenster fuer die kurzfristige Aktivitaet (Plan 023 D6)    |
| MODEL_ACTIVITY_PEAK_REQUESTS    | 3       | Anfragen im Fenster, ab denen die Haltezeit auf peak geht |
| MODEL_MEMORY_SAFETY_BUFFER_MB   | 2048    | Safety buffer for model memory budget (MB)                |

### Smart Batching

When enabled, the queue system batches all requests for the currently loaded model before switching to a different model. This minimizes expensive model load times.

**Algorithm:**

1. Process all queued requests for current model
2. Only switch model when queue is empty OR max wait exceeded
3. Fairness: No request waits longer than `MODEL_MAX_WAIT_SECONDS`

**Example scenario:**

- Model A loaded, 5 requests for A and 3 for B in queue
- All 5 A requests processed first
- Then switch to B, process 3 B requests

---

## Embedding Service

| Variable                   | Default                 | Description                                                                 |
| -------------------------- | ----------------------- | --------------------------------------------------------------------------- |
| EMBEDDING_SERVICE_HOST     | embedding-service       | Service hostname                                                            |
| EMBEDDING_SERVICE_PORT     | 11435                   | Service port                                                                |
| EMBEDDING_MODEL            | BAAI/bge-m3             | HuggingFace model                                                           |
| EMBEDDING_VECTOR_SIZE      | 1024                    | Vector dimension for embedding model                                        |
| EMBEDDING_MAX_INPUT_TOKENS | 8192                    | Max input token length                                                      |
| EMBEDDING_USE_FP16         | false                   | Use FP16 for embeddings (saves ~50% memory, recommended for <=32GB devices) |
| EMBEDDING_MAX_BATCH_SIZE   | 100                     | Max batch size for embedding requests (lower on memory-constrained devices) |
| ENABLE_RERANKING           | true                    | Enable 2-stage reranking                                                    |
| FLASHRANK_MODEL            | ms-marco-MiniLM-L-12-v2 | CPU reranker model                                                          |
| BGE_RERANKER_MODEL         | BAAI/bge-reranker-v2-m3 | GPU reranker model                                                          |

---

## Document Indexer

| Variable                  | Default          | Description                                                                                                                                          |
| ------------------------- | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| DOCUMENT_INDEXER_HOST     | document-indexer | Hostname des Document-Indexer                                                                                                                        |
| DOCUMENT_INDEXER_API_PORT | 9102             | API-Port des Document-Indexer                                                                                                                        |
| BOOTSTRAP_DB_VERSUCHE     | 10               | Wie oft der Start auf eine noch nicht erreichbare Datenbank wartet. Eine GESCHEITERTE Migration wird nie wiederholt, nur eine abgewiesene Verbindung |
| BOOTSTRAP_DB_WARTE_MS     | 3000             | Pause zwischen zwei Versuchen. Postgres startet bei einer frischen Datenbank zweimal, und der Healthcheck kann in der ersten Phase schon gruen sein  |
| DOCUMENT_MAX_SIZE_MB      | 100              | Maximum file size (MB)                                                                                                                               |
| OCR_LANGS                 | deu+eng          | Tesseract-Sprachen für die lokale OCR bildbasierter PDFs (Plan 019); Pakete `tesseract-ocr-deu/-eng` im Indexer-Image                                |
| STAGE2_VRAM_FLOOR_MB      | 2048             | Skip BGE-CrossEncoder Stage 2 when free VRAM drops below this floor                                                                                  |

> Der Indexer ist ein reiner Extraktionsdienst: `GET /health` und
> `POST /extract-text` (multipart, Feld `file`), ohne Datenbank und ohne GPU.
> `STAGE2_VRAM_FLOOR_MB` liest der Embedding-Dienst
> (`services/embedding-service/embedding_server.py`).

---

## Cloudflare Tunnel (Fernzugriff ohne offene Ports)

Optional, Profil `tunnel` in `compose/compose.external.yaml`.

| Variable                | Default    | Description                             |
| ----------------------- | ---------- | --------------------------------------- |
| CLOUDFLARE_TUNNEL_TOKEN | (optional) | Tunnel token from Cloudflare Zero Trust |
| RAM_LIMIT_CLOUDFLARED   | 128M       | Memory limit for cloudflared            |

### Setup

1. Create tunnel at [Cloudflare Zero Trust](https://one.dash.cloudflare.com) → Networks → Tunnels
2. Copy tunnel token (starts with `eyJ...`)
3. Set `CLOUDFLARE_TUNNEL_TOKEN=eyJ...your-token` in `.env`
4. Configure public hostname in Cloudflare dashboard: `http://reverse-proxy:80`
5. Start: `docker compose --profile tunnel up -d cloudflared`

---

## Tailscale (Remote Access VPN)

Tailscale provides secure remote access via WireGuard mesh VPN. Configured during setup wizard.

| Variable           | Default          | Description                                        |
| ------------------ | ---------------- | -------------------------------------------------- |
| TAILSCALE_ENABLED  | false            | Enable Tailscale during bootstrap                  |
| TAILSCALE_AUTH_KEY | (optional)       | Auth key from Tailscale admin (starts with tskey-) |
| TAILSCALE_HOSTNAME | (SETUP_HOSTNAME) | Hostname for the device in the Tailnet             |

### Setup

1. Create account at [tailscale.com](https://login.tailscale.com)
2. Generate auth key at Admin > Settings > Keys (reusable recommended)
3. Set environment variables in `.env`:
   ```bash
   TAILSCALE_ENABLED=true
   TAILSCALE_AUTH_KEY=tskey-auth-...
   TAILSCALE_HOSTNAME=mein-arasul
   ```
4. Run bootstrap: `./arasul bootstrap` (or configure during interactive setup)

Tailscale runs on the host (not in Docker). Status is available via `GET /api/tailscale/status`.

### Remote HTTPS: one certificate for both networks

Remote access is a deliberate opt-in — the delivery default is LAN-only. Once
connected, the device is reachable at `https://<device>.<tailnet>.ts.net` and at
its raw Tailscale IP. **Traefik answers on both**, with the same certificate it
serves on the LAN: the one signed by the device CA created at first boot.

There used to be a `tailscale serve` path here (enabled automatically on
connect, plus three API endpoints). It is gone since 28.08.2026, Phase C10.
`tailscale serve --https=443` makes tailscaled bind `100.x.y.z:443`, and after
that Traefik cannot bind `0.0.0.0:443` any more — measured on the Orin: the
reverse proxy did not start and the device was unreachable **on its own LAN**.
A remote path that switches off the local one is not a remote path.

To get rid of the browser warning, distribute the device CA once — the same
step, and the only step, for LAN and remote: see
[NETZNAME_UND_ZERTIFIKAT.md](./ops/NETZNAME_UND_ZERTIFIKAT.md).

See [REMOTE_MAINTENANCE.md](./ops/REMOTE_MAINTENANCE.md) for detailed remote access documentation.

---

## Metrics

| Variable                 | Default           | Description              |
| ------------------------ | ----------------- | ------------------------ |
| METRICS_COLLECTOR_HOST   | metrics-collector | Collector hostname       |
| METRICS_INTERVAL_LIVE    | 5                 | Live update interval (s) |
| METRICS_INTERVAL_PERSIST | 30                | DB persist interval (s)  |
| METRICS_RETENTION_DAYS   | 7                 | Data retention (days)    |

---

## Self-Healing

| Variable                    | Default            | Description                     |
| --------------------------- | ------------------ | ------------------------------- |
| SELF_HEALING_HOST           | self-healing-agent | Hostname des Self-Healing-Agent |
| SELF_HEALING_PORT           | 8085               | Port des Self-Healing-Agent     |
| SELF_HEALING_INTERVAL       | 10                 | Check interval (seconds)        |
| SELF_HEALING_ENABLED        | true               | Enable healing actions          |
| SELF_HEALING_REBOOT_ENABLED | false              | Enable system reboot            |
| SELF_HEALING_HEARTBEAT_PORT | 9200               | Self-healing heartbeat port     |

### Thresholds

Diese Schwellen lesen Selbstheilung und Metrik-Sammler. Die Schwellen für CPU, RAM, GPU-Auslastung und Temperatur des Dashboards (`CPU_*_PERCENT`, `RAM_*_PERCENT`, `GPU_*_PERCENT`, `TEMP_WARNING_CELSIUS`, `TEMP_CRITICAL_CELSIUS`) las nur `GET /api/system/thresholds`; mit dem Weg sind sie am 06.10.2026 gefallen.

| Variable                    | Default | Description                                      |
| --------------------------- | ------- | ------------------------------------------------ |
| GPU_MEMORY_WARNING_PERCENT  | 85      | GPU memory usage warning (triggers cache clear)  |
| GPU_MEMORY_CRITICAL_PERCENT | 92      | GPU memory usage critical (triggers LLM restart) |
| GPU_MEMORY_MAX_PERCENT      | 97      | GPU memory hard limit                            |
| DISK_WARNING_PERCENT        | 75      | Disk warning threshold                           |
| DISK_CLEANUP_PERCENT        | 85      | Disk cleanup threshold                           |
| DISK_CRITICAL_PERCENT       | 95      | Disk critical threshold                          |
| DISK_REBOOT_PERCENT         | 97      | Disk reboot threshold                            |
| TEMP_THROTTLE_CELSIUS       | 83      | Temperature throttle (self-healing)              |
| TEMP_RESTART_CELSIUS        | 85      | Temperature restart (self-healing)               |

---

## Backup

| Variable              | Default               | Description                                                                                                            |
| --------------------- | --------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| BACKUP_SCHEDULE       | 0 2 \* \* \*          | Cron schedule (default: 2:00 AM daily)                                                                                 |
| BACKUP_RETENTION_DAYS | 30                    | Seit M5 nur noch: ab welchem Alter WAL-Segmente in `/backups/wal` gelöscht werden (die Stände haben ihre eigene Regel) |
| APPS_BACKUP_DIR       | /arasul/apps          | Die Pakete der Apps im Sicherungsdienst. **Schreibbar** gemountet, weil `wiederherstellen.sh` sie hier wieder ablegt   |
| CONFIG_BACKUP_DIR     | /arasul/konfiguration | `.env` und `config/` im Sicherungsdienst, nur lesend. Der Sicherungsschlüssel selbst bleibt aus dem Archiv             |

### Die Stände (M5, 03.10.2026)

Jede Nacht ein Stand, der nur Geändertes schreibt (restic, immer verschlüsselt,
Passwort = Sicherungsschlüssel = Wiederherstellungscode). Siehe
[`docs/ops/BACKUP_SYSTEM.md`](ops/BACKUP_SYSTEM.md#stände-seit-m5).

| Variable                 | Default                | Description                                                                                              |
| ------------------------ | ---------------------- | -------------------------------------------------------------------------------------------------------- |
| BACKUP_STAND_TAGE        | 7                      | Tägliche Stände, die bleiben                                                                             |
| BACKUP_STAND_WOCHEN      | 12                     | Wöchentliche Stände, die bleiben                                                                         |
| BACKUP_STAND_MONATE      | 60                     | Monatliche Stände, die bleiben                                                                           |
| BACKUP_STAND_LETZTE      | 5                      | So viele neueste Stände bleiben immer, auch mehrere eines Tages (Stände von Hand, M5)                    |
| BACKUP_STAND_VORHER_TAGE | 90                     | Frist der Stände von vor einer Änderung (J80) und der Kopien davor (J86)                                 |
| BACKUP_STAND_RESERVE_MB  | 2048                   | So viel bleibt auf dem Ziel frei, plus was der neue Stand braucht; sonst fällt der älteste (mit Hinweis) |
| BACKUP_STAND_CACHE       | /backups/.restic-cache | Zwischenspeicher von restic; lokal, nie auf dem Datenträger                                              |
| BACKUP_STAND_DB_QUELLE   | /arasul/datenbank      | Wohin die Datenbankabzüge vor dem Stand gehen (im Container, nach dem Lauf weg)                          |
| BACKUP_DRILL_DATENANTEIL | 5%                     | Wie viel der Daten `restic check` beim wöchentlichen Wiederherstellungstest wirklich liest               |

---

## Backup & Ops

### Backup Paths

| Variable           | Default                     | Description                                               |
| ------------------ | --------------------------- | --------------------------------------------------------- |
| BACKUP_REPORT_PATH | /backups/backup_report.json | Path to last-run backup status JSON (used by healthcheck) |

### Der Datenträger, vom Backend gelesen (J37)

Das **Backend** liest den angesteckten Datenträger nur, schreibt nie darauf.

| Variable       | Default                             | Description                                                                                                                |
| -------------- | ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| EXTERN_ORDNER  | /arasul/extern                      | Wo der Datenträger im Backend-Container (nur lesend) liegt. Eingehängt heißt: anderes Dateisystem als der Sicherungsordner |
| EXTERN_ZUSTAND | /arasul/extern-zustand/zustand.json | Vom Host geschrieben: Name, Dateisystem, Gerät des Datenträgers. Fehlt die Datei, gilt: kein Datenträger                   |

### Die Kopie außerhalb des Geräts (Phase C9)

Ein USB-Datenträger oder eine SMB-Freigabe im Kundennetz. Das Ziel über SFTP
oder S3 (J76) hat **keine** Variable: ein Admin trägt es in der Verwaltung ein,
und sein Zugang liegt verschlüsselt bei den Sicherungen
([`BACKUP_SYSTEM.md`](ops/BACKUP_SYSTEM.md), Abschnitt 5c).

| Variable           | Default               | Description                                                                                   |
| ------------------ | --------------------- | --------------------------------------------------------------------------------------------- |
| BACKUP_EXTERN_AN   | auto                  | `auto` = kopieren, wenn dort wirklich etwas eingehängt ist; `false` = nie (so beim Prüfstand) |
| BACKUP_EXTERN_ZIEL | /arasul/extern        | Der Ordner **im** Container, hinter dem der Datenträger liegt                                 |
| BACKUP_EXTERN_PFAD | /mnt/arasul-sicherung | Wo der Host ihn einhängt. Einhängen ist Sache des Betriebssystems, nicht dieses Dienstes      |

`auto` prüft die **Gerätenummer des Dateisystems** gegen den Sicherungsordner:
ein Bind-Mount auf einen Host-Pfad, den niemand eingehängt hat, legt Docker als
leeren Ordner an, und eine Kopie dorthin läge auf derselben Platte wie das
Original. Ein Misslingen färbt die Sicherung nie rot — ein abgezogener Stick ist
der Normalfall im Alltag —, steht aber als `extern_status` im Bericht.

`EXTERNAL_BACKUP_PATH` ist mit Phase C9 entfallen: es zeigte auf eine externe
SSD, an der `POST /api/backup/trigger` scheiterte (der Endpunkt war ein
Platzhalter, der `501` warf), und es gab an keinem Gerät eine.

### Self-Healing / Ops

| Variable            | Default | Description                                                            |
| ------------------- | ------- | ---------------------------------------------------------------------- |
| COMPOSE_PROJECT_DIR | (none)  | Absolute path to the arasul-jet repo root (used by backend ops routes) |

> **S3 gibt es nicht mehr.** `AWS_S3_BUCKET` und die drei Zugangsvariablen
> standen hier bis zum 27.08.2026; gelesen hat sie nur `scripts/backup/backup.sh`,
> das der Zeitplan nie aufrief. Das Ziel außerhalb ist seit Phase C9 ein
> Datenträger im Haus (siehe oben) — eine Entscheidung, kein Rückstand: das
> Gerät steht beim Kunden, und ein Ziel, das eine Zugangskennung zu einem
> fremden Rechenzentrum braucht, wäre genau der Bruch, den die
> Datenschutzzusage dieses Produkts nicht macht.

### Backup Commands

Backup/restore commands and workflow live in the canonical backup doc —
see [`docs/ops/BACKUP_SYSTEM.md`](ops/BACKUP_SYSTEM.md). This page documents only
the backup-related **environment variables** above.

---

## Dashboard

| Variable           | Default        | Description                                                                                                                                                                                                                                                                                                               |
| ------------------ | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PORT               | 3001           | Backend port                                                                                                                                                                                                                                                                                                              |
| ALLOWED_ORIGINS    | (empty)        | Extra CORS origins. Usually stays empty: LAN (RFC-1918 IPs + `*.local` + the bare Netzname from `MDNS_NAME`, e.g. `https://arasul`), `localhost`, and Tailscale (CGNAT `100.64.0.0/10` + `*.ts.net`) are allowed automatically. Only add here for an unusual custom domain; `./arasul zugang oeffentlich [name]` does it. |
| VITE_API_URL       | /api           | Frontend API URL                                                                                                                                                                                                                                                                                                          |
| VITE_WS_URL        | (auto)         | Frontend WebSocket URL                                                                                                                                                                                                                                                                                                    |
| VITE_PLATFORM_NAME | Arasul         | Platform brand name (white-label)                                                                                                                                                                                                                                                                                         |
| VITE_SUPPORT_EMAIL | info@arasul.de | Support email (login & settings)                                                                                                                                                                                                                                                                                          |
| RATE_LIMIT_ENABLED | true           | Enable API rate limiting                                                                                                                                                                                                                                                                                                  |

---

## Reverse Proxy (Traefik)

| Variable          | Default    | Description              |
| ----------------- | ---------- | ------------------------ |
| TRAEFIK_DASHBOARD | false      | Enable Traefik dashboard |
| DOMAIN            | (optional) | Public domain name       |

---

## Logging

| Variable      | Default | Description                       |
| ------------- | ------- | --------------------------------- |
| LOG_LEVEL     | info    | Log level (debug/info/warn/error) |
| LOG_MAX_SIZE  | 50m     | Max log file size                 |
| LOG_MAX_FILES | 10      | Max log files                     |

---

## Selbstheilung, Ollama und Datentraeger

| Variable                           | Default                             | Description                                                                                                                                                                                                                                                                                                                                                                 |
| ---------------------------------- | ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SELFHEAL_COMPOSE_PROJECT           | (leer)                              | Compose-Projekt, dessen Container die Selbstheilung überwacht. Leer heißt: der Agent liest es aus seinem eigenen Container, was auch bei umbenanntem Projekt stimmt. Ohne diesen Filter überwacht er JEDEN Container des Hosts. Auf dem Orin war das auch der Prüfstand: 311 CRITICAL-Ereignisse in sieben Tagen zu einem Dienst, den es im Produkt nicht gibt (23.08.2026) |
| SELFHEAL_WARTUNGSDATEI             | /arasul/logs/wartung.aktiv          | Wartungsfenster. Solange die Datei kein `ende=` trägt, läuft eine Wartung und Kategorie A greift nicht ein. Beim Beenden wird sie **nicht gelöscht**, sondern bekommt `ende=<epoch>`: dauert ein Vorgang weniger als einen Agent-Takt, hat der Agent das offene Fenster nie gesehen, und ohne diesen Zeitpunkt gäbe es keinen Nachlauf (24.08.2026)                         |
| SELFHEAL_WARTUNG_MAX_MINUTEN       | 30                                  | Deckel für das Wartungsfenster. Bleibt die Datei nach einem abgebrochenen Deploy liegen, greift die Selbstheilung nach dieser Zeit trotzdem wieder ein. Ein Wartungsfenster ohne Deckel wäre ein Ausschalter, den niemand zurückdreht                                                                                                                                       |
| SELFHEAL_WARTUNG_NACHLAUF_SEKUNDEN | 300                                 | Nachlauf nach dem Ende der Wartung. Der erste Wurf stand auf 60 s und war zu kurz: am 24.08.2026 griff die Selbstheilung **zwölf Sekunden** nach Ablauf zu (`00:34:05` Nachlauf vorbei, `00:34:17` n8n restart), und dieser eine Eingriff löste eine Kaskade aus. 300 s decken den gemessenen Fall mit Abstand ab                                                           |
| SELFHEAL_UPDATE_STATUSDATEI        | /arasul/updates/fassung/status.json | Der Stand eines laufenden Updates der Plattform (J39). Steht dort `"status": "laeuft"`, oder läuft der Hilfscontainer mit dem Etikett `arasul.aktualisierung=1`, ruhen Kategorie A und jeder Neustart des Geräts. Bis zum 06.10.2026 prüfte die Selbstheilung nur `update_state.json` des gefallenen USB-Weges                                                              |
| SELFHEAL_UPDATE_MAX_MINUTEN        | 180                                 | Deckel für `laeuft` in der Statusdatei: ein Lauf, den ein Stromausfall abgerissen hat, sperrt die Selbstheilung höchstens so lange                                                                                                                                                                                                                                          |
| OLLAMA_NO_CLOUD                    | 1                                   | Schaltet Ollamas Cloud-Verbindungen ab. Am 24.08.2026 hielt `llm-service` eine Minute lang eine Verbindung zu `ollama.com` (34.36.133.15), ohne dass jemand danach gefragt hatte. Das Gerät braucht keine davon: die Websuche der Agenten läuft über `searxng`. Modelle über `hf.co/` bleiben möglich, mit zwei Wegwerf-Containern gegengeprobt                             |
| EXTERNE_MEDIEN                     | /media/arasul                       | Plan 023 J3: Einhaengepunkt des HOSTS fuer angesteckte Datentraeger. Wird nach /arasul/medien in den Container gereicht; der Container sieht damit genau die eingehaengten Platten und sonst nichts vom Host. Einhaengen bleibt Sache des Betriebssystems                                                                                                                   |
| EXTERNE_MEDIEN_DIR                 | /arasul/medien                      | Plan 023 J3: wo dieselben Datentraeger IM Container liegen. Nur aendern, wenn auch der Mount oben geaendert wird                                                                                                                                                                                                                                                            |

---

## Werkzeug-Schleife (Tool-Loop)

Der Flow-Runner (`services/flows/runFlow.js` → `toolLoop.js`) bedient das
lokale Modell mit echten Function-Calls (Plan 011, Schritt 10). Die Grenzen
eines Laufs — Werkzeug-Runden und Gesamt-Zeitlimit — kommen PRO Flow aus
dessen Kopfdaten (`grenzen.werkzeug_runden` / `grenzen.zeitlimit_s`), nicht aus
einer Umgebungsvariablen. Steuerbar per Env ist nur das Zeitlimit je einzelnem
Modell-Aufruf:

| Variable                    | Default | Description                                                                                                                                                                                                                                                                                                                                                                                                                             |
| --------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FLOW_LLM_TIMEOUT_MS         | 120000  | Wie lange eine Modell-Runde eines Subagenten (`services/flows/subagent.js`) ZWISCHEN zwei Woertern stumm bleiben darf. Der Zaehler beginnt bei jedem Datenstueck neu. Seit 22.08.2026 in `compose.app.yaml` durchgereicht; davor bewirkte ein Wert in der `.env` nichts. Bis zum 22.08.2026 galt diese Zahl AUCH fuer Flows, dort aber mit anderer Bedeutung, siehe die naechste Zeile                                                  |
| FLOW_LLM_AUFRUF_TIMEOUT_MS  | 300000  | Zeitlimit eines GANZEN Flow-Aufrufs (`services/flows/toolLoop.js`, `stream: false`, also keine Zwischenstuecke). 120 Sekunden Stille zwischen zwei Zeichen sind grosszuegig, 120 Sekunden fuer eine ganze Antwort sind bei rund zehn Token je Sekunde etwa 1200 Token. Am 22.08.2026 lief `handbuch-bau` deshalb achtmal ins Zeitlimit und hinterliess eine Datei mit 373 Bytes                                                         |
| FLOW_FREIGABE_FRIST_MINUTEN | 10080   | Phase C7, M5: wie lange eine Freigabe-Anfrage aus einem Flow offen bleibt, wenn weder der Schritt (`frist_minuten`) noch seine Stufe (`stufen` im Flow-Kopf) eine Frist nennt. 10080 Minuten sind sieben Tage: ein Wochenende und ein Feiertag, ohne dass ein Update oder Neustart den Lauf beendet (der wartende Lauf liegt in der Datenbank). Höchstens ein Jahr. Danach endet der Lauf als `abgelaufen`. Das Warten kostet keine GPU |
| FLOW_LLM_VORLAUF_TIMEOUT_MS | 300000  | Wie lange eine Runde VOR ihrem ersten Wort stumm bleiben darf, waehrend Modellladung und Vorverarbeitung laufen. Getrennt seit 22.08.2026: bei vollem Zusammenhang dauert die Vorverarbeitung auf dem Orin gemessen bis zu 119 Sekunden, und eine gemeinsame Grenze von 120 Sekunden liess lange Laeufe an ihrer eigenen Groesse sterben                                                                                                |

### Modell-Aufrufe (`services/llm/agentConfig.js`)

| Variable             | Default           | Description                                                                                                                                              |
| -------------------- | ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| EGRESS_PROXY_ADRESSE | egress-proxy:3128 | Wo eine App den Ausgangs-Proxy erreicht (J38); steht in `HTTPS_PROXY` ihrer Umgebung. Backend                                                            |
| AGENT_THINKING       | an                | `aus` schaltet den live gestreamten Gedankengang (Reasoning-Trace) global ab; wirkt nur bei Modellen, die denken können (qwen3 u. a., nicht Coder/Gemma) |

> **GPU-Sperre:** Alle lokalen Modell-Aufrufe — externer Auftrag wie Flow —
> laufen durch EINE gemeinsame Sperre (`services/flows/gpuQueue.js`); nie
> treffen zwei zugleich auf die GPU (strikt einer nach dem anderen, keine
> Priorisierung). Ein Auftrag gibt sie spätestens nach `LLM_INACTIVITY_TIMEOUT_MS`
> (Default 600000) wieder frei, falls ein Strom hängt.

> Die früheren `AGENT_LLM_TIMEOUT_MS` / `AGENT_MAX_ITERATIONS` gehörten zur
> abgelösten Agenten-Werkzeugschleife (`services/agents/toolLoop.js`, jetzt
> verwaist). Die übrigen `AGENT_*`-Variablen des Fluss-Layers (`AGENT_CLOUD_TIMEOUT_MS`,
> `AGENT_MAX_TOKENS`, `AGENT_WEB_TIMEOUT_MS`, `AGENT_FLOW_CONCURRENCY`) sind mit
> Plan 011 entfallen, ebenso die verschlüsselten Provider-Keys in der DB —
> Arasul spricht wieder ausschließlich lokale Modelle an.
>
> Am 04.10.2026 entfallen, weil seit dem Chat niemand sie las:
> `AGENT_NUM_CTX`, `AGENT_NUM_PREDICT`, `AGENT_KEEP_ALIVE`,
> `AGENT_PLAN_TOKENS_GROSS`, `AGENT_PLAN_TOKENS_KLEIN`,
> `AGENT_VERLAUF_TOKEN_BUDGET`, `AGENT_QUALITAETS_MODELL`,
> `AGENT_MAX_SUBAGENTEN`. Ein Flow trägt seine Grenzen im Kopf (`grenzen`).

---

## Flows

Flows sind Markdown-Dateien mit YAML-Kopfdaten — es gibt keine Tabelle. Die
Dateien liegen auf dem Host unter `data/flows/` und werden in zwei Container
gemountet: schreibend ins Backend (`compose/compose.app.yaml`), lesend in den
Backup-Dienst (`compose/compose.monitoring.yaml`). Beide Variablen sind
optional; die Defaults passen zu diesen Mounts.

| Variable         | Default       | Description                                                                                                         |
| ---------------- | ------------- | ------------------------------------------------------------------------------------------------------------------- |
| FLOWS_DIR        | /arasul/flows | Verzeichnis der Flow-Dateien im Backend-Container; die Registry legt es beim Start an, falls es fehlt               |
| FLOWS_BACKUP_DIR | /arasul/flows | Quellverzeichnis für die Flow-Sicherung im Backup-Dienst (`services/backup-service/backup.sh`, read-only gemountet) |

> Bewusst getrennt von den Arbeitsordnern der Flows: ein Flow mit Schreibrecht auf einen
> Arbeitsordner kann seine eigene Definition nicht überschreiben.

---

## System Paths & Networking

| Variable                         | Default                     | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| -------------------------------- | --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| MDNS_NAME                        | arasul                      | Der Netzname des Geräts, ohne `.local`. Er ist der DHCP-Name (NetworkManager meldet ihn dem Router, daher `https://arasul/`; der Systemname bleibt, J35), der Avahi-Name (`https://arasul.local/`), der Name im Gerätezertifikat und die Antwort von `GET /api/system/network`. Bei der Installation über `./install.sh --name <name>`, nachträglich über `sudo MDNS_NAME=<name> bash scripts/setup/setup-mdns.sh` plus `./arasul zertifikat`. Siehe [ops/NETZNAME_UND_ZERTIFIKAT.md](ops/NETZNAME_UND_ZERTIFIKAT.md) |
| NV_TEGRA_RELEASE                 | /etc/nv_tegra_release       | Host path mounted read-only into dashboard-backend so `GET /api/system/info` can report the JetPack/L4T version. `dpkg-query` targets a HOST package and always fails inside the container; without this mount the settings page shows `unknown` forever. Point elsewhere (or at an empty file) on non-Jetson hosts.                                                                                                                                                                                                  |
| MACHINE_ID_DATEI                 | /etc/machine-id             | Host-Datei, die Compose nur lesbar nach `/arasul/host/machine-id` in dashboard-backend reicht (J32). Aus ihr bildet der Dienst den Fingerabdruck, an den eine Lizenz gebunden ist; ohne sie sieht er nur die MAC seines Containers, und die ist nach jedem Deploy eine andere.                                                                                                                                                                                                                                        |
| LIZENZ_OHNE_BITWARDEN            | (leer)                      | Nur für `scripts/util/lizenz-signieren.js` am Mac des Inhabers (J63): `1` überspringt Bitwarden (`geheim get "Arasul Lizenz privat" notiz`) und liest den privaten Schlüssel gleich aus dem macOS-Schlüsselbund. Nie am Gerät gesetzt.                                                                                                                                                                                                                                                                                |
| ENV_FILE_PATH                    | /arasul/config/.env         | Path to runtime .env file                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| APPS_DIR                         | /arasul/apps                | Wo die Apps am Gerät liegen, ein Ordner je Version (`<id>/<version>/app.json`, `<id>/<version>/frontend/`). Arasul liefert daraus `/apps/<id>/` aus. Read-only gemountet: geschrieben wird beim Deploy (Phase C5), gelesen bei jedem Seitenaufruf.                                                                                                                                                                                                                                                                    |
| DOCKER_GATEWAY_IP                | 172.30.0.1                  | Docker bridge gateway IP                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| APP_NETZ                         | arasul-platform_arasul-apps | Das Docker-Netz, in das App-Container kommen (J38); wird als `DOCKER_NETWORK` ans Backend gegeben. Auf `arasul-platform_arasul-backend` gestellt, zieht das Backend beim nächsten Start jede App ins alte Netz zurück (Rückweg).                                                                                                                                                                                                                                                                                      |
| NETZ_APPS                        | 172.30.1.0/26               | Adressbereich des Netzes `arasul-apps` (J38). Im Prüfstand `172.31.1.0/26`.                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| NETZ_TERMINAL                    | 172.30.1.64/26              | Adressbereich des Netzes `arasul-terminal` (Karte terminal-im-frontend, M5): darin nur Traefik und der Terminal-Container. `einrichten.sh` liest es aus der `.env` und lässt den Schlüssel des Containers nur von dort zu. Im Prüfstand `172.31.1.64/26`.                                                                                                                                                                                                                                                             |
| NETZ_EINGANG                     | 172.30.1.128/26             | Adressbereich des Netzes `arasul-eingang` (J71), nur bei `ARASUL_EINGANG=ipv6`: darin hängt allein Traefik.                                                                                                                                                                                                                                                                                                                                                                                                           |
| DOCKER_NETWORK                   | arasul-platform_arasul-apps | Docker network name (project `name:` in docker-compose.yml)                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| SSH_PORT                         | 2222                        | Der Port, auf den `scripts/security/haerten.sh` SSH legt (nur `NODE_ENV=production`, mit `sudo -n`). Ein Wechsel wird gemeldet: Warnung in der Ausgabe, `ARASUL_SSH_PORT=<port>`, `config/ssh-port`, Erstausgabe (J35). Der alte Port schließt nach der ersten Anmeldung über den neuen (J72).                                                                                                                                                                                                                        |
| ARASUL_LOKALE_KI                 | (von der Installation)      | `ja` oder `nein`: ob bei der Installation lokale KI gewählt wurde (J66). `./install.sh --mit-lokaler-ki` und `--ohne-lokale-ki` setzen die Zeile zusammen mit dem Profil `lokale-ki` in `COMPOSE_PROFILES`; gefahren wird allein nach dem Profil. Fehlt die Zeile, ist das Gerät älter als der Baustein, und das nächste Update trägt `ja` und das Profil nach. Zum Ändern den Schalter nehmen, nicht die Zeile.                                                                                                      |
| ENABLE_SSH_HARDENING             | true                        | `false` lässt die SSH-Härtung aus. Gelesen aus Umgebung oder `.env` (J35).                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ENABLE_FIREWALL                  | true                        | `false` lässt die Firewall (ufw) aus. Gelesen aus Umgebung oder `.env` (J35).                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| MODELL_HOLEN                     | true                        | `false`: der Bootstrap holt das Standardmodell (`LLM_MODEL`) nicht im Hintergrund. Von Hand: `./arasul modell` (J35).                                                                                                                                                                                                                                                                                                                                                                                                 |
| ARASUL_TROCKENLAUF               | (leer)                      | `ohne-gpu`: nur fuer die CI (Job Spark-Trockenlauf, `scripts/test/spark-trockenlauf.sh`). `./install.sh` und `./arasul bootstrap` lassen Standardmodell, Modell- und Einbettungsprobe, Systemd-Einheiten und mDNS aus und schreiben je Stelle `UEBERSPRUNGEN (Trockenlauf)`. Am Geraet nie setzen (J41).                                                                                                                                                                                                              |
| MODELL_HOLEN_STILLSTAND_SEKUNDEN | 300                         | Nach so vielen Sekunden ohne Fortschritt gilt ein Download in `scripts/util/modell-holen.sh` als stehend: der Versuch wird beendet, `llm-service` neu gestartet und wiederholt (J35).                                                                                                                                                                                                                                                                                                                                 |
| SSH_USER                         | arasul                      | SSH username for app access                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |

---

## Terminal (Karte terminal-im-frontend, M5)

Nur mit dem Profil `terminal` (`COMPOSE_PROFILES=terminal`); Aufbau und
Einrichtung in [`docs/features/TERMINAL.md`](features/TERMINAL.md).

| Variable                      | Default                                  | Wo                       | Description                                                                    |
| ----------------------------- | ---------------------------------------- | ------------------------ | ------------------------------------------------------------------------------ |
| `TERMINAL_SSH_PORT`           | `22`                                     | Container, einrichten.sh | Port des sshd am Gerät, zu dem der Container verbindet                         |
| `TERMINAL_HOECHSTENS`         | `20`                                     | Container                | Terminals zugleich am Gerät (ttyd `--max-clients`)                             |
| `TERMINAL_CPUS`               | `1.0`                                    | Compose                  | CPU-Grenze des Containers (die Shells selbst begrenzt `nutzer.sh`)             |
| `TERMINAL_TOR_GEHEIMNIS_FILE` | `/config/secrets/terminal/tor_geheimnis` | Backend                  | Geheimnis für das Siegel der Tür; gelesen bei jedem Aufbau, nicht beim Start   |
| `TERMINAL_ERLAUBTE_PORTS`     | `80 443 8443`                            | Firewall (`netz.sh`)     | Ports am Gerät, die ein Terminal-Nutzer erreicht; alles andere am Gerät ist zu |
| `TERMINAL_SPEICHER`           | `8G`                                     | `nutzer.sh`              | Speichergrenze je Terminal-Nutzer (systemd `MemoryMax`)                        |
| `TERMINAL_CPU`                | `400%`                                   | `nutzer.sh`              | Rechenzeit je Terminal-Nutzer (systemd `CPUQuota`)                             |

## Installation und Aktualisierung

Diese vier stehen **nicht** in der `.env` und werden von keinem Container
gelesen. Sie sind Stellschrauben der Skripte, die ein Gerät einrichten oder
aktualisieren, und stehen hier, damit man sie findet: `install.sh`,
`scripts/deploy/deploy-local.sh` und `scripts/lib/installation.sh`. Wer sie
nicht setzt, merkt nichts von ihnen — das ist der Normalfall.

| Variable            | Default                      | Description                                                                                                                                                                                                                                                                                                         |
| ------------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ARASUL_INSTALLATION | (leer)                       | Wo dieses Gerät steht. Übersteuert die Messung. Ohne sie wird gefragt: erst Docker (Etikett `com.docker.compose.project.working_dir`), dann der Zeiger. Siehe [ops/AUSLIEFERUNG.md](ops/AUSLIEFERUNG.md)                                                                                                            |
| ARASUL_ZEIGER       | `$HOME/.arasul/installation` | Die Datei, in die `install.sh` schreibt, wo es installiert hat. Zweite Quelle für dieselbe Frage — sie hilft, solange kein Container läuft (frisch heruntergefahren, nach einem Werksreset, eine Prüfung ohne Stapel). Eine Abnahme setzt sie auf einen Wegwerfpfad, damit sie den Zeiger des Geräts nicht anfasst. |
| ARASUL_PROJEKT      | arasul-platform              | Der Compose-Projektname, unter dem gesucht wird — Container und Volumes. Er steht als `name:` in `docker-compose.yml` und ist genau deshalb fest: ein zweites Verzeichnis übernimmt dieselben Volumes. Nur Abnahmen setzen ihn um, damit sie die Volumes des laufenden Geräts nicht sehen.                          |
| ARASUL_UEBERNEHMEN  | (leer)                       | Dasselbe wie `./install.sh --uebernehmen <pfad>`: die vorhandene Installation von Hand nennen, wenn sie sich nicht ermitteln lässt.                                                                                                                                                                                 |

### Zugang und kleine Server (J69)

Die ersten sechs schreibt die Installation in die `.env`. Fehlen sie, ist es ein
Gerät von vor 0.11.0 und bleibt, wie es war: eine Aktualisierung trägt nichts nach.

| Variable                  | Default           | Description                                                                                                                                                                                                                                |
| ------------------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| ARASUL_ZUGANG             | (leer)            | `firmennetz`, `privat` oder `oeffentlich`. Ändern mit `./arasul zugang`, nicht von Hand. Das Backend liest ihn, damit der Fernzugriff das richtige Netz nennt. Siehe [ops/AUSLIEFERUNG.md](ops/AUSLIEFERUNG.md#wer-das-gerät-erreicht-j69) |
| ARASUL_BIND_ADRESSE       | (leer = alle)     | Die Adresse, auf der 80, 443 und 8443 hören. `0.0.0.0` im Firmennetz, sonst die des privaten Netzes, `127.0.0.1` solange keines verbunden ist.                                                                                             |
| ARASUL_EINGANG            | `standard`        | `ipv6` gibt Traefik ein eigenes Netz mit IPv6 (`compose/eingang/`), damit Aufrufer unterscheidbar bleiben. Setzt `./arasul zugang`, nicht von Hand.                                                                                        |
| ARASUL_DOMAIN             | (leer)            | Eigene Domain, für die Traefik ein öffentliches Zertifikat holt. Setzt `./arasul domain`, nicht von Hand.                                                                                                                                  |
| ARASUL_PRIVATE_ADRESSE    | (leer)            | Von Hand genannte Adresse des privaten Netzes. Leer heißt: Tailscale, WireGuard und ZeroTier werden selbst gefunden.                                                                                                                       |
| DOCKER_PROXY_DISABLE_IPV6 | 0                 | `1` auf einem Rechner ohne IPv6 im Kern; der Docker-Proxy startet dort sonst nicht.                                                                                                                                                        |
| POSTGRES_KONFIG           | (aus der Vorlage) | Welche Datei aus `config/postgres/` die Datenbank liest. `postgresql.klein.conf` auf Servern unter 14 GB Arbeitsspeicher.                                                                                                                  |
| CPU_LIMIT_POSTGRES        | 4.0               | Kerne für die Datenbank. Docker lehnt mehr ab, als der Rechner hat; die Installation setzt es auf kleinen Servern.                                                                                                                         |
| BAU_NEBENEINANDER         | (leer)            | Wie viele Images zugleich gebaut werden. Auf kleinen Servern `1`, sonst entscheidet Docker.                                                                                                                                                |
| ZUGANG_WARTEN             | 60                | Sekunden, die der Start nach einem Neustart auf das private Netz wartet, bevor der Reverse Proxy ohne es hochfährt.                                                                                                                        |

Die Umgebung von `install.sh`, `./arasul bootstrap` und `./arasul update` kennt
dazu zwei Schalter für die Images. Sie stehen nicht in der `.env`, sie gelten für
den einen Aufruf (`scripts/lib/fertige-images.sh`, J70).

| Variable             | Default        | Description                                                                                                                                         |
| -------------------- | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| ARASUL_IMAGES_QUELLE | (das Artefakt) | Adresse oder Ordner, aus dem die fertigen Images kommen. Geht der Zeile `quelle` in `arasul-images.txt` vor; Prüfsumme und Digest gelten weiterhin. |
| ARASUL_SELBST_BAUEN  | (leer)         | `ja`: nichts laden, alle Images hier bauen. Gilt für diesen Ordner, `nein` nimmt es zurück.                                                         |

### Das Gerät aktualisiert sich selbst (J39)

Diese beiden liest das **Backend** (`services/betrieb/fassungsdienst.js`); die
erste reicht `compose/compose.app.yaml` durch.

| Variable           | Default                 | Description                                                                                                                                                                                            |
| ------------------ | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| UPDATE_REPO        | koljaschoepe/arasul-jet | Das GitHub-Repo, in dem die Releases liegen. Von dort holt das Gerät `arasul-<Fassung>.tar.gz` und `.sha256`. Dasselbe Repo, das `arasul-release.json` im Feld `repo` nennt.                           |
| AKTUALISIERUNG_AUS | (leer)                  | `true` schaltet `/api/v1/external/update` und `/api/update/fassung` ab; `einspielenMoeglich` ist dann `false`. Für Geräte, die ein Betreuer aktualisieren soll. Beide reicht `compose.app.yaml` durch. |

Dazu `DEPLOY_DIR` für `scripts/deploy/deploy-local.sh`: ohne Vorgabe. Gesetzt
deployt das Skript dorthin, ungesetzt fragt es das Gerät — und wird rot, wenn
es keine Antwort bekommt. Ein Deploy, der nicht weiß wohin, deployt nicht.

---

## Jetson Device Configuration

These variables configure the platform for different NVIDIA Jetson devices. Use `./scripts/setup/detect-platform.sh` to auto-detect and generate optimal values.

### GPU & Base Image

| Variable               | Default                             | Description                                                                                                                                                                |
| ---------------------- | ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TORCH_CUDA_ARCH_LIST   | 8.7                                 | CUDA compute capability (10.0=Thor, 8.7=Orin, 7.2=Xavier, 5.3=Nano)                                                                                                        |
| L4T_PYTORCH_TAG        | r36.4.0                             | dustynv/l4t-pytorch base image tag (build arg for embedding-service)                                                                                                       |
| CUDA_ARCH_LIST         | (=TORCH_CUDA_ARCH_LIST)             | Docker build arg alias, passed to embedding-service Dockerfile                                                                                                             |
| JETSON_PROFILE         | (auto)                              | Device profile name set by detect-platform.sh (e.g. `thor_128gb`, `agx_orin_64gb`)                                                                                         |
| JETSON_DESCRIPTION     | (auto)                              | Human-readable device description (e.g. "NVIDIA Jetson Thor 128GB")                                                                                                        |
| JETSON_RAM_TOTAL       | (auto)                              | Detected total RAM in GB (read-only, set by detect-platform.sh)                                                                                                            |
| JETSON_CPU_CORES       | (auto)                              | Detected CPU core count (read-only, set by detect-platform.sh)                                                                                                             |
| GPU_DOCKERFILE         | Dockerfile                          | Dockerfile of `llm-service` and `embedding-service`. `Dockerfile.spark` on a DGX Spark (from `bau.dockerfile` in `config/platforms/dgx-spark.json`); unset = JetPack build |
| OLLAMA_LD_LIBRARY_PATH | (JetPack path with `cuda_jetpack6`) | `LD_LIBRARY_PATH` of `llm-service`. On a DGX Spark the official image default `/usr/local/nvidia/lib:/usr/local/nvidia/lib64` (`ld_library_path` of the profile)           |

`TORCH_CUDA_ARCH_LIST` is used at both build time (as `CUDA_ARCH_LIST` build arg in `compose/compose.ai.yaml`) and runtime (passed to PyTorch inside the embedding-service container). The detection script sets this automatically based on device family. For Thor, the value `10.0` is speculative (Blackwell sm_100) and may need adjustment.

**DGX Spark (J4, 01.10.2026):** `detect-platform.sh` writes the Spark values from `config/platforms/dgx-spark.json` (`spark_konfiguration`): `GPU_DOCKERFILE=Dockerfile.spark`, `OLLAMA_LD_LIBRARY_PATH`, `TORCH_CUDA_ARCH_LIST=12.1`, `NV_TEGRA_RELEASE=/dev/null` and `RAM_LIMIT_LLM` from `memory_budget_gb`. Without these entries every device builds and starts as before (JetPack). `L4T_PYTORCH_TAG` is not used by `Dockerfile.spark`.

`L4T_PYTORCH_TAG` selects the dustynv/l4t-pytorch base image for the embedding-service Docker build. It must match the host L4T major.minor version. For Thor, the tag currently falls back to `r36.4.0` because dustynv has not yet published an L4T r37 image. The detection script verifies tag availability via `docker manifest inspect` and falls back automatically.

### Memory Limits (per Service)

All memory limits use Docker memory notation (e.g., `512M`, `2G`, `48G`).

| Variable                   | Default | Description                                                                     |
| -------------------------- | ------- | ------------------------------------------------------------------------------- |
| RAM_LIMIT_LLM              | 32G     | LLM service memory                                                              |
| RAM_LIMIT_EMBEDDING        | 12G     | Embedding service memory                                                        |
| RAM_LIMIT_POSTGRES         | 4G      | PostgreSQL database memory                                                      |
| RAM_LIMIT_DOCUMENT_INDEXER | 2G      | Document indexer memory                                                         |
| RAM_LIMIT_METRICS          | 512M    | Metrics collector memory                                                        |
| RAM_LIMIT_SELF_HEALING     | 512M    | Self-healing agent memory                                                       |
| RAM_LIMIT_REVERSE_PROXY    | 512M    | Traefik reverse proxy memory                                                    |
| RAM_LIMIT_FRONTEND         | 256M    | Dashboard frontend memory                                                       |
| RAM_LIMIT_EGRESS_PROXY     | 128M    | Ausgangs-Proxy der Apps (J38)                                                   |
| RAM_LIMIT_BACKUP           | 256M    | Backup service memory                                                           |
| RAM_LIMIT_BACKEND          | 1G      | Dashboard backend memory                                                        |
| RAM_LIMIT_FIRMENORDNER     | 4G      | Firmenordner (Dateidienst)                                                      |
| RAM_LIMIT_TERMINAL         | 256M    | Terminal (ttyd, nur Weiterleitung; die Shells laufen als Linux-Nutzer am Gerät) |

### CPU Limits

| Variable            | Default | Description                 |
| ------------------- | ------- | --------------------------- |
| CPU_LIMIT_LLM       | 8       | LLM service CPU cores       |
| CPU_LIMIT_EMBEDDING | 4       | Embedding service CPU cores |
| CPU_LIMIT_DASHBOARD | 4       | Dashboard backend CPU cores |
| FIRMENORDNER_CPUS   | 2.0     | Firmenordner (Dateidienst)  |

### Device Profiles

Pre-configured profiles for common Jetson devices:

| Device           | RAM   | LLM Limit | Embedding | Default Model  |
| ---------------- | ----- | --------- | --------- | -------------- |
| Thor 128GB       | 128GB | 88G       | 8G        | gemma4:31b-q8  |
| Thor 64GB        | 64GB  | 34G       | 6G        | gemma4:31b-q4  |
| AGX Orin 64GB    | 64GB  | 38G       | 6G        | gemma4:26b-q4  |
| AGX Orin 32GB    | 32GB  | 20G       | 3G        | gemma4:e4b-q8  |
| Orin NX 16GB     | 16GB  | 10G       | 2G        | gemma4:e4b-q4  |
| Orin NX/Nano 8GB | 8GB   | 5G        | 1G        | phi3:mini      |
| Orin Nano 4GB    | 4GB   | 2G        | 512M      | tinyllama:1.1b |
| Xavier AGX       | 32GB  | 20G       | 3G        | gemma4:e4b-q4  |
| Xavier NX 8GB    | 8GB   | 5G        | 1G        | phi3:mini      |
| Jetson Nano 4GB  | 4GB   | 2G        | 512M      | tinyllama:1.1b |

### Auto-Detection

```bash
# Detect device and show profile
./scripts/setup/detect-platform.sh detect

# Generate .env with optimal values
./scripts/setup/detect-platform.sh generate

# Apply configuration
./scripts/setup/detect-platform.sh apply

# See recommended models
./scripts/setup/detect-platform.sh recommend
```

See [docs/features/PLATFORM_COMPATIBILITY.md](features/PLATFORM_COMPATIBILITY.md) for full device compatibility guide.

---

## Required Variables

The following variables **must** be set before starting:

```bash
# Authentication
ADMIN_PASSWORD=<secure password>
JWT_SECRET=<32+ character random string>

# Database
POSTGRES_PASSWORD=<secure password>
```

## Example .env File

```bash
# System
SYSTEM_NAME=arasul
# Setzt der Bau, nicht die Hand: install.sh aus dem Artefakt, der Deploy aus
# Git. Ungesetzt heisst "Vorserie", und dann nimmt das Geraet keine
# Aktualisierung an.
SYSTEM_VERSION=20260827-a1b2c3d

# Auth
ADMIN_USERNAME=admin
ADMIN_PASSWORD=YourSecurePassword123!
JWT_SECRET=your-32-char-random-string-here-for-jwt
JWT_EXPIRY=4h

# PostgreSQL
POSTGRES_HOST=postgres-db
POSTGRES_PORT=5432
POSTGRES_USER=arasul
POSTGRES_PASSWORD=YourDBPassword123!
POSTGRES_DB=arasul_db

# LLM
LLM_MODEL=qwen3.8:27b-q4_K_M
LLM_KEEP_ALIVE_SECONDS=3600

# Self-Healing
SELF_HEALING_ENABLED=true
SELF_HEALING_REBOOT_ENABLED=false
```

---

## Validation

Run the validation script to check configuration:

```bash
./scripts/validate/validate-config.sh
```

Validates:

- Required variables present
- Port ranges valid
- Password strength
- Threshold ordering (WARNING < CLEANUP < CRITICAL < REBOOT)
- Key lengths (JWT_SECRET >= 32 chars)

---

## Docker Secrets (Production)

In production, sensitive values can be provided as Docker secrets instead of plain environment variables. This keeps secrets out of `.env` files, `docker inspect` output, and process listings.

### How It Works

1. Place each secret in a file under `config/secrets/` (one value per file, no trailing newline)
2. Start normally with `docker compose up -d` — `compose/compose.secrets.yaml` is already included by the root `docker-compose.yml`, so no extra `-f` override is needed
3. Docker mounts the file at `/run/secrets/<name>` inside the container
4. Each service resolves `VAR_FILE` → `VAR` at startup before any other code runs

All existing code continues to read `process.env.VAR` / `os.getenv('VAR')` unchanged.

### Setup

```bash
# Create the secrets directory
mkdir -p config/secrets
chmod 700 config/secrets

# Create secret files (example)
echo -n 'YourDBPassword123!' > config/secrets/postgres_password
echo -n 'YourJWTSecret32chars!' > config/secrets/jwt_secret

# Restrict permissions
chmod 600 config/secrets/*
```

### Supported Secrets

| Secret File                   | Services                                                                              | Resolves To                   |
| ----------------------------- | ------------------------------------------------------------------------------------- | ----------------------------- |
| `postgres_password`           | postgres-db, dashboard-backend, metrics-collector, self-healing-agent, backup-service | `POSTGRES_PASSWORD`           |
| `jwt_secret`                  | dashboard-backend                                                                     | `JWT_SECRET`                  |
| `firmenordner_admin_password` | firmenordner (Bind-Mount), dashboard-backend (Pfad in `/config`)                      | `FIRMENORDNER_ADMIN_PASSWORT` |

### Precedence

If both `VAR` and `VAR_FILE` are set, the file-based value wins (overwrites the env var). Remove the plain env var from `.env` when switching to secrets.

---

## Der Firmenordner (J33, 22.09.2026)

Der Dateidienst am Gerät. Er läuft **nur, wenn `COMPOSE_PROFILES` ihn nennt** —
das ist der eine Schalter, und alles Weitere hängt daran. Die ganze Sache steht
in [docs/features/FIRMENORDNER.md](features/FIRMENORDNER.md).

| Variable                            | Default                      | Description                                                                                                        |
| ----------------------------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| COMPOSE_PROFILES                    | _(leer)_                     | `firmenordner` schaltet den Dienst an. Der eine Schalter; weitere Profile mit Komma: `lokale-ki` (J66), `terminal` |
| FIRMENORDNER_PORT                   | 8443                         | Der Port draußen; im Container steht 8443 fest                                                                     |
| FIRMENORDNER_ADRESSE                | `https://<MDNS_NAME>:<PORT>` | Was das Gerät einem Menschen und seinem Klienten nennt                                                             |
| FIRMENORDNER_INTERN                 | `http://firmenordner:9200`   | Wo das Backend ihn im Docker-Netz erreicht                                                                         |
| FIRMENORDNER_VERSION                | 8.0.1                        | Die Fassung des Abbilds — fest, und die gemessene                                                                  |
| FIRMENORDNER_LOG_LEVEL              | warn                         | Protokollstufe des Dienstes                                                                                        |
| FIRMENORDNER_REVISIONEN_MAX         | 10                           | Frühere Fassungen je Datei, die das Gerät behält (≥ 1)                                                             |
| FIRMENORDNER_ZEITGRENZE_MS          | 10000                        | Wie lange das Backend auf ihn wartet                                                                               |
| FIRMENORDNER_ZEITGRENZE_LOESCHEN_MS | 900000                       | Wie lange das **Wegwerfen** dauern darf (15 min)                                                                   |

**`FIRMENORDNER_ADMIN` gibt es nicht mehr** (26.09.2026). Der
Dienst-Administrator heißt fest `arasul-dienst`, und das Backend benennt ihn
beim ersten Kontakt von `admin` dorthin um — `admin` gehört dem Menschen, der
das Gerät eingerichtet hat. Eine `.env`, die die Zeile noch trägt, ist
harmlos: Compose reicht sie nicht mehr durch.

**Wegwerfen hat seine eigene Geduld**, und das ist keine Doppelung: jeder
andere Aufruf fragt oder trägt etwas ein, das Wegwerfen löscht jede Datei im
Ordner, und seine Dauer hängt an ihrer Zahl (gemessen: 11,4 s für 6.000
Dateien, also rund 1,9 ms je Datei). Mit den zehn Sekunden darüber war ein
Arbeitsbaum mittlerer Größe nicht wegzuwerfen — siehe
[docs/features/FIRMENORDNER.md](features/FIRMENORDNER.md#wegwerfen-was-dabei-wirklich-passiert).

**Das Passwort steht in keiner dieser Zeilen.** Es liegt in
`config/secrets/firmenordner_admin_password` — einer Datei, die der Dienst
selbst liest (als Bind-Mount) und die das Backend über den `config/`-Mount
findet. **Ein Geheimnis, ein Ort:** zwei Dateien wären zwei Werte, die
irgendwann auseinanderlaufen, und dann legt Arasul Nutzer an, die der Dienst
nicht annimmt. Erzeugt wird sie von `./arasul bootstrap` und von
`scripts/interactive_setup.sh`, **auch auf einem Gerät ohne das Profil**: sie
kostet 32 Byte, und ein Dienst, der einmal mit leerem Passwort hochgefahren
ist, hat ein Administratorkonto, das sich ohne Verlust der Ablage nicht mehr
heilen lässt.

`FIRMENORDNER_ADMIN_PASSWORT_FILE` ist die einzige `_FILE`-Variable dieses
Geräts, die **kein** Docker-Secret ist. Der Grund ist ein Ausfallrisiko: ein
`secrets:`-Eintrag verlangt die Datei, sobald der Container angelegt wird — auf
jedem Gerät, auch auf einem ohne Firmenordner. Ein Gerät, das dieses Artefakt
einspielt und die Datei nicht hat, bekäme also kein Backend mehr.

---

## Die Umgebung einer App

`ARASUL_API_URL`, `ARASUL_API_SCHLUESSEL` und `ARASUL_DB_URL` stehen bewusst
**nicht** in diesem Dokument als Tabellenzeile: sie sind keine Stellschraube
dieses Geräts, sondern drei Werte, die das Gerät beim Einspielen in den
Container einer App schreibt. Niemand trägt sie in eine `.env` ein, und
`compose/` reicht sie nicht durch.

Was drinsteht und warum, erklärt
[docs/features/APPS.md](features/APPS.md#was-das-gerät-der-app-mitgibt).

---

`MARKEN_LAUFZEIT_ZIEL` steht ebenfalls nicht als Tabellenzeile hier: es ist
keine Stellschraube des Geräts, sondern eine Variable des Baus. Sie sagt
`packages/marken/laufzeit.config.mjs`, wohin die Bibliothek zur Laufzeit
gebaut wird; ungesetzt ist es `apps/dashboard-frontend/dist/marken/` wie
bisher. Gesetzt wird sie nur von `apps/dashboard-frontend/demo/bauen.mjs`
für die Demo ohne Gerät (J46, [features/DEMO.md](features/DEMO.md)).

---

## Related Documentation

- [Deployment](ops/DEPLOYMENT.md) - Setup & deployment guide
- [config/README.md](../config/README.md) - Config directory
