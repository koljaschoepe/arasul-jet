/**
 * Die Verwaltung in der Demo (J55, M7): Personen, Freigaben je App, die
 * Apps des Geräts aus Sicht des Administrators und der Wechsel der Sicht.
 *
 * Die Formen sind die des Backends (`routes/admin/benutzer.js`,
 * `routes/admin/freigaben.js`, `routes/store/apps.js`). Alles, was der Besucher
 * hier ändert, steht im Zustand seines Browsers; ein Mitarbeiter sieht nur
 * die Apps, die für ihn freigegeben sind.
 */
import { fehler, jetzt, ok } from './antwortform';
import type { Anfrage, Antwort } from './antworten';
import {
  MITARBEIT_ID,
  type DemoApp,
  type DemoKonto,
  type DemoZustand,
  type Sicht,
  type Sprache,
} from './daten';
import { ICH_ID, PERSONEN } from './firma';

/** Die Fassung der Bibliothek, auf der die Apps der Demo stehen. */
const MARKEN = '6.1.0';

/**
 * Testdaten, kein echtes Passwort: die Demo hat kein Backend, und die zwei
 * Startpasswörter sind gespielte Antworten, die jeder im Quelltext lesen kann.
 */
const TESTDATEN_STARTPASSWORT_NEUES_KONTO = 'Weide-Kupfer-Tor-4821';
const TESTDATEN_STARTPASSWORT_ZURUECKGESETZT = 'Mohn-Birke-Anker-3907';

const ASCII: Record<string, string> = { ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss', ı: 'i', é: 'e' };

/** `m.kerschner`: erster Buchstabe des Vornamens, Punkt, Nachname. */
export function benutzername(vorname: string, nachname: string): string {
  const klein = (t: string) =>
    [...t.toLowerCase()]
      .map(c => ASCII[c] ?? c)
      .join('')
      .replace(/[^a-z]/g, '');
  return `${klein(vorname)[0] ?? 'x'}.${klein(nachname)}`;
}

/** Die angemeldete Person der Sicht. */
export function sichtId(sicht: Sicht): number {
  return sicht === 'admin' ? ICH_ID : MITARBEIT_ID;
}

function stammPerson(k: DemoKonto) {
  const p = PERSONEN.find(x => x.id === k.id);
  return {
    vorname: k.vorname ?? p?.vorname ?? '',
    nachname: k.nachname ?? p?.nachname ?? '',
    kuerzel: p?.kuerzel ?? `${(k.vorname ?? '?')[0]}${(k.nachname ?? '?')[0]}`.toUpperCase(),
    funktion: p?.aufgabe,
  };
}

function benutzer(k: DemoKonto, sprache: Sprache) {
  const p = stammPerson(k);
  const username = benutzername(p.vorname, p.nachname);
  return {
    id: k.id,
    username,
    email: k.email ?? `${username}@kerschner-metallbau.example`,
    role: k.verwaltung ? 'admin' : 'mitarbeiter',
    is_active: k.aktiv,
    passwort_vom_admin: k.startpasswort,
    created_at: k.angelegt ?? '2026-01-12T08:00:00.000Z',
    last_login:
      k.aktiv && !k.startpasswort
        ? new Date(Date.now() - (k.id % 9) * 3_600_000 * 7).toISOString()
        : null,
    vorname: p.vorname,
    nachname: p.nachname,
    funktion: p.funktion ? p.funktion[sprache] : null,
    kuerzel: p.kuerzel,
    hat_bild: false,
    entwickler: k.entwickler,
  };
}

/** Die Rechte der angemeldeten Person: aus ihrem Konto, nicht aus dem Schalter allein. */
export function rechteVon(z: DemoZustand): { verwaltung: boolean; entwickler: boolean } {
  // Die Rechte stehen im Konto der Person, deren Sicht läuft (J55): was die
  // Verwaltung dort schaltet, greift, sobald man zu ihr wechselt. Das eigene
  // Konto der Admin-Sicht lässt sich nicht herabsetzen (siehe unten).
  if (z.sicht === 'admin') return { verwaltung: true, entwickler: true };
  const k = z.konten.find(x => x.id === sichtId(z.sicht));
  return { verwaltung: k?.verwaltung === true, entwickler: k?.entwickler === true };
}

function stand(app: DemoApp, welcher: 'live' | 'test') {
  const f = welcher === 'live' ? app.live : app.test;
  if (!f) return null;
  return {
    version: f.version,
    eingespielt_am: f.eingespielt_am,
    lieferbar: true,
    mangel: null,
    marken: MARKEN,
    dateien: { manifest: true, frontend: true },
  };
}

function appZeile(app: DemoApp, sprache: Sprache) {
  return {
    id: app.id,
    name: app.name[sprache],
    beschreibung: app.beschreibung[sprache],
    angelegt_am: app.live.eingespielt_am,
    geaendert_am: (app.test ?? app.live).eingespielt_am,
    staende: { test: stand(app, 'test'), live: stand(app, 'live') },
  };
}

function appDetail(app: DemoApp, z: DemoZustand, sprache: Sprache) {
  const standDetail = (welcher: 'live' | 'test') => {
    const f = welcher === 'live' ? app.live : app.test;
    if (!f) return null;
    return {
      version: f.version,
      vorige_version: welcher === 'live' ? app.vorige_version : app.live.version,
      eingespielt_am: f.eingespielt_am,
      eingespielt_von: 'm.kerschner',
      aenderungstext: f.aenderungstext,
      manifest: { symbol: app.symbol },
      pfad: welcher === 'test' ? `/apps/${app.id}/test/` : `/apps/${app.id}/`,
      api: welcher === 'test' ? `/apps/${app.id}/test/api/` : `/apps/${app.id}/api/`,
      backend: null,
      dateien: { manifest: true, frontend: true },
      lieferbar: true,
      mangel: null,
      marken: MARKEN,
      standard: { erfuellt: true, ausgenommen: false, funde: [] },
      modelle: [],
      flows: [],
    };
  };
  const schaltung = [...z.schaltungen].reverse().find(s => s.app_id === app.id);
  return {
    id: app.id,
    name: app.name[sprache],
    beschreibung: app.beschreibung[sprache],
    versionen: [app.vorige_version, app.live.version, app.test?.version]
      .filter((v): v is string => Boolean(v))
      .filter((v, i, l) => l.indexOf(v) === i),
    staende: { test: standDetail('test'), live: standDetail('live') },
    letzte_schaltung: schaltung
      ? {
          id: 1,
          von_version: app.vorige_version,
          nach_version: schaltung.nach_version,
          ergebnis: schaltung.ergebnis,
          sicherung_id: 'sicherung-demo',
          satz: schaltung.satz,
          hilfe: null,
          technik: null,
          begonnen_am: schaltung.am,
          beendet_am: schaltung.am,
        }
      : null,
    bilder_an_agenten: false,
    symbol_ersatz: null,
  };
}

/** Welche Stände einer App ein Mensch sieht: seine Freigabe entscheidet. */
export function freigabeStand(z: DemoZustand, appId: string, id: number): 'live' | 'test' | null {
  return z.freigaben.find(f => f.app_id === appId && f.user_id === id)?.stand ?? null;
}

/**
 * Die Wege der Verwaltung und des Sichtwechsels, oder `null`, wenn der Weg
 * nicht hierher gehört.
 */
export function verwaltungApi(
  a: Anfrage,
  z: DemoZustand,
  sprache: Sprache
): [Antwort, DemoZustand] | null {
  const { methode, pfad } = a;
  const koerper = (a.koerper ?? {}) as Record<string, unknown>;

  if (methode === 'PUT' && pfad === '/api/demo/sicht') {
    if (koerper.sicht !== 'admin' && koerper.sicht !== 'mitarbeit') {
      return [fehler(400, 'VALIDATION_ERROR', 'Die Sicht ist admin oder mitarbeit.'), z];
    }
    return [ok({ sicht: koerper.sicht }), { ...z, sicht: koerper.sicht }];
  }

  const verwaltungsweg =
    pfad === '/api/benutzer' ||
    pfad.startsWith('/api/benutzer/') ||
    pfad === '/api/freigaben' ||
    pfad.startsWith('/api/freigaben/') ||
    pfad === '/api/apps' ||
    /^\/api\/apps\/(?!meine$|reihenfolge$)[a-z0-9-]+(\/|$)/.test(pfad);
  if (!verwaltungsweg) return null;
  if (/^\/api\/apps\/[a-z0-9-]+\/schalten$/.test(pfad)) {
    return rechteVon(z).entwickler
      ? null
      : [fehler(403, 'FORBIDDEN', 'Das Schalten gehört der Werkstatt.'), z];
  }
  if (!rechteVon(z).verwaltung) {
    return [
      fehler(
        403,
        'FORBIDDEN',
        sprache === 'en' ? 'This is for administrators.' : 'Das ist dem Administrator vorbehalten.'
      ),
      z,
    ];
  }

  if (pfad === '/api/benutzer') {
    if (methode === 'GET') return [ok(z.konten.map(k => benutzer(k, sprache))), z];
    if (methode === 'POST') {
      const vorname = String(koerper.vorname ?? '').trim();
      const nachname = String(koerper.nachname ?? '').trim();
      const email = String(koerper.email ?? '').trim();
      if (!vorname || !nachname || !email.includes('@')) {
        return [fehler(400, 'VALIDATION_ERROR', 'Vorname, Nachname und E-Mail sind nötig.'), z];
      }
      if (z.konten.some(k => benutzer(k, sprache).email?.toLowerCase() === email.toLowerCase())) {
        return [fehler(409, 'CONFLICT', 'Diese E-Mail-Adresse ist schon vergeben.'), z];
      }
      const id = Math.max(1000, ...z.konten.map(k => k.id + 1));
      const konto: DemoKonto = {
        id,
        verwaltung: koerper.verwaltung === true,
        entwickler: false,
        aktiv: true,
        startpasswort: true,
        vorname,
        nachname,
        email,
        angelegt: jetzt(),
      };
      return [
        ok(benutzer(konto, sprache), 201, { startpasswort: TESTDATEN_STARTPASSWORT_NEUES_KONTO }),
        { ...z, konten: [...z.konten, konto] },
      ];
    }
  }

  const einzeln = pfad.match(
    /^\/api\/benutzer\/(\d+)(?:\/(passwort|verwaltung|entwickler|aktiv))?$/
  );
  if (einzeln) {
    const id = Number(einzeln[1]);
    const konto = z.konten.find(k => k.id === id);
    if (!konto) return [fehler(404, 'NOT_FOUND', 'Diese Person gibt es nicht.'), z];
    const eigen = id === ICH_ID;
    const aendern = (neu: Partial<DemoKonto>): [Antwort, DemoZustand] => {
      const k = { ...konto, ...neu };
      return [ok(benutzer(k, sprache)), { ...z, konten: z.konten.map(x => (x.id === id ? k : x)) }];
    };
    const was = einzeln[2];
    if (methode === 'DELETE' && !was) {
      if (eigen) return [fehler(409, 'CONFLICT', 'Das eigene Konto lässt sich nicht löschen.'), z];
      return [
        ok({ deleted: true, zugangBleibt: false, summary: { api_keys: 0 } }),
        {
          ...z,
          konten: z.konten.filter(k => k.id !== id),
          freigaben: z.freigaben.filter(f => f.user_id !== id),
        },
      ];
    }
    if (methode === 'PUT' && was === 'passwort') {
      return [
        ok(null, 200, { startpasswort: TESTDATEN_STARTPASSWORT_ZURUECKGESETZT }),
        { ...z, konten: z.konten.map(x => (x.id === id ? { ...x, startpasswort: true } : x)) },
      ];
    }
    if (methode === 'PUT' && was === 'verwaltung') {
      if (eigen) return [fehler(409, 'CONFLICT', 'Das eigene Recht lässt sich nicht ändern.'), z];
      return aendern({ verwaltung: koerper.verwaltung === true });
    }
    if (methode === 'PUT' && was === 'entwickler') {
      if (eigen) return [fehler(409, 'CONFLICT', 'Das eigene Recht lässt sich nicht ändern.'), z];
      return aendern({ entwickler: koerper.entwickler === true });
    }
    if (methode === 'PUT' && was === 'aktiv') {
      if (eigen) return [fehler(409, 'CONFLICT', 'Das eigene Konto lässt sich nicht sperren.'), z];
      return aendern({ aktiv: koerper.aktiv === true });
    }
  }

  if (pfad === '/api/freigaben') {
    if (methode === 'GET') {
      return [
        ok(
          z.freigaben
            .filter(f => z.konten.some(k => k.id === f.user_id))
            .map(f => {
              const app = z.apps.find(x => x.id === f.app_id);
              const k = z.konten.find(x => x.id === f.user_id)!;
              const p = stammPerson(k);
              return {
                app_id: f.app_id,
                user_id: f.user_id,
                stand: f.stand,
                app_name: app?.name[sprache] ?? f.app_id,
                username: benutzername(p.vorname, p.nachname),
                freigegeben_am: f.freigegeben_am,
              };
            })
        ),
        z,
      ];
    }
    if (methode === 'POST') {
      const app_id = String(koerper.app_id ?? '');
      const user_id = Number(koerper.benutzer_id);
      const st = koerper.stand === 'test' ? 'test' : 'live';
      if (!z.apps.some(x => x.id === app_id) || !z.konten.some(k => k.id === user_id)) {
        return [fehler(404, 'NOT_FOUND', 'App oder Person gibt es nicht.'), z];
      }
      const da = z.freigaben.find(f => f.app_id === app_id && f.user_id === user_id);
      const neu = {
        app_id,
        user_id,
        stand: st as 'live' | 'test',
        freigegeben_am: da?.freigegeben_am ?? jetzt(),
      };
      return [
        ok(neu, da ? 200 : 201, { neu: !da }),
        {
          ...z,
          freigaben: da ? z.freigaben.map(f => (f === da ? neu : f)) : [...z.freigaben, neu],
        },
      ];
    }
  }
  const freigabe = pfad.match(/^\/api\/freigaben\/([a-z0-9-]+)\/(\d+)$/);
  if (freigabe && methode === 'DELETE') {
    const user_id = Number(freigabe[2]);
    return [
      ok({ entfernt: true }),
      {
        ...z,
        freigaben: z.freigaben.filter(f => !(f.app_id === freigabe[1] && f.user_id === user_id)),
      },
    ];
  }

  if (pfad === '/api/apps' && methode === 'GET') {
    return [ok(z.apps.map(x => appZeile(x, sprache))), z];
  }
  if (pfad === '/api/apps/modell-hinweise') return [ok([]), z];

  const appWeg = pfad.match(/^\/api\/apps\/([a-z0-9-]+)(?:\/(.+))?$/);
  if (appWeg && methode === 'GET') {
    const app = z.apps.find(x => x.id === appWeg[1]);
    if (!app) return [fehler(404, 'NOT_FOUND', 'Diese App gibt es nicht.'), z];
    const rest = appWeg[2];
    if (!rest) return [ok(appDetail(app, z, sprache)), z];
    if (rest === 'flows') return [ok({ app_id: app.id, test: [], live: [] }), z];
    if (rest === 'stufen') {
      const personen = z.freigaben
        .filter(f => f.app_id === app.id)
        .map(f => z.konten.find(k => k.id === f.user_id))
        .filter((k): k is DemoKonto => Boolean(k?.aktiv))
        .map(k => {
          const p = stammPerson(k);
          return { id: k.id, username: benutzername(p.vorname, p.nachname) };
        });
      return [ok({ stufen: [], personen }), z];
    }
    if (rest === 'schritt-modelle') return [ok({ standard: null, modelle: [], flows: [] }), z];
    if (rest.startsWith('ki-aufrufe')) return [ok([]), z];
    if (rest === 'logs') return [ok({ logs: '' }), z];
  }
  return null;
}
