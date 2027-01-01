# Traefik Reverse Proxy Configuration

## Overview

Traefik serves as the central reverse proxy for the Arasul Platform, handling:

- HTTP/HTTPS routing
- TLS termination
- Rate limiting
- Load balancing
- Health checks

## Architecture

```
Internet/LAN
    ↓
  Port 80/443
    ↓
  Traefik
    ├─→ Dashboard Frontend (/)
    ├─→ Dashboard Backend API (/api, /v1/*)
    └─→ Apps (/apps, über das Backend)
```

## Configuration Files

### Static Configuration (`traefik.yml`)

Main Traefik configuration:

- **Entrypoints**: HTTP (80), HTTPS (443), Dashboard (8080)
- **Certificate Resolver**: `oeffentlich` (Let's Encrypt, TLS-ALPN-01), benutzt nur vom Router `domain`
- **Providers**: Docker labels + file-based dynamic config
- **Logging**: JSON format to `/arasul/logs/reverse-proxy/traefik.log`
- **Metrics**: Prometheus format

### Dynamic Configuration

#### `dynamic/routes.yml`

HTTP routers and services:

- **dashboard-frontend**: `/` → dashboard-frontend:3000
- **dashboard-api**: `/api` → dashboard-backend:3001
- **dashboard-v1-openai**: `/v1/chat`, `/v1/embeddings`, `/v1/models` → dashboard-backend:3001
- **auth-api**: `/api/auth` → dashboard-backend:3001 (stricter rate limit)
- **auth-probe-api**: `/api/auth/session`, `/api/auth/needs-setup` → dashboard-backend:3001
- **apps-frontend**, **apps-me**, **apps-me-test**: `/apps` → dashboard-backend:3001
- **traefik-dashboard**: `/api/traefik` → `api@internal` (forward-auth)

Sprachmodell und Einbettungen erreicht niemand mehr an Backend und
Warteschlange vorbei: die Direktwege `/models` und `/embeddings` sind am
06.10.2026 gefallen. Modelle gehen über `/api/models`, Einbettungen über
`/v1/embeddings`.

#### `dynamic/domain.yml`

Der Router `domain` entsteht nur, wenn `ARASUL_DOMAIN` gesetzt ist
(`./arasul domain <name>`). Ohne Domain ist die Datei leer.

#### `dynamic/tls.yml`

Das Zertifikat des Geräts als Vorgabe für jeden Aufruf.

#### `dynamic/middlewares.yml`

Rate limiting and security:

**Rate Limits:**

- Auth API: 30 req/min, burst 10 (`rate-limit-auth`)
- Auth-Proben: 120 req/min (`rate-limit-auth-probe`)
- General API: 100 req/s (`rate-limit-api`)

**Security Headers:**

- `X-Frame-Options: SAMEORIGIN`
- `X-Content-Type-Options: nosniff`
- `X-XSS-Protection: 1; mode=block`
- `Strict-Transport-Security`
- Custom `X-Powered-By: Arasul Platform`

**Other Middlewares:**

- Compression (gzip)
- Body limit (50 MB)
- Forward-Auth (`/api/auth/verify`)

## Routing Priority

Routes are matched by priority (higher = first):

| Priority | Route         | Path                                          |
| -------- | ------------- | --------------------------------------------- |
| 50       | App-Anmeldung | `/apps/<id>/api/me`, `/apps/<id>/test/api/me` |
| 35       | Traefik       | `/api/traefik`                                |
| 30       | Apps          | `/apps`                                       |
| 25       | Auth-Proben   | `/api/auth/session`, `/api/auth/needs-setup`  |
| 20       | Auth          | `/api/auth`                                   |
| 12       | OpenAI-Weg    | `/v1/chat`, `/v1/embeddings`, `/v1/models`    |
| 10       | General API   | `/api`                                        |
| 1        | Frontend      | `/`                                           |

## TLS/HTTPS

### Das Zertifikat kommt vom Gerät selbst

Das gilt für jedes Gerät, auch für eines mit eigener Domain: unter seiner
Adresse und seinem Netznamen zeigt Traefik immer dieses Zertifikat. Für
`arasul.local` könnte kein öffentlicher Aussteller eines geben.

```
config/traefik/certs/
  arasul-ca.key    der private Schlüssel der Geräte-CA. Verlässt das Gerät nie.
  arasul-ca.crt    das CA-Zertifikat. Diese Datei verteilt der Admin.
  arasul.key       der private Schlüssel des Geräts.
  arasul.crt       das Zertifikat des Geräts, dahinter die CA.
```

Angelegt von `scripts/security/geraete-zertifikat.sh` (aufgerufen von
`./arasul bootstrap`, `scripts/setup/preconfigure.sh` und `./arasul zertifikat`),
erneuert von der Selbstheilung, sobald weniger als 60 Tage bleiben. Traefik
liest die Dateien über `dynamic/tls.yml` unter `/etc/traefik/certs`.

Warum `stores.default.defaultCertificate` dort steht und `sniStrict` aus
bleibt: ein Aufruf über eine IP-Adresse schickt keinen Namen mit, und ohne
Vorgabezertifikat hätte Traefik an dieser Stelle nichts anzubieten.

Die ganze Geschichte, samt Anleitung zum Verteilen der CA auf Windows, macOS,
iOS und Android: [`docs/ops/NETZNAME_UND_ZERTIFIKAT.md`](../../docs/ops/NETZNAME_UND_ZERTIFIKAT.md).

### Eigene Domain mit öffentlichem Zertifikat (J71)

Nur im Zugang `oeffentlich`, nur ausdrücklich:

```bash
./arasul domain arasul.firma.de   # holen und warten, bis es da ist
./arasul domain                   # welche Domain gilt
./arasul domain aus               # wieder nur das Zertifikat des Geräts
```

- `traefik.yml` kennt den Aussteller `oeffentlich`. Er ruht, bis ein Router ihn
  nennt, und das tut allein `dynamic/domain.yml`. Ohne Domain fragt Traefik nie
  bei Let's Encrypt an.
- **TLS-ALPN-01:** der Aussteller prüft den Namen über Port 443. Port 80 und
  eine E-Mail-Adresse braucht es nicht.
- Konto und Zertifikat liegen in `/acme/acme.json` im Volume `arasul-acme` und
  überstehen Updates. Wechselt die Domain oder geht sie aus, legt `./arasul`
  die Datei unter ihrem Namen daneben: Traefik erneuerte sie sonst weiter. Traefik erneuert 30 Tage vor dem Ablauf; bleiben weniger
  als 14, meldet es die Selbstheilung (`check_domain_cert`).
- Dasselbe Zertifikat gilt auf 8443 für den Firmenordner.

Den Beleg führt `scripts/test/mietserver-vm.sh` in der CI gegen Pebble, den
Testserver von Let's Encrypt.

### HTTP to HTTPS Redirect

All HTTP traffic (port 80) is automatically redirected to HTTPS (port 443):

```yaml
entryPoints:
  web:
    address: ':80'
    http:
      redirections:
        entryPoint:
          to: websecure
          scheme: https
          permanent: true
```

## Rate Limiting

### Configuration

Rate limits use Traefik's `rateLimit` middleware with token bucket algorithm:

```yaml
rate-limit-api:
  rateLimit:
    average: 100 # 100 requests per period
    period: 1s # Period duration
    burst: 50 # Allow 50 burst requests
```

### Die zwei Proben jeder Seitenladung

`GET /api/auth/session` und `GET /api/auth/needs-setup` haben seit dem
29.08.2026 eine eigene Middleware (`rate-limit-auth-probe`, 120 je Minute) und
einen eigenen Router mit hoeherer Prioritaet. Vorher lagen sie unter
`rate-limit-auth` mit 30 je Minute fuer das ganze Praefix `/api/auth` -- eine
Seitenladung kostet beide, also war ein Buero hinter einer NAT-IP nach fuenf
Seiten dicht. Das Backend hatte diese Grenze in G1 auf 120 gehoben; wirksam
wurde es erst, als hier dieselbe Zahl stand.

`scripts/test/drosselzahlen.py` prueft bei jedem Zug, dass der Vorbau nicht
enger ist als das Backend.

### Rate Limit Headers — es gibt KEINE

Traefiks `rateLimit` schickt **keine** `RateLimit-*`- oder
`X-RateLimit-*`-Kopfzeilen. Hier stand bis zum 29.08.2026 das Gegenteil, und
das war teuer: die Abnahmen fuehren ueber jede Drossel Buch, die eine
Kopfzeile traegt, meldeten „nie auf eine Drossel gewartet" und wurden trotzdem
rot -- an einer Drossel, die sie nicht sehen konnten.

Woran die beiden zu unterscheiden sind:

|               | Traefik                      | Backend (`express-rate-limit`) |
| ------------- | ---------------------------- | ------------------------------ |
| `RateLimit-*` | fehlen                       | immer da                       |
| Rumpf des 429 | `Too Many Requests` als Text | JSON mit `error`               |

Wer eine Drossel sucht, prueft deshalb **beide** Schichten. Ein 429 ohne
Kopfzeilen kam aus dem Vorbau und steht nicht im Backend-Log.

### Testing Rate Limits

```bash
# Test auth rate limit (30 req/min, burst 10 — die Proben haben ihre eigene)
for i in {1..15}; do
  curl -sk -o /dev/null -w "%{http_code}\n" https://arasul.local/api/auth/login
done
# Nach gut zehn Aufrufen in Folge (burst) kommt 429 Too Many Requests
```

## Health Checks

All backend services have health checks:

| Service            | Path          | Interval | Timeout |
| ------------------ | ------------- | -------- | ------- |
| Dashboard Backend  | `/api/health` | 10s      | 2s      |
| Dashboard Frontend | `/`           | 30s      | 3s      |

Unhealthy backends are automatically removed from load balancing.

## Monitoring

### Access Logs

Location: `/arasul/logs/reverse-proxy/traefik-access.log`

Format: JSON with fields:

- `ClientAddr`: Client IP
- `RequestMethod`: HTTP method
- `RequestPath`: Request path
- `RouterName`: Matched router
- `ServiceName`: Backend service
- `StatusCode`: HTTP status
- `Duration`: Request duration (ms)

**Only logs:**

- Errors (4xx, 5xx status codes)
- Slow requests (>100ms)

### Application Logs

Location: `/arasul/logs/reverse-proxy/traefik.log`

Format: JSON with fields:

- `level`: Log level (DEBUG, INFO, WARN, ERROR)
- `msg`: Log message
- `time`: Timestamp

### Prometheus Metrics

Endpoint: `http://traefik:8080/metrics`

Metrics include:

- `traefik_entrypoint_requests_total`
- `traefik_entrypoint_request_duration_seconds`
- `traefik_service_requests_total`
- `traefik_service_request_duration_seconds`

Query examples:

```promql
# Request rate per service
rate(traefik_service_requests_total[5m])

# P95 latency
histogram_quantile(0.95, traefik_service_request_duration_seconds_bucket)

# Error rate
sum(rate(traefik_service_requests_total{code=~"5.."}[5m]))
```

### Traefik Dashboard

Die API des Dashboards läuft nicht offen (`api.insecure: false`). Erreichbar ist
sie über den Router `traefik-dashboard` unter `/api/traefik`, hinter
`forward-auth` (die Sitzung eines Administrators) und `rate-limit-auth`.

Shows:

- Active routers and services
- Health check status
- Request metrics
- TLS certificates

## Troubleshooting

### Check Traefik Logs

```bash
# Real-time logs
docker logs -f reverse-proxy

# File logs
tail -f /arasul/logs/reverse-proxy/traefik.log | jq .
tail -f /arasul/logs/reverse-proxy/traefik-access.log | jq .
```

### Test Routing

```bash
# Dashboard frontend
curl -I https://arasul.local/

# Dashboard API
curl -I https://arasul.local/api/system/status
```

### Verify TLS

```bash
# Check certificate
openssl s_client -connect arasul.local:443 -servername arasul.local

# Test HTTPS redirect
curl -I http://arasul.local/
# Should return 301/308 redirect to https://
```

### Debug Configuration

```bash
# Validate static config
docker exec reverse-proxy traefik version

# Check dynamic config
docker exec reverse-proxy cat /etc/traefik/dynamic/routes.yml

# Test middleware
curl -I https://arasul.local/api/health
```

### Common Issues

**1. 404 Not Found**

- Check router rule matches request
- Verify priority is correct
- Check service is healthy

**2. 502 Bad Gateway**

- Backend service is down
- Check service health
- Verify service URL

**3. 429 Too Many Requests**

- Rate limit exceeded
- Wait for period to reset
- Check rate limit configuration

**4. Certificate Errors**

- Gerät: `config/traefik/certs/arasul.crt` und `arasul.key` prüfen (`./arasul zertifikat` stellt sie neu aus)
- Eigene Domain: der Name muss auf diesen Server zeigen und Port 443 aus dem
  Internet offen sein. Den Grund nennt `grep ACME logs/reverse-proxy/traefik.log`.

## Security Best Practices

1. **Keep Traefik Updated**

   ```bash
   docker compose pull reverse-proxy
   docker compose up -d --no-deps reverse-proxy
   ```

2. **Restrict Dashboard Access**
   - The dashboard route `/api/traefik` sits behind `forward-auth`, administrators only
   - Never expose port 8080 externally
   - Use SSH tunnel for remote access

3. **Monitor Rate Limits**
   - Review access logs for 429 errors
   - Adjust limits based on usage patterns
   - Block abusive IPs via middleware

4. **Regular Certificate Rotation**
   - Gerät: die Selbstheilung erneuert ab 60 Tagen Restlaufzeit
   - Eigene Domain: Traefik erneuert ab 30 Tagen Restlaufzeit

5. **Secure Headers**
   - Keep `security-headers` middleware on all routes
   - Never disable TLS in production

## See Also

- [Traefik Documentation](https://doc.traefik.io/traefik/)
- [LOGGING.md](../../docs/ops/LOGGING.md) - Log analysis
