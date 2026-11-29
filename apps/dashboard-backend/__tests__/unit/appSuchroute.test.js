/**
 * `hatSuchroute` (J58, M7): das Geraet sagt je Stand `suche: true`, wenn das
 * Manifest im Feld `agent` die Route `GET suche` nennt -- und nur dann.
 */
jest.mock('../../src/database', () => ({ query: jest.fn(), transaction: jest.fn() }));
jest.mock('../../src/utils/logger', () => ({
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
  debug: jest.fn(),
}));

const { hatSuchroute } = require('../../src/services/app/appStore');

const suche = {
  method: 'GET',
  path: 'suche',
  purpose: 'Datensätze suchen',
  params: [
    { name: 'q', type: 'string', required: true },
    { name: 'limit', type: 'integer', required: false },
  ],
  writes: false,
};

describe('hatSuchroute', () => {
  test('GET suche im Feld agent: ja', () => {
    expect(hatSuchroute({ agent: [suche] })).toBe(true);
  });
  test('kein agent, leeres agent, andere Wege: nein', () => {
    expect(hatSuchroute({})).toBe(false);
    expect(hatSuchroute(null)).toBe(false);
    expect(hatSuchroute({ agent: [] })).toBe(false);
    expect(hatSuchroute({ agent: [{ ...suche, path: 'lage' }] })).toBe(false);
    expect(hatSuchroute({ agent: [{ ...suche, method: 'POST' }] })).toBe(false);
  });
});
