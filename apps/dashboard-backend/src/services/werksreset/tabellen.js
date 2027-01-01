/**
 * Werksreset, Plan 023 B5: welche Tabelle wann geleert wird.
 *
 * Phase B4 (26.08.2026) hat 30 Tabellen mit Migration 163 entfernt; sie
 * stehen hier nicht mehr, der Waechter werksreset-tabellen.py liest die
 * DROP-Zeilen mit.
 *
 * Diese Datei ist bewusst nur Daten. Sie ist die eine Stelle, an der steht, was
 * ein Werksreset anfasst, und sie ist so geschrieben, dass ein Mensch sie in
 * einem Zug lesen und gegenprüfen kann.
 *
 * Die Einteilung hat vier Töpfe:
 *
 *   INHALTE      leert schon Stufe 1 (Inhalte zurücksetzen) und damit auch Stufe 2.
 *   AUSLIEFERUNG leert nur Stufe 2 (Auslieferungszustand).
 *   MODELLE      leert nur, wenn zusätzlich die Modelle mitgelöscht werden.
 *   BLEIBT       wird nie geleert, jede Zeile mit Begründung.
 *
 * `system_settings` steht in BLEIBT und wird trotzdem angefasst: die Zeile wird
 * nicht gelöscht, sondern auf Werkswerte zurückgesetzt. Ein Löschen würde die
 * Singleton-Zeile mit `id = 1` entfernen, an der ein Dutzend Abfragen hängen.
 *
 * Vollständigkeit ist keine Fleißfrage, sondern eine Prüfung: `unbekannteTabellen()`
 * in `werksreset.js` vergleicht diese vier Listen mit dem, was wirklich in der
 * Datenbank steht. Bleibt dort etwas übrig, verweigert der Werksreset den Dienst.
 * Eine neue Migration mit einer neuen Tabelle bricht den Reset also sichtbar,
 * statt sie still stehen zu lassen.
 */

/** Nutzerinhalte. Weg bei Stufe 1 und Stufe 2. */
const INHALTE = [
  ['public.llm_jobs', 'Aufträge an die Sprachmodelle'],
  // Vor den Läufen, an denen sie hängt (Phase C7). Die Reihenfolge ist hier
  // zwar egal — `leereTabellen` wiederholt, was am Fremdschlüssel scheitert —,
  // aber wer sie liest, soll die Richtung sehen.
  ['public.approvals', 'Freigabe-Anfragen aus Flow-Läufen'],
  ['arasul.flow_run_steps', 'Einzelschritte der Flow-Läufe'],
  ['arasul.flow_runs', 'Flow-Läufe'],
  // Was Mitarbeiter über das Icon im Rahmen gemeldet haben (J42, M7). Die
  // Bilder dazu liegen als Dateien unter `<APPS_DIR>/.rueckmeldungen` und
  // gehen mit derselben Stufe (`ORDNER.inhalte` in werksreset.js).
  ['public.rueckmeldungen', 'Rückmeldungen aus dem Rahmen über den Apps'],
];

/** Einrichtung des Geräts. Weg nur bei Stufe 2. */
const AUSLIEFERUNG = [
  ['public.active_sessions', 'Angemeldete Sitzungen'],
  ['public.admin_users', 'Zugangsdaten, danach läuft die Ersteinrichtung wieder'],
  ['public.alert_history', 'Verlauf der ausgelösten Warnungen'],
  ['public.alert_last_fired', 'Zeitpunkt der letzten Warnung je Regel'],
  ['public.api_audit_logs', 'Zugriffsprotokoll der Schnittstelle'],
  ['public.api_key_usage', 'Nutzung der Schlüssel'],
  ['public.api_keys', 'Schlüssel für die Schnittstelle'],
  ['public.app_flows', 'Die Flows, die eine App mitgebracht hat'],
  // Die ZEILE, nicht die Datenbank (Phase H7). Weggeworfen werden die
  // Datenbanken selbst in `raeumeUmsysteme` ueber ihren Namenspraefix -- die
  // Tabelle ist an dieser Stelle schon leer, und eine Aufraeumung, die sie
  // fragte, liesse jede App-Datenbank auf einem angeblich frischen Geraet
  // stehen.
  ['public.app_datenbanken', 'Name und Zugang der Datenbank je App und Stand'],
  ['public.app_members', 'Freigaben: welcher Mitarbeiter sieht welche App'],
  // Einrichtung wie `app_members` daneben (M5, 04.10.2026): wer je App und
  // Freigabestufe zuerst gefragt wird.
  ['public.app_stufen_personen', 'Standardperson je App und Freigabestufe'],
  // Daneben (J64, Migration 220): wer je App und Stufe allein entscheidet.
  ['public.app_stufen_entscheider', 'Entscheider je App und Freigabestufe'],
  // Stufe 2 und nicht Stufe 1 (Bruecke, 21.09.2026). Ein Ausweis ist kein
  // Inhalt, sondern ein Zugang -- er steht bei den Sitzungen und Schluesseln
  // daneben und nicht bei den Inhalten. Wer die INHALTE zuruecksetzt, will
  // nicht, dass anschliessend jeder Rechner im Haus ausgesperrt ist; wer den
  // Auslieferungszustand herstellt, will genau das. Mit `admin_users` faellt
  // die Zeile ohnehin (ON DELETE CASCADE, Migration 182); sie steht hier,
  // damit der Reset das nicht der Reihenfolge ueberlassen muss.
  ['public.mitarbeiter_ausweise', 'Die Ausweise für Programme außerhalb des Browsers'],
  // Der zweite Faktor (J75, Migration 224) gehoert zum Konto und faellt mit ihm.
  ['public.zweiter_faktor_codes', 'Wiederherstellungscodes, nur als Prüfsumme'],
  ['public.zweiter_faktor', 'Der zweite Faktor je Mensch, verschlüsselt'],
  ['public.app_staende', 'Test- und Livestand je App'],
  // Stufe 2 und nicht Stufe 1 (M5, Migration 199): ein Nachweis, wann welche
  // Fassung live ging oder zurueckfiel, kein Inhalt eines Menschen -- wie
  // `update_events`. Die Zeilen haengen an `apps` (ON DELETE CASCADE), und
  // die Apps bleiben bei Stufe 1 stehen; der Satz in der Livekarte auch.
  ['public.app_schaltungen', 'Versuche, eine Fassung live zu schalten, mit Ergebnis'],
  // Die drei Tabellen des Firmenordners (J33, 22.09.2026). STUFE 2 und nicht
  // Stufe 1, und die Ueberlegung dazu ist die schwerste in dieser Datei:
  //
  //   Die Ordner und Rechte sind die EINRICHTUNG des Hauses -- wer welchen
  //   Bereich sieht --, also gehoeren sie hierher, zu Benutzern, Freigaben
  //   und Schluesseln. Sie sind gerade NICHT Inhalt: die Inhalte sind die
  //   Dateien, und die liegen unter `data/firmenordner`, wo keine Stufe
  //   dieses Resets sie anfasst. Der ganze Werksreset (`factory-reset.sh`)
  //   raeumt `data/` weg, die zwei Stufen hier nicht.
  //
  // WAS DAS HEISST, WENN JEMAND STUFE 2 FAEHRT: die Zeilen sind weg, die
  // Dateien liegen noch da, und im Dateidienst stehen Raeume, die das Geraet
  // nicht mehr kennt. Genau dafuer gibt es `POST /api/firmenordner/abgleich`
  // nicht -- der legt Fehlendes an, er raeumt nichts weg. Der vollstaendige
  // Weg ist der Werksreset selbst, und der nimmt den Dienst samt Ablage mit.
  ['public.firmenordner_rechte', 'Wer auf welchem Ordner des Firmenordners was darf'],
  ['public.firmenordner_ordner', 'Die Ordner des Firmenordners auf zwei Ebenen'],
  ['public.firmenordner_nutzer', 'Die Spiegelung eines Menschen in den Dateidienst'],
  ['public.apps', 'Die Apps am Gerät'],
  ['public.audit_log_health', 'Selbstprüfung des Prüfprotokolls'],
  ['public.audit_logs', 'Prüfprotokoll'],
  // Stufe 2 (J38, Migration 191): ein Nachweis, wohin Apps und Plattform ins
  // Internet wollten, kein Inhalt eines Menschen.
  ['public.ausgang_zaehler', 'Zähler des Ausgangs ins Internet (Apps und Plattform)'],
  ['public.bot_audit_log', 'Prüfprotokoll der Bots'],
  ['public.component_updates', 'Aktualisierungsstand der Bestandteile'],
  // Der externe KI-Zugang (J67, Migration 222): ein Zugang des Hauses, kein Inhalt.
  ['public.ki_zugang', 'Der externe KI-Zugang des Geräts, Schlüssel verschlüsselt'],
  ['public.flow_settings', 'Was der Administrator an den Flows einer App eingestellt hat'],
  // Modell je Schritt (M5, Migration 205): die Wahl des Administrators, gehört
  // wie `flow_settings` zu den Apps des Geräts.
  ['public.flow_schritt_modelle', 'Modelle je Schritt, vom Administrator gewählt'],
  // Der Zeitplaner (M5, Migration 203): welche Termine er angefasst hat und
  // bis wohin er gesehen hat. Beides gehört zu den Apps des Geräts; nach dem
  // Auslieferungszustand fängt der Zeitplaner mit dem ersten Takt neu an.
  ['public.flow_zeitplan_termine', 'Die Termine, die der Zeitplaner angefasst hat'],
  // Aktualisierung nachts (M5, Migration 208): was in jeder Nacht geschah.
  ['public.update_nacht_laeufe', 'Protokoll der Aktualisierung nachts'],
  ['public.flow_zeitplaner', 'Bis wohin der Zeitplaner alle Termine gesehen hat'],
  // Stufe 2 und nicht Stufe 1 (J35, Migration 187): das Protokoll der
  // Modellaufrufe ist ein Nachweis wie `audit_logs`, kein Inhalt -- wer die
  // Inhalte zuruecksetzt, will nicht zugleich belegen koennen, dass nichts war.
  ['public.ki_aufrufe', 'Protokoll der Modellaufrufe über die Schnittstelle'],
  ['public.llm_model_switches', 'Wechsel des aktiven Modells'],
  ['public.login_attempts', 'Anmeldeversuche'],
  ['public.anmelde_sperren', 'Fehlversuche je Konto und Herkunft'],
  ['public.metrics_cpu', 'Messwerte, Prozessor'],
  ['public.metrics_disk', 'Messwerte, Speicherplatz'],
  ['public.metrics_gpu', 'Messwerte, Grafikeinheit'],
  ['public.metrics_infra', 'Messwerte, Infrastruktur'],
  ['public.metrics_ram', 'Messwerte, Arbeitsspeicher'],
  ['public.metrics_swap', 'Messwerte, Auslagerung'],
  ['public.metrics_temperature', 'Messwerte, Temperatur'],
  ['public.model_performance_metrics', 'Gemessenes Tempo der Modelle'],
  ['public.notification_events', 'Benachrichtigungen'],
  ['public.notification_rate_limits', 'Bremse für Benachrichtigungen'],
  ['public.notification_settings', 'Eigene Benachrichtigungswege'],
  ['public.password_history', 'Alte Passwörter zur Wiederverwendungssperre'],
  ['public.reboot_events', 'Neustarts'],
  ['public.recovery_actions', 'Selbstheilung, ergriffene Maßnahmen'],
  ['public.self_healing_events', 'Selbstheilung, Ereignisse'],
  ['public.service_failures', 'Ausfälle von Diensten'],
  ['public.service_restarts', 'Neustarts von Diensten'],
  ['public.service_status_cache', 'Zwischenspeicher des Dienstzustands'],
  ['public.system_boot_events', 'Startvorgänge des Geräts'],
  ['public.system_snapshots', 'Momentaufnahmen des Systemzustands'],
  ['public.token_blacklist', 'Gesperrte Zugangsmerkmale'],
  ['public.update_backups', 'Sicherungen vor Aktualisierungen'],
  ['public.update_events', 'Verlauf der Aktualisierungen'],
  ['public.update_files', 'Dateien aus Aktualisierungen'],
  ['public.update_rollbacks', 'Zurückgenommene Aktualisierungen'],
  ['public.update_state_snapshots', 'Zustand vor einer Aktualisierung'],
  ['arasul.externe_modell_anbieter', 'Zugänge zu externen Modellen, verschlüsselt hinterlegt'],
];

/**
 * Nur weg, wenn die Modelle mitgelöscht werden. Sonst bleibt die Tabelle
 * stehen, weil sie abbildet, was auf der Platte wirklich liegt. Eine leere
 * Tabelle bei vorhandenen Modelldateien wäre eine Lüge.
 */
const MODELLE = [['public.llm_installed_models', 'Installierte Modelle']];

/** Wird nie geleert. Jede Zeile mit Grund. */
const BLEIBT = [
  // Es gibt sie wirklich zweimal, und die maßgebliche ist die im Schema
  // `arasul`. `search_path` ist `"$user", public`, der Datenbanknutzer heißt
  // arasul, also landet das `CREATE TABLE IF NOT EXISTS schema_migrations` aus
  // migrationRunner.js im Schema arasul. Stand 19.08.2026 auf dem Gerät:
  // arasul.schema_migrations 145 Zeilen (passend zu 145 Migrationsdateien),
  // public.schema_migrations 93 Zeilen aus der Zeit vor dem zweiten Schema.
  // Beide stehen hier, weil beide in der Datenbank stehen.
  ['arasul.schema_migrations', 'Schema-Buchführung, ohne sie laufen alle Migrationen erneut'],
  ['public.schema_migrations', 'Altbestand derselben Buchführung, vor dem Schema arasul'],
  ['public.llm_model_catalog', 'Werkskatalog der Modelle, kommt aus den Migrationen'],
  ['public.alert_thresholds', 'Werksschwellen für Warnungen, kommen aus den Migrationen'],
  ['public.alert_settings', 'Werksvorgabe für Warnungen'],
  ['public.alert_quiet_hours', 'Werksvorgabe für Ruhezeiten'],
  ['arasul.geraet', 'Merker über den Werksreset hinweg, er muss ihn gerade überleben'],
  // Die Lizenzdatei ueberlebt beide Stufen, also auch, was das Geraet sich von
  // ihr gemerkt hat (J74). Der ganze Werksreset nimmt beides mit `data/`.
  ['public.lizenz_stand', 'Laufzeit der letzten Lizenz, gehört zur Lizenzdatei, die auch bleibt'],
  ['public.system_settings', 'Einzelzeile mit id=1, wird zurückgesetzt statt gelöscht'],
];

/** Alle vier Töpfe als flache Namensmenge, für die Vollständigkeitsprüfung. */
function alleBekanntenTabellen() {
  return new Set([...INHALTE, ...AUSLIEFERUNG, ...MODELLE, ...BLEIBT].map(([name]) => name));
}

module.exports = { INHALTE, AUSLIEFERUNG, MODELLE, BLEIBT, alleBekanntenTabellen };
