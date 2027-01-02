/**
 * Sätze des Betriebs (J62, M7): Einstellungen zu Daten und Gerät, Anmeldung,
 * Sicherung und Zurückholen. Schlüssel und Werte wie in `index.ts` beschrieben.
 * Wortwahl wie im Wörterbuch: Fassung = version, Stand = snapshot oder state,
 * Zurückholen = restore, Datenträger = drive.
 */
export const SAETZE_BETRIEB: Record<string, string> = {
  // Löschen vor der Weitergabe (J81), gemessen von factory-reset.sh
  'Container entfernt: {}': 'Containers removed: {}',
  'Container noch da: {}': 'Containers still there: {}',
  'Images entfernt: {}': 'Images removed: {}',
  'Images noch da: {}': 'Images still there: {}',
  'Volumes geleert: {}': 'Volumes emptied: {}',
  'Dateien gelöscht: {}': 'Files deleted: {}',
  'Nutzer entfernt: {}': 'Users removed: {}',
  'Nutzer noch da: {}': 'Users still there: {}',
  'noch da: {}': 'still there: {}',

  // Daten
  'Auskunft über {} heruntergeladen': 'Data access report on {} downloaded',
  'Auskunft liegt auf „{}“: {} ({})': 'Report saved to “{1}”: {2} ({3})',
  '{} Schlüssel von Apps gehören jetzt Ihnen, die Apps laufen weiter':
    '{} app keys are now yours, and the apps keep running',
  'Ein eigener Schlüssel der Person ist mit gelöscht; wer damit Apps einspielte, braucht einen neuen':
    'One of the person’s own keys was deleted too; anyone who installed apps with it needs a new one',
  '{} eigene Schlüssel der Person sind mit gelöscht; wer damit Apps einspielte, braucht einen neuen':
    '{} of the person’s own keys were deleted too; anyone who installed apps with them needs a new one',
  '{} endgültig löschen?': 'Delete {} permanently?',
  'Werksreset mit {} offenen Punkten abgeschlossen': 'Factory reset completed with {} open items',
  'Werksreset abgeschlossen: {} Zeilen entfernt': 'Factory reset completed: {} rows removed',
  '{} Zeilen in {} Tabellen werden gelöscht.': '{1} rows in {2} tables will be deleted.',
  '{} Zeilen in {} Tabellen werden gelöscht und alle Modelle.':
    '{1} rows in {2} tables and all models will be deleted.',
  'Werksreset {} abgeschlossen: {} Zeilen in {} Tabellen, {} Sekunden.':
    'Factory reset {1} completed: {2} rows in {3} tables, {4} seconds.',
  '{} Schritte sind nicht durchgelaufen. Die Datenbank ist trotzdem geleert, das lässt sich nicht zurücknehmen.':
    '{} steps did not run through. The database has been emptied anyway, and this cannot be undone.',

  // Zweiter Faktor (J75)
  'Eingeschaltet seit {}.': 'On since {}.',
  'Noch {} von 10 übrig.': '{} of 10 left.',

  // Schlüssel für das Ara-Kit (J83)
  'Konto: {}': 'Account: {}',
  'zuletzt benutzt {}': 'last used {}',
  'läuft ab {}': 'expires {}',
  '„{}“ widerrufen': 'Revoke “{}”',
  '„{}“ widerrufen?': 'Revoke “{}”?',
  '„{}“ ist widerrufen.': '“{}” has been revoked.',
  '„{}“ ersetzen': 'Replace “{}”',
  '„{}“ gilt ab jetzt nicht mehr.': '“{}” is no longer valid.',

  // Gerät
  'Hier läuft Fassung {}.': 'This device runs version {}.',
  'Die Fassung davor (Stand {}.{}.{}) lässt sich wieder holen.':
    'The previous version ({}.{}.{}) can be restored.',
  'Die Fassung davor (Stand {}/{}/{}) lässt sich wieder holen.':
    'The previous version ({}/{}/{}) can be restored.',
  'Zurück auf {}?': 'Go back to {}?',
  'Auf {} aktualisieren?': 'Update to {}?',
  'Auf {} aktualisieren': 'Update to {}',
  'Die Fassung davor ({}) lässt sich wieder holen.': 'The previous version ({}) can be restored.',
  'Liegt eine neue Fassung bereit, spielt das Gerät sie zwischen {} und {} Uhr ein (Zeit des Geräts, {}). Es sichert vorher, und scheitert die Sicherung, ändert sich nichts. Wird die neue Fassung nicht gesund, kehrt es von selbst zur vorigen zurück. In dieser Zeit ist das Gerät einige Minuten nicht erreichbar.':
    'If a new version is ready, the device installs it between {1} and {2} (device time, {3}). It backs up first, and if the backup fails, nothing changes. If the new version does not become healthy, the device goes back to the previous one by itself. During this time the device is unreachable for a few minutes.',
  'Das Fenster ist gerade offen. Nächstes Fenster: {}, {} bis {} Uhr.':
    'The window is open right now. Next window: {1}, {2} to {3}.',
  'Nächstes Fenster: {}, {} bis {} Uhr.': 'Next window: {1}, {2} to {3}.',
  '{}: Adresse kopieren': '{}: copy address',
  'Geräte im Tailnet ({} erreichbar)': 'Devices on the tailnet ({} reachable)',
  'Lizenz eingespielt. Das Gerät steht auf {}.': 'License installed. The device is now on {}.',
  'Lizenz eingespielt. Das Abo gilt bis {}.': 'Licence installed. The subscription runs until {}.',
  'Laufzeit ab {}': 'Term from {}',
  '{}. Spielen Sie die neue Lizenzdatei ein, sie gilt sofort.':
    '{}. Install the new licence file, it takes effect at once.',
  'Die Lizenz ist abgelaufen. Ab {} steht das Gerät nur zum Lesen bereit.':
    'The licence has expired. From {} the device is read only.',
  'Kein Name hinterlegt. Die Anmeldeseite zeigt „{}“.': 'No name set. The sign-in page shows “{}”.',
  'Steht über dem Anmeldeformular. Leer zeigt dort „{}“.':
    'Shown above the sign-in form. If left empty, it shows “{}” there.',
  'In der Nacht zum {} wurde auf {} aktualisiert.':
    'On the night of {1}, the device was updated to {2}.',
  'In der Nacht zum {} ist die Aktualisierung auf {} misslungen. Das Gerät läuft wieder mit {}.':
    'On the night of {1}, the update to {2} failed. The device is running {3} again.',
  'In der Nacht zum {} ist die Aktualisierung fehlgeschlagen.':
    'On the night of {}, the update failed.',
  'In der Nacht zum {} ist die Aktualisierung fehlgeschlagen. {}':
    'On the night of {1}, the update failed. {2}',
  'In der Nacht zum {} wurde nicht aktualisiert.': 'On the night of {}, nothing was updated.',
  'In der Nacht zum {} wurde nicht aktualisiert. {}':
    'On the night of {1}, nothing was updated. {2}',
  'In der Nacht zum {} gab es nichts einzuspielen.':
    'On the night of {}, there was nothing to install.',
  'In der Nacht zum {} läuft die Aktualisierung.': 'On the night of {}, the update is running.',

  // Anmeldung und Passwort
  'Willkommen bei {}': 'Welcome to {}',
  'Betrieben mit {}': 'Powered by {}',
  'mindestens {} Zeichen': 'at least {} characters',
  'Mindestens {} Zeichen.': 'At least {} characters.',
  'Mindestens {} Zeichen, darunter eine Ziffer.': 'At least {} characters, including a digit.',
  'Es fehlt noch: {}.': 'Still missing: {}.',
  'Es gibt gerade keine {}.': 'There are no {} right now.',
  '„{}“ ist neu gestartet ({} Sekunden).': '“{1}” was restarted ({2} seconds).',
  '„{}“ ist neu gestartet.': '“{}” was restarted.',
  'Das Gerät hat nicht rechtzeitig geantwortet. {} Bitte gleich noch einmal versuchen.':
    'The device did not respond in time. {} Please try again in a moment.',
  'Das Gerät nimmt unter dieser Adresse keine Anmeldung an. {} Bitte das Gerät unter der Adresse öffnen, die der Administrator genannt hat.':
    'The device does not accept sign-ins at this address. {} Please open the device at the address the administrator gave you.',
  'Das Gerät ist gerade nicht bereit. {} Bitte in einer Minute noch einmal versuchen.':
    'The device is not ready right now. {} Please try again in a minute.',
  'Keine Verbindung zum Gerät. {} Bitte die Netzwerkverbindung prüfen.':
    'No connection to the device. {} Please check the network connection.',
  'Die Anmeldung ist aus technischen Gründen gescheitert. {} Bitte die Seite neu laden und noch einmal versuchen.':
    'Sign-in failed for technical reasons. {} Please reload the page and try again.',

  // Sicherung
  'Sicherung fertig, {}. Sie steht unten in der Liste.': 'Backup done, {}. It is listed below.',
  'Sicherung fertig. Sie steht unten in der Liste.': 'Backup done. It is listed below.',
  'Sicherung fehlgeschlagen: {}': 'Backup failed: {}',
  'Wiederherstellungstest gescheitert: {}': 'Restore test failed: {}',
  'Datenträger „{}“': 'Drive “{}”',
  'Datenträger „{}“, {} frei von {}': 'Drive “{1}”, {2} free of {3}',
  'Zuletzt kopiert: {}': 'Last copied: {}',
  '{} ältere Sicherung ist mit einem früheren Schlüssel verschlüsselt und nur mit dem Wiederherstellungscode lesbar. Die neueste ist in Ordnung.':
    '{} older backup is encrypted with a previous key and readable only with the recovery code. The latest one is fine.',
  '{} ältere Sicherungen sind mit einem früheren Schlüssel verschlüsselt und nur mit dem Wiederherstellungscode lesbar. Die neueste ist in Ordnung.':
    '{} older backups are encrypted with a previous key and readable only with the recovery code. The latest one is fine.',
  '; {} Datei im Firmenordner während der Sicherung geändert':
    '; {} file in the company folder changed during the backup',
  '; {} Dateien im Firmenordner während der Sicherung geändert':
    '; {} files in the company folder changed during the backup',
  ', {} Tabellen geprüft': ', {} tables checked',
  'Auf dem Datenträger liegt {} Datei unverschlüsselt. Jeder, der den Datenträger in die Hand bekommt, kann sie lesen.':
    '{} file on the drive is unencrypted. Anyone who gets hold of the drive can read it.',
  'Auf dem Datenträger liegen {} Dateien unverschlüsselt. Jeder, der den Datenträger in die Hand bekommt, kann sie lesen.':
    '{} files on the drive are unencrypted. Anyone who gets hold of the drive can read them.',
  'Auf dem Gerät läuft gerade: {}. Solange geht nichts Zweites.':
    'Currently running on the device: {}. Nothing else can run until it is done.',
  '{} Stände, zusammen {}. Jede Nacht kommt einer dazu, der nur Geändertes schreibt; aufbewahrt werden {} Tage, {} Wochen und {} Monate.':
    '{1} snapshots, {2} in total. One is added every night that writes only what changed; {3} days, {4} weeks and {5} months are kept.',
  'Alle {} Stände zeigen': 'Show all {} snapshots',
  'Stände von vor einem Zurückholen, Live-Schalten oder Einspielen entfallen nach {} Tagen. Der neueste davon bleibt bis dahin immer erhalten.':
    'Snapshots from before a restore, going live or an update are deleted after {} days. The newest of them is always kept until then.',
  'Die Frist gilt auf diesem Gerät ab {}. Dann entfällt {} Stand, der älter ist.':
    'On this device the limit applies from {1}. {2} older snapshot will then be deleted.',
  'Die Frist gilt auf diesem Gerät ab {}. Dann entfallen {} Stände, die älter sind.':
    'On this device the limit applies from {1}. {2} older snapshots will then be deleted.',
  'Dazu liegt {} Kopie von vor einem Zurückholen auf dem Gerät, {}. Auch sie entfällt nach {} Tagen.':
    'There is also {1} copy from before a restore on the device, {2}. It is deleted after {3} days as well.',
  'Dazu liegen {} Kopien von vor einem Zurückholen auf dem Gerät, zusammen {}. Auch sie entfallen nach {} Tagen.':
    'There are also {1} copies from before a restore on the device, {2} in total. They are deleted after {3} days as well.',
  'Die Frist gilt auf diesem Gerät ab {}. Dann entfällt {} Kopie, die älter ist.':
    'On this device the limit applies from {1}. {2} older copy will then be deleted.',
  'Die Frist gilt auf diesem Gerät ab {}. Dann entfallen {} Kopien, die älter sind.':
    'On this device the limit applies from {1}. {2} older copies will then be deleted.',
  'vom {} bis {}': 'from {1} to {2}',
  '{} in {} Stand': '{1} in {2} snapshot',
  '{} in {} Ständen': '{1} in {2} snapshots',
  '{} in {} Datei': '{1} in {2} file',
  '{} in {} Dateien': '{1} in {2} files',
  'Zuletzt wiederhergestellt: {} ({}).': 'Last restored: {1} ({2}).',

  // Zurückholen
  'Rückgängig machen: Wählen Sie den Stand „{}“ (vor dem Zurückholen) und holen Sie dasselbe noch einmal zurück.':
    'To undo: choose the snapshot “{}” (before the restore) and restore the same thing again.',
  'Die App „{}“ ist auf den Stand von {} zurückgeholt.':
    'The app “{1}” was restored to the state of {2}.',
  'Die App „{}“ ist nicht vollständig zurückgekommen.': 'The app “{}” was not fully restored.',
  'Der Bereich „{}“ ist auf den Stand von {} zurückgeholt.':
    'The area “{1}” was restored to the state of {2}.',
  'Der Bereich „{}“ ist nicht vollständig zurückgekommen.': 'The area “{}” was not fully restored.',
  'Das Gerät ist auf den Stand von {} zurückgeholt.': 'The device was restored to the state of {}.',
  'Die Datenbank ist zurück ({} Tabellen).': 'The database is back ({} tables).',
  'Die App „{}“ läuft wieder ({}).': 'The app “{1}” is running again ({2}).',
  'Die App „{}“ ({}) läuft nicht wieder{}': 'The app “{1}” ({2}) is not running again{3}',
  'Die App „{}“ wird mit ihren Daten und ihrem Programm auf den Stand von {} zurückgeholt. Was seitdem in der App eingetragen wurde, ist danach nicht mehr da.':
    'The app “{1}” will be restored with its data and its program to the state of {2}. Anything entered in the app since then will be gone.',
  'Die Dateien im Bereich „{}“ werden auf den Stand von {} zurückgeholt. Dateien, die seitdem dazukamen, werden entfernt; geänderte bekommen ihren Inhalt von damals. Andere Bereiche bleiben, wie sie sind.':
    'The files in the area “{1}” will be restored to the state of {2}. Files added since then are removed; changed files get their content from back then. Other areas stay as they are.',
  'Alle Daten dieses Geräts werden durch den Stand von {} ersetzt: Personen, Apps, Freigaben und der Firmenordner. Danach werden die Apps neu aufgebaut. Das kann eine Stunde dauern.':
    'All data on this device will be replaced by the state of {}: people, apps, approvals and the company folder. The apps are then rebuilt. This can take an hour.',
  '{}:{}{} Uhr': '{1}:{2}{3}',
  'Heute, {}:{}{} Uhr': 'Today, {1}:{2}{3}',
  'Gestern, {}:{}{} Uhr': 'Yesterday, {1}:{2}{3}',
  'vor dem Zurückholen der App „{}“': 'before restoring the app “{}”',
  'vor dem Live-Schalten der App „{}“': 'before putting the app “{}” live',
  'vor dem Zurückholen des Bereichs „{}“': 'before restoring the area “{}”',

  // Stücke der Vorlagen oben: der Wächter für einzelne Texte prüft auch den
  // Kopf und die Enden jeder Vorlage, sie sind hier mit der Entsprechung genannt.
  'eigene Schlüssel der Person sind mit gelöscht; wer damit Apps einspielte, braucht einen neuen':
    'of the person’s own keys were deleted too; anyone who installed apps with them needs a new one',
  'Tabellen werden gelöscht und alle Modelle.': 'tables and all models will be deleted.',
  'Tabellen werden gelöscht.': 'tables will be deleted.',
  'Zeichen, darunter eine Ziffer.': 'characters, including a digit.',
  'Sicherung fertig,': 'Backup done,',
  'ältere Sicherung ist mit einem früheren Schlüssel verschlüsselt und nur mit dem Wiederherstellungscode lesbar. Die neueste ist in Ordnung.':
    'older backup is encrypted with a previous key and readable only with the recovery code. The latest one is fine.',
  'ältere Sicherungen sind mit einem früheren Schlüssel verschlüsselt und nur mit dem Wiederherstellungscode lesbar. Die neueste ist in Ordnung.':
    'older backups are encrypted with a previous key and readable only with the recovery code. The latest one is fine.',
  'Datei im Firmenordner während der Sicherung geändert':
    'file in the company folder changed during the backup',
  'Dateien im Firmenordner während der Sicherung geändert':
    'files in the company folder changed during the backup',
  'Auf dem Datenträger liegt': 'On the drive there is',
  'Auf dem Datenträger liegen': 'On the drive there are',
  'Datei unverschlüsselt. Jeder, der den Datenträger in die Hand bekommt, kann sie lesen.':
    'file unencrypted. Anyone who gets hold of the drive can read it.',
  'Dateien unverschlüsselt. Jeder, der den Datenträger in die Hand bekommt, kann sie lesen.':
    'files unencrypted. Anyone who gets hold of the drive can read them.',

  // KI-Zugang (J68)
  'Hinterlegt, endet auf {}. Leer lassen, um ihn zu behalten.':
    'Stored, ends in {}. Leave empty to keep it.',
  'endet auf {}': 'ends in {}',
  'Nach dem Speichern gehen Inhalte aus Apps und Flows an „{}“ ({}).':
    'After saving, content from apps and flows goes to “{1}” ({2}).',
  'Inhalte, die Apps und Flows an die KI geben, gehen an „{}“ ({}).':
    'Content that apps and flows pass to the AI goes to “{1}” ({2}).',
  'Über {}: läuft auf diesem Gerät im Haus und hostet Ihre Apps; Daten, Modelle und Protokolle verlassen es nicht.':
    'About {}: runs on this device on your premises and hosts your apps; data, models and logs do not leave it.',
  'Über {}: hostet Ihre Apps auf diesem Gerät; Daten und Protokolle liegen hier.{}':
    'About {1}: hosts your apps on this device; data and logs are stored here.{2}',
  'Was eine App an die KI gibt, geht an „{}“.': 'What an app passes to the AI goes to “{}”.',
  '{} Betroffen: {}.': '{1} Affected: {2}.',
};
