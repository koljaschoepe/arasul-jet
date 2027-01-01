import unittest
from unittest.mock import MagicMock, patch, call
import sys
import os
import time

# Mock dependencies BEFORE importing any modules
mock_docker = MagicMock()
mock_psycopg2 = MagicMock()
mock_psycopg2_pool = MagicMock()
mock_requests = MagicMock()
mock_psutil = MagicMock()

sys.modules['psycopg2'] = mock_psycopg2
sys.modules['psycopg2.pool'] = mock_psycopg2_pool
sys.modules['docker'] = mock_docker
sys.modules['requests'] = mock_requests
sys.modules['psutil'] = mock_psutil

# structured_logging is used by config.py
mock_logging = MagicMock()
mock_logger = MagicMock()
mock_logging.setup_logging.return_value = mock_logger
sys.modules['structured_logging'] = mock_logging

# gpu_recovery is optional
sys.modules['gpu_recovery'] = MagicMock()

# Add parent directory to path to import healing_engine
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from healing_engine import SelfHealingEngine


class TestSelfHealingEngine(unittest.TestCase):

    def setUp(self):
        # Mock environment variables
        os.environ['SELF_HEALING_ENABLED'] = 'true'

        # Configure Docker mock
        self.mock_client = MagicMock()
        mock_docker.from_env.return_value = self.mock_client

        # Configure DB Pool mock — db.py uses `from psycopg2 import pool`,
        # which resolves to mock_psycopg2.pool (auto-attribute), not the
        # separate mock_psycopg2_pool object.
        self.mock_db_pool = MagicMock()
        mock_psycopg2.pool.ThreadedConnectionPool.return_value = self.mock_db_pool
        self.mock_conn = MagicMock()
        self.mock_db_pool.getconn.return_value = self.mock_conn
        self.mock_cursor = MagicMock()
        self.mock_conn.cursor.return_value = self.mock_cursor

        # Initialize engine
        self.engine = SelfHealingEngine()

        # Die Nachschau nach einem abgerissenen Docker-Aufruf wartet auf einem
        # echten Geraet bis zu zwei Minuten (ein Deploy dauert). Im Test gibt
        # es nichts zu warten: der Mock antwortet sofort und aendert sich
        # nicht mehr. Ohne diese zwei Zeilen kostet EIN Testfall 135 Sekunden.
        self.engine.NACHSCHAU_SEKUNDEN = 0
        self.engine.NACHSCHAU_GESAMT_SEKUNDEN = 0

    def test_initialization(self):
        """Test that the engine initializes correctly"""
        self.assertIsNotNone(self.engine.docker_client)
        self.assertIsNotNone(self.engine.connection_pool)

    def test_get_metrics_success(self):
        """Test successful metrics retrieval"""
        mock_response = MagicMock()
        mock_response.json.return_value = {'cpu': 50, 'ram': 60}
        mock_requests.get.return_value = mock_response

        metrics = self.engine.get_metrics()
        self.assertEqual(metrics, {'cpu': 50, 'ram': 60})

    def test_get_metrics_failure(self):
        """Collector unreachable -> psutil fallback dict; psutil broken -> None"""
        mock_requests.get.side_effect = Exception("Connection failed")
        try:
            # 1) Collector down, psutil works -> fallback metrics with _fallback flag
            mock_psutil.cpu_percent.return_value = 40
            mock_psutil.virtual_memory.return_value.percent = 70
            mock_psutil.sensors_temperatures.return_value = {}

            metrics = self.engine.get_metrics()
            self.assertEqual(metrics['cpu'], 40)
            self.assertEqual(metrics['ram'], 70)
            self.assertEqual(metrics['temperature'], 0)
            self.assertTrue(metrics['_fallback'])

            # 2) psutil also broken -> None
            mock_psutil.cpu_percent.side_effect = Exception("psutil unavailable")
            metrics = self.engine.get_metrics()
            self.assertIsNone(metrics)
        finally:
            # Reset side_effects for other tests
            mock_requests.get.side_effect = None
            mock_psutil.cpu_percent.side_effect = None

    def test_check_service_health(self):
        """Test service health checking"""
        container1 = MagicMock()
        container1.name = 'service1'
        container1.status = 'running'
        container1.attrs = {'State': {'Health': {'Status': 'healthy'}}}

        container2 = MagicMock()
        container2.name = 'service2'
        container2.status = 'exited'

        self.mock_client.containers.list.return_value = [container1, container2]

        status = self.engine.check_service_health()

        self.assertEqual(status['service1']['status'], 'running')
        self.assertEqual(status['service1']['health'], 'healthy')
        self.assertEqual(status['service2']['status'], 'exited')
        self.assertEqual(status['service2']['health'], 'unknown')

    def _container(self, name, projekt=None, status='running'):
        c = MagicMock()
        c.name = name
        c.status = status
        c.attrs = {'State': {'Health': {'Status': 'healthy'}}}
        c.labels = {'com.docker.compose.project': projekt} if projekt else {}
        return c

    def test_nur_das_eigene_compose_projekt(self):
        """Fremde Stacks gehoeren nicht dazu (23.08.2026).

        `containers.list(all=True)` liefert jeden Container des Hosts. Auf dem
        Orin waren das auch der Pruefstand und die Sandbox-Terminals; in sieben
        Tagen kamen so 311 CRITICAL-Ereignisse zu `pruef-llm-service` zusammen,
        einem Dienst, den es im Produkt gar nicht gibt.
        """
        os.environ['HOSTNAME'] = 'self-healing-agent'
        self.engine._projekt = None
        eigener = self._container('self-healing-agent', 'arasul-platform')
        self.mock_client.containers.get.return_value = eigener
        self.mock_client.containers.list.return_value = [
            self._container('llm-service', 'arasul-platform'),
            self._container('pruef-llm-service', 'arasul-pruefstand', status='exited'),
            self._container('arasul-sandbox-kunde'),  # ohne Projekt-Label
        ]

        status = self.engine.check_service_health()

        self.assertIn('llm-service', status)
        self.assertNotIn('pruef-llm-service', status)
        self.assertNotIn('arasul-sandbox-kunde', status)

    def test_ohne_treffer_wird_alles_ueberwacht(self):
        """Ausfallsicher: blind gar nichts zu ueberwachen waere schlimmer."""
        os.environ['HOSTNAME'] = 'self-healing-agent'
        self.engine._projekt = None
        self.mock_client.containers.get.return_value = self._container(
            'self-healing-agent', 'ein-anderes-projekt'
        )
        self.mock_client.containers.list.return_value = [
            self._container('llm-service', 'arasul-platform'),
        ]

        status = self.engine.check_service_health()

        self.assertIn('llm-service', status)

    def test_projekt_ohne_eigenes_label(self):
        """Kein Label lesbar: dann wird nicht gefiltert, statt zu raten."""
        os.environ['HOSTNAME'] = 'self-healing-agent'
        self.engine._projekt = None
        self.mock_client.containers.get.side_effect = Exception('kein Docker')
        self.mock_client.containers.list.return_value = [
            self._container('llm-service', 'arasul-platform'),
            self._container('pruef-llm-service', 'arasul-pruefstand'),
        ]

        status = self.engine.check_service_health()

        self.assertEqual(len(status), 2)
        self.mock_client.containers.get.side_effect = None

    def test_verbindungsabriss_wird_nachgesehen(self):
        """Ein abgerissener Docker-Aufruf ist kein misslungener Neustart.

        In der Nacht auf den 23.08.2026 auf dem Orin: n8n wurde unter Last
        ungesund, der Agent startete es neu, und der Neustart riss ihm die
        Verbindung zum docker-proxy ab. Der Agent buchte das als "Failed to
        recover" und eskalierte — vier Runden lang, obwohl n8n danach lief.
        """
        container = MagicMock()
        container.name = 'dashboard-backend'
        container.restart.side_effect = Exception(
            "('Connection aborted.', RemoteDisconnected('Remote end closed connection'))"
        )
        danach = MagicMock()
        danach.status = 'running'
        self.mock_client.containers.get.return_value = danach
        self.engine.get_failure_count = MagicMock(return_value=1)
        self.engine.is_in_cooldown = MagicMock(return_value=False)
        self.engine.log_event = MagicMock()

        self.engine.handle_category_a_service_down('dashboard-backend', container)

        typen = [c.args[0] for c in self.engine.log_event.call_args_list]
        self.assertIn('service_recovery_verified', typen)
        self.assertNotIn('service_recovery_failed', typen)

    def test_verbindungsabriss_und_dienst_bleibt_weg(self):
        """Laeuft er danach NICHT, bleibt es ein Fehlschlag."""
        container = MagicMock()
        container.name = 'dashboard-backend'
        container.restart.side_effect = Exception("('Connection aborted.', RemoteDisconnected())")
        danach = MagicMock()
        danach.status = 'exited'
        self.mock_client.containers.get.return_value = danach
        self.engine.get_failure_count = MagicMock(return_value=1)
        self.engine.is_in_cooldown = MagicMock(return_value=False)
        self.engine.log_event = MagicMock()

        self.engine.handle_category_a_service_down('dashboard-backend', container)

        typen = [c.args[0] for c in self.engine.log_event.call_args_list]
        self.assertIn('service_recovery_failed', typen)

    def test_anderer_fehler_wird_nicht_nachgesehen(self):
        """Ein echter Fehler bleibt ein Fehler, ohne Nachschau."""
        container = MagicMock()
        container.name = 'dashboard-backend'
        container.restart.side_effect = Exception('image not found')
        self.engine.get_failure_count = MagicMock(return_value=1)
        self.engine.is_in_cooldown = MagicMock(return_value=False)
        self.engine.log_event = MagicMock()

        self.engine.handle_category_a_service_down('dashboard-backend', container)

        typen = [c.args[0] for c in self.engine.log_event.call_args_list]
        self.assertIn('service_recovery_failed', typen)

    def test_handle_category_a_restart(self):
        """Test Category A recovery: Simple restart"""
        container = MagicMock()

        with patch.object(self.engine, 'record_failure'), \
             patch.object(self.engine, 'is_in_cooldown', return_value=False), \
             patch.object(self.engine, 'get_failure_count', return_value=1), \
             patch.object(self.engine, 'log_event'), \
             patch.object(self.engine, 'record_recovery_action'):
            self.engine.handle_category_a_service_down('test-service', container)

        container.restart.assert_called_once()
        container.stop.assert_not_called()

    def test_handle_category_a_stop_start(self):
        """Test Category A recovery: Stop and Start"""
        container = MagicMock()

        with patch.object(self.engine, 'record_failure'), \
             patch.object(self.engine, 'is_in_cooldown', return_value=False), \
             patch.object(self.engine, 'get_failure_count', return_value=2), \
             patch.object(self.engine, 'log_event'), \
             patch.object(self.engine, 'record_recovery_action'):
            self.engine.handle_category_a_service_down('test-service', container)

        container.stop.assert_called_once()
        container.start.assert_called_once()

    def test_handle_category_a_escalation(self):
        """Test Category A escalation to Category C"""
        container = MagicMock()

        with patch.object(self.engine, 'record_failure'), \
             patch.object(self.engine, 'is_in_cooldown', return_value=False), \
             patch.object(self.engine, 'get_failure_count', return_value=3), \
             patch.object(self.engine, 'log_event'), \
             patch.object(self.engine, 'record_recovery_action'), \
             patch.object(self.engine, 'handle_category_c_critical') as mock_cat_c:
            self.engine.handle_category_a_service_down('test-service', container)

        mock_cat_c.assert_called_once()

    def test_eskalation_wird_nicht_im_takt_wiederholt(self):
        """Ein unveraenderter Zustand ist eine Zeile, nicht zwanzig.

        Am 23.08.2026 auf dem Orin: solange n8n ungesund blieb, schrieb jeder
        Durchlauf eine weitere CRITICAL-Zeile `service_escalation`, obwohl
        Kategorie C im Cooldown war und nichts mehr tat. Sieben Tage
        rueckwaerts waren 97 Prozent aller kritischen Zeilen solche
        Wiederholungen. Weil `get_critical_events_count()` sie mitzaehlt und
        ab MAX_CRITICAL_EVENTS neu gestartet wird, war ein einziger haengender
        Dienst genug, um einen Geraeteneustart auszuloesen.
        """
        container = MagicMock()

        def c_merkt_sich_die_zeit(_reason):
            self.engine.last_critical_action_time = time.time()

        with patch.object(self.engine, 'record_failure'), \
             patch.object(self.engine, 'is_in_cooldown', return_value=False), \
             patch.object(self.engine, 'get_failure_count', return_value=4), \
             patch.object(self.engine, 'log_event') as mock_log, \
             patch.object(self.engine, 'record_recovery_action'), \
             patch.object(self.engine, 'handle_category_c_critical',
                          side_effect=c_merkt_sich_die_zeit) as mock_cat_c:
            for _ in range(20):
                self.engine.handle_category_a_service_down('dashboard-backend', container)

        eskalationen = [
            aufruf for aufruf in mock_log.call_args_list
            if aufruf.args and aufruf.args[0] == 'service_escalation'
        ]
        self.assertEqual(len(eskalationen), 1, 'zwanzig Durchlaeufe, eine Zeile')
        mock_cat_c.assert_called_once()

    def test_nach_dem_cooldown_wird_wieder_eskaliert(self):
        """Die Entprellung darf die Eskalation nicht totlegen.

        Sonst waere aus einem zu lauten Waechter ein stummer geworden, und das
        ist der schlechtere von beiden Fehlern.
        """
        container = MagicMock()
        self.engine.last_critical_action_time = (
            time.time() - self.engine.CATEGORY_C_COOLDOWN_SEKUNDEN - 1
        )

        with patch.object(self.engine, 'record_failure'), \
             patch.object(self.engine, 'is_in_cooldown', return_value=False), \
             patch.object(self.engine, 'get_failure_count', return_value=4), \
             patch.object(self.engine, 'log_event') as mock_log, \
             patch.object(self.engine, 'record_recovery_action'), \
             patch.object(self.engine, 'handle_category_c_critical') as mock_cat_c:
            self.engine.handle_category_a_service_down('dashboard-backend', container)

        eskalationen = [
            aufruf for aufruf in mock_log.call_args_list
            if aufruf.args and aufruf.args[0] == 'service_escalation'
        ]
        self.assertEqual(len(eskalationen), 1)
        mock_cat_c.assert_called_once()

    def test_wartungsfenster_haelt_kategorie_a_zurueck(self):
        """Waehrend eines Deploys wird nicht geheilt.

        Der alte Container ist beim Herunterfahren ungesund. Die Selbstheilung
        sah darin einen Ausfall und startete ihn neu, gegen den laufenden
        Deploy. Am 23.08.2026 auf dem Orin viermal so passiert.
        """
        import tempfile
        with tempfile.NamedTemporaryFile(suffix='.aktiv') as datei:
            with patch('healing_engine.WARTUNGSDATEI', datei.name):
                self.assertTrue(self.engine.wartung_laeuft())

    def test_nach_dem_fenster_gilt_ein_nachlauf(self):
        """Der Schutz war um zehn Sekunden zu kurz.

        Am 24.08.2026 auf dem Orin gemessen: Fenster zu um 00:05:33, und um
        00:05:43 startete die Selbstheilung n8n neu. `compose up` war fertig,
        die Dienste aber noch ungesund — sie brauchen erst einen
        erfolgreichen Healthcheck, um wieder als gesund zu gelten.
        """
        import tempfile
        with tempfile.NamedTemporaryFile(suffix='.aktiv', delete=False) as datei:
            name = datei.name
        try:
            with patch('healing_engine.WARTUNGSDATEI', name):
                self.assertTrue(self.engine.wartung_laeuft())   # Fenster offen
        finally:
            os.unlink(name)

        with patch('healing_engine.WARTUNGSDATEI', name), \
             patch('healing_engine.WARTUNG_NACHLAUF_SEKUNDEN', 60):
            # Datei weg, aber der Nachlauf laeuft noch.
            self.assertTrue(self.engine.wartung_laeuft())

        with patch('healing_engine.WARTUNGSDATEI', name), \
             patch('healing_engine.WARTUNG_NACHLAUF_SEKUNDEN', 0):
            # Nachlauf abgelaufen: wieder scharf.
            self.assertFalse(self.engine.wartung_laeuft())

    def test_nachlauf_auch_ohne_gesehenes_fenster(self):
        """Der Fall, den der Agent bisher verpasst hat.

        Dauert ein Deploy weniger als einen Takt, hat der Agent das Fenster nie
        offen gesehen. Am 24.08.2026 genau so passiert: 27 Sekunden Lauf, davon
        das Fenster wenige, Takt zehn — kein Nachlauf, und siebzehn Sekunden
        spaeter griff die Selbstheilung zu. Jetzt steht der Endzeitpunkt in der
        Datei, und der Agent rechnet ab dort.
        """
        import tempfile
        with tempfile.NamedTemporaryFile(suffix='.aktiv', mode='w', delete=False) as datei:
            datei.write(f'2026-08-24T02:45:00+02:00 deploy ende={time.time():.0f}\n')
            name = datei.name
        try:
            with patch('healing_engine.WARTUNGSDATEI', name), \
                 patch('healing_engine.WARTUNG_NACHLAUF_SEKUNDEN', 300):
                self.assertTrue(self.engine.wartung_laeuft())

            # Dasselbe, aber das Ende liegt lange zurueck: wieder scharf.
            with open(name, 'w') as datei:
                datei.write(f'2026-08-24T02:45:00+02:00 deploy ende={time.time() - 400:.0f}\n')
            with patch('healing_engine.WARTUNGSDATEI', name), \
                 patch('healing_engine.WARTUNG_NACHLAUF_SEKUNDEN', 300):
                self.assertFalse(self.engine.wartung_laeuft())
        finally:
            os.unlink(name)

    def _statusdatei(self, stand):
        import json as _json
        import tempfile
        with tempfile.NamedTemporaryFile(suffix='.json', mode='w', delete=False) as datei:
            _json.dump(stand, datei)
            return datei.name

    def _hilfscontainer(self, laeuft):
        hilfe = MagicMock()
        hilfe.name = 'arasul-aktualisierung'
        hilfe.labels = {'arasul.aktualisierung': '1'}
        self.mock_client.containers.list.return_value = [hilfe] if laeuft else []

    def test_laufendes_update_sperrt_kategorie_a_ueber_den_hilfscontainer(self):
        """J39: waehrend `fassung-einspielen` laeuft, greift die Selbstheilung nicht ein.

        Bis zum 06.10.2026 pruefte sie nur `update_state.json` des USB-Weges,
        und den gibt es nicht mehr; der heutige Weg setzt kein Wartungsfenster.
        """
        self._hilfscontainer(True)
        with patch('healing_engine.UPDATE_STATUSDATEI', '/gibt/es/nicht.json'), \
             patch('healing_engine.WARTUNGSDATEI', '/gibt/es/nicht.aktiv'):
            self.assertIn('arasul-aktualisierung', self.engine.aktualisierung_laeuft())
            self.assertTrue(self.engine.wartung_laeuft())

    def test_laufendes_update_sperrt_ueber_die_statusdatei(self):
        """Der Agent, der waehrend des Laufs neu gebaut wird, liest status.json."""
        self._hilfscontainer(False)
        from datetime import datetime, timezone
        name = self._statusdatei({
            'status': 'laeuft', 'schritt': 'installieren', 'nach': '0.9.1',
            'gestartet': datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
        })
        try:
            with patch('healing_engine.UPDATE_STATUSDATEI', name), \
                 patch('healing_engine.WARTUNGSDATEI', '/gibt/es/nicht.aktiv'):
                grund = self.engine.aktualisierung_laeuft()
                self.assertIn('0.9.1', grund)
                self.assertIn('installieren', grund)
                self.assertTrue(self.engine.wartung_laeuft())
        finally:
            os.unlink(name)

    def test_fertiges_oder_abgerissenes_update_sperrt_nicht(self):
        """`fertig` sperrt nicht, und ein `laeuft` ueber dem Deckel auch nicht."""
        self._hilfscontainer(False)
        fertig = self._statusdatei({'status': 'fertig', 'gestartet': '2026-10-06T10:00:00Z'})
        alt = self._statusdatei({'status': 'laeuft', 'gestartet': '2026-10-01T10:00:00Z'})
        try:
            with patch('healing_engine.WARTUNGSDATEI', '/gibt/es/nicht.aktiv'), \
                 patch('healing_engine.WARTUNG_NACHLAUF_SEKUNDEN', 0):
                with patch('healing_engine.UPDATE_STATUSDATEI', fertig):
                    self.assertEqual(self.engine.aktualisierung_laeuft(), '')
                    self.assertFalse(self.engine.wartung_laeuft())
                with patch('healing_engine.UPDATE_STATUSDATEI', alt), \
                     patch('healing_engine.UPDATE_MAX_MINUTEN', 180):
                    self.assertEqual(self.engine.aktualisierung_laeuft(), '')
        finally:
            os.unlink(fertig)
            os.unlink(alt)

    def test_kein_neustart_des_geraets_waehrend_eines_updates(self):
        """Die Sicherheitspruefung vor dem Neustart haelt bei einem laufenden Update an."""
        self._hilfscontainer(True)
        self.engine.log_event = MagicMock()
        with patch('healing_engine.UPDATE_STATUSDATEI', '/gibt/es/nicht.json'):
            self.assertFalse(self.engine.perform_reboot_safety_checks('Test'))
        self.assertTrue(any(
            aufruf.args and aufruf.args[0] == 'reboot_safety_check_failed'
            for aufruf in self.engine.log_event.call_args_list
        ))

    def test_ein_wackliger_docker_proxy_ist_kein_update(self):
        """Ein Fehler beim Fragen legt die Selbstheilung nicht schlafen."""
        self.mock_client.containers.list.side_effect = RuntimeError('proxy weg')
        try:
            with patch('healing_engine.UPDATE_STATUSDATEI', '/gibt/es/nicht.json'):
                self.assertEqual(self.engine.aktualisierung_laeuft(), '')
        finally:
            self.mock_client.containers.list.side_effect = None

    def test_ohne_ende_gilt_das_fenster_als_offen(self):
        """Eine Datei ohne `ende=` heisst: die Wartung laeuft noch."""
        import tempfile
        with tempfile.NamedTemporaryFile(suffix='.aktiv', mode='w', delete=False) as datei:
            datei.write('2026-08-24T02:45:00+02:00 pruefstand-build\n')
            name = datei.name
        try:
            with patch('healing_engine.WARTUNGSDATEI', name):
                self.assertIsNone(self.engine._wartungsende())
                self.assertTrue(self.engine.wartung_laeuft())
        finally:
            os.unlink(name)

    def test_der_grund_kommt_aus_der_datei(self):
        """Die Protokollzeile nennt, WAS laeuft.

        Am 23.08.2026 um 23:40 stand dort "Wartungsfenster aktiv (Deploy
        laeuft)", waehrend in der Datei "pruefstand-build" stand. Wer spaeter
        sucht, warum die Selbstheilung geschwiegen hat, sucht dann im
        Deploy-Verlauf und findet nichts.
        """
        import tempfile
        with tempfile.NamedTemporaryFile(suffix='.aktiv', mode='w', delete=False) as datei:
            datei.write('2026-08-23T23:40:01+02:00 pruefstand-build ende=1787532690\n')
            name = datei.name
        try:
            with patch('healing_engine.WARTUNGSDATEI', name):
                self.assertEqual(self.engine._wartungsgrund(), 'pruefstand-build')
        finally:
            os.unlink(name)

    def test_ohne_lesbaren_grund_wird_nicht_geraten(self):
        """Lieber "nicht lesbar" als eine erfundene Auskunft."""
        with patch('healing_engine.WARTUNGSDATEI', '/gibt/es/nicht/wartung.aktiv'):
            self.assertEqual(self.engine._wartungsgrund(), 'Grund nicht lesbar')

    def test_vergessene_wartungsdatei_laeuft_ab(self):
        """Ein abgebrochener Deploy darf die Selbstheilung nicht einschlaefern.

        Sonst waere aus einem Wartungsfenster ein Ausschalter geworden, den
        niemand mehr zurueckdreht.
        """
        import tempfile
        with tempfile.NamedTemporaryFile(suffix='.aktiv') as datei:
            alt = time.time() - (31 * 60)
            os.utime(datei.name, (alt, alt))
            with patch('healing_engine.WARTUNGSDATEI', datei.name), \
                 patch('healing_engine.WARTUNG_MAX_MINUTEN', 30):
                self.assertFalse(self.engine.wartung_laeuft())

    def test_ohne_wartungsdatei_wird_geheilt(self):
        """Der Normalfall: keine Datei, also volle Zustaendigkeit."""
        with patch('healing_engine.WARTUNGSDATEI', '/gibt/es/nicht/wartung.aktiv'):
            self.assertFalse(self.engine.wartung_laeuft())

    def test_die_schleife_beachtet_das_wartungsfenster(self):
        """Der Test, auf den es ankommt.

        Die drei Tests darueber pruefen nur, ob `wartung_laeuft()` richtig
        rechnet. Ob die Hauptschleife sie ueberhaupt fragt, sagen sie nicht —
        und eine Pruefung, die das Falsche misst, ist heute schon zweimal der
        Fehler des Tages gewesen.
        """
        container = MagicMock()
        dienste = {'dashboard-backend': {'status': 'running', 'health': 'unhealthy', 'container': container}}

        with patch.object(self.engine, 'get_metrics', return_value=None), \
             patch.object(self.engine, 'check_disk_usage'), \
             patch.object(self.engine, 'check_service_health', return_value=dienste), \
             patch.object(self.engine, 'ist_app_ohne_stand', return_value=False), \
             patch.object(self.engine, 'update_heartbeat'), \
             patch.object(self.engine, 'handle_category_a_service_down') as mock_a:

            with patch.object(self.engine, 'wartung_laeuft', return_value=True):
                self.engine.run_healing_cycle()
            mock_a.assert_not_called()

            with patch.object(self.engine, 'wartung_laeuft', return_value=False):
                self.engine.run_healing_cycle()
            mock_a.assert_called_once_with('dashboard-backend', container)

    def _runde(self, health, streak, jetzt, status='running'):
        """Eine Runde mit einem Backend in diesem Zustand; ob Kategorie A griff."""
        container = MagicMock()
        container.attrs = {
            'State': {'Health': {'Status': health, 'FailingStreak': streak}},
            'Config': {'Healthcheck': {'Retries': 3}},
        }
        dienste = {'dashboard-backend': {'status': status, 'health': health, 'container': container}}
        with patch.object(self.engine, 'get_metrics', return_value=None), \
             patch.object(self.engine, 'check_disk_usage'), \
             patch.object(self.engine, 'check_service_health', return_value=dienste), \
             patch.object(self.engine, 'update_heartbeat'), \
             patch.object(self.engine, 'wartung_laeuft', return_value=False), \
             patch('healing_engine.time.time', return_value=jetzt), \
             patch.object(self.engine, 'handle_category_a_service_down') as mock_a:
            self.engine.run_healing_cycle()
        return mock_a.called

    def test_ein_neustart_von_hand_ist_kein_ausfall(self):
        """Docker meldet `unhealthy`, sobald es anhaelt, ohne gescheiterte Probe."""
        self.assertFalse(self._runde('unhealthy', 0, 1000, 'exited'))
        self.assertFalse(self._runde('starting', 0, 1010))
        self.assertFalse(self._runde('healthy', 0, 1020))
        # Ein zweiter Neustart, lange danach, faengt die Geduld neu an.
        self.assertFalse(self._runde('unhealthy', 1, 5000))

    def test_ein_gescheiterter_healthcheck_wird_sofort_geheilt(self):
        self.assertTrue(self._runde('unhealthy', 3, 1000))

    def test_wer_angehalten_bleibt_wird_geheilt(self):
        self.assertFalse(self._runde('unhealthy', 0, 1000, 'exited'))
        self.assertFalse(self._runde('unhealthy', 0, 1050, 'exited'))
        self.assertTrue(self._runde('unhealthy', 0, 1061, 'exited'))

    def test_wer_nie_gesund_wird_wird_geheilt(self):
        """Eine Absturzschleife: zwischendurch `starting`, nie `healthy`."""
        self.assertFalse(self._runde('unhealthy', 0, 1000, 'exited'))
        self.assertFalse(self._runde('starting', 0, 1030))
        self.assertTrue(self._runde('unhealthy', 0, 1070, 'restarting'))

    def test_handle_category_a_deploy_is_not_an_outage(self):
        """Ein laufender Deploy darf keinen CRITICAL-Fehlalarm erzeugen."""
        container = MagicMock()
        container.restart.side_effect = Exception(
            "500 Server Error: Internal Server Error "
            "(\"container abc is marked for removal and cannot be started\")"
        )

        with patch.object(self.engine, 'record_failure'), \
             patch.object(self.engine, 'is_in_cooldown', return_value=False), \
             patch.object(self.engine, 'get_failure_count', return_value=1), \
             patch.object(self.engine, 'log_event') as mock_log, \
             patch.object(self.engine, 'record_recovery_action') as mock_action:
            self.engine.handle_category_a_service_down('dashboard-backend', container)

        logged = [c.args[0] for c in mock_log.call_args_list]
        self.assertIn('service_replacement_detected', logged)
        self.assertNotIn('service_recovery_failed', logged)
        # Kein Eintrag in der Wiederherstellungs-Historie: es gab nichts zu heilen.
        for call in mock_action.call_args_list:
            self.assertNotIn('Recovery attempt failed', str(call))

    def test_handle_category_a_real_error_stays_critical(self):
        """Ein echter Fehler muss weiterhin als CRITICAL herauskommen."""
        container = MagicMock()
        container.restart.side_effect = Exception("connection refused")

        with patch.object(self.engine, 'record_failure'), \
             patch.object(self.engine, 'is_in_cooldown', return_value=False), \
             patch.object(self.engine, 'get_failure_count', return_value=1), \
             patch.object(self.engine, 'log_event') as mock_log, \
             patch.object(self.engine, 'record_recovery_action'):
            self.engine.handle_category_a_service_down('dashboard-backend', container)

        logged = [c.args[0] for c in mock_log.call_args_list]
        self.assertIn('service_recovery_failed', logged)

    def test_nachschau_budget_deckelt_die_runde(self):
        """Eine Runde darf nicht minutenlang in der Nachschau haengen.

        Die Heilungsrunde ist einfaedig. Waehrend die Nachschau wartet, laufen
        weder Temperatur- noch GPU- noch Plattenpruefung. Ein Deploy trifft
        mehrere Container gleichzeitig; ohne Budget waeren drei Dienste mit je
        zwei Minuten Nachschau sieben blinde Minuten auf Hardware, die bei
        90 Grad abschaltet.
        """
        self.engine.NACHSCHAU_SEKUNDEN = 0
        self.engine.NACHSCHAU_GESAMT_SEKUNDEN = 999
        # Budget bereits aufgebraucht
        self.engine.nachschau_frist = time.time() - 1
        self.assertFalse(self.engine._laeuft_wieder('dashboard-backend'))

    def test_ohne_budget_laeuft_die_nachschau_wie_bisher(self):
        """Ohne gesetzte Frist (z. B. direkter Aufruf) bleibt es beim Alten."""
        self.engine.NACHSCHAU_SEKUNDEN = 0
        self.engine.NACHSCHAU_GESAMT_SEKUNDEN = 0
        if hasattr(self.engine, 'nachschau_frist'):
            del self.engine.nachschau_frist
        danach = MagicMock()
        danach.status = 'running'
        self.mock_client.containers.get.return_value = danach
        self.assertTrue(self.engine._laeuft_wieder('dashboard-backend'))

    def test_handle_category_b_cpu_overload(self):
        """Test Category B: CPU Overload"""
        metrics = {'cpu': 95, 'ram': 50, 'gpu': 0, 'temperature': 60}

        with patch.object(self.engine, 'clear_llm_cache') as mock_clear:
            self.engine.handle_category_b_overload(metrics)
            mock_clear.assert_called_once()

    def test_handle_category_b_ram_overload(self):
        """Kategorie B, RAM-Ueberlast: das geladene Modell wird entladen (C8).

        Bis B5 hielt die Selbstheilung hier n8n an; danach stand der Zweig ohne
        Hebel da und meldete nur. Seit C8 gibt er den groessten einzelnen
        Posten frei, den ein Dienst hergeben kann: das Modell im Speicher.
        Angehalten wird weiterhin kein Container -- das war der Grund, warum
        der alte Hebel weg musste.
        """
        metrics = {'cpu': 50, 'ram': 95, 'gpu': 0, 'temperature': 60}

        with patch.object(self.engine, 'log_event') as mock_log, \
                patch.object(self.engine, 'record_recovery_action') as mock_action, \
                patch.object(self.engine, 'entlade_modelle',
                             return_value={'erfolg': True, 'entladen': ['qwen3.8:iq4'],
                                           'meldung': ''}) as mock_entladen:
            self.engine.handle_category_b_overload(metrics)

        mock_entladen.assert_called_once()
        typen = [c.args[0] for c in mock_log.call_args_list]
        self.assertIn('ram_overload', typen)
        mock_action.assert_called_once()
        self.assertEqual(mock_action.call_args.args[0], 'model_unload')
        self.assertTrue(mock_action.call_args.args[3])
        self.mock_client.containers.get.return_value.stop.assert_not_called()

    def test_ram_ueberlast_ohne_geladenes_modell_meldet_keinen_erfolg(self):
        """Kein Modell geladen heisst: der Speicher liegt woanders.

        Ein `record_recovery_action(..., success=True)` waere hier die falsche
        Auskunft -- er behauptete eine Massnahme, die es nicht gab, und die
        Eskalation an einen Menschen bliebe aus. Genau dieser Fehler steckte
        bis zum 27.08.2026 in `clear_llm_cache`: der Aufruf lief gegen eine
        Route, die es auf diesem Port nicht gibt, HTTP 404 galt als Erfolg.
        """
        metrics = {'cpu': 50, 'ram': 95, 'gpu': 0, 'temperature': 60}

        with patch.object(self.engine, 'log_event') as mock_log, \
                patch.object(self.engine, 'record_recovery_action') as mock_action, \
                patch.object(self.engine, 'entlade_modelle',
                             return_value={'erfolg': True, 'entladen': [], 'meldung': ''}):
            self.engine.handle_category_b_overload(metrics)

        mock_action.assert_not_called()
        meldungen = [c.args[3] for c in mock_log.call_args_list if c.args[0] == 'ram_overload']
        self.assertTrue(any('kein Modell geladen' in m for m in meldungen), meldungen)

    def test_handle_category_b_gpu_overload(self):
        """Category B: hohe GPU-Last allein loest NICHTS aus.

        Der Reset wurde bewusst verschaerft: er greift nur, wenn die Auslastung
        hoch ist UND Ollama nicht mehr antwortet, und das zwei Zyklen in Folge.
        Hohe GPU-Last bei antwortendem Ollama ist schlicht Inferenz — da einen
        GPU-Reset zu fahren, wuerde die laufende Antwort zerschiessen.

        Die frueher hier stehende Erwartung („ein Aufruf, sofort") stammt aus
        der Zeit davor und ist erst 2026-08-18 aufgefallen, als der Testschritt
        im CI aufhoerte, Fehlschlaege zu schlucken.
        """
        metrics = {'cpu': 50, 'ram': 50, 'gpu': 99, 'temperature': 60}

        # Ollama antwortet -> Finger weg.
        with patch.object(self.engine, 'reset_gpu_session') as mock_reset, \
                patch.object(self.engine, '_ollama_responsive', return_value=True):
            self.engine.handle_category_b_overload(metrics)
            mock_reset.assert_not_called()

        # Ollama antwortet nicht -> erst der ZWEITE Zyklus setzt zurueck.
        with patch.object(self.engine, 'reset_gpu_session') as mock_reset, \
                patch.object(self.engine, '_ollama_responsive', return_value=False):
            self.engine.handle_category_b_overload(metrics)
            mock_reset.assert_not_called()
            self.engine.handle_category_b_overload(metrics)
            mock_reset.assert_called_once()

    def test_handle_category_b_thermal_critical(self):
        """Test Category B: Thermal Critical"""
        metrics = {'cpu': 50, 'ram': 50, 'gpu': 0, 'temperature': 90}

        container = MagicMock()
        self.mock_client.containers.get.return_value = container

        # P5.4: temperature actions require >= 3 samples in the sliding window
        # before the average is evaluated (guards against a single spurious
        # reading right after restart).
        for _ in range(3):
            self.engine.handle_category_b_overload(metrics)

        # avg 90 °C: above TEMP_RESTART_THRESHOLD (85), not above
        # TEMP_SHUTDOWN_THRESHOLD (90) -> restart, no stop.
        self.mock_client.containers.get.assert_called_with('llm-service')
        container.restart.assert_called_once()
        container.stop.assert_not_called()

    def test_handle_category_c_cooldown(self):
        """Test Category C cooldown logic"""
        self.engine.last_critical_action_time = time.time()

        with patch.object(self.engine, 'hard_restart_application_services') as mock_restart:
            self.engine.handle_category_c_critical("Test reason")
            mock_restart.assert_not_called()


class NeustartEhrlichkeitTests(unittest.TestCase):
    """Was im Protokoll steht, muss auch passiert sein.

    Am 23.08.2026 um 09:32 UTC stand auf dem Orin ein EMERGENCY-Eintrag
    'System reboot triggered ... Saving state and initiating reboot' mit
    success=True. Das Geraet lief seit vier Tagen ununterbrochen weiter:
    `SELF_HEALING_REBOOT_ENABLED` ist ab Werk aus. Der Eintrag behauptete
    etwas, das nicht geschah, und zwar in genau dem Protokoll, aus dem der
    Nachweis fuer Gate G7 gelesen wird.
    """

    def setUp(self):
        os.environ['SELF_HEALING_ENABLED'] = 'true'
        mock_docker.from_env.return_value = MagicMock()
        mock_psycopg2.pool.ThreadedConnectionPool.return_value = MagicMock()
        self.engine = SelfHealingEngine()
        self.engine.log_event = MagicMock()
        self.engine.save_reboot_state = MagicMock(return_value=1)
        self.engine._pause_active_jobs_for_reboot = MagicMock()
        self.engine.perform_reboot_safety_checks = MagicMock(return_value=True)

    def _typen(self):
        return [c.args[0] for c in self.engine.log_event.call_args_list]

    def test_ausgeschalteter_neustart_wird_nicht_als_ausgefuehrt_gebucht(self):
        with patch('category_handlers.REBOOT_ENABLED', False):
            self.engine.handle_category_d_reboot('Testgrund')
        typen = self._typen()
        self.assertIn('system_reboot_unterdrueckt', typen)
        self.assertNotIn('system_reboot', typen)
        # und zwar ausdruecklich NICHT als Erfolg
        eintrag = [c for c in self.engine.log_event.call_args_list
                   if c.args[0] == 'system_reboot_unterdrueckt'][0]
        self.assertIs(eintrag.args[5], False)

    def test_gescheiterte_sicherheitspruefung_steht_im_protokoll(self):
        self.engine.perform_reboot_safety_checks = MagicMock(return_value=False)
        with patch('category_handlers.REBOOT_ENABLED', True):
            self.engine.handle_category_d_reboot('Testgrund')
        self.assertIn('system_reboot_abgebrochen', self._typen())
        self.engine.save_reboot_state.assert_not_called()

    def test_eingeschalteter_neustart_wird_gebucht_und_ausgefuehrt(self):
        with patch('category_handlers.REBOOT_ENABLED', True), \
             patch('category_handlers.time.sleep'), \
             patch('category_handlers.subprocess.run') as lauf:
            self.engine.handle_category_d_reboot('Testgrund')
        self.assertIn('system_reboot', self._typen())
        lauf.assert_called_once()


class AppRestTests(unittest.TestCase):
    """`ist_app_ohne_stand` (Phase C3): welchen Container die Selbstheilung
    liegen laesst.

    Bis C3 hiess die Frage "ist das eine absichtlich gestoppte Store-App" und
    las `app_installations`. Die Tabelle ist mit dem alten AppStore gefallen;
    was bleibt, ist die Gegenrichtung: ein App-Container ohne Zeile in
    `app_staende` ist ein Rest und darf nicht wiederbelebt werden.
    """

    def setUp(self):
        self.mock_client = MagicMock()
        mock_docker.from_env.return_value = self.mock_client
        self.mock_db_pool = MagicMock()
        mock_psycopg2.pool.ThreadedConnectionPool.return_value = self.mock_db_pool
        self.engine = SelfHealingEngine()

    def test_plattformdienst_geht_unveraendert_durch(self):
        # Ohne diesen Zweig wuerde jede Datenbankabfrage fuer jeden Container
        # laufen, und `dashboard-backend` waere ploetzlich eine App.
        self.engine.execute_query = MagicMock()
        self.assertFalse(self.engine.ist_app_ohne_stand('dashboard-backend'))
        self.engine.execute_query.assert_not_called()

    def test_app_mit_stand_soll_laufen(self):
        self.engine.execute_query = MagicMock(return_value=(1,))
        self.assertFalse(self.engine.ist_app_ohne_stand('arasul-app-urlaub-live'))
        self.assertEqual(
            self.engine.execute_query.call_args.args[1], ('urlaub', 'live')
        )

    def test_app_ohne_stand_ist_ein_rest(self):
        self.engine.execute_query = MagicMock(return_value=None)
        self.assertTrue(self.engine.ist_app_ohne_stand('arasul-app-urlaub-test'))

    def test_bindestrich_in_der_kennung_wird_nicht_zum_stand(self):
        self.engine.execute_query = MagicMock(return_value=(1,))
        self.assertFalse(self.engine.ist_app_ohne_stand('arasul-app-urlaubs-antrag-live'))
        self.assertEqual(
            self.engine.execute_query.call_args.args[1], ('urlaubs-antrag', 'live')
        )

    def test_name_ohne_erkennbaren_stand_ist_ein_rest(self):
        self.engine.execute_query = MagicMock()
        self.assertTrue(self.engine.ist_app_ohne_stand('arasul-app-urlaub'))
        self.engine.execute_query.assert_not_called()

    def test_stumme_datenbank_laesst_die_app_heilen(self):
        # Fail-safe in die heilende Richtung: eine Datenbank, die nicht
        # antwortet, darf keine laufende App als Rest einstufen.
        self.engine.execute_query = MagicMock(side_effect=RuntimeError('keine Verbindung'))
        self.assertFalse(self.engine.ist_app_ohne_stand('arasul-app-urlaub-live'))


if __name__ == '__main__':
    unittest.main()
