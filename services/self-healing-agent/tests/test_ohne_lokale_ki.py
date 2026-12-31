"""
Ohne lokale KI ist ein fehlender `llm-service` kein Ausfall (J66).

Gemessen wird, was auf einem Server ohne Grafikkarte zaehlt: kein Griff nach
einem Container, den es dort nicht gibt, keine Wiederherstellungsaktion bei
voller Last, eine bestandene Pruefung nach dem Neustart -- und mit lokaler KI
alles wie vorher.
"""

import os
import sys
import unittest
from unittest.mock import MagicMock, patch

for modul in ('psycopg2', 'psycopg2.pool', 'psycopg2.extensions', 'docker',
              'requests', 'psutil', 'structured_logging', 'gpu_recovery'):
    sys.modules.setdefault(modul, MagicMock())

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import category_handlers  # noqa: E402
import config  # noqa: E402
import healing_engine  # noqa: E402
import post_reboot_validation  # noqa: E402
import recovery_actions  # noqa: E402


class DerSchalter(unittest.TestCase):
    def test_profil_entscheidet(self):
        self.assertTrue(config.lokale_ki_an('lokale-ki'))
        self.assertTrue(config.lokale_ki_an('firmenordner, lokale-ki,terminal'))
        self.assertTrue(config.lokale_ki_an('*'))
        self.assertFalse(config.lokale_ki_an(''))
        self.assertFalse(config.lokale_ki_an('firmenordner,terminal'))
        self.assertFalse(config.lokale_ki_an('nicht-lokale-ki'))

    def test_ohne_compose_gilt_der_volle_umfang(self):
        with patch.dict(os.environ):
            os.environ.pop('COMPOSE_PROFILES', None)
            self.assertTrue(config.lokale_ki_an())


class Ueberlast(unittest.TestCase):
    def setUp(self):
        with patch.object(healing_engine.SelfHealingEngine, 'connect_db'):
            self.engine = healing_engine.SelfHealingEngine()
        self.engine.docker_client = MagicMock()
        self.engine.log_event = MagicMock()
        self.engine.record_recovery_action = MagicMock()
        self.engine.entlade_modelle = MagicMock(
            return_value={'erfolg': True, 'entladen': ['m'], 'meldung': ''})
        self.engine._ollama_responsive = MagicMock(return_value=False)

    ALLES_VOLL = {'cpu': 99, 'ram': 97, 'gpu': 99, 'temperature': 95}

    def test_ohne_ki_meldet_und_greift_nicht_ein(self):
        with patch.object(category_handlers, 'LOKALE_KI', False):
            for _ in range(5):
                self.engine.handle_category_b_overload(self.ALLES_VOLL)
        self.engine.record_recovery_action.assert_not_called()
        self.engine.entlade_modelle.assert_not_called()
        self.engine.docker_client.containers.get.assert_not_called()
        arten = [a.args[0] for a in self.engine.log_event.call_args_list]
        self.assertEqual(sorted(arten), ['ram_overload', 'thermal_warning'])

    def test_ohne_ki_ist_volle_rechenlast_keine_meldung(self):
        with patch.object(category_handlers, 'LOKALE_KI', False):
            for _ in range(5):
                self.engine.handle_category_b_overload(
                    {'cpu': 100, 'ram': 50, 'gpu': 0, 'temperature': 60})
        self.engine.log_event.assert_not_called()

    def test_mit_ki_wie_vorher(self):
        with patch.object(category_handlers, 'LOKALE_KI', True):
            self.engine.handle_category_b_overload(self.ALLES_VOLL)
        self.engine.entlade_modelle.assert_called()
        self.engine.record_recovery_action.assert_called()

    def test_gpu_fehler_ohne_ki_ohne_folgen(self):
        self.engine.gpu_recovery = MagicMock()
        self.engine.gpu_recovery.detect_gpu_error.return_value = (True, 'gpu_hang', 'x')
        with patch.object(healing_engine, 'LOKALE_KI', False):
            self.engine.handle_gpu_errors()
        self.engine.gpu_recovery.execute_recovery.assert_not_called()

    def test_harter_neustart_gelingt_ohne_llm_service(self):
        """Fehlte der Dienst nur im Geraet und nicht in der Liste, scheiterte
        jeder harte Neustart -- und danach ging es weiter bis zum Reboot."""
        def holen(name):
            if name == 'llm-service':
                raise RuntimeError('No such container: llm-service')
            return MagicMock()
        self.engine.docker_client.containers.get.side_effect = holen
        ohne = ['dashboard-backend', 'dashboard-frontend']
        with patch.object(recovery_actions, 'APPLICATION_SERVICES', ohne), \
                patch.object(recovery_actions.time, 'sleep'):
            self.assertTrue(self.engine.hard_restart_application_services())


class NachDemNeustart(unittest.TestCase):
    KERN = ('postgres-db', 'metrics-collector', 'dashboard-backend')

    def pruefe(self, lokale_ki, kritisch):
        dienste = {n: {'status': 'running', 'health': 'healthy', 'running': True}
                   for n in self.KERN}
        m = post_reboot_validation
        with patch.object(m, 'LOKALE_KI', lokale_ki), \
                patch.object(m, 'CRITICAL_SERVICES', list(kritisch)), \
                patch.object(m, 'check_service_health', return_value=dienste), \
                patch.object(m, 'connect_db', return_value=MagicMock()), \
                patch.object(m, 'get_current_metrics', return_value={'cpu': 1}), \
                patch.object(m.psutil, 'disk_usage', return_value=MagicMock(percent=20.0)):
            return m.validate_post_reboot_state()

    def test_ohne_ki_bestanden(self):
        bestanden, text = self.pruefe(False, self.KERN)
        self.assertTrue(bestanden, text)
        self.assertNotIn('llm-service', text)

    def test_mit_ki_faellt_der_fehlende_dienst_auf(self):
        bestanden, text = self.pruefe(True, self.KERN + ('llm-service',))
        self.assertFalse(bestanden)
        self.assertIn('llm-service nicht gefunden', text)


if __name__ == '__main__':
    unittest.main()
