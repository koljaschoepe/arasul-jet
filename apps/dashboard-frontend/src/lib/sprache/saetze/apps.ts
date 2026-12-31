/** Sätze der Einstellungen zu Apps, Firmenordner, Personen und Läufen (J62, M7). Siehe `index.ts`. */
export const SAETZE_APPS: Record<string, string> = {
  // Apps: Stände, Zustand
  'Live {}, im Test {}': 'Live {1}, in test {2}',
  '{} steht wieder auf der vorigen Fassung.': '{} is back on the previous version.',
  '{} ist live. Wer sie freigegeben hat, sieht die neue Fassung.':
    '{} is live. Everyone it is released to sees the new version.',
  'Live schalten ({})': 'Switch live ({})',
  'Fassung {} ersetzt {} für alle, denen die App freigegeben ist.':
    'Version {1} replaces {2} for everyone the app is released to.',
  'Fassung {} wird für alle sichtbar, denen die App freigegeben ist.':
    'Version {} becomes visible to everyone the app is released to.',
  'Vorher sichert Arasul die Daten der App. Startet die neue Fassung nicht, schaltet es selbst auf {} und diese Daten zurück. Das dauert etwa zwei Minuten.':
    'Before that, Arasul backs up the app’s data. If the new version does not start, it switches back to {} and restores that data by itself. This takes about two minutes.',
  'Die {} lässt sich nicht ausliefern: {}': 'The {1} cannot be delivered: {2}',
  'Der Server-Teil der {} läuft nicht.': 'The server part of the {} is not running.',
  'Der Server-Teil der {} meldet Fehler.': 'The server part of the {} reports errors.',
  'Die Verbindung zu {} wird abgewiesen.': 'The connection to {} is being rejected.',
  'Noch nicht live. Im Test steht Fassung {}.': 'Not live yet. Version {} is in test.',
  'Läuft mit Fassung {}. Im Test wartet Fassung {}.':
    'Running version {1}. Version {2} is waiting in test.',
  'Läuft mit Fassung {}.': 'Running version {}.',
  '1 Person mit Zugang': '1 person with access',
  '{} Personen mit Zugang': '{} people with access',
  ', davon 1 Testperson': ', of whom 1 is a tester',
  ', davon {} Testpersonen': ', of whom {} are testers',
  '· {} von {} {} aktiv': '· {1} of {2} {3} active',
  'Die {} erfüllt den App-Standard nicht, siehe Fassungen.':
    'The {} does not meet the app default, see versions.',
  'Live- und Testfassung erfüllen den App-Standard nicht, siehe Fassungen.':
    'Live and test versions do not meet the app default, see versions.',
  '{} hat Zugang zu dieser App': '{} has access to this app',
  'Symbol für {}': 'Icon for {}',
  '{} trägt jetzt dieses Symbol in der Leiste.': '{} now shows this icon in the bar.',
  '{} zeigt wieder das neutrale Fenster.': '{} shows the neutral window again.',
  'Bildschirmfotos zu {} gehen ab jetzt an den Agenten.': 'Screenshots for {} now go to the agent.',
  'Bildschirmfotos zu {} bleiben ab jetzt am Gerät.': 'Screenshots for {} now stay on the device.',
  'Neue Freigaben der Stufe {} liegen zuerst bei {}.': 'New releases of tier {1} go to {2} first.',
  'Neue Freigaben der Stufe {} liegen bei allen mit Zugang.':
    'New releases of tier {} go to everyone with access.',
  'Standardperson der Stufe {}': 'Default person for tier {}',
  // Entscheider je Stufe (J64)
  'Die Stufe {} entscheidet ab jetzt nur {}.': 'From now on, only {2} decides tier {1}.',
  'Die Stufe {} entscheiden ab jetzt nur Administratoren.':
    'From now on, only administrators decide tier {}.',
  'Die Stufe {} darf ab jetzt jeder mit Zugang entscheiden.':
    'From now on, everyone with access may decide tier {}.',
  'Wer die Stufe {} entscheidet': 'Who decides tier {}',

  // Apps: Verbindungen
  '{}× genutzt, zuletzt {}': 'used {1} times, last {2}',
  'Die App erreicht {} nicht, obwohl sie eingetragen ist ({}× abgewiesen, zuletzt {}). Meist zeigt der Name auf eine Adresse im Haus; klären Sie die Adresse mit dem Entwickler der App.':
    'The app cannot reach {1} although it is registered ({2} rejected, last {3}). Usually the name points to an address inside the building; clarify the address with the app’s developer.',
  'eingetragen in {}': 'registered in {}',
  'Modell für {}': 'Model for {}',
  'Abgewiesen: 1 Adresse, die die App nicht eingetragen hat':
    'Rejected: 1 address the app has not registered',
  'Abgewiesen: {} Adressen, die die App nicht eingetragen hat':
    'Rejected: {} addresses the app has not registered',
  '{}×, zuletzt {}': '{1} times, last {2}',

  // Apps: Flows, Schritte, Läufe
  'bei „{}“': 'on “{}”',
  'heute um {} Uhr': 'today at {}',
  'morgen um {} Uhr': 'tomorrow at {}',
  '{}, um {} Uhr': '{1} at {2}',
  'Nächster Lauf: {}': 'Next run: {}',
  'Der Termin {} wurde nachgeholt, das Gerät war zu der Zeit nicht erreichbar.':
    'The appointment {} was caught up; the device was unreachable at the time.',
  'Der Termin {} wurde übersprungen.': 'The appointment {} was skipped.',
  'Startet {} · {}': 'Starts {1} · {2}',
  'Flow {} aktiv': 'Flow {} active',
  'Art des Flows {}': 'Type of flow {}',
  '„{}“ ist wieder aktiv.': '“{}” is active again.',
  '„{}“ ist aus und startet nicht, bis Sie ihn wieder einschalten.':
    '“{}” is off and does not start until you switch it on again.',
  'Der Zeitplan von „{}“ ist pausiert. Verpasste Termine werden nicht nachgeholt.':
    'The schedule of “{}” is paused. Missed appointments are not caught up.',
  'Der Zeitplan von „{}“ läuft wieder.': 'The schedule of “{}” is running again.',
  '„{}“ läuft ab dem nächsten Lauf: {}.': '“{1}” runs as {2} from the next run.',
  'Kontext ab {}': 'Context from {}',
  'Rolle {}': 'Role {}',
  'Original: {}': 'Original: {}',
  'Braucht: {}': 'Needs: {}',
  'Modell des Schritts {}': 'Model of step {}',
  '{} (erfüllt nicht alle Fähigkeiten)': '{} (does not meet all capabilities)',
  'Schritt „{}“ läuft ab dem nächsten Lauf mit {}.': 'Step “{1}” runs with {2} from the next run.',
  'Schritt „{}“ läuft wieder mit dem Modell des Entwicklers.':
    'Step “{}” runs with the developer’s model again.',
  'extern: {}': 'external: {}',
  ', Schlüssel endet auf {}': ', key ends in {}',
  'Flow · {}': 'Flow · {}',
  '(Paket: {})': '(package: {})',
  'Bestätigt von {}': 'Confirmed by {}',
  'Abgelehnt von {}': 'Rejected by {}',
  '· Schritt {}': '· Step {}',
  'Ereignis „{}“': 'Event “{}”',
  'Von Hand, {}': 'By hand, {}',
  'an {} übergeben, {}': 'handed to {1}, {2}',
  'Modell für „{}“': 'Model for “{}”',
  'Der Partner hat „{}“ hinterlegt.': 'The partner has set “{}”.',
  'hinterlegt, endet auf {}; leer lassen, um ihn zu behalten':
    'set, ends in {}; leave empty to keep it',
  '„{}“ rechnet wieder mit dem Modell aus dem Paket.':
    '“{}” uses the model from the package again.',
  'Das Modell für „{}“ ist gesetzt.': 'The model for “{}” is set.',
  'Lauf {} abbrechen?': 'Cancel run {}?',
  'Lauf {} ist abgebrochen.': 'Run {} has been cancelled.',
  'Einen Lauf {} gibt es nicht.': 'There is no run {}.',
  'Lauf {}: {}': 'Run {1}: {2}',
  'Lauf {} einzeln öffnen': 'Open run {} on its own',

  // Bruchstücke von Vorlagen, die der Wächter einzeln prüft
  'Personen mit Zugang': 'people with access',
  'Änderungen an Ordnern, Konten oder Rechten sind noch nicht im Firmenordner angekommen. Das passiert, wenn er kurz nicht erreichbar war.':
    'changes to folders, accounts or permissions have not yet arrived in the company folder. This happens when it was briefly unreachable.',
  'Adressen, die die App nicht eingetragen hat': 'addresses the app has not registered',
  'Einträge im Papierkorb.': 'items in trash.',
  'Einträge verschwinden endgültig vom Gerät. Zurück kommen sie nur aus einer Sicherung, die älter ist als jetzt.':
    'items disappear from the device for good. They only come back from a backup that is older than now.',
  'erfüllt den App-Standard nicht, siehe Fassungen.':
    'does not meet the app default, see versions.',

  // Firmenordner
  '„{}“ angelegt.': '“{}” created.',
  '„{}“ angelegt. Er kommt bei den Mitarbeitern an, sobald Sie „Jetzt nachholen“ wählen.':
    '“{}” created. It reaches the employees as soon as you choose “Catch up now”.',
  '„{}“ ist weg.': '“{}” is gone.',
  'Nachgeholt: {} Konten, {} Ordner, {} Rechte':
    'Caught up: {1} accounts, {2} folders, {3} permissions',
  '; {} noch offen.': '; {} still pending.',
  'auf dem Gerät sind nur noch {} frei.': 'only {} left free on the device.',
  '{} von {} belegt, frei {}.': '{1} of {2} used, {3} free.',
  'Ein Abgleich, der mehr bringt, wird abgewiesen. Heben Sie die Grenze in der Spalte „Platz“ an oder sprechen Sie mit Ihrem Betreuer über mehr Platz auf dem Gerät.':
    'A sync that brings in more is rejected. Raise the limit in the “Space” column or talk to your administrator about more space on the device.',
  'Ein Abgleich, der mehr bringt, wird abgewiesen. Heben Sie die Grenze in der Spalte „Platz“ an.':
    'A sync that brings in more is rejected. Raise the limit in the “Space” column.',
  '· {} offen': '· {} pending',
  'Eine Änderung an Ordnern, Konten oder Rechten ist noch nicht im Firmenordner angekommen. Das passiert, wenn er kurz nicht erreichbar war.':
    'One change to folders, accounts or permissions has not yet arrived in the company folder. This happens when it was briefly unreachable.',
  '{} Änderungen an Ordnern, Konten oder Rechten sind noch nicht im Firmenordner angekommen. Das passiert, wenn er kurz nicht erreichbar war.':
    '{} changes to folders, accounts or permissions have not yet arrived in the company folder. This happens when it was briefly unreachable.',
  'Letzte Änderungen in {}': 'Latest changes in {}',
  '„{}“ hat keine Grenze mehr; er nimmt auf, bis das Gerät voll ist.':
    '“{}” has no limit anymore; it takes in data until the device is full.',
  'Die Grenze von „{}“ steht auf {}.': 'The limit of “{1}” is set to {2}.',
  'Grenze von „{}“': 'Limit of “{}”',
  ', auf dem Gerät frei {}': ', {} free on the device',
  'Darin liegen schon {}; die Grenze muss mindestens so groß sein.':
    '{} already in it; the limit must be at least that large.',
  '+ {} frühere Fassungen': '+ {} earlier versions',
  '„{}“ wegwerfen': 'Discard “{}”',
  'Papierkorb von „{}“': 'Trash of “{}”',
  '1 Eintrag im Papierkorb.': '1 item in trash.',
  '{} Einträge im Papierkorb.': '{} items in trash.',
  'gelöscht {}': 'deleted {}',
  'lag in {} ·': 'was in {} ·',
  '„{}“ liegt wieder an seiner Stelle.': '“{}” is back in its place.',
  'Der Papierkorb von „{}“ ist leer.': 'The trash of “{}” is empty.',
  '1 Eintrag verschwindet endgültig vom Gerät. Zurück kommt er nur aus einer Sicherung, die älter ist als jetzt.':
    '1 item disappears from the device for good. It only comes back from a backup that is older than now.',
  '{} Einträge verschwinden endgültig vom Gerät. Zurück kommen sie nur aus einer Sicherung, die älter ist als jetzt.':
    '{} items disappear from the device for good. They only come back from a backup that is older than now.',
  '„{}“ ist endgültig entfernt.': '“{}” has been removed for good.',
  '„{}“ verschwindet endgültig vom Gerät. Zurück kommt es nur aus einer Sicherung.':
    '“{}” disappears from the device for good. It only comes back from a backup.',
  'Recht von {} auf {}': 'Permission of {1} on {2}',

  // Personen
  'Neues Startpasswort für {}?': 'New start password for {}?',
  'Verwaltung für {}': 'Administration for {}',
  'Recht in der Werkstatt für {}': 'Permission in the workshop for {}',
  '{} für {} freigeben': 'Release {1} to {2}',
  'Zuletzt angemeldet: {}': 'Last signed in: {}',
  'Startpasswort für {}': 'Start password for {}',
  '„{}“ rechnet mit dem KI-Zugang des Geräts.': '“{}” uses the device’s AI access.',
  'Der Flow rechnet bei „{}“, wie alles auf diesem Gerät.':
    'The flow uses “{}”, like everything on this device.',
};
