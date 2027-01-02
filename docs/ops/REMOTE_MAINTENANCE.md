# Fernwartung / Remote Maintenance

> Dokumentation fuer den Fernzugriff auf ein ausgeliefertes Arasul-Geraet.
> Nur in Absprache mit dem Kunden durchzufuehren.

---

## Voraussetzungen

- Kunde hat Fernwartung zugestimmt
- Jetson hat Internetverbindung
- SSH-Zugang ist eingerichtet (Port 2222)

---

## Option 1: Tailscale VPN (empfohlen)

Tailscale ist ein WireGuard-basiertes Mesh-VPN, das ohne offene Ports funktioniert.
Es ist in die Arasul-Plattform integriert und kann ueber das Dashboard konfiguriert werden.

### Vorteile

- **Kein Port-Forwarding noetig:** Funktioniert hinter NAT und Firewalls
- **Zero-Config Mesh-VPN:** Geraete verbinden sich automatisch
- **Ende-zu-Ende verschluesselt:** WireGuard-basiert
- **SSH integriert:** Tailscale SSH ohne separate Konfiguration
- **Dashboard-Integration:** Status und Verwaltung direkt in der Web-Oberflaeche

### Einrichtung

Tailscale wird waehrend des Setup-Wizards konfiguriert (`scripts/interactive_setup.sh`).
Nachtraeglich kann es manuell eingerichtet werden:

```bash
# Installieren:
curl -fsSL https://tailscale.com/install.sh | sh

# Verbinden (Auth-Key von https://login.tailscale.com/admin/settings/keys):
sudo tailscale up --authkey tskey-auth-... --ssh --accept-routes

# Status pruefen:
tailscale status
```

**Danach den Schluesselablauf abschalten, sonst bricht der Zugang nach 90
Tagen.** Tailscale laesst Geraeteschluessel standardmaessig verfallen. Auf dem
Arbeitsgeraet am 24.08.2026 nachgesehen:

```bash
sudo tailscale status --json | python3 -c \
  "import sys,json; print(json.load(sys.stdin)['Self'].get('KeyExpiry'))"
# 2026-11-22T21:06:57Z
```

Bei einem Geraet im Haus ist das eine Unbequemlichkeit. Bei einem
ausgelieferten Kundengeraet ist es der Verlust des Fernwartungszugangs: nach
Ablauf kommt niemand mehr heran, und der Kunde muesste den Schluessel vor Ort
neu setzen.

Abgeschaltet wird der Ablauf **in der Konsole**, nicht auf dem Geraet:
https://login.tailscale.com/admin/machines, Geraet auswaehlen,
"Disable key expiry". Das gehoert zur Auslieferung wie das Erstpasswort.

Nachsehen, wann er ablaeuft, geht auch ohne Konsole:

```bash
sudo tailscale status --json | grep -o '"KeyExpiry":"[^"]*"'
# nichts zurueck heisst: Ablauf ist abgeschaltet, so soll es sein
```

### Zugriff nach Einrichtung

Ein Gerät, ein Denkmodell: im LAN über seinen Netznamen, unterwegs über den
Tailscale-MagicDNS-Namen — immer derselbe Name statt roher IPs.

```bash
# Dashboard im LAN:
https://arasul                        # Rückfall: https://arasul.local

# Dashboard unterwegs (Tailscale):
https://<geraet>.<tailnet>.ts.net     # oder https://<tailscale-ip>

# SSH:
ssh arasul@<tailscale-ip>

# Tailscale SSH (ohne SSH-Keys):
ssh arasul@<hostname>
```

> **Beide Wege beantwortet Traefik, mit demselben Zertifikat aus der
> Geräte-CA.** `tailscale serve` wird bewusst NICHT verwendet: es lässt
> tailscaled `100.x.y.z:443` binden, danach bekommt Traefik `0.0.0.0:443` nicht
> mehr, und das Gerät ist im eigenen Firmennetz nicht mehr erreichbar (am
> 28.08.2026 am Orin gemessen, Phase C10). Die Browserwarnung geht auf beiden
> Wegen mit demselben Schritt weg: das Gerätezertifikat einmal verteilen, siehe
> [NETZNAME_UND_ZERTIFIKAT.md](NETZNAME_UND_ZERTIFIKAT.md). Der genaue
> Zugriffsname steht im Dashboard unter **Verwaltung → Gerät → Fernzugriff**
> (neben „Unterwegs“).

### Dashboard-Verwaltung

Im Dashboard unter **Verwaltung → Gerät → Fernzugriff** (seit 04.10.2026):

- ein Schalter (an oder aus) mit der Adresse für unterwegs und im Firmennetz
- einschalten öffnet einen Dialog für den Auth-Key, ausschalten fragt nach
- aufgeklappt unter „Technik“: IP, Tailnet, Geraete im Tailnet, SSH-Befehl

### Monitoring

- Tailscale-Status wird alle 30s im Dashboard aktualisiert
- Self-Healing-Agent ueberwacht die VPN-Verbindung
- Verbindungsabbrueche werden im Event-Log protokolliert

---

## Option 2: SSH-Reverse-Tunnel

Kein offener Port beim Kunden noetig. Der Jetson baut eine ausgehende Verbindung auf.

### Auf dem Jetson (Kundenseite)

```bash
# Reverse-Tunnel zu einem Support-Server aufbauen:
ssh -R 0:localhost:2222 support-server.example.com -N -f

# Oder mit autossh fuer stabile Verbindung:
autossh -M 0 -R 0:localhost:2222 support-server.example.com -N -f \
  -o "ServerAliveInterval 30" \
  -o "ServerAliveCountMax 3"
```

### Auf dem Support-Server

```bash
# Verbindung zum Kunden-Jetson:
ssh -p <zugewiesener-port> arasul@localhost
```

---

## Option 3: Cloudflare Tunnel

Wird primaer fuer Google OAuth und externe Webhooks verwendet (erfordert oeffentliche HTTPS-URL).
Fuer reinen Fernzugriff ist Tailscale (Option 1) besser geeignet.

### Einrichtung

1. Cloudflare-Konto mit Domain erforderlich
2. Tunnel-Token in `.env` setzen:
   ```
   CLOUDFLARE_TUNNEL_TOKEN=<token>
   ```
3. Tunnel starten:
   ```bash
   docker compose -f docker-compose.yml \
     -f services/cloudflared/docker-compose.override.yml \
     up -d cloudflared
   ```

### Zugriff

- Web: `https://<tunnel-domain>`
- SSH: Via Cloudflare Access konfigurieren

---

## Option 4: VPN (WireGuard manuell)

Fuer Kunden mit eigener VPN-Infrastruktur. Tailscale (Option 1) nutzt WireGuard
automatisch - diese Option ist nur fuer manuelle Konfiguration.

### WireGuard installieren

```bash
sudo apt install wireguard

# Schluessel generieren:
wg genkey | tee /etc/wireguard/private.key | wg pubkey > /etc/wireguard/public.key
chmod 600 /etc/wireguard/private.key
```

### Konfiguration (`/etc/wireguard/wg0.conf`)

```ini
[Interface]
PrivateKey = <private-key>
Address = 10.0.0.2/24

[Peer]
PublicKey = <support-server-public-key>
Endpoint = vpn.example.com:51820
AllowedIPs = 10.0.0.0/24
PersistentKeepalive = 25
```

### Verbindung aktivieren

```bash
sudo wg-quick up wg0
# Automatisch bei Neustart:
sudo systemctl enable wg-quick@wg0
```

---

## Export für die Hilfe

Vor der Fernwartung, oft statt ihr: eine Textdatei mit dem Zustand des Geräts.

**In der Oberfläche:** Verwaltung → Gerät → **Hilfe** → „Export ansehen“. Dort
steht der ganze Text, bevor ihn jemand herunterlädt. „Herunterladen“ speichert
genau diesen Text. Das Gerät verschickt nichts von selbst.

**Am Gerät**, auch wenn die Oberfläche nicht antwortet:

```bash
./scripts/util/export-support-logs.sh
# legt data/arasul-hilfe-<Datum>-<Uhrzeit>.txt an
```

Beide Wege nutzen denselben Erzeuger
(`apps/dashboard-backend/src/services/hilfe/`).

**Darin steht:**

- Fassung, Gerätetyp, Speicher, Auslastung und Temperatur
- Zustand der Dienste: läuft oder nicht, Neustarts, letzter Fehlercode
- Wie oft Dienste Fehler melden und welche bekannte Ursache dahintersteckt
- Ereignisse der Selbstheilung, Sicherungen und Aktualisierungen mit Zeitpunkt und Ergebnis
- Anzahl der Apps, ihrer Flow-Läufe und der Personen, ohne Namen

**Nicht darin:**

- Passwörter, Schlüssel und Werte aus den Einstellungen
- Namen, E-Mail-Adressen und Anmeldenamen von Personen
- Name der Firma, Gerätename und Adressen im Netz
- Inhalte und Namen aus Apps, Flows und dem Firmenordner
- Zeilen aus den Protokollen

**Warum das hält:** Der Export schwärzt nichts, er nimmt nur auf, was erlaubt
ist: feste Sätze aus dem Quelltext, Zahlen, Zeitpunkte, Fassungsnummern und
Wörter aus festen Listen. Aus den Protokollen zählt er bekannte Ursachen und die
eigenen Meldungen der Verwaltung; statt der Werte darin steht „…“. Geprüft wird
das bei jeder Änderung mit Markern für Passwörter, Schlüssel, Namen,
E-Mail-Adressen und App-Inhalte, als Test
(`apps/dashboard-backend/__tests__/unit/hilfeExport.test.js`) und an einem frisch
installierten Gerät (`scripts/test/hilfe-export-abnahme.sh`).

**Archive aus Fassungen vor 0.20.0** (`data/support-logs-*.tar.gz`,
`data/diagnostics/`) enthalten Protokollzeilen und damit möglicherweise Namen und
Zugangsdaten. Nicht mehr verschicken, löschen.

Braucht die Hilfe mehr, etwa eine bestimmte Protokollzeile, sieht der
Administrator sie am Gerät selbst an (`docker compose logs <dienst>`) und
entscheidet, was er weitergibt.

---

## Heartbeat-Monitoring (optional)

Falls der Kunde zustimmt, kann ein Heartbeat-Endpoint fuer Remote-Monitoring aktiviert werden:

### Endpoint

```
GET /api/system/heartbeat
```

Antwortet ohne Authentifizierung mit:

```json
{
  "status": "ok",
  "uptime": 123456,
  "version": "1.0.0",
  "timestamp": "2026-02-17T10:00:00.000Z"
}
```

### Monitoring-Abfrage

```bash
# Einfacher Health-Check:
curl -sf http://<jetson-ip>/api/system/heartbeat | jq .status

# Monitoring-Script (z.B. alle 5 Minuten):
*/5 * * * * curl -sf http://<jetson-ip>/api/system/heartbeat || echo "ALERT: Jetson offline"
```

---

## Sicherheitshinweise

- Fernzugriff nur mit ausdruecklicher Genehmigung des Kunden
- **Arasul zeichnet Fernsitzungen nicht auf.** Im Protokoll der Plattform stehen
  Anmeldungen an der Oberflaeche und Aenderungen ueber sie. Was jemand per SSH
  tut, steht dort nicht; dass er sich angemeldet hat, steht im Systemprotokoll
  des Geraets (`journalctl -u ssh`, bei Tailscale SSH `journalctl -u tailscaled`).
  Verlangt der Kunde einen Nachweis, fuehrt der Wartende ihn selbst
- Tunnel nach Wartung beenden / deaktivieren
- Keine Kundendaten herunterladen oder speichern
- SSH-Keys nach Wartung rotieren wenn noetig
