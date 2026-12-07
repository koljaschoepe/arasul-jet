/**
 * Abnahme J65, der Teil im Browser: die Freigabe in „Für Sie“ am Gerät.
 *
 * Aufgerufen von `scripts/test/ausgang-begruendung-abnahme.sh`, das die Probe-App
 * einspielt, einen Lauf anhält und die Nummern der Freigaben übergibt:
 *
 *   ARASUL_URL, ARASUL_A, ARASUL_A_PASSWORT   wer entscheidet (Probekonto, nie admin)
 *   ARASUL_WEICHE        Nummer der Anfrage mit zwei Ausgängen ohne Nein
 *   ARASUL_AUSGANG       Kennung, die gewählt wird (labor)
 *   ARASUL_BEGRUENDUNG   der Text, der mitgegeben wird
 *   ARASUL_JANEIN        Nummer einer Ja/Nein-Anfrage (nur ansehen, nicht entscheiden)
 *
 * Geprüft wird, was die Oberfläche zeigt: die Weiche trägt je Ausgang einen
 * Knopf und ein Feld für die Begründung, aber KEINEN Knopf „Ablehnen“; die
 * Ja/Nein-Freigabe trägt ihn weiter. Dann wählt es über die Oberfläche den
 * Ausgang mit Begründung. Rückgabe 0, wenn alles grün war.
 *
 * Playwright: im Wurzelordner `npm i --no-save playwright`, sonst
 * `ARASUL_PLAYWRIGHT=<Ordner mit node_modules/playwright>`.
 */
import { createRequire } from 'node:module';
import path from 'node:path';

async function ladePlaywright() {
  try {
    return await import('playwright');
  } catch {
    const ort = process.env.ARASUL_PLAYWRIGHT;
    if (!ort) {
      console.log(
        'ROT    playwright fehlt: ARASUL_PLAYWRIGHT=<Ordner mit node_modules/playwright> setzen.'
      );
      process.exit(1);
    }
    return createRequire(path.join(ort, 'x.js'))('playwright');
  }
}
const { chromium } = await ladePlaywright();

const URL = process.env.ARASUL_URL || 'https://localhost:8443';
const A = process.env.ARASUL_A || '';
const A_PASS = process.env.ARASUL_A_PASSWORT || '';
const WEICHE = process.env.ARASUL_WEICHE || '';
const JANEIN = process.env.ARASUL_JANEIN || '';
const AUSGANG = process.env.ARASUL_AUSGANG || 'labor';
const GRUND = process.env.ARASUL_BEGRUENDUNG || 'Abnahme J65';

if (!A || !A_PASS || !WEICHE) {
  console.log(
    'ROT    ARASUL_A, ARASUL_A_PASSWORT und ARASUL_WEICHE fehlen -- der Aufrufer setzt sie.'
  );
  process.exit(1);
}
if (A === 'admin') {
  console.log('Nie das Konto admin: das ist ein echtes Konto. Ein Probekonto nehmen.');
  process.exit(1);
}

let rot = 0;
const pruefe = (was, ok, detail = '') => {
  if (!ok) rot += 1;
  console.log(`${ok ? 'gruen' : 'ROT  '}  ${was}${detail ? `  (${detail})` : ''}`);
};

const browser = await chromium.launch({
  headless: true,
  ...(process.env.ARASUL_CHROMIUM ? { executablePath: process.env.ARASUL_CHROMIUM } : {}),
});
try {
  const ctx = await browser.newContext({
    ignoreHTTPSErrors: true,
    viewport: { width: 1440, height: 900 },
  });
  const r = await ctx.request.post(`${URL}/api/auth/login`, {
    data: { username: A, password: A_PASS },
  });
  pruefe(`${A} meldet sich an`, r.status() === 200, `HTTP ${r.status()}`);
  const page = await ctx.newPage();
  page.on('pageerror', e => console.log(`  seitenfehler: ${e.message}`));
  const liste = async () => {
    await page.goto(`${URL}/workspace`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page
      .getByTestId('offene-freigaben')
      .waitFor({ timeout: 30000 })
      .catch(() => {});
    await page.waitForTimeout(800);
  };
  // Auf der Startseite steht die Karte; die Knöpfe der Entscheidung stehen in der
  // Einzelansicht, die der Titel öffnet.
  const oeffne = async id => {
    const knopf = page.getByTestId(`freigabe-${id}-oeffnen`);
    if (await knopf.count()) await knopf.first().click();
    await page.waitForTimeout(800);
  };
  await liste();

  const t = (id, teil) => page.getByTestId(`freigabe-${id}-${teil}`);
  const da = async (loc, ms = 20000) =>
    loc
      .first()
      .waitFor({ state: 'visible', timeout: ms })
      .then(() => true)
      .catch(() => false);

  await oeffne(WEICHE);
  pruefe(
    'Die Weiche steht in „Für Sie“ mit einem Knopf je Ausgang',
    await da(t(WEICHE, 'ausgaenge'))
  );
  pruefe(
    '… ohne Knopf „Ablehnen“ (der Flow kennt kein Nein)',
    (await t(WEICHE, 'ablehnen').count()) === 0
  );
  pruefe('… mit einem Feld für die Begründung', await da(t(WEICHE, 'ausgang-begruendung'), 3000));

  if (JANEIN) {
    await liste();
    await oeffne(JANEIN);
    pruefe('Eine Ja/Nein-Freigabe steht daneben', await da(t(JANEIN, 'bestaetigen')));
    pruefe('… und behält ihren Knopf „Ablehnen“', (await t(JANEIN, 'ablehnen').count()) === 1);
    pruefe(
      '… ohne Feld für eine Begründung zum Ja (unverändert)',
      (await t(JANEIN, 'ausgang-begruendung').count()) === 0
    );
  }

  if (rot > 0) {
    console.log(
      'ROT    Abbruch: die Weiche ist nicht wie erwartet zu sehen, nichts wird entschieden.'
    );
    process.exit(1);
  }
  await liste();
  await oeffne(WEICHE);
  await t(WEICHE, 'ausgang-begruendung').fill(GRUND);
  const gesendet = page.waitForResponse(
    a =>
      a.url().includes(`/freigabe-anfragen/${WEICHE}/bestaetigen`) &&
      a.request().method() === 'POST',
    { timeout: 20000 }
  );
  await t(WEICHE, `ausgang-${AUSGANG}`).click();
  const antwort = await gesendet.catch(() => null);
  pruefe(
    `Die Oberfläche wählt „${AUSGANG}“ mit Begründung`,
    antwort !== null && antwort.status() === 200,
    antwort ? `HTTP ${antwort.status()}` : 'keine Antwort'
  );
  const gesendeterLeib = antwort ? JSON.parse(antwort.request().postData() || '{}') : {};
  pruefe(
    '… und schickt Ausgang und Begründung mit',
    gesendeterLeib.ausgang === AUSGANG && gesendeterLeib.begruendung === GRUND,
    JSON.stringify(gesendeterLeib)
  );
} finally {
  await browser.close();
}
process.exit(rot === 0 ? 0 : 1);
