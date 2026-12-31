/**
 * Lokale KI ist ein Baustein (J66): nicht gewählt heißt gesund, nicht gestört.
 */

const axios = require('axios');

jest.mock('../../src/utils/logger', () => ({
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
  debug: jest.fn(),
}));

const vorher = process.env.COMPOSE_PROFILES;
function profile(wert) {
  if (wert === undefined) {
    delete process.env.COMPOSE_PROFILES;
  } else {
    process.env.COMPOSE_PROFILES = wert;
  }
}
afterEach(() => {
  profile(vorher);
  jest.restoreAllMocks();
});

describe('bausteine', () => {
  const { lokaleKiAn, profilAn } = require('../../src/utils/bausteine');

  test.each([
    [undefined, true],
    ['', false],
    ['firmenordner,terminal', false],
    ['nicht-lokale-ki', false],
    ['lokale-ki', true],
    ['firmenordner, lokale-ki', true],
    ['*', true],
  ])('COMPOSE_PROFILES=%p: lokale KI %p', (wert, soll) => {
    profile(wert);
    expect(lokaleKiAn()).toBe(soll);
  });

  test('ein anderes Profil bleibt ohne Variable aus', () => {
    profile(undefined);
    expect(profilAn('firmenordner')).toBe(false);
  });
});

describe('ohne lokale KI', () => {
  test('der Start wartet nicht auf Ollama', async () => {
    profile('');
    const holen = jest.spyOn(axios, 'get');
    const readiness = require('../../src/services/llm/ollamaReadiness');
    const beginn = Date.now();
    await expect(readiness.initialize({ modelService: {} })).resolves.toMatchObject({
      uebersprungen: true,
    });
    expect(Date.now() - beginn).toBeLessThan(1000);
    expect(holen).not.toHaveBeenCalled();
  });

  test('die Diensteliste nennt die beiden KI-Dienste nicht', async () => {
    const container = name => ({
      Names: [`/${name}`],
      State: 'running',
      Status: 'Up 2 minutes (healthy)',
    });
    jest.resetModules();
    jest.doMock('dockerode', () =>
      jest.fn().mockImplementation(() => ({
        listContainers: jest.fn().mockResolvedValue([container('postgres-db')]),
      }))
    );
    const docker = require('../../src/services/core/docker');
    profile('');
    const ohne = await docker.getAllServicesStatus();
    expect(ohne).not.toHaveProperty('llm');
    expect(ohne).not.toHaveProperty('embeddings');
    expect(ohne).toHaveProperty('postgres');
    profile('lokale-ki');
    const mit = await docker.getAllServicesStatus();
    expect(mit).toHaveProperty('llm');
    expect(mit).toHaveProperty('embeddings');
  });
});
