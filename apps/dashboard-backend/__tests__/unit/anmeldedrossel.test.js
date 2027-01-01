/** Die Anmeldedrossel zaehlt je Herkunft und nur echte Fehlversuche (J75). */
process.env.JWT_SECRET =
  process.env.JWT_SECRET || 'test-secret-key-for-jwt-testing-minimum-32-chars';
process.env.RATE_LIMIT_ENABLED = 'true';

jest.mock('../../src/database', () => ({ query: jest.fn() }));
jest.mock('../../src/utils/logger', () => ({
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
  debug: jest.fn(),
}));

const express = require('express');
const cookieParser = require('cookie-parser');
const request = require('supertest');
const { loginLimiter } = require('../../src/middleware/rateLimit');
const { errorHandler } = require('../../src/middleware/errorHandler');
const { UnauthorizedError, ZweiterFaktorError } = require('../../src/utils/errors');
const bekanntesGeraet = require('../../src/services/auth/bekanntesGeraet');

const app = express();
app.set('trust proxy', 1);
app.use(cookieParser());
app.post('/falsch', loginLimiter, (req, res, next) => next(new UnauthorizedError('nein')));
app.post('/code', loginLimiter, (req, res, next) => next(new ZweiterFaktorError('Code bitte')));
app.use(errorHandler);

const status = async (weg, ip, cookie = '') =>
  (await request(app).post(weg).set('X-Forwarded-For', ip).set('Cookie', cookie)).status;

afterAll(() => {
  process.env.RATE_LIMIT_ENABLED = 'false';
});

test('dreissig Fehlversuche sperren nur diese Adresse, den bekannten Browser nicht', async () => {
  for (let i = 0; i < 30; i += 1) {
    expect(await status('/falsch', '203.0.113.1')).toBe(401);
  }
  expect(await status('/falsch', '203.0.113.1')).toBe(429);
  expect(await status('/falsch', '203.0.113.2')).toBe(401);

  const { name, wert } = bekanntesGeraet.cookieFuer({ id: 1, password_hash: 'x' }, null);
  expect(await status('/falsch', '203.0.113.1', `${name}=${wert}`)).toBe(401);
  // Viele Cookies desselben Kontos geben zusammen nur EINEN weiteren Zaehler.
  for (let i = 0; i < 29; i += 1) {
    const neu = bekanntesGeraet.cookieFuer({ id: 1, password_hash: 'x' });
    expect(await status('/falsch', '203.0.113.1', `${neu.name}=${neu.wert}`)).toBe(401);
  }
  const weiteres = bekanntesGeraet.cookieFuer({ id: 1, password_hash: 'x' });
  expect(await status('/falsch', '203.0.113.1', `${weiteres.name}=${weiteres.wert}`)).toBe(429);
  // Anderswo trifft das den Inhaber nicht.
  expect(await status('/falsch', '203.0.113.4', `${name}=${wert}`)).toBe(401);
  // Ein ausgedachtes Cookie ist kein bekannter Browser.
  expect(await status('/falsch', '203.0.113.1', `${name}=ausgedacht`)).toBe(429);
});

test('die Rueckfrage nach dem Code ist kein Fehlversuch', async () => {
  for (let i = 0; i < 35; i += 1) {
    expect(await status('/code', '203.0.113.3')).toBe(401);
  }
});
