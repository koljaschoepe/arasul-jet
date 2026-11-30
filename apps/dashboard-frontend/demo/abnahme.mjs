/**
 * Die Abnahme der Demo (J46, J54, M7) am fertigen Bau `dist-demo/`.
 *
 *   npm run demo:bauen && node demo/abnahme.mjs [--bilder <ordner>] [--sammeln]
 *   ARASUL_DEMO_URL=https://… node demo/abnahme.mjs   (gegen die Auslieferung)
 *
 * Ohne Adresse startet sie einen kleinen Server für `dist-demo/`, der die
 * Regeln aus `vercel.json` nachspielt (Umschreibungen, Köpfe). Dann geht sie
 * je Sprache und Breite (360, 390, 768, 1440 px) durch die Demo:
 *
 *   Startseite (Firma, Kennzahlen, Freigaben, kein Band, nirgends „Sample")
 *   → je Fach-App: Kennzahlzeile und Board, eine Karte mit Maus oder Finger
 *   gezogen, eine mit Grund neben den Ablauf, ein Eintrag angelegt, der
 *   Datensatz mit Reitern, eine Notiz mit @, ein Anhang und das PDF → wer
 *   nicht prüfen darf, kommt nicht an der Freigabe vorbei → `?neu=1` → Werkstatt → geführter Weg (beginnt nicht von selbst)
 *   → Zurücksetzen.
 *
 * Gemessen wird: am Handy Menü und Plus oben, kein Dock, kein Glas-X und
 * kein „Freigaben warten“ (Klickentwurf 8, J60), am Rechner das Dock; jeder Schritt sichtbar, kein waagrechter Überlauf (Shell und
 * App im Rahmen), keine Anfrage an eine fremde Herkunft, keine Anfrage an
 * `/api/…`, die den Server erreicht (der Service Worker beantwortet alle),
 * kein Fehler in der Konsole, im Englischen kein deutscher Satz in Shell und
 * Werkstatt. `--sammeln` gibt diese deutschen Reste als Liste aus.
 *
 * Playwright steht nicht im Lockfile: `ARASUL_PLAYWRIGHT=<Ordner mit
 * node_modules/playwright>` oder `npm i --no-save playwright`.
 */
import {
  createReadStream,
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import path from 'node:path';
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

const demo = path.dirname(fileURLToPath(import.meta.url));
const bau = path.resolve(demo, '../dist-demo');
const args = process.argv.slice(2);
const SAMMELN = args.includes('--sammeln');
const bilderArg = args.indexOf('--bilder');
const BILDER = bilderArg >= 0 ? path.resolve(args[bilderArg + 1]) : null;
const BREITEN = [360, 390, 768, 1440];
const spracheArg = args.indexOf('--sprache');
const SPRACHEN = spracheArg >= 0 ? [args[spracheArg + 1]] : SAMMELN ? ['en'] : ['de', 'en'];
const breiteArg = args.indexOf('--breite');
const NUR_BREITE = breiteArg >= 0 ? Number(args[breiteArg + 1]) : null;

const befunde = [];
/** Antworten mit Fehlerstatus aus `/api/`, für `ARASUL_FEHLWEGE=1`. */
const fehlWege = new Set();
const rot = text => {
  befunde.push(text);
  console.log(`ROT    ${text}`);
};
const gruen = text => console.log(`GRÜN   ${text}`);

// ── Der Server für dist-demo/, mit den Regeln aus vercel.json ──────────────
const apiTreffer = [];
const alleAnfragen = [];
const protokollArg = args.indexOf('--protokoll');
const PROTOKOLL = protokollArg >= 0 ? path.resolve(args[protokollArg + 1]) : null;
function server() {
  const regeln = JSON.parse(readFileSync(path.join(bau, 'vercel.json'), 'utf8'));
  const koepfe = Object.fromEntries(
    regeln.headers.find(x => x.source === '/(.*)').headers.map(k => [k.key, k.value])
  );
  const typen = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json',
    '.png': 'image/png',
    '.ico': 'image/x-icon',
    '.svg': 'image/svg+xml',
    '.woff2': 'font/woff2',
    '.wasm': 'application/wasm',
  };
  return createServer((req, res) => {
    const pfad = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (pfad.startsWith('/api/') || /\/api\//.test(pfad)) apiTreffer.push(pfad);
    let datei = path.join(bau, pfad);
    if (pfad === '/workspace' || pfad.startsWith('/workspace/'))
      datei = path.join(bau, 'index.html');
    else if (existsSync(datei) && statSync(datei).isDirectory())
      datei = path.join(datei, 'index.html');
    if (!datei.startsWith(bau) || !existsSync(datei)) {
      res.writeHead(404, { 'Content-Type': 'text/plain' }).end('404');
      return;
    }
    res.writeHead(200, {
      ...koepfe,
      'Content-Type': typen[path.extname(datei)] ?? 'application/octet-stream',
    });
    createReadStream(datei).pipe(res);
  });
}

// ── Hilfen ──────────────────────────────────────────────────────────────────
/**
 * Einen Punkt der Demo wählen: am Rechner aus dem Eintrag „Demo“ im Dock, am
 * Handy (Klickentwurf 8, kein Dock) aus der Gruppe „Demo“ im Menü-Blatt.
 * Gibt den Knopf zurück (Zurücksetzen fragt einmal nach).
 */
async function demoPunkt(seite, breite, text) {
  let k;
  if (breite < 900) {
    await seite.getByTestId('schale-menue').click();
    k = seite.locator('[data-testid="menue-demo"] button', { hasText: text });
  } else {
    await seite.getByTestId('dock-demo').click();
    k = seite.locator('.demo-menue button', { hasText: text });
  }
  await k.click();
  return k;
}

/** Klickentwurf 8: am Handy weder Dock noch Glas-X noch „Freigaben warten“ oben. */
async function handySchale(seite, breite, wo) {
  const sichtbar = async sel =>
    seite
      .locator(sel)
      .first()
      .isVisible()
      .catch(() => false);
  if (breite < 900) {
    for (const [sel, was] of [
      ['[data-testid="schale-dock"]', 'Dock'],
      ['[data-testid="demo-x"]', 'Glas-X'],
      ['[data-testid="startband-freigaben"]', 'Hinweis „Freigaben warten“'],
    ])
      if (await sichtbar(sel)) rot(`${wo}: am Handy steht ${was}`);
    for (const [sel, was] of [
      ['[data-testid="schale-menue"]', 'Menü oben links'],
      ['[data-testid="schale-plus"]', 'Plus oben rechts'],
      ['[data-testid="rueckmeldung-knopf-schale"]', 'Rückmeldung'],
    ])
      if (!(await sichtbar(sel))) rot(`${wo}: am Handy fehlt ${was}`);
  } else if (!(await sichtbar('[data-testid="schale-dock"]'))) {
    rot(`${wo}: am Rechner fehlt das Dock`);
  }
}

/** Der Pfad eines Rahmens; während er lädt, ist seine Adresse leer. */
const pfadVon = u => {
  try {
    return new URL(u).pathname;
  } catch {
    return '';
  }
};
const warte = ms => new Promise(r => setTimeout(r, ms));

async function ueberlauf(seite, wo) {
  const shell = await seite.evaluate(() => ({
    breit: document.documentElement.scrollWidth - window.innerWidth,
    hoch: document.documentElement.scrollHeight - window.innerHeight,
  }));
  if (shell.breit > 1) rot(`${wo}: Seite ${shell.breit} px zu breit`);
  if (shell.hoch > 1) rot(`${wo}: Seite ${shell.hoch} px zu hoch (die Seite rollt)`);
  for (const rahmen of seite.frames().slice(1)) {
    const r = await rahmen
      .evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      .catch(() => 0);
    if (r > 1) rot(`${wo}: App ${pfadVon(rahmen.url())} ${r} px zu breit`);
  }
}

/** Deutsch erkennen: Umlaute oder ein Wort, das es im Englischen nicht gibt. */
const DEUTSCH =
  /[äöüß]|\b(und|oder|nicht|mit|für|der|die|das|ein|eine|ist|sind|wird|Ihre?|Sie|bei|noch|zur|zum|vor|seit|Tage|heute|gestern|Freigabe|Meldung|Stand|alle)\b/;
const saetze = new Set();
/** Sichtbare Sätze in Shell und Werkstatt, die im Englischen deutsch blieben. */
async function deutscheReste(seite, wo) {
  const funde = [];
  for (const rahmen of seite.frames()) {
    const pfad = pfadVon(rahmen.url());
    // Die Fach-Apps sind selbst zweisprachig; Daten wie Namen bleiben.
    if (
      /^\/apps\/(angebote|wareneingang|wartungsplan|pruefprotokolle|urlaub|stammdaten)\//.test(pfad)
    )
      continue;
    const liste = await rahmen
      .evaluate(() => {
        const aus = [];
        const sichtbar = el => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden';
        };
        const gang = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        for (let k = gang.nextNode(); k; k = gang.nextNode()) {
          const el = k.parentElement;
          if (!el || el.closest('script, style, [inert], .sr-only')) continue;
          const w = k.nodeValue.trim();
          if (w && sichtbar(el)) aus.push(w);
        }
        for (const el of document.querySelectorAll('[aria-label], [title], [placeholder]')) {
          if (el.closest('[inert]') || !sichtbar(el)) continue;
          for (const a of ['aria-label', 'placeholder']) {
            const w = el.getAttribute(a);
            if (w) aus.push(w.trim());
          }
        }
        return aus;
      })
      .catch(() => []);
    for (const satz of liste) {
      if (
        DEUTSCH.test(satz) &&
        !/Kerschner|Grünfelden|Yıldız|[Mm]üller|Präzision|Hagedorn|Mühlbach|Möbelwerk|Wärmetechnik|Landkreis|Eschenau|Rieger|Brandl|Schulzentrum|Krüger|Köhler|Möller|Weiß|Böhm|Hochbauamt|Geländerfeld|Sichtprüfung|UVV-Prüfung|Wiedemann|Messwerte erfasst/.test(
          satz
        )
      ) {
        funde.push(satz);
        saetze.add(satz);
      }
    }
  }
  if (!SAMMELN && funde.length)
    rot(`${wo}: deutsch im Englischen: ${[...new Set(funde)].slice(0, 6).join(' | ')}`);
}

async function bild(seite, name) {
  if (BILDER) await seite.screenshot({ path: path.join(BILDER, `${name}.png`) });
}

const FACH_APPS = process.env.ARASUL_FACH
  ? process.env.ARASUL_FACH.split(',')
  : ['angebote', 'wareneingang', 'wartungsplan', 'pruefprotokolle', 'urlaub'];

/** In der Shell zu einer Adresse, wie ein Klick in der Leiste. */
async function geheZu(seite, pfad) {
  await seite.evaluate(p => {
    window.history.pushState(null, '', p);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, pfad);
}

async function rahmenVon(seite, app, mit = '') {
  for (let i = 0; i < 60; i += 1) {
    const f = seite
      .frames()
      .find(x => pfadVon(x.url()).startsWith(`/apps/${app}/`) && x.url().includes(mit));
    if (f) {
      const da = await f
        .locator('[data-testid="fa-board"], [data-testid="werkstatt-seite"], main, h1')
        .first()
        .isVisible()
        .catch(() => false);
      if (da) return f;
    }
    await warte(250);
  }
  throw new Error(`App ${app} kommt nicht`);
}

/**
 * Eine Karte mit echten Zeiger-Ereignissen ziehen (J61): die Maus über den
 * Browser, der Finger über die Berührung des Geräts (CDP), mit 400 ms Halten
 * wie ein Mensch. `mitten` läuft, während die Karte über dem Ziel hängt.
 */
/** Der Rahmen einer App, in dem das Formular „Neu“ offen steht (nach `?neu=1`). */
async function formularRahmen(seite, app) {
  for (let i = 0; i < 40; i += 1) {
    for (const f of seite.frames().filter(x => pfadVon(x.url()).startsWith(`/apps/${app}/`)))
      if (
        await f
          .getByTestId('fa-formular')
          .isVisible()
          .catch(() => false)
      )
        return f;
    await warte(250);
  }
  throw new Error(`${app}: „Neu“ öffnet kein Formular`);
}

/** Der Kopf einer Stufe: dorthin wird gezogen, am Rechner wie am Handy. */
const kopf = (rahmen, stufe) => rahmen.locator(`[data-stufe="${stufe}"] .ara-board__kopf`);

async function ziehen(seite, karte, ziel, finger, mitten) {
  await karte.scrollIntoViewIfNeeded();
  const a = await karte.boundingBox();
  await ziel.scrollIntoViewIfNeeded().catch(() => {});
  const b0 = await ziel.boundingBox();
  // Nach dem Rollen zum Ziel steht die Karte woanders: noch einmal messen.
  const a1 = (await karte.boundingBox()) ?? a;
  const x0 = a1.x + a1.width / 2;
  const y0 = a1.y + a1.height / 2;
  const x1 = b0.x + b0.width / 2;
  const y1 = b0.y + b0.height / 2;
  let ergebnis;
  if (finger) {
    const cdp = await seite.context().newCDPSession(seite);
    const tp = (x, y) => [{ x, y, id: 1, radiusX: 4, radiusY: 4, force: 1 }];
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp(x0, y0) });
    await warte(520);
    for (let i = 1; i <= 12; i += 1) {
      const x = x0 + ((x1 - x0) * i) / 12;
      const y = y0 + ((y1 - y0) * i) / 12;
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: tp(x, y) });
      await warte(30);
    }
    if (mitten) ergebnis = await mitten();
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await cdp.detach();
  } else {
    await seite.mouse.move(x0, y0);
    await seite.mouse.down();
    await seite.mouse.move(x0 + 8, y0 + 4, { steps: 2 });
    await seite.mouse.move(x1, y1, { steps: 14 });
    if (mitten) ergebnis = await mitten();
    await seite.mouse.up();
  }
  await warte(350);
  return ergebnis;
}

/** Was die Abnahme einträgt: so, wie es im Betrieb stünde. */
const TEXTE = {
  'feld-betreff': 'Treppengeländer Treppenhaus Nord, Edelstahl',
  'feld-naht': 'N7',
  'feld-bauteil': 'Podest Treppe Nord',
  'feld-aufgabe': 'Hydraulikfilter wechseln',
  'feld-lieferschein': 'LS 48213',
  'feld-lagerort': 'R-12',
};

/** Die Änderung je App: eine Bemerkung, wie sie dort stünde. */
const NOTIZ = {
  angebote: ['Kunde wünscht Montage im Januar.', 'Customer asks for installation in January.'],
  wareneingang: ['Zwei Bunde, Etiketten vollständig.', 'Two bundles, labels complete.'],
  wartungsplan: ['Ersatzfilter liegt im Lager R-12.', 'Spare filter is in store R-12.'],
  pruefprotokolle: ['Nahtbild gleichmäßig, keine Nacharbeit.', 'Even weld pattern, no rework.'],
  urlaub: ['Abgestimmt mit Frank Wiesner.', 'Agreed with Frank Wiesner.'],
};

/** Ein leeres Formular so füllen, dass es die Prüfung besteht. */
async function formularFuellen(rahmen, app) {
  const heute = new Date().toISOString().slice(0, 10);
  const felder = rahmen.locator(
    '[data-testid="fa-formular"] input:not([data-testid="fa-position"] input), [data-testid="fa-formular"] select'
  );
  // Positionen (J61): zwei Zeilen mit Menge und Preis, die Summe rechnet mit.
  const zeilen = rahmen.getByTestId('fa-position');
  if ((await zeilen.count()) >= 2) {
    for (let i = 0; i < 2; i += 1) {
      const eingaben = zeilen.nth(i).locator('input');
      await eingaben.nth(0).fill(i ? 'Montage' : 'Fertigung');
      await eingaben.nth(1).fill(String(i + 2));
      await eingaben.nth(2).fill('100');
    }
    const summe = await rahmen.getByTestId('fa-pos-summe').innerText();
    if (!/500/.test(summe)) rot(`Positionen: Summe ${summe} statt 500`);
  }
  for (let i = 0; i < (await felder.count()); i += 1) {
    const f = felder.nth(i);
    const id = await f.getAttribute('id');
    const wert = await f.inputValue();
    const art = await f.evaluate(el => (el.tagName === 'SELECT' ? 'select' : el.type));
    if (id === 'feld-bestellung') await f.fill('B-26-0999');
    else if (wert) continue;
    else if (art === 'select') {
      const zweite = await f.locator('option').nth(1).getAttribute('value');
      await f.selectOption(zweite);
    } else if (art === 'date') await f.fill(heute);
    else if (
      id === 'feld-menge' ||
      id === 'feld-betrag' ||
      id === 'feld-messwert' ||
      id === 'feld-dauer' ||
      id === 'feld-intervall' ||
      id === 'feld-rabatt'
    )
      await f.fill(id === 'feld-betrag' ? '12400' : '2');
    else await f.fill(TEXTE[id] ?? 'Nach Rücksprache mit dem Kunden.');
  }
}

async function ueberlaufApp(seite, rahmen, wo) {
  const r = await rahmen
    .evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    .catch(() => 0);
  if (r > 1) rot(`${wo}: App ${r} px zu breit`);
  await ueberlauf(seite, wo);
}

// ── Der Weg ─────────────────────────────────────────────────────────────────
async function weg(browser, basis, sprache, breite) {
  const kontext = await browser.newContext({
    viewport: {
      width: breite,
      height: breite < 600 ? (breite < 380 ? 640 : 844) : breite < 1000 ? 1024 : 900,
    },
    // Die Vorgabe kommt aus dem Browser (J62): ein englischer zeigt Englisch.
    locale: sprache === 'en' ? 'en-US' : 'de-DE',
    hasTouch: breite < 900,
    serviceWorkers: 'allow',
    acceptDownloads: true,
  });
  const herkunft = new URL(basis).origin;
  kontext.on('request', r => {
    alleAnfragen.push(
      `${sprache} ${breite} ${r.method()} ${r.url()}${r.serviceWorker() ? ' (Service Worker)' : ''}`
    );
    const u = new URL(r.url());
    if (u.protocol.startsWith('http') && u.origin !== herkunft)
      rot(`fremde Herkunft: ${u.origin} (${r.url()})`);
  });
  const seite = await kontext.newPage();
  const wo = `${sprache} ${breite}`;
  seite.on('response', r => {
    if (r.status() >= 400 && /\/api\//.test(r.url()))
      fehlWege.add(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`);
  });
  seite.on('console', m => {
    if (m.type() === 'error' && !/404 \(Not Found\)/.test(m.text()))
      rot(`${wo}: Konsole: ${m.text().slice(0, 200)}`);
  });
  seite.on('pageerror', f => rot(`${wo}: Fehler: ${f.message.slice(0, 200)}`));

  // Startseite
  await seite.goto(`${basis}/`);
  await seite.getByTestId('demo-uebersicht').waitFor({ timeout: 20000 });
  await seite.locator('[data-testid^="demo-kennzahl-"]').first().waitFor();
  await warte(600);
  const start = await seite.evaluate(() => ({
    band: Boolean(document.querySelector('.demo-band')),
    text: document.body.innerText,
    lang: document.documentElement.lang,
    weg: Boolean(document.querySelector('[data-testid="demo-weg"]')),
  }));
  if (start.band) rot(`${wo}: ein Band ist da`);
  if (/Beispiel-Mitarbeiter|Sample employee|Sample/i.test(start.text))
    rot(`${wo}: „Sample" oder „Beispiel-Mitarbeiter" sichtbar`);
  if (!start.text.includes('Kerschner Metallbau GmbH')) rot(`${wo}: Name der Firma fehlt`);
  if (!/Miriam/.test(start.text)) rot(`${wo}: angemeldete Person ohne Namen`);
  if (start.lang !== sprache) rot(`${wo}: Sprache ${start.lang} statt ${sprache}`);
  if (start.weg) rot(`${wo}: der geführte Weg beginnt von selbst`);
  await handySchale(seite, breite, `${wo} Start`);
  if (!(await seite.locator('#fuer-sie').count())) rot(`${wo}: „Für Sie" fehlt`);
  // J55: zwei Diagramme über alle Apps und die Auslastung der Woche.
  await seite
    .getByTestId('demo-woche')
    .waitFor({ timeout: 8000 })
    .catch(() => rot(`${wo}: Auslastung der Woche fehlt`));
  const diagramme = await seite.locator('.demo-diagramm .recharts-surface').count();
  if (diagramme < 2) rot(`${wo}: ${diagramme} statt zwei Diagramme auf der Startseite`);
  await ueberlauf(seite, `${wo} Start`);
  if (sprache === 'en') await deutscheReste(seite, `${wo} Start`);
  await bild(seite, `${wo.replace(' ', '-')}-1-start`);
  gruen(`${wo}: Startseite`);

  // Je Fach-App nach dem Muster (J61): Übersicht mit Kennzahlzeile und Board,
  // Ziehen mit echten Zeigern, anlegen, Datensatz mit Reitern, Notiz mit @,
  // Anhang und PDF.
  const finger = breite < 900;
  for (const app of FACH_APPS) {
    await geheZu(seite, `/workspace/app/${app}`);
    let rahmen = await rahmenVon(seite, app);
    await warte(500);
    const kz = await rahmen
      .getByTestId('fa-kennzahlen')
      .innerText()
      .catch(() => '');
    if (!/offen|open/.test(kz) || !/überfällig|overdue/.test(kz))
      rot(`${wo} ${app}: Kennzahlzeile fehlt oder unvollständig („${kz}“)`);
    const karten = await rahmen.locator('[data-karte]').count();
    if (karten < 8) rot(`${wo} ${app}: nur ${karten} Karten im Board`);
    const stufen = await rahmen
      .locator('[data-testid="fa-board"] [data-stufe]')
      .evaluateAll(l => l.map(x => x.getAttribute('data-stufe')));
    await ueberlaufApp(seite, rahmen, `${wo} ${app} Übersicht`);
    await bild(seite, `${wo.replace(' ', '-')}-2-${app}-uebersicht`);

    // Reiter Auswertung und Kalender, dann zurück zur Übersicht.
    await rahmen.locator('#ara-reiter-auswertung').click();
    const teile = await rahmen
      .locator('[data-testid="fa-auswertung"] .fa-flaeche')
      .count()
      .catch(() => 0);
    if (teile < 3) rot(`${wo} ${app}: Auswertung mit nur ${teile} Teilen`);
    await rahmen.getByTestId('fa-zeitraum-3m').click();
    await warte(300);
    await ueberlaufApp(seite, rahmen, `${wo} ${app} Auswertung`);
    await bild(seite, `${wo.replace(' ', '-')}-2-${app}-auswertung`);
    if (await rahmen.locator('#ara-reiter-kalender').count()) {
      await rahmen.locator('#ara-reiter-kalender').click();
      await rahmen.getByTestId('fa-kalender').waitFor({ timeout: 4000 });
      if (!(await rahmen.locator('.fa-termin').count())) rot(`${wo} ${app}: Kalender leer`);
      await warte(300);
      await ueberlaufApp(seite, rahmen, `${wo} ${app} Kalender`);
      await bild(seite, `${wo.replace(' ', '-')}-2-${app}-kalender`);
    }
    await rahmen.locator('#ara-reiter-uebersicht').click();
    await rahmen.getByTestId('fa-board').waitFor();

    // Ziehen: eine Karte der ersten Stufe auf die zweite, mit Maus oder Finger.
    const [erste, zweite] = stufen;
    // Am Rechner die erste Karte (unten liegt das Dock darüber), am Handy die
    // letzte, nah an der nächsten Stufe.
    const welche = l => (finger ? l.last() : l.first());
    const karte = welche(rahmen.locator(`[data-stufe="${erste}"] [data-karte]`));
    const id = await karte.getAttribute('data-karte');
    await ziehen(seite, karte, kopf(rahmen, zweite), finger, async () => {
      await bild(seite, `${wo.replace(' ', '-')}-3-${app}-ziehen`);
    });
    const ziehenOk = await rahmen
      .locator(`[data-stufe="${zweite}"] [data-karte="${id}"]`)
      .waitFor({ timeout: 4000 })
      .then(() => true)
      .catch(() => false);
    if (!ziehenOk) rot(`${wo} ${app}: Karte ${id} nicht von ${erste} nach ${zweite} gezogen`);
    // In eine Stufe neben dem Ablauf: erst der Grund, dann steht sie dort.
    const aus = stufen.find(x => ['abgelehnt', 'reklamiert', 'nacharbeit'].includes(x));
    let ausOk = true;
    if (aus) {
      // Aus der Stufe davor: Ablauf und „aus“ stehen nebeneinander.
      const davor = stufen[stufen.indexOf(aus) - 1];
      const andere = welche(rahmen.locator(`[data-stufe="${davor}"] [data-karte]`));
      const id2 = await andere.getAttribute('data-karte');
      await ziehen(seite, andere, kopf(rahmen, aus), finger);
      ausOk = await rahmen
        .locator('#fa-grund')
        .waitFor({ timeout: 3000 })
        .then(() => true)
        .catch(() => false);
      if (!ausOk) rot(`${wo} ${app}: „${aus}“ fragt nicht nach dem Grund`);
      else {
        await warte(300);
        await bild(seite, `${wo.replace(' ', '-')}-3-${app}-grund`);
        await rahmen.locator('#fa-grund').fill(sprache === 'en' ? 'Wrong size.' : 'Falsches Maß.');
        await rahmen.getByTestId('fa-grund-ok').click();
        ausOk = await rahmen
          .locator(`[data-stufe="${aus}"] [data-karte="${id2}"]`)
          .waitFor({ timeout: 4000 })
          .then(() => true)
          .catch(() => false);
        if (!ausOk) rot(`${wo} ${app}: Karte ${id2} steht nicht in ${aus}`);
      }
    }
    await warte(400);
    await bild(seite, `${wo.replace(' ', '-')}-3-${app}-gezogen`);

    // Anlegen über das Plus der Schale („Neu aus jeder App“; am Rechner im
    // Dock, am Handy oben rechts): die App öffnet mit `?neu=1` beim Formular,
    // danach leuchtet die Karte im Board auf.
    await seite.getByTestId(finger ? 'schale-plus' : 'dock-plus').click();
    await seite
      .getByTestId('neu-popup')
      .getByRole('button', { name: await rahmen.locator('h1').first().innerText() })
      .click();
    rahmen = await formularRahmen(seite, app);
    await rahmen.getByTestId('fa-formular').waitFor();
    await formularFuellen(rahmen, app);
    await rahmen.getByTestId('fa-speichern').click();
    await rahmen.getByTestId('fa-formular').waitFor({ state: 'detached', timeout: 5000 });
    const neu = rahmen.locator('[data-karte][data-neu="true"]');
    const angelegt = await neu
      .waitFor({ timeout: 4000 })
      .then(() => true)
      .catch(() => false);
    if (!angelegt) rot(`${wo} ${app}: angelegte Karte leuchtet nicht im Board`);
    await bild(seite, `${wo.replace(' ', '-')}-3-${app}-angelegt`);

    // Der Datensatz: Stufenleiste, eine Hauptaktion, Reiter, kein Verlauf.
    await (angelegt ? neu : rahmen.locator('[data-karte]').first()).click();
    await rahmen.getByTestId('fa-blatt').waitFor({ timeout: 5000 });
    const ds = await rahmen.getByTestId('fa-blatt').evaluate(b => ({
      stufen: Boolean(b.querySelector('.ara-stufen')),
      haupt: b.querySelectorAll('.ara-kapsel').length,
      reiter: [...b.querySelectorAll('[role="tab"]')].map(x => x.id),
      verlauf: /Verlauf|History/.test(b.innerText),
    }));
    if (!ds.stufen) rot(`${wo} ${app}: Datensatz ohne Stufenleiste`);
    if (ds.haupt > 1) rot(`${wo} ${app}: ${ds.haupt} Hauptaktionen im Datensatz`);
    const erwartet =
      app === 'angebote'
        ? 'ara-reiter-daten,ara-reiter-positionen,ara-reiter-anhaenge,ara-reiter-notizen'
        : 'ara-reiter-daten,ara-reiter-anhaenge,ara-reiter-notizen';
    if (ds.reiter.join() !== erwartet)
      rot(`${wo} ${app}: Reiter ${ds.reiter.join()}`);
    if (ds.verlauf) rot(`${wo} ${app}: Datensatz zeigt einen Verlauf`);
    await warte(300);
    await bild(seite, `${wo.replace(' ', '-')}-4-${app}-datensatz`);

    // Ändern: bearbeiten, eine Bemerkung setzen, sie steht unter „Daten“.
    await rahmen.getByTestId('fa-bearbeiten').click();
    await rahmen.getByTestId('fa-formular').waitFor();
    const notiz = NOTIZ[app][sprache === 'en' ? 1 : 0];
    await rahmen.locator('#feld-notiz').fill(notiz);
    await rahmen.getByTestId('fa-speichern').click();
    await rahmen.getByTestId('fa-formular').waitFor({ state: 'detached', timeout: 5000 });
    if (!(await rahmen.getByTestId('fa-ds-daten').innerText()).includes(notiz))
      rot(`${wo} ${app}: Änderung nicht unter „Daten“`);

    // Notiz mit @: die Liste der Personen, Enter setzt den Namen ein.
    await rahmen.locator('#ara-reiter-notizen').click();
    const feld = rahmen.getByTestId('fa-notizen').locator('input, textarea').first();
    await feld.click();
    await feld.pressSequentially('@Mir', { delay: 30 });
    await warte(200);
    await feld.press('Enter');
    await feld.pressSequentially(sprache === 'en' ? 'please check.' : 'bitte prüfen.', {
      delay: 10,
    });
    await feld.press('Enter');
    const notizOk = await rahmen
      .getByTestId('fa-notizen')
      .getByText(/@Miriam Kerschner/)
      .first()
      .waitFor({ timeout: 4000 })
      .then(() => true)
      .catch(() => false);
    if (!notizOk) rot(`${wo} ${app}: Notiz mit @ nicht gespeichert`);
    await warte(300);
    await bild(seite, `${wo.replace(' ', '-')}-4-${app}-notizen`);
    await seite.keyboard.press('Escape');
    await warte(300);

    // Anhang öffnen: der erste Eintrag mit Datei, über die Adresse der App.
    const mitDatei = await rahmen.evaluate(async () => {
      const r = await fetch('api/daten');
      const j = await r.json();
      const e = j.data.eintraege.find(x => x.dateien.length > 0);
      return e ? e.id : null;
    });
    if (!mitDatei) {
      rot(`${wo} ${app}: kein Eintrag mit Datei`);
      continue;
    }
    await geheZu(
      seite,
      `/workspace/app/${app}?ziel=${encodeURIComponent(`/?eintrag=${mitDatei}`)}`
    );
    const r2 = await rahmenVon(seite, app, `eintrag=${mitDatei}`);
    await r2.getByTestId('fa-blatt').waitFor({ timeout: 6000 });
    await r2.locator('#ara-reiter-anhaenge').click();
    await warte(300);
    await bild(seite, `${wo.replace(' ', '-')}-4-${app}-anhaenge`);
    await r2
      .locator('[data-testid^="fa-anhaenge-"]:not([data-testid="fa-anhaenge-hinzu"])')
      .first()
      .click();
    await r2.getByTestId('fa-dokument').waitFor({ timeout: 8000 });
    const gezeigt = await r2
      .locator('[data-testid="fa-dokument"] canvas, [data-testid="fa-dokument"] img')
      .first()
      .waitFor({ timeout: 10000 })
      .then(() => true)
      .catch(() => false);
    if (!gezeigt) rot(`${wo} ${app}: Anhang zeigt nichts`);
    await warte(700);
    await bild(seite, `${wo.replace(' ', '-')}-4-${app}-datei`);
    await seite.keyboard.press('Escape');
    await warte(250);
    await r2.getByTestId('fa-pdf').click();
    const pdf = await r2
      .locator('[data-testid="fa-dokument"] canvas')
      .first()
      .waitFor({ timeout: 10000 })
      .then(() => true)
      .catch(() => false);
    if (!pdf) rot(`${wo} ${app}: PDF des Datensatzes zeigt nichts`);
    await seite.keyboard.press('Escape');
    await warte(250);
    await seite.keyboard.press('Escape');
    gruen(
      `${wo} ${app}: Kennzahlzeile, Board ${karten} Karten, ${finger ? 'Finger' : 'Maus'} zieht${aus && ausOk ? `, „${aus}“ mit Grund` : ''}, angelegt, Datensatz, Notiz mit @, Anhang und PDF`
    );
  }

  // Wer nicht prüfen darf: hinter der Freigabe ist beim Ziehen alles blass.
  await geheZu(seite, `/workspace/app/angebote?ziel=${encodeURIComponent('/?rolle=mitarbeit')}`);
  const mit = await rahmenVon(seite, 'angebote', 'rolle=mitarbeit');
  const entwurfe = mit.locator('[data-stufe="entwurf"] [data-karte]');
  const entwurf = finger ? entwurfe.last() : entwurfe.first();
  const eid = await entwurf.getAttribute('data-karte');
  const blass = await ziehen(seite, entwurf, kopf(mit, 'freigegeben'), finger, async () => {
    await bild(seite, `${wo.replace(' ', '-')}-5-mitarbeit-blass`);
    return mit
      .locator('[data-stufe][data-blass="true"]')
      .evaluateAll(l => l.map(x => x.getAttribute('data-stufe')));
  });
  if (blass.join() !== 'freigegeben,versendet,angenommen')
    rot(`${wo} Mitarbeit: blass beim Ziehen ${blass.join() || 'nichts'}`);
  await warte(400);
  if (!(await mit.locator(`[data-stufe="entwurf"] [data-karte="${eid}"]`).count()))
    rot(`${wo} Mitarbeit: Karte ist an der Freigabe vorbei`);
  else gruen(`${wo} Mitarbeit: hinter der Freigabe blass, Karte gleitet zurück`);

  // Das Plus der Schale: „Neu“ öffnet die App gleich mit dem Formular.
  await geheZu(seite, `/workspace/app/wartungsplan?ziel=${encodeURIComponent('/?neu=1')}`);
  // Die App nimmt `neu` gleich wieder aus ihrer Adresse: gesucht wird das Formular.
  const formularDa = await formularRahmen(seite, 'wartungsplan')
    .then(() => true)
    .catch(() => false);
  if (!formularDa) rot(`${wo}: ?neu=1 öffnet kein Formular`);
  else gruen(`${wo}: ?neu=1 öffnet „Neu“`);
  await seite.keyboard.press('Escape');

  // Stammdaten (J55): Kunde mit Vorgängen, vom Vorgang in seine App und zurück.
  await geheZu(seite, '/workspace/app/stammdaten');
  const stamm = await rahmenVon(seite, 'stammdaten');
  await stamm.locator('[data-testid^="st-zeile-kunden-"]').first().waitFor();
  const kunden = await stamm.locator('[data-testid^="st-zeile-kunden-"]').count();
  if (kunden < 20) rot(`${wo} Stammdaten: nur ${kunden} Kunden`);
  await ueberlaufApp(seite, stamm, `${wo} Stammdaten`);
  await bild(seite, `${wo.replace(' ', '-')}-2-stammdaten`);
  await stamm.getByTestId('st-zeile-kunden-2').click();
  await stamm.getByTestId('st-blatt').waitFor();
  const vorgang = stamm.locator('[data-testid^="st-vorgang-AN-"]').first();
  if (!(await vorgang.count())) rot(`${wo} Stammdaten: Kunde ohne Angebote`);
  await warte(400);
  await bild(seite, `${wo.replace(' ', '-')}-3-stammdaten-kunde`);
  const nr = (await vorgang.getAttribute('data-testid')).replace('st-vorgang-', '');
  await vorgang.click();
  const angebote = await rahmenVon(seite, 'angebote', 'freigabe=');
  const blattDa = await angebote
    .getByTestId('fa-blatt')
    .waitFor({ timeout: 6000 })
    .then(() => true)
    .catch(() => false);
  if (!blattDa || !(await angebote.getByTestId('fa-blatt-flaeche').innerText()).includes(nr)) {
    rot(`${wo} Stammdaten: ${nr} öffnet nicht in Angebote`);
    await bild(seite, `${wo.replace(' ', '-')}-9-stammdaten-fehler`);
  }
  await angebote.getByTestId('fa-stamm-kunde').click();
  await warte(800);
  const zurueck = await rahmenVon(seite, 'stammdaten');
  const kundeWieder = await zurueck
    .getByTestId('st-blatt')
    .waitFor({ timeout: 6000 })
    .then(() => true)
    .catch(() => false);
  if (!kundeWieder) rot(`${wo} Stammdaten: vom Angebot nicht zurück zum Kunden`);
  else gruen(`${wo} Stammdaten: ${kunden} Kunden, Kunde zu ${nr} und zurück`);
  await seite.keyboard.press('Escape');

  // Werkstatt: alle Meldungen, Test nach Live
  await geheZu(seite, '/workspace/app/werkstatt');
  const werkstatt = await rahmenVon(seite, 'werkstatt');
  await warte(1200);
  await ueberlaufApp(seite, werkstatt, `${wo} Werkstatt`);
  if (sprache === 'en') await deutscheReste(seite, `${wo} Werkstatt`);
  await bild(seite, `${wo.replace(' ', '-')}-5-werkstatt`);

  // Einstellungen: nur Überlauf und Sprache
  await geheZu(seite, '/workspace/settings');
  await warte(1200);
  await ueberlauf(seite, `${wo} Einstellungen`);
  if (sprache === 'en') await deutscheReste(seite, `${wo} Einstellungen`);

  // Der geführte Weg: nur auf Wunsch, Escape schließt
  await geheZu(seite, '/workspace');
  await seite.getByTestId('demo-uebersicht').waitFor();
  await demoPunkt(seite, breite, /kurz zeigen|show me/i);
  await seite.locator('[data-testid="demo-weg"]').waitFor();
  await warte(500);
  await bild(seite, `${wo.replace(' ', '-')}-6-weg`);
  if (sprache === 'en') await deutscheReste(seite, `${wo} Weg`);
  for (let i = 0; i < 4; i += 1) {
    await seite.locator('[data-testid="demo-weg-weiter"]').click();
    await warte(900);
    await ueberlauf(seite, `${wo} Weg ${i + 2}`);
  }
  await bild(seite, `${wo.replace(' ', '-')}-7-weg-werkstatt`);
  await seite.keyboard.press('Escape');
  if (await seite.locator('[data-testid="demo-weg"]').count())
    rot(`${wo}: Escape schließt den Weg nicht`);

  // Zurücksetzen stellt den Anfang her (ein Klick fragt, der zweite setzt zurück)
  await geheZu(seite, '/workspace');
  const k = await demoPunkt(seite, breite, /zurücksetzen|reset/i);
  await k.click();
  await seite.waitForURL(/\/workspace$/);
  await seite.getByTestId('demo-uebersicht').waitFor();
  const nachher = await seite.evaluate(async () => {
    const r = await fetch('/apps/angebote/api/daten');
    return (await r.json()).data.eintraege.length;
  });
  if (nachher !== 320) rot(`${wo}: nach dem Zurücksetzen ${nachher} statt 320 Angebote`);

  gruen(`${wo}: Weg vollständig`);
  await kontext.close();
}

// ── Die Sicht des Entwicklers und Admins (J55) ─────────────────────────────
/**
 * Die Demo beginnt als Entwickler und Admin: Verwaltung (Personen, Rechte je
 * App), Freigaben, Werkstatt mit allen Meldungen, Store, Apps mit Test und
 * Live; ein Umschalter in den Einstellungen wechselt zur Mitarbeiterin und
 * zurück; die Suche findet „Personen“.
 */
async function adminWeg(browser, basis, sprache, breite) {
  const kontext = await browser.newContext({
    viewport: { width: breite, height: breite < 600 ? 844 : 900 },
    locale: sprache === 'en' ? 'en-US' : 'de-DE',
    hasTouch: breite < 900,
    serviceWorkers: 'allow',
  });
  const wo = `${sprache} ${breite} Admin`;
  const seite = await kontext.newPage();
  seite.on('console', m => {
    if (m.type() === 'error' && !/404 \(Not Found\)|Failed to load resource/.test(m.text()))
      rot(`${wo}: Konsole: ${m.text().slice(0, 200)}`);
  });
  seite.on('pageerror', f => rot(`${wo}: Fehler: ${f.message.slice(0, 200)}`));
  seite.on('response', r => {
    if (r.status() >= 400 && /\/api\//.test(r.url()))
      fehlWege.add(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`);
  });
  const sichtbar = (sel, ms = 8000) =>
    seite
      .locator(sel)
      .first()
      .waitFor({ timeout: ms })
      .then(() => true)
      .catch(() => false);
  const nm = n => `${wo.replace(/ /g, '-')}-${n}`;

  await seite.goto(`${basis}/`);
  await seite.getByTestId('demo-uebersicht').waitFor({ timeout: 20000 });
  await warte(600);

  // Personen mit Konten, Schalter, Rechte je App.
  await geheZu(seite, '/workspace/verwaltung/benutzer');
  if (!(await sichtbar('[data-testid="personen-seite"]'))) rot(`${wo}: Personen fehlen`);
  const personen = await seite.locator('[data-testid^="person-"]').count();
  if (personen < 8) rot(`${wo}: nur ${personen} Personen`);
  if (!(await sichtbar('[data-testid="freigabe-matrix"]'))) rot(`${wo}: Rechte je App fehlen`);
  await warte(400);
  await ueberlauf(seite, `${wo} Personen`);
  if (sprache === 'en') await deutscheReste(seite, `${wo} Personen`);
  await bild(seite, nm('1-personen'));
  const zelle = seite
    .locator(
      '[data-testid="freigabe-matrix"] [role="checkbox"], [data-testid="freigabe-matrix"] [role="switch"]'
    )
    .first();
  if (await zelle.count()) {
    const vor = await zelle.getAttribute('aria-checked');
    await zelle.click();
    await warte(500);
    const nach = await zelle.getAttribute('aria-checked');
    if (vor === nach) rot(`${wo}: Schalter in den Rechten je App wirkt nicht`);
  } else rot(`${wo}: Rechte je App ohne Schalter`);
  await seite.getByTestId('person-anlegen-oeffnen').click();
  await warte(400);
  await bild(seite, nm('2-person-anlegen'));
  await seite.keyboard.press('Escape');

  // Apps der Verwaltung: Liste, eine App mit Test und Live.
  await geheZu(seite, '/workspace/verwaltung/apps');
  if (!(await sichtbar('[data-testid="apps-seite"]'))) rot(`${wo}: Apps der Verwaltung fehlen`);
  await warte(500);
  await bild(seite, nm('3-apps'));
  await geheZu(seite, '/workspace/verwaltung/apps/angebote');
  if (!(await sichtbar('[data-testid="stand-test"], [data-testid="version-test"]')))
    rot(`${wo}: App Angebote zeigt keinen Teststand`);
  await warte(500);
  await ueberlauf(seite, `${wo} App-Seite`);
  await bild(seite, nm('4-app-angebote'));
  if (await seite.getByTestId('schalten-live').count()) {
    await seite.getByTestId('schalten-live').click();
    const dlg = await sichtbar('[data-testid="live-schalten-dialog"]', 5000);
    if (!dlg) rot(`${wo}: Live schalten öffnet keinen Dialog`);
    await bild(seite, nm('5-live-schalten'));
    await seite.keyboard.press('Escape');
  } else rot(`${wo}: kein „Live schalten“ bei Angebote`);

  // Die übrigen Bereiche: kein Absturz, kein Überlauf.
  for (const b of ['laeufe', 'firmenordner', 'modelle', 'system', 'daten', 'geraet']) {
    await geheZu(seite, `/workspace/verwaltung/${b}`);
    await warte(700);
    await ueberlauf(seite, `${wo} ${b}`);
    await bild(seite, nm(`6-${b}`));
  }

  // Startseite mit Freigaben; Store; Werkstatt mit allen Meldungen.
  await geheZu(seite, '/workspace');
  await warte(800);
  if (!(await sichtbar('[data-testid="fuer-sie"]'))) rot(`${wo}: „Für Sie“ fehlt`);
  await geheZu(seite, '/workspace/store');
  if (!(await sichtbar('[data-testid="store-seite"]'))) rot(`${wo}: Store fehlt`);
  await warte(500);
  await bild(seite, nm('7-store'));
  await geheZu(seite, '/workspace/app/werkstatt');
  const werkstatt = await rahmenVon(seite, 'werkstatt');
  await warte(1200);
  const meldungen = await werkstatt.evaluate(() => document.body.innerText.length);
  if (meldungen < 500) rot(`${wo}: Werkstatt zeigt zu wenig`);
  await bild(seite, nm('8-werkstatt'));

  // Die Suche findet Verwaltung („Personen“).
  await geheZu(seite, '/workspace');
  await seite.keyboard.press('Control+k');
  await warte(400);
  await seite.keyboard.type(sprache === 'en' ? 'people' : 'Personen', { delay: 20 });
  await warte(700);
  const treffer = await seite.locator('[role="dialog"]').allInnerTexts();
  if (!treffer.some(t => /Personen|People/i.test(t)))
    rot(`${wo}: Suche findet „Personen“ nicht (${treffer.slice(0, 4).join(' | ')})`);
  await bild(seite, nm('9-suche'));
  await seite.keyboard.press('Escape');

  // Der Umschalter: in den Einstellungen zur Mitarbeiterin und zurück.
  await geheZu(seite, '/workspace/settings/profil');
  if (!(await sichtbar('[data-testid="konto-sicht"]')))
    rot(`${wo}: Umschalter in den Einstellungen fehlt`);
  else {
    await bild(seite, nm('10-umschalter'));
    await seite.locator('[data-testid="konto-sicht"] [data-sicht="mitarbeit"]').click();
    await seite.getByTestId('demo-uebersicht').waitFor({ timeout: 15000 });
    await warte(800);
    const sieht = await seite.evaluate(async () => {
      const me = (await (await fetch('/api/auth/me')).json()).user;
      const apps = (await (await fetch('/api/apps/meine')).json()).data.map(a => a.id);
      const verw = (await fetch('/api/benutzer')).status;
      return { rolle: me.role, apps, verw };
    });
    if (sieht.rolle !== 'mitarbeiter' || sieht.verw !== 403)
      rot(`${wo}: Mitarbeiterin ist ${sieht.rolle}, Verwaltung ${sieht.verw}`);
    if (sieht.apps.includes('wartungsplan'))
      rot(`${wo}: Mitarbeiterin sieht Wartungsplan ohne Freigabe`);
    await bild(seite, nm('11-mitarbeiterin'));
    await geheZu(seite, '/workspace/verwaltung/benutzer');
    await warte(600);
    if (await sichtbar('[data-testid="personen-seite"]', 2500))
      rot(`${wo}: Mitarbeiterin sieht die Verwaltung`);
    await geheZu(seite, '/workspace/settings/profil');
    await seite.locator('[data-testid="konto-sicht"] [data-sicht="admin"]').click();
    await seite.getByTestId('demo-uebersicht').waitFor({ timeout: 15000 });
    await warte(600);
    const wieder = await seite.evaluate(
      async () => (await (await fetch('/api/auth/me')).json()).user.role
    );
    if (wieder !== 'admin') rot(`${wo}: zurück zur Admin-Sicht gelingt nicht`);
  }
  gruen(`${wo}: Verwaltung, Apps, Store, Werkstatt, Suche, Umschalter`);
  await kontext.close();
}

// ── Lauf ────────────────────────────────────────────────────────────────────
const { chromium } = await ladePlaywright();
let basis = process.env.ARASUL_DEMO_URL?.replace(/\/$/, '');
let laufenderServer = null;
if (!basis) {
  if (!existsSync(path.join(bau, 'index.html'))) {
    console.log('ROT    dist-demo/ fehlt: zuerst `npm run demo:bauen`.');
    process.exit(1);
  }
  laufenderServer = server();
  await new Promise(r => laufenderServer.listen(0, '127.0.0.1', r));
  basis = `http://localhost:${laufenderServer.address().port}`;
}
// `--nur-server [port]`: nur den Server, zum Ansehen im Browser.
const nurServer = args.indexOf('--nur-server');
if (nurServer >= 0) {
  laufenderServer?.close();
  const port = Number(args[nurServer + 1]) || 4310;
  await new Promise(r => server().listen(port, '127.0.0.1', r));
  console.log(`Demo unter http://localhost:${port}/`);
  await new Promise(() => {});
}
if (BILDER) mkdirSync(BILDER, { recursive: true });

// Ein anderer Chromium als der zur Playwright-Fassung passende, falls nur er da ist.
const browser = await chromium.launch(
  process.env.ARASUL_CHROMIUM ? { executablePath: process.env.ARASUL_CHROMIUM } : {}
);
try {
  for (const sprache of SPRACHEN) {
    for (const breite of NUR_BREITE ? [NUR_BREITE] : SAMMELN ? [1440] : BREITEN) {
      try {
        if (!process.env.ARASUL_NUR_ADMIN) await weg(browser, basis, sprache, breite);
        await adminWeg(browser, basis, sprache, breite);
      } catch (f) {
        rot(`${sprache} ${breite}: Weg abgebrochen: ${f.message.split('\n')[0]}`);
      }
    }
  }
} finally {
  await browser.close();
  laufenderServer?.close();
}

if (apiTreffer.length)
  rot(`Anfragen an /api/ erreichten den Server: ${[...new Set(apiTreffer)].join(', ')}`);
else if (laufenderServer) gruen('keine Anfrage an /api/ erreichte den Server');

if (PROTOKOLL) {
  const herkuenfte = [...new Set(alleAnfragen.map(z => new URL(z.split(' ')[3]).origin))];
  writeFileSync(
    PROTOKOLL,
    [
      `# Netzwerkprotokoll der Demo, ${new Date().toISOString()}`,
      `# Adresse: ${basis}`,
      `# Herkünfte: ${herkuenfte.join(', ')}`,
      `# Anfragen: ${alleAnfragen.length}`,
      ...alleAnfragen,
    ].join('\n') + '\n'
  );
  console.log(
    `Protokoll: ${PROTOKOLL} (${alleAnfragen.length} Anfragen, Herkünfte: ${herkuenfte.join(', ')})`
  );
}
if (SAMMELN) {
  console.log(JSON.stringify([...saetze].sort(), null, 2));
}
if (process.env.ARASUL_FEHLWEGE) console.log([...fehlWege].sort().join('\n'));
console.log(befunde.length ? `\n${befunde.length} Befund(e).` : '\nAlles grün.');
process.exit(befunde.length ? 1 : 0);
