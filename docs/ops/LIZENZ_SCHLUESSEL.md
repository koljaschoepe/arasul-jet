# Lizenzschlüssel und Abo-Dateien

Stand: 26.12.2026 (Stufen des Abos; davor Auftrag abo-lizenzdatei, J63). Für den Inhaber von Arasul,
nicht für Kunden.

Das Gerät prüft eine **signierte Lizenzdatei** gegen den öffentlichen
Schlüssel, den es mit jeder Fassung bekommt (`config/public_license_key.pem`,
RSA 4096 Bit, im Container unter `/arasul/config/public_license_key.pem`). Den
**privaten Schlüssel** hat nur der Inhaber. Er liegt

- **nie** im Repo, **nie** am Gerät, **nie** in einem Log, einer Datei auf der
  Platte, einem Argument oder einer Umgebungsvariable,
- in **Bitwarden**, Ordner **Arasul**, als sichere Notiz
  **`Arasul Lizenz privat`** (Inhalt: die PEM-Datei oder eine Zeile base64
  davon),
- übergangsweise noch im macOS-Schlüsselbund (Konto `arasul`, Dienst
  `Arasul Lizenz privat`, Stand J32 vom 17.09.2026). Das Signierwerkzeug fragt
  zuerst Bitwarden und fällt dann auf den Schlüsselbund zurück.

Im Repo liegt nur der öffentliche Schlüssel. Die Tests
(`scripts/test/lizenz-signatur.js`) erzeugen ihre Schlüsselpaare in jedem Lauf
neu und werfen sie weg; ein Testpaar im Repo gibt es nicht.

## Das echte Schlüsselpaar erzeugen (nur einmal, oder beim Wechsel)

Am Mac des Inhabers, in einem leeren Ordner, der danach gelöscht wird. Der
private Schlüssel geht direkt aus `openssl` nach Bitwarden, ohne Datei:

```bash
cd "$(mktemp -d)"
# 1. privat erzeugen und sofort als Notiz nach Bitwarden (Ordner Arasul)
openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:4096 \
  | tee >(openssl pkey -pubout > public_license_key.pem) \
  | base64 | tr -d '\n' \
  | geheim notiz "Arasul Lizenz privat"
# 2. in Bitwarden den Eintrag in den Ordner "Arasul" verschieben (Weboberfläche oder App)
# 3. öffentlichen Schlüssel ins Repo
cp public_license_key.pem <repo>/config/public_license_key.pem
cd - && rm -rf "$OLDPWD"
```

Ein **neues** Paar macht jede bisher ausgestellte Datei ungültig, sobald die
Fassung mit dem neuen öffentlichen Schlüssel ausgerollt ist. Also nur bei
Verdacht auf Abfluss wechseln, und dann allen Kunden mit der neuen Fassung eine
neue Datei schicken.

Prüfen, dass der Eintrag zum Repo passt (gibt nichts Geheimes aus):

```bash
node scripts/util/lizenz-signieren.js --kunde Probe --tage 1 > /dev/null && echo passt
```

Das Werkzeug gibt nur aus, was gegen `config/public_license_key.pem` besteht.

## Eine Abo-Datei ausstellen

1. Der Admin des Kunden kopiert den **Fingerabdruck** seines Geräts
   (Verwaltung → Gerät → Lizenz → „Fingerabdruck und Apps“, oder
   `scripts/util/lizenz-geraet.sh fingerabdruck`).
2. Am Mac des Inhabers:

   ```bash
   node scripts/util/lizenz-signieren.js --abo \
     --kunde "Muster Metallbau GmbH" \
     --stufe team \
     --geraet <fingerabdruck> \
     --bis 2027-12-31 \
     --aus muster-metallbau-2027.arasul-lizenz
   ```

   `--abo` schreibt `art: "abo"`, die Firma, die Laufzeit (heute bis
   `--bis`, 23:59:59 UTC, oder `--tage`), unbegrenzt Apps und die Nutzergrenze
   der Stufe: `--stufe start` bis 5, `team` bis 25, `firma` ohne Grenze (Vorgabe,
   wie auf der Website). Es sind dieselben Felder, die die Website ausstellt. Ohne
   `--geraet` stellt das Werkzeug kein Abo aus: das Gerät lehnt eine Abo-Datei
   ohne Bindung ab, sonst schaltete eine Datei jedes Gerät jeder Firma frei.

3. Die Datei an den Kunden schicken. Sie enthält kein Geheimnis, nur eine
   Unterschrift.

**Verlängern** heißt: eine neue Datei mit dem neuen Ende ausstellen und vor dem
Ablauf schicken. Der Admin spielt sie ein, sie gilt sofort, ohne Ausfall.

## Was das Gerät mit der Datei tut

| Fall                                         | Ergebnis                                                         |
| -------------------------------------------- | ---------------------------------------------------------------- |
| gültig, an dieses Gerät gebunden             | freigeschaltet, Apps ohne Grenze, Personen nach der Stufe        |
| falsche Signatur oder veränderter Inhalt     | abgelehnt, nichts geschrieben, bisherige Lizenz bleibt           |
| an ein anderes Gerät gebunden (fremde Firma) | abgelehnt, die Meldung nennt die Firma der Datei                 |
| Abo-Datei ohne Bindung oder ohne Firma       | abgelehnt (fail-closed)                                          |
| abgelaufen, höchstens 30 Tage                | arbeitet weiter, Hinweis an den Admin mit dem Tag „nur lesen ab“ |
| abgelaufen, mehr als 30 Tage                 | nur lesen: ansehen und exportieren, nichts anlegen oder ändern   |
| danach Datei weg oder Gerätekennung geändert | bleibt nur lesen, bis eine neue gültige Lizenz kommt             |
| nie eine Lizenz getragen                     | ohne Lizenz (drei Konten, drei Apps), wie seit J35               |

Das Gerät merkt sich Firma und Laufzeit seiner Lizenz in der Datenbank
(`lizenz_stand`, J74): ein Abo ab dem Einspielen, jede andere Lizenz erst nach
ihrem Ablauf. Eine laufende Testlizenz ohne `--abo` lässt sich deshalb spurlos
wieder entfernen, ein Abo nicht. **Auf einem Gerät ohne Lizenz nie mit `--abo`
proben:** nach dessen Ablauf und Nachfrist steht es nur zum Lesen bereit.

Gemessen in `scripts/test/lizenz-signatur.js` (Abschnitte 11 und 12),
`apps/dashboard-backend/__tests__/pg/aboNutzergrenze.test.js` und
`apps/dashboard-backend/__tests__/unit/nurLesen.test.js`. Das Gerät ruft
dabei nichts im Netz auf; der Test zählt jeden Verbindungsaufbau.
