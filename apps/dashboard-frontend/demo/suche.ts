/**
 * Die Suchroute der Demo (J58, M7): `GET /apps/<id>/[test/]api/suche?q=&limit=`,
 * beantwortet aus dem Bestand dieses Besuchs. Dieselbe Form wie am Gerät:
 * `{ data: [{ titel, unterzeile, art, pfad }] }`, höchstens zehn Treffer, unter
 * zwei Zeichen eine leere Liste. `pfad` beginnt mit `/` und gilt unter der
 * Adresse der App; die Apps der Demo öffnen den Datensatz daraus
 * (`?eintrag=<nr>` in den Fach-Apps, `?art=…&id=…` in den Stammdaten).
 *
 * Die Demo kennt eine Person, also gibt es keine Rechte zu prüfen: jede
 * Anfrage sieht alles, was der Bestand hat. Gesucht wird ohne Rücksicht auf
 * Groß- und Kleinschreibung und Umlaute (ä, ae), in Titel, Nummer, Feldern und
 * den Namen, auf die ein Feld verweist (Kunde, Lieferant, Person, Maschine).
 */
import { PRAEFIX, STAENDE, type AppKennung, type Eintrag, type Wert } from './bestand';
import { ARTIKEL, AUFTRAEGE, PERSONEN, auftrag, kunde, lieferant, maschine, name } from './firma';
import type { Text } from './firma';
import type { DemoZustand, Sprache } from './daten';

export interface SuchTreffer {
  titel: string;
  unterzeile: string;
  art: string;
  pfad: string;
}

const MAX = 10;
export const MIN_ZEICHEN = 2;

/** Klein, ohne Akzente, ä → ae: „Muehlbach“ findet „Mühlbach“ und umgekehrt. */
function glatt(s: string): string {
  return s
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}

const de = (w: Wert | Text | undefined): string => {
  if (w === null || w === undefined) return '';
  return typeof w === 'object' ? w.de : String(w);
};
const beide = (w: Wert | Text | undefined): string =>
  w !== null && typeof w === 'object' ? `${w.de} ${w.en}` : de(w);

const ART: Record<AppKennung, [string, string]> = {
  angebote: ['Angebot', 'Quote'],
  wareneingang: ['Wareneingang', 'Goods receipt'],
  wartungsplan: ['Wartung', 'Maintenance'],
  pruefprotokolle: ['Prüfprotokoll', 'Inspection'],
  urlaub: ['Urlaub', 'Leave'],
};

/** Titel und Nebenzeile je App, wie die Liste der App sie zeigt (`titelVon`, `nebenVon`). */
function kopf(app: AppKennung, e: Eintrag): [string, string[]] {
  const f = e.felder;
  switch (app) {
    case 'angebote':
      return [de(f.betreff), [kunde(Number(f.kunde)).name]];
    case 'wareneingang': {
      const a = ARTIKEL.find(x => x.nr === f.artikel);
      return [a ? de(a.name) : de(f.artikel), [lieferant(Number(f.lieferant)).name]];
    }
    case 'wartungsplan': {
      const m = maschine(String(f.maschine));
      return [de(f.aufgabe) || de(f.art), [`${m.id} ${de(m.name)}`]];
    }
    case 'pruefprotokolle': {
      const a = auftrag(String(f.auftrag));
      return [de(f.bauteil), a ? [de(a.gegenstand), kunde(a.kunde).name, a.nr] : [de(f.auftrag)]];
    }
    case 'urlaub':
      return [name(Number(f.person)), [de(f.art)]];
  }
}

/** Alles, was ein Mensch an einem Eintrag lesen kann, in einem Text. */
function heu(app: AppKennung, e: Eintrag): string {
  const teile: string[] = [e.nr, standTextDe(app, e.stand)];
  for (const [k, w] of Object.entries(e.felder)) {
    teile.push(beide(w));
    if (k === 'kunde') teile.push(kunde(Number(w)).name, kunde(Number(w)).ort);
    if (k === 'lieferant') teile.push(lieferant(Number(w)).name);
    if (k === 'person') teile.push(name(Number(w)));
    if (k === 'maschine') teile.push(maschine(String(w)).id, beide(maschine(String(w)).name));
    if (k === 'auftrag') {
      const a = auftrag(String(w));
      if (a) teile.push(beide(a.gegenstand), kunde(a.kunde).name);
    }
  }
  return glatt(teile.join(' '));
}

function standTextDe(app: AppKennung, stand: string, sprache: Sprache = 'de'): string {
  return STAENDE[app].find(([k]) => k === stand)?.[1][sprache] ?? stand;
}

function nachFach(app: AppKennung, z: DemoZustand, q: string, sprache: Sprache): SuchTreffer[] {
  const art = ART[app][sprache === 'en' ? 1 : 0];
  const treffer: SuchTreffer[] = [];
  // Die Nummer zuerst: wer „AN-26-087“ tippt, will genau diesen Eintrag oben.
  const liste = [...z.bestand[app]].sort(
    (a, b) => Number(glatt(b.nr).includes(q)) - Number(glatt(a.nr).includes(q))
  );
  for (const e of liste) {
    if (!heu(app, e).includes(q)) continue;
    const [titel, stuecke] = kopf(app, e);
    // Nummer und Stand stehen vorn (sie unterscheiden gleiche Titel und sind das,
    // was man sucht), dann die Stücke der Zeile. Das Stück mit dem Suchwort
    // kommt zuerst: so sieht man auch am Handy, warum der Treffer passt. Wer über
    // seinen Auftrag gefunden wird (Wareneingang, Wartung), zeigt dessen Gegenstand.
    const a = app === 'pruefprotokolle' ? undefined : auftrag(String(e.felder.auftrag ?? ''));
    const alle = a ? [...stuecke, de(a.gegenstand)] : stuecke;
    alle.sort((x, y) => Number(glatt(y).includes(q)) - Number(glatt(x).includes(q)));
    treffer.push({
      titel: titel || e.nr,
      unterzeile: [e.nr, standTextDe(app, e.stand, sprache), ...alle].join(' · '),
      art,
      pfad: `/?eintrag=${e.id}`,
    });
    if (treffer.length >= MAX) break;
  }
  return treffer;
}

function nachStamm(z: DemoZustand, q: string, sprache: Sprache): SuchTreffer[] {
  const en = sprache === 'en';
  const alle: { text: string; t: SuchTreffer }[] = [];
  for (const k of z.stamm.kunden) {
    alle.push({
      text: [k.name, k.ort, k.ansprechpartner, beide(k.art), k.notiz, k.telefon].join(' '),
      t: {
        titel: k.name,
        unterzeile: `${k.ort} · ${de(k.art)}`,
        art: en ? 'Customer' : 'Kunde',
        pfad: `/?art=kunde&id=${k.id}`,
      },
    });
  }
  for (const l of z.stamm.lieferanten) {
    alle.push({
      text: [l.name, l.ort, l.ansprechpartner, beide(l.was), l.notiz, l.telefon].join(' '),
      t: {
        titel: l.name,
        unterzeile: `${l.ort} · ${de(l.was)}`,
        art: en ? 'Supplier' : 'Lieferant',
        pfad: `/?art=lieferant&id=${l.id}`,
      },
    });
  }
  for (const m of z.stamm.maschinen) {
    alle.push({
      text: [m.id, beide(m.name), beide(m.ort), m.notiz].join(' '),
      t: {
        titel: `${m.id} ${de(m.name)}`,
        unterzeile: de(m.ort),
        art: en ? 'Machine' : 'Maschine',
        pfad: `/?art=maschine&id=${encodeURIComponent(m.id)}`,
      },
    });
  }
  for (const p of PERSONEN) {
    alle.push({
      text: [p.vorname, p.nachname, p.kuerzel, beide(p.aufgabe)].join(' '),
      t: {
        titel: `${p.vorname} ${p.nachname}`,
        unterzeile: de(p.aufgabe),
        art: en ? 'Person' : 'Person',
        pfad: `/?art=person&id=${p.id}`,
      },
    });
  }
  for (const a of z.stamm.auftraege ?? AUFTRAEGE) {
    alle.push({
      text: [a.nr, beide(a.gegenstand), a.angebot, kunde(a.kunde).name].join(' '),
      t: {
        titel: `${a.nr} ${de(a.gegenstand)}`,
        unterzeile: kunde(a.kunde).name,
        art: en ? 'Order' : 'Auftrag',
        pfad: `/?art=auftrag&id=${encodeURIComponent(a.nr)}`,
      },
    });
  }
  return alle
    .filter(x => glatt(x.text).includes(q))
    .slice(0, MAX)
    .map(x => x.t);
}

/** Die Antwort der Suchroute einer App der Demo. */
export function sucheApp(
  z: DemoZustand,
  appId: string,
  roh: string,
  limit: number,
  sprache: Sprache
): SuchTreffer[] {
  const q = glatt(roh.trim());
  if (q.length < MIN_ZEICHEN) return [];
  const n = Math.min(Math.max(Number.isFinite(limit) ? limit : MAX, 1), MAX);
  if (appId === 'stammdaten') return nachStamm(z, q, sprache).slice(0, n);
  if (appId in PRAEFIX) return nachFach(appId as AppKennung, z, q, sprache).slice(0, n);
  return [];
}
