/**
 * Urlaubsanträge (J54, M7): beantragen, genehmigen, sehen, wer wann fehlt.
 * Angemeldet ist die Betriebsleiterin; sie genehmigt. Resturlaub je Person
 * aus der Firma (`firma.ts`) abzüglich der genehmigten Tage.
 */
import { Undo2 } from '@marken/symbole';
import type { Eintrag } from '../bestand';
import { ABTEILUNGEN, PERSONEN, person, name } from '../firma';
import { starten, StammLink, type AppDef } from './fachapp';
import {
  datum,
  datumKurz,
  heuteIso,
  imZeitraum,
  proMonat,
  tagAus,
  t,
  tx,
} from './gemeinsam';

const ARTEN: [string, string][] = [
  ['urlaub', t('Urlaub', 'Leave')],
  ['gleitzeit', t('Gleitzeit', 'Flexitime')],
  ['sonder', t('Sonderurlaub', 'Special leave')],
];
const artText = (k: unknown) => ARTEN.find(([x]) => x === k)?.[1] ?? String(k);
const abteilung = (e: Eintrag) => {
  const a = ABTEILUNGEN.find(x => x.id === person(Number(e.felder.person)).abteilung);
  return a ? tx(a.name) : '';
};
const tageText = (n: number) => (n === 1 ? t('1 Tag', '1 day') : t(`${n} Tage`, `${n} days`));
const zeitraum = (e: Eintrag) => `${datumKurz(String(e.felder.von))} – ${datum(e.felder.bis)}`;

/** Arbeitstage zwischen zwei Tagen, Wochenenden ausgenommen. */
function arbeitstage(von: string, bis: string): number {
  const a = new Date(`${von}T12:00:00`);
  const b = new Date(`${bis}T12:00:00`);
  let n = 0;
  for (const d = new Date(a); d <= b; d.setDate(d.getDate() + 1)) {
    if (d.getDay() !== 0 && d.getDay() !== 6) n += 1;
  }
  return n;
}

/** Der Montag in `wochen` Wochen, plus `tage` Tage, als `JJJJ-MM-TT`. */
function montagIn(wochen: number, tage = 0): string {
  const d = tagAus(heuteIso());
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + wochen * 7 + tage);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const def: AppDef = {
  id: 'urlaub',
  titel: t('Urlaubsanträge', 'Leave requests'),
  einzahl: t('Antrag', 'Request'),
  neuText: t('Urlaub beantragen', 'Request leave'),
  satz: () =>
    t(
      'Beantragen, genehmigen und sehen, wer wann fehlt. Genehmigt wird von der Betriebsleitung.',
      'Request, approve and see who is away when. Operations management approves.'
    ),
  startStand: 'beantragt',
  frist: 'von',
  titelVon: e => `${name(Number(e.felder.person))} · ${artText(e.felder.art)}`,
  nebenVon: e => `${zeitraum(e)} · ${tageText(Number(e.felder.tage))} · ${abteilung(e)}`,
  felder: () => [
    {
      key: 'person',
      titel: t('Person', 'Person'),
      art: 'auswahl',
      pflicht: true,
      optionen: PERSONEN.map(p => [String(p.id), `${p.vorname} ${p.nachname}`]),
      anzeigen: w => (
        <StammLink art="person" id={Number(w)}>
          {name(Number(w))}, {tx(person(Number(w)).aufgabe)}
        </StammLink>
      ),
    },
    {
      key: 'art',
      titel: t('Art', 'Type'),
      art: 'auswahl',
      pflicht: true,
      optionen: ARTEN,
      anzeigen: w => artText(w),
    },
    { key: 'von', titel: t('Von', 'From'), art: 'datum', pflicht: true, anzeigen: w => datum(w) },
    { key: 'bis', titel: t('Bis', 'To'), art: 'datum', pflicht: true, anzeigen: w => datum(w) },
    {
      key: 'tage',
      titel: t('Arbeitstage', 'Working days'),
      art: 'zahl',
      nurAnzeige: true,
      anzeigen: w => tageText(Number(w)),
    },
    {
      key: 'vertretung',
      titel: t('Vertretung', 'Cover'),
      art: 'auswahl',
      pflicht: true,
      optionen: PERSONEN.map(p => [String(p.id), `${p.vorname} ${p.nachname}`]),
      anzeigen: w => (
        <StammLink art="person" id={Number(w)}>
          {name(Number(w))}
        </StammLink>
      ),
    },
    { key: 'notiz', titel: t('Bemerkung', 'Note'), art: 'textlang' },
  ],
  vorbelegung: () => ({
    person: 16,
    art: 'urlaub',
    von: montagIn(3),
    bis: montagIn(3, 4),
    vertretung: 8,
  }),
  pruefen: f => {
    const aus: Record<string, string> = {};
    if (typeof f.von === 'string' && typeof f.bis === 'string') {
      if (f.bis < f.von) aus.bis = t('Liegt vor dem ersten Tag.', 'Is before the first day.');
      else if (arbeitstage(f.von, f.bis) === 0)
        aus.bis = t(
          'Der Zeitraum enthält keinen Arbeitstag.',
          'The period contains no working day.'
        );
      else {
        const p = person(Number(f.person));
        const tage = arbeitstage(f.von, f.bis);
        if (f.art === 'urlaub' && tage > p.urlaub)
          aus.bis = t(
            `${p.vorname} hat noch ${p.urlaub} Tage Resturlaub.`,
            `${p.vorname} has ${p.urlaub} days of leave left.`
          );
      }
      // Die Arbeitstage rechnet das Formular selbst.
      f.tage = f.bis >= f.von ? arbeitstage(f.von, f.bis) : 0;
    }
    if (f.person !== null && f.person === f.vertretung)
      aus.vertretung = t('Die Vertretung ist eine andere Person.', 'Cover must be another person.');
    return aus;
  },
  schritte: e =>
    e.stand === 'abgelehnt'
      ? [{ nach: 'beantragt', text: t('Neu beantragen', 'Request again'), symbol: Undo2 }]
      : [],
  kalender: {
    satz: t(
      'Wer wann fehlt. Genehmigt ist blau, beantragt umrandet; ein Klick öffnet den Antrag.',
      'Who is away when. Approved is blue, requested outlined; click to open the request.'
    ),
    termine: liste =>
      liste
        .filter(e => e.stand === 'genehmigt' || e.stand === 'beantragt')
        .map(e => ({
          e,
          von: String(e.felder.von),
          bis: String(e.felder.bis),
          text: `${person(Number(e.felder.person)).vorname} ${person(Number(e.felder.person)).nachname.slice(0, 1)}.`,
          ton: e.stand === 'genehmigt' ? ('fest' as const) : ('offen' as const),
        })),
    legende: [
      ['fest', t('Genehmigt', 'Approved')],
      ['offen', t('Beantragt, wartet auf Sie', 'Requested, waiting for you')],
    ],
    tagSatz: l => t(`${l.length} abwesend`, `${l.length} away`),
  },
  auswertung: {
    voraus: 180,
    rechnen: (alle, _ctx, z) => {
      const liste = alle.filter(e => imZeitraum(z, String(e.felder.von)));
      const gen = liste.filter(e => e.stand === 'genehmigt');
      const tage = (l: Eintrag[]) => l.reduce((s, e) => s + (Number(e.felder.tage) || 0), 0);
      const monate = proMonat(
        liste,
        e => String(e.felder.von),
        z.monate,
        {
          genehmigt: e => (e.stand === 'genehmigt' ? Number(e.felder.tage) || 0 : 0),
          beantragt: e => (e.stand === 'beantragt' ? Number(e.felder.tage) || 0 : 0),
        },
        3
      );
      // Bearbeitungszeit: vom Antrag bis zur Entscheidung, aus dem Verlauf.
      const dauer = alle
        .filter(e => e.stand !== 'beantragt' && e.verlauf.length > 1)
        .map(
          e =>
            (Date.parse(e.verlauf[e.verlauf.length - 1]!.am) - Date.parse(e.verlauf[0]!.am)) /
            86_400_000
        )
        .filter(n => n >= 0 && n < 60);
      const heute = heuteIso();
      const zukunft = (p: number, stand: string) =>
        alle
          .filter(
            e =>
              Number(e.felder.person) === p &&
              e.stand === stand &&
              e.felder.art === 'urlaub' &&
              String(e.felder.von) > heute
          )
          .reduce((s, e) => s + (Number(e.felder.tage) || 0), 0);
      return {
        kennzahlen: [
          {
            beschriftung: t('Abwesenheitstage', 'Days away'),
            wert: String(tage(gen)),
            fussnote: t(`genehmigt, ${gen.length} Anträge`, `approved, ${gen.length} requests`),
            verlauf: monate.map(m => Number(m.genehmigt)),
          },
          {
            beschriftung: t('Beantragt', 'Requested'),
            wert: String(tage(liste.filter(e => e.stand === 'beantragt'))),
            einheit: t('Tage', 'days'),
            fussnote: t('warten auf Ihre Freigabe', 'waiting for your approval'),
          },
          {
            beschriftung: t('Entschieden nach', 'Decided after'),
            wert: (dauer.length
              ? dauer.reduce((s, n) => s + n, 0) / dauer.length
              : 0
            ).toLocaleString(t('de-DE', 'en-GB'), { maximumFractionDigits: 1 }),
            einheit: t('Tagen', 'days'),
            fussnote: t('im Schnitt vom Antrag an', 'on average from the request'),
          },
          {
            beschriftung: t('Quote je Kopf', 'Per head'),
            wert: (tage(gen) / PERSONEN.length).toLocaleString(t('de-DE', 'en-GB'), {
              maximumFractionDigits: 1,
            }),
            einheit: t('Tage', 'days'),
            fussnote: t(
              `bei ${PERSONEN.length} Personen im System`,
              `across ${PERSONEN.length} people`
            ),
          },
        ],
        teile: [
          {
            art: 'diagramm',
            breit: true,
            monatlich: true,
            titel: t('Abwesenheit je Monat', 'Absence per month'),
            d: {
              titel: t('Abwesenheit je Monat', 'Absence per month'),
              satz: t(
                `Arbeitstage nach Beginn des Urlaubs, ${z.text} und was schon geplant ist.`,
                `Working days by start of leave, ${z.text} and what is already planned.`
              ),
              art: 'balken',
              data: monate,
              series: [
                { key: 'genehmigt', name: t('Genehmigt', 'Approved'), unit: t(' Tage', ' days') },
                { key: 'beantragt', name: t('Beantragt', 'Requested'), unit: t(' Tage', ' days') },
              ],
            },
          },
          {
            art: 'rangliste',
            titel: t('Nach Abteilung', 'By department'),
            satz: t('Genehmigte Arbeitstage im Zeitraum.', 'Approved working days in the period.'),
            zeilen: ABTEILUNGEN.map(a => {
              const l = gen.filter(e => person(Number(e.felder.person)).abteilung === a.id);
              return {
                name: tx(a.name),
                wert: tage(l),
                text: t(`${tage(l)} Tage`, `${tage(l)} days`),
                neben: t(`${a.leute} Leute`, `${a.leute} people`),
              };
            })
              .filter(x => x.wert > 0)
              .sort((a, b) => b.wert - a.wert),
          },
          {
            art: 'tabelle',
            titel: t('Nach Art', 'By type'),
            kopf: [
              t('Art', 'Type'),
              t('Anträge', 'Requests'),
              t('Tage', 'Days'),
              t('Abgelehnt', 'Declined'),
            ],
            rechts: [1, 2, 3],
            zeilen: ARTEN.map(([k, text]) => {
              const l = liste.filter(e => e.felder.art === k);
              return [
                text,
                String(l.length),
                String(tage(l.filter(e => e.stand === 'genehmigt'))),
                String(l.filter(e => e.stand === 'abgelehnt').length),
              ];
            }),
          },
          {
            art: 'tabelle',
            breit: true,
            titel: t('Resturlaub je Person', 'Leave left per person'),
            satz: t(
              'Rest laut Personalakte, davon schon genehmigt oder beantragt; was frei bleibt, ist noch zu planen.',
              'Remaining per personnel file, of which approved or requested; what is left still needs planning.'
            ),
            kopf: [
              t('Person', 'Person'),
              t('Abteilung', 'Department'),
              t('Rest', 'Left'),
              t('Genehmigt', 'Approved'),
              t('Beantragt', 'Requested'),
              t('Frei', 'Free'),
            ],
            rechts: [2, 3, 4, 5],
            zeilen: PERSONEN.map(p => {
              const g = zukunft(p.id, 'genehmigt');
              const b = zukunft(p.id, 'beantragt');
              return [
                `${p.vorname} ${p.nachname}`,
                tx(ABTEILUNGEN.find(a => a.id === p.abteilung)?.name),
                String(p.urlaub),
                String(g),
                String(b),
                String(Math.max(0, p.urlaub - g - b)),
              ];
            }),
          },
        ],
      };
    },
  },
  csv: e => ({
    [t('Nummer', 'Number')]: e.nr,
    [t('Person', 'Person')]: name(Number(e.felder.person)),
    [t('Abteilung', 'Department')]: abteilung(e),
    [t('Art', 'Type')]: artText(e.felder.art),
    [t('Von', 'From')]: String(e.felder.von ?? ''),
    [t('Bis', 'To')]: String(e.felder.bis ?? ''),
    [t('Arbeitstage', 'Working days')]: String(e.felder.tage ?? ''),
    [t('Vertretung', 'Cover')]: name(Number(e.felder.vertretung)),
    [t('Stand', 'Status')]: e.stand,
  }),
};

starten(def);
