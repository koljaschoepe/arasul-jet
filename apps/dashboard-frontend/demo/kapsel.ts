/**
 * Der Hinweis auf die Demo (J54, M7): eine ruhige Zeile in der Kapsel oben
 * rechts, kein Band. Darin „Demo", „Kurz zeigen lassen", „Zurücksetzen", die
 * Sprache und „Zur Website". Am Rechner steht alles in der Zeile, darunter
 * (und am Handy) ein Knopf „Demo", der dieselben Punkte als Menü aus Glas
 * aufklappt.
 *
 * Über einer App sitzt die Zeile in der Kapsel des Rahmens, vor Live, Test
 * und Rückmeldung. Wo es keine Kapsel gibt (Startseite, Einstellungen),
 * schwebt sie allein an derselben Stelle. Beide Male hält der Seitenkopf
 * darunter den Platz frei (`--ara-kapsel-platz`), wie es die Bibliothek für
 * die Kapsel vorsieht.
 *
 * Reines DOM ohne React: das gehört nicht zum Produkt und steht neben ihm,
 * nicht in ihm. Farben nur aus den Tokens (`kapsel.css`).
 */
import './kapsel.css';
import type { Sprache } from './daten';
import { spracheSpeicherSchreiben, spracheVonHier } from '../src/lib/sprache/sprache';

/** Die Sprache der Demo: Wahl in diesem Browser, sonst die des Browsers (J62). */
export function spracheLesen(): Sprache {
  return spracheVonHier();
}

/** Eine Nachricht an den Service Worker, mit Antwort. */
export function anDienst(nachricht: {
  typ: string;
  sprache?: Sprache;
}): Promise<{ sprache: Sprache }> {
  return new Promise((gut, schlecht) => {
    const ziel = navigator.serviceWorker.controller;
    if (!ziel) {
      schlecht(new Error('Der Service Worker der Demo steuert diese Seite nicht.'));
      return;
    }
    const kanal = new MessageChannel();
    kanal.port1.onmessage = e => gut(e.data as { sprache: Sprache });
    ziel.postMessage(nachricht, [kanal.port2]);
  });
}

const TEXTE = {
  de: {
    demo: 'Demo',
    satz: 'Kerschner Metallbau ist erfunden. Was Sie ändern, bleibt nur in diesem Browser.',
    zeigen: 'Kurz zeigen lassen',
    zuruecksetzen: 'Zurücksetzen',
    wirklich: 'Wirklich zurücksetzen?',
    sprache: 'Sprache',
    website: 'Zur Website',
    menue: 'Demo: Hinweise und Einstellungen',
    sicht: 'Sicht',
    sichtSatz: 'Wer baut und freigibt, sieht mehr als wer nur arbeitet. Wechseln Sie die Sicht.',
    admin: 'Entwickler und Admin',
    mitarbeit: 'Mitarbeiterin',
  },
  en: {
    demo: 'Demo',
    satz: 'Kerschner Metallbau is made up. What you change stays in this browser only.',
    zeigen: 'Show me around',
    zuruecksetzen: 'Reset',
    wirklich: 'Really reset?',
    sprache: 'Language',
    website: 'To the website',
    menue: 'Demo: notes and settings',
    sicht: 'View',
    sichtSatz: 'Whoever builds and approves sees more than whoever just works. Switch the view.',
    admin: 'Developer and admin',
    mitarbeit: 'Employee',
  },
} as const;

export function zuruecksetzen(): void {
  try {
    window.sessionStorage.removeItem('arasul-demo-weg');
    window.localStorage.removeItem('arasul-demo-weg-gesehen');
  } catch {
    /* ohne Speicher nichts zu löschen */
  }
  void anDienst({ typ: 'zuruecksetzen' }).then(() => window.location.assign('/workspace'));
}

function knopf(
  text: string,
  beiKlick: (k: HTMLButtonElement) => void,
  klasse = ''
): HTMLButtonElement {
  const k = document.createElement('button');
  k.type = 'button';
  k.dataset.trefferSelbst = '';
  k.textContent = text;
  if (klasse) k.className = klasse;
  k.addEventListener('click', () => beiKlick(k));
  return k;
}

/** Zurücksetzen fragt einmal nach: der erste Klick ändert die Beschriftung. */
function zuruecksetzKnopf(t: (typeof TEXTE)[Sprache]): HTMLButtonElement {
  let uhr: number | undefined;
  return knopf(t.zuruecksetzen, k => {
    if (k.dataset.frage === 'ja') {
      zuruecksetzen();
      return;
    }
    k.dataset.frage = 'ja';
    k.textContent = t.wirklich;
    window.clearTimeout(uhr);
    uhr = window.setTimeout(() => {
      delete k.dataset.frage;
      k.textContent = t.zuruecksetzen;
    }, 4000);
  });
}

function sprachWahl(sprache: Sprache, t: (typeof TEXTE)[Sprache]): HTMLElement {
  const g = document.createElement('div');
  g.className = 'demo-sprache';
  g.setAttribute('role', 'group');
  g.setAttribute('aria-label', t.sprache);
  for (const s of ['de', 'en'] as const) {
    const k = knopf(s.toUpperCase(), () => {
      if (s === sprache) return;
      spracheSpeicherSchreiben(s);
      window.location.reload();
    });
    k.setAttribute('aria-pressed', String(s === sprache));
    k.lang = s;
    k.setAttribute('aria-label', s === 'de' ? 'Deutsch' : 'English');
    g.append(k);
  }
  return g;
}

type SichtWort = 'admin' | 'mitarbeit';

/** Die Sicht dieses Besuchs, aus dem Profil, das der Service Worker antwortet. */
async function sichtLesen(): Promise<SichtWort> {
  try {
    const r = await fetch('/api/auth/me', { cache: 'no-store' });
    const j = (await r.json()) as { user?: { role?: string } };
    return j.user?.role === 'admin' ? 'admin' : 'mitarbeit';
  } catch {
    return 'admin';
  }
}

/** Wechselt die Sicht und lädt die Startseite neu: Leiste und Apps folgen den Rechten. */
async function sichtWechseln(sicht: SichtWort): Promise<void> {
  await fetch('/api/demo/sicht', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sicht }),
  });
  window.location.assign('/workspace');
}

/** Zwei Knöpfe, einer je Sicht; der der laufenden ist gedrückt. */
function sichtWahl(t: (typeof TEXTE)[Sprache]): HTMLElement {
  const g = document.createElement('div');
  g.className = 'demo-sprache demo-sicht';
  g.dataset.testid = 'demo-sicht';
  g.dataset.demoNichtUebersetzen = '';
  g.setAttribute('role', 'group');
  g.setAttribute('aria-label', t.sicht);
  const knoepfe = (['admin', 'mitarbeit'] as const).map(s => {
    const k = knopf(t[s], () => {
      if (k.getAttribute('aria-pressed') === 'true') return;
      void sichtWechseln(s);
    });
    k.dataset.sicht = s;
    k.setAttribute('aria-pressed', 'false');
    g.append(k);
    return k;
  });
  void sichtLesen().then(aktuell => {
    for (const k of knoepfe) k.setAttribute('aria-pressed', String(k.dataset.sicht === aktuell));
  });
  return g;
}

function websiteLink(t: (typeof TEXTE)[Sprache]): HTMLAnchorElement {
  const a = document.createElement('a');
  a.href = 'https://www.arasul.de';
  a.textContent = t.website;
  a.dataset.trefferSelbst = '';
  return a;
}

/**
 * Setzt den Eintrag „Demo“ ins Dock und das schwebende Glas-X (J60). `zeigen`
 * beginnt den geführten Weg.
 */
export function kapselSetzen(sprache: Sprache, zeigen: () => void): void {
  const t = TEXTE[sprache];
  document.body.dataset.demo = 'an';

  // Das Menü: dieselben Punkte, aufgeklappt aus dem Eintrag „Demo“ im Dock.
  const menue = document.createElement('div');
  menue.className = 'demo-menue glas';
  menue.hidden = true;
  menue.dataset.demoNichtUebersetzen = '';
  menue.dataset.testid = 'demo-menue';
  const satz = document.createElement('p');
  satz.textContent = t.satz;
  menue.append(
    satz,
    knopf(t.zeigen, () => {
      menueSchalten(false);
      zeigen();
    }),
    sichtWahl(t),
    zuruecksetzKnopf(t),
    sprachWahl(sprache, t),
    websiteLink(t)
  );
  let dockKnopf: HTMLButtonElement | null = null;
  function menueSchalten(offen = menue.hidden) {
    menue.hidden = !offen;
    dockKnopf?.setAttribute('aria-expanded', String(offen));
    if (offen && dockKnopf) {
      const r = dockKnopf.getBoundingClientRect();
      menue.style.bottom = `${window.innerHeight - r.top + 12}px`;
      menue.style.left = `${Math.max(8, Math.min(r.left + r.width / 2 - 150, window.innerWidth - 308))}px`;
    }
  }
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !menue.hidden) menueSchalten(false);
  });
  document.addEventListener('pointerdown', e => {
    if (
      !menue.hidden &&
      !menue.contains(e.target as Node) &&
      !(dockKnopf && dockKnopf.contains(e.target as Node))
    ) {
      menueSchalten(false);
    }
  });
  document.body.append(menue);

  // Das Glas-X: zurück zur Website, nur am Rechner (`kapsel.css`); am Handy
  // steht „Zur Website“ im Menü. Escape tut dasselbe, wenn nichts anderes offen ist.
  const x = document.createElement('a');
  x.href = 'https://www.arasul.de';
  x.className = 'demo-x glas';
  x.dataset.testid = 'demo-x';
  x.dataset.demoNichtUebersetzen = '';
  x.dataset.trefferSelbst = '';
  x.setAttribute('aria-label', t.website);
  x.title = t.website;
  x.innerHTML =
    '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  document.body.append(x);
  // Im Erfassen, damit ein Popup oder der Weg, den dieselbe Taste gleich
  // schließt, noch im Dokument steht, wenn hier geprüft wird.
  document.addEventListener(
    'keydown',
    e => {
      if (e.key !== 'Escape' || e.defaultPrevented || !menue.hidden) return;
      if (document.querySelector('[role="dialog"], [data-state="open"], [data-testid="demo-weg"]'))
        return;
      window.location.assign('https://www.arasul.de');
    },
    true
  );

  // Der Eintrag „Demo“ im Dock der Shell. Das Dock gehört React; der Eintrag
  // hängt hinten daran und kommt wieder, wenn das Dock neu gebaut wird.
  const dockSetzen = () => {
    const dock = document.querySelector<HTMLElement>('[data-testid="schale-dock"]');
    if (!dock || dock.querySelector('[data-testid="dock-demo"]')) return;
    const k = document.createElement('button');
    k.type = 'button';
    k.className = 'ara-dock__eintrag';
    k.dataset.testid = 'dock-demo';
    k.dataset.demoNichtUebersetzen = '';
    k.setAttribute('aria-haspopup', 'true');
    k.setAttribute('aria-expanded', 'false');
    k.innerHTML = `<span class="demo-punkt" aria-hidden="true"></span><span class="ara-dock__wort">${t.demo}</span>`;
    k.addEventListener('click', () => menueSchalten());
    dock.append(k);
    dockKnopf = k;
  };
  // Am Handy gibt es kein Dock (Klickentwurf 8): dieselben Punkte stehen
  // unten im Menü-Blatt der Shell, als eigene Gruppe „Demo“.
  const menueSetzen = () => {
    const anhang = document.querySelector<HTMLElement>('[data-testid="menue-blatt-anhang"]');
    if (!anhang || anhang.querySelector('[data-testid="menue-demo"]')) return;
    const gruppe = document.createElement('section');
    gruppe.className = 'demo-im-menue';
    gruppe.dataset.testid = 'menue-demo';
    gruppe.dataset.demoNichtUebersetzen = '';
    gruppe.setAttribute('aria-label', t.demo);
    const titel = document.createElement('div');
    titel.className = 'ara-liste__beschriftung';
    titel.textContent = t.demo;
    const satzImMenue = document.createElement('p');
    satzImMenue.textContent = t.satz;
    const zeigenImMenue = knopf(t.zeigen, () => {
      // Das Blatt schließt mit Escape; danach beginnt der Weg auf der Startseite.
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      zeigen();
    });
    gruppe.append(
      titel,
      satzImMenue,
      zeigenImMenue,
      sichtWahl(t),
      zuruecksetzKnopf(t),
      sprachWahl(sprache, t),
      websiteLink(t)
    );
    anhang.append(gruppe);
  };
  // In den Einstellungen unter Profil: der Umschalter dort, wo man das Konto sucht.
  const kontoSetzen = () => {
    const formular = document.querySelector<HTMLElement>('[data-testid="profil-formular"]');
    if (!formular || document.querySelector('[data-testid="konto-sicht"]')) return;
    const kasten = document.createElement('section');
    kasten.className = 'demo-konto-sicht';
    kasten.dataset.testid = 'konto-sicht';
    kasten.dataset.demoNichtUebersetzen = '';
    const titel = document.createElement('h3');
    titel.textContent = t.sicht;
    const satzKonto = document.createElement('p');
    satzKonto.textContent = t.sichtSatz;
    kasten.append(titel, satzKonto, sichtWahl(t));
    formular.after(kasten);
  };
  const setzen = () => {
    dockSetzen();
    menueSetzen();
    kontoSetzen();
  };
  new MutationObserver(setzen).observe(document.body, { childList: true, subtree: true });
  setzen();
}
