/**
 * Das Wörterbuch der Shell und der Bibliothek (J62, M7): alle sichtbaren Sätze
 * der Quellen, Deutsch → Englisch, nach den Wortregeln des Produkts (knapp,
 * ein Begriff ein Wort, keine Gedankenstriche). Der Wächter
 * `__tests__/uebersetzungen.test.ts` liest die Quellen und meldet jeden
 * sichtbaren Satz, der hier und in `woerterbuch.ts` fehlt. Gleich bleibende
 * Wörter (Namen, Entwicklertexte) stehen unverändert da, damit „fehlt" und
 * „braucht nichts" auseinanderzuhalten sind.
 */
export const WOERTER_SHELL: Record<string, string> = {
  // Löschen vor der Weitergabe (J81); die Listen kommen aus umfang.js und factory-reset.sh
  'Für ein Gerät, das im Haus bleibt: nur die Inhalte oder bis zum Auslieferungszustand. Es gibt kein Rückgängig.':
    'For a device that stays in house: contents only, or back to factory state. This cannot be undone.',
  'Vor Rückgabe oder Verkauf alles löschen': 'Delete everything before return or sale',
  'Löscht auch Firmenordner, Sicherungen, Zertifikate und alle Zugänge. Nur nach diesem Weg ist das Gerät leer.':
    'Also deletes the company folder, backups, certificates and all access data. Only this way leaves the device empty.',
  'Zeigen, was gelöscht wird': 'Show what will be deleted',
  'Wird gelöscht': 'Will be deleted',
  Bleibt: 'Stays',
  'Gelöscht heißt nicht überschrieben. Auf einer SSD lassen sich Reste mit Spezialwerkzeug teils noch lesen, wenn sie nicht verschlüsselt war. Wer das ausschließen muss, löscht die SSD mit dem Werkzeug des Herstellers oder baut sie aus.':
    'Deleted does not mean overwritten. On an SSD that was not encrypted, some remnants can still be read with special tools. If you must rule that out, erase the SSD with the manufacturer’s tool or remove it.',
  'Danach ist das Gerät aus dem Netz verschwunden, bis es jemand neu installiert. Diese Seite zeigt vorher, was wirklich gelöscht ist.':
    'Afterwards the device is gone from the network until someone reinstalls it. Before that, this page shows what has really been deleted.',
  'Auch die KI-Modelle löschen. Sie enthalten keine Ihrer Daten.':
    'Also delete the AI models. They contain none of your data.',
  'Ich habe den Wiederherstellungscode oder brauche die Kopien außerhalb des Geräts nicht mehr. Ohne ihn sind sie danach unlesbar.':
    'I have the recovery code or no longer need the copies outside the device. Without it they will be unreadable.',
  'Alles endgültig löschen': 'Delete everything permanently',
  'Das Gerät wird gelöscht': 'The device is being erased',
  'Das Gerät ist leer': 'The device is empty',
  'Nicht alles ist gelöscht': 'Not everything has been deleted',
  'Das Löschen beginnt': 'Deletion is starting',
  'Lassen Sie das Gerät eingeschaltet und diese Seite offen. Hier steht gleich, was wirklich gelöscht ist.':
    'Keep the device switched on and this page open. It will soon show what has really been deleted.',
  'Das Gerät antwortet nicht mehr. Ob alles gelöscht ist, kann diese Seite nicht sagen. Der Bericht steht am Gerät im Ordner der Installation, in der Datei WEITERGABE-BERICHT.txt.':
    'The device no longer responds. This page cannot tell whether everything has been deleted. The report is on the device in the installation folder, in the file WEITERGABE-BERICHT.txt.',
  'Geben Sie das Gerät so nicht weiter. Was noch da ist, steht unten. Am Gerät wiederholt „sudo bash scripts/setup/factory-reset.sh“ das Löschen.':
    'Do not hand the device over like this. What is still there is listed below. On the device, “sudo bash scripts/setup/factory-reset.sh” repeats the deletion.',
  Gelöscht: 'Deleted',
  'Noch da': 'Still there',
  'Kopien auf Datenträgern, am Ziel außer Haus und auf verbundenen Rechnern gibt es weiter. Auf einer SSD lassen sich gelöschte Daten mit Spezialwerkzeug teils noch lesen, wenn sie nicht verschlüsselt war.':
    'Copies on drives, at the offsite target and on connected computers still exist. On an SSD that was not encrypted, some deleted data can still be read with special tools.',
  'Das Gerät schaltet jetzt die letzten Dienste ab und ist danach nicht mehr erreichbar. Den vollständigen Bericht finden Sie dort in der Datei WEITERGABE-BERICHT.txt.':
    'The device now shuts down its last services and can no longer be reached afterwards. The full report is on the device in the file WEITERGABE-BERICHT.txt.',
  'Personen, Zugänge, Apps und Einstellungen': 'People, access data, apps and settings',
  'Firmenordner mit allen Dateien': 'Company folder with all files',
  'Sicherungen auf diesem Gerät, auch mit dem, was hier gelöscht wird':
    'Backups on this device, including what is deleted here',
  'Änderungsprotokolle der Datenbank (WAL), in ihnen stehen gelöschte Zeilen noch einige Zeit':
    'Database change logs (WAL), which still hold deleted rows for some time',
  'Zugang zum Ziel außer Haus, die Übertragung läuft weiter':
    'Access to the offsite target, the transfer keeps running',
  'Zertifikate, Geheimnisse und Sicherungsschlüssel': 'Certificates, secrets and backup key',
  'Lizenz dieses Geräts': 'License of this device',
  'Protokolldateien der Dienste und geladene Aktualisierungen':
    'Service log files and downloaded updates',
  'Terminal-Nutzer mit ihren Ordnern': 'Terminal users with their folders',
  'Anmeldung am Fernzugriff (Tailscale)': 'Remote access sign-in (Tailscale)',
  'Heruntergeladene KI-Modelle': 'Downloaded AI models',
  'Kopien auf Datenträgern und am Ziel außer Haus': 'Copies on drives and at the offsite target',
  'Kopien des Firmenordners auf verbundenen Rechnern':
    'Copies of the company folder on connected computers',
  'Betriebssystem mit Benutzerkonten, SSH-Zugängen und Systemprotokoll':
    'Operating system with user accounts, SSH access and system log',
  'Von hier aus geht das auf diesem Gerät nicht. Am Gerät selbst löscht „sudo bash scripts/setup/factory-reset.sh“ dasselbe.':
    'This cannot be done from here on this device. On the device itself, “sudo bash scripts/setup/factory-reset.sh” deletes the same.',
  'Das Löschen läuft schon.': 'Deletion is already running.',
  'Gerade wird eine neue Fassung eingespielt. Warten Sie, bis das fertig ist.':
    'A new version is being installed. Wait until it has finished.',
  'Zu dieser Kennung läuft nichts.': 'Nothing is running for this identifier.',
  'Das Gerät wird angehalten': 'The device is being stopped',
  'Container und Apps werden entfernt': 'Containers and apps are being removed',
  'Datenbank und Änderungsprotokolle werden gelöscht':
    'The database and its change logs are being deleted',
  'Terminal-Nutzer werden entfernt': 'Terminal users are being removed',
  'Firmenordner, Sicherungen und Zugänge werden gelöscht':
    'Company folder, backups and access data are being deleted',
  'Das Gerät misst nach': 'The device is checking the result',
  'Dienste und Apps': 'Services and apps',
  'Gebaute App-Programme': 'Built app programs',
  'Datenbank samt Änderungsprotokollen (WAL)': 'Database including change logs (WAL)',
  'Sicherungen auf diesem Gerät': 'Backups on this device',
  'Zugang zum Ziel außer Haus': 'Access to the offsite target',
  'Zertifikate und ihre Schlüssel': 'Certificates and their keys',
  'Einstellungen, Geheimnisse und Sicherungsschlüssel': 'Settings, secrets and backup key',
  'Apps, Flows, Lizenz und übrige Dateien': 'Apps, flows, license and other files',
  'Protokolle der Dienste': 'Service logs',
  'war nichts da': 'nothing was there',

  // Das Ziel außer Haus (J76)
  'Ziel außer Haus einrichten': 'Set up offsite target',
  Eintragen: 'Save',
  Art: 'Type',
  SFTP: 'SFTP',
  S3: 'S3',
  Server: 'Server',
  'ablage.example.de': 'ablage.example.de',
  Port: 'Port',
  Benutzer: 'User',
  'Anmeldung am Ziel': 'Sign-in at the target',
  'Mit Passwort': 'With password',
  'Mit SSH-Schlüssel': 'With SSH key',
  'Passwort am Ziel': 'Password at the target',
  'Privater SSH-Schlüssel': 'Private SSH key',
  'Ein eigener Schlüssel nur für diese Sicherung, ohne Passphrase.':
    'A separate key for this backup only, without a passphrase.',
  'Adresse des Dienstes': 'Service address',
  'https://s3.example.de': 'https://s3.example.de',
  Bucket: 'Bucket',
  'Region (wenn der Anbieter eine nennt)': 'Region (if the provider names one)',
  'Zugangs-ID': 'Access key ID',
  'Geheimer Schlüssel': 'Secret key',
  'Ordner am Ziel (freiwillig)': 'Folder at the target (optional)',
  'Arasul legt darin einen eigenen Ordner an und löscht nur, was es selbst dort abgelegt hat.':
    'Arasul creates its own folder there and deletes only what it stored there itself.',
  'Verbindet und legt zur Probe etwas an. Das dauert bis zu einer Minute.':
    'Connecting and writing a test entry. This takes up to a minute.',
  'Ist das der richtige Server?': 'Is this the right server?',
  'Fingerabdruck stimmt': 'Fingerprint matches',
  'Die Verbindung steht, das Ziel nimmt Daten an.':
    'The connection works, the target accepts data.',
  'Dort liegen schon Sicherungen mit dem Schlüssel dieses Geräts.':
    "Backups made with this device's key are already stored there.",
  'Ohne diesen Code kommt aus der Kopie am Ziel nichts zurück. Niemand kann ihn nachträglich herstellen, auch Arasul nicht.':
    'Without this code, nothing can be restored from the copy at the target. Nobody can recreate it later, not even Arasul.',
  'Wiederherstellungscode anzeigen': 'Show recovery code',
  'Wiederherstellungscode wegschließen': 'Lock away the recovery code',
  'Drucken Sie ihn aus oder legen Sie ihn in den Passwortmanager der Firma, nicht auf diesen Server und nicht ans Ziel. Nach „Fertig“ zeigt ihn diese Seite nicht noch einmal.':
    "Print it or store it in the company's password manager, not on this server and not at the target. After “Done”, this page does not show it again.",
  'Der Code liegt jetzt sicher außerhalb dieses Servers.':
    'The code is now stored safely outside this server.',
  'noch keine': 'none yet',
  'Ziel außer Haus': 'Offsite target',
  'Für einen Server ohne Datenträger: Nach jeder Sicherung geht der neue Stand verschlüsselt an einen Speicher der Firma, über SFTP oder S3.':
    'For a server without a drive: after each backup, the new backup is sent encrypted to storage of the company, over SFTP or S3.',
  'Überträgt …': 'Transferring …',
  'Jetzt übertragen': 'Transfer now',
  'Ziel einrichten': 'Set up target',
  'Kein Ziel eingerichtet. Die Sicherung bleibt auf diesem Gerät und auf dem Datenträger.':
    'No target set up. The backup stays on this device and on the drive.',
  'Schließen Sie den Wiederherstellungscode weg': 'Lock away the recovery code',
  'Code anzeigen': 'Show code',
  'Am Ziel liegen Sicherungen, die dieses Gerät nicht kennt':
    'The target holds backups this device does not know',
  'Soll dieses Gerät ein früheres ersetzen, holen Sie dessen Stand unten zurück. Bis dahin wird nichts übertragen.':
    "If this device is to replace an earlier one, restore that device's backup below. Nothing is transferred until then.",
  'Ohne Zurückholen weiter sichern': 'Continue backing up without restoring',
  'Die letzte Übertragung ist fehlgeschlagen': 'The last transfer failed',
  'Die Sicherung auf diesem Gerät läuft weiter.': 'The backup on this device keeps running.',
  'Seit über 48 Stunden ist keine Sicherung mehr am Ziel angekommen.':
    'No backup has reached the target for more than 48 hours.',
  Ziel: 'Target',
  'Letzte Übertragung': 'Last transfer',
  'Gerade läuft eine Übertragung.': 'A transfer is running right now.',
  'Der letzte Versuch ist gescheitert.': 'The last attempt failed.',
  'Angekommen und verschlüsselt.': 'Arrived and encrypted.',
  'Die erste kann je nach Leitung Stunden dauern.':
    'The first one can take hours, depending on the connection.',
  'Stände am Ziel': 'Backups at the target',
  'Ältere ließen sich zuletzt nicht entfernen.': 'Older ones could not be removed last time.',
  'Aufbewahrt werden 7 Tage, 12 Wochen und 60 Monate.': 'Kept for 7 days, 12 weeks and 60 months.',
  'Ziel ändern': 'Change target',
  'Ziel entfernen': 'Remove target',
  'Ab jetzt wird nichts mehr übertragen. Was am Ziel liegt, bleibt dort; den Zugang vergisst dieses Gerät.':
    'Nothing is transferred from now on. What is stored at the target stays there; this device forgets the credentials.',
  'Stände am Ziel lesen': 'Read backups at the target',
  'Mit diesem Schlüssel liegt am Ziel noch kein Stand. Für die Sicherung eines früheren Servers geben Sie dessen Wiederherstellungscode ein.':
    'There is no backup at the target for this key yet. For the backup of an earlier server, enter its recovery code.',
  'Es ist kein Ziel außer Haus eingerichtet.': 'No offsite target is set up.',
  'Es läuft schon eine Übertragung.': 'A transfer is already running.',
  'Die Angaben zum Ziel sind nicht vollständig oder enthalten unerlaubte Zeichen.':
    'The target details are incomplete or contain characters that are not allowed.',
  'Der Server hat sich gemeldet. Vergleichen Sie seinen Fingerabdruck mit dem, den der Anbieter nennt, und bestätigen Sie ihn.':
    'The server responded. Compare its fingerprint with the one your provider states, then confirm it.',
  'Der Server meldet sich mit einem anderen Hostschlüssel als beim Einrichten. Es wurde nichts übertragen. Fragen Sie beim Anbieter nach, ob der Schlüssel gewechselt hat, und prüfen Sie das Ziel dann neu.':
    'The server responds with a different host key than during setup. Nothing was transferred. Ask your provider whether the key has changed, then check the target again.',
  'Das Ziel hat den Zugang abgelehnt. Prüfen Sie Benutzer und Passwort oder Schlüssel.':
    'The target rejected the credentials. Check the user and the password or key.',
  'Das Ziel antwortet nicht. Prüfen Sie Adresse und Port und ob der Server dort läuft.':
    'The target does not respond. Check the address and port and whether the server there is running.',
  'Im angegebenen Ordner lässt sich nichts anlegen. Prüfen Sie den Pfad und die Rechte.':
    'Nothing can be created in the given folder. Check the path and the permissions.',
  'Am Ziel ist kein Platz mehr. Ältere Stände bleiben dort liegen, neue kommen nicht an. Vergrößern Sie den Speicher oder räumen Sie dort auf.':
    'The target has no space left. Older backups stay there, new ones do not arrive. Enlarge the storage or free up space there.',
  'Das Ziel hat das Schreiben abgelehnt. Meist ist es voll; ältere Stände bleiben dort liegen.':
    'The target refused to write. It is usually full; older backups stay there.',
  'Die Übertragung wurde nicht rechtzeitig fertig. In der nächsten Nacht geht es dort weiter, wo sie stehen blieb.':
    'The transfer did not finish in time. It continues the next night where it stopped.',
  'Im Ordner am Ziel liegt etwas, das sich mit dem Schlüssel dieses Geräts nicht öffnen lässt. Nehmen Sie einen anderen Ordner.':
    "The folder at the target holds something that cannot be opened with this device's key. Use a different folder.",
  'Mit diesem Wiederherstellungscode liegt am Ziel keine Sicherung. Prüfen Sie Code und Ordner.':
    'There is no backup at the target for this recovery code. Check the code and the folder.',
  'Diesem Gerät fehlt der Sicherungsschlüssel. Ohne ihn geht nichts hinaus.':
    'This device has no backup key. Nothing is sent without it.',
  'Der gespeicherte Zugang lässt sich nicht mehr lesen. Tragen Sie das Ziel neu ein.':
    'The stored credentials can no longer be read. Enter the target again.',
  'Auf diesem Gerät gibt es noch keinen Stand zum Übertragen.':
    'This device has no backup to transfer yet.',
  'Die letzte Übertragung brach ab, bevor sie fertig war.':
    'The last transfer stopped before it finished.',
  'Der Code ist schon als verwahrt bestätigt und wird hier nicht noch einmal gezeigt. Am Server selbst zeigt ihn das Skript „wiederherstellungscode.sh“.':
    'The code is already confirmed as stored and is not shown here again. On the server itself, the script “wiederherstellungscode.sh” shows it.',
  'Das Ziel hat unerwartet geantwortet. Einzelheiten stehen im Protokoll des Sicherungsdienstes.':
    'The target gave an unexpected response. Details are in the backup service log.',
  '" abgelehnt. Der Lauf ist beendet.': '" rejected. The run has ended.',
  '" freigegeben': '" approved',
  '" ist': '" is',
  '" liegt jetzt bei': '" is now with',
  '" liegt jetzt bei Ihnen.': '" is now with you.',
  '(Ordner)': '(folder)',
  '(Test)': '(test)',
  'Inhalte ·': 'Content ·',
  '(ein Konto anlegen, falls es keines gibt)': '(create an account if you do not have one)',
  '(erfüllt nicht alle Fähigkeiten)': '(does not meet all capabilities)',
  '(erledigt)': '(done)',
  '(keine Ausgabe)': '(no output)',
  '(prefers-color-scheme: dark)': '(prefers-color-scheme: dark)',
  '(prüfen)': '(check)',
  ') lässt sich wieder holen.': ') can be restored.',
  ') läuft nicht wieder': ') is not running again',
  '). Es sichert vorher, und scheitert die Sicherung, ändert sich nichts. Wird die neue Fassung nicht gesund, kehrt es von selbst zur vorigen zurück. In dieser Zeit ist das Gerät einige Minuten nicht erreichbar.':
    '). It makes a backup first, and if the backup fails, nothing changes. If the new version fails its health check, it returns to the previous one by itself. During this time the device is unreachable for a few minutes.',
  '). Meist zeigt der Name auf eine Adresse im Haus; klären Sie die Adresse mit dem Entwickler der App.':
    "). The name usually points to an address in the building; clarify the address with the app's developer.",
  ', 1 Feld geändert': ', 1 field changed',
  ', Grenze einstellen': ', set limit',
  ', Live': ', live',
  ', Pflicht': ', required',
  ', Schlüssel endet auf': ', key ends in',
  ', Test': ', test',
  ', alle liegen bei Ihnen': ', all with you',
  ', auf dem Gerät frei': ', free on the device',
  ', bereit': ', ready',
  ', dann': ', then',
  ', darunter eine Ziffer': ', including a digit',
  ', davon': ', of whom',
  ', die die App nicht eingetragen hat': ', which the app has not registered',
  ', im Test': ', in test',
  ', liegt bei Ihnen': ', with you',
  ', läuft seit': ', running for',
  ', ohne Schlüssel': ', no key',
  ', schaltet dann Fassung': ', then makes version',
  ', um': ', at',
  ', unbegrenzt erlaubt': ', unlimited allowed',
  ', verschlüsselt': ', encrypted',
  '. Das ist ein Tausch: dieselbe Rückfrage bringt':
    '. This is a swap: the same confirmation brings',
  '. Der Lauf läuft weiter.': '. The run continues.',
  '. Dieses Startpasswort wird nur jetzt angezeigt.': '. This initial password is shown only now.',
  '. Ein Abgleich, der mehr bringen würde, als die Grenze erlaubt, wird abgewiesen. Projekte teilen sich die Grenze ihres Bereichs.':
    '. A sync that would add more than the limit allows is rejected. Projects share the limit of their area.',
  '. Ein Reset, der etwas stehen lässt, behauptet Vollständigkeit, die er nicht hat.':
    '. A reset that leaves something behind claims a completeness it does not have.',
  '. Im Test wartet Fassung': '. In test, waiting: version',
  '. Jede Nacht kommt einer dazu, der nur Geändertes schreibt; aufbewahrt werden':
    '. Each night one is added that writes only what changed; kept are',
  '. Sie steht unten in der Liste.': '. It is in the list below.',
  '. Solange geht nichts Zweites.': '. Until then nothing else can run.',
  '. Test und Live zählen zusammen.': '. Test and live count together.',
  '/chat/completions': '/chat/completions',
  '1 1 14rem': '1 1 14rem',
  '1 Adresse': '1 address',
  '1 Eintrag': '1 item',
  '1 Feld': '1 field',
  '1 Freigabe liegt bei anderen': '1 approval is with others',
  '1 Lauf': '1 run',
  '1 Person': '1 person',
  '1 Schritt': '1 step',
  '1 Stunde': '1 hour',
  '1 Tag': '1 day',
  '1 Testperson': '1 test person',
  '1 Versuch': '1 attempt',
  '1 davon ist': '1 of them is',
  '10px clamp(16px, 4vw, 24px) 24px': '10px clamp(16px, 4vw, 24px) 24px',
  '1px solid var(--ara-kante)': '1px solid var(--ara-kante)',
  '1px solid var(--border)': '1px solid var(--border)',
  ': Adresse kopieren': ': copy address',
  ': das hängt das Gerät an.': ', the device appends it.',
  ': erledigt': ': done',
  ': läuft auf diesem Gerät im Haus und hostet Ihre Apps; Daten, Modelle und Protokolle verlassen es nicht.':
    ': runs on this device in your premises and hosts your apps; data, models and logs do not leave it.',
  ': setzen unter Verwaltung, Apps,': ': set under Administration, Apps,',
  '; die Grenze muss mindestens so groß sein.': '; the limit must be at least that large.',
  '; leer lassen, um ihn zu behalten': '; leave empty to keep it',
  '; niemand kann ihn entscheiden.': '; nobody can decide it.',
  Abgebrochen: 'Cancelled',
  'Abgelehnt von': 'Rejected by',
  'Abgeschlossen!': 'Done!',
  Abgleich: 'Sync',
  'Ablauf prüfen': 'Run a check',
  Ablehnen: 'Reject',
  'Ablehnen mit Grund': 'Reject with reason',
  'Achtung: Während dieser Dienst neu startet, ist diese Oberfläche kurz nicht erreichbar.':
    'Caution: While this service restarts, this interface is briefly unreachable.',
  Adresse: 'Address',
  'Adresse (OpenAI-kompatibel)': 'Address (OpenAI-compatible)',
  Adressen: 'addresses',
  Aktionen: 'Actions',
  Aktualisieren: 'Refresh',
  Aktualisierung: 'Update',
  'Aktualisierungen spielt Ihr Betreuer auf dieses Gerät ein, nicht diese Seite.':
    'Updates are installed on this device by your administrator, not by this page.',
  'Aktuelles Passwort eingeben': 'Enter current password',
  'Alle Apps Ihres Geräts, nach Abteilung.': 'All apps on your device, by department.',
  'Alle Daten dieses Geräts werden durch den Stand von':
    'All data on this device will be replaced by the snapshot from',
  'Alle Flow-Läufe mit ihren Schritten, offene Freigaben und die Aufträge an die Sprachmodelle sind danach weg. Apps, Personen, Einstellungen, Firmenordner, Sicherungen und Modelle bleiben.':
    'All flow runs with their steps, open approvals and the jobs for the language models are gone afterwards. Apps, people, settings, company folder, backups and models are kept.',
  'Alle Sitzungen auf allen Geräten werden beendet, auch diese.':
    'All sessions on all devices will be ended, including this one.',
  'Alle anzeigen': 'Show all',
  'Alle geprüften Modelle sind installiert. Ein weiteres Modell':
    'All checked models are installed. Another model',
  'Alle lesen diesen Ordner, Administratoren schreiben.':
    'Everyone reads this folder, administrators write.',
  'Alles ersetzen': 'Replace everything',
  'Alles ist bei den Mitarbeitern angekommen.': 'Everything has reached the employees.',
  'Alles läuft.': 'Everything is running.',
  'Als Standard setzen': 'Set as default',
  'Am Gerät: bleibt auf dem Gerät, nur die Apps lesen ihn':
    'On the device: stays on the device, only apps read it',
  'An Datei anhängen': 'Append to file',
  'An die alte Stelle zurückholen': 'Restore to the old place',
  'An: der Agent bekommt zu jeder Rückmeldung auch das Bildschirmfoto mit der markierten Stelle.':
    'On: the agent also receives the screenshot with the marked spot for each piece of feedback.',
  Anbieter: 'Provider',
  'Anderes Logo wählen': 'Choose another logo',
  'Angemeldet wird mit der E-Mail. Das Startpasswort zeigt Arasul danach einmal.':
    'Sign-in uses the email. Arasul then shows the initial password once.',
  'Anmelden mit': 'Sign in with',
  'Anmeldung läuft …': 'Signing in …',
  'Anmeldung mit': 'Sign-in with',
  'Anmeldung wird geprüft …': 'Checking sign-in …',
  'Antwort sha256': 'Answer sha256',
  'App entfernen': 'Remove app',
  'App wählen': 'Choose app',
  'App-Route aufrufen': 'Call app route',
  'Apps auf diesem Gerät': 'Apps on this device',
  'Apps baut Ihr Partner und bringt sie auf das Gerät. Sobald eine ankommt, steht sie hier, zuerst in Test.':
    'Your partner builds apps and brings them to the device. Once one arrives, it appears here, first in test.',
  'Apps kommen vom Partner, der sie mit dem Ara-Kit gebaut und auf das Gerät gerollt hat. Sobald eine da ist, steht sie hier als Spalte.':
    'Apps come from the partner who built them with the Ara-Kit and rolled them onto the device. As soon as one is there, it appears here as a column.',
  'Inhalte, Apps, Befehle, Konto suchen': 'Search content, apps, commands, account',
  Arasul: 'Arasul',
  'Arasul denkt nach': 'Arasul is thinking',
  'Arasul sichert zuerst die Daten von': 'Arasul first backs up the data of',
  'Arbeitsspeicher knapp': 'Memory low',
  'Arbeitsspeicher voll': 'Memory full',
  'Arbeitsspeicher wird knapp': 'Memory running low',
  Argumente: 'Arguments',
  'Art des Flows': 'Kind of flow',
  'Auch die heruntergeladenen Modelle löschen. Ohne Modelle antwortet das Gerät erst wieder, wenn sie neu heruntergeladen sind.':
    'Also delete the downloaded models. Without models the device only responds again once they have been downloaded anew.',
  Auf: 'On',
  'Auf dem Datenträger': 'On the drive',
  'Auf dem Datenträger ist zu wenig Platz für die Kopie. Räumen Sie ihn auf oder nehmen Sie einen größeren.':
    'There is not enough space on the drive for the copy. Clear it out or use a larger one.',
  'Auf den Datenträger legen': 'Save to drive',
  'Auf diesem Gerät': 'On this device',
  'Auf diesem Gerät liegt noch kein Modell. Die Ansicht „Modelle“ lädt eines.':
    'There is no model on this device yet. The „Models“ view loads one.',
  'Auf diesem Gerät liegt noch kein Modell. Unten lässt sich eines hinzufügen.':
    'There is no model on this device yet. You can add one below.',
  'Auf diesem Gerät läuft kein Firmenordner': 'No company folder runs on this device',
  'Auf welchen Stand?': 'Which snapshot?',
  'Auftrag an das Modell': 'Task for the model',
  'Aus dem Paket': 'From the package',
  'Aus. Das Gerät ist nur im Firmennetz erreichbar.':
    'Off. The device is reachable only on the company network.',
  'Aus. Das Gerät ist nur im privaten Netz erreichbar.':
    'Off. The device is reachable only on the private network.',
  'Aus. Das Gerät ist öffentlich im Internet erreichbar.':
    'Off. The device is publicly reachable on the internet.',
  'Aus. Das Gerät spielt nichts von selbst ein.': 'Off. Nothing is installed automatically.',
  'Aus: der Agent bekommt Text, Seite und Person, das Bildschirmfoto bleibt am Gerät.':
    'Off: the agent receives text, page and person; the screenshot stays on the device.',
  'Auskunft herunterladen': 'Download report',
  'Auskunft liegt auf „': 'Report saved to “',
  'Auskunft und Export': 'Access report and export',
  'Auskunft über': 'Data access report on',
  Auslieferungszustand: 'Factory state',
  Auslöser: 'Trigger',
  Ausschalten: 'Turn off',
  'Auswahl zurücksetzen': 'Reset selection',
  'Auth check failed (': 'Auth check failed (',
  'Auth check failed (network error)': 'Auth check failed (network error)',
  Bau: 'Build',
  'Bausteine werden geladen …': 'Loading components …',
  Bearbeiten: 'Edit',
  Beendet: 'Finished',
  Befehle: 'Commands',
  'Begründung für die Ablehnung von': 'Reason for rejecting',
  'Begründung (freiwillig): sie steht danach dabei.':
    'Reason (optional): it is shown with the decision.',
  'Begründung zur Wahl bei': 'Reason for the choice on',
  'Bei der ersten Anmeldung wählen Sie ein eigenes Passwort.':
    'At your first sign-in you choose your own password.',
  'Bei einem Anbieter': 'With a provider',
  'Belegt sind': 'Used:',
  'Benachrichtigung schließen': 'Dismiss notification',
  Benutzername: 'Username',
  'Benutzername erforderlich': 'Username required',
  'Benutzername oder E-Mail': 'Username or email',
  'Benutzername oder Passwort ist falsch.': 'Username or password is incorrect.',
  Bereich: 'Area',
  'Bereich (Ebene 1): Rechte je Person, gilt für alles darunter':
    'Area (level 1): permissions per person, apply to everything below',
  'Bereich anlegen': 'Create area',
  'Bereich wählen': 'Choose area',
  'Bestätigt von': 'Confirmed by',
  'Betrieben mit': 'Powered by',
  Bibliothek: 'Library',
  'Bildschirmfotos an den Agenten': 'Screenshots to the agent',
  'Bildschirmfotos zu': 'Screenshots for',
  Bis: 'Until',
  'Bisheriges Passwort': 'Current password',
  'Bitte Passwort bestätigen': 'Please confirm the password',
  'Bitte alle Felder und Anforderungen prüfen': 'Please check all fields and requirements',
  'Bitte das Gerät unter der Adresse öffnen, die der Administrator genannt hat.':
    'Please open the device at the address the administrator gave you.',
  'Bitte die Netzwerkverbindung prüfen.': 'Please check the network connection.',
  'Bitte die Seite neu laden und noch einmal versuchen.': 'Please reload the page and try again.',
  'Bitte gleich noch einmal versuchen.': 'Please try again shortly.',
  'Bitte in einer Minute noch einmal versuchen.': 'Please try again in a minute.',
  'Bitte kurz warten, bevor dieser Dienst wieder neu startet':
    'Please wait briefly before restarting this service again',
  'Bitte wählen Sie eine Bilddatei.': 'Please choose an image file.',
  'Braucht Ihre Aufmerksamkeit': 'Needs your attention',
  Brotkrumen: 'Breadcrumb',
  'Dafür fehlt Ihnen die Berechtigung.': 'You do not have permission for this.',
  'Damit der Browser beide Adressen ohne Warnung öffnet, das Zertifikat einmal auf den Rechnern der Firma installieren.':
    "So the browser opens both addresses without a warning, install the certificate once on the company's computers.",
  'Danach melden Sie sich einmal neu an.': 'Afterwards you sign in again once.',
  'Darin liegen schon': 'Already contains',
  'Das Bild der App in der Leiste. Bringt die App keines mit, wählen Sie es hier.':
    "The app's image in the sidebar. If the app does not bring one, choose it here.",
  'Das Bild ließ sich nicht verarbeiten.': 'The image could not be processed.',
  'Das Dokument ließ sich nicht öffnen.': 'The document could not be opened.',
  'Das Einspielen wird übergeben': 'Installation is being handed over',
  'Das Gerät antwortet gerade nicht. Läuft eine Aktualisierung, ist das erwartbar: es startet sich dabei selbst neu. Diese Seite bitte offen lassen.':
    'The device is not responding right now. If an update is running, that is expected: the device restarts itself. Please keep this page open.',
  'Das Gerät hat die Anfrage nicht beantwortet. Versuchen Sie es gleich noch einmal.':
    'The device did not answer the request. Try again shortly.',
  'Das Gerät hat nicht rechtzeitig geantwortet.': 'The device did not respond in time.',
  'Das Gerät hat zu lange nicht geantwortet. Das Zurückholen kann trotzdem noch laufen; sehen Sie in ein paar Minuten nach.':
    'The device took too long to respond. The restore may still be running; check again in a few minutes.',
  'Das Gerät hat zu lange nicht geantwortet. Die Sicherung kann trotzdem weiterlaufen; die Liste unten sagt in ein paar Minuten, was daraus geworden ist.':
    'The device took too long to respond. The backup may still be running; the list below will show in a few minutes what became of it.',
  'Das Gerät ist auf den Stand von': 'The device is back to the snapshot from',
  'Das Gerät ist beim Umschalten einige Minuten nicht erreichbar. Diese Seite bitte offen lassen und das Gerät nicht ausschalten.':
    'The device is unreachable for a few minutes while switching. Please leave this page open and do not switch the device off.',
  'Das Gerät ist danach von unterwegs nicht mehr erreichbar. Im Firmennetz':
    'After this the device is unreachable when you are away. On the office network',
  'Das Gerät ist gerade nicht bereit.': 'The device is not ready right now.',
  'Das Gerät ist nicht vollständig zurückgekommen.': 'The device was not fully restored.',
  'Das Gerät kann das gerade nicht. Bitte versuchen Sie es gleich noch einmal.':
    'The device cannot do this right now. Please try again shortly.',
  'Das Gerät läuft einwandfrei. Die Selbstheilung musste bisher nicht eingreifen.':
    'The device is running fine. Self-healing has not had to step in so far.',
  'Das Gerät nimmt unter dieser Adresse keine Anmeldung an.':
    'The device does not accept sign-ins at this address.',
  'Das Gerät sichert vorher und ist beim Umschalten einige Minuten nicht erreichbar. Geht etwas schief, kehrt es von selbst zur jetzigen Fassung zurück.':
    'The device makes a backup first and is unreachable for a few minutes while switching. If anything goes wrong, it returns to the current version by itself.',
  'Das Gerät wird geprüft': 'The device is being checked',
  'Das Konto ließ sich nicht anlegen. Bitte versuchen Sie es noch einmal.':
    'The account could not be created. Please try again.',
  'Das Konto, die Läufe, die eigenen Schlüssel und die Freigaben der Person werden gelöscht, und das ist nicht umkehrbar. Die Schlüssel der Apps, die sie eingespielt hat, bleiben und gehören danach Ihnen. Protokolle bleiben ohne Namen stehen. Wer nur aussperren will, sperrt unter Personen.':
    'The account, runs, personal keys and approvals of the person are deleted, and this cannot be undone. The keys of the apps they deployed stay and become yours. Logs are kept without names. If you only want to lock someone out, block them under People.',
  'Das Kopieren auf den Datenträger ist fehlgeschlagen.': 'Copying to the drive failed.',
  'Das Logo darf höchstens 256 KB groß sein.': 'The logo may be 256 KB at most.',
  'Das Logo muss eine PNG-, JPEG- oder WebP-Datei sein.':
    'The logo must be a PNG, JPEG or WebP file.',
  'Das Modell für „': 'The model for "',
  'Das Modell passt nicht auf dieses Gerät.': 'The model does not fit on this device.',
  'Das Paket wird ausgepackt': 'The package is being unpacked',
  'Das Paket wird geholt und geprüft': 'The package is being fetched and checked',
  'Das Passwort erfüllt die Regeln.': 'The password meets the rules.',
  'Das Passwort ließ sich nicht ändern.': 'The password could not be changed.',
  'Das Recht ließ sich nicht setzen.': 'The permission could not be set.',
  'Das Terminal gehört zum Recht in der Werkstatt.':
    'The terminal comes with the permission in the workshop.',
  'Das Terminal ließ sich nicht öffnen': 'The terminal could not be opened',
  'Das Zertifikat ließ sich nicht laden.': 'The certificate could not be loaded.',
  'Das Ziel war voll: der älteste Stand ist entfallen, damit der neue Platz hat.':
    'The destination was full: the oldest snapshot was dropped to make room for the new one.',
  'Das bisherige Passwort gilt danach nicht mehr, und alle angemeldeten Rechner':
    'The previous password stops working, and all signed-in computers',
  'Das bisherige Passwort stimmt nicht.': 'The current password is incorrect.',
  'Das echte Zurückholen steht im Abschnitt darunter: eine App, ein Bereich des Firmenordners oder das ganze Gerät.':
    'The actual restore is in the section below: an app, an area of the company folder or the whole device.',
  'Das ersetzt alles auf diesem Gerät. Für eine einzelne App oder einen Bereich wählen Sie oben das Passende.':
    'This replaces everything on this device. For a single app or area, choose the matching option above.',
  'Das ganze Gerät': 'The whole device',
  'Das ganze Gerät zurückholen …': 'Restore the whole device …',
  'Das gibt es nicht mehr.': 'This no longer exists.',
  'Das ging nicht': 'That did not work',
  'Das hat nicht geklappt. Bitte versuchen Sie es noch einmal.':
    'That did not work. Please try again.',
  'Das hat sich inzwischen geändert. Bitte laden Sie neu und versuchen Sie es noch einmal.':
    'This has changed in the meantime. Please reload and try again.',
  'Das holt das Programm zurück, nicht die Daten. Das Gerät ist einige Minuten nicht erreichbar.':
    'This restores the program, not the data. The device is unreachable for a few minutes.',
  'Das ist die neueste Fassung.': 'This is the latest version.',
  'Das ließ sich nicht prüfen.': 'That could not be checked.',
  'Das ließ sich nicht starten.': 'That could not be started.',
  'Das ließ sich nicht umstellen.': 'That could not be changed.',
  'Das lässt sich nicht rückgängig machen. Was hier verschwindet, ist nur noch in einer Sicherung vorhanden.':
    'This cannot be undone. What disappears here only exists in a backup.',
  Datei: 'file',
  'Datei bearbeiten': 'Edit file',
  'Datei hierher ziehen oder auswählen': 'Drag a file here or choose one',
  'Datei mit Auftrag an das Modell lesen': 'Read file with the task for the model',
  'Datei schreiben': 'Write file',
  Dateien: 'files',
  'Dateien lesen': 'Read files',
  'Dateien suchen': 'Search files',
  'Dateien,': 'files,',
  Daten: 'Data',
  'Daten zurück': 'Data restore',
  'Datenbank aufgeräumt': 'Database cleaned up',
  'Datenbank braucht Wartung': 'Database needs maintenance',
  'Datenbank eingerichtet': 'Database set up',
  'Datenbank erweitert': 'Database extended',
  'Datenbank stark belegt': 'Database heavily used',
  'Datenträger „': 'Drive “',
  'Datum wählen': 'Choose date',
  'Davon neu': 'Of which new',
  Davor: 'Before',
  'Den Schlüssel kopieren und unten einfügen': 'Copy the key and paste it below',
  'Der Ablauf wurde geprüft.': 'The process was checked.',
  'Der Bereich „': 'The area “',
  'Der Datenträger ist angesteckt, lässt sich aber nicht beschreiben. Möglicherweise ist er schreibgeschützt.':
    'The drive is connected but cannot be written to. It may be write-protected.',
  'Der Datenträger wurde nicht erkannt. Stecken Sie ihn neu an.':
    'The drive was not recognised. Reconnect it.',
  'Der Dienst ließ sich nicht neu starten. Versuchen Sie es in einer Minute noch einmal.':
    'The service could not be restarted. Try again in a minute.',
  'Der Entwickler hat zu dieser Fassung nichts geschrieben.':
    'The developer wrote nothing for this version.',
  'Der Fernzugriff ist an.': 'Remote access is on.',
  'Der Fernzugriff ist aus.': 'Remote access is off.',
  'Der Fernzugriff läuft über Tailscale. Das Gerät installiert es einmal selbst; das dauert ein bis zwei Minuten und braucht eine Verbindung ins Internet.':
    'Remote access runs over Tailscale. The device installs it once by itself; this takes one to two minutes and needs an internet connection.',
  'Der Fernzugriff läuft über Tailscale. Legen Sie in Ihrem Konto dort einen Schlüssel an und fügen Sie ihn hier ein.':
    'Remote access runs over Tailscale. Create a key in your account there and paste it here.',
  'Der Fingerabdruck kennzeichnet dieses Gerät. Wer eine Lizenz an das Gerät bindet, braucht diesen Wert.':
    'The fingerprint identifies this device. Anyone binding a licence to the device needs this value.',
  'Der Firmenordner ist auf diesem Gerät nicht eingeschaltet. Ihr Betreuer schaltet ihn ein.':
    'The company folder is not switched on on this device. Your administrator switches it on.',
  'Der Firmenordner ist gerade nicht erreichbar': 'The company folder is currently unreachable',
  'Der Flow ist aus, der Zeitplan startet nichts.': 'The flow is off, the schedule starts nothing.',
  'Der Flow nennt keines; dann gilt das Standardmodell des Geräts.':
    "The flow names none; the device's default model then applies.",
  'Der Hauptordner fällt erst, wenn kein anderer Ordner mehr besteht.':
    'The main folder is removed only when no other folder exists.',
  'Der Hauptordner „firma“ steht. Alle lesen ihn, Administratoren schreiben.':
    'The main folder „firma“ is in place. Everyone reads it, administrators write.',
  'Der Knopf oben legt die erste an. Danach steht sie hier mit Datum und Uhrzeit.':
    'The button above creates the first one. After that it appears here with date and time.',
  'Der Lauf hört vor seinem nächsten Schritt auf. Was er schon getan hat, bleibt stehen.':
    'The run stops before its next step. What it has already done stays.',
  'Der Lauf ist gescheitert. Öffnen Sie ihn, dort steht der Grund.':
    'The run failed. Open it to see the reason.',
  'Der Lauf ließ sich nicht laden.': 'The run could not be loaded.',
  'Der Papierkorb ist leer': 'The trash is empty',
  'Der Papierkorb ließ sich gerade nicht lesen. Versuchen Sie es in einer Minute noch einmal.':
    'The trash could not be read just now. Try again in a minute.',
  'Der Papierkorb von „': 'The trash of “',
  'Der Partner hat „': 'The partner has set „',
  'Der Prompt dieses Flows verlässt dann das Haus.': "This flow's prompt then leaves the building.",
  'Der Rechner kommt danach nicht mehr an Ihre Apps.':
    'The computer will no longer have access to your apps afterwards.',
  'Der Schlüssel dieses Geräts passt nicht zur letzten Sicherung':
    "This device's key does not match the last backup",
  'Der Schlüssel einer App gehört jetzt Ihnen, die App läuft weiter':
    'The key of an app is now yours, and the app keeps running',
  'Der Server-Teil der': 'The server part of',
  'Der Termin': 'The appointment',
  'Der Test spielt die neueste Sicherung in eine Wegwerf-Datenbank und zählt nach. Er fasst den Betrieb nicht an und dauert wie eine Sicherung einige Minuten.':
    'The test restores the latest backup into a throwaway database and counts the contents. It does not touch live operation and takes a few minutes, like a backup.',
  'Der Weg zurück': 'The way back',
  'Der Werksreset ist gesperrt.': 'The factory reset is blocked.',
  'Der Wiederherstellungstest ist durchgelaufen: die neueste Sicherung lässt sich zurückspielen.':
    'The restore test passed: the latest backup can be restored.',
  'Der Wiederherstellungstest ist gescheitert. Die Sicherungen dieses Geräts sind damit nicht belegt.':
    'The restore test failed. The backups of this device are therefore unverified.',
  'Der Zeitplan von „': 'The schedule of "',
  'Der Zustand des Geräts ließ sich gerade nicht abfragen.':
    'The device status could not be retrieved just now.',
  'Der Zustand ließ sich gerade nicht abfragen; hier steht der zuletzt bekannte.':
    'The status could not be queried just now; the last known one is shown.',
  'Der jetzige Stand ist vorher gesichert. Mit ihm lässt sich dieses Zurückholen rückgängig machen.':
    'The current state was backed up first. You can use it to undo this restore.',
  'Der jetzige Stand ließ sich nicht sichern. Deshalb wurde nichts zurückgeholt.':
    'The current state could not be backed up. Nothing was restored.',
  'Der letzte Administrator bleibt.': 'The last administrator stays.',
  'Der oberste Ordner „Firma“. Alle lesen ihn, Administratoren schreiben.':
    'The top folder „Firma“. Everyone reads it, administrators write.',
  Deutsch: 'Deutsch',
  Die: 'The',
  'Die Anmeldung ist aus technischen Gründen gescheitert.': 'Sign-in failed for technical reasons.',
  'Die Anwendung ist auf einen unerwarteten Fehler gestoßen.':
    'The application ran into an unexpected error.',
  'Die App bringt ihr Symbol selbst mit.': 'The app brings its own icon.',
  'Die App erreicht': 'The app reaches',
  'Die App hat das Ergebnis übernommen.': 'The app has accepted the result.',
  'Die App hat den Empfang wieder nicht bestätigt.': 'The app again did not confirm receipt.',
  'Die App „': 'The app “',
  'Die App-Liste ließ sich nicht laden.': 'The app list could not be loaded.',
  'Die Apps im Rahmen folgen Ihrer Wahl.': 'Apps in the frame follow your choice.',
  'Die Datei ist zu groß.': 'The file is too large.',
  'Die Datei ließ sich nicht lesen.': 'The file could not be read.',
  'Die Dateien im Bereich „': 'The files in the area “',
  'Die Datenbank ist zurück (': 'The database is restored (',
  'Die Datenbank wurde nicht zurückgeholt.': 'The database was not restored.',
  'Die Datenträger lassen sich gerade nicht abfragen.': 'The drives cannot be queried right now.',
  'Die Eingabe passt nicht. Bitte prüfen Sie sie und versuchen Sie es noch einmal.':
    'The input is not valid. Please check it and try again.',
  'Die Fassung davor (': 'The previous version (',
  'Die Flow-Datei ließ sich nicht laden.': 'The flow file could not be loaded.',
  'Die Flows rechnen jetzt mit': 'Flows now use',
  'Die Freigaben ließen sich nicht laden.': 'The approvals could not be loaded.',
  'Die Grenze ist größer als der freie Platz des Geräts. Der Bereich ist dann voll, wenn das Gerät voll ist, nicht erst an der Grenze.':
    'The limit is larger than the free space on the device. The area is full when the device is full, not only at the limit.',
  'Die Grenze ist mindestens 1 MB.': 'The limit is at least 1 MB.',
  'Die Grenze von „': 'The limit of “',
  'Die KI hat': 'The AI found',
  'Die Kopie auf dem Datenträger ist': 'The copy on the storage drive is',
  'Die Kopie auf einen Datenträger ist an diesem Gerät abgeschaltet.':
    'Copying to a drive is switched off on this device.',
  'Die Liste ließ sich nicht laden.': 'The list could not be loaded.',
  'Die Lizenz ist abgelaufen': 'The licence has expired',
  'Die Lizenz ist abgelaufen.': 'The license has expired.',
  'Die Lizenz ist eine Zeile Text. Sie wird geprüft, bevor sie gilt; eine, die nicht besteht, ändert nichts.':
    'The licence is one line of text. It is checked before it applies; one that fails changes nothing.',
  'Die Lizenz ist fast ausgeschöpft.': 'The license is almost used up.',
  'Die Lizenz ließ sich nicht laden.': 'The licence could not be loaded.',
  'Die Lizenz läuft in': 'The license expires in',
  'Die Läufe ließen sich nicht laden.': 'The runs could not be loaded.',
  'Die Modelle der Schritte ließen sich nicht laden.':
    'The models of the steps could not be loaded.',
  'Die Modelle dieses Geräts und die Flows, die sie nutzen. Das Gerät lädt und entlädt sie selbst, je nach Nutzung.':
    'The models on this device and the flows that use them. The device loads and unloads them itself, depending on use.',
  'Die Modelle liegen noch auf der Platte.': 'The models are still on the disk.',
  'Die Navigation dieser Anwendung.': 'The navigation of this application.',
  'Die Oberfläche und die Apps im Rahmen. Ohne Wahl gilt die Sprache Ihres Browsers.':
    "The interface and the apps inside it. If you don't choose, your browser's language is used.",
  'Die Ordner der Firma auf dem Gerät, und wer darin liest oder schreibt.':
    "The company's folders on the device, and who reads or writes in them.",
  'Die Ordner ließen sich nicht laden.': 'The folders could not be loaded.',
  'Die Person kommt danach nicht mehr herein, angemeldete Rechner werden abgemeldet.':
    'The person can no longer get in, and signed-in computers are signed out.',
  'Die Prüfung ist fehlgeschlagen.': 'The check failed.',
  'Die Rechte ließen sich nicht laden.': 'The permissions could not be loaded.',
  'Die Sicherung ist nicht durchgelaufen.': 'The backup did not complete.',
  'Die Sicherungs-SSD fehlt seit': 'The backup SSD has been missing for',
  'Die Stufen ließen sich nicht laden.': 'The levels could not be loaded.',
  'Die Teile des Geräts, die im Hintergrund laufen. Hier sehen Sie ihren Zustand und starten einen bei Bedarf neu.':
    'The parts of the device that run in the background. Here you see their status and restart one if needed.',
  'Die Verbindung zu': 'The connection to',
  'Die Verbindungen ließen sich nicht laden.': 'The connections could not be loaded.',
  'Die anderen Sitzungen ließen sich nicht beenden. Sie werden hier abgemeldet.':
    'The other sessions could not be ended. You will be signed out here.',
  'Die beiden Eingaben stimmen nicht überein.': 'The two entries do not match.',
  'Die eingespielte Lizenz gilt nicht': 'The installed licence is not valid',
  'Die letzte Sicherung ist durchgelaufen und nicht veraltet.':
    'The last backup completed and is not outdated.',
  'Die letzte Sicherung ist fehlgeschlagen.': 'The last backup failed.',
  'Die letzte Sicherung ist älter als ein Tag.': 'The last backup is more than a day old.',
  'Die letzten 200 Zeilen, die die App über sich aufgeschrieben hat.':
    'The last 200 lines the app has written about itself.',
  'Die letzten Änderungen ließen sich gerade nicht lesen. Versuchen Sie es in einer Minute noch einmal.':
    'The latest changes could not be read just now. Try again in a minute.',
  'Die neue Fassung wird gebaut, das Gerät läuft solange weiter':
    'The new version is being built, the device keeps running meanwhile',
  'Die Übersicht ließ sich nicht laden. Die Datei enthält trotzdem alles.':
    'The overview could not be loaded. The file still contains everything.',
  'Dienst angehalten und neu gestartet': 'Service stopped and restarted',
  'Dienst ausgefallen': 'Service failed',
  'Dienst fällt wiederholt aus': 'Service keeps failing',
  'Dienst ließ sich nicht wiederherstellen': 'Service could not be restored',
  'Dienst läuft wieder': 'Service running again',
  'Dienst neu gestartet': 'Service restarted',
  'Dienst neu starten?': 'Restart service?',
  'Dienst wurde ersetzt': 'Service was replaced',
  Dienste: 'Services',
  'Diese Adresse gibt es nicht.': 'This address does not exist.',
  'Diese App hat keinen Server-Teil, der etwas aufschreiben könnte.':
    'This app has no server part that could write anything down.',
  'Diese App ließ sich nicht laden.': 'This app could not be loaded.',
  'Diese App nennt kein Symbol und erscheint in der Leiste als Fenster. Wählen Sie eines.':
    'This app has no icon and appears in the bar as a window. Choose one.',
  'Diese Fassung bringt keine Flows mit.': 'This version brings no flows.',
  'Diese Seite konnte nicht geladen werden': 'This page could not be loaded',
  'Diese Sitzung wird gleich beendet, danach startet die Ersteinrichtung.':
    'This session will end shortly, then the initial setup starts.',
  'Diesen Lauf einzeln öffnen (Link)': 'Open this run individually (link)',
  'Dieser Lauf hat noch keinen Schritt geschrieben.': 'This run has not written any step yet.',
  'Dieser Ordner bleibt auf dem Gerät und erscheint bei keiner Person. Nur Flows und Apps am Gerät lesen ihn.':
    'This folder stays on the device and appears for no person. Only flows and apps on the device read it.',
  'Dieses Format kann hier nicht angezeigt werden.': 'This format cannot be shown here.',
  'Dieses Gerät': 'This device',
  'Dieses Gerät hat noch kein Zertifikat.': 'This device has no certificate yet.',
  'Dieses Gerät hat noch nie gesichert.': 'This device has never backed up.',
  'Dieses Konto ist der erste Administrator dieses Geräts. Danach ist diese Seite gesperrt.':
    'This account is the first administrator of this device. After that this page is locked.',
  'Dieses Konto ist stillgelegt. Bitte den Administrator ansprechen.':
    'This account has been deactivated. Please contact the administrator.',
  Dokument: 'Document',
  Dokumentanzeige: 'Document viewer',
  'Dunkel einschalten': 'Dark mode',
  'Dunkle Flächen, ruhig am Abend': 'Dark surfaces, easy on the eyes in the evening',
  'E-Mail': 'Email',
  'Ein Abgleich, der mehr bringt, wird abgewiesen. Heben Sie die Grenze in der Spalte „Platz“ an':
    'A sync that brings more is rejected. Raise the limit in the „Space“ column',
  'Ein Administrator gibt Apps für einzelne Menschen frei. Sprechen Sie ihn an, wenn Sie sie brauchen.':
    'An administrator approves apps for individual people. Ask them if you need it.',
  'Ein Befehl, danach steht der Rechner in dieser Liste.':
    'One command, then the computer appears in this list.',
  'Ein Bereich ist voll': 'An area is full',
  'Ein Bereich mit Projekten darin geht nicht; räumen Sie ihn von unten.':
    'An area with projects in it cannot be deleted; clear it from the bottom up.',
  'Ein Bereich wird bald voll': 'An area is almost full',
  'Ein Bereich, ein Projekt darin oder ein Ordner, der am Gerät bleibt. Die Rechte vergeben Sie danach am Ordner.':
    'An area, a project within it or a folder that stays on the device. You assign the permissions afterwards on the folder.',
  'Ein Klick auf einen Ordner zeigt, wer ihn mit welcher Stufe sieht. Rechte auf einem Bereich gelten für jedes Projekt darin.':
    'One click on a folder shows who sees it and at which level. Permissions on an area apply to every project in it.',
  'Ein Schritt durfte die Route der App nicht aufrufen. Öffnen Sie den Lauf, dort steht der Grund.':
    "A step was not allowed to call the app's route. Open the run to see the reason.",
  'Ein eigener Schlüssel': 'One personal key',
  'Ein neues Passwort gilt sofort, andere Rechner melden sich danach neu an.':
    'A new password takes effect immediately; other computers then sign in again.',
  'Ein unerwarteter Fehler ist aufgetreten.': 'An unexpected error occurred.',
  'Eine App': 'An app',
  'Eine App startet ihre Flows selbst, von Hand, nach Zeitplan oder auf ein Ereignis.':
    'An app starts its flows itself: by hand, on a schedule or on an event.',
  'Eine App, einen Bereich des Firmenordners oder das ganze Gerät auf einen früheren Stand. Vorher sichert Arasul den jetzigen Stand.':
    'An app, an area of the company folder or the whole device, back to an earlier snapshot. Arasul backs up the current state first.',
  'Eine Sicherung, die nur auf diesem Gerät liegt, überlebt das Gerät nicht.':
    'A backup that exists only on this device does not outlive the device.',
  'Eine neue App erscheint zuerst im Test. Ein Administrator gibt sie frei.':
    'A new app appears in test first. An administrator approves it.',
  'Eine neue Fassung': 'A new version',
  'Eine neue Fassung ist da.': 'A new version is available.',
  'Eine neue Fassung kommt zuerst in Test. Live schalten Sie; vorher sichert Arasul die Daten der App.':
    "A new version goes to test first. You switch it live; before that, Arasul backs up the app's data.",
  'Eine Änderung': 'One change',
  'Einen Bereich anlegen': 'Create an area',
  'Einen Bereich des Firmenordners': 'An area of the company folder',
  'Einen Lauf': 'There is no run',
  'Einen Moment …': 'One moment …',
  'Eines der Modelle, die hier liegen.': 'One of the models stored here.',
  Einheit: 'Unit',
  Einschalten: 'Turn on',
  Einspielen: 'Install',
  'Eintrag im Papierkorb': 'Item in trash',
  'Einträge im Papierkorb': 'Items in trash',
  Einzelheiten: 'Details',
  'Endgültig entfernen': 'Remove permanently',
  'Endgültig entfernen?': 'Remove permanently?',
  'Endgültig leeren': 'Empty permanently',
  'Endgültig löschen': 'Delete permanently',
  'Endgültig wegwerfen': 'Delete permanently',
  English: 'English',
  'Entscheiden darf nur ein Administrator.': 'Only an administrator may decide.',
  'Entscheiden dürfen nur': 'Decisions may only be made by',
  'Entscheidungen und Läufe bleiben stehen, und Sie können sie jederzeit wieder zulassen.':
    'Decisions and runs are kept, and you can allow them back at any time.',
  'Er wird verschlüsselt abgelegt und danach nie wieder angezeigt.':
    'It is stored encrypted and never shown again.',
  'Ereignis „': 'Event „',
  'Erfüllt den App-Standard.': 'Meets the app default.',
  Ergebnis: 'Result',
  'Ergebnis bestätigen': 'Confirm result',
  'Erkannte Felder und Änderungen': 'Recognised fields and changes',
  Erneut: 'Retry',
  'Erneut versuchen': 'Try again',
  'Erneut versuchen ohne Neuladen': 'Try again without reloading',
  'Erste Schritte': 'Getting started',
  'Es fallen beide Stände samt ihren Daten, alle Freigaben, die Schlüssel der App und ihre Dateien auf diesem Gerät. Zurück kommt sie nur, wenn der Partner sie neu einspielt.':
    "Both versions are deleted along with their data, all approvals, the app's keys and its files on this device. It only comes back if the partner deploys it again.",
  'Es fällt der Ordner samt allem, was darin liegt: auf dem Gerät und danach auf jedem Rechner, der ihn hatte. Zurück kommt er nur aus der Sicherung.':
    'The folder is removed along with everything in it: on the device and then on every computer that had it. It only comes back from a backup.',
  'Es gibt gerade keine': 'There are currently no',
  'Es gibt noch keinen Stand. Sichern Sie zuerst.':
    'There is no snapshot yet. Create a backup first.',
  'Es ist ein unerwarteter Fehler aufgetreten. Bitte erneut versuchen.':
    'An unexpected error occurred. Please try again.',
  'Es liegt kein Bericht vor: dieses Gerät hat noch nie gesichert.':
    'There is no report: this device has never backed up.',
  'Es läuft jetzt Fassung': 'Version now running:',
  'Es werden die letzten 50 Ereignisse angezeigt.': 'The last 50 events are shown.',
  'Es wird nur Verschlüsseltes auf den Datenträger kopiert. Die letzte Sicherung war nicht verschlüsselt und blieb deshalb auf dem Gerät.':
    'Only encrypted data is copied to the drive. The last backup was not encrypted and therefore stayed on the device.',
  'Etwas ist schiefgegangen, das Gerät geht auf die vorige Fassung zurück':
    'Something went wrong, the device is reverting to the previous version',
  'Etwas ist schiefgelaufen': 'Something went wrong',
  'Exit-Code': 'Exit code',
  Farbschema: 'Colour scheme',
  Fassung: 'Version',
  Livefassung: 'live version',
  Testfassung: 'test version',
  'Fassung zurück': 'Version restore',
  Fassungen: 'Versions',
  Fehler: 'Error',
  'Fehler am Grafikprozessor': 'GPU error',
  Feld: 'Field',
  'Felder geändert': 'fields changed',
  Fernzugriff: 'Remote access',
  'Fernzugriff ausschalten und diese Sitzung verlieren?':
    'Turn off remote access and lose this session?',
  'Fernzugriff ausschalten?': 'Turn off remote access?',
  'Fernzugriff einschalten': 'Turn on remote access',
  'Fernzugriff getrennt': 'Remote access disconnected',
  'Fernzugriff wieder verbunden': 'Remote access reconnected',
  Fertig: 'Done',
  'Filter zurücksetzen': 'Reset filters',
  'Fingerabdruck und Apps': 'Fingerprint and apps',
  Firmenordner: 'Company folder',
  Flow: 'Flow',
  'Flow ·': 'Flow ·',
  Flows: 'Flows',
  'Freigabe anfordern': 'Request approval',
  Freigaben: 'Approvals',
  'Freigaben liegen bei anderen': 'approvals are with others',
  'Freigaben warten auf Sie': 'Approvals are waiting for you',
  'Freigaben: Apps': 'Approvals: apps',
  Freigabestufen: 'Approval levels',
  'Frist abgelaufen': 'Deadline expired',
  'Frühere Stufe': 'Earlier stage',
  'GB Reserve': 'GB spare',
  'GB belegt': 'GB used',
  'Geben Sie die App unter Verwaltung › Personen für sich frei.':
    'Approve the app for yourself under Administration › People.',
  Gelesen: 'Read',
  'Gelesen wird die Platte, nicht der Bericht der letzten Nacht.':
    "This reads the disk, not last night's report.",
  Gerät: 'Device',
  'Gerät neu gestartet': 'Device restarted',
  'Gerät wird warm': 'Device getting warm',
  'Gerät zu heiß': 'Device too hot',
  'Gerät zu warm': 'Device too warm',
  'Gerät überhitzt': 'Device overheated',
  'Dieses Gerät ist nur im privaten Netz erreichbar. Ist Tailscale das einzige,':
    'This device is reachable only on the private network. If Tailscale is the only one,',
  'erreicht es danach niemand mehr, und einschalten geht nur noch auf dem Server':
    'nobody can reach it after this, and it can be turned on only on the server',
  'selbst, mit „sudo tailscale up“.': 'itself, with “sudo tailscale up”.',
  'Gerät. Einschalten geht dann nur dort.':
    'device on the company network. Turning it on is then possible only there.',
  'Geräte im Tailnet (': 'Devices on the tailnet (',
  Gerätename: 'Device name',
  Gesamt: 'Total',
  Gestartet: 'Started',
  Gestern: 'Yesterday',
  Geändert: 'Changed',
  'Gilt in der Leiste, bis die App mit einer neuen Fassung ein eigenes Symbol mitbringt.':
    'Applies in the bar until the app brings its own icon with a new version.',
  Glas: 'Glass',
  'Google Gemini': 'Google Gemini',
  'Grafikprozessor ausgelastet': 'GPU at full load',
  'Grafikprozessor ließ sich nicht wiederherstellen': 'GPU could not be restored',
  'Grafikprozessor wieder in Ordnung': 'GPU back to normal',
  Grenze: 'Limit',
  'Grenze einstellen': 'Set limit',
  'Grenze von „': 'Limit of “',
  Grund: 'Reason',
  'Guten Tag,': 'Hello,',
  'Gültig bis': 'Valid until',
  HTTP: 'HTTP',
  'Hauptordner anlegen': 'Create main folder',
  'Hell einschalten': 'Light mode',
  'Hell oder dunkel, wie viel Glas Sie sehen und in welcher Sprache. Gilt für Sie auf jedem Rechner.':
    'Light or dark, how much glass you see and in which language. Applies on every computer you sign in to.',
  'Helle Flächen, dunkle Schrift': 'Light surfaces, dark text',
  'Herunterladen abbrechen': 'Cancel download',
  'Herunterladen beginnt…': 'Download starting…',
  'Herunterladen gescheitert': 'Download failed',
  Heute: 'Today',
  'Hier läuft Fassung': 'This device runs version',
  'Hinweis auf die neue Fassung schließen': 'Dismiss the notice about the new version',
  Hinweise: 'Notices',
  Hinzufügen: 'Add',
  'Holt nach…': 'Catching up…',
  'Holt zurück …': 'Restoring …',
  Höchstens: 'At most',
  'Ihr Passwort': 'Your password',
  'Ihr Vorgang': 'Your item',
  'Ihr Zugang zu Arasul': 'Your access to Arasul',
  'Ihr eigenes Recht darauf fällt dabei mit weg.': 'Your own permission on it is removed too.',
  'Ihre Anmeldung ist abgelaufen. Laden Sie Arasul neu und melden Sie sich an.':
    'Your session has expired. Reload Arasul and sign in.',
  'Ihre Apps und was auf Sie wartet.': 'Your apps and what is waiting for you.',
  'Im Baum einen Ordner aufklappen und je Mitarbeiter wählen: keine, lesen oder schreiben.':
    'Expand a folder in the tree and choose per employee: none, read or write.',
  'Im Firmennetz': 'On the office network',
  'Im Test': 'In test',
  'Im Test läuft kein Zeitplan, nur live.': 'No schedule runs in test, only live.',
  'In der Liste suchen …': 'Search the list …',
  'In der Nacht zum': 'On the night of',
  'In keinem Stand steht ein Bereich, den es hier noch gibt':
    'No snapshot contains an area that still exists here',
  'In keinem Stand steht eine App': 'No snapshot contains an app',
  'Inhalte zurücksetzen': 'Reset content',
  'Initialisiere...': 'Initialising...',
  Installieren: 'Install',
  'Je App die Fassung in Test und Live.': 'The version of each app in test and live.',
  'Je Stand die Kennung und was er neu geschrieben hat; darunter die Dateien der Tagesordner von vor den Ständen.':
    'For each snapshot, its ID and what it newly wrote; below that, the files of the daily folders from before the snapshots.',
  'Jede Nacht ein Stand, verschlüsselt, auf dem Gerät und auf dem Datenträger.':
    'One snapshot every night, encrypted, on the device and on the drive.',
  'Jeder Modellaufruf dieser App, auch ohne Flow: wann, für wen, welches Modell, wie lange. Ohne Inhalt.':
    'Every model call from this app, even without a flow: when, for whom, which model, how long. Without content.',
  'Jeder Schritt dieses Laufs mit Eingabe, Ergebnis und Dauer.':
    'Every step of this run with input, result and duration.',
  'Jedes Ergebnis': 'Any result',
  JetPack: 'JetPack',
  'Jetzt laden': 'Load now',
  'Jetzt nachholen': 'Catch up now',
  'Jetzt sichern': 'Back up now',
  'KI-Aufrufe': 'AI calls',
  'Kein Datenträger angesteckt. Eine USB-SSD einfach einstecken, mehr ist nicht nötig.':
    'No drive connected. Just plug in a USB SSD, nothing more is needed.',
  'Kein Dokument ausgewählt.': 'No document selected.',
  'Kein Flow dieser App hat einen Schritt, der ein Modell ruft.':
    'No flow of this app has a step that calls a model.',
  'Kein Flow dieser App nennt eine Freigabestufe.': 'No flow of this app names an approval level.',
  'Kein Flow nutzt es.': 'No flow uses it.',
  'Kein Inhalt.': 'No content.',
  'Kein Lauf mit dieser Auswahl': 'No run matches this selection',
  'Kein Name hinterlegt. Die Anmeldeseite zeigt „': 'No name set. The sign-in page shows “',
  'Kein weiterer Termin in den nächsten Jahren.': 'No further appointment in the coming years.',
  Keine: 'No',
  'Keine Angaben.': 'No details.',
  'Keine Ereignisse': 'No events',
  'Keine Fassung am Gerät.': 'No version on the device.',
  'Keine Standardperson': 'No default person',
  'Keine Verbindung zum Gerät.': 'No connection to the device.',
  'Keine weitere Freigabe liegt bei Ihnen.': 'No further approval is with you.',
  'Keine. Die App erreicht nur ihre Datenbank und das Gerät.':
    'None. The app only reaches its database and the device.',
  Kennung: 'Identifier',
  'Kennung des Stands': 'Snapshot ID',
  'Kommt mit dem Gerät, der App-Standard gilt für sie nicht.':
    'Comes with the device, the app default does not apply to it.',
  Komponente: 'Component',
  'Komponente konnte nicht geladen werden': 'Component could not be loaded',
  'Kontext ab': 'Context from',
  'Konto anlegen': 'Create account',
  'Konto wird angelegt …': 'Creating account …',
  'Kopie außerhalb': 'Off-site copy',
  'Kopieren ging nicht. Den Wert bitte markieren und von Hand kopieren.':
    'Copying failed. Please select the value and copy it by hand.',
  Kritisch: 'Critical',
  'Kritisches Ereignis': 'Critical event',
  'Lade Inhalte...': 'Loading content...',
  'Lade Manifest...': 'Loading manifest...',
  'Laden Sie die Seite neu. Bleibt es so, sprechen Sie Ihren Betreuer an.':
    'Reload the page. If it stays this way, contact your support person.',
  Lauf: 'Cancel run',
  'Lauf abbrechen': 'Cancel run',
  'Legen Sie Ihr Administrator-Konto an, danach ist das Gerät bereit.':
    'Create your administrator account, then the device is ready.',
  'Legen Sie einen Bereich an. Rechte darauf gelten für alles darunter; wer nur ein Projekt sehen soll, bekommt es einzeln.':
    'Create an area. Permissions on it apply to everything below; anyone who should see only one project gets it individually.',
  'Legt an …': 'Creating …',
  'Legt an…': 'Creates…',
  'Leiste, Menüs und Meldungen sind leicht durchscheinend. Mit reduzierter Transparenz sind sie deckend und ruhiger.':
    'The bar, menus and messages are slightly translucent. With reduced transparency they are solid and calmer.',
  'Stände von vor einem Zurückholen, Live-Schalten oder Einspielen entfallen nach':
    'Snapshots from before a restore, going live or an update are deleted after',
  'Tagen. Der neueste davon bleibt bis dahin immer erhalten.':
    'days. The newest of them is always kept until then.',
  'Die Frist gilt auf diesem Gerät ab': 'On this device the limit applies from',
  '. Dann entfällt': '. This deletes',
  'Stand, der älter ist.': 'older snapshot.',
  '. Dann entfallen': '. This deletes',
  'Stände, die älter sind.': 'older snapshots.',
  'Ältere Stände entfallen bald': 'Older snapshots will soon be deleted',
  'Ältere Kopien entfallen bald': 'Older copies will soon be deleted',
  'Dazu liegt': 'There is also',
  'Kopie von vor einem Zurückholen auf dem Gerät,': 'copy from before a restore on the device,',
  '. Auch sie entfällt nach': '. It is deleted after',
  'Dazu liegen': 'There are also',
  'Kopien von vor einem Zurückholen auf dem Gerät, zusammen':
    'copies from before a restore on the device, in total',
  '. Auch sie entfallen nach': '. They are deleted after',
  'Kopie, die älter ist.': 'older copy.',
  'Kopien, die älter sind.': 'older copies.',
  'Ältere Sicherungen': 'Older backups',
  'Diese Sicherungen entfallen nie von selbst. Brauchen Sie sie nicht mehr, löschen Sie sie hier.':
    'These backups are never deleted automatically. If you no longer need them, delete them here.',
  'Stände mit einem anderen Schlüssel': 'Snapshots with a different key',
  'Am Ziel liegen auch Stände mit einem anderen Schlüssel':
    'The destination also holds snapshots with a different key',
  'Von einer früheren Installation oder einem anderen Gerät. Sie entfallen nie von selbst, und dieses Gerät kann sie nicht löschen. Brauchen Sie sie nicht mehr, löschen Sie den Ordner beim Anbieter.':
    'From an earlier installation or another device. They are never deleted automatically, and this device cannot delete them. If you no longer need them, delete the folder at the provider.',
  'Tagesordner aus einer alten Fassung': 'Daily folders from an old version',
  'Von einer früheren Installation oder einem anderen Gerät. Lesbar nur mit dem Wiederherstellungscode von dort.':
    'From an earlier installation or another device. Readable only with the recovery code from there.',
  'So hat das Gerät gesichert, bevor es Stände gab. Seitdem kommt hier nichts mehr dazu.':
    'This is how the device made backups before there were snapshots. Nothing has been added here since.',
  'Diese Stände sind danach weg und lassen sich nicht zurückholen. Gehören sie zu einem anderen Gerät, fehlen sie dort. Die Stände dieses Geräts bleiben.':
    'These snapshots will be gone and cannot be restored. If they belong to another device, it will lose them. The snapshots of this device stay.',
  'Diese Dateien sind danach weg und lassen sich nicht zurückholen. Die Stände dieses Geräts bleiben.':
    'These files will be gone and cannot be restored. The snapshots of this device stay.',
  'Alte Stände löschen': 'Delete old snapshots',
  'Tagesordner löschen': 'Delete daily folders',
  'Löscht …': 'Deleting …',
  'Alte Sicherung gelöscht': 'Old backup deleted',
  Löschen: 'Delete',
  'Letzte 7 Tage': 'Last 7 days',
  'Letzte Sicherung': 'Last backup',
  'Letzte Stunde': 'Last hour',
  'Letzte Zeilen': 'Last lines',
  'Letzte Änderungen': 'Latest changes',
  'Letzte Änderungen in': 'Latest changes in',
  'Liegt bei allen mit Zugang.': 'Open to everyone with access.',
  'Liegt eine neue Fassung bereit, spielt das Gerät sie zwischen':
    'If a new version is ready, the device installs it between',
  'Live schalten (': 'Go live (',
  'Live- und Testfassung erfüllen': 'Live and test versions do not meet',
  Lizenz: 'Licence',
  'Lizenz eingespielt. Das Gerät steht auf': 'Licence installed. The device is now on',
  'Lizenz eingespielt. Das Abo gilt bis': 'Licence installed. The subscription runs until',
  Lizenzdatei: 'Licence file',
  'Laufzeit ab': 'Term from',
  Abo: 'Subscription',
  'Nur lesen': 'Read only',
  'genutzt, nur lesen': 'in use, read only',
  ', nur lesen': ', read only',
  'Datei wählen': 'Choose file',
  'Diese Datei ist keine Lizenzdatei: sie ist zu groß.':
    'This is not a licence file: it is too large.',
  '. Spielen Sie die neue Lizenzdatei ein, sie gilt sofort.':
    '. Install the new licence file, it takes effect at once.',
  'Wählen Sie die Lizenzdatei oder fügen Sie ihren Inhalt ein. Sie wird geprüft, bevor sie gilt; eine, die nicht besteht, ändert nichts.':
    'Choose the licence file or paste its content. It is checked before it applies; one that fails changes nothing.',
  'Die Lizenz ist abgelaufen. Das Gerät steht nur zum Lesen bereit.':
    'The licence has expired. The device is read only.',
  'Die Lizenz ist abgelaufen. Ab': 'The licence has expired. From',
  'steht das Gerät nur zum Lesen bereit.': 'the device is read only.',
  'Lizenz einspielen': 'Install licence',
  'Logo wählen': 'Choose logo',
  'Lädt herunter': 'Downloading',
  'Lädt …': 'Loading …',
  Läufe: 'Runs',
  'Läufe ansehen': 'View runs',
  Läuft: 'Running',
  'Läuft mit': 'Runs with',
  'Läuft mit Fassung': 'Running version',
  'Läuft …': 'Running …',
  'Läuft, aber auf diesem Gerät hat niemand geprüft, wie gut und wie schnell.':
    'Runs, but nobody has checked on this device how good or how fast it is.',
  'Löschen und Zurücksetzen': 'Deletion and reset',
  Maskottchen: 'Mascot',
  Maßnahme: 'Action',
  'Mehr laden': 'Load more',
  'Meldung ist': 'report is',
  'Meldung schließen': 'Close message',
  'Meldungen sind': 'reports are',
  'Messwerte wieder da': 'Metrics available again',
  'Microsoft 365': 'Microsoft 365',
  Mindestens: 'At least',
  'Mindestens 8 Zeichen': 'At least 8 characters',
  'Mindestens ein Großbuchstabe': 'At least one uppercase letter',
  'Mindestens ein Kleinbuchstabe': 'At least one lowercase letter',
  'Mindestens ein Sonderzeichen': 'At least one special character',
  'Mindestens eine Zahl': 'At least one number',
  'Mit dem Konto ist alles in Ordnung.': 'The account is fine.',
  Modell: 'Model',
  'Modell aus dem Speicher genommen': 'Model unloaded from memory',
  'Modell beim Anbieter': 'Model at the provider',
  'Modell des Flows': "Flow's model",
  'Modell des Schritts': "Step's model",
  'Modell für': 'Model for',
  'Modell für „': 'Model for „',
  'Modell hinzufügen': 'Add model',
  'Modell je Schritt': 'Model per step',
  'Modell umstellen': 'Change model',
  'Modell unbekannt': 'Model unknown',
  'Modell ändern': 'Change model',
  Modelle: 'Models',
  'Monate.': 'months.',
  'Nachts selbst einspielen': 'Install automatically at night',
  Name: 'Name',
  'Name des Modells': 'Model name',
  'Name im Tailnet': 'Name on the tailnet',
  'Neu erzeugen': 'Generate new',
  'Neu geschrieben': 'Newly written',
  'Neu starten': 'Restart',
  'Neue Freigaben der Stufe': 'New approvals of level',
  'Diese Stufe entscheidet nur': 'Only this decides the tier:',
  'Diese Stufe entscheidet nur ein Administrator.': 'Only an administrator decides this tier.',
  'gewählt. Der Lauf läuft weiter.': 'chosen. The run continues.',
  'Die Stufe': 'Tier',
  'entscheidet ab jetzt nur': 'is from now on decided only by',
  'entscheiden ab jetzt nur Administratoren.': 'is from now on decided only by administrators.',
  'darf ab jetzt jeder mit Zugang entscheiden.':
    'may from now on be decided by everyone with access.',
  'Wer die Stufe': 'Who decides tier',
  entscheidet: 'decides',
  'entscheidet: jeder mit Zugang': 'decides: everyone with access',
  'entscheidet: nur Administratoren': 'decides: administrators only',
  'entscheidet: nur': 'decides: only',
  Ausgang: 'Outcome',
  'Neues Passwort eingeben': 'Enter new password',
  'Neues Passwort wiederholen': 'Repeat new password',
  'Neues Startpasswort': 'New start password',
  'Neues Startpasswort für': 'New start password for',
  'Neustart des Geräts abgebrochen': 'Device restart cancelled',
  'Neustart des Geräts gescheitert': 'Device restart failed',
  'Neustart des Geräts nicht sicher': 'Device restart not safe',
  'Neustart des Geräts zurückgehalten': 'Device restart held back',
  'Neustart zurückgestellt': 'Restart postponed',
  'Nicht eingespielt': 'Not installed',
  'Nicht eingespielt, das Gerät läuft wieder mit der vorigen Fassung':
    'Not installed, the device is running the previous version again',
  'Nicht eingespielt, und auch der Weg zurück ist gescheitert':
    'Not installed, and the rollback failed too',
  'Nicht übergeben': 'Not handed over',
  'Nichts gefunden.': 'Nothing found.',
  'Nichts in Test. Eine neue Fassung bringt Ihr Partner auf das Gerät.':
    'Nothing in test. Your partner brings a new version onto the device.',
  'Nichts passt zu dieser Suche.': 'Nothing matches this search.',
  'Nichts wartet auf eine Freigabe': 'Nothing is waiting for approval',
  'Noch kein Lauf': 'No runs yet',
  'Noch kein Modellaufruf. Jeder Aufruf dieser App über die Schnittstelle und jeder Modellschritt ihrer Flows erscheint hier, mit Modell, Mensch und Dauer.':
    'No model calls yet. Every call from this app through the interface and every model step of its flows appears here, with model, person and duration.',
  'Noch kein Ordner': 'No folder yet',
  'Noch keine App': 'No app yet',
  'Noch keine App für Sie. Ein Administrator gibt Apps frei.':
    'No app for you yet. An administrator approves apps.',
  'Noch keine App für Sie. Geben Sie Apps unter Verwaltung › Personen frei.':
    'No app for you yet. Approve apps under Administration › People.',
  'Noch keine App.': 'No app yet.',
  'Noch keine Sicherung': 'No backup yet',
  'Noch nicht live': 'Not live yet',
  'Noch nicht live. Im Test steht Fassung': 'Not live yet. In test: version',
  'Noch nichts da.': 'Nothing here yet.',
  'Noch nichts geändert': 'Nothing changed yet',
  'Noch nichts live. Was in Test steht, schaltet der Knopf daneben live.':
    'Nothing live yet. The button next to it switches what is in test live.',
  'Nur die neuesten zeigen': 'Show only the latest',
  'Nur lesend eingehängt': 'Mounted read-only',
  'Nur nötig, wenn der Schlüssel dieses Geräts nicht zur Sicherung passt. Sonst leer lassen.':
    "Only needed if this device's key does not match the backup. Otherwise leave empty.",
  'Nächste Seite': 'Next page',
  'Ob eine Sicherung etwas taugt, weiß man erst, wenn sie einmal zurückgespielt wurde.':
    'You only know whether a backup is any good once it has been restored.',
  'Ob es eine neuere Fassung gibt, ließ sich nicht erfragen. Ist das Gerät im Netz?':
    'Could not check whether a newer version exists. Is the device online?',
  'Oder ein beliebiges Modell': 'Or any model',
  Ohne: 'Without',
  'Ohne Grenze, bis der freie Platz des Geräts aufgebraucht ist':
    'No limit, until the free space on the device is used up',
  'Ohne Person (Zeitplan, Ereignis)': 'No person (schedule, event)',
  'Ohne den Wiederherstellungscode des früheren Schlüssels lässt sich diese Sicherung nicht zurückholen. Geben Sie den Code beim Zurückholen ein; wo Sie ihn finden, steht im Handbuch.':
    'Without the recovery code of the previous key, this backup cannot be restored. Enter the code when restoring; the manual says where to find it.',
  OpenAI: 'OpenAI',
  Ordner: 'Folder',
  'Ordner anlegen': 'Create folder',
  'Ordner und Rechte lassen sich trotzdem anlegen. Sobald er wieder antwortet, steht unter „Abgleich“ „Jetzt nachholen“, und was fehlt, kommt bei den Mitarbeitern an.':
    'Folders and permissions can still be created. Once it answers again, „Catch up now“ appears under „Sync“, and what is missing reaches the employees.',
  'Ordner wegwerfen': 'Delete folder',
  Papierkorb: 'Trash',
  'Papierkorb leeren': 'Empty trash',
  'Papierkorb leeren?': 'Empty trash?',
  'Papierkorb von „': 'Trash of “',
  'Papierkorb öffnen': 'Open trash',
  'Passwort bestätigen': 'Confirm password',
  'Passwort erfolgreich geändert': 'Password changed successfully',
  'Passwort geändert. Bitte melden Sie sich neu an.': 'Password changed. Please sign in again.',
  'Passwort vergessen? Anleitung auf': 'Forgot your password? Instructions on',
  'Passwort wiederholen': 'Repeat password',
  'Passwörter stimmen nicht überein': 'Passwords do not match',
  'Passwörter stimmen überein': 'Passwords match',
  Person: 'Person',
  'Person anlegen': 'Add person',
  'Person löschen': 'Delete person',
  'Person löschen …': 'Delete person …',
  'Person wählen': 'Choose person',
  Personen: 'People',
  Platte: 'Disk',
  'Profil gespeichert': 'Profile saved',
  'Projekt (Ebene 2): liegt in einem Bereich, einzeln vergeben':
    'Project (level 2): lives in an area, assigned individually',
  Protokoll: 'Log',
  Prozessor: 'CPU',
  'Prozessor ausgelastet': 'CPU at full load',
  Prüfen: 'Review',
  'Prüfen und hinzufügen': 'Check and add',
  'Prüft die Daten…': 'Verifying the data…',
  'Prüft …': 'Checking …',
  'Prüft, was eine Nacht vorher prüft. Es wird nichts eingespielt und nichts gesichert.':
    'Shows what a night run would look at first. Nothing is installed and nothing is backed up.',
  'Prüfung nach dem Neustart': 'Check after restart',
  Quelle: 'Source',
  'Rechner verbinden': 'Connect a computer',
  'Recht in der Werkstatt': 'Right in the workshop',
  'Recht in der Werkstatt für': 'Workshop access for',
  'Recht in der Werkstatt: alle Rückmeldungen, Apps von Test nach Live schalten, Terminal':
    'Workshop access: all feedback, move apps from test to live, terminal',
  'Recht von': 'Permission of',
  'Rechte vergeben': 'Assign permissions',
  Rolle: 'Role',
  'Route abgewiesen': 'Route rejected',
  'Rückfrage stellen': 'Ask a question',
  Rückgängig: 'Undo',
  'Rückgängig machen: Wählen Sie den Stand „': 'To undo: choose the snapshot “',
  Schlüssel: 'Key',
  'Schlüssel von Apps gehören jetzt Ihnen, die Apps laufen weiter':
    'Keys of apps are now yours, and the apps keep running',
  'Schreibt die Daten…': 'Writing the data…',
  'Schritt „': 'Step "',
  Schritte: 'Steps',
  'Schritte sind nicht durchgelaufen. Die Datenbank ist trotzdem geleert, das lässt sich nicht zurücknehmen.':
    'steps did not complete. The database has been emptied anyway, and this cannot be undone.',
  'Schritte und Gedankengang': 'Steps and reasoning',
  'Schritte, Modell und Datei': 'Steps, model and file',
  'Seit über 48 Stunden ist keine Sicherung durchgelaufen.':
    'No backup has completed for over 48 hours.',
  Seite: 'Page',
  'Seite neu laden': 'Reload page',
  Seiten: 'Pages',
  Seitenleiste: 'Sidebar',
  Sekunden: 'seconds',
  'Sekunden).': 'seconds).',
  'Sekunden.': 'seconds.',
  'Selbst aktualisieren': 'Auto-refresh',
  Selbstheilung: 'Self-healing',
  'Selbstheilung angehalten': 'Self-healing stopped',
  'Selbstheilung gestartet': 'Self-healing started',
  'Selbstheilungs-Ereignisse konnten nicht geladen werden':
    'Self-healing events could not be loaded',
  'Server-Teil': 'Server part',
  'Sichert den jetzigen Stand und holt dann zurück. Das dauert einige Minuten.':
    'Backs up the current state, then restores. This takes a few minutes.',
  'Sichert …': 'Backing up …',
  Sicherung: 'Backup',
  'Sicherung fehlgeschlagen': 'Backup failed',
  'Sicherung fertig': 'Backup done',
  'Sicherung, Auskunft und Export, Löschen und Zurücksetzen.':
    'Backup, information and export, deletion and reset.',
  Sie: 'You',
  'Sie sind gerade ÜBER den Fernzugriff angemeldet. Danach ist diese Seite':
    'You are currently signed in VIA remote access. After this, this page will be',
  'Sieht Live. Klicken, um ihn zum Tester zu machen.': 'Sees live. Click to make them a tester.',
  'Sieht nach einer neueren Fassung …': 'Looking for a newer version …',
  'Sitzung abgelaufen': 'Session expired',
  'So heißt diese Person im Terminal am Gerät':
    "This is the person's name in the terminal on the device",
  'So richten Sie den Firmenordner ein': 'How to set up the company folder',
  'So verbinden Sie einen Rechner mit dem Firmenordner: Legen Sie die Datei „arasul.mjs“ in einen leeren Ordner, öffnen Sie dort ein Terminal und geben Sie diesen Befehl ein. Ihr Passwort fragt er selbst.':
    'To connect a computer to the company folder: put the file “arasul.mjs” in an empty folder, open a terminal there and enter this command. It asks for your password itself.',
  'Sobald etwas auf Ihre Entscheidung wartet, steht es hier.':
    'As soon as something is waiting for your decision, it appears here.',
  'Sobald gesichert wurde, stehen sie hier.': 'Once a backup has been made, they appear here.',
  'Sobald jemand hier etwas ablegt, steht es mit Name und Zeit in dieser Liste.':
    'As soon as someone puts something here, it appears in this list with name and time.',
  'Soll der Dienst': 'Should the service',
  'Soll hier etwas anders sein, sprechen Sie ihn an.':
    'If something here should be different, talk to them.',
  Speicher: 'Memory',
  'Speicher aufgeräumt': 'Storage cleaned up',
  'Speicher fast voll': 'Storage almost full',
  'Speicher für KI': 'Memory for AI',
  'Speicher nutzt sich ab': 'Storage is wearing out',
  'Speicher stark abgenutzt': 'Storage heavily worn',
  Sperren: 'Block',
  Sprache: 'Language',
  'Stand der Sicherung': 'Backup status',
  Standard: 'Default',
  'Standardperson der Stufe': 'Default person for the level',
  'Startet neu…': 'Restarting…',
  'Startet…': 'Starting…',
  Startpasswort: 'Initial password',
  'Startpasswort für': 'Initial password for',
  'Steht oben in der Leiste links, für alle. PNG, JPEG oder WebP, höchstens 256 KB.':
    'Appears at the top of the sidebar, for everyone. PNG, JPEG or WebP, 256 KB at most.',
  'Steht über dem Anmeldeformular. Leer zeigt dort „':
    'Appears above the sign-in form. If empty, it shows “',
  Store: 'Store',
  'Store öffnen': 'Open store',
  Stufe: 'Tier',
  'Stufe wählen': 'Choose level',
  Stunden: 'hours',
  Stände: 'snapshots',
  'Stände zeigen': 'Show snapshots',
  'Stände, zusammen': 'snapshots, together',
  Suche: 'Search',
  Suchen: 'Search',
  'Suchen …': 'Search …',
  Symbol: 'Icon',
  'Symbol für': 'Icon for',
  'Symbol zurücknehmen': 'Remove icon',
  'Tabellen geprüft': 'tables checked',
  'Tabellen werden gelöscht': 'tables will be deleted',
  'Tabellen).': 'tables).',
  'Tabellen,': 'tables,',
  'Tage alt.': 'days old.',
  'Tage,': 'days,',
  Tagen: 'days',
  'Tagen.': 'days.',
  'Tailscale öffnen': 'Open Tailscale',
  Technik: 'Technical details',
  'Technische Angabe': 'Technical details',
  'Technische Angaben': 'Technical details',
  'Terminal (': 'Terminal (',
  'Terminal öffnen': 'Open terminal',
  'Test sieht nur, wer als Testperson eingetragen ist. Ein Administrator kann das ändern.':
    'Test is only visible to those listed as testers. An administrator can change that.',
  'Test sieht nur, wer als Testperson eingetragen ist. Tragen Sie sich unter Verwaltung › Personen ein.':
    'Test is only visible to those listed as testers. Add yourself under Administration › People.',
  'Tester: sieht zusätzlich Test. Klicken für nur Live.':
    'Tester: also sees test. Click for live only.',
  Testperson: 'Tester',
  'Tippen, um zu suchen. Pfeile wählen, Enter nimmt.':
    'Type to search. Arrows select, Enter confirms.',
  'Transparenz reduzieren': 'Reduce transparency',
  'Trotzdem ausschalten': 'Turn off anyway',
  'Uhr ein (Zeit des Geräts,': "o'clock (device time,",
  Unbekannt: 'Unknown',
  'Unbekannter Fehler': 'Unknown error',
  'Ungeprüft ist eine Sicherung eine Vermutung.': 'Unverified, a backup is only a guess.',
  Unternehmen: 'Company',
  'Unterstützung:': 'Support:',
  Unterwegs: 'Away from the office',
  'Verbindung zum Server verloren. Das Herunterladen läuft möglicherweise im Hintergrund weiter.':
    'Connection to the server lost. The download may still be running in the background.',
  Verbindungen: 'Connections',
  Vergrößern: 'Zoom in',
  Verkleinern: 'Zoom out',
  Versionskennung: 'Version ID',
  'Versuchen Sie es erneut oder laden Sie die Seite neu.': 'Try again or reload the page.',
  Versucht: 'Attempted',
  'Verwaltung für': 'Administration for',
  'Vier-Augen-Prinzip: Sie entscheiden nicht mit.':
    'Four-eyes principle: you do not take part in the decision.',
  'Vier-Augen-Prinzip: wer eingereicht hat, entscheidet nicht mit.':
    'Four-eyes principle: whoever submitted it does not take part in the decision.',
  Vollbild: 'Full screen',
  'Vollbild verlassen': 'Exit full screen',
  'Von Hand': 'By hand',
  'Von Hand,': 'By hand,',
  'Vor dem Einspielen wird gesichert': 'A backup is made before installing',
  'Vorher sichert Arasul den jetzigen Stand. Mit ihm können Sie das Zurückholen rückgängig machen.':
    'Arasul backs up the current state first. You can use it to undo the restore.',
  'Vorher sichert Arasul die Daten der App. Startet die neue Fassung nicht, schaltet es selbst auf':
    "Beforehand, Arasul backs up the app's data. If the new version does not start, it switches itself back to",
  'Vorige Seite': 'Previous page',
  'Vorschau anzeigen': 'Show preview',
  'Vorschlag der KI': 'AI suggestion',
  'Warning: An update to': 'Warning: An update to',
  Warnungen: 'Warnings',
  'Warten auf Live': 'Waiting to go live',
  'Wartet auf Entscheidung': 'Waiting for decision',
  'Wartet auf Freigabe': 'Waiting for approval',
  'Warum nicht? Der Grund steht danach dabei.': 'Why not? The reason is added afterwards.',
  'Was Mitarbeiter in diesem Ordner gelöscht haben. Zurückholen legt einen Eintrag an seine alte Stelle; endgültig entfernen nimmt ihn vom Gerät.':
    'What staff have deleted in this folder. Restoring puts an item back in its old place; removing permanently takes it off the device.',
  'Was Sie über das Icon oben rechts in einer App gemeldet haben, und was daraus wurde.':
    'What you reported via the icon at the top right of an app, and what came of it.',
  'Was auf diesem Gerät gelaufen ist, über alle Apps. Fehler stehen oben.':
    'What has run on this device, across all apps. Errors come first.',
  'Was auf diesem Gerät läuft. Jede App hat eine Seite mit allem, was sie tut und darf.':
    'What runs on this device. Each app has a page with everything it does and may do.',
  'Was das Gerät selbst repariert hat, und wann': 'What the device repaired by itself, and when',
  'Was der Agent über das Kit von den Rückmeldungen zu dieser App bekommt. Wer das Recht in der Werkstatt hat, sieht dort am Gerät immer alles.':
    'What the agent receives via the kit from the feedback on this app. Anyone with the right in the workshop always sees everything there on the device.',
  'Was die App selbst tut. Aus heißt: der Flow startet nicht. Eine neue Art gilt ab dem nächsten Lauf.':
    'What the app does by itself. Off means: the flow does not start. A new kind applies from the next run.',
  'Was diese App hat laufen lassen, mit Schritten und Gedankengang. Alle Läufe stehen im Bereich Läufe.':
    'What this app has run, with steps and reasoning. All runs are in the Runs section.',
  'Was ein Mitarbeiter hier löscht, liegt danach in dieser Liste, bis Sie es entfernen.':
    'What a staff member deletes here stays in this list until you remove it.',
  'Was für ein Ordner': 'What kind of folder',
  'Was in den Apps über das Icon oben rechts gemeldet wurde.':
    'What was reported in the apps via the icon at the top right.',
  'Was neu ist': "What's new",
  'Was sie tut': 'What it does',
  'Was soll zurück?': 'What should be restored?',
  'Was zurückholen': 'What to restore',
  'Was über eine Person gespeichert ist (DSGVO Art. 15), als Datei zum Herunterladen oder auf einen angesteckten Datenträger.':
    'What is stored about a person (GDPR Art. 15), as a file to download or on an attached drive.',
  Weg: 'Path',
  Wegwerfen: 'Delete',
  'Wegwerfen, samt allem, was darin liegt': 'Delete, with everything in it',
  Weiter: 'Next',
  Weitere: 'More',
  'Weitere Seiten': 'More pages',
  'Weitergeben an …': 'Pass on to …',
  'Weiterlaufen lassen': 'Let it continue',
  'Welche App?': 'Which app?',
  'Welcher Bereich?': 'Which area?',
  'Wenn das Problem weiterhin besteht, kontaktieren Sie': 'If the problem persists, contact',
  'Wer die App benutzt. Testpersonen sehen zusätzlich die Testfassung, als „(Test)“ in ihrer Leiste.':
    'Who uses the app. Testers also see the test version, shown as "(Test)" in their sidebar.',
  'Wer hat zuletzt etwas geändert?': 'Who changed something last?',
  'Wer je Stufe zuerst gefragt wird. Jeder mit Zugang kann eine Freigabe übernehmen oder weitergeben.':
    'Who is asked first for each level. Anyone with access can take over or pass on an approval.',
  'Wer sich an diesem Gerät anmeldet, mit welcher Rolle, und welche Apps er sieht.':
    'Who signs in to this device, with which role, and which apps they see.',
  Werksreset: 'Factory reset',
  'Werksreset jetzt ausführen': 'Run factory reset now',
  'Werksreset mit': 'Factory reset with',
  'Wieder zulassen': 'Reactivate',
  Wiederherstellung: 'Restore',
  Wiederherstellungscode: 'Recovery code',
  'Wiederherstellungscode eingeben': 'Enter recovery code',
  'Wiederherstellungstest bestanden': 'Restore test passed',
  'Wiederherstellungstest gescheitert': 'Restore test failed',
  'Willkommen bei': 'Welcome to',
  'Wird bei der nächsten Anmeldung gewechselt.': 'Is changed at the next sign-in.',
  'Wird erstellt …': 'Creating …',
  'Wird geladen...': 'Loading...',
  'Wird gelöscht …': 'Deleting …',
  'Wird geprüft …': 'Checking …',
  'Wird gestartet …': 'Starting …',
  'Wird gezählt …': 'Counting …',
  'Wird geändert …': 'Changing …',
  'Wird heruntergeladen…': 'Downloading…',
  'Wird live geschaltet…': 'Going live…',
  'Wird schon heruntergeladen…': 'Already downloading…',
  'Wird zum Ordnernamen auf dem Gerät und auf jedem Rechner: nur Kleinbuchstaben, Ziffern und Bindestriche, 2 bis 40 Zeichen.':
    'Becomes the folder name on the device and on every computer: lowercase letters, digits and hyphens only, 2 to 40 characters.',
  'Wirft weg…': 'Deleting…',
  'Wo Ihr Konto gerade angemeldet ist. Ein fremder Rechner lässt sich hier abmelden.':
    'Where your account is currently signed in. You can sign out an unfamiliar computer here.',
  'Wochen und': 'weeks and',
  Woher: 'From where',
  'Woher das Modell kommt': 'Where the model comes from',
  'Woher zurückholen': 'Restore from where',
  'Wohin die App ins Internet darf. Was sie nicht eingetragen hat, lässt das Gerät nicht hinaus.':
    'Where the app may reach on the internet. Anything it has not listed, the device does not let out.',
  'Womit jeder Schritt rechnet. Zur Wahl stehen nur Modelle am Gerät, die alles können, was der Schritt braucht. Den Auftrag an das Modell ändert hier niemand.':
    'What each step runs on. Only models on the device that can do everything the step needs are available. Nobody changes the task for the model here.',
  'Wählen Sie ein Passwort, das nur Sie kennen.': 'Choose a password that only you know.',
  'Wählen Sie ein eigenes Passwort.': 'Choose your own password.',
  'Während eines Neustarts ist der Dienst kurz nicht verfügbar. Jeder Dienst lässt sich höchstens einmal pro Minute neu starten. Jeder Neustart steht danach unter Selbstheilung.':
    'During a restart the service is briefly unavailable. Each service can be restarted at most once per minute. Every restart is then listed under Self-healing.',
  Zeichen: 'characters',
  Zeilen: 'Rows',
  'Zeilen entfernt': 'rows removed',
  'Zeilen in': 'rows in',
  Zeitplan: 'Schedule',
  'Zeitplan fortsetzen': 'Resume schedule',
  'Zeitplan pausieren': 'Pause schedule',
  'Zeitplan pausiert, der Flow startet nicht von allein.':
    'Schedule paused, the flow does not start by itself.',
  Zeitpunkt: 'Time',
  'Zertifikat erneuert': 'Certificate renewed',
  'Zertifikat herunterladen': 'Download certificate',
  'Zettel drucken': 'Print slip',
  'Zu viele Anmeldeversuche. Bitte einen Moment warten und erneut versuchen.':
    'Too many sign-in attempts. Please wait a moment and try again.',
  'Zu viele Versuche. Bitte einen Moment warten.': 'Too many attempts. Please wait a moment.',
  'Zu viele Versuche. Bitte warten Sie einen Moment.': 'Too many attempts. Please wait a moment.',
  Zuletzt: 'Recent',
  'Zuletzt angelegt': 'Recently created',
  'Zuletzt angemeldet': 'Last signed in',
  'Zum Arbeitsbereich': 'Go to workspace',
  'Zum Beispiel „Projekte“ oder „Buchhaltung“. Darin lassen sich später Projekte anlegen.':
    'For example „Projects“ or „Accounting“. Projects can be created in it later.',
  'Zur Liste': 'Back to list',
  'Zur Startseite': 'Go to home',
  'Zurück auf': 'Back to',
  'Zurück zu den Läufen': 'Back to runs',
  'Zurück zur Liste': 'Back to the list',
  'Zurück zur vorherigen Seite': 'Back to the previous page',
  Zurückholen: 'Restore',
  'Zurückholen bestätigen': 'Confirm restore',
  'Zurückholen …': 'Restore …',
  Zustand: 'State',
  'Zusätzlich die gesamte Einrichtung: Personen und Zugangsdaten, Apps mit ihren Datenbanken, Freigaben, Schlüssel, Protokolle und Messwerte. Leer ist das Gerät danach nicht: Firmenordner, Sicherungen und Zertifikate bleiben. Danach läuft wieder die Ersteinrichtung.':
    'In addition the whole setup: people and credentials, apps with their databases, approvals, keys, logs and measurements. The device is not empty afterwards: company folder, backups and certificates stay. Afterwards the initial setup runs again.',
  'ab.': '.',
  'abbrechen?': '?',
  abmelden: 'sign out',
  aktiv: 'active',
  aktualisieren: 'update',
  'aktualisieren?': 'update?',
  'alle mit Zugang': 'everyone with access',
  'am Gerät': 'on the device',
  'an Ordnern, Konten oder Rechten': 'to folders, accounts or permissions',
  'arasul_csrf=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/':
    'arasul_csrf=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/',
  auf: 'on',
  'auf dem Gerät sind nur noch': 'on the device only',
  aus: 'from',
  'aus der Ollama-Bibliothek (zum Beispiel mistral:7b) oder von Hugging Face (hf.co/nutzer/repo:quant). Das Gerät prüft vorher, ob Speicher und Platte reichen. Modelle außerhalb der Liste sind ungemessen: sie laufen, aber hier hat niemand geprüft, wie gut und wie schnell.':
    'from the Ollama library (for example mistral:7b) or from Hugging Face (hf.co/user/repo:quant). The device checks beforehand whether memory and disk are sufficient. Models outside the list are unmeasured: they run, but nobody here has checked how good or how fast they are.',
  'aus, startet nicht': 'off, does not start',
  'automatisch aus dem Speicher genommen': 'automatically unloaded from memory',
  'automatisch aus dem Speicher genommen, weil es eine Weile nicht gebraucht wurde':
    'automatically unloaded from memory because it was not used for a while',
  'bei „': 'on "',
  belegt: 'used',
  'belegt, frei': 'used, free',
  'bitte wählen': 'please choose',
  'bleiben ab jetzt am Gerät.': 'now stay on the device.',
  'bleibt alles, wie es ist, und einschalten geht jederzeit.':
    'everything stays as it is, and you can turn it on at any time.',
  'calc(var(--spacing) *': 'calc(var(--spacing) *',
  'cubic-bezier(0.2, 0.8, 0.2, 1)': 'cubic-bezier(0.2, 0.8, 0.2, 1)',
  'das Gerät wurde zwischendurch neu gestartet.': 'the device was restarted in the meantime.',
  'das Modell führt': 'the model leads',
  'davon sind': 'of them are',
  'de-DE': 'en-GB',
  'den App-Standard nicht, siehe Fassungen.': 'the app default, see versions.',
  'den Stand davor': 'the previous version',
  'der Person': 'belonging to the person',
  'der Person werden abgemeldet.': 'of the person will be signed out.',
  'der vorigen Fassung': 'the previous version',
  'die neue Fassung': 'the new version',
  'dieses Gerät': 'this device',
  durchsuchen: 'search',
  'eigene Schlüssel': 'personal keys',
  eigenes: 'own',
  'ein Großbuchstabe': 'an uppercase letter',
  'ein Kleinbuchstabe': 'a lowercase letter',
  'ein Sonderzeichen': 'a special character',
  'eine Ziffer': 'a digit',
  'einem Menschen': 'a person',
  'einem Tag': 'a day',
  'einer Minute': 'a minute',
  'einer Stunde': 'an hour',
  'eingereicht von': 'submitted by',
  'eingetragen in': 'registered in',
  'einzeln öffnen': 'open individually',
  'endgültig löschen?': 'delete permanently?',
  entfernen: 'remove',
  'erfüllt den Standard': 'meets the default',
  'erreichbar)': 'reachable)',
  'ersetzt: Personen, Apps, Freigaben und der Firmenordner. Danach werden die Apps neu aufgebaut. Das kann eine Stunde dauern.':
    ': people, apps, approvals and the company folder. Afterwards the apps are rebuilt. This can take an hour.',
  'es fehlen Dateien': 'files are missing',
  esc: 'esc',
  'eyJjdXN0b21lciI6…': 'eyJjdXN0b21lciI6…',
  'frei von': 'free of',
  freigeben: 'approve',
  'frühere Fassungen': 'earlier versions',
  'frühere Stufen': 'earlier stages',
  für: 'for',
  'für alle, denen die App freigegeben ist.': 'for everyone the app is approved for.',
  'für die Stufe': 'for the level',
  'gab es nichts einzuspielen.': 'there was nothing to install.',
  'gehen ab jetzt an den Agenten.': 'now go to the agent.',
  'geht zum ersten Mal live. Startet die Fassung nicht, bleibt die App nur im Test.':
    'goes live for the first time. If the version does not start, the app stays in test only.',
  'geht zurück auf Fassung': 'goes back to version',
  gelungen: 'succeeded',
  gelöscht: 'deleted',
  'genutzt von erlaubt': 'used of allowed',
  'genutzt, unbegrenzt erlaubt': 'used, unlimited allowed',
  'gerade eben': 'just now',
  gescheitert: 'failed',
  gesperrt: 'blocked',
  'gibt es nicht.': '.',
  'gpt-4o': 'gpt-4o',
  'hat Zugang zu dieser App': 'has access to this app',
  'hat eingereicht und entscheidet nicht mit.':
    'submitted it and does not take part in the decision.',
  'heute um': 'today at',
  'hinterlegt, endet auf': 'stored, ends in',
  'https://api.openai.com/v1': 'https://api.openai.com/v1',
  höchstens: 'at most',
  'im Firmenordner während der Sicherung geändert':
    'in the company folder changed during the backup',
  'im Papierkorb.': 'in the trash.',
  'im Speicher': 'in memory',
  'in Arbeit.': 'in progress.',
  'ist Ihnen nicht freigegeben': 'is not approved for you',
  'ist abgebrochen.': 'was cancelled.',
  'ist die Aktualisierung auf': 'the update to',
  'ist die Aktualisierung fehlgeschlagen.': 'the update failed.',
  'ist gestört.': 'is faulty.',
  'ist live': 'is live',
  'ist live. Wer sie freigegeben hat, sieht die neue Fassung.':
    'is live. Anyone it has been approved for sees the new version.',
  'ist noch nicht live': 'is not live yet',
  'ist vom Gerät entfernt.': 'has been removed from the device.',
  'ist zurück': 'is back',
  'je Datei': 'per file',
  'kein Modell installiert': 'no model installed',
  'kein Server-Teil': 'no server part',
  'kein Versuch': 'no attempt',
  'keine bekannt': 'none known',
  'keine festen Schritte, das Modell führt mit seinen Werkzeugen':
    'no fixed steps, the model leads with its tools',
  'keines genannt, es gilt das Modell des Flows': "none named, the flow's model applies",
  'kommt mit dem Gerät, der Standard gilt hier nicht':
    'comes with the device, the default does not apply here',
  'konnte nicht geladen werden': 'could not be loaded',
  'kritischen Ereignisse': 'critical events',
  'lag in': 'was in',
  leer: 'empty',
  'leer lassen, wenn der Anbieter keinen verlangt': 'leave empty if the provider requires none',
  lesen: 'read',
  'liegen bei allen mit Zugang.': 'go to everyone with access.',
  'liegen zuerst bei': 'go first to',
  'liegt bereit.': 'is available.',
  'live schalten': 'go live',
  'live schalten?': 'go live?',
  'live und geht selbst auf': 'live and reverts on its own to',
  'läuft die Aktualisierung.': 'the update is running.',
  'läuft nicht.': 'is not running.',
  'läuft, gesund': 'running, healthy',
  'läuft, meldet Fehler': 'running, reports errors',
  'meldet Fehler.': 'reports errors.',
  'misslungen. Das Gerät läuft wieder mit': 'failed. The device is running again with',
  'mistral:7b': 'mistral:7b',
  'mit Zugang': 'with access',
  'mit einem früheren Schlüssel verschlüsselt und nur mit dem Wiederherstellungscode lesbar. Die neueste ist in Ordnung.':
    'encrypted with a previous key and readable only with the recovery code. The latest one is fine.',
  'mit gelöscht; wer damit Apps einspielte, braucht einen neuen':
    'also deleted; anyone who deployed apps with it needs a new one',
  'morgen um': 'tomorrow at',
  'nach Zeitplan': 'on schedule',
  nein: 'no',
  'nicht bekannt': 'not known',
  'nicht erkannt': 'not recognised',
  'nicht erreichbar': 'unreachable',
  'nicht genannt': 'not named',
  'nicht installiert': 'not installed',
  'nicht lieferbar': 'not deliverable',
  'nicht mehr erreichbar, und Sie kommen nur noch im Firmennetz an das':
    'unreachable, and you can only reach the',
  'nicht übergeben': 'not handed over',
  'nicht, obwohl sie eingetragen ist (': 'not, although it is registered (',
  'nichts Besonderes': 'nothing special',
  'nichts live': 'nothing live',
  'nie gelaufen': 'never run',
  'noch nicht angekommen': 'not arrived yet',
  'noch nicht genutzt': 'not used yet',
  'noch nicht im Firmenordner angekommen. Das passiert, wenn er kurz nicht erreichbar war.':
    'has not reached the company folder yet. This happens when it was briefly unreachable.',
  'noch nicht live': 'not yet live',
  'noch nie': 'never',
  'noch nie benutzt': 'never used',
  'noch offen.': 'still pending.',
  'noch unter einer Minute': 'under a minute left',
  'node arasul.mjs login': 'node arasul.mjs login',
  'noopener noreferrer': 'noopener noreferrer',
  'nur Apps': 'apps only',
  'nur lesend': 'read-only',
  oder: 'or',
  'oder sprechen Sie mit Ihrem Betreuer über mehr Platz auf dem Gerät.':
    'or talk to your administrator about more space on the device.',
  offen: 'pending',
  'offen.': 'open.',
  'offene Meldung': 'open report',
  'offene Meldungen': 'open reports',
  'offenen Punkten abgeschlossen': 'open items completed',
  'ohne Angabe, für wen': 'no person given',
  'ohne Frist': 'no deadline',
  'Abo noch nicht eingespielt': 'subscription not installed yet',
  'Abo abschließen oder eine größere Stufe nehmen:': 'Subscribe or choose a larger plan:',
  'Ohne Lizenz': 'No licence',
  'ohne Meldung': 'without notice',
  'ohne Oberfläche': 'without interface',
  'ohne Person': 'no person',
  prüfen: 'review',
  'pulling manifest': 'pulling manifest',
  schließen: 'close',
  schreiben: 'write',
  'server unreachable': 'server unreachable',
  'sichert nicht': 'is not backing up',
  'sperren?': 'block?',
  'ssh arasul@': 'ssh arasul@',
  'steht im Test und ist noch nicht live.': 'is in test and not yet live.',
  'steht wieder auf der vorigen Fassung.': 'is back on the previous version.',
  'trägt jetzt dieses Symbol in der Leiste.': 'now carries this icon in the sidebar.',
  'tskey-auth-…': 'tskey-auth-…',
  ui: 'ui',
  'ui-lg': 'ui-lg',
  'ui-sm': 'ui-sm',
  'ui-xs': 'ui-xs',
  'unbekannter Zeitpunkt': 'unknown time',
  und: 'and',
  'und alle Modelle': 'and all models',
  'und diese Daten zurück. Das dauert etwa zwei Minuten.':
    'and this data. This takes about two minutes.',
  ungemessen: 'unmeasured',
  'unverschlüsselt. Jeder, der den Datenträger in die Hand bekommt, kann sie lesen.':
    'unencrypted. Anyone who gets hold of the drive can read them.',
  'use client': 'use client',
  'useAuth must be used within an AuthProvider': 'useAuth must be used within an AuthProvider',
  'useCarousel muss innerhalb von <Carousel> stehen': 'useCarousel must be used within <Carousel>',
  'useDownloads must be used within a DownloadProvider':
    'useDownloads must be used within a DownloadProvider',
  'useFormField muss innerhalb von <FormField> stehen':
    'useFormField must be used within <FormField>',
  'useSidebar muss innerhalb von <SidebarProvider> stehen':
    'useSidebar must be used within <SidebarProvider>',
  'useToast must be used within a ToastProvider': 'useToast must be used within a ToastProvider',
  'var(--glas-schatten-klein, none)': 'var(--glas-schatten-klein, none)',
  'verschwinden endgültig vom Gerät. Zurück kommen sie nur aus einer Sicherung, die älter ist als jetzt.':
    'are permanently removed from the device. They only come back from a backup older than now.',
  'verwaltet Ihr Administrator.': 'is managed by your administrator.',
  'vom Administrator': 'by the administrator',
  'vom Gerät entfernen': 'remove from device',
  von: 'of',
  'von 4': 'of 4',
  'von Hand in der App': 'manually in the app',
  'von Ihnen': 'from you',
  vor: 'ago',
  'vor dem Einspielen einer neuen Fassung': 'before installing a new version',
  'vor dem Live-Schalten der App „': 'before taking the app “',
  'vor dem Zurückholen der App „': 'before restoring the app “',
  'vor dem Zurückholen des Bereichs „': 'before restoring the area “',
  'vor dem Zurückholen des ganzen Geräts': 'before restoring the whole device',
  'vor einem Zurückholen': 'before a restore',
  'vorige Ebene': 'Back',
  'wartet auf Freigabe': 'waiting for approval',
  'wartet auf Live.': 'is waiting to go live.',
  'wartet seit': 'waiting for',
  'weitere im Speicher': 'more in memory',
  weitergeben: 'pass on',
  'wieder zugelassen': 'reactivated',
  wiederherstellen: 'restore',
  'wird abgewiesen.': 'is rejected.',
  'wird für alle sichtbar, denen die App freigegeben ist.':
    'becomes visible to everyone the app is approved for.',
  'wird geladen': 'loading',
  'wirklich neu starten? Er ist dabei kurz nicht verfügbar.':
    'really be restarted? It will be briefly unavailable.',
  wurde: 'was',
  'wurde auf': 'was updated to',
  'wurde nachgeholt, das Gerät war zu der Zeit nicht erreichbar.':
    'was made up later, the device was unreachable at the time.',
  'wurde nicht aktualisiert.': 'was not updated.',
  'wurde nicht geschaltet': 'was not switched',
  'wurde übersprungen.': 'was skipped.',
  'zeigt wieder das neutrale Fenster.': 'shows the neutral window again.',
  'zu prüfen.': 'to be checked.',
  'zurück zum Original': 'back to the original',
  'zurück, wenn die neue Fassung nicht startet. Das dauert etwa zwei Minuten.':
    'if the new version does not start. This takes about two minutes.',
  'zurückgeholt. Dateien, die seitdem dazukamen, werden entfernt; geänderte bekommen ihren Inhalt von damals. Andere Bereiche bleiben, wie sie sind.':
    '. Files added since then are removed; changed files get their content from back then. Other areas stay as they are.',
  'zurückgeholt. Was seitdem in der App eingetragen wurde, ist danach nicht mehr da.':
    '. Anything entered in the app since then will be gone.',
  'zurückschalten?': 'switch back?',
  '· Schritt': '· Step',
  '· Stufe': 'Level',
  '· fast voll': '· almost full',
  '· liegt bei': '· with',
  '· ohne Grenze': '· no limit',
  '· voll': '· full',
  Älter: 'Older',
  'Ändern Sie die Auswahl oder setzen Sie sie zurück.': 'Change the selection or reset it.',
  '× abgewiesen, zuletzt': '× rejected, last',
  '× genutzt, zuletzt': '× used, last',
  '×, zuletzt': '×, last',
  Über: 'About',
  Übergabe: 'Handover',
  Übernehmen: 'Take over',
  'ältere Sicherung ist': 'older backup is',
  'ältere Sicherungen sind': 'older backups are',
  'über alle Apps; ein Klick zeigt sie.': 'across all apps; click to show them.',
  '– Arasul': '| Arasul',
  '“ (vor dem Zurückholen) und holen Sie dasselbe noch einmal zurück.':
    '” (before the restore) and restore the same thing again.',
  '“ abmelden?': '“ sign out?',
  '“ angelegt.': '“ created.',
  '“ angelegt. Er kommt bei den Mitarbeitern an, sobald Sie „Jetzt nachholen“ wählen.':
    '“ created. It reaches the employees as soon as you choose „Catch up now“.',
  '“ freigegeben': '“ approved',
  '“ hat keine Grenze mehr; er nimmt auf, bis das Gerät voll ist.':
    '“ has no limit any more; it takes files until the device is full.',
  '“ hinterlegt.': '“.',
  '“ ist abgemeldet.': '“ is signed out.',
  '“ ist auf den Stand von': '” is back to the snapshot from',
  '“ ist aus und startet nicht, bis Sie ihn wieder einschalten.':
    '" is off and does not start until you switch it back on.',
  '“ ist endgültig entfernt.': '“ has been permanently removed.',
  '“ ist gesetzt.': '" has been set.',
  '“ ist leer.': '“ is empty.',
  '“ ist neu gestartet (': '” has restarted (',
  '“ ist neu gestartet.': '” has restarted.',
  '“ ist nicht vollständig zurückgekommen.': '” was not fully restored.',
  '“ ist pausiert. Verpasste Termine werden nicht nachgeholt.':
    '" is paused. Missed appointments are not made up.',
  '“ ist weg.': '“ is gone.',
  '“ ist wieder aktiv.': '" is active again.',
  '“ liegt wieder an seiner Stelle.': '“ is back in its place.',
  '“ läuft ab dem nächsten Lauf mit': '" runs with from the next run',
  '“ läuft wieder (': '” is running again (',
  '“ läuft wieder mit dem Modell des Entwicklers.':
    '" is running again with the developer\'s model.',
  '“ läuft wieder.': '" is running again.',
  '“ rechnet wieder mit dem Modell aus dem Paket.': '" is using the model from the package again.',
  '“ steht auf': '“ is set to',
  '“ verschwindet endgültig vom Gerät. Zurück kommt es nur aus einer Sicherung.':
    '“ is permanently removed from the device. It only comes back from a backup.',
  '“ wegwerfen': '“ delete',
  '“ werden auf den Stand von': '” will be restored to the snapshot from',
  '“ wird mit ihren Daten und ihrem Programm auf den Stand von':
    '” will be restored, with its data and its program, to the snapshot from',
  '„Generate auth key“ wählen, „Reusable“ anhaken, erzeugen':
    'Choose “Generate auth key”, tick “Reusable”, generate',
  // Klickentwurf 8, Schale am Handy (J60)
  Menü: 'Menu',
  'Menü: alle Apps und Seiten': 'Menu: all apps and pages',
  'Neu aus jeder App': 'New from any app',
  'Menü schließen': 'Close menu',
  'Neu aus jeder App schließen': 'Close new from any app',
  'Zurück zur Startseite': 'Back to home',
  'Fassung: Test. Zu Live wechseln': 'Version: test. Switch to live',
  'Fassung: Live. Zu Test wechseln': 'Version: live. Switch to test',
  // Bausteine der Fach-App (Bibliothek 6.1.0, J61)
  'Datei anhängen': 'Attach file',
  'Foto aufnehmen': 'Take photo',
  'Noch kein Anhang.': 'No attachment yet.',
  PDF: 'PDF',
  Bild: 'Image',
  'Notiz schreiben, @ erwähnt': 'Write a note, @ mentions',
  'Noch keine Notiz.': 'No note yet.',
  // Fehlertexte der gespielten Antworten der Demo (J55, Wächter in uebersetzungen.test.ts)
  'In Test liegt keine neuere Fassung.': 'There is no newer version in test.',
  'Es gibt keine vorige Fassung.': 'There is no previous version.',
  'Ziel ist live oder zurueck.': 'The target is live or back.',
  'Eine Zahl ist nötig.': 'A number is required.',
  'Ein Name ist nötig.': 'A name is required.',
  'Diesen Weg kennt die App nicht.': 'The app does not know this route.',
  'Die Kennung lautet etwa „SB-3".': 'The ID looks like “SB-3”.',
  'Diese Kennung gibt es schon.': 'This ID already exists.',
  'Diesen Satz gibt es nicht.': 'This record does not exist.',
  'Diesen Eintrag gibt es nicht mehr.': 'This entry no longer exists.',
  'Nur PDF oder Bild, mit Namen.': 'PDF or image only, with a name.',
  'Die Datei ist größer als 2 MB.': 'The file is larger than 2 MB.',
  'Zu diesem Vorgang gibt es kein PDF.': 'There is no PDF for this record.',
  'Diese Datei gibt es nicht.': 'This file does not exist.',
  'Die Datei ist leer.': 'The file is empty.',
  'Dieser Vorgang wartet auf keine Freigabe mehr.':
    'This record is no longer waiting for approval.',
  'Eine Ablehnung braucht einen Grund.': 'A rejection needs a reason.',
  'Diese App gibt es nicht.': 'This app does not exist.',
  'Zu dieser Rückmeldung gibt es kein Bild.': 'There is no image for this feedback.',
  'Das darf nur, wer freigibt.': 'Only people who approve may do this.',
  'Diese Freigabe gibt es nicht.': 'This approval does not exist.',
  'Theme ist light, dark oder system.': 'Theme is light, dark or system.',
  'App und Text sind nötig.': 'An app and a text are required.',
  'Das Recht in der Werkstatt fehlt.': 'The workshop permission is missing.',
  'Diese Rückmeldung gibt es nicht.': 'This feedback does not exist.',
  'Unbekannter Stand.': 'Unknown status.',
  'Die Sicht ist admin oder mitarbeit.': 'The view is admin or mitarbeit.',
  'Das Schalten gehört der Werkstatt.': 'Switching belongs to the workshop.',
  'Vorname, Nachname und E-Mail sind nötig.': 'First name, last name and email are required.',
  'Diese E-Mail-Adresse ist schon vergeben.': 'This email address is already taken.',
  'Diese Person gibt es nicht.': 'This person does not exist.',
  'Das eigene Konto lässt sich nicht löschen.': 'You cannot delete your own account.',
  'Das eigene Recht lässt sich nicht ändern.': 'You cannot change your own permission.',
  'Das eigene Konto lässt sich nicht sperren.': 'You cannot lock your own account.',
  'App oder Person gibt es nicht.': 'This app or person does not exist.',

  // KI-Zugang und Betriebsart (J68)
  'Name des Anbieters': 'Name of the provider',
  'So heißt er in Läufen und Meldungen. Sie wählen ihn selbst.':
    'This is how it appears in runs and messages. You choose it yourself.',
  'Steht in der Anleitung des Anbieters als „Base URL“ und endet meist auf /v1. Ohne /chat/completions, das hängt das Gerät an.':
    'The provider’s guide calls it the “Base URL”, and it usually ends in /v1. Leave out /chat/completions, the device adds that.',
  'https://': 'https://',
  'Diese Adresse ist nicht verschlüsselt. Das passt nur zu einem Server im eigenen Netz.':
    'This address is not encrypted. That is only suitable for a server on your own network.',
  'Die Adresse zeigt auf einen anderen Server. Der bisherige Schlüssel gilt dort nicht, tragen Sie den neuen ein. Leer heißt: dieser Server braucht keinen.':
    'The address points to a different server. The current key is not valid there, so enter the new one. Empty means: this server does not need one.',
  'Hinterlegt, endet auf': 'Stored, ends in',
  '. Leer lassen, um ihn zu behalten.': '. Leave empty to keep it.',
  'Der API-Schlüssel aus Ihrem Konto beim Anbieter. Er wird verschlüsselt abgelegt und nie wieder angezeigt.':
    'The API key from your account with the provider. It is stored encrypted and never shown again.',
  'Genau so, wie der Anbieter das Modell in seiner Liste nennt.':
    'Exactly as the provider names the model in its list.',
  'Für Apps, die Fotos oder Scans ansehen. Liest dasselbe Modell auch Bilder, tragen Sie es hier noch einmal ein.':
    'For apps that look at photos or scans. If the same model also reads images, enter it here again.',
  'Anfragen zugleich': 'Simultaneous requests',
  '1 bis 32, weitere warten. 4 passt für die meisten Verträge.':
    '1 to 32, further ones wait. 4 suits most contracts.',
  'Nach dem Speichern gehen Inhalte aus Apps und Flows an „':
    'After saving, content from apps and flows goes to “',
  'Speichern und prüfen': 'Save and check',
  'antwortet.': 'responds.',
  'endet auf': 'ends in',
  'Der KI-Zugang ist gespeichert.': 'The AI access is saved.',
  'Der KI-Zugang ist entfernt.': 'The AI access is removed.',
  'KI-Zugang': 'AI access',
  'Dieses Gerät hat keine lokale KI. Apps und Flows rechnen bei dem Anbieter, den Sie hier eintragen.':
    'This device has no local AI. Apps and flows use the provider you enter here.',
  'Inhalte, die Apps und Flows an die KI geben, gehen an „':
    'Content that apps and flows pass to the AI goes to “',
  'Kein KI-Modell eingerichtet. Apps laufen, aber ihre KI-Schritte melden, dass ein Modell fehlt.':
    'No AI model set up. Apps run, but their AI steps report that a model is missing.',
  'Verbindung prüfen': 'Check connection',
  'Die Prüfung stellt jedem Modell eine kurze Frage ohne Inhalte aus Ihren Apps.':
    'The check asks each model a short question without any content from your apps.',
  'Was hier nicht geht': 'What does not work here',
  'Suche nach ähnlichen Inhalten (Einbettungen): das rechnet nur eine lokale KI. Apps, die sie brauchen, bekommen eine Fehlermeldung.':
    'Search for similar content (embeddings): only a local AI can do this. Apps that need it get an error message.',
  'Bilder ansehen: dafür fehlt oben ein Modell für Bilder. Text aus Fotos und Scans liest das Gerät trotzdem selbst.':
    'Looking at images: this needs a model for images above. The device still reads text from photos and scans itself.',
  'KI-Zugang entfernen?': 'Remove AI access?',
  'Der Schlüssel wird gelöscht. KI-Schritte in Apps und Flows gehen erst wieder, wenn ein neuer Zugang eingetragen ist.':
    'The key is deleted. AI steps in apps and flows only work again once new access is entered.',
  '“ rechnet mit dem KI-Zugang des Geräts.': '” uses the device’s AI access.',
  'KI-Schritte dieser App melden das, bis der KI-Zugang vollständig ist.':
    'AI steps of this app report this until the AI access is complete.',
  'KI-Zugang einrichten': 'Set up AI access',
  'Kein KI-Modell eingerichtet': 'No AI model set up',
  'Läuft ohne KI': 'Runs without AI',
  '. Das Gerät sichert vorher und geht bei einem Fehler von selbst zurück.':
    '. The device makes a backup first and goes back by itself if something fails.',
  'Konten, Lizenz, Apps mit ihren Daten, Flows, Modelle und der Firmenordner bleiben, wie sie sind.':
    'Accounts, licence, apps with their data, flows, models and the company folder stay as they are.',
  'Konten, Lizenz, Apps mit ihren Daten, Flows, der KI-Zugang und der Firmenordner bleiben, wie sie sind.':
    'Accounts, licence, apps with their data, flows, the AI access and the company folder stay as they are.',
  ': hostet Ihre Apps auf diesem Gerät; Daten und Protokolle liegen hier.':
    ': hosts your apps on this device; data and logs are stored here.',
  'Was eine App an die KI gibt, geht an „': 'What an app passes to the AI goes to “',
  'KI-Zugang des Geräts': 'The device’s AI access',
  'Es ist noch keiner eingetragen.': 'None has been entered yet.',
  'Bei einem anderen Anbieter': 'With a different provider',
  'Nur dieser Flow schickt seine Inhalte dann dorthin.':
    'Only this flow then sends its content there.',
  'Kein KI-Modell eingerichtet.': 'No AI model set up.',
  'Der KI-Zugang nennt kein Modell für Bilder.': 'The AI access names no model for images.',

  // Zweiter Faktor (J75)
  'Zweiter Faktor': 'Second factor',
  'QR-Code für die Authenticator-App': 'QR code for the authenticator app',
  'Ihre Wiederherstellungscodes': 'Your recovery codes',
  'Ist das Telefon weg, kommen Sie mit einem davon herein. Jeder gilt einmal. Sie stehen nur jetzt hier: bewahren Sie sie getrennt vom Telefon auf.':
    'If your phone is gone, one of these lets you in. Each works once. They are shown only now: keep them separate from your phone.',
  Herunterladen: 'Download',
  'Ich habe sie gesichert': 'I have saved them',
  Einrichten: 'Set up',
  'Sie brauchen eine Authenticator-App auf dem Telefon, zum Beispiel die, die Sie schon für andere Konten nutzen.':
    'You need an authenticator app on your phone, for example the one you already use for other accounts.',
  'Mit der App verbinden': 'Connect the app',
  'Scannen Sie den QR-Code in der App und geben Sie den Code ein, den sie danach zeigt. Erst damit ist der zweite Faktor an.':
    'Scan the QR code in the app and enter the code it then shows. Only then is the second factor on.',
  'Oder von Hand eintippen': 'Or type it in',
  'Code aus der App': 'Code from the app',
  'Der Zustand ließ sich nicht laden.': 'The status could not be loaded.',
  'Eingeschaltet seit': 'On since',
  Wiederherstellungscodes: 'Recovery codes',
  'Für den Fall, dass das Telefon weg ist. Neue Codes ersetzen die alten.':
    'In case your phone is gone. New codes replace the old ones.',
  'Neue Codes': 'New codes',
  Noch: 'Still',
  'von 10 übrig.': 'of 10 left.',
  'Passwort für den Firmenordner': 'Password for the company folder',
  'Der Firmenordner kennt keinen Code und nimmt Ihr Anmeldepasswort deshalb nicht mehr. Verbundene Rechner arbeiten weiter. Wer sich dort selbst anmeldet, braucht dieses eigene Passwort; ein neues ersetzt das alte.':
    'The company folder cannot ask for a code, so it no longer accepts your sign-in password. Connected computers keep working. To sign in there yourself, you need this separate password; a new one replaces the old one.',
  'Passwort erzeugen': 'Generate password',
  'Es steht nur jetzt hier.': 'It is shown only now.',
  'Danach genügt zum Anmelden wieder das Passwort.':
    'After that, the password alone is enough to sign in again.',
  'Zum Passwort kommt bei der Anmeldung ein Code von Ihrem Telefon. Freiwillig, und empfohlen, wenn das Gerät aus dem Internet erreichbar ist.':
    'When you sign in, a code from your phone is added to the password. Optional, and recommended if the device can be reached from the internet.',
  Code: 'Code',
  'Sechs Ziffern aus Ihrer Authenticator-App. Telefon nicht da? Dann geht hier auch ein Wiederherstellungscode.':
    'Six digits from your authenticator app. Phone not at hand? A recovery code works here too.',
  'Nach zu vielen Fehlversuchen ist dieses Konto von hier aus für 15 Minuten gesperrt. Danach geht es wieder; sofort hilft der Administrator.':
    'After too many failed attempts, this account is locked from here for 15 minutes. After that it works again; the administrator can help right away.',
  'Für dieses Konto gab es zu viele falsche Codes. Ein Wiederherstellungscode geht weiterhin, und jeder Browser, in dem Sie sich schon mit Code angemeldet haben.':
    'There were too many wrong codes for this account. A recovery code still works, and so does any browser in which you have already signed in with a code.',
  'Der Code stimmt nicht oder wurde schon benutzt. Nehmen Sie den nächsten aus der App.':
    'The code is incorrect or has already been used. Use the next one from the app.',
  'Der Code stimmt nicht oder wurde schon benutzt.':
    'The code is incorrect or has already been used.',
  'Nach dem Code des zweiten Faktors fragt dieser Befehl noch nicht. Schalten Sie ihn zum Verbinden kurz aus. Ist der Rechner verbunden, arbeitet er auch mit zweitem Faktor weiter.':
    'This command does not ask for the code of the second factor yet. Turn it off briefly to connect. Once the computer is connected, it keeps working with the second factor on.',

  // Öffentlicher Betrieb (J71)
  'Dieses Gerät ist aus dem Internet erreichbar. Administratoren melden sich deshalb mit Passwort und Code an.':
    'This device can be reached from the internet. Administrators therefore sign in with a password and a code.',
  'Zum Beispiel für ein neues Telefon. Danach richten Sie ihn sofort wieder ein, vorher öffnet sich nichts anderes.':
    'For a new phone, for example. You then set it up again right away; nothing else opens before that.',
  'Zum Passwort kommt bei der Anmeldung ein Code von Ihrem Telefon. Dieses Gerät ist aus dem Internet erreichbar, deshalb ist er für Administratoren Pflicht.':
    'When you sign in, a code from your phone is added to the password. This device can be reached from the internet, so it is mandatory for administrators.',
  'Nach dem Code des zweiten Faktors fragt dieser Befehl noch nicht. Solange das Gerät öffentlich erreichbar ist, verbinden Sie den Rechner mit einem Konto ohne das Recht „Verwaltung“.':
    'This command does not ask for the code of the second factor yet. As long as the device is public, connect the computer with an account that does not have the “Administration” right.',
  'Dieses Gerät ist aus dem Internet erreichbar. Das erste Konto legen Sie deshalb nicht hier an.':
    'This device can be reached from the internet. You therefore do not create the first account here.',
  'Stellen Sie am Server um und öffnen Sie diese Seite dann im privaten Netz:':
    'Switch on the server, then open this page in the private network:',
  'Dieses Gerät ist aus dem Internet erreichbar. Das erste Konto entsteht nur im privaten Netz.':
    'This device can be reached from the internet. The first account is only created in the private network.',
  'Bitte richten Sie zuerst den zweiten Faktor ein.': 'Please set up the second factor first.',

  // Der Export für die Hilfe (J85); die Listen kommen aus hilfeExport.js
  Hilfe: 'Help',
  'Name des Unternehmens, Aktualisierung, Lizenz, Fernzugriff, Schlüssel und Hilfe.':
    'Company name, update, license, remote access, keys and help.',
  'Wenn etwas nicht läuft, hilft uns der Export weiter: eine Textdatei mit dem Zustand des Geräts, ohne Passwörter und ohne Daten von Personen.':
    'If something is not working, the export helps us: a text file with the state of the device, without passwords and without personal data.',
  'Export ansehen': 'View export',
  'Wird zusammengestellt …': 'Being compiled …',
  'Der Export ließ sich nicht erzeugen. Am Gerät selbst geht es mit „./scripts/util/export-support-logs.sh“.':
    'The export could not be created. On the device itself, “./scripts/util/export-support-logs.sh” does it.',
  'Export für die Hilfe': 'Export for support',
  'Das ist die ganze Datei. Das Gerät verschickt sie nicht, das tun Sie.':
    'This is the whole file. The device does not send it, you do.',
  'Darin steht': 'It contains',
  'Nicht darin': 'It does not contain',
  'Schicken Sie die Datei an': 'Send the file to',
  'und schreiben Sie dazu, was nicht geht und seit wann.':
    'and add what is not working and since when.',
  'Fassung, Gerätetyp, Speicher, Auslastung und Temperatur':
    'Version, device type, storage, load and temperature',
  'Zustand der Dienste: läuft oder nicht, Neustarts, letzter Fehlercode':
    'State of the services: running or not, restarts, last error code',
  'Wie oft Dienste Fehler melden und welche bekannte Ursache dahintersteckt':
    'How often services report errors and which known cause is behind them',
  'Ereignisse der Selbstheilung, Sicherungen und Aktualisierungen mit Zeitpunkt und Ergebnis':
    'Self-healing events, backups and updates with time and result',
  'Anzahl der Apps, ihrer Flow-Läufe und der Personen, ohne Namen':
    'Number of apps, their flow runs and people, without names',
  'Passwörter, Schlüssel und Werte aus den Einstellungen':
    'Passwords, keys and values from the settings',
  'Namen, E-Mail-Adressen und Anmeldenamen von Personen':
    'Names, email addresses and sign-in names of people',
  'Name der Firma, Gerätename und Adressen im Netz':
    'Company name, device name and network addresses',
  'Inhalte und Namen aus Apps, Flows und dem Firmenordner':
    'Content and names from apps, flows and the company folder',
  'Zeilen aus den Protokollen': 'Lines from the logs',

  // Die Schlüssel für das Ara-Kit (J83)
  'Schlüssel für das Ara-Kit': 'Keys for the Ara-Kit',
  'Mit einem solchen Schlüssel kommt das Ara-Kit ohne Anmeldung auf dieses Gerät. Widerrufen Sie, was niemand mehr braucht.':
    'With such a key, the Ara-Kit reaches this device without signing in. Revoke what nobody needs any more.',
  'Neuer Schlüssel': 'New key',
  'Die Schlüssel ließen sich nicht laden.': 'The keys could not be loaded.',
  'Es gilt kein Schlüssel. Das Ara-Kit kommt erst mit einem neuen auf dieses Gerät.':
    'No key is valid. The Ara-Kit needs a new one to reach this device.',
  'Der Schlüssel aus der Einrichtung gilt noch': 'The key from the setup is still valid',
  'Er stand nach der Installation auf dem Bildschirm und läuft nicht ab. Ersetzen Sie ihn durch einen eigenen, oder widerrufen Sie ihn, wenn ihn niemand benutzt.':
    'It was shown on the screen after the installation and does not expire. Replace it with your own, or revoke it if nobody uses it.',
  Ersetzen: 'Replace',
  Widerrufen: 'Revoke',
  'Apps einspielen': 'Install apps',
  'Der übliche Schlüssel: Apps in den Test bringen, live schalten und entfernen.':
    'The usual key: bring apps into test, switch them live and remove them.',
  'Gerät aktualisieren': 'Update the device',
  'Arasul auf eine neue Fassung bringen. Danach wieder widerrufen.':
    'Bring Arasul to a new version. Revoke it again afterwards.',
  'Rückmeldungen lesen': 'Read feedback',
  'Meldungen aus den Apps lesen, mit den Namen der Personen.':
    'Read feedback from the apps, including people’s names.',
  'bei der Einrichtung entstanden': 'created during setup',
  'am Gerät angelegt': 'created on the device',
  'in der Verwaltung angelegt': 'created in administration',
  'über die Schnittstelle angelegt': 'created through the interface',
  'ohne Bereich': 'no scope',
  'Andere Schlüssel': 'Other keys',
  'Mit ihnen rufen andere Programme dieses Gerät auf, ebenfalls ohne Anmeldung. Nach dem Widerrufen kommt das Programm nicht mehr heran.':
    'Other programs use them to call this device, also without signing in. Once revoked, the program can no longer get in.',
  'läuft nicht ab': 'does not expire',
  'Tragen Sie ihn jetzt im Ara-Kit ein. Er wird nur dieses eine Mal angezeigt.':
    'Enter it in the Ara-Kit now. It is shown only this once.',
  'Wer ihn benutzt, zum Beispiel der Partner oder der Rechner.':
    'Who uses it, for example the partner or the computer.',
  Wofür: 'What for',
  'Einen bisherigen ersetzen?': 'Replace an existing one?',
  'Nein, alle bisherigen gelten weiter': 'No, all existing ones stay valid',
  'Der bisherige gilt sofort nicht mehr. Wer ihn benutzt, braucht dann den neuen.':
    'The existing one stops working at once. Whoever uses it then needs the new one.',
  'Anlegen und ersetzen': 'Create and replace',
  'Der Schlüssel gilt sofort nicht mehr, und das lässt sich nicht zurücknehmen. Wer ihn benutzt, braucht einen neuen. Ihre Apps laufen weiter.':
    'The key stops working at once, and this cannot be undone. Whoever uses it needs a new one. Your apps keep running.',
  'Der Schlüssel, den Sie ersetzen wollten, gilt nicht mehr. Es wurde kein neuer angelegt.':
    'The key you wanted to replace is no longer valid. No new one was created.',
  'Diesen Schlüssel gibt es nicht, oder er gilt nicht mehr.':
    'This key does not exist, or it is no longer valid.',
  'läuft ab': 'expires',
  '“ widerrufen': '” revoke',
  '“ widerrufen?': '” revoke?',
  '“ ist widerrufen.': '” has been revoked.',
  '“ ersetzen': '” replace',
  '“ gilt ab jetzt nicht mehr.': '” is no longer valid.',
};
