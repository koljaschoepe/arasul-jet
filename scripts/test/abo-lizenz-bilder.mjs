/**
 * Die Seite Lizenz mit dem Abo im Browser, am Gerät (Auftrag abo-lizenzdatei,
 * J63, 30.11.2026). Drei Zustände, drei Breiten, hell und dunkel:
 *
 *   abo        Abo gültig: Stufe „Abo“, Firma, gültig bis, Laufzeit ab
 *   nachfrist  abgelaufen, in der Nachfrist: Hinweis mit dem Tag „nur lesen ab“
 *   nurlesen   Nachfrist vorbei: Hinweis „Nur lesen“ mit Grund
 *   dialog     Einspielen mit „Datei wählen“
 *
 * Die Oberfläche ist die echte am Gerät. Die Antwort von
 * `GET /api/license/info` wird im Browser ersetzt (aus der echten Antwort, mit
 * Fingerabdruck und Nutzung des Geräts), damit die Lizenz am Gerät nicht
 * angefasst wird; dass das Gerät diese Antworten wirklich gibt, misst
 * `abo-lizenz-abnahme.sh`. Das Theme von probe-admin wird gesetzt und am
 * Ende zurückgestellt.
 *
 * Aufruf:
 *   ARASUL_URL=https://100.121.244.80 ARASUL_PLAYWRIGHT=<checkout mit playwright> \
 *   ARASUL_ADMIN_PW="$(geheim get 'Arasul Jet Dashboard, probe-admin (Orin)')" \
 *   ARASUL_AUSBLENDEN=<app-id,…> node scripts/test/abo-lizenz-bilder.mjs
 *
 * Rückgabe 0, wenn jede Prüfung grün war, sonst 1.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

async function ladePlaywright() {
  try {
    return await import('playwright');
  } catch {
    const ort = process.env.ARASUL_PLAYWRIGHT;
    if (!ort) {
      console.log(
        'ROT    playwright fehlt: ARASUL_PLAYWRIGHT=<Ordner mit node_modules/playwright>.'
      );
      process.exit(1);
    }
    return createRequire(path.join(ort, 'x.js'))('playwright');
  }
}
const { chromium, request } = await ladePlaywright();

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const URL = process.env.ARASUL_URL || 'https://100.121.244.80';
const ZIEL =
  process.env.ARASUL_BILDER || path.join(WURZEL, 'docs/plans/audits/2026-11-30-abo-lizenzdatei');
const BENUTZER = 'probe-admin';
const PASSWORT = process.env.ARASUL_ADMIN_PW || '';
const AUSBLENDEN = (process.env.ARASUL_AUSBLENDEN || '').split(',').filter(Boolean);

const ANSICHTEN = [
  { name: '1920', viewport: { width: 1920, height: 1080 } },
  { name: '1440', viewport: { width: 1440, height: 900 } },
  { name: '390', viewport: { width: 390, height: 844 }, mobil: true },
];

let rot = 0;
const pruefe = (was, ok, detail = '') => {
  if (!ok) rot += 1;
  console.log(`${ok ? 'gruen' : 'ROT  '}  ${was}${detail ? `  (${detail})` : ''}`);
  return ok;
};

if (!PASSWORT) {
  console.log('ROT    ARASUL_ADMIN_PW fehlt (zur Laufzeit aus Bitwarden).');
  process.exit(1);
}
fs.mkdirSync(ZIEL, { recursive: true });

const api = await request.newContext({ baseURL: URL, ignoreHTTPSErrors: true });
const login = await api.post('/api/auth/login', {
  data: { username: BENUTZER, password: PASSWORT },
});
if (!pruefe('Anmeldung probe-admin', login.ok(), `HTTP ${login.status()}`)) process.exit(1);
async function kopf() {
  const csrf = (await api.storageState()).cookies.find(c => c.name === 'arasul_csrf')?.value || '';
  return { 'X-CSRF-Token': csrf };
}
const me = await (await api.get('/api/auth/me')).json().catch(() => ({}));
const themeVorher = me?.user?.theme || 'light';
const echt = await (await api.get('/api/license/info')).json();

const tag = n => new Date(Date.now() + n * 86400_000);
const isoTag = (d, ende = false) =>
  `${d.toISOString().slice(0, 10)}T${ende ? '23:59:59.000' : '00:00:00.000'}Z`;
const unbegrenzt = {
  ...echt.nutzung,
  stufe: 'professional',
  konten: { ...echt.nutzung.konten, grenze: -1 },
  apps: { ...echt.nutzung.apps, grenze: -1 },
};
const ABO = {
  ...echt,
  valid: true,
  art: 'abo',
  tier: 'professional',
  graceMode: false,
  nurLesen: false,
  error: undefined,
  warning: undefined,
  customer: 'Kerschner Metallbau GmbH',
  issuedAt: isoTag(tag(-2)),
  expiresAt: isoTag(tag(363), true),
  daysRemaining: 363,
  features: { maxUsers: -1, maxApps: -1, externalApi: true, customModels: true, priority: 1 },
  nutzung: unbegrenzt,
};
const deTag = d =>
  `${String(d.getUTCDate()).padStart(2, '0')}.${String(d.getUTCMonth() + 1).padStart(2, '0')}.${d.getUTCFullYear()}`;
const ZUSTAENDE = {
  abo: ABO,
  nachfrist: {
    ...ABO,
    graceMode: true,
    issuedAt: isoTag(tag(-370)),
    expiresAt: isoTag(tag(-5), true),
    nachfristBis: isoTag(tag(25), true),
    daysRemaining: -5,
    warning: `Die Lizenz ist am ${deTag(tag(-5))} abgelaufen. Bis ${deTag(tag(25))} arbeitet das Gerät weiter, danach steht es nur zum Lesen bereit`,
  },
  nurlesen: {
    ...ABO,
    valid: false,
    tier: 'community',
    nurLesen: true,
    abgelaufen: true,
    issuedAt: isoTag(tag(-396)),
    expiresAt: isoTag(tag(-31), true),
    error: `Die Lizenz ist am ${deTag(tag(-31))} abgelaufen, die Nachfrist endete am ${deTag(tag(-1))}. Das Gerät steht nur zum Lesen bereit: Daten ansehen und exportieren geht, anlegen und ändern erst mit einer neuen Lizenz.`,
    features: { maxUsers: 3, maxApps: 3, externalApi: false, customModels: false, priority: 0 },
    // So nennt das Gerät die Nutzung dann wirklich: Grenzen der Stufe community.
    nutzung: {
      stufe: 'community',
      konten: { belegt: echt.nutzung.konten.belegt, grenze: 3 },
      apps: { belegt: echt.nutzung.apps.belegt, grenze: 3 },
    },
  },
};

async function blendeAus(seite) {
  if (AUSBLENDEN.length === 0) return;
  const regeln = AUSBLENDEN.map(
    id =>
      `[data-testid="leiste-app-${id}"], [data-testid="palette-app-${id}"], ` +
      `[data-testid^="uebersicht-app-${id}"], [data-app-id="${id}"]`
  ).join(', ');
  await seite.addStyleTag({ content: `${regeln} { display: none !important; }` });
}

const ueberlauf = seite =>
  seite.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

const browser = await chromium.launch({ headless: true });
try {
  for (const theme of ['light', 'dark']) {
    const r = await api.put('/api/darstellung', { headers: await kopf(), data: { theme } });
    pruefe(`Theme auf ${theme}`, r.ok(), `HTTP ${r.status()}`);
    const hd = theme === 'light' ? 'hell' : 'dunkel';
    for (const ansicht of ANSICHTEN) {
      for (const [name, antwort] of Object.entries(ZUSTAENDE)) {
        const kontext = await browser.newContext({
          ignoreHTTPSErrors: true,
          viewport: ansicht.viewport,
          deviceScaleFactor: ansicht.mobil ? 2 : 1,
          isMobile: Boolean(ansicht.mobil),
          hasTouch: Boolean(ansicht.mobil),
          storageState: await api.storageState(),
        });
        const seite = await kontext.newPage();
        await seite.route('**/api/license/info', route =>
          route.fulfill({ json: { ...antwort, timestamp: new Date().toISOString() } })
        );
        await seite.goto(`${URL}/workspace/verwaltung/geraet/lizenz`, {
          waitUntil: 'domcontentloaded',
        });
        await seite.getByTestId('lizenz-stufe').waitFor({ timeout: 30000 });
        await seite.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
        await blendeAus(seite);
        // Der Abschnitt beginnt unter der schwebenden Glasleiste, nicht dahinter.
        await seite.evaluate(() => {
          const el = document
            .querySelector('[data-abschnitt="lizenz"]')
            ?.closest('section, fieldset, div');
          const ziel = el?.parentElement ?? el;
          if (ziel) {
            ziel.style.scrollMarginTop = '96px';
            ziel.scrollIntoView({ block: 'start' });
          }
        });
        await seite.waitForTimeout(400);
        const datei = `lizenz-${name}-${hd}-${ansicht.name}.png`;
        await seite.screenshot({ path: path.join(ZIEL, datei) });
        const weit = await ueberlauf(seite);
        pruefe(`${datei}: kein waagrechter Überlauf`, weit <= 0, `${weit} px`);
        const stufe = (await seite.getByTestId('lizenz-stufe').innerText()).trim();
        const bis = (await seite.getByTestId('lizenz-bis').innerText()).trim();
        pruefe(
          `${datei}: Stufe Abo, gültig bis ${deTag(new Date(antwort.expiresAt))}`,
          stufe === 'Abo' &&
            bis === new Date(antwort.expiresAt).toLocaleDateString('de-DE', { timeZone: 'UTC' }),
          `${stufe}, ${bis}`
        );
        if (name === 'nachfrist') {
          pruefe(
            `${datei}: Hinweis der Nachfrist`,
            await seite.getByTestId('lizenz-nachfrist').isVisible()
          );
        }
        if (name === 'nurlesen') {
          pruefe(
            `${datei}: Hinweis „Nur lesen“`,
            await seite.getByTestId('lizenz-nur-lesen').isVisible()
          );
          const konten = (await seite.getByTestId('lizenz-konten').innerText()).trim();
          pruefe(`${datei}: Personen ohne Grenze der Stufe community`, !/von/.test(konten), konten);
        }
        if (name === 'abo') {
          await seite.getByTestId('lizenz-einspielen-oeffnen').click();
          await seite.getByTestId('lizenz-datei-waehlen').waitFor({ timeout: 10000 });
          await seite.waitForTimeout(400);
          const dialogDatei = `lizenz-dialog-${hd}-${ansicht.name}.png`;
          await seite.screenshot({ path: path.join(ZIEL, dialogDatei) });
          const knopf = await seite.getByTestId('lizenz-datei-waehlen').boundingBox();
          pruefe(
            `${dialogDatei}: „Datei wählen“ sichtbar${ansicht.mobil ? ', Trefferfläche 44 px' : ''}`,
            Boolean(knopf) && (!ansicht.mobil || knopf.height >= 44),
            knopf ? `${Math.round(knopf.width)}x${Math.round(knopf.height)}` : 'fehlt'
          );
        }
        await kontext.close();
      }
    }
  }
} finally {
  await browser.close();
  const r = await api.put('/api/darstellung', {
    headers: await kopf(),
    data: { theme: themeVorher },
  });
  pruefe(`Theme wieder ${themeVorher}`, r.ok(), `HTTP ${r.status()}`);
  await api.post('/api/auth/logout', { headers: await kopf() }).catch(() => {});
}

console.log(rot === 0 ? '\nalle gruen' : `\n${rot} rot`);
process.exit(rot === 0 ? 0 : 1);
