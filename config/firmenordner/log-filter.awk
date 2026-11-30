# Log-Filter des Firmenordners (M7, 30.11.2026). Laeuft im Container zwischen
# `opencloud server` und dem Docker-Log, siehe compose/compose.firmenordner.yaml.
#
# WARUM ES IHN GIBT. Der Proxy von OpenCloud fragt bei jeder Anfrage mit Basic-
# Kopf zuerst die Anmeldung mit Name und Passwort und erst danach das App-Token
# (`services/proxy/pkg/command/server.go`: erst BasicAuthenticator, dann
# AppAuthAuthenticator; die Reihenfolge ist fest, es gibt keinen Schalter). Ein
# App-Token ist als Passwort falsch, also protokolliert der erste Schritt auf
# Stufe `error` "failed to authenticate request", und danach gelingt die
# Anfrage. Gemessen am 30.11.2026: gut 4.400 solcher Zeilen je Stunde, rund
# 18.600 in sechs Stunden, jede im Takt des Abgleichs vom Mac. Darin ginge ein
# echter Angriff unter.
#
# WAS ER TUT. Die Fehlerzeile des Basic-Schritts wird zurueckgehalten, bis der
# Proxy die Anfrage beendet (Zeile `access-log` mit `status`, dafuer laeuft der
# Proxy auf Stufe info). Endet sie mit 401, war es wirklich eine falsche
# Anmeldung, und die Zeile wird unveraendert ausgegeben. Endet sie anders, hat
# die App-Token-Anmeldung gegriffen, und die Zeile entfaellt. Alle anderen
# Zeilen des Proxys unterhalb von warn (die Zugriffszeilen, die der Stufe info
# wegen anfallen) entfallen, alles andere geht unveraendert durch. Die Meldung
# `invalid credentials` des Verzeichnisdienstes beim selben Schritt entfaellt
# auch: bei einer echten falschen Anmeldung steht dieselbe Tatsache in der
# Zeile des Proxys.
{
  line = $0
  if (line ~ /"service":"proxy"/) {
    if (line ~ /"authenticator":"basic"/ && line ~ /failed to authenticate request/) {
      p = pfad(line)
      pend[p]++
      held[p] = line
      next
    }
    if (line ~ /"status":[0-9]+/ && line ~ /"method":"/) {
      p = pfad(line)
      if (p in pend && pend[p] > 0) {
        pend[p]--
        if (line ~ /"status":401[,}]/) { print held[p]; fflush() }
        if (pend[p] == 0) { delete pend[p]; delete held[p] }
      }
      next
    }
    if (line !~ /"level":"(warn|error|fatal|panic)"/) next
  }
  if (line ~ /"service":"idm"/ && line ~ /"op":"bind"/ && line ~ /invalid credentials/) next
  print line
  fflush()
}
function pfad(s) {
  if (match(s, /"path":"[^"]*"/)) return substr(s, RSTART, RLENGTH)
  return ""
}
