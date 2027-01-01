/**
 * Nach dem Zurückholen auf einen anderen Server (J76): was mit dem Geheimnis
 * des alten verschlüsselt ist, wird auf das des neuen umgeschlüsselt.
 */

const fs = require('fs');
const path = require('path');

jest.mock('../../src/database', () => ({ query: jest.fn() }));
const db = require('../../src/database');
const { encryptToken, decryptToken } = require('../../src/utils/tokenCrypto');
const {
  SPALTEN,
  schluessleUm,
  unlesbareWerte,
} = require('../../src/services/betrieb/umschluesseln');

const ALT = 'geheimnis-des-alten-servers-0123456789';
const NEU = 'geheimnis-des-neuen-servers-0123456789';

function mit(geheimnis, text) {
  const vorher = process.env.JWT_SECRET;
  process.env.JWT_SECRET = geheimnis;
  try {
    return encryptToken(text);
  } finally {
    process.env.JWT_SECRET = vorher;
  }
}

let zeilen;
beforeEach(() => {
  process.env.JWT_SECRET = NEU;
  zeilen = { 'public.zweiter_faktor': [], 'public.ki_zugang': [] };
  db.query.mockReset();
  db.query.mockImplementation(async (sql, werte) => {
    const tabelle = /(?:FROM|UPDATE) (\S+)/.exec(sql)[1];
    const liste = zeilen[tabelle] ?? [];
    if (sql.startsWith('SELECT')) {
      return { rows: liste.map((wert, i) => ({ zeile: `(0,${i})`, wert })) };
    }
    liste[Number(/,(\d+)/.exec(werte[1])[1])] = werte[0];
    return { rowCount: 1 };
  });
});

test('Altes wird lesbar, Eigenes bleibt unangetastet, Fremdes wird gezählt', async () => {
  const eigenes = mit(NEU, 'schon-hier');
  zeilen['public.zweiter_faktor'] = [mit(ALT, 'GEHEIMNIS'), eigenes];
  zeilen['public.ki_zugang'] = [mit('ein-drittes-geheimnis-0123456789', 'x')];
  expect(await unlesbareWerte()).toBe(2);
  expect(await schluessleUm(ALT)).toEqual({ umgeschluesselt: 1, unlesbar: 1 });
  expect(decryptToken(zeilen['public.zweiter_faktor'][0])).toBe('GEHEIMNIS');
  expect(zeilen['public.zweiter_faktor'][1]).toBe(eigenes);
});

test('jede Datei, die `encryptToken` benutzt, hat ihre Spalte in der Liste', () => {
  const dienste = path.join(__dirname, '../../src');
  const dateien = fs
    .readdirSync(dienste, { recursive: true })
    .filter(n => n.endsWith('.js') && !/tokenCrypto|umschluesseln/.test(n))
    .filter(n => /\bencryptToken\(/.test(fs.readFileSync(path.join(dienste, n), 'utf8')))
    .sort();
  expect(dateien).toEqual([
    'services/app/appDatenbank.js',
    'services/auth/zweiterFaktor.js',
    'services/flows/flowSettings.js',
    'services/llm/kiZugang.js',
  ]);
  expect(SPALTEN).toHaveLength(dateien.length);
});
