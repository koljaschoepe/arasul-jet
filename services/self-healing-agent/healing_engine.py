#!/usr/bin/env python3
"""
ARASUL PLATFORM - Self-Healing Engine
Autonomous service monitoring and recovery with advanced failure tracking.

Architecture: Composed via mixins from:
  - db.py: Database connection pooling, query execution, event tracking
  - recovery_actions.py: Concrete recovery primitives (cache clear, GPU reset, etc.)
  - category_handlers.py: Escalation handlers (Categories A-D)
"""

import os
import time
import json
import socket
import ssl
import subprocess
import psutil
import requests
from datetime import datetime
from typing import Dict, Optional

from config import (
    HEALING_INTERVAL, ENABLED, LOKALE_KI, REBOOT_ENABLED, EXCLUDED_CONTAINERS,
    FAILURE_WINDOW_MINUTES, MAX_FAILURES_IN_WINDOW, CRITICAL_WINDOW_MINUTES,
    METRICS_COLLECTOR_URL, HEARTBEAT_URL, HEARTBEAT_INTERVAL_CYCLES,
    COMPOSE_PROJECT, WARTUNGSDATEI, WARTUNG_MAX_MINUTEN,
    WARTUNG_NACHLAUF_SEKUNDEN, UPDATE_STATUSDATEI, UPDATE_MAX_MINUTEN, logger
)
from db import DatabaseMixin
from sprache import komma, tausender
from recovery_actions import RecoveryActionsMixin
from category_handlers import CategoryHandlersMixin

# Import GPU Recovery Module
try:
    from gpu_recovery import GPURecovery, GPURecoveryAction
    GPU_RECOVERY_AVAILABLE = True
except ImportError:
    GPU_RECOVERY_AVAILABLE = False


class SelfHealingEngine(DatabaseMixin, RecoveryActionsMixin, CategoryHandlersMixin):
    """Advanced self-healing engine with database-backed failure tracking and connection pooling"""

    def __init__(self):
        self.docker_client = __import__('docker').from_env()
        self._projekt = None  # gemerkt, damit nicht jeder Takt nachfragt
        self.connection_pool = None
        self.pool_stats = {
            'total_queries': 0,
            'total_errors': 0,
            'start_time': time.time()
        }
        self.connect_db()
        self.last_overload_actions = {}
        self.check_count = 0
        self.last_action = None

        # Initialize GPU Recovery
        self.gpu_recovery = None
        if GPU_RECOVERY_AVAILABLE:
            try:
                self.gpu_recovery = GPURecovery(docker_client=self.docker_client)
                logger.info("GPU Recovery initialized")
            except Exception as e:
                logger.warning(f"GPU Recovery init failed: {e}")

        # State tracking
        self.metrics_down_since = None
        self._tailscale_was_connected = None
        self._temp_history = []
        self._temp_throttle_armed = True
        self._temp_restart_armed = True
        self.last_critical_action_time = 0

        # Wartungsfenster: nur beim Betreten und Verlassen protokollieren.
        # Eine Zeile je Durchlauf waeren bei 10 s Takt 360 Zeilen pro Stunde
        # fuer die Aussage "es passiert nichts".
        self._wartung_gemeldet = False
        self._wartung_abgelaufen_gemeldet = False
        self._wartung_endete_um = 0.0
        self._update_gemeldet = ''

        # MEM-TREND: Per-container memory samples for leak detection
        # Key: container_name, Value: list of (timestamp, rss_mb) tuples
        # Rolling 7-day window at 5-min intervals = max 2016 samples per container
        self._memory_samples: Dict = {}
        self._memory_max_samples = 2016  # 7 days at 5-min intervals

        # FLAPPING-GUARD: dedup record_failure calls per service.
        # Without this, a stuck-unhealthy container generates 8640 rows/day (every 10s).
        self._last_failure_recorded: Dict[str, float] = {}
        self._failure_record_interval_seconds = 60

        # QUARANTINE-GUARD: dedup Telegram notifications when service enters
        # rate-limited quarantine. Without this, every healing cycle (~10s) would
        # re-fire the alert while the admin is on their way to fix it.
        self._last_quarantine_notified: Dict[str, float] = {}
        self._quarantine_notify_interval_seconds = 3600  # 1h between repeat alerts

        # Seit wann ein Container angehalten ist, ohne dass er ungesund war
        # (`_nur_angehalten`). Weg, sobald er wieder gesund gesehen wird.
        self._angehalten_seit: Dict[str, float] = {}

        logger.info("Self-Healing Engine initialized")

    def should_record_failure(self, service_name: str) -> bool:
        """Rate-limit failure recording per service to prevent service_failures table flood.

        Returns True only if no failure has been recorded for this service within the
        configured interval (default 60s). Without this, a perpetually-unhealthy container
        that the engine already gave up restarting (rate-limited) would still keep inserting
        service_failures rows on every healing cycle (~10s apart).
        """
        now = time.time()
        last = self._last_failure_recorded.get(service_name, 0)
        if now - last < self._failure_record_interval_seconds:
            return False
        self._last_failure_recorded[service_name] = now
        return True

    # ========================================================================
    # MONITORING
    # ========================================================================

    def get_metrics(self) -> Dict:
        """Get current system metrics, falling back to psutil if metrics-collector is down."""
        try:
            response = requests.get(f"{METRICS_COLLECTOR_URL}/metrics", timeout=2)
            return response.json()
        except Exception as e:
            logger.warning(f"Metrics collector unreachable, using psutil fallback: {e}")
            return self._get_local_metrics()

    def _get_local_metrics(self) -> Optional[Dict]:
        """Fallback metrics via psutil when metrics-collector is unavailable."""
        try:
            mem = psutil.virtual_memory()
            temps = psutil.sensors_temperatures()
            # Find highest temperature across all sensors
            max_temp = 0
            for entries in temps.values():
                for entry in entries:
                    if entry.current > max_temp:
                        max_temp = entry.current
            return {
                'cpu': psutil.cpu_percent(interval=0.5),
                'ram': mem.percent,
                'temperature': max_temp,
                'gpu': 0,  # GPU metrics require tegrastats, not available via psutil
                '_fallback': True,
            }
        except Exception as e:
            logger.error(f"psutil fallback also failed: {e}")
            return None

    def eigenes_projekt(self) -> str:
        """Das Compose-Projekt, zu dem der Agent selbst gehoert.

        Aus dem eigenen Container gelesen, damit es auch stimmt, wenn das
        Projekt anders heisst. `SELFHEAL_COMPOSE_PROJECT` schlaegt das.
        """
        if COMPOSE_PROJECT:
            return COMPOSE_PROJECT
        if self._projekt is not None:
            return self._projekt
        self._projekt = ''
        try:
            eigener = self.docker_client.containers.get(os.getenv('HOSTNAME', ''))
            self._projekt = (eigener.labels or {}).get('com.docker.compose.project', '') or ''
        except Exception as e:
            logger.debug(f"Eigenes Compose-Projekt nicht lesbar: {e}")
        if self._projekt:
            logger.info(f"Selbstheilung ueberwacht das Compose-Projekt: {self._projekt}")
        return self._projekt

    def aktualisierung_laeuft(self) -> str:
        """Der Grund, wenn gerade ein Update der Plattform laeuft, sonst ''.

        Siehe `UPDATE_STATUSDATEI` in config.py: der Hilfscontainer des Laufs
        oder `status.json` mit `laeuft`, jung genug. Ein Fehler beim Fragen
        ist KEIN laufendes Update -- sonst legte ein wackliger Docker-Proxy
        die Selbstheilung schlafen.
        """
        grund = ''
        try:
            # Das Etikett noch einmal selbst geprueft: ein Proxy, der den
            # Filter nicht durchreicht, gaebe sonst JEDEN Container zurueck.
            hilfe = [
                c for c in self.docker_client.containers.list(
                    filters={'label': 'arasul.aktualisierung=1', 'status': 'running'}
                )
                if (c.labels or {}).get('arasul.aktualisierung') == '1'
            ]
            if hilfe:
                grund = f'Aktualisierung läuft (Hilfscontainer {hilfe[0].name})'
        except Exception as e:
            logger.debug(f"Hilfscontainer der Aktualisierung nicht abfragbar: {e}")

        if not grund:
            try:
                with open(UPDATE_STATUSDATEI, 'r') as f:
                    stand = json.load(f)
                if isinstance(stand, dict) and stand.get('status') == 'laeuft':
                    try:
                        beginn = datetime.fromisoformat(
                            str(stand.get('gestartet', '')).replace('Z', '+00:00')
                        ).timestamp()
                    except ValueError:
                        beginn = os.path.getmtime(UPDATE_STATUSDATEI)
                    alter = time.time() - beginn
                    if alter <= UPDATE_MAX_MINUTEN * 60:
                        grund = (f"Aktualisierung auf {stand.get('nach') or '?'} läuft "
                                 f"(Schritt {stand.get('schritt') or '?'})")
                    elif self._update_gemeldet != 'abgelaufen':
                        logger.warning(
                            f"{UPDATE_STATUSDATEI} sagt seit {int(alter / 60)} min „laeuft“ "
                            f"(Deckel: {UPDATE_MAX_MINUTEN} min), ich behandle den Lauf als "
                            f"abgerissen und greife wieder ein"
                        )
                        self._update_gemeldet = 'abgelaufen'
            except (OSError, ValueError):
                pass

        if grund and self._update_gemeldet != grund:
            logger.info(f"Aktualisierung erkannt: {grund}. Kategorie A und Neustarts ruhen")
            self._update_gemeldet = grund
        elif not grund and self._update_gemeldet not in ('', 'abgelaufen'):
            logger.info("Aktualisierung vorbei, die Selbstheilung greift wieder ein")
            self._update_gemeldet = ''
        return grund

    def wartung_laeuft(self) -> bool:
        """True, solange ein Deploy laeuft.

        Waehrend `docker compose up` steht der alte Container noch da und ist
        ungesund, weil er gerade heruntergefahren wird. Die Selbstheilung sah
        darin einen Ausfall und startete ihn neu — mitten im Deploy, gegen den
        Deploy. Am 23.08.2026 auf dem Orin viermal so passiert (15:24, 15:44
        und zweimal in der Nacht), und um 15:01 eskalierte die Kette bis zur
        Neustart-Entscheidung.

        Der zweite Fall ist subtiler und traf n8n nachts um 00:59: auf dem
        Geraet baute der Pruefstand. n8n hat 2 Sekunden Healthcheck-Timeout,
        und unter Build-Last reicht das nicht. Auch dagegen hilft, waehrend
        eines Deploys nicht einzugreifen.

        Ausdruecklich NICHT ausgesetzt wird Kategorie B: Temperatur, RAM und
        Platte bleiben scharf. Ein Build heizt das Geraet, und ein
        Temperaturschutz, der sich beim Bauen abschaltet, waere genau
        verkehrt herum gebaut.
        """
        # Steht ein `ende=` in der Datei, ist das Fenster zu und der Nachlauf
        # laeuft ab genau diesem Zeitpunkt. Das ist der Fall, den der Agent
        # sonst verpasst: dauert ein Vorgang weniger als einen Takt, hat er das
        # Fenster nie offen gesehen, und ohne diesen Wert gaebe es keinen
        # Nachlauf (24.08.2026, siehe scripts/lib/wartungsfenster.sh).
        # Ein laufendes Update der Plattform ist auch eine Wartung, nur ohne
        # Wartungsdatei (J39). Sein eigener Nachlauf: der Agent, der danach
        # startet, ist neu und sieht die Dienste ohnehin erst gesund werden.
        if self.aktualisierung_laeuft():
            return True

        ende = self._wartungsende()
        if ende is not None:
            seit = time.time() - ende
            if seit < WARTUNG_NACHLAUF_SEKUNDEN:
                if not self._wartung_gemeldet:
                    logger.info(
                        f"Wartung eben beendet ({self._wartungsgrund()}), "
                        f"noch {int(WARTUNG_NACHLAUF_SEKUNDEN - seit)}s Nachlauf"
                    )
                    self._wartung_gemeldet = True
                return True
            if self._wartung_gemeldet:
                logger.info("Nachlauf vorbei, Kategorie A ist wieder scharf")
                self._wartung_gemeldet = False
            return False

        try:
            alter = time.time() - os.path.getmtime(WARTUNGSDATEI)
        except OSError:
            if self._wartung_gemeldet:
                self._wartung_endete_um = time.time()
                logger.info(
                    f"Wartungsfenster beendet, noch {WARTUNG_NACHLAUF_SEKUNDEN}s Nachlauf"
                )
                self._wartung_gemeldet = False
            # Nachlauf: die Dienste sind nach der Wartung noch ungesund und
            # brauchen erst einen erfolgreichen Healthcheck. Ohne das griff
            # die Selbstheilung zehn Sekunden nach Fensterschluss zu.
            if time.time() - self._wartung_endete_um < WARTUNG_NACHLAUF_SEKUNDEN:
                return True
            if self._wartung_endete_um:
                logger.info("Nachlauf vorbei, Kategorie A ist wieder scharf")
                self._wartung_endete_um = 0.0
            return False

        if alter > WARTUNG_MAX_MINUTEN * 60:
            if not self._wartung_abgelaufen_gemeldet:
                logger.warning(
                    f"Wartungsdatei {WARTUNGSDATEI} ist {int(alter / 60)} min alt "
                    f"(Deckel: {WARTUNG_MAX_MINUTEN} min) — ich behandle sie als "
                    f"vergessen und greife wieder ein"
                )
                self._wartung_abgelaufen_gemeldet = True
            return False

        self._wartung_abgelaufen_gemeldet = False
        if not self._wartung_gemeldet:
            # Den Grund aus der Datei nennen und nicht "Deploy" behaupten. Am
            # 23.08.2026 um 23:40 stand im Protokoll "Wartungsfenster aktiv
            # (Deploy laeuft)", waehrend in der Datei "pruefstand-build" stand.
            # Eine Zeile, die etwas Falsches behauptet, ist beim naechsten
            # Nachsehen schlimmer als gar keine: sie schickt den Suchenden in
            # die falsche Richtung, und der Deploy-Verlauf haette den Grund
            # nicht hergegeben.
            logger.info(
                f"Wartungsfenster aktiv ({self._wartungsgrund()}) — Kategorie A ausgesetzt"
            )
            self._wartung_gemeldet = True
        return True

    def _wartungsende(self):
        """Der Zeitpunkt aus `ende=` in der Wartungsdatei, sonst None.

        `None` heisst NICHT "kein Wartungsfenster", sondern nur "kein Ende
        vermerkt" — also entweder laeuft es noch, oder es gibt keine Datei.
        Beides entscheidet der Aufrufer.
        """
        try:
            with open(WARTUNGSDATEI, encoding='utf-8') as datei:
                zeile = datei.readline()
        except OSError:
            return None
        for stueck in zeile.split():
            if stueck.startswith('ende='):
                try:
                    return float(stueck[5:])
                except ValueError:
                    return None
        return None

    def _wartungsgrund(self) -> str:
        """Die zweite Spalte der Wartungsdatei, oder eine ehrliche Auskunft.

        Format der Datei: `<Zeitstempel> <Grund>`, geschrieben von
        `scripts/lib/wartungsfenster.sh`. Faellt das Lesen aus, wird das
        gesagt und nicht geraten.
        """
        try:
            with open(WARTUNGSDATEI, encoding='utf-8') as datei:
                teile = datei.readline().split()
        except OSError:
            return 'Grund nicht lesbar'
        # Das erste Feld ist der Zeitstempel, `ende=` gehoert nicht zum Grund.
        # Ohne diese Zeile stand im Protokoll "Wartung eben beendet (deploy
        # 0e7fdeb ende=1787532690)" — richtig, aber unnoetig laut (24.08.2026).
        grund = ' '.join(t for t in teile[1:] if not t.startswith('ende='))
        return grund or 'ohne Grund'

    def check_service_health(self) -> Dict[str, Dict]:
        """Check health of all services"""
        services_status = {}

        try:
            containers = self.docker_client.containers.list(all=True)

            # Nur die Container DIESES Projekts. Ohne diesen Filter ueberwacht
            # der Agent jeden Container des Hosts — auf dem Orin auch den
            # Pruefstand und die Sandbox-Terminals. In sieben Tagen kamen so
            # 311 CRITICAL-Ereignisse zu `pruef-llm-service` zusammen, einem
            # Dienst, den es im Produkt gar nicht gibt (23.08.2026).
            projekt = self.eigenes_projekt()
            if projekt:
                gefiltert = [
                    c for c in containers
                    if (c.labels or {}).get('com.docker.compose.project') == projekt
                ]
                # Ausfallsicher: findet der Filter nichts, ist die Annahme
                # falsch, und blind gar nichts zu ueberwachen waere schlimmer
                # als zu viel.
                if gefiltert:
                    containers = gefiltert
                else:
                    logger.warning(
                        f"Kein Container mit Projekt '{projekt}' gefunden, "
                        f"ueberwache ersatzweise alle {len(containers)}"
                    )

            for container in containers:
                name = container.name
                status = container.status
                health = 'unknown'

                try:
                    inspect = container.attrs
                    if 'Health' in inspect.get('State', {}):
                        health = inspect['State']['Health']['Status']
                except Exception as e:
                    logger.debug(f"Non-critical error reading health for {name}: {e}")

                services_status[name] = {
                    'status': status,
                    'health': health,
                    'container': container
                }

        except Exception as e:
            logger.error(f"Failed to check services: {e}")

        return services_status

    # So lange darf ein Container angehalten sein, bevor das ein Ausfall ist. Mehr
    # als die laengste `stop_grace_period` im Compose (35 s), denn ein Neustart
    # dauert so lange, wie der Dienst zum Herunterfahren braucht.
    ANGEHALTEN_GEDULD_SEKUNDEN = 60

    @staticmethod
    def _health_check_gescheitert(container) -> bool:
        """Hat der Healthcheck wirklich so oft versagt, wie er darf?

        Docker setzt `unhealthy` auch, sobald es einen Container ANHAELT: der
        Waechter endet, und der Zustand springt um, ohne dass eine Probe
        gescheitert waere. Den Unterschied sagt `FailingStreak`. Laesst er sich
        nicht lesen, gilt der Container als ungesund, wie gemeldet.
        """
        try:
            fehlschlaege = int(container.attrs['State']['Health']['FailingStreak'])
            erlaubt = int(container.attrs['Config']['Healthcheck'].get('Retries') or 3)
        except (AttributeError, KeyError, TypeError, ValueError):
            return True
        return fehlschlaege >= erlaubt

    def _nur_angehalten(self, service_name: str, container) -> bool:
        """True, solange der Container nur gerade neu gestartet wird.

        In der CI gemessen (01.01.2027): der Agent sah das Backend mitten in
        einem `docker compose restart`, startete es gleich noch einmal neu und
        beendete damit den Lauf, der eben weitergegangen war. Wer angehalten
        bleibt oder nie gesund wird, wird nach der Geduld geheilt wie bisher.
        """
        if self._health_check_gescheitert(container):
            return False
        jetzt = time.time()
        seit = self._angehalten_seit.setdefault(service_name, jetzt)
        return jetzt - seit < self.ANGEHALTEN_GEDULD_SEKUNDEN

    def update_heartbeat(self):
        """Update heartbeat file for health check monitoring"""
        try:
            heartbeat_data = {
                'timestamp': datetime.now().isoformat(),
                'check_count': self.check_count,
                'last_action': self.last_action,
            }

            with open('/tmp/self_healing_heartbeat.json', 'w') as f:
                json.dump(heartbeat_data, f)

            self.check_count += 1

        except Exception as e:
            logger.warning(f"Failed to update heartbeat: {e}")

    def handle_gpu_errors(self):
        """Handle GPU-specific errors and recovery"""
        # Ohne lokale KI rechnet hier nichts auf einer GPU, und jeder Hebel
        # der GPU-Wiederherstellung greift nach `llm-service`.
        if not self.gpu_recovery or not LOKALE_KI:
            return

        try:
            has_error, error_type, error_msg = self.gpu_recovery.detect_gpu_error()

            if not has_error:
                return

            # P5.2: cooldown so we don't flap restarts every 10s when the GPU
            # has a persistent hang. Minimum 5 minutes between recovery
            # attempts; CRITICAL errors stretch this further.
            now = time.time()
            last = getattr(self, '_last_gpu_recovery_at', 0.0)
            cooldown_s = 300.0
            if now - last < cooldown_s:
                logger.info(
                    f"GPU recovery suppressed by cooldown "
                    f"({int(now - last)}s since last attempt; need {int(cooldown_s)}s)"
                )
                return
            self._last_gpu_recovery_at = now

            severity = 'CRITICAL' if error_type in ['critical_health', 'gpu_hang'] else 'WARNING'
            self.log_event(
                'gpu_error_detected', severity,
                f'Fehler am Grafikprozessor: {error_type}',
                error_msg or 'Fehler am Grafikprozessor erkannt',
                'llm-service', True
            )

            action = self.gpu_recovery.recommend_recovery_action(error_type)
            logger.warning(f"GPU Error: {error_type} - Action: {action.value}")

            start_time = time.time()
            success = self.gpu_recovery.execute_recovery(action)
            duration_ms = int((time.time() - start_time) * 1000)

            action_type_map = {
                'clear_cache': 'llm_cache_clear',
                'reset_session': 'gpu_session_reset',
                'throttle': 'gpu_throttle',
                'reset_gpu': 'gpu_reset',
                'restart_llm': 'service_restart',
                'stop_llm': 'service_restart'
            }
            action_type = action_type_map.get(action.value, 'gpu_reset')

            self.record_recovery_action(action_type, 'llm-service', f'GPU {error_type}', success, duration_ms)

            if success:
                self.log_event(
                    'gpu_recovery_success', 'INFO',
                    f'Grafikprozessor wiederhergestellt: {action.value}',
                    f'{error_type} behoben in {duration_ms} ms',
                    'llm-service', True
                )
            else:
                self.log_event(
                    'gpu_recovery_failed', 'ERROR',
                    f'Grafikprozessor ließ sich nicht wiederherstellen: {action.value}',
                    f'{error_type} nicht behoben',
                    'llm-service', False
                )

        except Exception as e:
            logger.error(f"Error in GPU error handling: {e}")

    def check_tailscale_health(self, metrics: Dict):
        """Monitor Tailscale VPN connectivity and attempt recovery if it drops."""
        ts = metrics.get('tailscale')
        if ts is None or not ts.get('installed'):
            return

        connected = ts.get('connected', False)

        if self._tailscale_was_connected is True and not connected:
            logger.warning("Tailscale VPN connection lost")
            self.log_event(
                'tailscale_disconnected', 'WARNING',
                'Fernzugriff (Tailscale) unerwartet getrennt',
                'Warnung festgehalten, eventuell muss jemand den Fernzugriff neu verbinden',
                'tailscale', True
            )

        if self._tailscale_was_connected is False and connected:
            logger.info(f"Fernzugriff (Tailscale) wieder verbunden, Adresse {ts.get('ip')}")
            self.log_event(
                'tailscale_reconnected', 'INFO',
                f"Fernzugriff (Tailscale) wieder verbunden, Adresse {ts.get('ip')}",
                'Verbindung steht wieder', 'tailscale', True
            )

        self._tailscale_was_connected = connected

    # ========================================================================
    # MAIN HEALING CYCLE
    # ========================================================================

    def sample_container_memory(self):
        """MEM-TREND: Sample RSS memory for all running containers"""
        try:
            now = time.time()
            containers = self.docker_client.containers.list()

            for container in containers:
                name = container.name
                try:
                    stats = container.stats(stream=False)
                    mem_stats = stats.get('memory_stats', {})
                    rss_bytes = mem_stats.get('usage', 0) - mem_stats.get('stats', {}).get('cache', 0)
                    rss_mb = max(0, rss_bytes / (1024 * 1024))

                    if name not in self._memory_samples:
                        self._memory_samples[name] = []

                    samples = self._memory_samples[name]
                    samples.append((now, rss_mb))

                    # Trim to rolling window
                    if len(samples) > self._memory_max_samples:
                        self._memory_samples[name] = samples[-self._memory_max_samples:]

                except Exception:
                    pass  # Container may have stopped between list and stats

            # Clean up samples for containers that no longer exist
            running_names = {c.name for c in containers}
            for name in list(self._memory_samples.keys()):
                if name not in running_names:
                    # Keep data for 1 hour after container stops (may restart)
                    samples = self._memory_samples[name]
                    if samples and (now - samples[-1][0]) > 3600:
                        del self._memory_samples[name]

        except Exception as e:
            logger.error(f"Memory sampling failed: {e}")

    def check_memory_trends(self):
        """MEM-TREND: Detect rising memory trends (potential leaks) over 24h+"""
        min_samples = 288  # At least 24h of data (at 5-min intervals)

        for name, samples in self._memory_samples.items():
            if len(samples) < min_samples:
                continue

            try:
                # Simple linear regression on the last 24h of samples
                recent = samples[-min_samples:]
                n = len(recent)
                t0 = recent[0][0]

                # Normalize timestamps to hours
                xs = [(s[0] - t0) / 3600 for s in recent]
                ys = [s[1] for s in recent]

                mean_x = sum(xs) / n
                mean_y = sum(ys) / n

                num = sum((xs[i] - mean_x) * (ys[i] - mean_y) for i in range(n))
                den = sum((xs[i] - mean_x) ** 2 for i in range(n))

                if den == 0:
                    continue

                slope_mb_per_hour = num / den

                # Alert if memory grows > 10 MB/hour sustained over 24h
                # and current usage is > 50% of what it started at
                if slope_mb_per_hour > 10 and ys[-1] > ys[0] * 1.5:
                    projected_24h = ys[-1] + slope_mb_per_hour * 24
                    logger.warning(
                        f"MEM-TREND: {name} leaking ~{slope_mb_per_hour:.1f} MB/h "
                        f"(now: {ys[-1]:.0f} MB, 24h projection: {projected_24h:.0f} MB)"
                    )
                    self.log_event(
                        'memory_trend', 'WARNING',
                        f'{name}: über 24 Stunden +{komma(slope_mb_per_hour)} MB je Stunde '
                        f'(jetzt {ys[-1]:.0f} MB)',
                        'Vermutlich ein Speicherleck: hält der Anstieg an, den Dienst neu starten',
                        # `success` sagt, ob der EINGRIFF geklappt hat. Hier gab
                        # es keinen, das ist eine Beobachtung. Mit False stand
                        # sie in jedem G7-Bericht als fehlgeschlagene Heilung
                        # (74 von 91 "Fehlschlaegen" in sieben Tagen waren
                        # solche Beobachtungen, 23.08.2026).
                        name, True
                    )

            except Exception as e:
                logger.debug(f"Memory trend analysis failed for {name}: {e}")

    def send_external_heartbeat(self):
        """HEARTBEAT: POST to external Dead Man's Switch endpoint"""
        if not HEARTBEAT_URL:
            return

        try:
            import socket
            payload = {
                'device': socket.gethostname(),
                'timestamp': datetime.now().isoformat(),
                'check_count': self.check_count,
                'uptime_hours': round((time.time() - self.pool_stats['start_time']) / 3600, 1),
            }
            response = requests.post(
                HEARTBEAT_URL,
                json=payload,
                timeout=10,
                headers={'Content-Type': 'application/json'}
            )
            if response.status_code < 300:
                logger.debug(f"External heartbeat sent to {HEARTBEAT_URL}")
            else:
                logger.warning(f"External heartbeat returned {response.status_code}")
        except Exception as e:
            logger.warning(f"External heartbeat failed: {e}")

    def check_database_health(self):
        """DB-MON: Check PostgreSQL connection saturation and table bloat"""
        try:
            # Check active connections vs max_connections
            rows = self.execute_query(
                "SELECT count(*) AS active, "
                "(SELECT setting::int FROM pg_settings WHERE name='max_connections') AS max_conn "
                "FROM pg_stat_activity WHERE backend_type='client backend'",
                fetch_all=True
            )
            if rows:
                active, max_conn = rows[0][0], rows[0][1]
                utilization = active / max_conn if max_conn > 0 else 0
                if utilization > 0.8:
                    logger.warning(f"DB connection saturation: {active}/{max_conn} ({utilization:.0%})")
                    self.log_event(
                        'db_connections', 'WARNING',
                        f'Verbindungen zu {round(utilization * 100)} % belegt ({active} von {max_conn})',
                        'Beobachten, eventuell braucht die Datenbank mehr Verbindungen (max_connections)',
                        'postgres-db', False
                    )
                # Check for long-running idle-in-transaction connections (>5 min)
                idle_rows = self.execute_query(
                    "SELECT count(*) FROM pg_stat_activity "
                    "WHERE state='idle in transaction' "
                    "AND state_change < now() - interval '5 minutes'",
                    fetch_all=True
                )
                if idle_rows and idle_rows[0][0] > 0:
                    logger.warning(f"DB: {idle_rows[0][0]} idle-in-transaction connections > 5 min")

            # Check table bloat (dead tuples > 50% of live)
            bloat_rows = self.execute_query(
                "SELECT schemaname || '.' || relname AS tbl, n_dead_tup, n_live_tup "
                "FROM pg_stat_user_tables "
                "WHERE n_live_tup > 0 AND n_dead_tup > 10000 "
                "AND (n_dead_tup::float / (n_live_tup + n_dead_tup)) > 0.5 "
                "ORDER BY n_dead_tup DESC LIMIT 5",
                fetch_all=True
            )
            if bloat_rows:
                tables = [f"{r[0]}({r[1]} dead)" for r in bloat_rows]
                logger.warning(f"DB table bloat detected: {', '.join(tables)}")
                self.log_event(
                    'db_bloat', 'WARNING',
                    f'Viele verwaiste Zeilen in: {", ".join(tables)}',
                    'Das selbsttätige Aufräumen der Datenbank kommt vermutlich nicht nach',
                    'postgres-db', True  # Beobachtung, kein Eingriff
                )

            # XID wraparound check (critical for multi-year uptime)
            # PostgreSQL forces shutdown at 2^31 (~2.1B) XIDs without vacuum
            xid_rows = self.execute_query(
                "SELECT datname, age(datfrozenxid) AS xid_age "
                "FROM pg_database "
                "WHERE datallowconn "
                "ORDER BY xid_age DESC LIMIT 3",
                fetch_all=True
            )
            if xid_rows:
                for db_name, xid_age in xid_rows:
                    if xid_age > 1_200_000_000:  # ~56% of wraparound limit
                        logger.error(f"CRITICAL: DB {db_name} XID age {xid_age:,} — triggering VACUUM FREEZE")
                        # P5.1: VACUUM cannot run inside a transaction —
                        # execute_autocommit toggles the connection out of
                        # transaction mode for this single statement.
                        ok = self.execute_autocommit("VACUUM FREEZE")
                        if ok:
                            self.log_event(
                                'db_xid_wraparound', 'CRITICAL',
                                f'Datenbank {db_name}: Transaktionszähler bei {tausender(xid_age)}, VACUUM FREEZE ausgeführt',
                                'VACUUM FREEZE selbst ausgelöst, damit der Zähler nicht überläuft',
                                'postgres-db', True
                            )
                        else:
                            self.log_event(
                                'db_xid_wraparound', 'CRITICAL',
                                f'Datenbank {db_name}: Transaktionszähler bei {tausender(xid_age)}, kurz vor dem Überlauf',
                                'VACUUM FREEZE gescheitert, Näheres im Protokoll',
                                'postgres-db', False
                            )
                    elif xid_age > 500_000_000:  # ~23% of limit
                        logger.warning(f"DB {db_name} XID age {xid_age:,} — monitor autovacuum")
        except Exception as e:
            logger.error(f"Database health check failed: {e}")

    def check_tls_cert_expiry(self):
        """Check TLS certificate expiry and auto-renew if within 60 days"""
        try:
            cert_pem = ssl.get_server_certificate(('reverse-proxy', 443))
            # Use openssl to parse expiry date
            result = subprocess.run(
                ['openssl', 'x509', '-enddate', '-noout'],
                input=cert_pem, capture_output=True, text=True, timeout=5
            )
            if result.returncode == 0:
                # Format: notAfter=Mar 15 12:00:00 2036 GMT
                expiry_str = result.stdout.strip().replace('notAfter=', '')
                expiry = datetime.strptime(expiry_str, '%b %d %H:%M:%S %Y %Z')
                days_left = (expiry - datetime.utcnow()).days

                if days_left < 60:
                    severity = 'CRITICAL' if days_left < 30 else 'WARNING'
                    logger.warning(f"TLS certificate expires in {days_left} days — attempting auto-renewal")
                    renewed = self._renew_tls_cert()
                    self.log_event(
                        'tls_cert_renewal', severity,
                        f'Das Zertifikat läuft in {days_left} Tagen ab',
                        'Selbst erneuert' if renewed else 'Erneuern gescheitert, jemand muss es von Hand erneuern',
                        'reverse-proxy', renewed
                    )
                    self.record_recovery_action(
                        'cert_renewal', 'reverse-proxy',
                        f'TLS cert expires in {days_left} days', renewed
                    )
                elif days_left < 90:
                    logger.info(f"TLS certificate expires in {days_left} days (renewal at <60 days)")
                else:
                    logger.debug(f"TLS certificate valid for {days_left} more days")
        except Exception as e:
            logger.debug(f"TLS cert check skipped: {e}")

    # Traefik erneuert 30 Tage vor dem Ablauf und versucht es dann taeglich.
    # Darunter ist es mehrfach gescheitert, und jemand muss hinsehen.
    DOMAIN_WARNUNG_TAGE = 14

    def _domain_zertifikat(self, name: Optional[str]) -> bytes:
        """Das Zertifikat, das Traefik fuer diesen Namen zeigt (None: ohne Namen)."""
        kontext = ssl.create_default_context()
        kontext.check_hostname = False
        kontext.verify_mode = ssl.CERT_NONE  # gelesen, nicht vertraut
        with socket.create_connection(('reverse-proxy', 443), timeout=5) as leitung:
            with kontext.wrap_socket(leitung, server_hostname=name) as tls:
                return tls.getpeercert(binary_form=True)

    def check_domain_cert(self):
        """Eigene Domain (J71): gibt es ein oeffentliches Zertifikat, und wie lange noch?"""
        name = os.environ.get('ARASUL_DOMAIN', '').strip()
        if not name:
            return
        try:
            zertifikat = self._domain_zertifikat(name)
            if zertifikat == self._domain_zertifikat(None):
                befund = f'Für {name} gibt es kein öffentliches Zertifikat, Browser warnen'
                schwere = 'CRITICAL'
            else:
                ergebnis = subprocess.run(
                    ['openssl', 'x509', '-inform', 'DER', '-enddate', '-noout'],
                    input=zertifikat, capture_output=True, timeout=5, check=True
                )
                ablauf = datetime.strptime(
                    ergebnis.stdout.decode().strip().replace('notAfter=', ''), '%b %d %H:%M:%S %Y %Z')
                tage = (ablauf - datetime.utcnow()).days
                if tage >= self.DOMAIN_WARNUNG_TAGE:
                    return
                befund = f'Das Zertifikat für {name} läuft in {tage} Tagen ab und wurde nicht erneuert'
                schwere = 'CRITICAL' if tage < 7 else 'WARNING'
        except Exception as e:
            logger.warning(f"Domain cert check skipped: {e}")
            return
        heute = datetime.utcnow().date()
        if getattr(self, '_domain_gemeldet', None) == heute:
            return
        self._domain_gemeldet = heute
        self.log_event(
            'domain_cert', schwere, befund,
            f'Port 443 muss aus dem Internet offen sein und {name} auf dieses Gerät zeigen',
            'reverse-proxy', False
        )

    # Derselbe Ordner, den Traefik unter /etc/traefik/certs sieht, hier
    # eingehaengt (compose/compose.monitoring.yaml). Bis zum 27.08.2026 stand
    # hier /etc/traefik/certs — ein Pfad, den es in DIESEM Container nie gab.
    # `_is_self_signed_cert` fand deshalb nie ein Zertifikat, und die
    # Erneuerung scheiterte danach am fehlenden Skript. Sie hat also noch nie
    # stattgefunden.
    CERT_PATH = '/arasul/config/traefik/certs/arasul.crt'
    CA_KEY_PATH = '/arasul/config/traefik/certs/arasul-ca.key'

    def _cert_is_ours(self) -> bool:
        """
        Darf dieses Zertifikat erneuert werden?

        P5.3 fragte: ist es selbstsigniert (Aussteller == Inhaber)? Nur dann
        wurde erneuert, denn ein Zertifikat einer echten CA zu ueberschreiben
        macht HTTPS fuer alle kaputt.

        Seit Phase C10 (27.08.2026) stellt eine Geraete-CA das Zertifikat aus
        (scripts/security/geraete-zertifikat.sh). Aussteller und Inhaber sind
        damit VERSCHIEDEN, und die alte Frage haette jede Erneuerung verweigert
        — bei 800 Tagen Laufzeit faellt das nach gut zwei Jahren auf, an einem
        Geraet, das niemand mehr anfasst.

        Die Frage lautet deshalb jetzt: koennen WIR es neu ausstellen? Das
        koennen wir genau dann, wenn der private Schluessel der ausstellenden
        CA hier liegt. Ein Zertifikat von Let's Encrypt bleibt damit
        unangetastet, weil deren Schluessel hier nie liegt.
        """
        try:
            if not os.path.exists(self.CERT_PATH):
                return True  # kein Zertifikat — es gibt nichts zu zerstoeren
            if os.path.exists(self.CA_KEY_PATH):
                return True  # unsere Geraete-CA, wir stellen selbst neu aus
            issuer = subprocess.run(
                ['openssl', 'x509', '-in', self.CERT_PATH, '-noout', '-issuer'],
                capture_output=True, text=True, timeout=10,
            )
            subject = subprocess.run(
                ['openssl', 'x509', '-in', self.CERT_PATH, '-noout', '-subject'],
                capture_output=True, text=True, timeout=10,
            )
            if issuer.returncode != 0 or subject.returncode != 0:
                return True  # nicht feststellbar — wie bisher: erneuerbar
            issuer_line = issuer.stdout.strip().split('=', 1)[-1].strip()
            subject_line = subject.stdout.strip().split('=', 1)[-1].strip()
            return issuer_line == subject_line
        except Exception as e:
            logger.warning(f"Could not determine cert issuer: {e}")
            return False  # sichere Vorgabe: NICHT erneuern

    def _renew_tls_cert(self) -> bool:
        """Stellt das Geraete-Zertifikat neu aus und laedt Traefik neu"""
        try:
            # P5.3: ein fremdes CA-Zertifikat wird nicht angefasst.
            if not self._cert_is_ours():
                logger.warning(
                    "TLS cert was issued by a CA whose key is not on this device — "
                    "refusing to auto-renew. Manual renewal required."
                )
                return False

            cert_script = '/arasul/scripts/security/geraete-zertifikat.sh'
            if not os.path.exists(cert_script):
                logger.error(f"Cert renewal script not found: {cert_script}")
                return False

            # Run cert generation with FORCE_OVERWRITE
            env = os.environ.copy()
            env['FORCE_OVERWRITE'] = 'true'
            netzname = os.environ.get('MDNS_NAME', 'arasul').removesuffix('.local')
            result = subprocess.run(
                ['bash', cert_script, '/arasul/config/traefik/certs', netzname],
                capture_output=True, text=True, timeout=60, env=env
            )
            if result.returncode != 0:
                logger.error(f"Cert renewal script failed: {result.stderr}")
                return False

            logger.info("TLS certificate renewed, reloading Traefik...")

            # Reload Traefik to pick up the new certificate
            try:
                container = self.docker_client.containers.get('reverse-proxy')
                # Traefik watches its dynamic config dir — a restart ensures it picks up new certs
                container.restart(timeout=10)
                logger.info("Traefik restarted with new certificate")
            except Exception as e:
                logger.warning(f"Traefik restart failed (cert still renewed on disk): {e}")

            return True
        except Exception as e:
            logger.error(f"TLS cert renewal failed: {e}")
            return False

    def check_storage_wear(self, metrics: dict):
        """Check storage wear from metrics-collector data and alert if degraded"""
        try:
            wear = metrics.get('storage_wear') if metrics else None
            if not wear:
                return

            health = wear.get('health', 'ok')
            device = wear.get('device', 'unknown')
            spare = wear.get('spare_pct', '?')

            if health == 'critical':
                self.log_event(
                    'storage_wear_critical', 'CRITICAL',
                    f'Speicher {device}: noch {spare} % Reserve, er muss getauscht werden',
                    'Kein Eingriff möglich, der Speicher muss getauscht werden',
                    'storage', False
                )
            elif health == 'warning':
                self.log_event(
                    'storage_wear_warning', 'WARNING',
                    f'Speicher {device}: noch {spare} % Reserve, Tausch einplanen',
                    'Genau beobachten und ein Wartungsfenster einplanen',
                    'storage', True
                )
            else:
                logger.debug(f"Storage wear OK: {device} spare at {spare}%")
        except Exception as e:
            logger.debug(f"Storage wear check failed: {e}")

    def run_healing_cycle(self):
        """Main healing cycle - executed every HEALING_INTERVAL seconds"""
        logger.debug("Running healing cycle")

        try:
            # Das Nachschau-Budget dieser Runde. Ohne es kann eine Runde bei
            # einem Deploy, der mehrere Container trifft, minutenlang in der
            # Nachschau haengen — und solange laufen Temperatur-, GPU- und
            # Plattenpruefung nicht.
            self.nachschau_frist = time.time() + self.NACHSCHAU_BUDGET_JE_RUNDE

            self.update_heartbeat()

            metrics = self.get_metrics()

            # Handle metrics failure
            if metrics is None:
                if self.metrics_down_since is None:
                    self.metrics_down_since = time.time()
                    logger.warning("Metrics collection failed - entering warning state")
                elif time.time() - self.metrics_down_since > 60 and not self.aktualisierung_laeuft():
                    logger.error("Metrics collector down for > 1 minute - attempting restart")
                    try:
                        container = self.docker_client.containers.get('metrics-collector')
                        container.restart()
                        self.metrics_down_since = time.time()
                        self.log_event(
                            'metrics_recovery', 'WARNING',
                            'Messwerte seit über einer Minute ausgefallen',
                            'Messwerte neu gestartet',
                            'metrics-collector', True
                        )
                    except Exception as e:
                        logger.error(f"Failed to restart metrics-collector: {e}")

                metrics = {}
            else:
                if self.metrics_down_since is not None:
                    logger.info("Metrics collection recovered")
                    self.metrics_down_since = None

            # GPU Error Handling
            self.handle_gpu_errors()

            # Check disk usage first (most critical)
            self.check_disk_usage()

            # Check service health
            services = self.check_service_health()

            # Category A: Check for unhealthy services
            in_wartung = self.wartung_laeuft()
            for service_name, service_info in services.items():
                if service_name == 'self-healing-agent':
                    continue
                if service_name in EXCLUDED_CONTAINERS:
                    continue
                if service_info['status'] == 'exited' and self.ist_app_ohne_stand(service_name):
                    logger.debug(f"Uebersprungen: {service_name} ist ein App-Rest ohne Stand")
                    continue

                if service_info['health'] == 'healthy':
                    self._angehalten_seit.pop(service_name, None)

                if service_info['health'] == 'unhealthy':
                    if in_wartung:
                        # Weder eingreifen NOCH den Fehler zaehlen: sonst steht
                        # der Zaehler nach dem Deploy schon auf Eskalation.
                        logger.debug(
                            f"{service_name} ungesund, aber ein Deploy laeuft — nichts tun"
                        )
                        continue
                    if self._nur_angehalten(service_name, service_info['container']):
                        logger.info(f"{service_name} wird gerade angehalten oder neu gestartet, abwarten")
                        continue
                    self.handle_category_a_service_down(service_name, service_info['container'])

            # Category B: Check for overload conditions
            if metrics:
                self.handle_category_b_overload(metrics)

            # External heartbeat / Dead Man's Switch
            if self.check_count % HEARTBEAT_INTERVAL_CYCLES == 0:
                self.send_external_heartbeat()

            # Tailscale VPN monitoring (every 6 cycles = ~1 min)
            if self.check_count % 6 == 0 and metrics:
                self.check_tailscale_health(metrics)

            # MEM-TREND: Sample container memory (every 30 cycles = ~5 minutes)
            if self.check_count % 30 == 0:
                self.sample_container_memory()

            # MEM-TREND: Analyze trends (every 360 cycles = ~1 hour)
            if self.check_count % 360 == 0 and self.check_count > 0:
                self.check_memory_trends()

            # Database health monitoring (every 60 cycles = ~10 minutes)
            if self.check_count % 60 == 0:
                self.check_database_health()

            # TLS certificate expiry check (every 720 cycles = ~2 hours)
            if self.check_count % 720 == 0:
                self.check_tls_cert_expiry()
                self.check_domain_cert()

            # Storage wear check (every 8640 cycles = ~24 hours)
            if self.check_count % 8640 == 0:
                self.check_storage_wear(metrics)

            # Periodic cleanup (every 100 cycles = ~16 minutes)
            if self.check_count % 100 == 0 and self.check_count > 0:
                logger.info("Running periodic cleanup (every 100 cycles)")
                self.execute_query("SELECT cleanup_service_failures()")

        except Exception as e:
            logger.error(f"Error in healing cycle: {e}")


def main():
    """Main entry point"""
    logger.info("=" * 60)
    logger.info("ARASUL SELF-HEALING ENGINE v2.0")
    logger.info("=" * 60)
    logger.info(f"Healing interval: {HEALING_INTERVAL} seconds")
    logger.info(f"Self-healing enabled: {ENABLED}")
    logger.info(f"Reboot enabled: {REBOOT_ENABLED}")
    logger.info(f"Failure window: {FAILURE_WINDOW_MINUTES} minutes")
    logger.info(f"Max failures in window: {MAX_FAILURES_IN_WINDOW}")
    logger.info("=" * 60)

    if not ENABLED:
        logger.warning("Self-healing is DISABLED - monitoring only mode")

    # Run post-reboot validation if needed
    logger.info("Checking for pending reboot validation...")
    try:
        import post_reboot_validation
        post_reboot_validation.main()
    except Exception as e:
        logger.warning(f"Post-reboot validation check failed (this is normal on first start): {e}")

    engine = SelfHealingEngine()

    engine.log_event(
        'engine_started', 'INFO',
        'Selbstheilung gestartet',
        'Überwacht alle Dienste',
        None, True
    )

    cycle_count = 0
    try:
        while True:
            try:
                if ENABLED:
                    engine.run_healing_cycle()
                    cycle_count += 1
                else:
                    logger.debug("Healing cycle skipped (disabled)")

                time.sleep(HEALING_INTERVAL)

            except KeyboardInterrupt:
                logger.info("Self-Healing Engine stopped by user")
                engine.log_event(
                    'engine_stopped', 'INFO',
                    'Selbstheilung angehalten',
                    f'{cycle_count} Durchläufe abgeschlossen',
                    None, True
                )
                break
            except Exception as e:
                logger.error(f"Unexpected error in main loop: {e}")
                time.sleep(HEALING_INTERVAL)
    finally:
        logger.info("Shutting down Self-Healing Engine...")
        try:
            logger.info("Closing database connection pool...")
            engine.close_pool()
            logger.debug("Waiting for connections to close...")
            time.sleep(1)
            logger.info("Connection pool closed successfully")
        except Exception as e:
            logger.error(f"Error closing connection pool: {e}")
            logger.warning("Some database connections may not have closed cleanly")

        logger.info("Self-Healing Engine shutdown complete")


if __name__ == '__main__':
    main()
