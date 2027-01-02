/**
 * Nur lesen nach Ablauf der Lizenz und der Nachfrist (J63, Beschluss
 * 30.11.2026). Gemessen wird die Middleware selbst an einer kleinen
 * Express-App: lesende Wege gehen immer, schreibende halten mit 403
 * `NUR_LESEN` an, ausser den Ausnahmen (anmelden, Lizenz einspielen,
 * Sicherung ziehen, Ausweis, Darstellung) -- und ohne den Zustand geht alles.
 */
jest.mock('../../src/services/app/licenseService', () => ({ istNurLesen: jest.fn() }));

const express = require('express');
const request = require('supertest');
const licenseService = require('../../src/services/app/licenseService');
const { nurLesen, pruefeMethode } = require('../../src/middleware/nurLesen');
const { errorHandler } = require('../../src/middleware/errorHandler');

function baueApp() {
  const app = express();
  app.use(express.json());
  app.use('/api', nurLesen());
  app.use('/v1', nurLesen({ ausnahmen: false }));
  app.all(/.*/, (req, res) => res.json({ ok: true }));
  app.use(errorHandler);
  return app;
}

describe('nurLesen', () => {
  beforeEach(() => licenseService.istNurLesen.mockReset());

  it('ohne den Zustand geht jedes Schreiben durch', async () => {
    licenseService.istNurLesen.mockResolvedValue(false);
    const res = await request(baueApp()).post('/api/benutzer').send({});
    expect(res.status).toBe(200);
  });

  it('im Zustand gehen lesende Wege durch, ohne die Lizenz zu fragen', async () => {
    licenseService.istNurLesen.mockResolvedValue(true);
    const app = baueApp();
    for (const pfad of ['/api/apps', '/api/flows', '/api/backup/status']) {
      const res = await request(app).get(pfad);
      expect(res.status).toBe(200);
    }
    expect(licenseService.istNurLesen).not.toHaveBeenCalled();
  });

  it.each([
    ['post', '/api/benutzer'],
    ['put', '/api/settings/firmenname'],
    ['patch', '/api/apps/urlaub'],
    ['delete', '/api/apps/urlaub'],
    ['post', '/api/v1/external/deploy'],
    ['post', '/api/backup/wiederherstellung'],
    ['put', '/api/backup/ziel'],
    ['post', '/api/werksreset'],
    ['delete', '/api/license'],
    ['post', '/v1/chat/completions'],
  ])('im Zustand haelt %s %s mit 403 NUR_LESEN an', async (methode, pfad) => {
    licenseService.istNurLesen.mockResolvedValue(true);
    const res = await request(baueApp())[methode](pfad).send({});
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('NUR_LESEN');
    expect(res.body.error.message).toMatch(/nur zum Lesen/);
  });

  it.each([
    ['post', '/api/auth/login'],
    ['post', '/api/auth/logout'],
    ['post', '/api/license/activate'],
    ['post', '/api/backup/sicherung'],
    ['post', '/api/backup/ziel/schluessel'],
    ['post', '/api/ausweise'],
    ['put', '/api/darstellung'],
    ['post', '/api/werksreset/weitergabe'],
    ['delete', '/api/kit-schluessel/7'],
  ])('im Zustand bleibt %s %s offen', async (methode, pfad) => {
    licenseService.istNurLesen.mockResolvedValue(true);
    const res = await request(baueApp())[methode](pfad).send({});
    expect(res.status).toBe(200);
  });

  it('einen neuen Kit-Schluessel gibt es dann nicht (J83)', async () => {
    licenseService.istNurLesen.mockResolvedValue(true);
    const res = await request(baueApp()).post('/api/kit-schluessel').send({});
    expect(res.body.error.code).toBe('NUR_LESEN');
  });

  it('pruefeMethode haelt die Forward-Auth einer App nur bei schreibenden Methoden an', async () => {
    licenseService.istNurLesen.mockResolvedValue(true);
    await expect(pruefeMethode('GET')).resolves.toBeUndefined();
    await expect(pruefeMethode(undefined)).resolves.toBeUndefined();
    await expect(pruefeMethode('POST')).rejects.toMatchObject({ code: 'NUR_LESEN' });
    licenseService.istNurLesen.mockResolvedValue(false);
    await expect(pruefeMethode('DELETE')).resolves.toBeUndefined();
  });
});
