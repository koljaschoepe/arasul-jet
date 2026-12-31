/**
 * Die gespielten Antworten der Demo (J46, J54, M7), ohne Browser: wer
 * angemeldet ist, die sechs Apps, Anlegen, Bearbeiten, Löschen, Stand,
 * Freigaben, Dateien, und die Werkstatt mit dem Schritt nach Live.
 */
import { describe, expect, it } from 'vitest';
import { antworte, type Anfrage } from './antworten';
import { anfangsZustand, MITARBEIT_ID, type DemoZustand } from './daten';
import { FACH_APPS, type Eintrag } from './bestand';
import { AUFTRAEGE, ICH_ID, KUNDEN, LIEFERANTEN, PERSONEN } from './firma';

const frage = (methode: string, pfad: string, koerper: unknown = null): Anfrage => ({
  methode,
  pfad,
  suche: new URLSearchParams(),
  koerper,
});

function daten<T>(z: DemoZustand, a: Anfrage, sprache: 'de' | 'en' = 'de') {
  const [antwort, nachher] = antworte(a, z, sprache);
  return { status: antwort.status, json: antwort.json as T, nachher, antwort };
}

describe('die Firma', () => {
  it('hat Personen, Kunden, Lieferanten und Aufträge im verlangten Umfang', () => {
    expect(PERSONEN.length).toBeGreaterThanOrEqual(15);
    expect(KUNDEN).toHaveLength(64);
    expect(LIEFERANTEN).toHaveLength(15);
    expect(AUFTRAEGE.length).toBeGreaterThan(8);
  });

  it('jede Fach-App fängt mit rund 40 Einträgen an, und die Nummern sind eindeutig', () => {
    const z = anfangsZustand();
    const ids = new Set<number>();
    for (const app of FACH_APPS) {
      const liste = z.bestand[app];
      expect(liste.length).toBeGreaterThanOrEqual(38);
      expect(new Set(liste.map(e => e.nr)).size).toBe(liste.length);
      for (const e of liste) ids.add(e.id);
    }
    expect(ids.size).toBe(FACH_APPS.reduce((s, a) => s + z.bestand[a].length, 0));
  });

  it('Aufträge aus Angeboten stehen auch im Wareneingang und in den Prüfprotokollen', () => {
    const z = anfangsZustand();
    const angenommen = new Set(z.bestand.angebote.map(e => e.felder.auftrag).filter(Boolean));
    const imWareneingang = z.bestand.wareneingang.map(e => e.felder.auftrag).filter(Boolean);
    const geprueft = z.bestand.pruefprotokolle.map(e => e.felder.auftrag);
    expect(imWareneingang.every(a => angenommen.has(a))).toBe(true);
    expect(geprueft.every(a => angenommen.has(a))).toBe(true);
  });
});

describe('gespielte Antworten', () => {
  it('angemeldet ist Miriam Kerschner mit dem Recht in der Werkstatt, ohne Rollenwechsel', () => {
    const z = anfangsZustand();
    const s = daten<{
      authenticated: boolean;
      user: { entwickler: boolean; vorname: string; anzeigeName: string };
    }>(z, frage('GET', '/api/auth/session'));
    expect(s.json.authenticated).toBe(true);
    expect(s.json.user.vorname).toBe('Miriam');
    expect(s.json.user.anzeigeName).not.toMatch(/Beispiel|Sample/);
    expect(s.json.user.entwickler).toBe(false);
    const marke = daten<{ firmenname: string; logo: string }>(
      z,
      frage('GET', '/api/auth/needs-setup')
    );
    expect(marke.json.firmenname).toBe('Kerschner Metallbau GmbH');
    expect(daten(z, frage('GET', '/api/darstellung/logo')).antwort.typ).toBe('image/svg+xml');

    const apps = daten<{ data: Array<{ id: string; symbol: string }> }>(
      z,
      frage('GET', '/api/apps/meine')
    );
    expect(apps.json.data.map(a => a.id)).toEqual([...FACH_APPS, 'stammdaten', 'werkstatt']);
    expect(new Set(apps.json.data.map(a => a.symbol)).size).toBe(7);
  });

  it('anlegen, bearbeiten, Stand ändern, löschen bleibt im Zustand', () => {
    let z = anfangsZustand();
    const vorher = z.bestand.angebote.length;
    const neu = daten<{ data: Eintrag }>(
      z,
      frage('POST', '/apps/angebote/api/eintraege', {
        felder: {
          kunde: 3,
          betreff: 'Geländer Rathaus',
          betrag: 8400,
          bearbeiter: 3,
          datum: '2026-11-22',
          gueltig: '2026-12-22',
        },
        stand: 'entwurf',
      })
    );
    expect(neu.status).toBe(201);
    // Die Nummer zählt im laufenden Jahr, der Test auch am 1. Januar.
    const jahr = String(new Date().getFullYear()).slice(2);
    expect(neu.json.data.nr).toMatch(new RegExp(`^AN-${jahr}-\\d{3}$`));
    expect(neu.json.data.dateien.map(d => d.vorlage)).toContain('angebot');
    z = neu.nachher;
    expect(z.bestand.angebote).toHaveLength(vorher + 1);
    const id = neu.json.data.id;

    const geaendert = daten<{ data: Eintrag }>(
      z,
      frage('PATCH', `/apps/angebote/api/eintraege/${id}`, {
        felder: { betrag: 9100 },
        stand: 'versendet',
      })
    );
    expect(geaendert.json.data.felder.betrag).toBe(9100);
    expect(geaendert.json.data.stand).toBe('versendet');
    expect(geaendert.json.data.verlauf.length).toBe(3);
    z = geaendert.nachher;

    const pdf = daten(z, frage('GET', `/apps/angebote/api/eintraege/${id}/dateien/angebot`));
    expect(pdf.antwort.typ).toBe('application/pdf');
    expect(new TextDecoder().decode(pdf.antwort.bytes!.slice(0, 5))).toBe('%PDF-');

    const weg = daten(z, frage('DELETE', `/apps/angebote/api/eintraege/${id}`));
    expect(weg.status).toBe(200);
    expect(weg.nachher.bestand.angebote).toHaveLength(vorher);
  });

  it('Freigaben stehen in „Für Sie" und lassen sich entscheiden, Ablehnen nur mit Grund', () => {
    const z = anfangsZustand();
    const offen = daten<{
      data: Array<{ id: number; app_id: string; app_zeigt_freigaben: boolean }>;
    }>(z, frage('GET', '/api/freigabe-anfragen'));
    expect(offen.json.data.length).toBeGreaterThanOrEqual(5);
    expect(offen.json.data.length).toBeLessThanOrEqual(9);
    expect(new Set(offen.json.data.map(f => f.app_id))).toEqual(
      new Set(['angebote', 'pruefprotokolle', 'urlaub'])
    );
    const eine = offen.json.data[0]!;
    expect(daten(z, frage('POST', `/api/freigabe-anfragen/${eine.id}/ablehnen`, {})).status).toBe(
      400
    );
    const ja = daten(z, frage('POST', `/api/freigabe-anfragen/${eine.id}/bestaetigen`, {}));
    expect(ja.status).toBe(200);
    const danach = daten<{ data: unknown[] }>(ja.nachher, frage('GET', '/api/freigabe-anfragen'));
    expect(danach.json.data).toHaveLength(offen.json.data.length - 1);
  });

  it('eine hochgeladene Datei kommt so zurück, wie sie kam', () => {
    const z = anfangsZustand();
    const e = z.bestand.wareneingang[0]!;
    const data = 'data:image/png;base64,' + btoa('bild');
    const r = daten<{ data: Eintrag }>(
      z,
      frage('POST', `/apps/wareneingang/api/eintraege/${e.id}/dateien`, { name: 'foto.png', data })
    );
    expect(r.status).toBe(201);
    const datei = r.json.data.dateien[0]!;
    const zurueck = daten(
      r.nachher,
      frage('GET', `/apps/wareneingang/api/eintraege/${e.id}/dateien/${datei.id}`)
    );
    expect(zurueck.antwort.typ).toBe('image/png');
    expect(new TextDecoder().decode(zurueck.antwort.bytes)).toBe('bild');
  });

  it('jede Vorlage ergibt eine Datei', () => {
    const z = anfangsZustand();
    for (const app of FACH_APPS) {
      for (const e of z.bestand[app].slice(0, 12)) {
        for (const d of e.dateien) {
          const r = daten(
            z,
            frage('GET', `/apps/${app}/api/eintraege/${e.id}/dateien/${d.id}`),
            'en'
          );
          expect(r.status, `${app} ${e.nr} ${d.id}`).toBe(200);
          expect(r.antwort.bytes!.length).toBeGreaterThan(300);
        }
      }
    }
  });

  it('die Werkstatt sieht alle Meldungen und schaltet Angebote 1.5.0 live', () => {
    let z = anfangsZustand();
    const alle = daten<{ data: unknown[] }>(z, frage('GET', '/api/rueckmeldungen'));
    expect(alle.json.data.length).toBe(z.meldungen.length);
    const gesendet = daten(
      z,
      frage('POST', '/api/rueckmeldungen', {
        app_id: 'angebote',
        text: 'Bitte Rabatt auch im PDF.',
      })
    );
    z = gesendet.nachher;
    expect(z.meldungen.at(-1)?.person?.anzeigeName).toBe('Miriam Kerschner');
    const live = daten(z, frage('POST', '/api/apps/angebote/schalten', { ziel: 'live' }));
    expect(live.status).toBe(200);
    expect(live.nachher.apps.find(a => a.id === 'angebote')?.live.version).toBe('1.5.0');
    const fassung = daten<{ data: { version: string } }>(
      live.nachher,
      frage('GET', '/apps/angebote/api/fassung')
    );
    expect(fassung.json.data.version).toBe('1.5.0');
  });

  it('unbekannte Wege antworten mit 404 und einem Satz', () => {
    const z = anfangsZustand();
    const r = daten<{ error: { message: string } }>(z, frage('GET', '/api/verwaltung/personen'));
    expect(r.status).toBe(404);
    expect(r.json.error.message).toMatch(/Demo/);
  });

  it('jeder Vorgang hat ein PDF (J55)', () => {
    const z = anfangsZustand();
    for (const app of FACH_APPS) {
      const e = z.bestand[app][0]!;
      const r = daten(z, frage('GET', `/apps/${app}/api/eintraege/${e.id}/pdf`));
      expect(r.status).toBe(200);
      expect(r.antwort.typ).toBe('application/pdf');
      expect(r.antwort.dateiname).toBe(`${e.nr}.pdf`);
    }
  });

  it('Stammdaten: Kunde anlegen und ändern, die Fach-Apps sehen ihn (J55)', () => {
    let z = anfangsZustand();
    const neu = daten<{ data: { id: number } }>(
      z,
      frage('POST', '/apps/stammdaten/api/stamm/kunden', {
        felder: { name: 'Gemeinde Talgrund, Bauhof', art: 'Gemeinde', ort: 'Talgrund' },
      })
    );
    expect(neu.status).toBe(201);
    expect(neu.json.data.id).toBe(65);
    z = neu.nachher;
    expect(z.stamm.kunden).toHaveLength(65);

    const geaendert = daten(
      z,
      frage('PATCH', '/apps/stammdaten/api/stamm/kunden/65', {
        felder: { ort: 'Talgrund-Süd', art: 'Gemeinde' },
      })
    );
    expect(geaendert.status).toBe(200);
    z = geaendert.nachher;
    expect(z.stamm.kunden.find(k => k.id === 65)?.ort).toBe('Talgrund-Süd');

    // Ohne Namen kein Kunde; eine Maschine braucht eine Kennung.
    expect(
      daten(z, frage('POST', '/apps/stammdaten/api/stamm/kunden', { felder: { ort: 'X' } })).status
    ).toBe(400);
    expect(
      daten(
        z,
        frage('POST', '/apps/stammdaten/api/stamm/maschinen', {
          felder: { id: 'LS-1', name: 'Laser', ort: 'Halle 1' },
        })
      ).status
    ).toBe(409);

    // Ein Angebot für den neuen Kunden trägt seinen Namen ins PDF.
    const an = daten<{ data: Eintrag }>(
      z,
      frage('POST', '/apps/angebote/api/eintraege', {
        felder: { kunde: 65, betreff: 'Geländer Bauhof', betrag: 4200, bearbeiter: 3 },
        stand: 'entwurf',
      })
    );
    const pdf = daten(
      an.nachher,
      frage('GET', `/apps/angebote/api/eintraege/${an.json.data.id}/pdf`)
    );
    expect(new TextDecoder('latin1').decode(pdf.antwort.bytes)).toContain('Gemeinde Talgrund');
  });
});

describe('die Suchroute der Apps (J58)', () => {
  type Treffer = { titel: string; unterzeile: string; art: string; pfad: string };
  const suche = (appId: string, q: string, stand = '', limit = 10) =>
    daten<{ data: Treffer[] }>(anfangsZustand(), {
      ...frage('GET', `/apps/${appId}/${stand}api/suche`),
      suche: new URLSearchParams({ q, limit: String(limit) }),
    });

  it('meldet die Route je Stand in der Liste der Apps', () => {
    const { json } = daten<{
      data: { live: { suche: boolean }; test: { suche: boolean } | null }[];
    }>(anfangsZustand(), frage('GET', '/api/apps/meine'));
    for (const a of json.data) expect(a.live.suche).toBe(true);
  });

  it('„Podest“ findet Datensätze, mit Pfad unter der App', () => {
    const { json } = suche('pruefprotokolle', 'Podest');
    expect(json.data.length).toBeGreaterThan(0);
    // Der Grund des Treffers steht in der Zeile: Titel oder Auftrag davor.
    for (const t of json.data) {
      expect(t.titel + t.unterzeile).toMatch(/podest/i);
      expect(t.pfad).toMatch(/^\/\?eintrag=\d+$/);
    }
    expect(json.data.length).toBeLessThanOrEqual(10);
  });

  it('eine Angebotsnummer findet genau das Angebot, zuerst', () => {
    const z = anfangsZustand();
    const nr = z.bestand.angebote[3]!.nr;
    const { json } = suche('angebote', nr);
    expect(json.data[0]!.unterzeile).toContain(nr);
    expect(json.data[0]!.pfad).toBe(`/?eintrag=${z.bestand.angebote[3]!.id}`);
  });

  it('„Kerschner“ findet die Person in den Stammdaten und ihren Urlaub', () => {
    const stamm = suche('stammdaten', 'Kerschner').json.data;
    expect(stamm.some(t => t.art === 'Person' && t.pfad.startsWith('/?art=person&id='))).toBe(true);
    expect(suche('urlaub', 'Kerschner').json.data.length).toBeGreaterThan(0);
  });

  it('Stammdaten finden Kunde und Auftrag, Umlaute zählen gleich', () => {
    expect(suche('stammdaten', 'muehlbach').json.data[0]!.pfad).toMatch(/^\/\?art=kunde&id=\d+$/);
    expect(suche('stammdaten', AUFTRAEGE[0]!.nr).json.data[0]!.pfad).toMatch(/art=auftrag/);
  });

  it('unter zwei Zeichen, ohne Treffer und in der Teststand-Adresse', () => {
    expect(suche('angebote', 'a').json.data).toEqual([]);
    expect(suche('angebote', 'zzzzqx').json.data).toEqual([]);
    const test = suche('angebote', 'Treppe', 'test/');
    expect(test.status).toBe(200);
    expect(test.json.data.length).toBeGreaterThan(0);
  });

  it('der Werkstatt antwortet das Gerät, nicht die App', () => {
    const z = anfangsZustand();
    const m = z.meldungen[0]!;
    const { json } = daten<{ data: Treffer[] }>(z, {
      ...frage('GET', '/api/werkstatt/suche'),
      suche: new URLSearchParams({ q: `#${m.id}` }),
    });
    expect(json.data[0]!.pfad).toBe(`/?meldung=${m.id}`);
  });
});

describe('die Sicht und die Verwaltung (J55)', () => {
  const wechseln = (z: DemoZustand, sicht: 'admin' | 'mitarbeit') =>
    daten(z, frage('PUT', '/api/demo/sicht', { sicht })).nachher;

  it('beginnt als Entwickler und Admin mit allen Apps', () => {
    const z = anfangsZustand();
    const me = daten<{ user: { role: string } }>(z, frage('GET', '/api/auth/me'));
    expect(me.json.user.role).toBe('admin');
    const apps = daten<{ data: Array<{ id: string }> }>(z, frage('GET', '/api/apps/meine'));
    expect(apps.json.data.map(a => a.id)).toContain('wartungsplan');
    expect(
      daten<{ data: { recht: boolean } }>(z, frage('GET', '/api/werkstatt/ich')).json.data.recht
    ).toBe(true);
  });

  it('die Mitarbeiterin sieht nur freigegebene Apps und keine Verwaltung', () => {
    const z = wechseln(anfangsZustand(), 'mitarbeit');
    expect(daten<{ user: { role: string } }>(z, frage('GET', '/api/auth/me')).json.user.role).toBe(
      'mitarbeiter'
    );
    const apps = daten<{ data: Array<{ id: string }> }>(
      z,
      frage('GET', '/api/apps/meine')
    ).json.data.map(a => a.id);
    expect(apps).toContain('wareneingang');
    expect(apps).not.toContain('wartungsplan');
    expect(daten(z, frage('GET', '/api/benutzer')).status).toBe(403);
    expect(daten(z, frage('GET', '/api/freigaben')).status).toBe(403);
    expect(daten<{ data: unknown[] }>(z, frage('GET', '/api/freigabe-anfragen')).json.data).toEqual(
      []
    );
  });

  it('das Recht im Konto der Mitarbeiterin wirkt in ihrer Sicht', () => {
    let z = anfangsZustand();
    z = daten(
      z,
      frage('PUT', `/api/benutzer/${MITARBEIT_ID}/verwaltung`, { verwaltung: true })
    ).nachher;
    z = wechseln(z, 'mitarbeit');
    expect(daten<{ user: { role: string } }>(z, frage('GET', '/api/auth/me')).json.user.role).toBe(
      'admin'
    );
    expect(daten(z, frage('GET', '/api/benutzer')).status).toBe(200);
  });

  it('das eigene Recht der Admin-Sicht lässt sich nicht herabsetzen', () => {
    const z = anfangsZustand();
    expect(
      daten(z, frage('PUT', `/api/benutzer/${ICH_ID}/entwickler`, { entwickler: false })).status
    ).toBe(409);
  });

  it('eine neue Freigabe in der Matrix zeigt der Mitarbeiterin die App', () => {
    let z = anfangsZustand();
    z = daten(
      z,
      frage('POST', '/api/freigaben', { app_id: 'wartungsplan', benutzer_id: 6, stand: 'live' })
    ).nachher;
    z = wechseln(z, 'mitarbeit');
    const apps = daten<{ data: Array<{ id: string }> }>(
      z,
      frage('GET', '/api/apps/meine')
    ).json.data.map(a => a.id);
    expect(apps).toContain('wartungsplan');
  });

  it('legt eine Person an und weist eine doppelte E-Mail ab', () => {
    const z = anfangsZustand();
    const neu = { vorname: 'Eva', nachname: 'Lang', email: 'e.lang@kerschner-metallbau.example' };
    const a = daten<{ startpasswort: string }>(z, frage('POST', '/api/benutzer', neu));
    expect(a.status).toBe(201);
    expect(a.json.startpasswort).toBeTruthy();
    expect(daten(a.nachher, frage('POST', '/api/benutzer', neu)).status).toBe(409);
    const liste = daten<{ data: unknown[] }>(a.nachher, frage('GET', '/api/benutzer')).json.data;
    expect(liste).toHaveLength(z.konten.length + 1);
  });

  it('das eigene Konto lässt sich nicht sperren, ein anderes schon', () => {
    const z = anfangsZustand();
    expect(daten(z, frage('PUT', '/api/benutzer/2/aktiv', { aktiv: false })).status).toBe(409);
    expect(daten(z, frage('PUT', '/api/benutzer/3/aktiv', { aktiv: false })).status).toBe(200);
  });

  it('beantwortet die Apps der Verwaltung mit Test und Live', () => {
    const z = anfangsZustand();
    const app = daten<{
      data: { staende: { test: { version: string } | null; live: { version: string } } };
    }>(z, frage('GET', '/api/apps/angebote'));
    expect(app.json.data.staende.test?.version).toBe('1.5.0');
    expect(app.json.data.staende.live.version).toBe('1.4.0');
  });

  it('die Mitarbeiterin darf Meldungen weder ändern noch löschen noch freigeben', () => {
    const z = wechseln(anfangsZustand(), 'mitarbeit');
    expect(
      daten(z, frage('PATCH', '/api/rueckmeldungen/100', { stand_meldung: 'umgesetzt' })).status
    ).toBe(403);
    expect(daten(z, frage('DELETE', '/api/rueckmeldungen/100')).status).toBe(403);
    expect(daten(z, frage('POST', '/api/freigabe-anfragen/1/bestaetigen', {})).status).toBe(403);
    expect(daten<{ data: unknown[] }>(z, frage('GET', '/api/werkstatt/suche')).json.data).toEqual(
      []
    );
  });
});
