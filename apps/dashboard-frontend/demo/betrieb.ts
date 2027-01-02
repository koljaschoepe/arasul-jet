/**
 * Der Betrieb des Geräts in der Demo (J55, M7): was der Administrator in der
 * Verwaltung unter System, Modelle, Daten, Gerät, Läufe und Firmenordner
 * sieht. Erfundene, ruhige Zahlen eines gesunden Geräts, in den Formen des
 * Backends; nur lesen, geschrieben wird hier nichts.
 */
import { jetzt, ok } from './antwortform';
import type { Anfrage, Antwort } from './antworten';
import type { DemoZustand, Sprache } from './daten';
import { benutzername } from './verwaltung';

const GB = 1024 ** 3;

const MODELLE = [
  { id: 'qwen3:27b-q4_K_M', name: 'Qwen3 27B', gb: 17.4, bild: false, kontext: 40960, std: true },
  { id: 'gemma4:26b', name: 'Gemma 4 26B', gb: 16.1, bild: true, kontext: 131072, std: false },
  { id: 'gemma4:e4b', name: 'Gemma 4 E4B', gb: 9.6, bild: true, kontext: 131072, std: false },
  {
    id: 'nomic-embed-text',
    name: 'Nomic Embed Text',
    gb: 0.3,
    bild: false,
    kontext: 8192,
    std: false,
  },
];

function ordner(z: DemoZustand, sprache: Sprache) {
  const en = sprache === 'en';
  const feste = [
    ['firma', en ? 'Company' : 'Firma', 'geteilt'],
    ['vertrieb', en ? 'Sales' : 'Vertrieb', 'geteilt'],
    ['produktion', en ? 'Production' : 'Produktion', 'geteilt'],
    ['verwaltung', en ? 'Administration' : 'Verwaltung', 'geteilt'],
  ] as const;
  return [
    {
      id: 1,
      kennung: 'wurzel',
      name: en ? 'Company folder' : 'Firmenordner',
      ebene: 0,
      eltern_id: null,
      eltern_kennung: null,
      art: 'wurzel',
      raum_id: null,
      pfad: '/firmenordner',
      angelegt_am: '2026-01-12T08:00:00.000Z',
      rechte_anzahl: 0,
    },
    ...feste.map(([kennung, name, art], i) => ({
      id: i + 2,
      kennung,
      name,
      ebene: 1,
      eltern_id: 1,
      eltern_kennung: 'wurzel',
      art,
      raum_id: null,
      pfad: `/firmenordner/${kennung}`,
      angelegt_am: '2026-01-12T08:00:00.000Z',
      rechte_anzahl: z.konten.length > 4 ? 6 : 1,
    })),
  ];
}

/** Antwort für einen lesenden Weg des Betriebs, oder `null`, wenn er nicht hierher gehört. */
export function betriebApi(a: Anfrage, z: DemoZustand, sprache: Sprache): Antwort | null {
  if (a.methode !== 'GET') return null;
  switch (a.pfad) {
    case '/api/ops/overview':
      return ok(
        {
          status: 'OK',
          warnings: [],
          criticals: [],
          metrics: { cpu_percent: 14, ram_percent: 58, disk_percent: 31 },
        },
        200
      );
    case '/api/ops/hilfe-export':
      return ok({
        dateiname: 'arasul-hilfe-demo.txt',
        text: 'Arasul: Export für die Hilfe\n\n== Gerät ==\nTyp: NVIDIA Jetson AGX Orin 64 GB, 12 Kerne, 61 GB Arbeitsspeicher\n\n== Dienste ==\npostgres-db: läuft, gesund, Neustarts 0\n',
        enthaelt: ['Fassung, Gerätetyp, Speicher, Auslastung und Temperatur'],
        enthaeltNicht: ['Namen, E-Mail-Adressen und Anmeldenamen von Personen'],
      });
    case '/api/kit-schluessel':
      return ok([
        {
          id: 1,
          praefix: 'aras_4d19c07',
          name: 'Ara-Kit von Miriam',
          bereiche: ['app:deploy'],
          fuer_kit: true,
          herkunft: 'verwaltung',
          konto: 'm.kerschner',
          angelegt_am: '2026-10-05T08:12:00.000Z',
          zuletzt_benutzt_am: jetzt(),
          laeuft_ab_am: null,
        },
      ]);
    case '/api/system/info':
      return {
        status: 200,
        json: {
          version: '0.8.17',
          hostname: 'kerschner-arasul',
          jetpack_version: '6.2.1',
          uptime_seconds: 1_036_800,
          build_hash: 'demo',
        },
      };
    case '/api/system/network':
      return { status: 200, json: { mdns: 'kerschner-arasul.local' } };
    case '/api/tailscale/status':
      return {
        status: 200,
        json: {
          installed: true,
          running: true,
          connected: true,
          ip: '100.64.0.12',
          hostname: 'kerschner-arasul',
          dnsName: 'kerschner-arasul.tail1a2b3.ts.net',
          tailnet: 'kerschner-metallbau',
          version: '1.78.1',
          peers: [],
        },
      };
    case '/api/license/info':
      return {
        status: 200,
        json: {
          // Das Abo (J63): Firma, Laufzeit, unbegrenzt Apps und Nutzer.
          valid: true,
          art: 'abo',
          tier: 'professional',
          nurLesen: false,
          customer: 'Kerschner Metallbau GmbH',
          issuedAt: '2026-12-01T00:00:00.000Z',
          expiresAt: '2027-11-30T23:59:59.000Z',
          daysRemaining: 365,
          hardwareFingerprint: 'demo-3f9a-7c21-b8d4',
          nutzung: {
            stufe: 'professional',
            konten: { belegt: z.konten.filter(k => k.aktiv).length, grenze: -1 },
            apps: { belegt: z.apps.length, grenze: -1 },
          },
        },
      };
    case '/api/update/fassung':
      return ok({
        fassung: { version: '0.8.17', nummer: '0.8.17' },
        einspielenMoeglich: false,
        einspielenGrund: null,
        laeuft: false,
        lauf: null,
        zurueckMoeglich: false,
        vorige: null,
      });
    case '/api/update/fassung/neueste':
      return ok(null);
    case '/api/update/fassung/nachts':
      return ok({
        aktiv: false,
        fenster: {
          von: '02:00',
          bis: '04:00',
          zeitzone: 'Europe/Berlin',
          beginn: jetzt(),
          ende: jetzt(),
          laeuftGerade: false,
          laufendBis: null,
        },
        letzter: null,
        hinweis: null,
      });
    case '/api/models/memory-budget':
      return {
        status: 200,
        json: {
          totalBudgetMb: 49152,
          usedMb: 17800,
          availableMb: 31352,
          safetyBufferMb: 4096,
          loadedModels: [],
          installedModel: { id: MODELLE[0]!.id, name: MODELLE[0]!.name },
          installedCount: MODELLE.length,
        },
      };
    case '/api/models/catalog':
      return {
        status: 200,
        json: {
          models: MODELLE.map(m => ({
            id: m.id,
            name: m.name,
            description: m.name,
            size_bytes: Math.round(m.gb * GB),
            ram_required_gb: Math.ceil(m.gb * 1.2),
            category: 'llm',
            install_status: 'available',
            capabilities: m.bild ? ['text', 'vision'] : ['text'],
          })),
        },
      };
    case '/api/ki-zugang':
      return {
        status: 200,
        json: { data: { zugang: null, lokale_ki: true, wird_benutzt: false } },
      };
    case '/api/models/verwaltung':
      return {
        status: 200,
        json: {
          standard: MODELLE[0]!.id,
          modelle: MODELLE.map(m => ({
            id: m.id,
            name: m.name,
            groesse_bytes: Math.round(m.gb * GB),
            faehigkeiten: {
              text: true,
              bild: m.bild,
              werkzeuge: !m.id.startsWith('nomic'),
              kontext: m.kontext,
            },
            warm: m.std,
            ist_standard: m.std,
            ungemessen: false,
            flows: [],
            sperre: m.std
              ? sprache === 'en'
                ? 'This is the standard model.'
                : 'Das ist das Standardmodell.'
              : null,
          })),
          liste: [],
        },
      };
    case '/api/laeufe':
      return { status: 200, json: { data: [], gesamt: 0, timestamp: jetzt() } };
    case '/api/firmenordner/ordner':
      return {
        status: 200,
        json: {
          data: ordner(z, sprache),
          zustand: {
            an: true,
            erreichbar: true,
            grund: null,
            adresse: 'https://kerschner-arasul.local:8443',
            ordner: 5,
            am_geraet: 0,
            nutzer: z.konten.length,
            nutzer_offen: 0,
            rechte: 24,
            rechte_offen: 0,
            wurzel: '/firmenordner',
          },
          timestamp: jetzt(),
        },
      };
    case '/api/firmenordner/rechte':
      return {
        status: 200,
        json: {
          data: z.konten.slice(0, 6).flatMap(k =>
            ['firma', 'vertrieb'].map((kennung, i) => ({
              ordner_id: i + 2,
              user_id: k.id,
              recht: k.verwaltung ? 'schreiben' : 'lesen',
              erteilt_am: '2026-01-12T08:00:00.000Z',
              abgleich_offen: null,
              ordner_kennung: kennung,
              ebene: 1,
              art: 'geteilt',
              eltern_kennung: 'wurzel',
              username: benutzername(k.vorname ?? '', k.nachname ?? '') || String(k.id),
            }))
          ),
          timestamp: jetzt(),
        },
      };
    case '/api/firmenordner/platz':
      return {
        status: 200,
        json: {
          data: { platte: { frei: 900 * GB }, vorgabe: 50 * GB, erreichbar: true, ordner: [] },
          timestamp: jetzt(),
        },
      };
    case '/api/backup/status':
      return ok({
        sichertWirklich: true,
        letzteSicherung: {
          status: 'ok',
          zeitpunkt: new Date(Date.now() - 5 * 3_600_000).toISOString(),
          alterStunden: 5,
          veraltet: false,
          verschluesselt: true,
          groesse: '3,2 GB',
        },
        ausserhalb: {
          vorhanden: true,
          zeitpunkt: new Date(Date.now() - 5 * 3_600_000).toISOString(),
          bytes: 3_400_000_000,
          dateien: 1840,
          ziel: 'USB-Datenträger',
          letzterVersuch: new Date(Date.now() - 5 * 3_600_000).toISOString(),
        },
        wiederherstellungstest: {
          status: 'ok',
          zeitpunkt: new Date(Date.now() - 3 * 86_400_000).toISOString(),
          tabellen: 41,
        },
        letzteWiederherstellung: null,
        laeuftGerade: null,
      });
    case '/api/backup/sicherungen':
    case '/api/backup/staende':
      return ok([]);
    case '/api/gdpr/ziele':
      return ok({ ziele: [] });
    case '/api/gdpr/categories':
      return ok([]);
    case '/api/ausgang':
      return ok({ apps: [], plattform: { genutzt: [] } });
    default:
      return null;
  }
}
