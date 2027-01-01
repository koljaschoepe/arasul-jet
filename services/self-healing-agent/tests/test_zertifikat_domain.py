"""
Eigene Domain (J71): die Selbstheilung meldet ein oeffentliches Zertifikat, das
fehlt oder nicht erneuert wird, und schweigt ohne Domain.
"""

import os
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import MagicMock, patch

for modul in ('psycopg2', 'psycopg2.pool', 'psycopg2.extensions', 'docker',
              'requests', 'psutil', 'structured_logging', 'gpu_recovery'):
    sys.modules.setdefault(modul, MagicMock())

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import healing_engine  # noqa: E402


def zertifikat(tage):
    with tempfile.TemporaryDirectory() as ordner:
        return subprocess.run(
            ['openssl', 'req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', str(tage),
             '-keyout', os.path.join(ordner, 'k'), '-subj', '/CN=probe', '-outform', 'DER'],
            capture_output=True, check=True).stdout


class DomainZertifikat(unittest.TestCase):
    def setUp(self):
        with patch.object(healing_engine.SelfHealingEngine, 'connect_db'):
            self.engine = healing_engine.SelfHealingEngine()
        self.engine.log_event = MagicMock()

    def pruefe(self, domain, fuer_domain, geraet=b'geraet', male=1):
        self.engine._domain_zertifikat = MagicMock(
            side_effect=lambda name: fuer_domain if name else geraet)
        with patch.dict(os.environ, {'ARASUL_DOMAIN': domain}):
            for _ in range(male):
                self.engine.check_domain_cert()
        return self.engine.log_event.call_args_list

    def test_ohne_domain_keine_verbindung(self):
        self.assertEqual(self.pruefe('', b'x'), [])
        self.engine._domain_zertifikat.assert_not_called()

    def test_lange_gueltig_schweigt(self):
        self.assertEqual(self.pruefe('arasul.example.org', zertifikat(60)), [])

    def test_nicht_erneuert_warnt_einmal_am_tag(self):
        rufe = self.pruefe('arasul.example.org', zertifikat(10), male=3)
        self.assertEqual(len(rufe), 1)
        self.assertEqual(rufe[0].args[1], 'WARNING')
        self.assertIn('arasul.example.org', rufe[0].args[2])

    def test_kurz_vor_dem_ablauf_ist_es_ernst(self):
        self.assertEqual(self.pruefe('arasul.example.org', zertifikat(3))[0].args[1], 'CRITICAL')

    def test_nur_das_geraetezertifikat(self):
        rufe = self.pruefe('arasul.example.org', b'geraet')
        self.assertIn('kein öffentliches Zertifikat', rufe[0].args[2])


if __name__ == '__main__':
    unittest.main()
