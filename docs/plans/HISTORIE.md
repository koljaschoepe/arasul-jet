# Plan-Historie

Diese Seite ersetzt 80 abgeschlossene Plandateien mit zusammen 46074
Zeilen. Sie sind nicht verloren: **jede Datei steht vollstaendig in der
Git-Historie** und laesst sich mit dem Commit aus der letzten Spalte lesen:

```
git show <commit>:docs/plans/done/<datei>
```

Warum ueberhaupt: am 24.08.2026 war die abgeschlossene Plan-Historie
achtzigmal so gross wie der Plan, an dem gearbeitet wurde. Sie kostete keinen
Build und keinen Test, aber jeden Suchtreffer. Wer heute im Repo nach einem
Begriff sucht, soll nicht durch Arbeit von vor fuenf Monaten waten.

**Zwei Eintraege sind als Dateien geblieben:** die Uebergabe von Plan 023
([`done/023-feature-audit/UEBERGABE.md`](done/023-feature-audit/UEBERGABE.md)),
dort stehen die acht Fallen, die einen halben Tag gekostet haben, und sie
gelten weiter; und Plan 024 ([`done/024-urlaubslauf/`](done/024-urlaubslauf/)),
am 26.08.2026 abgeloest durch den Ueberordner-Plan vom selben Tag, bevor eine
Phase gelaufen war. `CLAUDE.md` verweist auf beide.

Ruhende Plaene stehen weiter unter [`paused/`](paused/README.md). Der laufende
Plan liegt seit dem 26.08.2026 im Ueberordner (`arasul/roadmap/plans/aktiv/`),
[`active/`](active/) ist deshalb leer.

## Abgeschlossen

Durchgezogen und abgenommen. Die Nummern sind fortlaufend, die Luecke bei 010 und 020/021 liegt unter `archive/` beziehungsweise `paused/`.

| Plan                                           | Titel                                                                                            | zuletzt    | Commit     | Zeilen |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------ | ---------- | ---------- | -----: |
| `001-workspace-cursor-feinschliff.html`        | Plan 001 · Workspace 2.0 — Feinschliff auf Cursor-Niveau                                         | 2026-07-12 | `5d9455d9` |    942 |
| `002-cursor-shell-neubau.html`                 | Plan 002 · Cursor-Shell 3.0 — Neubau der Workspace-Shell                                         | 2026-07-13 | `242075a5` |    882 |
| `003-shell-panel-sidebar-feinschliff.html`     | Plan 003 · Cursor-Shell 3.1 — Ein rechtes Panel, Kontext-Sidebar & Feinschliff                   | 2026-07-13 | `f047da92` |    881 |
| `004-frontend-kundennutzen-politur.html`       | Plan 004 · Frontend-Politur — Kundennutzen & Komfort                                             | 2026-07-14 | `2849ebcb` |    850 |
| `005-frontend-shell-interaktiv.html`           | Plan 005 · Workspace-Shell: interaktiver Chat, Extensions & Dashboard                            | 2026-07-14 | `98d8e01b` |    822 |
| `006-feature-audit-funktioniert-wirklich.html` | Plan 006 · Feature-Audit „funktioniert wirklich"                                                 | 2026-07-18 | `b670c2e9` |    966 |
| `007-n8n-nahtlos-eingebettet.html`             | Plan 007 · Automationen nahtlos: n8n ohne zweite Anmeldung                                       | 2026-07-15 | `67aa1598` |    916 |
| `008-agenten-orchestrierung-neubau.html`       | Plan 008 · Arasul wird Agenten-Orchestrierung — Neuausrichtung, Entrümpelung, Härtung            | 2026-07-18 | `0c194241` |    950 |
| `009-frontend-feinschliff-cursor-shell.html`   | Plan 009 · Frontend-Feinschliff Runde 2 — Cursor-Shell, Store & robuste Downloads                | 2026-07-20 | `d028a266` |    925 |
| `011-skills-im-chat.html`                      | Plan 011 · Skills im Chat — Agenten & Flüsse raus, Slash-Befehle rein                            | 2026-07-23 | `297a52cc` |   1153 |
| `012-workspace-neuausrichtung.html`            | Plan 012 · Arbeitsumgebung neu ausgerichtet — Ein Ordner-Kontext, Marktplatz-Sidebar, Skills-Zen | 2026-08-05 | `d20d1c88` |    932 |
| `013-ide-flow-plattform.html`                  | Arasul · Plan 013 — IDE & Flow-Plattform                                                         | 2026-07-27 | `377259ac` |    226 |
| `014-standardprojekte.html`                    | Plan 014 · Standardprojekte & verlässliche Flows                                                 | 2026-08-04 | `4f8654b7` |    868 |
| `015-dev-umgebung-bombenfest.html`             | Plan 015 · Dev-Umgebung bombenfest — Terminal & KI-Login                                         | 2026-08-05 | `e435d888` |    954 |
| `016-arbeitsbereich-ux-bombenfest.html`        | Plan 016 · Arbeitsbereich-UX bombenfest                                                          | 2026-08-06 | `fac538af` |    836 |
| `017-werkstatt-erweiterungs-plattform.html`    | Plan 017 · Werkstatt & Erweiterungs-Plattform                                                    | 2026-08-12 | `5921555e` |   1023 |
| `018-projekt-vereinheitlichung.html`           | Plan 018 · Projekt-Vereinheitlichung im Workspace                                                | 2026-08-13 | `c315f326` |    597 |
| `019-chat-agent-ux-und-dateien.html`           | Plan 019 · Chat-Agent-UX auf Cursor-Niveau + große Dateien                                       | 2026-08-14 | `83672239` |    584 |
| `022-frontend-chat-agent-power.html`           | Plan 022 · Frontend-Härtung & Coding-Agent mit voller Power                                      | 2026-08-18 | `425a1ae1` |    628 |
| `023-feature-audit`                            | Plan 023, Feature-Audit Arasul Jet: Umsetzung                                                    | 2026-08-24 | `4837f70b` |   5356 |
| `024-urlaubslauf/`                             | Plan 024, Urlaubslauf: fuenfzehn autonome Phasen — abgeloest 26.08.2026, liegt als Datei         | 2026-08-26 | liegt vor  |      — |
| `bugfix-batch-live-audit-2026-07-07.md`        | Bugfix-Batch: Live-Audit-Befunde (2026-07-07)                                                    | 2026-07-07 | `43bd9001` |     60 |
| `einheitlicher-zugriff-lan-tailscale.md`       | Einheitlicher Zugriff: LAN-Standard (arasul.local) + Remote via Tailscale-Name                   | 2026-07-07 | `08bd27ed` |    227 |
| `frontend-ui-konsistenz-polish.md`             | Frontend UI — Konsistenz & Polish (Foundation-first)                                             | 2026-07-06 | `4c096557` |    178 |
| `ide-workspace-shell.md`                       | IDE-Workspace-Shell — Second Brain + Tab-Arbeitsfläche + LLM-Panel                               | 2026-07-10 | `84330cdc` |    172 |
| `repo-consolidation-cleanup.md`                | Repo-Konsolidierung & Cleanup — saubere Produktionsbasis                                         | 2026-07-06 | `56ed8301` |    163 |
| `settings-audit-consolidation-2026-07-07.md`   | Einstellungen — Audit, Konsolidierung (9→6 Reiter) & Härtung                                     | 2026-07-07 | `924627ad` |    201 |

## Aelter, ueberholt oder abgebrochen

Aus der Zeit vor der Nummerierung, oder von einem spaeteren Plan ueberholt. Nicht danach handeln.

| Plan                                                 | Titel                                                                     | zuletzt    | Commit     | Zeilen |
| ---------------------------------------------------- | ------------------------------------------------------------------------- | ---------- | ---------- | -----: |
| `010-flow-agenten-orchestrierung.html`               | Plan 010 · Flow-Agenten — lokale KI-Orchestrierung                        | 2026-07-21 | `a7814b83` |    886 |
| `2026-03-31_llm-optimization-plan.md`                | LLM Chat Optimization Plan                                                | 2026-05-03 | `fad9c0ad` |    189 |
| `2026-03-31_production-readiness-plan.md`            | Arasul Production Readiness Plan                                          | 2026-05-03 | `fad9c0ad` |    375 |
| `2026-04-09_comprehensive-improvement-plan.md`       | Arasul Platform — Ultimativer Improvement Plan                            | 2026-05-03 | `fad9c0ad` |    952 |
| `2026-04-13_production-readiness-report.md`          | Arasul Platform — Production Readiness Report                             | 2026-05-03 | `fad9c0ad` |    482 |
| `2026-04-15_production-hardening-plan.md`            | Arasul Production Hardening Plan                                          | 2026-05-03 | `fad9c0ad` |    563 |
| `2026-04-17_rag-optimization-plan.md`                | RAG-System Optimierungsplan — Arasul Platform                             | 2026-05-03 | `fad9c0ad` |    527 |
| `2026-04-20_platform-refactoring-plan.md`            | Arasul Platform — Refactoring & Hardening Plan                            | 2026-05-03 | `fad9c0ad` |    271 |
| `2026-05-01_telegram-system-monitor-prd.md`          | PRD — Arasul Store App: Telegram System Monitor                           | 2026-06-03 | `916be4a3` |    755 |
| `2026-05-07_repo-audit-sanierung.md`                 | Repo-Audit + Sanierung                                                    | 2026-06-03 | `e992581f` |    471 |
| `2026-05-08_regressed-features-inventory.md`         | Regressed-Features-Inventar (Phase-0-Output)                              | 2026-06-03 | `e992581f` |    164 |
| `2026-05-13_llm-rag-store-routing-optimization.md`   | LLM + RAG + Model-Store + Multi-Modell-Routing — Optimization Plan        | 2026-06-03 | `e992581f` |    372 |
| `2026-05-14_side-branch-cherry-pick.md`              | Side-Branch Cherry-Pick Master Plan — alle 4 Themen aus den Side-Branches | 2026-07-14 | `1a88c37f` |    227 |
| `2026-05_dx-overhaul.md`                             | DX Overhaul — Developer Experience & Claude Code Setup                    | 2026-05-05 | `b674d795` |   1030 |
| `2026-06-03_full-platform-audit.md`                  | Arasul Platform — Vollständiger Audit & Verbesserungsplan (2026-06-03)    | 2026-07-02 | `3f6434c1` |    695 |
| `2026-07-02_dependabot-hardening.md`                 | Dependabot + Lock-File Hardening                                          | 2026-07-02 | `3f6434c1` |    126 |
| `2026-07-02_external-integrations.md`                | External Integrations Hardening — n8n Workflows + Telegram Bots           | 2026-07-02 | `3f6434c1` |    485 |
| `2026-07-03_full-audit-fresh-install-reliability.md` | Voll-Audit: Fresh-Install-Zuverlässigkeit & Codebase-Härtung              | 2026-07-04 | `22bad347` |    626 |
| `2026-07-05_frontend-llm-grossrefactor.md`           | Frontend & LLM Großrefactor — Optik, Qualität, Kontext                    | 2026-07-07 | `6de485a8` |    207 |
| `2026-07-07_field-1.0.0-master-plan.md`              | FELD-1.0.0 MASTERPLAN — arasul-platform                                   | 2026-07-14 | `1a88c37f` |    315 |
| `2026-07-07_repo-doc-sync.md`                        | Repo Doc-Sync — Doku wieder mit Code in Deckung bringen                   | 2026-07-14 | `1a88c37f` |    107 |
| `repo-deep-audit-2026-05-08.md`                      | Repo-Deep-Audit 2026-05-08 — Bug-Sanierung (20-Agent-Audit)               | 2026-07-02 | `3f6434c1` |    385 |

---

Die Spalte „Zeilen" nennt die Hauptdatei je Plan, zusammen 32 502. Die
Gesamtzahl oben (46074) ist groesser, weil einige Plaene Beiwerk hatten:
Rundgangsseiten, ein Bauskript, zwei Maskottchen-Bilder.

## Feature-Chronik (C1 bis J35)

> Verschoben aus `CLAUDE.md` am 2026-09-28, um die Datei auf einen schlanken
> Kern zu kuerzen (sie wird in jeder Session vollstaendig geladen). Der
> aktuelle Stand jedes hier genannten Themas steht in `docs/features/*.md`,
> `docs/ARCHITECTURE.md` und `docs/ops/*.md` — hier steht nur noch, **wie es
> dazu kam**: jede Phase (C1 bis H7, dazu die J-Auftraege) mit Datum, Fund und
> Messung, in der Reihenfolge, in der sie entstanden sind. Nichts davon ist
> zur Pflege gedacht, es ist das Journal.

Zwölf Container, `docker compose ps` ist die Wahrheit. Das Backend ist der
alte Express-Kern, radikal gekürzt (Phasen B1 bis B7 des Umbaus vom
26.08.2026, Messungen unter `docs/plans/audits/`): keine Dokumente, kein RAG,
kein Chat in der Oberfläche, kein Editor, kein Terminal, keine Sandbox, kein
n8n, kein Erweiterungs-Baukasten. Was bleibt: Anmeldung, Modelle, Flows mit
Läufen und Schritten, die externe API mit Schlüssel (`/api/v1/external`,
OpenAI-kompatibel unter `/v1`), Betrieb (Updates, Backup, Selbstheilung,
Werksreset, Fernzugriff). `llm_jobs` ist zustandslos und gehört dem Ersteller
des API-Schlüssels; der `document-indexer` extrahiert Text auf Anfrage
(`POST /extract-text`); Flows arbeiten mit ihren Datei-Werkzeugen in den im
Flow deklarierten Ordnern; `embedding-service` läuft ohne Profil, weil die
OpenAI-kompatible `/v1/embeddings` ihn braucht. Das App-Modell steht seit C3
(Manifest `app.json`, Tabellen `apps` und `app_staende`, Frontend unter
`/apps/<id>/` von Arasul ausgeliefert, Backend als Container über Traefik unter
`/apps/<id>/api/`, je App ein Test- und ein Livestand — siehe
[`docs/features/APPS.md`](docs/features/APPS.md)); die App-Anmeldung steht seit
C4 (Forward-Auth vor jedem App-Backend, `X-Arasul-User` und `X-Arasul-Role`),
der Deploy-Endpunkt seit C5 (`POST /api/v1/external/apps` nimmt ein Paket, baut
das Image am Gerät, rollt in den Teststand; `schalten` setzt den Livestand und
nimmt ihn zurück; `GET /api/v1/external/contract` ist der Vertrag mit dem
Ara-Kit — siehe [`docs/features/APP-PAKET.md`](docs/features/APP-PAKET.md)).
Seit C6 bringt eine App ihre **Flows** im Paket mit (`flows/*.md`, je App und
Stand registriert in `app_flows`, Namensraum ist die App); das Modell je Flow
steht im Frontmatter, der Admin überschreibt es in `flow_settings`, und diese
Überschreibung überlebt ein App-Update. Eine App startet nur ihre eigenen
Flows — der Schlüssel aus C4 trägt App und Stand, gesucht wird mit beiden.
Seit C7 kann ein Flow **anhalten**: das Werkzeug `freigabe_anfordern` legt eine
Zeile in `approvals`, der Lauf steht auf `wartend`, und wer die App freigegeben
hat, bestätigt oder lehnt über `/api/freigabe-anfragen` ab (der Flow nennt keine
Person). Bestätigt läuft er ab dem angehaltenen Schritt weiter, abgelehnt endet
er als `abgebrochen` mit Begründung, ohne Entscheidung nach der Frist als
`abgelaufen` — siehe [`docs/features/FLOWS.md`](docs/features/FLOWS.md).
Seit C8 ist der **Modellkatalog die Kurzliste**: vier Modelle, festgelegt an
`ollama list` am Orin und einmal notiert in
[`config/modelle/kurzliste.json`](config/modelle/kurzliste.json) — das
Standardmodell der Flows (`qwen3.8:27b-q4_K_M` — seit J35 aus der
Ollama-Bibliothek statt von Hugging Face, mit Digest je Eintrag, Migration 186),
ein kleines schnelles (`gemma4:e4b`, seit J35 auch die **Bildvorgabe**), eines
für Einbettungen (`nomic-embed-text`), ein kleines Bildmodell als Rückfall
(`llava-phi3`).
Geladen wird nur, was darin steht;
der Katalog kommt ausschließlich aus Migrationen, und die Plattformprofile
(`config/platforms/*.json`, `utils/hardware.js`, `detect-platform.sh`) tragen
dieselbe Liste — `scripts/test/kurzliste.py` hält sie aneinander. Gestrichene
Gewichte nimmt `scripts/util/modelle-aufraeumen.sh` von Hand vom Gerät, nicht
der Deploy. Bei RAM-Überlast entlädt die Selbstheilung jetzt das Modell (der
Idle-Unload bleibt daneben bestehen).
Seit C9 nimmt die **Sicherung** Apps und Konfiguration mit, ein Weg zurück holt
sie samt Containern wieder.
Seit C10 gibt es die **Auslieferung**: die CI baut aus einem Tag ein
versioniertes Artefakt (`scripts/deploy/artefakt-bauen.sh`,
`.github/workflows/release.yml`), hängt es als GitHub-Release an das Jet-Repo,
und `install.sh` im Wurzelverzeichnis des Artefakts ist sein Einstiegspunkt —
er schreibt die `.env`, setzt den Netznamen und ruft `./arasul bootstrap`. Die
**Fassung kommt aus dem Bau** und nicht mehr aus einer Datei `VERSION`
(`scripts/lib/fassung.sh`: Tag auf HEAD, sonst Datum plus SHA); der Bootstrap
zeigt einmal das Startpasswort und den **Kit-Schlüssel** (`app:deploy`). Das
Gerät heißt im Firmennetz schlicht `arasul` (DHCP-Hostname, Rückfall
`arasul.local` über mDNS) und trägt ein Zertifikat aus einer beim ersten Start
erzeugten **Geräte-CA**, deren Zertifikat der Admin einmal aus der Oberfläche
lädt und verteilt — siehe [`docs/ops/AUSLIEFERUNG.md`](docs/ops/AUSLIEFERUNG.md)
und [`docs/ops/NETZNAME_UND_ZERTIFIKAT.md`](docs/ops/NETZNAME_UND_ZERTIFIKAT.md).
Der erste Werksreset am Orin (28.08.2026) hat fünf Wege gefunden, auf denen die
Installation nicht ohne Hand durchlief, und alle fünf sind zu: der
**Werksreset installiert nichts mehr** (kein `preconfigure.sh`, kein
Modell-Pull) und räumt jeden Container mit Name `arasul-*` oder Etikett
`arasul.*`, die App-Images und alle Volumes des Geräts weg; `tailscale serve`
ist **gestrichen**, weil es Traefik den Port 443 nimmt (auch aus Oberfläche und
API); Geheimnisse mit `$` stehen in der `.env` in Anführungszeichen, sonst liest
docker compose sie als Variable. Zwei neue Wächter halten die Klassen fest:
`scripts/test/wurzelpfad.py` (ein Skript, das sein Wurzelverzeichnis eine Ebene
zu hoch ansetzt) und der erweiterte `stiller-tod.py`, der jetzt auch `arasul`
selbst liest. Gemessen wird die Installation seither **bei jedem Zug**: der
CI-Job `Installation` baut das Artefakt, packt es aus und fährt
`./install.sh --nur-vorbereiten` darin; `scripts/test/bootstrap-abnahme.sh`
misst am Gerät, was danach wirklich läuft.
Der zweite Werksreset (ebenfalls 28.08.2026, Release v0.2.0) lief bis zum Ende
und war trotzdem rot: der **Rauchtest wartet jetzt je Dienst** über
`wait_for_healthy` mit Zeitgrenze, statt einmal zu stoßen (das
`dashboard-frontend` war neun Sekunden später healthy), und die Prüfung des
Self-Healing-Agenten ist sein Docker-Health-Status (`heartbeat.py --test`) statt
einer Suche nach dem Prozess. Vor allem aber hängt die **Erstausgabe** — das
Startpasswort und der Kit-Schlüssel — an keiner Bedingung mehr: sie erscheint
immer und **vor** dem Fehlerbericht, und sie steht zusätzlich in
`config/secrets/erstausgabe.txt` (0600, mit dem Hinweis, sie nach dem Lesen zu
löschen). Ein Ort dafür, `scripts/util/erstausgabe.sh`; `install.sh` hat seinen
doppelten Schlussblock verloren und übergibt am Ende an den Bootstrap. Dazu:
`data/` gehört nach dem Bootstrap dem Menschen, der installiert (Docker legt
eine fehlende Bind-Quelle als root an), und `wurzelpfad.py` stolpert nicht mehr
über einen **Ordner**, der wie ein Skript heißt.
Seit D1 steht die **Shell** aus Beschluss 10: dreispaltig, links die Apps aus
`GET /api/apps/meine`, in der Mitte die Übersicht oder eine App (iframe auf
`/apps/<id>/`, Forward-Auth aus C4), rechts die **Notizen** (`/api/notizen`,
einer je Mensch). Mitarbeiter-Sicht zuerst: **die Rolle blendet aus, das
Backend entscheidet** — die Verwaltung (Modelle, Einstellungen) ist für einen
Mitarbeiter nicht sichtbar, und `requireRole` antwortet ihm dort ohnehin mit
403; das Abmelden sitzt deshalb im Benutzermenü der Kopfleiste und nicht mehr
in den Einstellungen. Angemeldet wird mit Benutzername **oder** E-Mail (C1);
ein vom Administrator gesetztes Passwort ist ein Startpasswort und wird beim
ersten Anmelden gewechselt (`admin_users.passwort_vom_admin`, Migration 178).
Die Zahl der offenen Freigaben aus C7 steht in der Statusleiste. Abnahme:
`scripts/test/shell-abnahme.sh` — sie läuft **neben** `abnahmen.sh`, weil die
Reihe dort mit zehn Anmeldungen auf der Drossel sitzt (die Bilder in drei
Breiten hat D6 übernommen).
Seit D2 wird die **Freigabe aus C7 im Dashboard entschieden**: die Übersicht
zeigt die offenen Anfragen mit Titel, Zusammenhang und Restzeit, bestätigen
oder ablehnen mit Begründung geht an `POST /api/freigabe-anfragen/:id/…`, und
die Liste aktualisiert sich über die Entwertung der Abfrage — ohne Neuladen,
auch nach einem Fehler (ein 409 heißt gerade, dass die Liste veraltet ist).
Die Oberfläche liegt in `features/freigaben/`, zusammengesetzt wird sie in
`features/workspace/TabContent.tsx`: nur die Shell importiert quer, die
Übersicht bekommt die Liste als Slot. Zwei Funde der D1-Abnahme sind zu:
`DownloadContext` fragt `/models/catalog` nur noch als `admin` (für einen
Mitarbeiter war es ein 403 in der Konsole beim Laden der Shell), und
`GET /api/settings` ist aus der Verwaltungsprobe von `shell-abnahme.sh` heraus
— diesen Weg gibt es gar nicht, 404 war richtig, gemessen wird jetzt
`GET /api/system/info`. Abnahme: `scripts/test/dashboard-abnahme.sh` (Klick im
Browser über `scripts/test/dashboard-bilder.mjs`); sie läuft ebenfalls neben
`abnahmen.sh` und **nicht** in derselben Viertelstunde wie `shell-abnahme.sh`.
Seit D3 gibt es die **Verwaltung der Mitarbeiter** als Einstellungs-Sektion
(`/workspace/settings?tab=benutzer`, `features/settings/MitarbeiterSettings.tsx`
plus `features/settings/mitarbeiter/`): die Liste der Menschen am Gerät mit
Rolle, Zustand und der Spalte **Passwort** („Startpasswort" oder „eigenes",
`passwort_vom_admin` steht seit D3 auch in `GET /api/benutzer`), Anlegen und
Startpasswort-Setzen als Dialog, und darunter die **Freigabe-Matrix** Menschen
mal Apps (`GET/POST /api/freigaben`, `DELETE /api/freigaben/:appId/:benutzerId`
aus C2, Apps aus `GET /api/apps`) — ein Häkchen je Zelle, darunter der Stand
(`live` oder `test`, der Tester-Kreis aus C3). Die Matrix führt **alle**
Benutzer, auch Administratoren: die Rolle sagt, wer verwaltet, nicht wer
arbeitet. Sie liegt in den Einstellungen und nicht als eigener Knopf in der
Aktivitätsleiste, weil deren Ansichten die Arbeit tragen (Apps, Modelle) und das
Zahnrad darunter das Einrichten des Geräts. Der dritte Fund der D-Abnahmen ist
zu: `useMemoryBudget` fragte `GET /api/models/memory-budget`
(`requireRole('admin')`) aus der Statusleiste in **jeder** Shell — für einen
Mitarbeiter beim Laden zwei 403 (`retry: 1`) und danach alle zehn Sekunden
eines; seit D3 nur noch als `admin`, und ohne Budget fällt der Modell-Umschalter
von selbst weg. Abnahme A4: `scripts/test/admin-abnahme.sh` (der Admin-Teil
passiert im Browser über `scripts/test/admin-bilder.mjs`); sie läuft neben
`abnahmen.sh` und **nicht** in derselben Viertelstunde wie `shell-abnahme.sh`
oder `dashboard-abnahme.sh` — die drei brauchen zusammen acht der zehn
Anmeldungen je Viertelstunde.
Seit D4 gibt es die **App-Verwaltung** als Einstellungs-Sektion
(`/workspace/settings?tab=apps`, `features/settings/AppsSettings.tsx` plus
`features/settings/apps/`), und mit ihr die Sicht dessen, der das Gerät
betreibt: je App die zwei **Stände** mit Version, Zustand und Gesundheit ihres
Containers samt Schalter **live** und **zurück**
(`POST /api/apps/:id/schalten`, dieselbe Sache wie der Kit-Weg aus C5, aber
für einen Menschen mit einer Sitzung), die **Tester** (die Spalte einer App aus
der D3-Matrix, aus der anderen Richtung gelesen), die **Flows** je Stand mit dem
Modell, das sie treibt, die **Läufe** und die **Logs** des Containers. Ein Klick
auf einen Flow öffnet seine Datei samt Prompt
(`GET /api/apps/:id/flows/:name` — was der Partner geschrieben hat, ist nicht
geheim: es liegt auf diesem Gerät, und wer es verwaltet, haftet dafür); ein
Klick auf einen Lauf zeigt seine Schritte
(`GET /api/apps/:id/laeufe`, `.../laeufe/:runId` — eigene Wege, weil
`GET /api/flows/laeufe` an `user_id` hängt und ein App-Lauf dem gehört, der den
Schlüssel angelegt hat). Darunter der **Gedankengang**: was das Modell sagte,
bevor es ein Werkzeug rief, fiel in `toolLoop` bis D4 lautlos weg und steht
jetzt als Schritt der Art `modell` im Protokoll. Das **Modell je Flow** stellt
ein Dialog um — aus dem Paket, eines vom Gerät (Kurzliste, C8) oder eines bei
einem Anbieter draußen (`{"extern": {anbieter, modell, basis_url, schluessel}}`
am selben `PUT .../modell`; Migration 179 ergänzt `extern_basis_url`, der
Schlüssel liegt verschlüsselt und kommt nirgends heraus, lokal und extern
schließen einander aus). **Kein eigener Settings-Bereich für externe Modelle**
(Entscheidung 26.08.2026): eine Liste von Zugängen, von denen niemand mehr
sagen könnte, welcher Flow sie benutzt, wäre das Gegenteil einer Übersicht.
Zwei Funde der D3-Abnahme sind zu: der **Einrichtungsassistent ist gestrichen**
(SetupWizard, `/api/system/setup-*`, die vier `setup_`-Spalten) — jede seiner
Fragen gehört woandershin, und übrig geblieben wäre ein Bildschirm, der
wiederholt, was der Bootstrap gerade gezeigt hat; und die Einstellungsseite ist
bei 1440 px mit offener Notizspalte nicht mehr abgeschnitten (Radix'
`ScrollArea` legte um den Inhalt ein Element mit `display: table`, das sich nach
dem Inhalt richtete statt nach der Spalte — jetzt ein gewöhnlicher Rollbereich,
und was breiter ist, rollt in seinem eigenen Kasten). Abnahme A5:
`scripts/test/app-admin-abnahme.sh` (Browser über
`scripts/test/app-admin-bilder.mjs`, zwei Sitzungen in einem Lauf); auch sie
läuft neben `abnahmen.sh` und **nicht** in derselben Viertelstunde wie die drei
anderen Browser-Abnahmen — zusammen brauchen die vier zehn Anmeldungen.
Seit D5 stehen **Modelle und System** als Sicht des Betreibers. Die
**Modelle** sind die Kurzliste aus C8 und nicht mehr ein Laden: vier Zeilen
(`features/modelle/`, Tab `modelle` ohne eigenen Router) mit Laden, Standard
setzen (`POST /api/models/default`), in den und aus dem Speicher und Entfernen,
darüber KI-RAM und das geladene Modell aus `GET /api/models/memory-budget`.
Der frühere Store mit Suche, Facetten, Größenklassen und Detailseite ist
gefallen — samt `storeFilterStore`, `extensionStore`, `SidebarSearch` und
`sanitizeUrl`; die Sidebar zeigt jetzt dieselben vier Modelle als Liste. Unter
**System** kommt die **Sicherung** dazu (`features/system/sicherung/`, die C9-Wege
mit einem Menschen davor): Zustand, jetzt sichern, die Liste mit Datum und
Größe, der Wiederherstellungstest und die letzte Kopie **außerhalb** — leer,
wenn es nie eine gab. Das Zurückspielen bleibt bewusst ohne Knopf. Die
**Aktualisierungen** sagen die Wahrheit: die Fassung kommt aus dem Bau (C10),
und kann dieses Gerät nicht über die Schnittstelle einspielen
(`einspielenMoeglich`), steht der Grund da statt eines Knopfes, der zuverlässig
scheitert. Die Auslastung liest ihre Zahlen aus `features/system/geraetezustand.ts`
— der alte `useDashboardData` holte alle 30 Sekunden vier Antworten, die
niemand las. Zwei Funde der D4-Abnahme sind zu: `app-admin-abnahme.sh` schickt
`rolle` statt `role` und räumt das Startpasswort des Wegwerf-Mitarbeiters weg,
und die **Tabellen der Verwaltung stehen unter 900 px als Liste**
(Mitarbeiter und Freigabe-Matrix, `useSchmalesFenster`; immer nur eine Form im
Dokument, sonst wären die Kennungen doppelt da). Abnahme A6:
`scripts/test/system-abnahme.sh` (Browser über `scripts/test/system-bilder.mjs`:
Sicherung auslösen, Meldung, Liste; die Modelle gegen
`config/modelle/kurzliste.json`); auch sie läuft neben `abnahmen.sh` und
**nicht** in derselben Viertelstunde wie die vier anderen Browser-Abnahmen.
Seit D6 gibt es die **Oberflächen-Abnahme** als eine Reihe
(`scripts/test/oberflaeche-abnahme.mjs`; ohne Buchstaben — A1 bis A8 sind
vergeben, A7 ist der siebentägige Dauerlauf): zwölf Ansichten mal drei
Breiten (390, 1024, 1440) für Mitarbeiter und Administrator, dazu die CSP
(Kopfzeilen und Verstöße), die Tastatur (Tab-Reihenfolge durch Anmeldung und
Shell, Escape schließt einen Dialog, Enter bestätigt) und die Fehlerzustände
(Backend weg, ein Mitarbeiter auf einer Admin-Adresse, eine Adresse, die es
nicht gibt). Ausgabe ist eine Tabelle Ansicht mal Breite, die Bilder liegen
unter `docs/plans/audits/<datum>-oberflaeche-d6/`. **Keine zwei Wahrheiten:**
das Breitenraster, die Konsolenfrage und die Bilder standen bis dahin in
sechs Skripten nebeneinander — `csp-abnahme.mjs` und `shell-bilder.mjs` sind
gefallen, die vier übrigen `*-bilder.mjs` haben ihre Breitenschleife verloren
und behalten ihren Handgriff (anlegen, entscheiden, umstellen, sichern). Die
Reihe kostet **zwei** Anmeldungen, beide für ihren Wegwerf-Mitarbeiter (mit
dem Startpasswort und danach mit dem eigenen); der Administrator kommt über
den geteilten Token. Sie läuft deshalb neben `abnahmen.sh`, aus dem `csp` und
`oberflaeche` heraus sind — die Reihe dort sitzt wieder bei genau zehn. Der
Fund der D5-Abnahme ist zu: `getDefaultModel()` fiel ohne gesetztes
`is_default` auf das **zuletzt geladene** Modell zurück, ohne die Aufgabe zu
beachten, und setzte das Abzeichen „Standard" am Orin auf `llava-phi3` — ein
Bildmodell, das die Ansicht daneben selbst nicht als Standard anbietet. Die
Rückfälle beachten jetzt die Aufgabe (`is_task_default` für `text` vor allem
anderen), und `POST /api/models/default` weist ein Modell ab, mit dem kein
Flow rechnen kann.
Der erste Lauf dieser Reihe am Orin (28.08.2026, dreimal: 71/80, 18/20, 72/80)
hat zwei Dinge gefunden, und beide sind zu. **Unter 900 px stehen Notizen und
Mitte nie nebeneinander**: bei 390 px bekam die Mitte null Pixel (48 für die
Aktivitätsleiste, 160 für die Sidebar und 220 für die Notizen sind mehr, als da
ist), alle sieben Verwaltungsansichten waren rot, und jedes Bild zeigte
„NOTIZEN — noch nichts notiert". Seither liegen die Notizen dort als **Blatt**
über der Mitte (`data-shell-blatt` in `index.css`, dasselbe Panel an derselben
Stelle des Baums — die Notizen dürfen nicht unmounten), sie fangen **zu** an
(`notizenBlattOffen`, nicht persistiert), und jede Ansicht, die kommt,
schließt sie; die Statusleiste lässt bei 390 px die Fassung weg und zählt die
Freigaben als Zahl neben dem Symbol. Die Reihe macht die Notizen vor jeder
schmalen Messung ausdrücklich zu und misst sie danach als eigene Zelle
„Notizen" bei 390 px, aufgezogen. Zweitens **meldet Abmelden jetzt ab, auch
wenn die Sitzung schon tot ist**: `POST /api/auth/logout` trug `requireAuth`,
und nach einem Passwortwechsel (der alle Sitzungen entwertet) antwortete es
mit 401 — das httpOnly-Cookie `arasul_session` blieb mit totem Token im
Browser stehen, wo keine Seite es löschen kann. Jetzt `optionalAuth`, Cookies
fallen immer, 200. Dazu zwei Dinge gegen den flüchtigen zweiten Fund (Lauf 2
brach an der zweiten Anmeldung ab, Lauf 1 und 3 nicht): die Reihe hält die
HTTP-Antwort von `POST /api/auth/login` fest und nennt sie im roten Feld statt
nur „keine Shell", und die drei per `React.lazy` nachgeladenen Bündel
versuchen es dreimal (`utils/lazyNachladen.ts`) — die Shell wird genau einmal
geholt, nämlich wenn die Anmeldung durch ist, und eine verlorene Anfrage sah
danach aus wie ein Gerät, das nicht anmeldet.
Der zweite Lauf (28.08.2026, dreimal: 35/36, 19/21, 35/36) hat alle
sechsunddreißig Zellen Ansicht mal Breite grün gezeigt und war trotzdem rot —
zweimal an der Reihe selbst, nicht am Produkt. **Die Probe „eine Ansicht macht
das Blatt wieder zu" klickte auf eine App-Kachel, und die liegt unter dem
Blatt**: `locator.click` wartete fünfzehn Sekunden, warf, und Lauf 1 und 3
endeten dort — vor Tastatur, Fehlerzuständen und der ganzen Verwaltung. Ein
Mensch kann diesen Klick dort auch nicht ausführen. Über dem Blatt (es beginnt
bei 35 % der Höhe) liegen die Kopfleiste und die **Tab-Leiste**; die Reihe
öffnet den zweiten Tab deshalb **vor** dem Blatt, wechselt danach über die
Leiste und misst so dieselbe Regel an einem Weg, den es gibt. Jeder andere
Klick im Arbeitsplatz geht über `klickFrei`, das vorher wegräumt, was oben
liegt — gefragt wird dabei `data-shell-blatt` und nicht die Fensterbreite, denn
über 900 px schaltet derselbe Knopf die persistierte Notiz-**Spalte**.
Zweitens **wartet die Reihe die Anmeldedrossel ab, statt rot zu werden**: drei
Läufe kosten sechs der zehn Versuche je Viertelstunde und IP (`loginLimiter`),
daneben melden sich Überordner und Rückbau an, und Lauf 2 bekam an der zweiten
Anmeldung ein 429. Sie merkt sich jetzt nach jeder Anmeldung
`RateLimit-Remaining` und `RateLimit-Reset` (in `/tmp`, neben der Token-Datei,
damit der nächste Lauf es weiß), fragt danach **vor** dem ersten Handgriff, und
ein 429 am Formular wird über `Retry-After` abgewartet und einmal wiederholt.
Seit D7 gibt es das **Designsystem für alle Apps** (`packages/marken/`):
Schrift, Farben und Abstände aus `index.css` und sechs Bausteine daraus —
Kopf, Liste, Karte, Formular (mit Feld und Knopf), Meldung, Menü. Kein neues
Erscheinungsbild, ein gemeinsames: jeder Wert steht als
`var(--token-der-shell, <derselbe Wert>)`, also folgt die Bibliothek in der
Shell dem Thema und steht in einer App allein auf dem Rückfall. Zwei Ausgänge,
eine Quelle — die Shell übersetzt `src/` über den Vite-Alias `@marken` mit
(**kein npm-Paket**, kein Lockfile-Eintrag, kein `dist/`, das jemand vergisst),
eine App ohne Bau lädt das eingecheckte Bündel `browser/marken.js`, in dem
React mitliegt (`npm run marken`, danebengelegt von
`scripts/util/marken-beilegen.sh`). Kein JSX darin: JSX braucht im Browser
`eval`, und das verbietet die CSP dieses Geräts. `scripts/test/marken.py` hält
Quelle und Bündel aneinander. `PageHeader` ist gefallen, `Kopf` nimmt seinen
Platz — zwei Seitenköpfe wären genau die Doppelung, gegen die die Bibliothek
gebaut ist. Die **Beispielapp** ist damit React (weiter ohne Bau und ohne
Abhängigkeit), die Referenz-App Urlaubsantrag zieht nach; das Kit spiegelt die
Quelle in die Vorlage aus E5.
Und die Shell hat **unter 900 px einen eigenen Aufbau** statt eines
geschrumpften Desktops: ein Hamburger-Menü in der Kopfleiste (daneben der Name
dessen, was dasteht), **eine Spalte**, die Notizen als eigene **Ansicht** —
keine Aktivitätsleiste, keine Sidebar, keine Tab-Leiste. Das Blatt aus D6 ist
gefallen (`data-shell-blatt`): es nahm der Mitte ihre Pixel nicht mehr weg,
verdeckte sie aber weiter, und die zweite Messung am Orin zeigte die App
abgedunkelt dahinter. Jetzt liegt nichts mehr übereinander — entweder steht
die Ansicht da oder der Zettel. Die Reihe aus D6 misst das mit: `wegRaeumen`
statt `blattZumachen`, die Station „eine Ansicht macht die Notizen zu" geht
über das Menü auf die Übersicht (ein Mitarbeiter mit einer App hat dort genau
diesen Weg), und „es steht etwas da" zählt den Text **im Rahmen** mit —
`innerText` endet am iframe, und bei 390 px hat die App die Spalte für sich.
Ab 900 px bleiben die drei Spalten aus D1.
Seit **H1** (29.08.2026) gehört das **Theme dem Menschen**, und es sind zwei
statt drei. »Schwarz« ist gefallen: es unterschied sich von »Dunkel« um zwei
Hintergrundstufen, und jede Farbentscheidung, jede Abnahmetabelle und jedes
Bild gab es dreimal statt zweimal. Es bleiben **Hell** (Vorgabe) und
**Dunkel**. Der Wert steht in `admin_users.theme` (Migration 180) statt im
`localStorage` des Browsers — auf einer Standardsoftware, an der sich Menschen
anmelden, gehört eine Einstellung zu dem, der sie gemacht hat, und nicht zu
dem Rechner, vor dem er zufällig saß; wer sie an einem Gerät umstellt, sieht
sie am nächsten wieder. Sie fährt in `GET /api/auth/session` mit (die Shell
kennt sie damit, bevor sie das erste Mal malt, und braucht keine dritte
Anfrage auf einem Seitenaufbau — die zwei, die es gibt, sind seit G2 die enge
Stelle), gesetzt wird sie über `PUT /api/darstellung`. In `index.css` ist
`:root` jetzt **Hell** und `[data-theme='dark']` trägt alles, was abweicht;
die Klasse `.light` ist weg, denn Hell braucht keinen Selektor, und mit ihr
44 Regeln, die auf Klassen zielten, die es im TSX seit dem Umbau nicht mehr
gibt. Was dabei blieb und **entpräfixt** wurde: Tabellen, Formularfokus und
der Druck — sie sind ganz in Theme-Variablen geschrieben, gelten also in
beiden Themes, und der Druck kam bis dahin im dunklen Theme mit dunklem
Hintergrund aus dem Drucker. Gefallen ist auch das Durchschalten
(`toggleTheme` und die Prop-Kette `theme`/`onToggleTheme` durch vier Ebenen,
die niemand mehr las) und das Theme-Skript in `index.html` — es konnte den
Wert gar nicht mehr kennen, weil erst die Sitzungsprobe sagt, wer da ist.
Der alte Browser-Wert wird **einmal übernommen**: der Schlüssel
`arasul_theme` stand nur im Speicher, wenn jemand aktiv umgestellt hat, also
ist seine Anwesenheit eine Entscheidung; `black` und `dark` werden beide zu
`dark`, danach ist er weg. Gemessen wird das mit
`scripts/test/theme-abnahme.mjs`: ein Mensch stellt in den Einstellungen
Dunkel ein, meldet sich in einem **zweiten Browserkontext** neu an — eigene
Cookies, eigener Speicher — und sieht Dunkel; dazu Übersicht und
Einstellungen in beiden Themes bei 390, 1024 und 1440 px, jeweils mit der
Frage, ob die Fläche wirklich die des Themes ist (zwei Bilder, die gleich
aussehen, sind der häufigste stille Fehlschlag eines Theme-Umbaus). Die Reihe
läuft **neben** `abnahmen.sh` wie die fünf Browser-Abnahmen aus D2 bis D6 und
kostet zwei Anmeldungen. Die **Anmeldeseite hat kein Theme**, und das ist kein
Mangel: vor der Anmeldung ist kein Mensch da, also gilt die Vorgabe. Die
Frage, ob eine **App** dem Theme folgt, hat **H2** beantwortet.

Seit **H2** (29.08.2026) **folgt die App im Rahmen dem Theme, und der Wechsel
lädt sie nicht neu**. Eine App läuft im iframe als eigenes Dokument, und
CSS-Variablen reichen nicht über eine Dokumentgrenze — bis H2 stand jede App
auf den Rückfallwerten von `packages/marken/`, und die waren die des dunklen
Themes: eine helle Shell mit einer dunklen App darin, und der Mensch sieht
beides als ein Ding. Deshalb hat `marken.css` jetzt **dieselbe Form wie
`index.css`**: `:root` ist Hell, `[data-theme='dark']` trägt die zehn Werte,
die abweichen. Nur die zehn — was `index.css` im Dunkeln nicht überschreibt
(Fehler, Erfolg, Warnung, Schrift, Abstände), steht auch hier nur einmal.
Hineingereicht wird es über die **gleiche Herkunft**, die es zwischen Shell
und Rahmen ohnehin gibt (deshalb steht am iframe kein `sandbox`, C4):
`AppRahmen` schreibt `data-theme` in das Dokument der App, bei jedem Wechsel
und bei jedem `load` — **die App muss dafür nichts tun**, die Beispielapp hat
keine Zeile dafür. Dazu geht `postMessage {typ:'arasul:theme', theme}` an ihr
Fenster, für eine App, die mehr tut als Farben tauschen; und weil am Dokument
Hell **ohne** Attribut steht (H1), ist die Nachricht der einzige Weg, der den
Wert ausdrücklich nennt. Die Vorlage des Ara-Kits liest daneben das `<html>`
des Elternfensters mit einem `MutationObserver` — dieselbe Sache aus einer
dritten Richtung, und sie braucht von hier nichts.
**Ohne Neuladen** war dabei nicht die Frage, wo das Theme steht, sondern eine
Frage an die Shell: das Theme steht weder im `key` noch in der Adresse des
iframes, aber der Weg eines Menschen zum Schalter führt in den
**Einstellungs-Tab** — und `TabContent` mountete nur den aktiven Tab, also
starb der App-Tab dabei, egal was `AppRahmen` tut. **Ein App-Tab bleibt jetzt
stehen**, auch wenn er nicht vorn ist; jede andere Ansicht wird weiter
abgeräumt, denn ihr Zustand liegt im Query-Cache über der Shell. Eine App
verliert damit auch kein halb ausgefülltes Formular mehr, wenn jemand
kurz auf seine Notizen sieht.
Und die **eine Quelle ist prüfbar geworden**: jeder `--ara-*`-Rückfall in
`marken.css` ist eine Kopie eines Tokens aus `index.css`, und in der Shell
gewinnt immer der Token — eine veraltete Kopie fällt dort **nie** auf,
sondern nur in einer App, die gerade niemand ansieht. `scripts/test/marken.py`
hält deshalb jeden Rückfall an seinem Token fest (Hell gegen `:root`, Dunkel
gegen `[data-theme='dark']`) und beide Richtungen der Vollständigkeit; beim
ersten Lauf hat er gleich ein Auseinanderlaufen gefunden
(`--ara-schrift-fest` ließ zwei Schriften der Shell weg). `browser/marken.js`
ist **unverändert** — das Stylesheet liegt nicht im Bündel, und der Neubau
liefert Byte für Byte dieselbe Datei. Eine App am Gerät bekommt die neue
`marken.css` erst beim **nächsten Einspielen**: sie liegt neben der App und
nicht in der Shell.
Der Lauf der Theme-Abnahme gegen den Orin **vor** dem Deploy hat dabei einen
Fund gemacht, der nicht der App gehörte, sondern der Shell: **jede dunkle
Zelle war rot**, an jeder Breite, und `<html>` meldete brav
`data-theme="dark"` samt `--background: #141414`, während
`getComputedStyle(document.body).backgroundColor` bei `rgb(246, 246, 246)`
blieb. Nicht der Übergang (`transition: background-color`, die Vermutung aus
H1), sondern der `<style>`-Block in `index.html`, der die Zehntelsekunde vor
dem Stylesheet färbt: er stand **ohne Schicht** da, und ungeschichtetes CSS
gewinnt gegen jede `@layer` — auch gegen `@layer base`, wo `body` seine Farbe
aus `var(--background)` bekommt. Der Hintergrund der Seite war damit auf
`#f6f6f6` genagelt und die geerbte Textfarbe auf `#1a1a1a`, also fast schwarz
auf dunkel. Die Datei warnte im eigenen Kommentar vor genau dieser Falle
(„Do NOT add `* { margin/padding }` here") — nur nicht über ihre eigene
`body`-Regel. Der Block steht jetzt in `@layer flackerschutz`, und weil er vor
dem `<link>` steht, ist das die **unterste** Schicht: er färbt weiter, was er
färben soll, und verliert, sobald das Stylesheet da ist. Am selben Bau
gegengeprüft, einmal mit und einmal ohne Schicht: ohne bleibt `body` im
dunklen Theme bei `rgb(246, 246, 246)`, mit steht `rgb(20, 20, 20)` da.
`check-design-system.js` hält die Regel — kein ungeschichtetes CSS in
`index.html`.

Seit **H3** (29.08.2026) ist `packages/marken/` eine **Komponentenbibliothek**
und nicht mehr nur ein Stylesheet mit sechs Bausteinen. Die sechsundzwanzig
Primitive, aus denen eine Oberfläche besteht — Button, Input, Textarea, Label,
Select, Checkbox, RadioGroup, Switch, Dialog, AlertDialog, Sheet, Popover,
Tooltip, DropdownMenu, ContextMenu, Tabs, Card, Badge, Alert, Toast, Avatar,
Separator, Skeleton, Progress, ScrollArea, Breadcrumb —, lagen bis dahin in
einem Ordner `shadcn` unterhalb der Shell und gehörten damit **ihr allein**: eine App, die einen Knopf brauchte, baute ihren eigenen, und
der sah anders aus. Sie stehen jetzt in `packages/marken/src/primitive/`, die
Shell holt sie über `@marken` wie jeder andere auch. Dreizehn davon gab es
noch nicht; alle auf `radix-ui`, das schon im Lockfile stand — **keine neue
Abhängigkeit**.
Mit ihnen gezogen sind die **Tokens**: `packages/marken/src/theme.css` trägt
seither die zwei `@theme`-Blöcke und die shadcn-Semantik beider Themes, und
`index.css` holt sie von dort. Das ist die Umkehr von H2 — bis dahin war die
Shell die Quelle und die Bibliothek trug die Kopie; seit die Primitive auf
Tailwind geschrieben sind (`bg-secondary`, `text-muted-foreground`), braucht
**eine App** den Block genauso, und hätte ihn sonst abschreiben müssen. Zwei
Zeilen entscheiden dabei, ob es überhaupt geht: der Import trägt **keine
Schicht** (ein `@theme` in `layer(...)` ist keins mehr), und
`@source "../../../packages/marken/src"` sagt Tailwind, wo die Klassen der
Primitive liegen — ohne das stünden sie in der Shell ohne jede Regel da, und
nichts an der Übersetzung wäre rot.
**Zwei Sätze, zwei Laufzeiten, und das ist keine Doppelung.** Die Primitive
brauchen einen Bau; die sechs Bausteine aus D7 (Kopf, Liste, Karte, Formular,
Meldung, Menü) sind auf reinem CSS geschrieben und laufen in einer App **ohne**
Bau. `browser.ts` gibt deshalb nur die Bausteine aus und `browser/marken.js`
trägt weiter nur sie — eine App ohne Tailwind bekäme sonst sechsundzwanzig
Bausteine, von denen kein einziger aussieht wie etwas.
Drei Dinge, die keine Verschiebung waren: `cn()` musste mit (ein Baustein der
Bibliothek darf nicht aus der Shell importieren, `marken.py` Punkt 4), also ist
`@/lib/utils` gefallen; die **Checkbox** steht auf Radix statt auf einem
eigenen `appearance-none`-Input — der Grund für die Handarbeit war richtig, die
Lösung war eine Wette gegen eine geprüfte Bibliothek; und die **Meldungen**
waren achtzig Zeilen `.toast-*` in `index.css`, wo eine App sie nie erreicht
hätte (das Aussehen ist jetzt ein Primitiv, die Warteschlange bleibt in
`ToastContext` — die weiß die Anwendung).
Die **Schauseite** steht unter `/entwickler/bausteine`, in keinem Menü: sie
zeigt jedes Primitiv in allen Zuständen, die es wirklich kennt. Sie gibt es,
weil eine Bibliothek ein Problem hat, das keine andere Abnahme findet — ein
Baustein, den heute niemand benutzt, sieht in einem der beiden Themes falsch
aus, und es merkt erst der, der ihn in einem halben Jahr auf der Seite eines
Kunden einsetzt. `scripts/test/schauseite.mjs` macht Bilder hell und dunkel bei
390, 1024 und 1440 px und fragt je Zelle vier Dinge: stehen alle Stücke da, ist
die Fläche die des Themes, rollt es waagerecht, schweigt die Konsole. Sie läuft
**neben** `abnahmen.sh` und kostet **eine** Anmeldung.
Drei Wächter halten das: `marken.py` meldet ein **Farbliteral** in einem
Baustein (Hex, `rgb()` **oder** eine Klasse aus Tailwinds eingebauter Palette —
`bg-black/50` folgt keinem Thema; der Schleier unter jedem Dialog ist deshalb
ein Token geworden) und einen Namen, den zwei Barrels ausgeben;
`bausteine.py` meldet einen Namen der Bibliothek, den die Shell noch einmal
erklärt, und ein Primitiv **ohne Schaustück**. `knip` sieht die Bibliothek
nicht (es kommt über die Wurzel des Frontends nicht hinaus), also stehen ihre
vier Pakete mit diesem Grund in `ignoreDependencies`.

Seit **H4** (29.08.2026) ist der Satz **vollständig**, und über ihm steht ein
dritter. Die zwanzig Primitive, die noch fehlten — Accordion, AspectRatio,
Calendar, Carousel, Chart, Collapsible, Command, DatePicker, Form, HoverCard,
InputOTP, Menubar, NavigationMenu, Pagination, Resizable, Sidebar, Slider,
Table, Toggle, ToggleGroup —, sind gebaut; das sind **46**. Zwei aus shadcns
Liste sind es **nicht** und mit Absicht: `Drawer` ist `Sheet side="bottom"`,
`Sonner` ist `Toast` samt der Warteschlange in `ToastContext`. Zwei Bausteine
unter einer Sache sind die Verwechslung selbst — derselbe Grund, aus dem
`marken.py` (Punkt 7) keinen Namen zweimal duldet. Und `Combobox` ist kein
eigener Name, sondern das Muster **`Suchauswahl`**.

Denn darüber steht seit H4 der dritte Satz: die **Muster**
(`packages/marken/src/muster/`, sieben Stück) — Datenliste, Suchauswahl,
Dateiablage, Seitenleiste, Formularseite mit Feldgruppe, Leerzustand,
Ladezustand. Der Unterschied zu einem Primitiv ist die **Höhe**, nicht die
Laufzeit: ein Primitiv ist ein Teil, ein Muster ist eine **Form**. Wer mit H3
eine Fachanwendung baute, schrieb für eine sortierbare Liste mit Suchfeld,
Leerzustand und einer Form für kleine Fenster rund zweihundert Zeilen, und die
nächste Anwendung schrieb zweihundert andere — genau daraus sind vor Plan 023
die zwanzig Kopfstellen mit derselben Klassenkette entstanden. Ein Muster weiß
trotzdem nichts von Arasul: `Datenliste` bekommt Zeilen, `Seitenleiste` bekommt
Einträge. Was eine Route, einen Endpunkt oder einen Benutzer kennt, bleibt in
der Shell.

**Vier der sieben Muster gab es schon, in der Shell.** `Section`/`SectionList`,
`EmptyState` und `LoadingSpinner` wissen nichts von Arasul und sind
umgezogen statt daneben gebaut worden — sie heißen jetzt
`Feldgruppe`/`Formularseite`, `Leerzustand` und `Ladezustand`, und ihre Props
sind deutsch wie die der übrigen Bibliothek. Dasselbe für `Chart`/`Sparkline`
(jetzt ein Primitiv) und für `useSchmalesFenster`: der Hook trägt die **eine**
Schwelle des Produkts (900 px), und `Sidebar` und `Datenliste` brauchen sie —
ein Baustein der Bibliothek darf aber nicht aus der Shell importieren
(`marken.py`, Punkt 4). Er steht bei den **Bausteinen**, weil er reines React
ist und keinen Bau braucht; das Bündel `browser/marken.js` gibt ihn seither
mit aus. Mit `Chart` sind auch seine Tokens gewechselt: es stand auf
`--text-muted`, `--bg-card` und `--shadow-md`, und das sind Aliasse der Shell
aus `index.css`, die es in einer App nicht gibt. Jetzt stehen dort die Tokens
aus `theme.css`; der Schatten am Tooltip ist ersatzlos gefallen, denn ein
fester Wert an seiner Stelle wäre eine Farbe ohne Token.

**Vier Abhängigkeiten von außen** kamen dazu, und nur vier: `cmdk` (Suchliste),
`react-day-picker` (Kalender), `embla-carousel-react` (Karussell), `input-otp`
(Einmalcode). Alles andere steht auf `radix-ui`, `react-hook-form`,
`react-resizable-panels` und `recharts`, die schon im Lockfile standen. Sie
stehen mit ihrem Grund in `knip.json` — knip sieht die Bibliothek nicht.
Gemessen am fertigen Bau kosten die drei, die nur die Schauseite braucht,
**153 kB roh und 48 kB gzip**, und Vites selbsttätige Aufteilung legt sie in
den gemeinsamen Brocken, den schon die Anmeldeseite lädt. Das steht als
offener Punkt im PR und ist mit Absicht nicht behoben: `manualChunks` würde
die in `vite.config.ts` festgehaltene Entscheidung umkehren, und die lässt
sich ohne Browser nicht gegenprüfen.

Die **Schauseite** liegt seither in drei Dateien (`Schauseite.tsx` als Rahmen
mit den H3-Stücken, `SchaustueckeH4.tsx`, `SchaustueckeMuster.tsx`) —
dreiundfünfzig Stücke in einer Datei findet niemand mehr; `bausteine.py` liest
deshalb den ganzen Ordner `entwickler/`, verlangt auch je Muster ein
Schaustück und vergleicht ohne Rücksicht auf Groß- und Kleinschreibung (aus
`input-otp.tsx` würde sonst `InputOtp`, und der Aufrufer tippt `InputOTP`).
Der Test dazu zählt seine Erwartung nicht mehr als Zahl, sondern liest die
Ordner mit `import.meta.glob` — eine Zahl, die jemand von Hand nachzieht,
misst irgendwann die Pflege statt das Produkt.

Und der Fund vom Orin ist zu: **ein Schaustück rollt in seinem eigenen
Kasten**. Die Zelle „1024 px · hell" meldete „1039 gegen 1024", und zu sehen
war nichts; mit Tabelle, Kalender, Diagramm und Seitenleiste wäre das bei
390 px die Regel geworden. Der Zustandsblock jedes Stücks trägt jetzt
`overflow-x-auto` **und** `position: relative` (ohne das entkommt ein absolut
gesetztes Kind dem Kasten und zählt zur Rollbreite des Dokuments — der Fund
aus G1). Dazu **nennt die Reihe das Element**: sie fragt jedes, dessen rechter
Rand über die Sichtbreite hinausragt, und schreibt die drei äußersten mit
Wähler und Kante in die rote Zeile. Eine Zahl ohne Element ließ offen, ob es
eine Tabelle war, ein `.sr-only` in einem Knopf oder ein Kasten mit fester
Breite — drei Befunde mit drei verschiedenen Antworten.

Seit **H5** (29.08.2026) steht die **Shell auf der Bibliothek**, und der
Wächter darüber ist zum ersten Mal **scharf**. Drei Zusammensetzungen der
Shell wussten nichts von Arasul und sind Muster geworden: `Modal` und
`ConfirmModal` heißen `Dialogform` und `Bestaetigung` (die Frage steht seither
auf `AlertDialog` statt auf einem Dialog mit Kreuz — Escape, ein Klick daneben
und das Kreuz hießen alle drei stillschweigend „Abbrechen"), `StatTile` und
`StatGrid` heißen `Kennzahl` und `Kennzahlen`. **`FilterBar` ist ganz
gefallen**: es war eine zweite Tab-Leiste neben dem Primitiv `Tabs` — dieselbe
Form, dieselbe Semantik, eine eigene Tastaturmechanik gegen eine geprüfte
Bibliothek. **`DashboardCard` ebenso**, eine zweite Karte neben `Card`, die an
ihrer Stelle nichts tat, was `Feldgruppe` nicht tut. Die drei Sidebar-Spalten
zeigen jetzt dieselbe `Liste` wie das Hamburger-Menü aus D7 (bis dahin zweimal
geschrieben); was der Bibliothek dafür fehlte, war `dicht` — fingerbreit ist
richtig für ein Telefon und zu groß für eine Seitenspalte.
Übrig in `components/ui/` sind **vier**, und jede weiß etwas über dieses Gerät:
`AuthCard`, `Skeleton.tsx`, `NichtGefunden`, `ErrorBoundary`. Damit ist der
Ausnahmeordner von `bausteine.py` weg, und ein `h1`, eine Tab-Leiste, eine
Feldgruppen-Trennlinie oder ein handgebauter Dialog ist **überall** unter
`src/` ein Befund. Er hat beim ersten scharfen Lauf gleich zwei `h1` gefunden;
beide sind jetzt `Kopf mittig` — die Form einer Seite, die aus nichts als sich
selbst besteht.
**Der aktive Zustand ist keine Farbe mehr.** Er ist Schriftstärke und, wo keine
Schrift steht, eine Linie: am Reiter (`border-foreground` statt
`border-primary`), am Symbol der Aktivitätsleiste, an der Zeile der Sidebar.
Der Grund ist nicht Geschmack — `bg-accent` bedeutete daneben „hier ist gerade
die Maus", und wer sie stehen ließ, sah zwei aktive Einträge; ein Akzent, der
zugleich „tu das hier" und „hier bist du" heißt, heißt beides nicht mehr.
Ebenso wenig trägt er einen Zustand: eine erfüllte Passwortregel ist grün, ein
gesunder Dienst ist grün, ein Häkchen nach einer Aktualisierung ist grün.
Und die **Texte sagen, was das Gerät ist**: statt „Edge-KI Verwaltungssystem"
und „Edge-AI-Plattform für NVIDIA Jetson, Multi-Jahres-Betrieb" steht dort
jetzt, dass die Software im Haus läuft und die Apps hostet, die das
Unternehmen braucht.
**Das Bündel ist kleiner als vor H4**, und die Ursache war nicht die Zahl der
Primitive. `App.tsx`, `Login` und fünf weitere Dateien werden nicht
nachgeladen, sondern stehen im Einstieg, und jede holt etwas aus `@marken`;
ohne die Auskunft „diese Bibliothek hat keine Seiteneffekte" behält Rollup
jedes Modul, das über das Barrel erreichbar ist. Damit lag seit H4 der ganze
Satz im ersten Bündel, mitsamt `recharts`, `cmdk`, `react-day-picker`,
`embla-carousel` und `input-otp`. Die übliche Auskunft dafür wäre
`"sideEffects": false` in einer `package.json` — die hat die Bibliothek mit
Absicht nicht (Pfad-Alias, kein npm-Paket, Regel 7). Sie steht jetzt als
`treeshake.moduleSideEffects` in `vite.config.ts`, an derselben Stelle wie der
Alias. Am fertigen Bau gemessen (gzip, `index.html` plus alles, was es als
`modulepreload` nennt): **H3 208,20 kB → H4 388,95 kB → H5 161,77 kB**. Es war
nie etwas dazugekommen, was ein Mensch beim Anmelden braucht — es war von
„später" nach „sofort" gerutscht.
Zwei Meßgeräte kamen dazu. Der **Bilderbogen**
(`scripts/test/bilderbogen.mjs`) ist eine **Kamera** und kein Messgerät: zwanzig
Ansichten mal zwei Themes mal drei Breiten, einmal `--stand vorher` und einmal
`--stand nachher`, damit ein Mensch sie nebeneinanderlegen kann. Er fragt
nichts außer „steht die Ansicht da". Das Breitenraster und die Liste der
Verwaltungsansichten teilt er sich mit der Oberflächen-Reihe über
`scripts/test/ansichten.mjs` — zwei Leser sind der Augenblick, in dem eine
Liste in zwei Dateien auseinanderläuft.
Und der **eine rote Fleck der Theme-Abnahme ist zu**, seit H2. Die Zelle „im
Hellen sagt das Dokument der App »hell«" war nicht rot, weil das Dokument im
Hellen kein Attribut trägt — `themaAus` nimmt `null` seit H3 als »hell«, und
zehn Zellen daneben melden genau so grün. Sie war rot, weil der Abschnitt
davor — der Kern von H1 — das Gerät auf **dunkel** stellt und stehen lässt,
und diese Probe mit „im Hellen" anfing, ohne es herzustellen. Sie stellt es
jetzt selbst ein, wie jeder andere Abschnitt der Reihe: **47 von 47 grün**,
gemessen am Orin.

Seit **H6** (29.08.2026) geht die Bibliothek als **Paket** hinaus, und eine
App sagt, worauf sie steht. Bis H5 hatte sie einen Ausgang nach draußen: das
eingecheckte Bündel für eine App ohne Bau. Wer eine App **mit** Bau schrieb,
nahm „die Quelle" — und das hieß irgendein Ordner in irgendeinem Checkout. Das
Ara-Kit spiegelt sie aus dem Auslieferungsartefakt und liest dort einen
**flachen** Ordner; seit H3 liegen die Primitive in `primitive/`, seit H4 die
Muster in `muster/`, und ein Spiegel, der nur die oberste Ebene mitnimmt, trägt
eine `index.ts`, die auf zwei Ordner zeigt, die es bei ihm nicht gibt.
`scripts/deploy/marken-paket.py` beantwortet die Frage, **was dazugehört**,
einmal und nachprüfbar: `marken.json` nennt die Fassung, die Abhängigkeiten und
jede Datei mit ihrem sha256 — rekursiv. **Das Paket ist, was `marken.json`
nennt**; was er nicht nennt (`__tests__/`, `browser.ts`, `vite.config.mjs`),
gehört nicht dazu. Darum gibt es zwei Aufrufe und trotzdem keine zwei
Wahrheiten: `--ausgabe` legt das Paket als eigenen Ordner hin (das nimmt ein
fremdes Projekt, das spiegelt das Kit), `--stempel` schreibt nur die
`marken.json` — so trägt das **Artefakt aus C10** das Paket, ohne die
Bibliothek ein zweites Mal mitzuschleppen. Die **Abhängigkeiten sind gelesen,
nicht gepflegt**: jeder Import aus `src/`, der kein relativer Pfad ist, muss in
der `package.json` der Shell stehen, und von dort kommt die Version — eine
neue Abhängigkeit steht ohne Zutun im Paket, eine, die niemand installieren
kann, bringt den Bau zum Stehen. Gemessen wird **außerhalb dieses Repos**
(`scripts/test/marken-paket-abnahme.sh`): ein frisches Vite-Projekt in einem
Temp-Ordner, die Abhängigkeiten aus dem Stempel, `src/` hinein, `tsc --noEmit`
und `vite build`, und danach die Frage, ob im Ergebnis wirklich die Bibliothek
steht (`.ara-karte` aus `marken.css`, `--background` und der Dunkel-Block aus
`theme.css`, `bg-secondary` als Beleg, dass Tailwind die Primitive gefunden
hat). Hier baut die Bibliothek immer — die Shell steht daneben, mit ihrem
Alias, ihrer `package.json` und ihrem `node_modules`; ein Paket, das nur im
eigenen Repo baut, ist keins.
Und **eine App sagt, auf welcher Fassung sie steht**: `app.json` kennt seit H6
das freiwillige Feld `marken` (`"3.1.0"`), `GET /api/apps` und
`GET /api/apps/:id` führen es je Stand mit, und die App-Verwaltung meldet in
der Karte des Standes eine Fassung, die älter ist als die der Shell — oder gar
keine. **Das Backend vergleicht nicht**: die Fassung der Bibliothek kennt die
Shell, weil sie sie mitübersetzt (`FASSUNG` aus `@marken`), und eine zweite
Zahl im Backend wäre eine, die eines Tages etwas anderes sagt. **Kein Rot**:
eine App mit einer alten Bibliothek läuft, sie sieht nur nicht mehr aus wie das
Gerät um sie herum — das ist etwas anderes als `lieferbar: false`. Freiwillig
ist das Feld, weil jede App vor H6 es nicht hat und ein Manifest daran
scheitern zu lassen hieße, eine laufende App an einer Auskunft zu messen, die
es zu ihrer Bauzeit nicht gab. `marken.py` hat einen achten Punkt bekommen: die
Beispielapp nennt die Fassung, die `marken-beilegen.sh` ihr wirklich danebenlegt
— sonst hätte der Vorgang, für den H6 gebaut ist, sein erstes falsches Beispiel
im eigenen Repo.

Seit **H7** (29.08.2026) **hat eine App einen Speicher, und der Kontrakt sagt,
wie ihre Werte heißen**. Bis dahin bekam eine App ein Netz, eine
Speichergrenze und zwei Umgebungswerte — keinen Ort, an dem etwas liegen
bleibt. Die Werkstatt hat den Ausweg von Hand genommen: Rolle und Datenbank
per SSH im Plattform-Postgres, das Passwort in eine `.env`, die mit dem
nächsten Arbeitsbaum verschwand. Seither legt das **Gerät** an: je App und
**Stand** eine Datenbank samt eigener Rolle (`arasul_app_<id>_<stand>`,
Migration 181, `apps/dashboard-backend/src/services/app/appDatenbank.js`), Adresse als `ARASUL_DB_URL` in
der Umgebung des Containers. Je Stand, weil ein Probelauf die Daten des
Livestandes nicht anfassen darf — dieselbe Trennung wie beim Schlüssel aus C4;
der Livestand behält seine Daten über jeden Versionswechsel. **Es ist nur ein
Ort**, und das ist die Entscheidung: kein Datenordner daneben, denn zwei Orte
hießen zwei Antworten auf jede Frage des Betriebs (was wird gesichert, was
holt ein Weg zurück wieder herein, was fällt beim Entfernen weg) — eine
hochgeladene Datei gehört damit in eine Spalte und ist mitgesichert, ohne dass
jemand daran denken muss. Das Passwort würfelt **nicht** jedes Einspielen neu,
anders als der API-Schlüssel: Docker startet mit `unless-stopped` neu und
behält die alte Umgebung, ein neues Passwort wäre für den Container ein
verlorener Zugang; es liegt verschlüsselt in `app_datenbanken`. Der ganze Weg
ist zu — die Sicherung nimmt jede App-Datenbank mit (gefragt wird
`pg_database` nach dem Präfix und **nicht** die Tabelle: eine Datenbank, deren
Zeile jemand verloren hat, wäre sonst unsichtbar _und_ unwiederbringlich), der
Weg zurück legt sie wieder an und spielt sie ein, das Backend setzt beim Start
das richtige Passwort dazu, `DELETE /apps/:id` wirft sie weg, der Werksreset
räumt jede mit dem Präfix. Dazu verbindet sich mit `arasul_db` nur noch ihr
Eigentümer: eine App-Rolle käme an keine Tabelle, aber sehr wohl an den
Katalog.
Der **Kontrakt ist Fassung 5** und ändert drei Dinge, alle an dem, was das
Gerät mitgibt. `umgebung` nennt die Namen **in ihrer Rolle** (`basis`,
`schluessel`, `datenbank`) statt als Schlüssel einer Abbildung — das Kit las
`umgebung.basis`, fand nichts, und seine Vorlage ließ Adresse und Schlüssel
`null`: die App rief gar nicht erst an, und das Ergebnis sah aus wie ein Gerät
ohne Arasul. Kontrakt und Wirklichkeit stimmten dabei überein, es war allein
die Form. Jeder Endpunkt trägt seinen Weg **auch relativ zur Basis**
(`endpunkte[].relativ`, dazu `umgebung.praefix`): `ARASUL_API_URL` endet auf
`/api/v1/external` und die Pfade fangen damit an, aneinandergehängt ergab das
`/api/v1/external/api/v1/external/…` und einen 404 — zwei Angaben, die einzeln
stimmen, und ein Weg, den es nicht gibt. Ein Endpunkt außerhalb bekäme `null`;
die OpenAI-kompatible Schnittstelle unter `/v1` lässt sich gegen diese Basis
gar nicht ausdrücken, und eine ausgerechnete Antwort wäre eine falsche.
Und **zwei Zusagen hält die Route jetzt**: `GET /flows/runs/:id` liefert
`schritte` (versprochen seit C5, geliefert wurde `steps_used` — eine **Zahl**,
keine Kette; eine App konnte sagen, _dass_ es einen Lauf gab, nicht was darin
geschah), `GET /freigaben` liefert `zusammenhang`, den Text, **an dem**
entschieden wurde.
**Die Lizenz zählt Apps im Betrieb, nicht Teststände.** Der Riegel steht seit
H7 beim Schalten nach live und nicht beim Einspielen. Am Orin standen drei von
drei belegt — `beispielapp`, `angebot`, `urlaubsantrag` —, ohne dass eine
einzige in Betrieb gewesen wäre; ein Partner mit drei gekauften Apps hätte die
vierte nicht einmal **bauen** können, um eine der drei zu ersetzen. Was ein
Mitarbeiter benutzt, ist der Livestand; der Teststand ist die Werkbank.
**Das Standardmodell schickte ein Schema statt der Werte**, achtmal in drei
Läufen (`freigabe_anfordern`, Werkstatt W4). Zwei Stellen im Produkt gehören
dazu, beide zu: die Werkzeug-Antwort sagt jetzt, **zu welchem Aufruf** sie
gehört (`tool_name` für Ollama, `tool_call_id` und `name` für OpenAI) — ohne
das kann ein Modell mit mehreren Werkzeugen die Rückmeldung, an der es seinen
Fehler merken soll, keinem Aufruf zuordnen; und der Assistenten-Zug geht an ein
externes Modell **wortgleich** zurück statt in der übersetzten Ollama-Form ohne
`id` und mit Argumenten als Objekt. Dazu eine **Notbremse**: kommen die
Argumente als Hülle (`properties` mit den Werten eine Ebene tiefer, notfalls
als Zeichenkette), packt die Schleife sie einmal aus, statt achtmal gegen
dieselbe Wand zu fahren — und nur dann, wenn darunter die Namen liegen, die das
Werkzeug wirklich kennt. Gemeldet wird, was **ankam**.
**Die Anmeldedrossel zählt Fehlschläge, nicht Menschen.** Zehn Anmeldungen je
Viertelstunde und IP waren hinter Traefik zehn für das ganze Haus — dort ist
jede Anfrage dieselbe Adresse, und der elfte Mensch, der morgens sein Passwort
_richtig_ eintippt, kam nicht herein. `skipSuccessfulRequests` ist die
Änderung, nicht die Zahl (jetzt 30): eine gelungene Anmeldung ist kein Angriff.
Die scharfe Sperre steht woanders und weiß mehr — fünf Fehlversuche **je Konto**
sperren es fünfzehn Minuten (`record_login_attempt`); die Drossel kennt nur eine
IP, ihre Aufgabe ist das Sprayen über viele Konten. Die Buchführung der
Abnahmen zieht mit: die Kopfzeile wird geschrieben, _nachdem_ hochgezählt und
_bevor_ zurückgenommen wurde, der wahre Rest ist nach einer gelungenen Anmeldung
also einer mehr.
Und die **vier toten CSS-Familien aus G2 sind weg** (`.navigation`,
`.nav-bar`/`.nav-link`, `.msb-*`, `.modal-global`, dazu `.modal-overlay-global`):
508 Zeilen aus `index.css` samt ihren Media-Queries. Wo eine Regel mehrere
Selektoren führte, fiel nur der tote. `ROLLKAESTEN_OHNE_POSITION` in
`check-design-system.js` trägt damit noch **einen** Namen, und der lebt — eine
Ausnahme, die einen toten Kasten am Leben hält, ist selbst tot.

Seit dem Auftrag **bruecke-mitarbeiter-ausweis** (21.09.2026, J34) steht die
**Brücke zwischen Firmenordner und Apps** mit ihren zwei Jet-Hälften, und die
Form beider stand vorher fest: sie kommt aus dem Vertrag der Brücke im
Überordner, und Kit und Werkstatt bauen dagegen.
Erstens kennt das Manifest das Feld **`agent`** (`app.json`, **Kontrakt 5 →
6**): eine Liste der Routen, die eine App einem Agenten anbietet, je Eintrag
`method`, `path` relativ zur Schnittstelle, `purpose` als ein Satz, `params`
und `writes`. Das Schema nimmt Zeichen für Zeichen an, was das Kit annimmt
(`readAgent` in dessen `arasul.mjs`), und weist ab, was es abweist — ein Gerät,
das **mehr** annimmt, ließe ein Manifest durch, mit dem das CLI nachher nichts
anfangen kann. Was JSON-Schema nicht trägt (der Pfad ohne `..` und ohne
Anfrage, die eine Zeile, `writes: true` an PUT/PATCH/DELETE), steht als Satz in
`app_json.regeln`, wie seit C5 üblich. Das Feld ist **freiwillig** wie `marken`;
die Kontraktversion geht trotzdem mit, weil das Manifest `.strict()` ist —
genau daran ist am 21.09.2026 am Orin ein Paket der Werkstatt gescheitert
(„`agent` kennt das Gerät nicht"). **Ausgeliefert wird das Feld von der App**,
unter `GET agent` an ihrer Schnittstelle; das Gerät hält keine zweite Kopie.
**Folge im Kit:** dessen `KIT_CONTRACT_VERSIONS` endete bei 5, und es hält bei
jedem Gerät mit höherer Zahl an — ein Zug dort steht aus.
Zweitens hat ein Mitarbeiter einen **Ausweis** (Migration 182,
`mitarbeiter_ausweise`): je Mensch und **Rechner** einer, im Benutzermenü der
Kopfleiste ausgestellt, **einmal** angezeigt und am Gerät nur als sha256
abgelegt — sha und nicht bcrypt, weil die Forward-Auth vor **jedem** Aufruf
steht und das Geheimnis kein Passwort ist, sondern 32 zufällige Bytes.
Gesendet wird er als `Authorization: Bearer ausweis_…`; Traefik reicht die
Kopfzeile an die Forward-Auth schon seit C4 weiter, das war die ganze
Verdrahtung. Er öffnet **genau drei Wege**, und das ist keine Liste, sondern
die Bauweise — nur wer `middleware/ausweis.js` einbindet, nimmt ihn an, überall
sonst ist er kein gültiger JWT und bekommt 401: die Forward-Auth
(`GET /api/apps/:id/zugang`), die eigenen Apps (`GET /api/apps/meine`, die je
Stand jetzt auch `api` nennt — bis dahin rechnete das CLI diese Adresse selbst
aus) und die Sitzungsprobe (`GET /api/auth/session`), die nichts öffnet: sie
sagt ja/nein und den Namen, und das CLI fragt dort nach, bevor es ein Token
ablegt. **Widerrufen heißt löschen**; „gilt nicht mehr" und „gibt es nicht"
sind dieselbe Auskunft. **Ausstellen kann jeder nur für sich**, auch der
Administrator: der Wert wird einmal gezeigt, und zwar dem, der vor dem
Bildschirm sitzt. Er **sieht** dafür alle Ausweise am Gerät und darf jeden
widerrufen — als zweiter Abschnitt desselben Dialogs und nicht als eigene
Einstellungs-Sektion, denn er hat beide Rollen in einer Person.

Der Rest der neuen Oberfläche kommt mit den weiteren D-Phasen.

Vier Läufe der D6-Reihe am Orin nach dem D7-Deploy (28.08.2026: 90/91, 91/91,
90/91, 91/91) waren zweimal rot, je genau einmal und je an einer anderen
Stelle — und beide Male im Startpasswort-Wechsel des Wegwerf-Mitarbeiters. Es
lag **am Produkt, nicht an der Reihe**, und beide Male an derselben Sache: eine
einzelne HTTP-Antwort entschied alles, und niemand sah nach, ob sie kam.
**Abmelden ist die einzige Stelle, die das httpOnly-Cookie `arasul_session`
löschen kann** — eine Seite sieht es nie. Der Passwortwechsel ist selbst eine
Mutation, und jede angenommene Mutation dreht das Cookie `arasul_csrf`
(`middleware/csrf.js`); Chromium führt `document.cookie` im Renderer als Kopie
und zieht sie erst kurz danach nach, das Abmelden folgt dem Wechsel aber auf dem
Fuß. Wer noch den alten Wert liest, bekommt **403 CSRF_INVALID, bevor die Route
läuft** — `res.clearCookie` fällt aus, und im Browser bleibt eine tote Sitzung
stehen, die niemand mehr wegbekommt. Jeder andere Mutationsweg hat diese
Erholung längst (`useApi` holt bei `CSRF_INVALID` einen frischen Wert und
wiederholt einmal); das Abmelden geht bewusst nicht durch `useApi` und war damit
der einzige Weg ohne. Es wiederholt jetzt einmal und liest das Cookie dabei neu
— eine abgelehnte Anfrage dreht es nicht, der zweite Versuch trifft.
`GET /api/auth/csrf` hilft hier nicht: der Weg verlangt eine gültige Sitzung,
und die ist nach dem Wechsel gerade tot. Zweitens **wirft eine verlorene
Sitzungsprobe niemanden mehr auf die Anmeldung**: `GET /api/auth/session`
antwortet in beiden Fällen mit 200, alles andere ist keine Aussage über die
Sitzung — `checkAuth` fragt jetzt bis zu dreimal und mit Zeitgrenze (ein 429
wird nicht wiederholt, das ist eine Antwort). Ohne Zeitgrenze blieb eine
hängende Anfrage für immer hängen, und die Oberfläche zeigte dauerhaft „Prüfe
Authentifizierung …". Dieselbe Klasse wie `utils/lazyNachladen` aus D6.
Und die Reihe **erklärt ihre roten Felder**: sie schreibt jeden Wortwechsel mit
`/api/auth/*` mit, samt dem, der gar nicht kam, und nennt ihn in der Zeile —
„arasul_session blieb stehen" ließ offen, ob der Weg 403 sagte, 429 oder gar
nichts, drei Befunde mit drei verschiedenen Antworten.

Fünf Läufe der Reihe ohne Pause (28.08.2026, für G1) haben gezeigt, dass das
Gerät **drei Drosseln** auf den Wegen hat, die jede Seitenladung nimmt, und
die Abnahmen nur eine kannten: `loginLimiter` (zehn je Viertelstunde),
`generalAuthLimiter` auf `needs-setup` und `logout` (dreißig je Minute) und
`sessionProbeLimiter` auf `session` (hundertzwanzig je Minute), alle je IP,
und hinter Traefik ist das eine IP für alles, was anklopft. Lauf 4 fiel an
einem 429 der Sitzungsprobe. Seither ist **die Drossel eine Sache**:
`scripts/test/drossel.mjs` (Browser) und `_arasul_drossel_py` in
`scripts/test/anmeldung.sh` (curl) merken sich aus **jeder** Antwort, die
eine Drossel trägt, den Stand je Drossel in einer Datei, warten vor der
Anmeldung und vor jeder Seitenladung (`laden` in `oberflaeche-abnahme.mjs`)
und wiederholen ein 429 einmal; `scripts/test/drosselzahlen.py` hält die
Zahlen an `middleware/rateLimit.js` fest, damit sie nicht zweimal auseinander
laufen. Und der **Prüfbenutzer legt sich selbst an**: der Werksreset in G1
löscht jeden Benutzer, auch den, mit dem die Abnahmen anmelden (28.08.2026,
11:55, `pruefer`), und danach war jede Anmeldung ein 401 über den Messaufbau.
Ein 401 für `ARASUL_BENUTZER` ruft jetzt einmal
`scripts/util/pruefbenutzer.sh` (idempotent: `ON CONFLICT DO UPDATE`, Hash
aus dem `bcrypt` des Backend-Containers, am Gerät oder über
`ssh $ARASUL_GERAET`, Passwort nur über STDIN) und meldet sich noch einmal
an, mit klarer Meldung, was geschah. Über die Schnittstelle geht das nicht:
das Startpasswort des Administrators nach dem Reset kennen die Abnahmen
nicht, und sollen es nicht.

Der Auftrag **app-leiche** (28.08.2026, für G1) hat am Orin eine App gefunden,
die registriert war, gesund meldete und nicht ausgeliefert werden konnte:
`urlaubsantrag` stand als `test` und `live` in `app_staende`, beide Container
liefen `healthy`, und `data/apps/urlaubsantrag/` gab es nicht —
`GET /apps/urlaubsantrag/` war ein `INTERNAL_ERROR`. **Der Healthcheck des
Containers prüft das Backend, sonst nichts**; das Frontend liegt am Host, und
dass es fehlt, kann der Container nicht wissen. Seither rechnet das Gerät die
Gesundheit je **Stand** selbst (`appStore.standZustand`: `dateien`,
`lieferbar`, `mangel` in `GET /api/apps` und `GET /api/apps/:id`), die
Verwaltung zeigt einen Stand ohne `lieferbar` rot, schon in der Liste,
`GET /api/apps/meine` lässt ihn weg, und `GET /apps/<id>/` antwortet
`503 APP_DATEIEN_FEHLEN` mit dem Satz, was zu tun ist. Beim Start warnt das
Backend je Stand ohne Dateien (`pruefeStaende`) und **räumt nicht**: Docker
legt eine fehlende Bind-Quelle leer an, und ein Backend, das dann jeden Stand
löschte, räumte nach einem verrutschten Mount das Gerät leer. Entfernen tut
ein Mensch — der Weg fehlte in der Oberfläche und steht jetzt unter
Einstellungen → Apps → **App entfernen** (Kennung abtippen wie beim Kit,
`DELETE /api/apps/:id?dateien=true`, derselbe Dienst wie der Kit-Weg aus C5).

Der Auftrag **sitzungsdrossel** (28.08.2026, für G1) hat die enge Drossel
**gemessen statt vermutet**, und es war eine andere als die genannte. Ein Lauf
der Oberflächen-Abnahme macht **44 Seitenladungen in 129 s** und stand in
seiner vollsten Minute bei **22 von 30** auf `generalAuthLimiter` (den trug
`needs-setup`, und mit ihm das Abmelden) — 73 % der Decke, ohne Luft für
irgendwen sonst hinter derselben IP. Die Sitzungsprobe, auf die die Abnahmen
seit dem Vortag schauten, stand im selben Lauf bei **21 von 120**. Die
Erklärung des Auftrags — die Reihe frage nicht vor der Seitenladung — trug
nicht: `laden` fragt seit dem Vortag, und die Buchführung ist vollständig
(46 Antworten der einen Drossel, 44 der anderen, alle mitgeschrieben).
Deshalb zwei Dinge. Erstens tragen **beide Proben, die jede Seitenladung
macht, dieselbe Drossel**: `needs-setup` ist von den dreißig je Minute auf
`probeLimiter` gezogen (120 je Minute, zusammen mit `session`; eine
Seitenladung kostet zwei davon, also sechzig je Minute und IP), und die
dreißig gehören dem Abmelden allein — einer Mutation. Das Argument dafür stand
seit C3 im Code, es galt nur der halben Sache. Zweitens **ist ein 429 in einer
Zelle kein Rot**: die Buchführung aus Kopfzeilen kann nie vollständig sein,
weil hinter Traefik alle dieselbe IP haben, also merkt sich `ansichtMessen`,
ob während der Zelle eine Drossel 429 gesagt hat, wartet ab, was sie sagt, und
misst noch einmal (dreimal höchstens) — dieselbe Regel, die das Anmeldeformular
seit D6 hat. Und die Reihe **sagt am Ende, wie knapp es war**: der kleinste
Rest je Drossel steht in der Schlusszeile, denn „22 von 30" ist die Zahl, die
den Tag gekostet hat.

Phase **G2** (29.08.2026) hat zwei Reparaturen aus G1 gebracht, und bei beiden
war die genannte Ursache nicht die Ursache. Erstens **enthält ein Rollkasten,
was er wegrollt**: die Zelle „1024 px · Einstellungen · Mitarbeiter" meldete
„rollt waagerecht, 1039 gegen 1024", und zu sehen war nichts. Nicht
`useSchmalesFenster` (bei 1024 px ist das Fenster ≥ 900, die Tabellenform ist
gewollt, und sie rollt seit D4 in ihrem eigenen `overflow-x-auto`), sondern:
`overflow` klammert nur ab, was auch **in** dem Kasten liegt. Ein absolut
gesetztes Kind liegt in seinem nächsten **positionierten** Vorfahren — ist der
Rollkasten `position: static`, ist das irgendein Kasten weiter oben, und das
Kind entkommt: es rollt nicht mit, wird nicht abgeklammert, und seine Breite
zählt zur Rollbreite des **Dokuments**. Die `.sr-only` in den Knöpfen der
Tabelle sind je einen Pixel breit und standen bei x=1042. Deshalb tragen die
drei rollenden Utilities in `index.css` jetzt `position: relative` (nicht
`.overflow-hidden` — dort ist ein Kind, das herausragt, manchmal gewollt); am
Orin gegengeprüft über neun Ansichten mal drei Breiten: null verschobene
Elemente, und was heute überhaupt einem Rollkasten entkommt, ist ausschließlich
`.sr-only`. `check-design-system.js` hält die Regel (je Selektor, weil
`.navigation` sein `overflow-x` erst in einer Media-Query bekommt).

Zweitens **stand die enge Drossel vor dem Backend, nicht darin**. G1 hatte die
zwei Proben jeder Seitenladung von 30 auf 120 je Minute gehoben — wirkungslos,
denn auf dem ganzen Präfix `/api/auth` lag in **Traefik** eine zweite Drossel
mit 30 je Minute, und Traefik antwortet, bevor das Backend die Anfrage sieht.
Am Gerät gemessen: ab der zwölften Anfrage auf `/api/auth/needs-setup` kam 429,
während das Backend `remaining: 79 von 120` meldete. Eine Seitenladung kostet
zwei — ein Büro hinter einer NAT-IP war nach fünf Seiten dicht. Und sie war
**unsichtbar**: Traefiks `rateLimit` schickt keine `RateLimit-*`-Kopfzeilen
(das Traefik-README behauptete das Gegenteil), also meldeten drei Läufe „nie
auf eine Drossel gewartet" und wurden trotzdem rot. Seither haben die zwei
Proben ihre eigene Middleware (`rate-limit-auth-probe`, 120 je Minute, eigener
Router mit `Path` statt Präfix), `rate-limit-auth` behält seine 30 für die
Mutationen, `drosselzahlen.py` liest **vier** Stellen statt drei und verlangt
vom Vorbau nicht Gleichheit, sondern dass er nicht **enger** ist als das
Backend, und `drossel.mjs` zählt 429 **ohne** Kopfzeilen getrennt und nennt sie
in der Schlusszeile — das ist das Merkmal, an dem die beiden zu unterscheiden
sind.

Seit dem Auftrag **artefakt-aktualisiert-nicht** (29.08.2026, M2)
**aktualisiert das Artefakt**. Die Wurzel dahinter trug zwei Fehler auf einmal:
ein Gerät hat sein **Programm** und seinen **Zustand** im selben Verzeichnis,
jedes Artefakt bringt ein neues mit, und wer nicht weiß, wo der Zustand liegt,
rät. Der Kundenweg riet — ohne `.env` erzeugte `interactive_setup.sh`
bedingungslos neue Geheimnisse, während der feste Projektname
(`arasul-platform`) dieselben Volumes übernahm: alte Datenbank, neues Passwort,
und Geräte-CA, `data/apps`, Flows und Sicherungen blieben im alten Ordner
liegen. Und `deploy.yml` riet auch: es trug `/home/arasul/arasul/arasul-jet`
fest im Workflow, während der Live-Stapel aus `/home/arasul/arasul-<Fassung>`
lief — seit dem Werksreset war der Deploy rot (Lauf 33221221851) und es kam
nichts mehr automatisch auf das Gerät.
Seither wird **gefragt statt geraten**: `scripts/lib/installation.sh` liest, aus
welchem Verzeichnis der Stapel wirklich läuft (Dockers Etikett
`com.docker.compose.project.working_dir`), sonst einen Zeiger unter
`$HOME/.arasul`. `install.sh` übernimmt damit eine vorhandene Installation — der
Zustand **zieht um** statt kopiert zu werden (ein `rename`, die Bind-Mounts der
laufenden Container hängen am Inode), das alte Verzeichnis bekommt
`ABGEGEBEN.txt` und `./arasul` weigert sich dort; `--aktualisierung` baut die
Images, **während der alte Stapel noch läuft**, und schaltet ihn erst danach mit
`down --remove-orphans` ab (`up` hätte `docker-proxy` mit dem alten
`working_dir` stehenlassen, wie am 28.08. geschehen). Wo es zweideutig ist, hält
der Installer an: Volumes ohne auffindbare Installation, oder eine `.env` hier
und ein laufendes Gerät dort. **Was der Zustand ist, sagt die Liste des
Werksresets, rückwärts gelesen** — `scripts/test/zustand.py` hält beide
aneinander. Der Deploy fragt seit demselben Tag dasselbe und arbeitet damit im
selben Verzeichnis (ein Artefakt-Ordner bekommt sein `git init`, beim ersten Mal
werden alle Dienste gebaut, `arasul-release.json` fällt); **zusammengelegt sind
die zwei Wege nicht, und das mit Absicht** — ein Bootstrap je Merge wäre am Orin
ein Tagesgeschäft aus Vollbauten. Gemessen wird in der CI, nicht am Gerät
(`scripts/test/aktualisierung-abnahme.sh`: Artefakt A, Zustand anlegen, Artefakt
B darüber, nachzählen), weil A7 lief; der Lauf am Orin steht noch aus. Zwei
Funde am eigenen Werk sind schon eingearbeitet: das Artefakt bringt
`config/secrets/` selbst mit (`README.md`, `.example/`), also wird Eintrag für
Eintrag umgezogen — und mit den Rechten dieses Ordners kam aus dem Tar 755
statt 700, ein Update hätte die Geheimnisse still lesbar gemacht. Siehe
[`docs/ops/AUSLIEFERUNG.md`](docs/ops/AUSLIEFERUNG.md).

Seit dem Auftrag **tailwind-4-variablenbreiten** (29.08.2026, J31) steht eine
**Variable in einem Utility in runden Klammern**: `w-(--sidebar-breite)`.
Tailwind 3 kannte eine Kurzform und schenkte der eckigen Form ihr `var()`;
Tailwind 4 tut das nicht mehr, und dieselbe Klasse erzeugt seither
`width: --sidebar-breite` — keine Länge, sondern ein Name. Der Browser
verwirft die Deklaration **wortlos**, die Breite fällt auf `auto` zurück, und
ein leerer Platzhalter ist damit null Pixel breit. Im Rahmen des Orin
gemessen: die Seitenleiste lag über ihrem Inhalt, weil ihr Platzhalter die
Spalte nicht mehr freihielt. Betroffen waren `sidebar`, `calendar`
(`--cell-size` in sieben Klassen) und `Suchauswahl` (die Liste war nicht so
breit wie ihr Feld) — drei Dateien der Bibliothek, und über sie die ganze
Shell. Das **Setzen** einer Variablen bleibt, wie es war: `[--cell-size:2rem]`
ist eine Deklaration und keine Kurzform. Die Bibliothek steht auf **3.1.1**,
obwohl kein Baustein dazukommt: eine App auf 3.1.0 bekommt die drei kaputt,
und der Spiegel des Ara-Kits hängt an dieser Zahl. Der Fehler ist deshalb der
gefährlichste, den diese Bibliothek machen kann, weil **nichts** davon rot
wird — keine Übersetzung, kein Test, und auch die Oberflächen-Reihe nicht: sie
misst Farben, Konsole und Rollbreite, aber keine Breiten. Der Wächter steht in
`check-design-system.js`, dessen Bereich schon beide Wurzeln sind, und gehört
zur selben Familie wie die zwei Regeln daneben (der `<style>`-Block ohne
Schicht aus H2, der Rollkasten ohne `position` aus G2): CSS, das dasteht und
nicht gilt. Er liest dafür jetzt auch TSX, nimmt Kommentare aus — sonst
meldete er seine eigene Erklärung — und kennt `--wurzel`, damit
`waechter-selbsttest.sh` ihn an einem Wegwerfbaum messen kann.

Beim Nachmessen am Geraet fiel dazu noch heraus, dass **in einer
Tailwind-Quelle ein Kommentar kein Kommentar ist**: der Scanner liest Text und
kein JavaScript. Der fertige Bau trug nach der Reparatur weiter
`.w-\[--sidebar-breite\]{width:--sidebar-breite}`, obwohl keine Quelle die
Klasse mehr benutzte — sie kam aus dem Satz darueber, dass man sie nicht
benutzen soll. Der Waechter nimmt Kommentare deshalb **nicht** aus; wer die
alte Form ausschreiben will, tut das ausserhalb der beiden Quellwurzeln
(`README.md` der Bibliothek, `scripts/`). Eine tote Regel ist kein Schaden —
aber ein Waechter, der eine Schreibweise verbietet und den Weg offenlaesst, auf
dem sie ins Ergebnis kommt, misst nicht, was er zu messen behauptet.

Der Deploy dieses Auftrags hat gleich noch etwas gefunden, und es war der
Grund, warum die Reparatur zunaechst nicht am Geraet ankam: **die Tabelle des
Deploys war eine Behauptung ueber die Dockerfiles, und sie war falsch**. In
`scripts/deploy/deploy-local.sh` stand `["packages/"]="dashboard-backend"` mit
dem Kommentar „geteilte Schemas" — richtig, solange unter `packages/` nur
`shared-schemas` lag; seit D7 liegt dort das Designsystem, und das uebersetzt
die **Shell** mit. Der Deploy baute also das Backend, liess das Frontend
stehen, meldete Erfolg, und am Geraet lag weiter das alte CSS
(`docker ps`: „dashboard-frontend Up 2 hours"). **Ein Deploy, der zu wenig
baut, ist gruen** — das ist dieselbe Klasse wie ein verworfenes CSS, eine
Stufe spaeter und ohne CI, die es auffangen koennte. Dieselbe Tabelle hatte
acht weitere Loecher derselben Sorte: `packages/shared-schemas` liegt in
**beiden** Apps und baute nur das Backend, `libs/shared-python` liegt in den
**fuenf Python-Diensten** und in keiner der beiden Apps und baute ebenfalls
nur das Backend, und die Wurzeldateien des Workspace
(`package.json`, `package-lock.json`) standen gar nicht darin — ein Merge, der
nur die Sperrdatei bewegt, baute nichts. Ein Pfad nennt jetzt **alle** Dienste,
in deren Image er landet, und `scripts/test/pfadfilter.py` haelt die Tabelle an
den `COPY`-Zeilen fest (Punkt 4) — derselbe Waechter, der seit #454 den
Pfadfilter der CI an denselben Dockerfiles haelt, denn es ist dieselbe Frage
an zwei Stellen. Gegengeprueft: gegen die alte Tabelle meldet er genau diese
neun Befunde.

Und die Reparatur der Breiten hat am Tag darauf (30.08.2026) das **Schaustueck
Seitenleiste** unbrauchbar gemacht, gerade weil sie wirkte: der Platzhalter
hielt seine Spalte wieder frei, und im 20rem-Kasten der Schauseite blieb neben
den 16rem der Leiste weniger frei, als `SidebarInset` fuer seinen eigenen
Inhalt braucht (gemessen 66 px frei gegen 99 px Mindestbreite). **Eine Flaeche
als Flex-Kind schrumpft nicht unter ihren Mindestinhalt, sie schiebt ihn aus
dem Rahmen** — aus „Inhalt" wurde „Inl", und wer die Bibliothek an dieser
Seite lernt, sah einen Baustein ohne seine Wirkung. Die drei eingebetteten
Kaesten stehen jetzt auf 30rem (das Muster `Seitenleiste` **und** das Primitiv
`Sidebar` daneben, dessen Kasten mit 18rem noch enger war); an der Bibliothek
aendert sich nichts, die Fassung bleibt 3.1.1. `schauseite.mjs` hat dafuer
eine **sechste Frage** bekommen: die fuenf davor sagten dazu nichts — die
Stuecke standen da, die Flaeche stimmte, es rollte nicht, die Konsole schwieg,
und Frage 5 aus J31 fragt die **Leiste**, nicht das, was neben ihr steht.
Gefragt wird auch hier keine Zahl, sondern ob der Rahmen um Leiste und Flaeche
abklammert (`scrollWidth` gegen `clientWidth`); eine Mindestbreite waere
geraten, ein abgeschnittenes Wort ist der Schaden selbst.

Seit dem Auftrag **farben-blau-grau-rot** (30.08.2026, M2) **kennt die
Bibliothek nur Blau, Grau und Rot**. `--success` (Gruen) und `--warning`
(Orange) sind aus `theme.css` gestrichen, mit ihnen `--ara-erfolg` und
`--ara-warnung` in `marken.css`, die Diagrammpalette `--color-chart-*`, die
Syntaxfarben und die Ampel-Tripel der Shell. Annahme dahinter: jede weitere
Farbe liest eine App als Freibrief fuer eigene, und das Bild aus Shell und
Apps zerfaellt. **Erfolg ist Blau, eine Warnung ist Grau mit Text, ein Fehler
ist Rot** -- die Varianten `success`/`warning`/`erfolg`/`warnung` an Badge,
Toast, Button und Meldung bleiben als Bedeutung und bekommen diese Farben;
`Chart` zeichnet Blau, Schwarz, Grau. Die Bibliothek steht deshalb auf
**4.0.0**: eine App auf 3.x, die `text-success` schreibt, bekommt dafuer
nichts mehr, und der Spiegel des Kits haengt an der Zahl. Der Waechter dazu ist
`scripts/test/bausteine.py`, Punkt 7: im TSX der Shell kein Hex, kein `rgb()`
und keine Klasse aus Tailwinds Palette; in jedem CSS ausser `theme.css` ein
Hex nur als Token (in `marken.css` nur als Rueckfall); und **jeder** Farbwert
in jedem CSS -- auch in `theme.css` -- wird zu HSL gerechnet und muss Blau,
Rot oder ungesaettigt sein. Gegen `origin/main` vor dem Auftrag meldet er 30
Befunde; `check-design-system.js` steht mit seiner Ratsche auf null, weil auch
der Druckblock jetzt Tokens nimmt.

Seit dem Auftrag **bibliothek-dokumentanzeige** (31.08.2026, M2) **zeigt das
Geraet Dokumente statt sie nur anzunehmen**: das Muster `Dokumentanzeige`
(`packages/marken/src/muster/Dokumentanzeige.tsx`) zeigt PDF und Bilder mit
Seitenblaettern, Zoom, Vollbild, Lade-, Leer- und Fehlerzustand, und die
`Dateiablage` zeigt darunter die gewaehlte Datei als Vorschau (`vorschau`,
abwaehlbar). Es ist das **einzige Muster auf reinem CSS** und geht deshalb als
einziges mit ins Buendel -- eine App ohne Bau zeigt Dokumente genauso wie eine
mit. Drei Entscheidungen tragen das: **pdf.js liegt nicht im Buendel**,
sondern als eigener Brocken (`browser/marken-pdf.js`, im Vite-Bau ein eigener
Chunk) und laedt per `import()` erst mit der ersten PDF-Quelle -- der
Einstieg der Shell blieb gemessen bei 134 kB gzip, Dokumentanzeige und pdf.js
liegen in nachgeladenen Chunks. **Der Worker ist eine Datei gleicher
Herkunft**: pdfjs-dist 6 ist eval-frei, aber Vites Lib-Modus bettet jedes
Asset als data:-URI ein, und einen data:-Worker laesst `script-src 'self'`
nicht zu; die Stuetzdateien (Worker als `.js` -- nginx kennt fuer `.mjs`
keinen JavaScript-MIME-Typ --, WASM fuer JBIG2/JPX aus Scannern,
Standardschriften, CMaps, ICC) liegen deshalb als Ordner `pdf-dateien/` neben
dem uebersetzten JavaScript und werden zur Laufzeit ueber `import.meta.url`
gefunden. **Ein Kopierschritt fuer alle Baue** (`packages/marken/pdf-dateien.mjs`):
das Buendel legt sie nach `browser/pdf-dateien/` (eingecheckt), die Shell nach
`dist/assets/pdf-dateien/`, `marken-beilegen.sh` kopiert seither ganz
`browser/` neben eine App ohne Bau. `marken-paket.py` liest seit diesem
Auftrag auch **dynamische** Importe (sonst fehlte `pdfjs-dist` im Stempel und
ein frisches Projekt fiele beim Bauen) und nennt jede Datei unter `browser/`.
Die Bibliothek steht auf **4.1.0**; das Schaustueck baut sein Probe-PDF beim
Rendern selbst (Helvetica absichtlich nicht eingebettet -- so misst die
Schauseite auch den Weg zu den Standardschriften unter der scharfen CSP).

Seit dem Auftrag **geraet-zeigt-bibliotheksstand** (08.09.2026, M2) **zeigt
die Verwaltung je App die Bibliotheksfassung in der Liste** (Einstellungen →
Apps, Spalte Bibliothek) und warnt, wenn sie aelter ist als die des Geraets
oder fehlt -- ohne abzulehnen. Seit H6 stand die Zahl in der Karte des
Standes, also erst nach dem Klick; dort sieht nur, wer schon etwas sucht, und
ohne Sicht auf die Fassung merkt niemand, dass eine App seit Monaten auf einer
alten Bibliothek steht. Das Kit erzwingt beim Bau, das Geraet zeigt: die
Warnung ist Grau mit Text (30.08.2026), kein Rot und kein Deploy-Verbot.
**Fremde Container ohne Frontend bekommen keine Warnung** -- ein Backend ohne
Oberflaeche braucht keine Bibliothek; ob ein Stand ein Frontend hat, sagt
`dateien.frontend` (`null` ohne), das `GET /api/apps` seit dem Auftrag
app-leiche je Stand traegt. Das Backend vergleicht weiter nicht (H6); die
Logik liegt an einer Stelle (`features/settings/apps/Bibliothek.tsx`), Liste
und Karte lesen sie beide, und `app-admin-bilder.mjs` fotografiert die Spalte
(`bibliothek-liste.png`).

Seit dem Auftrag **lizenz-ohne-schluessel-bleibt-community** (17.09.2026, J32)
**bleibt jedes Geraet ohne gueltige Signatur community**. Bis dahin prueft
`licenseService.js` die Signatur nur, wenn `public_license_key.pem` am Geraet
lag -- und fehlte er, vergab ein Grace-Mode fest `professional` mit
`maxApps -1`, ohne Kryptographie. Ein Geraet ohne diesen Schluessel war dabei
der Normalfall: der Orin trug keinen, das Artefakt lieferte keinen, also
schaltete jede Zeichenkette mit einem Punkt die bezahlte Stufe frei. Seither
gibt es **ein RSA-Schluesselpaar (4096 Bit) fuer Lizenzen**: die oeffentliche
Haelfte liegt als `config/public_license_key.pem` im Repo (Ausnahme von
`*.pem` in `.gitignore`), damit im Artefakt und in jedem Deploy, und
`compose.app.yaml` reicht sie nur lesbar nach
`/arasul/config/public_license_key.pem` -- den Pfad, den der Dienst liest. Die
private Haelfte liegt **nur im macOS-Schluesselbund vom Inhaber** (Konto
`arasul`, Dienst `Arasul Lizenz privat`, als eine Zeile base64 der PEM-Datei),
nie im Repo, nie am Geraet. Der Grace-Mode ist gestrichen: ohne Schluessel
oder mit falscher Signatur antwortet `POST /api/license/activate` mit 400 und
einer Meldung, die den Grund nennt, `GET /api/license/info` bleibt `community`
mit `maxApps 3`. Und **geprueft wird, bevor geschrieben wird**: bis dahin kam
jede Zeichenkette zwischen 10 und 4096 Zeichen roh auf die Platte und wurde
bei Ablehnung wieder geloescht; jetzt hinterlaesst eine abgelehnte Lizenz
nichts, und die gueltige davor bleibt liegen. Der Grace-Mode, der bleibt, ist
ein anderer: eine abgelaufene, aber geprueft echte Lizenz laeuft
`LICENSE_GRACE_PERIOD_DAYS` weiter. Gemessen wird das mit
`scripts/test/lizenz-signatur.js` am echten Dienst in einem Wegwerfordner
(Schluessel fehlt, Signatur falsch, Signatur richtig, dazu der Schluessel im
Repo und die Compose-Ablage), im CI-Job `Backend` und in `run-tests.sh`. Das
Signierwerkzeug ist **nicht** Teil davon (eigene Karte testlizenz-ohne-stripe).

Seit dem Auftrag **testlizenz-ohne-stripe** (23.09.2026, J32) **stellt das
Repo Lizenzen selbst aus**, ohne Stripe und ohne Kauf:
`scripts/util/lizenz-signieren.js` liest den privaten Schluessel aus dem
Schluesselbund in den Speicher (oder ueber STDIN, nie als Argument, nie in
eine Datei), signiert `base64(Nutzlast).base64(RSA-PSS)` und gibt nichts aus,
was nicht gegen `config/public_license_key.pem` besteht. Die Nutzlast darf
**`maxApps`** nennen (ganze Zahl ab 1 oder -1), und die ersetzt die Zahl der
Stufe -- die bezahlten Stufen kannten nur -1, und eine Grenze, die es nicht
gibt, laesst sich nicht von oben messen. Eine unbekannte Stufe faellt nicht
mehr still auf `professional`, sondern wird abgelehnt. `DELETE /api/license`
nimmt die Lizenz wieder vom Geraet (Datei und Cache, danach `community`). Und
die Lizenzdatei **ueberlebt einen Deploy**: sie lag unter
`/arasul/config/license.key` im Dateisystem des Containers (und das Backend
als `node` kam dort nicht einmal hinein), jetzt in `data/lizenz/`, eingehaengt
nach `/arasul/lizenz/`, angelegt von Bootstrap und Deploy. Gemessen am Orin mit
`scripts/test/testlizenz-abnahme.sh`: nur von `community` aus, Testlizenz mit
`belegt + 1` an dieses Geraet gebunden und einen Tag gueltig,
`lizenz-abnahme.sh` von unten und oben, danach entfernt und wieder `community`.
Der Deploy danach hat gezeigt, dass die Datei ueberlebt, die **Bindung aber
nicht**: im Container fehlen machine-id, Device-Tree und CPU-Seriennummer, der
Fingerabdruck fiel auf die MAC des Containers zurueck, und die wuerfelt Docker
bei jedem neuen Container neu -- jede gebundene Lizenz galt nur bis zum
naechsten Update. Seither reicht Compose die machine-id des Hosts nur lesbar
nach `/arasul/host/machine-id`, und der Fingerabdruck haengt an ihr.

Seit dem Auftrag **lizenz-stufen-und-freischaltung** (25.09.2026, J35)
**setzt das Gerät die Stufen durch, zeigt die Lizenz und lässt sich per SSH
freischalten**. Beschluss vom selben Tag: `community` (ohne Lizenz) trägt
**drei Konten und drei Apps**, `professional` ist die bezahlte Stufe ohne
Grenzen, `enterprise` gilt weiter und hat dieselben Rechte. `maxUsers` stand
seit Jahren in `FEATURE_TIERS` und kein Aufruf prüfte es; jetzt zählt
`benutzerService.pruefeKontenGrenze` die **aktiven** Konten (der
Administrator zählt mit, ein stillgelegtes nicht) beim Anlegen **und** beim
Wiederzulassen, unter einer benannten Sperre in derselben Transaktion — zwei
gleichzeitige Klicks kommen nicht beide am letzten Platz vorbei. Die Meldung
zeigt auf **Einstellungen → Lizenz**: Stufe, Konten und Apps je „x von y"
(`nutzung` in `GET /api/license/info`, dieselben Zählungen wie die Riegel),
der Fingerabdruck zum Kopieren und ein Feld zum Einspielen
(`features/settings/LizenzSettings.tsx`). Eine Lizenz darf `maxUsers` wie
`maxApps` selbst nennen (`lizenz-signieren.js --max-konten`). Für den Weg
**ohne Passwort des Kunden** gibt es `scripts/util/lizenz-geraet.sh
fingerabdruck | status | einspielen | entfernen` — ein Vertrag mit dem Ara-Kit, genau eine
Zeile JSON je Aufruf, derselbe Dienst im Backend-Container
(`src/cli/lizenz.js`, Logger still, sonst stünde vor dem JSON eine Logzeile).
Weil dort ein **zweiter Prozess** die Datei schreibt, hängt der Cache des
Lizenzdienstes jetzt an Änderungszeit und Größe der Datei statt an fünf
Minuten allein — sonst hätte das Backend die neue Stufe erst nach fünf Minuten
gesehen. Und die **systemd-Einheiten** zeigen auf das Gerät, das sie
starten: am Orin endete `arasul-platform.service` in 203/EXEC, obwohl das
Skript dalag (`ProtectHome=yes` versteckt `/home`), und Deadman-Switch und
Watchdog zeigten auf `/opt/arasul`. `scripts/system/einheiten-installieren.sh`
schreibt alle fünf aus den Vorlagen (`ProtectHome=read-only` unter `/home`),
gerufen von `install.sh` (nur die Plattform, vor dem Bootstrap), vom
Bootstrap (alle, nach dem Rauchtest) und vom Deploy (alle, damit ein
Bestandsgerät heilt); `ordered-startup.sh` fragt Compose nach dem Container
statt nach `arasul-platform-<dienst>-1` und schreibt sein Log in den
Fassungsordner, der Deadman-Switch fragt den Docker-Healthcheck des Agenten
statt eines Ports, den der Host nicht hat. Wächter:
`scripts/test/systemd-einheiten.sh`.

Seit dem Auftrag **apps-halten-daten-und-vier-augen** (25.09.2026, J35)
**sagt der Kontrakt, was eine App behaelt, und niemand gibt seinen eigenen
Vorschlag frei**. Das Kit behauptete beides: eine SQLite-Datei ueberlebe das
naechste Einspielen nicht, und eine eigene Datenbank komme mit. Beides stimmt,
es sind zwei Orte -- der Kontrakt nennt sie jetzt unter `daten` (dauerhaft ist
nur `umgebung.datenbank`, je Stand; das Dateisystem des Containers samt
anonymer Volumes faellt bei jedem Einspielen). Die Daten **einer** App kommen
ueber `POST /api/backup/wiederherstellung/app/:id` aus der Sicherung zurueck,
auch nach dem Entfernen, ohne den Rest des Geraets anzufassen
(`wiederherstellen.sh --app-datenbank`). Dabei fiel ein Fehler aus H7 auf: der
Weg zurueck spielte die mit `--no-owner` gezogenen Abzuege als `arasul` ein,
und danach gehoerte keine Tabelle mehr der Rolle der App -- jetzt mit
`SET ROLE`. Und eine **Freigabe kann den Kreis enger ziehen** (Migration 185):
die App nennt beim Start eines Laufs `einreicher` (aus `X-Arasul-User`) und
`freigabe` -- `ohne_einreicher` (vier Augen) und/oder `entscheider` als Rolle
`admin` oder Liste von Konten, immer innerhalb von `app_members`. Wer nicht im
Kreis steht, sieht die Anfrage nicht und bekommt 403; ein leerer Kreis ist ein
400 beim Start. Die Regel setzt die App, nicht das Modell und nicht die
Flow-Datei. Der Kontrakt bleibt bei **6** (additiv, und eine 7 hielte das Kit
an); er nennt beides unter `freigaben`. Abnahme:
`scripts/test/daten-vier-augen-abnahme.sh` mit der Proben-App
`tests/probe-daten/`.

Seit dem Auftrag **installation-bringt-das-modell** (25.09.2026, J35) **hat
ein Gerät nach der Installation ein antwortendes Modell, ohne Handarbeit**.
Bis dahin gab der Bootstrap nur einen Hinweis aus, und der Healthcheck von
`llm-service` hielt ein Gerät ohne Modell für krank: die Selbstheilung startete
den Dienst alle fünf Minuten neu, mitten im Download, und jeder weitere Pull
endete mit EOF. Seither ist **eine leere Modellliste gesund**, und der
Bootstrap holt `LLM_MODEL` **im Hintergrund** (`scripts/util/modell-holen.sh`,
`logs/modell-holen.log`, von Hand `./arasul modell`) — unter dem
Wartungsfenster, mit Wiederholung und danach mit **Digest-Prüfung**. Das
Standardmodell kommt dafür aus der **Ollama-Bibliothek**
(`qwen3.8:27b-q4_K_M`, Migration 186) statt von Hugging Face, das sein
Manifest beim Abruf erzeugt und am 25.09.2026 für den config-Blob 404 lieferte;
`config/modelle/kurzliste.json` trägt je Modell den `digest`, und
`scripts/test/modell-digest.py` fragt die Registry vor jedem Release. Die
**Härtung** läuft mit `sudo -n` oder sagt, warum nicht
(`scripts/security/haerten.sh`), und ein **geänderter SSH-Port** steht als
Warnung, als `ARASUL_SSH_PORT=` und in der Erstausgabe — das Kit klopft sonst
auf 22. `setup-mdns.sh` **benennt das System nicht mehr um**: der DHCP-Name
geht über NetworkManager, `.local` über Avahi. Dazu vier kleine: das
Lizenzende 9999-12-31 stand als „1.1.10000" da (Ortszeit), `/api/auth/me`
meldete nach dem Passwortwechsel noch eine Minute „Wechsel nötig" (Cache in
`requireAuth`), Sicherung und Rückspielen zeigten vor jeder Zeile das
Längenbyte des Docker-Stroms (`utils/dockerAusgabe.js`), und
`lizenz-geraet.sh` kennt `entfernen`. Wächter:
`scripts/test/installation-haertet-und-holt.sh`.

Seit dem Auftrag **firmenordner-rechte-im-frontend** (22.09.2026, J33) **verwaltet
der Administrator den Firmenordner in der Oberflaeche**, und der Firmenordner hat
eine **Wurzel**. Einstellungen → Firmenordner (`features/settings/FirmenordnerSettings.tsx`
plus `firmenordner/`): der Ordnerbaum mit Kennung, Name und Art, Anlegen und
Wegwerfen ueber die Wege aus PR 765 (Kennung abtippen wie beim Kit), die
Rechte-Matrix Menschen mal Ordner mit einer Stufe je Zelle -- keine, lesen,
schreiben --, vererbt von Ebene 1 auf 2 und dort nur mehr; weniger weist das
Backend mit 409 ab, und der Satz mit dem Ausweg steht ueber der Matrix. Ein
Ordner am Geraet hat keine Rechtespalte. Neu am Backend die **Wurzel**
(Migration 184, `art = 'wurzel'`, Ebene 0, genau eine je Geraet): das Zielbild
hat ueber den zwei Ebenen ein `firma/`, in dem die Regeln liegen, und im
Dateidienst gibt es ueber einem Raum nichts -- also ist sie ein eigener Raum,
den das CLI der Wurzel oben in den lokalen Baum legt. **Wer sie liest, steht in
keiner Rechte-Zeile**: jeder aktive Mensch liest, jeder Administrator schreibt,
das folgt aus `admin_users.role` und wird im Dienst als Einladung je Mensch
gehalten (`spiegleWurzelMitglieder`, beim Anlegen, beim Spiegeln eines
Menschen, bei jedem Abgleich; gemessen ueber WebDAV: PUT eines Mitarbeiters
403, eines Administrators 201). Sie faellt zuletzt, solange ein anderer Ordner
besteht. `GET /api/firmenordner` fuehrt sie zuerst, mit `pfad` leer und `art`
an jedem Eintrag. Dazu **`sicht.md`** (Regel 3 der sieben Regeln): `GET
/api/firmenordner/sicht` erzeugt je Mensch aus seinen Rechten und Freigaben
eine Seite -- seine Ordner mit Stufe, seine Apps mit Verweis auf
`apps/<id>/APP.md`, die Orte aus `.claude/places.json` der Wurzel --, mit
Ausweis wie die vierte Route, und sie nennt nichts, was er nicht hat. Und die
**Uebersicht je Ordner** (`GET .../ordner/:id/aenderungen`) liest, wer zuletzt
wann etwas geaendert hat, aus dem Protokoll des Dienstes
(`org.libregraph/activities`): auf der Platte gehoert jede Datei dem Konto des
Geraets, und ein `PROPFIND` nennt nur den Eigentuemer des Raums, nie den, der
geschrieben hat (22.09.2026 am Orin gemessen). Der Mitarbeiter sieht seine
Ordner unter **Mein Firmenordner** im Benutzermenue, neben seinen Ausweisen.
Abnahme: `scripts/test/firmenordner-abnahme.sh`, seither mit Wurzel, `sicht.md`
und dem Klick im Browser (`scripts/test/firmenordner-bilder.mjs`); Abschnitt 8
wartet, bis der Suchindex steht, statt ihn zu frueh zu messen.

Seit dem Auftrag **firmenordner-nach-neustart-und-admin** (26.09.2026, J33)
**kommt der Firmenordner nach einem Neustart wieder, und der Mensch `admin`
kommt hinein**. `ordered-startup.sh` hat eine fuenfte Phase, die keine Liste
ist: was `docker compose config --services` mit den gesetzten
`COMPOSE_PROFILES` kennt und keine Phase nennt, wird danach gestartet — bis
dahin nahm `ExecStop` (`docker compose down`) den Dateidienst bei jedem
Herunterfahren weg, und niemand legte ihn wieder an
(`scripts/test/systemd-einheiten.sh` Punkt 6, mit einem falschen `docker`).
Und OpenCloud nennt seinen Administrator fest `admin`, genau wie der Installer
den ersten Menschen: der kam mit 409 nicht in den Dienst. Das Backend benennt
den **Dienst-Administrator** beim ersten 401 ueber die Graph-API in
`arasul-dienst` um (`ordnerdienst.umbenennenWennNoetig`, am Orin an einem
Wegwerf-Container gemessen, Rolle haengt an der Kennung), frisches und
bestehendes Geraet auf demselben Weg; `FIRMENORDNER_ADMIN` ist weg, und am
Geraet kann niemand `arasul-dienst` heissen. Dazu spiegelt die **Anmeldung**
ein Passwort, das im Dienst noch fehlt (`spiegleBeiAnmeldung`) — ein Mensch,
den es vor dem Firmenordner gab, kommt damit nach seiner naechsten Anmeldung
hinein statt erst nach einem Passwortwechsel.

Seit dem Auftrag **apps-starten-nach-der-datenbank** (26.09.2026, J35)
**startet eine App nach einem Neustart erst mit ihrer Datenbank, und eine App
ohne Datenbank ist krank**. Docker startet die App-Container
(`unless-stopped`) selbst, Postgres legt erst `ordered-startup.sh` an — am Orin
kam `belege-live` 40 s vor `postgres-db` hoch, und die App `belege` lief ohne
Datenbank weiter und meldete gesund. Das Backend startet deshalb nach
`heileAlle` jeden laufenden App-Container neu, der vor
`pg_postmaster_start_time()` gestartet ist, und fragt jede Minute wieder
(`appDatenbank.appsNachDerDatenbank`); ein Deploy des Backends fasst keine App
an. Und `standZustand` fragt `pg_database`: fehlt die eingetragene Datenbank
eines Standes, ist er nicht `lieferbar`, auch bei `healthy` — ob der
Healthcheck einer App ihre Datenbank prüft, ist Sache des Kits.

Seit dem Auftrag **marken-liste-auswahl-und-kontrast** (26.09.2026, J35)
**steht die Bibliothek auf 5.0.0**, mit vier Befunden aus dem Audit des
Kit-Gerüsts, die nur sie lösen kann. `Datenliste` nimmt `gewaehlt` (die Zeile
trägt `aria-selected`, `data-state="selected"`, Hintergrund und eine Linie am
Anfang; unter 900 px die Karte `aria-current`), und die ganze Zeile ist per
Tastatur erreichbar (Tab, Enter, Leertaste — ein Knopf in der Zelle behält
seine Taste). Eine `Spalte` nimmt `kuerzen` (Ellipse, voller Text im `title`,
die Spalte nimmt nur den Rest) und `breite`. Die Farben des hellen Themas
halten **4,5:1**: `--primary` `#1e6aa4`, `--destructive` `#c42020` (im Dunkeln
bleibt `#ef4444`), `--muted-foreground` `#666666`; `marken.py` rechnet das als
Punkt 9 nach, und die abgeleiteten Wische der Shell in `index.css` ziehen mit.
Und **`Chart`, `Sparkline` und `SERIENFARBEN` stehen nicht mehr im
Sammelexport**, sondern unter `@marken/diagramm`: `recharts` hat Seiteneffekte
beim Laden, und ohne `sideEffects`-Angabe (die Bibliothek hat keine
`package.json`, Regel 7) behielt eine App aus dem Gerüst es auch ohne ein
Diagramm — gemessen **690 kB roh / 210 kB gzip** im Einstieg vorher,
**410 kB / 127 kB** danach. Das ist der Bruch hinter der neuen Hauptzahl; eine
App mit Bau braucht `@marken/*` in ihrer `tsconfig.json`. Das Kit zieht mit
`marken.mjs --sync` nach (eigene Karte dort).

Seit dem Auftrag **freigabe-sagt-wer-entscheidet** (26.09.2026, J35) **sehen
beide Seiten einer Freigabe, wer dran ist**. `GET /flows/runs/:id` nennt unter
`freigabe` Einreicher, Regel, den **Kreis** (die Konten, die jetzt entscheiden
koennen), den Ort und einen fertigen `satz` — eine App muss die Regel nicht
selbst in Worte fassen; der Kontrakt bleibt bei 6 (`freigaben.lauf`,
additiv). Die Freigabekarte traegt den Namen der App statt ihrer Kennung, den
Einreicher, „wartet seit" und vier Augen als Satz; leer steht auf der
Uebersicht **eine** leise Zeile statt nichts, und darunter sieht der
Einreicher unter `GET /api/freigabe-anfragen/eingereicht`, bei wem sein
Vorgang liegt. `/apps/<id>/` ohne Recht ist fuer einen Browser eine Seite im
Stil des Geraets mit einem Satz und dem Weg zur Uebersicht
(`apps/dashboard-backend/src/services/app/appSperrseite.js`, `fetch` und `curl` bekommen weiter JSON);
gesperrte Einstellungen nennen den Administrator. Und **neben einer App
gehoeren dem Mitarbeiter die Spalten nicht**: Sidebar und Notizen starten zu,
solange eine App vorn steht (`spaltenNebenAppZu`, nicht persistiert) — am Orin
bekam der Rahmen bei 1440 px sonst 778 px (App in schmaler Form) oder 1052 px
(ihr Inhalt 100 px ueber dem Rand, weil die Datenliste das Fenster misst und
nicht den Platz neben der Seitenleiste der App). Abnahme:
`scripts/test/freigabe-wer-entscheidet-abnahme.sh` mit `tests/probe-freigabe`.

Seit dem Auftrag **oberflaeche-am-handy-und-in-kundensprache** (26.09.2026,
J35) **erreicht der Administrator am Handy jeden Einstellungsbereich, und die
Oberfläche spricht die Sprache einer Kanzlei**. Unter 900 px gab es die
Bereiche nur in der Sidebar, und die gibt es dort nicht; das Hamburger-Menü
führt jetzt `SETTINGS_SECTIONS` selbst, ein Tipp je Bereich (Test je Bereich
in `SchmalMenue.test.tsx`). Die Sprache hat **eine Begriffsliste**
(`apps/dashboard-frontend/src/begriffe.ts`: Sicherung, Wiederherstellungstest,
Mitarbeiter, Fassung, Test und Live, Warnungen, Dienste, Protokoll, …), die
unter Einstellungen → Allgemein auch sichtbar steht, und **zwei Wächter**:
`src/__tests__/begriffe.test.ts` liest jeden sichtbaren Text der Shell und der
Bibliothek (JSX-Text, Zeichenketten mit Leerzeichen oder an lesbaren Stellen)
auf die verdrängten Wörter und auf ae/oe/ue; `__tests__/unit/kundensprache.test.js`
liest jede Meldung eines Fehlers aus `utils/errors.js` und jeden `grund`,
`mangel`, `zweck`, `hinweis`, `satz` im Backend auf Pfade, Befehle und API-Wege
(die stehen im Log) und auf ae/oe/ue, ausgenommen die Schnittstelle des Kits.
Die **Dienste haben deutsche Namen** aus einer Tabelle
(`utils/dienstNamen.js`; `anzeige` in `GET /api/services/all`,
`dienst_anzeige` je Selbstheilungs-Ereignis, die Sätze von `/api/ops/overview`).
**JetPack, Bau und Versionskennung** stehen zugeklappt unter „Technische
Angaben"; vorn steht eine datierte Fassung als „Stand 26.09.2026"
(`fassungLesbar`, gleiche Regel im Backend). **Zahlen gehen über de-DE**
(`formatZahl`, Laufzeit „2 Tage, 5 Stunden", Größen aus dem Sicherungsbericht);
die Bibliothek stand dafür auf **5.0.1** (Diagramm-Tooltip, Größe unter der
`Dateiablage`). Der **Firmenordner** zeigt leer drei nummerierte Schritte und
„Jetzt nachholen" nur, wenn etwas offen ist; Checkbox, Radio und Schalter
bekommen am Handy keine 44-px-Mindestmaße mehr (sie wurden oval). Bilder bei
390 und 1440 px: `docs/plans/audits/2026-09-26-oberflaeche-kundensprache/`.

Seit dem Auftrag **flows-im-ki-protokoll-und-auslesen-408** (26.09.2026, J35)
**steht jeder Modellschritt eines Flows im KI-Protokoll, und ein Auslesen, das
länger braucht, geht der App nicht verloren**. Die App-Bau-Probe desselben
Tages fand beides: nach einer Freigabe schrieb ein Flow einen Satz mit dem
Modell, und in `ki_aufrufe` standen nur die Auslesungen; bei sechs
gleichzeitigen Auslesungen bekam ein Foto nach 60 s ein 408, und das Gerät
hatte es zehn Sekunden später fertig. Erstens geht jede Runde der Flow-Schleife
über `kiProtokoll.flowSchritt` (`toolLoop.modellFragen`): App, Stand, der
**Einreicher** aus dem Start des Laufs, Modell, Dauer und `lauf_id`
(Migration 189), Weg `flows/<name>`. Zweitens war die Ursache nicht die
Warteschlange, sondern TIMEOUT-001 in `index.js`: 60 s für alles außer
`/api/llm/`, auch für die äußeren Wege, die bis 600 s versprechen. Die Frist
steht jetzt je Pfad in `utils/anfrageFrist.js` (äußere Wege: 31 min, das
längste Warten plus eine Minute), und die **Route antwortet selbst**: rechnet
der Auftrag nach `timeout_seconds` noch, kommt **202** mit `job_id` und
`abholen` statt 500 — bei `document/extract-structured` der neue Weg
`GET document/extract-structured/:jobId` (an App und Stand gebunden über
`ki_aufrufe`, eine Stunde abholbar), bei `llm/chat` und `document/analyze`
`llm/job/:jobId`. Der Kontrakt nennt es unter `warten` und
`auslesen.laeuft`/`abgeholt`, Version bleibt 6. Abnahme:
`scripts/test/auslesen-und-flows-abnahme.sh` mit `tests/probe-auslesen`.

Seit dem Auftrag **marken-misst-den-behaelter** (26.09.2026, J35) **richtet
sich die Bibliothek nach dem Behälter, nicht nach dem Fenster** (5.1.0). Eine
App im Rahmen teilt ihr Fenster noch einmal mit der eigenen Seitenleiste: am
Orin war der Rahmen bei 1440 px 1052 px breit, die `Datenliste` zeigte ihre
Tabelle, und neben der Leiste standen 100 px über dem Rand. Neu ist
`useSchmalerBehaelter` (ResizeObserver am eigenen Kasten, ohne Maß gilt das
Fenster; auch im Bündel); die `Datenliste` misst damit sich selbst und zeigt
unter `LISTE_SCHMAL_AB_PX` (640 px **ihres Kastens**) Karten, darüber auch
dann, wenn ihre Tabelle nicht in den Kasten passt (sonst sähe die Spalten
rechts nur, wer im Rollkasten seitlich rollt) — die 900 px
bleiben die Schwelle der Shell und der `Sidebar`, denn die fragen, ob Spalten
ins **Fenster** passen, und im iframe ist das Fenster der Rahmen.
`SidebarInset` trägt `min-w-0`: ohne das wuchs die Fläche als Flex-Kind mit
ihrem Inhalt, und der Rollkasten der Tabelle kam nie zum Zug. Und der Kopf der
`Karte` bricht um (Titel mit Grundbreite 12rem, Hinweis darunter mit Umbruch)
statt mit einem langen Hinweis die Seite bei 390 px auf 501 px zu schieben.
Abnahme: `scripts/test/behaelter-abnahme.sh` baut eine App aus der
**Kit-Vorlage** mit dem Spiegel dieses Stands (und mit `ARASUL_VORHER` eine
zweite aus dem Stand davor), spielt sie ein und misst im Rahmen bei 900, 1000
und 1150 px, mit und ohne Notizspalte (`behaelter-bilder.mjs`); danach ist
alles wieder weg. Das Kit zieht mit `marken.mjs --sync` nach.

Seit dem Auftrag **modelle-frei-herunterladbar** (30.09.2026, J4) ist der
Katalog **wieder offen, aber gekennzeichnet**: `POST /api/models/download`
nimmt jede Kennung aus der Ollama-Bibliothek und von Hugging Face, das Gerät
liest vorher die Größe aus dem Manifest der Registry, hält sie gegen das
Speicherbudget (`RAM_LIMIT_LLM`) und weist mit Grund ab
(`apps/dashboard-backend/src/services/llm/freiesModell.js`). Die Kurzliste bleibt als **gemessen**
markiert, alles andere steht mit `jetson_tested = false` als **ungemessen**
im Katalog (Migration 190, `frei_geladen`; die Zeile geht mit dem Modell).
Das kehrt die Entscheidung vom 27.08.2026 für den Katalog um, nicht für die
Vorgabe: der Standard der Flows bleibt ein gemessenes Modell. Ein Digest liegt
für ein frei gewähltes Modell nicht vorab fest; `digest_vorab: false` sagt es,
statt die Prüfung still abzuschalten. Für das Kit gibt es den Weg ohne Sitzung:
`scripts/util/modell-geraet.sh laden|liste|entfernen` (eine Zeile JSON,
derselbe Dienst wie die Schnittstelle).

Seit dem Auftrag **papierkorb-und-adresse-des-firmenordners** (27.09.2026,
J34) **leert der Administrator den Papierkorb eines Ordners selbst, und das
Gerät nennt eine Adresse, die auch im LAN auflöst**. Im Dateidienst ist er nur
Bearbeiter und bekam auf den Papierkorb `403` (Generalprobe: 116 Einträge,
darunter Kopien von Schlüsseln, nur über das Dienstkonto zu entfernen); jetzt
tut es das Konto des Geräts für ihn über `…/ordner/:id/papierkorb` (lesen,
leeren, einen zurückholen per `MOVE` ohne Überschreiben, einen entfernen), je
Hauptordner und Bereich, mit Audit-Eintrag und einer Rückfrage in der
Oberfläche (Spalte **Papierkorb** im Ordnerbaum, `PapierkorbDialog.tsx`).
Nach dem Leeren wird nachgefragt, nicht dem `204` geglaubt. Und
`https://arasul:8443` löste am Mac nur über Tailscale auf: `adresse` in
`GET /api/firmenordner` folgt jetzt dem Namen, unter dem der Aufrufer das
Gerät erreicht (nur Namen aus dem Zertifikat), und `adressen` nennt daneben
die eingestellte und `<netzname>.local` — alle antworten auf 8443 mit `207`.

Seit dem Auftrag **login-unter-jeder-adresse** (27.09.2026, J34) **meldet
man sich unter jeder Adresse an, die das Gerät nennt, und ein technischer
Fehler heißt nie „gesperrt"**. Unter `https://arasul` war jede Anmeldung ein
403: die CORS-Regel (`utils/corsOrigin.js`) kannte RFC 1918, `*.local` und
Tailscale, aber nicht den **nackten Netznamen** (`MDNS_NAME`) — jetzt genau
diesen, exakt verglichen. Und die Anmeldeseite las **jeden** 403 als Sperre;
das Backend nennt seither engere Codes (`ACCOUNT_LOCKED`, `ACCOUNT_DISABLED`,
`ORIGIN_NOT_ALLOWED`, ein optionaler zweiter Wert an `ForbiddenError`), die
Seite unterscheidet danach (`features/system/anmeldeFehler.ts`): „gesperrt"
nur nach `ACCOUNT_LOCKED`, jeder technische Grund sagt, dass mit dem Konto
alles in Ordnung ist, und eine hängende Anmeldung endet nach 30 s mit einem
Satz statt nie. Abnahme: `scripts/test/login-adressen-abnahme.sh` (drei
Adressen mal 390 und 1440 px, fremde Herkunft, fünf technische Fehler im
Browser, eine wirkliche Sperre an einem Wegwerf-Konto); jedes Bild geht durch
`fotografieren`, das Passwortfelder leert und das Bild sonst verweigert.

Seit dem Auftrag **bereich-quote-sichtbar** (28.09.2026, J33) **ist die
Größengrenze eines Bereichs sichtbar, einstellbar und warnt vorher**. Jeder
Raum des Firmenordners hatte still die 1 GB des Dienstes, und ein Abgleich des
Kits scheiterte mit „exceeds the quota for the folder". Neue Bereiche bekommen
seither **100 GB** vom Backend (Begründung in `docs/features/FIRMENORDNER.md`:
die Grenze schützt das Gerät, nicht den Ordner), bestehende behalten ihre.
Einstellungen → Firmenordner zeigt je Hauptordner und Bereich die Spalte
**Platz** (belegt, Grenze, fast voll ab 90 % oder unter 10 GB frei auf der
Platte) und stellt die Grenze ein oder nimmt sie weg
(`PUT /api/firmenordner/ordner/:id/grenze`, `GET /platz`);
`GET /api/firmenordner` nennt `platz` je Ordner für das Kit, und
`GET /api/firmenordner/passt?pfad=&bytes=` weist vorab mit
`409 GRENZE_ERREICHT` und einem Satz ab. Der Ordnerbaum misst seinen Kasten
(`useSchmalerBehaelter`, 820 px) statt des Fensters und rollt bei 1024 px mit
offener Notizspalte nicht mehr seitlich. Abnahme:
`scripts/test/bereich-quote-abnahme.sh`.

Seit dem Auftrag **spark-minimalpfad-ohne-geraet** (01.10.2026, J4) **nimmt
ein DGX Spark bei der Installation seinen eigenen Zweig**, ohne dass am Orin
etwas anders baut. Nach Beschluss R1 fährt er **Ollama**, nicht vllm.
`detect-platform.sh` erkennt ihn an arm64 ohne Tegra-Marker und `GB10` in
nvidia-smi (noch vor dem Device-Tree, `ist_dgx_spark`) und schreibt die
`.env` aus `config/platforms/dgx-spark.json` (`spark_konfiguration`, jetzt
`engine: ollama`, weiter `verification: follow-up`). Darin steht
`GPU_DOCKERFILE=Dockerfile.spark`: `llm-service` baut dann auf dem
offiziellen arm64-Abbild von Ollama (an der Quelle geprüft: Runner
`cuda_v13`, CUDA 13.0, bis `121-virtual`), `embedding-service` auf
`python:3.11-slim` mit torch für CUDA 13 statt `dustynv/l4t-pytorch` — er wird
nicht abgeschaltet, weil `/v1/embeddings` ihn braucht. `LD_LIBRARY_PATH` ist
`OLLAMA_LD_LIBRARY_PATH` mit dem alten JetPack-Pfad als Vorgabe;
`NV_TEGRA_RELEASE=/dev/null`, sonst legte Docker die Datei als Ordner an.
`utils/hardware.js` hält Spark und Thor auseinander (beide 20 Kerne und
128 GB: Cortex-X925/A725 in `/proc/cpuinfo` oder `JETSON_PROFILE`) und liest
die GPU über nvidia-smi, im Container beim `llm-service`
(`GET :11436/api/gpu`). Die CI baut beide Spark-Abbilder nativ auf
`ubuntu-24.04-arm` für `linux/arm64`, prüft Runner und torch-Architekturen,
und fährt jetzt auch die BATS-Tests der Erkennung; `scripts/test/spark-zweig.py`
hält Compose-Vorgaben und Basen fest. Was erst am Gerät messbar ist, steht in
[`docs/features/PLATFORM_COMPATIBILITY.md`](docs/features/PLATFORM_COMPATIBILITY.md).

Seit dem Auftrag **mitarbeiter-ohne-technik-und-freigaben** (02.10.2026, J36)
**sieht ein Mitarbeiter keine Technik, und eine Freigabe steht in der App, in
der sie entsteht.** Die Statusleiste zeigt ihm weder Fassung noch
Verbindungspunkt noch Downloads noch die Zahl der Freigaben; ist das Gerät
nicht erreichbar, steht dort genau ein Satz („Das Gerät antwortet gerade
nicht."). Die Startseite hat für ihn keine Freigabenliste und keine Fassung an
der Kachel, höchstens eine Zahl wartender Freigaben an der App; der
Administrator sieht weiter alles (`Startseite` in `TabContent.tsx`). Kein
Toast nennt einen HTTP-Code oder englischen Backend-Text
(`utils/fehlertext.ts`, in `useApi` und an den zwei Stellen, die `Error.message`
selbst zeigten). Die Bibliothek bekommt das Muster **`Freigabe`** (5.2.0):
Liste, Einzelansicht, Bestätigen, Ablehnen mit Pflichtgrund, wer entschied,
Frist; `OffeneFreigaben` der Shell ist daraus gebaut, das Paket
(`marken-paket.py`) nimmt es mit. Der Freigabedienst im Backend bleibt, nur
`freigabe.wo` und der Satz sagen jetzt „in der App, in der die Freigabe
entstanden ist" statt „auf der Übersicht". Abnahme:
`scripts/test/freigabe-wer-entscheidet-abnahme.sh` — die Proben-App
`tests/probe-freigabe` ist jetzt eine App **mit Bau** (`quelle/`) und bindet den
Baustein ein; gemessen am Orin 26 von 26 (Browser 28 von 28) mit
Bildern je Rolle unter `docs/plans/audits/2026-10-02-freigabe-wer-entscheidet/`,
die Oberflächen-Reihe 99 von 99. Die Karte zu K24 baut den Baustein danach in
jede App mit Freigaben ein.

Seit dem Auftrag **sicherung-auf-ssd-mit-code** (02.10.2026, J37) **trägt die
Sicherung einen Kunden: SSD einstecken, verschlüsselt gesichert, im Frontend
zurückgeholt, und ein Werksreset macht dank Code keine Sicherung unlesbar.**
Anlass war die Sicherung des Inhabers der Belege-App auf den Mac, die vom 26.09. bis
01.10.2026 still ausfiel (146 Ausfälle), weil die Neuinstallation einen neuen
Schlüssel erzeugte. Die offene Frage, ob `*_latest` auf Klartext zeigt, ist
beantwortet: am Orin zeigt es auf die verschlüsselte Datei (`Salted__`),
`encrypt_file` schreibt unter demselben Namen zurück; Klartext wäre nur bei
fehlgeschlagener Verschlüsselung auf den Stick gekommen, und genau das schließt
`backup.sh` jetzt aus (Kopfprüfung vor und nach dem Kopieren, Nachzählung auf
gzip-/tar-Köpfe, bei `BACKUP_ENCRYPT=false` wird nichts kopiert).

Die Erkennung läuft ohne Handgriff: `config/udev/99-arasul-sicherung.rules`
(nur USB, nur mit Dateisystem, nie die Systemplatte) startet
`arasul-sicherung@<gerät>.service`, `scripts/system/sicherung-datentraeger.sh`
hängt unter `/mnt/arasul-sicherung` ein und schreibt `zustand.json`; Compose
reicht den Ordner mit `rslave` weiter, weil der Stick nach dem Start der
Container kommt. Auf dem Stick liegt je Tag `arasul-sicherung/<JJJJMMTT>/` mit
`MANIFEST.json`. Der Wiederherstellungscode **ist** der Sicherungsschlüssel in
Vierergruppen (Erstausgabe, `./install.sh --wiederherstellungscode`,
`factory-reset.sh` fragt vor dem Löschen); passt der Schlüssel nicht zur letzten
Sicherung, steht das in Sicherung.tsx und der Admin bekommt eine Mitteilung.
Sicherung.tsx zeigt Name und freien Platz, holt eine App (Daten und Paket) und
das ganze Gerät zurück, je mit doppelter Bestätigung und stehendem Bericht.

Gemessen: Wegwerf-Container am Orin (`sicherung-wegwerf-abnahme.sh`) **43 von
43**, darunter das ganze Gerät vom Stick auf einem leeren Gerät mit neuem
Schlüssel (ohne Code scheitert es sauber, mit Code kommt alles Byte für Byte);
Offline-Test `sicherung-wege.sh` 45 von 45; die Abnahme am laufenden Orin als
`probe-admin` mit einer Probe-App (`sicherung-ssd-abnahme.sh`, Datenträger als
tmpfs) **31 von 31** mit Browser (14) und Bildern unter
`docs/plans/audits/2026-10-02-sicherung-j37/`. **Offen:** die Erkennung durch
udev mit einem Abbild per `losetup` (`ARASUL_STICK=schleife`) und der Test mit
einer echten SSD — der Hook `block-destructive.sh` sperrt `mkfs.*`, und das
wurde nicht umgangen.

Seit dem Auftrag **ausgang-netz-und-eigene-datenbank** (02.10.2026, J38, erste
Karte) **laufen Apps in einem eigenen Netz ohne Internet und erreichen nur ihre
eigene Datenbank und die Plattform-API.** Vorher lagen App-Container im selben
Netz wie Postgres, Ollama und das Backend, und die Plattform-Datenbank
`arasul_db` war für jede App-Rolle offen (`REVOKE CONNECT … FROM PUBLIC` galt nur
für die Datenbanken der Apps). Jetzt: Netz `arasul-apps` (`internal`,
`172.30.1.0/26`), darin App-Container, `postgres-db`, `dashboard-backend` und
`reverse-proxy`; `config/postgres/pg_hba.conf` lässt eine Rolle `arasul_app_*`
nur in die Datenbank mit ihrem Namen (`samerole`), nach dem Rollennamen und
nicht nach der Adresse, weil Postgres in zwei Netzen hängt. Bestehende Apps
zieht `appContainer.zieheUm` beim Start des Backends um (gleiche Umgebung,
Etikett `traefik.docker.network` neu, bei Fehlschlag läuft der alte weiter);
Rollen und Datenbanken bleiben unberührt. Der Rückweg ist `APP_NETZ` auf das
alte Netz, derselbe Umzug in die andere Richtung. `app.json` kennt
`verbindungen` (Hostnamen, nur Forderung), Kontrakt **7** mit Abschnitt `netz`;
das Kit muss `KIT_CONTRACT_VERSIONS` auf 7 heben.

Gemessen vor dem Merge am Orin in Wegwerf-Containern (echtes Postgres im
internen Netz, `zieheUm` hin, zurück und im Fehlerfall gegen den echten Docker
mit eigenem Etikett) und nach dem Deploy am laufenden Gerät mit
`scripts/test/app-netz-abnahme.sh` als `probe-admin`: **22 von 22**. Aus einem
App-Container: eigene Datenbank ja; fremde App-Datenbank und `arasul_db` mit
„pg_hba.conf rejects" verweigert; Plattform-API und Traefik ja; `1.1.1.1:443`
`ENETUNREACH`, Namensauflösung ins Internet läuft in die Zeitüberschreitung.
Alle sechs App-Container (`belege`, `abschluss` und die Probe zu `belege`, je Live
und Test) wurden ohne Zwischenfall umgezogen (je rund sieben Sekunden),
liefern und sind gesund, ohne Fehlerzeile im Protokoll; die OIDs aller
App-Datenbanken und Rollen sind vorher und nachher dieselben, `firmenordner`
lief unverändert weiter (gleicher Start, gleiches Netz). Nicht gefahren:
`node arasul.mjs status` mit Probe-Konto, es gibt keinen Probe-Login auf dem
Arbeitsrechner. Beim Messen aufgefallen und nicht Teil dieses Auftrags:
`reverse-proxy` kann `/arasul/logs/traefik.log` nicht anlegen („permission
denied", `cap_drop: ALL`); die Dateien gibt es auf dem Orin nicht.

Seit dem Auftrag **ausgang-proxy-und-verbindungsseite** (02.10.2026, J38, zweite
Karte) **kommt eine App nur noch über den Ausgangs-Proxy ins Internet, und nur zu
den Namen aus `verbindungen`.** Der Container `egress-proxy` (`services/egress-proxy/`,
Node ohne Abhängigkeiten statt Squid: Zuordnung je App und Zählen in Postgres sind
die Aufgabe) hängt in `arasul-apps` und `arasul-frontend`, entscheidet am
Hostnamen (CONNECT und http, kein TLS aufgebrochen) und weist freigegebene Namen
ab, die auf Adressen im Haus zeigen. Zugang je App und Stand: `HTTPS_PROXY` mit
einem HMAC des Containernamens aus `jwt_secret` in der Umgebung der App. Zahlen
je App, Stand, Name und Ergebnis in `ausgang_zaehler` (Migration 191), auch die
Aufrufe externer Modelle durch die Plattform; Einstellungen > Verbindungen zeigt
eingetragen, genutzt, abgewiesen (rot). `verbindungen` ist die Freigabe, keine
zweite Freigabe daneben (Entscheidung ohne Rückfrage, der Inhaber war nicht da).

Gemessen nach dem Deploy am Orin mit `scripts/test/ausgang-abnahme.sh` als
`probe-admin`: **42 von 42**. Probe-App mit `verbindungen [example.org]`: CONNECT
200, TLS und HTTP 200, `fetch` wie in einer echten App 200; `example.com` und
`1.1.1.1` 403 und gezählt; falscher Token 407; ohne Proxy kein Weg
(`ENETUNREACH`). Das Protokoll stand nach `docker restart egress-proxy
dashboard-backend` unverändert da. **Leerlauf des Proxys: CPU Median 0,01 %,
einzelne Spitzen bis 5,8 % (Stats-Ablesung), 16,8 MiB Speicher.** `belege`,
`abschluss` und die Probe zu `belege` (je Live und Test) nach dem Umzug einzeln
lieferbar und gesund.

Der erste Deploy ist am Orin gescheitert, und der Rückfall hat gehalten: der
BusyBox-`wget` im Healthcheck der Apps liest ein kleines `http_proxy` und
ignoriert `NO_PROXY`, die Abfrage auf 127.0.0.1 bekam 407, alle sechs Apps galten
als unhealthy und blieben im alten Netz, gesund und unverändert (PR 828 nimmt die
Variable weg). Lehre: Healthchecks mit eigenem Werkzeug sind Teil der Umgebung,
die man einer App gibt. Außerdem: Node 24 liest `NODE_USE_ENV_PROXY` selbst,
auch für `http.request` auf den Proxy; wer misst, braucht einen eigenen Agent.
Offen für das Kit: `KIT_CONTRACT_VERSIONS` auf 7, und eine Warnung an Bauende,
dass ein Programm, das `HTTPS_PROXY` ignoriert, keine Verbindung bekommt.

Seit dem Auftrag **update-ueber-die-schnittstelle** (02.10.2026, J39) **spielt das
Gerät eine neue Fassung auf Auftrag selbst ein**: `POST /api/v1/external/update`
mit einem Schlüssel im neuen Bereich `system:update` (nicht in `app:deploy`), oder
die Karte „Neue Fassung" in den Aktualisierungen. Das Backend holt das Release,
prüft die Prüfsumme, sichert und übergibt an `scripts/deploy/fassung-einspielen.sh`
der laufenden Fassung, die es über einen kurzlebigen privilegierten Hilfscontainer
(`nsenter`) am Host startet; es führt `install.sh` der neuen Fassung aus, räumt
abgegebene Fassungsordner bis auf den letzten Vorgänger auf und geht bei einem
Fehler auf die vorige Fassung zurück (auch auf Wunsch: `POST …/update/zurueck`).
Der Rückweg holt das Programm, nicht die Daten. Kontrakt: Endpunkte und Bereich
genannt, Version bleibt 7 (K28 liest sie).

Gemessen: `fassung-einspielen-abnahme.sh` 71 von 71 (CI und Orin im Wegwerfordner).
**Am echten Orin ROT beim Einspielen, GRÜN beim Rückweg** (Einzelheiten in
[AUSLIEFERUNG.md](../ops/AUSLIEFERUNG.md#das-geraet-aktualisiert-sich-selbst-j39)):
`v0.8.15` wurde gebaut, der Hilfscontainer meldete wegen des geerbten Healthchecks
`unhealthy`, das Skript ging nach fünf Minuten zurück, und das Gerät lief danach
mit unveränderten Konten, Lizenz, Apps samt Datenbankzeilen, Modellen und
Geheimnissen auf dem alten Stand. Der Selbstheilungsdienst startete den
Hilfscontainer neu und wiederholte den Lauf, bis ein 502 von Docker Hub ihn
stoppte. Behoben (kein Healthcheck, `AutoRemove`, ein Lauf läuft einmal, Rückweg
mit drei Versuchen); das zweite Einspielen auf `0.8.15` am selben Tag um 11:14
lief **GRÜN** (Sicherung, zehn Minuten Bau, 20 Container gesund, Zählung gleich,
Firmenordner unversehrt, `0.8.10` bis `0.8.12` aufgeräumt).
Lehre: ein Container, der aus dem Image eines Dienstes entsteht, erbt dessen
Healthcheck, und alles, was „unhealthy" neu startet, greift auch ihn an.

Seit dem Auftrag **spark-trockenlauf-und-messplan** (02.10.2026, J41) **läuft die
Installation des DGX Spark bei jedem Zug in der CI durch**, ohne Spark: der Job
Spark-Trockenlauf (`ubuntu-24.04-arm`, 4 Kerne, 114 GB frei, ohne Zusatzkosten)
führt `./install.sh` aus dem Artefakt mit dem Profil `dgx-spark` bis zu zwölf
gesunden Containern aus. Ersetzt ist nur, was ohne GPU nicht geht, und jede
Stelle sagt `UEBERSPRUNGEN (Trockenlauf)` (`ARASUL_TROCKENLAUF=ohne-gpu`): eine
`nvidia-smi`-Attrappe, die nur den Namen GB10 nennt (damit die echte Erkennung
läuft), `llm-service` und `embedding-service` ohne NVIDIA-Laufzeit, kein
Standardmodell, keine Systemd-Einheiten, kein mDNS. Gemessen im Lauf: Profil
`dgx_spark`, `Dockerfile.spark`, alle Abbilder `linux/arm64`, `cuda_v13` im
Ollama-Abbild, `LLM_MODEL` der `.env` gleich `default_model` des Profils,
Sicherung, Lizenz-Fingerabdruck, kein Traceback der Selbstheilung.

Zwei Funde in den ersten Läufen, beide echt und nicht der CI zuzuschreiben:
**alle Container laufen als UID 1000** und lesen `config/secrets` (600) als
Bindmount, ein Installateur mit anderer UID bekommt auf jedem Dienst `EACCES`
(der Läufer hat 1001); und der Selbstheilungsdienst haengt `/dev/bus/usb` ein,
ohne den Docker ihn ablehnt. Beide stehen als Vorbedingung im Messplan
[`spark-erster-tag.md`](../ops/spark-erster-tag.md), der jeden Messpunkt mit
Befehl und Sollwert führt (sm_121 mit Ollama, nvidia-smi der GB10,
Standardmodell, vier parallele Anfragen, Lizenz-Fingerabdruck, Sicherung,
Werksreset, Selbstheilung ohne Jetson-Werkzeuge).

Der Widerspruch `default_model` gegen den Orin-Rückfall ist keiner: der
Rückfall `gemma4:e4b` gilt nur ohne `.env`-Wert, die Installation schreibt den
Wert des Profils, und der Lauf misst das (`config/platforms/README.md`). Aus dem
Quelltext erwartet und **ungemessen**: die GPU-Drosselung der Selbstheilung tut
am Spark still nichts (kein `nvidia-smi` im Abbild des Agenten, `jetson_clocks`
gibt es nicht), und `gpu_monitor.py` scheitert an `[N/A]` im Speicherfeld. Beides
sind Messpunkte 2 und 8, kein Beschluss. Offen bis zum Gerät: sm_121,
Durchsatz, Speicherbudget; `verification` bleibt `follow-up`.
