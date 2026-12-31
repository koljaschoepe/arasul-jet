/**
 * Unit tests for System Routes
 *
 * Tests system endpoints:
 * - GET /api/system/status (public)
 * - GET /api/system/info (public)
 * - GET /api/system/network (public)
 * - GET /api/system/thresholds (public)
 */

const request = require('supertest');

// Mock bcrypt to avoid native addon loading issues in test environment
jest.mock('bcrypt', () => ({
  hash: jest.fn().mockResolvedValue('hashed'),
  compare: jest.fn().mockResolvedValue(true),
  hashSync: jest.fn().mockReturnValue('hashed'),
}));

// Mock dockerode to avoid Docker socket connection in tests
jest.mock('dockerode', () => {
  return jest.fn().mockImplementation(() => ({
    listContainers: jest.fn().mockResolvedValue([]),
  }));
});

// Mock auth middleware
jest.mock('../../src/middleware/auth', () => ({
  requireAuth: (req, res, next) => {
    req.user = { id: 1, username: 'admin', role: 'admin' };
    next();
  },
  requireRole: () => (req, res, next) => next(),
  ROLLEN: ['admin', 'mitarbeiter'],
  optionalAuth: (req, res, next) => next(),
}));

jest.mock('../../src/database', () => ({
  query: jest.fn(),
  initialize: jest.fn().mockResolvedValue(true),
  getPoolStats: jest.fn().mockReturnValue({ total: 10, idle: 5, waiting: 0 }),
}));

jest.mock('../../src/utils/logger', () => ({
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
  debug: jest.fn(),
}));

// Mock dockerService
jest.mock('../../src/services/core/docker', () => ({
  getAllServicesStatus: jest.fn(),
}));

// Mock hardware utils - getGpuInfo returns unavailable GPU by default in test env,
// which adds a warning and changes status from OK to WARNING
jest.mock('../../src/utils/hardware', () => ({
  detectDevice: jest.fn().mockResolvedValue({ type: 'generic', name: 'Generic Linux' }),
  getGpuInfo: jest.fn().mockResolvedValue({ available: true, name: 'Test GPU' }),
  getLlmRamGB: jest.fn().mockReturnValue(32),
}));

// Mock axios
jest.mock('axios', () => ({
  get: jest.fn(),
}));

// Mock child_process - uses execFile (not exec) to prevent shell injection
// Note: promisify adds callback as last arg, so detect it dynamically
jest.mock('child_process', () => ({
  execFile: jest.fn((...allArgs) => {
    const cb =
      typeof allArgs[allArgs.length - 1] === 'function' ? allArgs[allArgs.length - 1] : null;
    if (cb) cb(null, { stdout: '5.1.2', stderr: '' });
    return {};
  }),
  exec: jest.fn((...allArgs) => {
    const cb =
      typeof allArgs[allArgs.length - 1] === 'function' ? allArgs[allArgs.length - 1] : null;
    if (cb) cb(null, { stdout: '', stderr: '' });
    return {};
  }),
}));

// Mock fs.promises while preserving the rest of the fs module
// (node-pre-gyp used by bcrypt needs fs.existsSync)
jest.mock('fs', () => {
  const realFs = jest.requireActual('fs');
  return {
    ...realFs,
    promises: {
      ...realFs.promises,
      readFile: jest.fn(),
    },
  };
});

const db = require('../../src/database');
const dockerService = require('../../src/services/core/docker');
const axios = require('axios');
const childProcess = require('child_process');
const fs = require('fs');
const { app } = require('../../src/server');

// Helper: set up healthy service mock
function mockHealthyServices() {
  dockerService.getAllServicesStatus.mockResolvedValue({
    llm: { status: 'healthy' },
    embeddings: { status: 'healthy' },
    postgres: { status: 'healthy' },
    self_healing: { status: 'healthy' },
  });
}

// Helper: set up normal metrics mock (CPU 45%)
function mockNormalMetrics() {
  db.query.mockImplementation(query => {
    if (query.includes('metrics_cpu')) {
      return Promise.resolve({
        rows: [{ cpu: 45, ram: 55, gpu: 30, temperature: 50, disk_percent: 40 }],
      });
    }
    if (query.includes('self_healing_events')) {
      return Promise.resolve({ rows: [] });
    }
    return Promise.resolve({ rows: [] });
  });
}

describe('System Routes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ============================================================================
  // GET /api/system/status
  // ============================================================================
  describe('GET /api/system/status', () => {
    test('should return OK status when all services healthy', async () => {
      mockHealthyServices();
      mockNormalMetrics();

      const response = await request(app).get('/api/system/status');

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('status', 'OK');
      expect(response.body).toHaveProperty('llm', 'healthy');
      expect(response.body).toHaveProperty('embeddings', 'healthy');
      expect(response.body).toHaveProperty('postgres', 'healthy');
      expect(response.body).toHaveProperty('self_healing_active', true);
      expect(response.body).toHaveProperty('warnings');
      expect(response.body).toHaveProperty('criticals');
      expect(response.body.warnings).toHaveLength(0);
      expect(response.body.criticals).toHaveLength(0);
      expect(response.body).toHaveProperty('timestamp');
    });

    // J66: ohne lokale KI fehlen Modell, Einbettung und Grafikkarte mit Absicht.
    test('ohne lokale KI: OK ohne Warnung, auch ohne Grafikkarte', async () => {
      const vorher = process.env.COMPOSE_PROFILES;
      const { getGpuInfo } = require('../../src/utils/hardware');
      const axiosGet = axios.get;
      dockerService.getAllServicesStatus.mockResolvedValue({
        postgres: { status: 'healthy' },
        self_healing: { status: 'healthy' },
      });
      mockNormalMetrics();
      getGpuInfo.mockResolvedValue({ available: false });
      try {
        process.env.COMPOSE_PROFILES = 'firmenordner';
        const ohne = await request(app).get('/api/system/status');
        expect(ohne.body).toMatchObject({
          status: 'OK',
          lokale_ki: false,
          llm: 'nicht_gewaehlt',
          embeddings: 'nicht_gewaehlt',
          warnings: [],
        });
        db.healthCheck = jest.fn().mockResolvedValue({ healthy: true, latency: 1 });
        const gesund = await request(app).get('/api/health?detail=true');
        expect(gesund.body.status).toBe('OK');
        expect(gesund.body.checks.ollama).toEqual({ status: 'nicht_gewaehlt' });
        expect(axiosGet).not.toHaveBeenCalled();

        process.env.COMPOSE_PROFILES = 'lokale-ki';
        const mit = await request(app).get('/api/system/status');
        expect(mit.body).toMatchObject({ status: 'WARNING', lokale_ki: true, llm: 'unknown' });
      } finally {
        getGpuInfo.mockResolvedValue({ available: true, name: 'Test GPU' });
        if (vorher === undefined) {
          delete process.env.COMPOSE_PROFILES;
        } else {
          process.env.COMPOSE_PROFILES = vorher;
        }
      }
    });

    test('should return WARNING when CPU is high', async () => {
      mockHealthyServices();

      db.query.mockImplementation(query => {
        if (query.includes('metrics_cpu')) {
          return Promise.resolve({
            rows: [{ cpu: 85, ram: 55, gpu: 30, temperature: 50, disk_percent: 40 }],
          });
        }
        if (query.includes('self_healing_events')) {
          return Promise.resolve({ rows: [] });
        }
        return Promise.resolve({ rows: [] });
      });

      const response = await request(app).get('/api/system/status');

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('WARNING');
      expect(response.body.warnings).toContain('CPU usage high');
      expect(response.body.criticals).toHaveLength(0);
    });

    test('should return CRITICAL when a service is down', async () => {
      dockerService.getAllServicesStatus.mockResolvedValue({
        llm: { status: 'exited' },
        embeddings: { status: 'healthy' },
        postgres: { status: 'healthy' },
        self_healing: { status: 'healthy' },
      });
      mockNormalMetrics();

      const response = await request(app).get('/api/system/status');

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('CRITICAL');
      expect(response.body.criticals).toContain('llm is down');
      expect(response.body).toHaveProperty('llm', 'exited');
    });

    test('should return WARNING when a service is restarting', async () => {
      dockerService.getAllServicesStatus.mockResolvedValue({
        llm: { status: 'restarting' },
        embeddings: { status: 'healthy' },
        postgres: { status: 'healthy' },
        self_healing: { status: 'healthy' },
      });
      mockNormalMetrics();

      const response = await request(app).get('/api/system/status');

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('WARNING');
      expect(response.body.warnings).toContain('llm is restarting');
    });

    test('should include last self-healing event when present', async () => {
      mockHealthyServices();

      db.query.mockImplementation(query => {
        if (query.includes('metrics_cpu')) {
          return Promise.resolve({
            rows: [{ cpu: 45, ram: 55, gpu: 30, temperature: 50, disk_percent: 40 }],
          });
        }
        if (query.includes('self_healing_events')) {
          return Promise.resolve({
            rows: [
              {
                event_type: 'service_restart',
                severity: 'WARNING',
                description: 'Restarted llm-service due to OOM',
                timestamp: new Date().toISOString(),
              },
            ],
          });
        }
        return Promise.resolve({ rows: [] });
      });

      const response = await request(app).get('/api/system/status');

      expect(response.status).toBe(200);
      expect(response.body.last_self_healing_event).toBe('Restarted llm-service due to OOM');
    });

    test('should report self_healing_active as false when self_healing service is not healthy', async () => {
      dockerService.getAllServicesStatus.mockResolvedValue({
        llm: { status: 'healthy' },
        embeddings: { status: 'healthy' },
        postgres: { status: 'healthy' },
        self_healing: { status: 'exited' },
      });
      mockNormalMetrics();

      const response = await request(app).get('/api/system/status');

      expect(response.status).toBe(200);
      expect(response.body.self_healing_active).toBe(false);
    });
  });

  // ============================================================================
  // GET /api/system/info
  // ============================================================================
  describe('GET /api/system/info', () => {
    test('should return version and uptime info', async () => {
      // execFile mock is set at module level - returns '5.1.2' for dpkg-query
      const response = await request(app).get('/api/system/info');

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('version');
      expect(response.body).toHaveProperty('build_hash');
      expect(response.body).toHaveProperty('jetpack_version');
      expect(response.body).toHaveProperty('uptime_seconds');
      expect(response.body).toHaveProperty('hostname');
      expect(response.body).toHaveProperty('timestamp');
      expect(typeof response.body.uptime_seconds).toBe('number');
    });

    test('should return jetpack version from dpkg-query via execFile', async () => {
      // Reset execFile to return a known JetPack version
      childProcess.execFile.mockImplementationOnce((...allArgs) => {
        const cb =
          typeof allArgs[allArgs.length - 1] === 'function' ? allArgs[allArgs.length - 1] : null;
        const cmd = allArgs[0];
        const args = allArgs[1];
        expect(cmd).toBe('dpkg-query');
        expect(Array.isArray(args)).toBe(true);
        expect(args).toContain('nvidia-jetpack');
        if (cb) cb(null, { stdout: '5.1.2-b104', stderr: '' });
        return {};
      });

      const response = await request(app).get('/api/system/info');

      expect(response.status).toBe(200);
      expect(response.body.jetpack_version).toBe('5.1.2-b104');
    });

    test('should return unknown jetpack version when dpkg-query fails', async () => {
      childProcess.execFile.mockImplementationOnce((...allArgs) => {
        const cb =
          typeof allArgs[allArgs.length - 1] === 'function' ? allArgs[allArgs.length - 1] : null;
        if (cb) cb(new Error('dpkg-query: package not found'), null);
        return {};
      });

      const response = await request(app).get('/api/system/info');

      expect(response.status).toBe(200);
      expect(response.body.jetpack_version).toBe('unknown');
    });

    test('should use execFile (not exec) for dpkg-query to prevent shell injection', async () => {
      await request(app).get('/api/system/info');

      // Verify execFile was called with an array of args (not a shell string)
      const execFileCalls = childProcess.execFile.mock.calls;
      expect(execFileCalls.length).toBeGreaterThan(0);

      const [cmd, args] = execFileCalls[0];
      expect(cmd).toBe('dpkg-query');
      expect(Array.isArray(args)).toBe(true);
      // Array args means no shell interpolation - shell injection is not possible
      expect(args[0]).toBe('-W');
      expect(args[args.length - 1]).toBe('nvidia-jetpack');
    });
  });

  // ============================================================================
  // GET /api/system/network
  // ============================================================================
  describe('GET /api/system/network', () => {
    test('should return IP addresses and connectivity info', async () => {
      // ping succeeds: execFile callback gets null error
      childProcess.execFile.mockImplementation((...allArgs) => {
        const cb =
          typeof allArgs[allArgs.length - 1] === 'function' ? allArgs[allArgs.length - 1] : null;
        if (cb) cb(null, { stdout: '', stderr: '' });
        return {};
      });

      const response = await request(app).get('/api/system/network');

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('ip_addresses');
      expect(Array.isArray(response.body.ip_addresses)).toBe(true);
      expect(response.body).toHaveProperty('mdns', 'arasul.local');
      expect(response.body).toHaveProperty('internet_reachable');
      expect(response.body).toHaveProperty('timestamp');
    });

    test('nennt den Zugang, und auf einem Gerät von früher keinen', async () => {
      const vorher = process.env.ARASUL_ZUGANG;
      try {
        process.env.ARASUL_ZUGANG = 'privat';
        expect((await request(app).get('/api/system/network')).body.zugang).toBe('privat');
        process.env.ARASUL_ZUGANG = '';
        expect((await request(app).get('/api/system/network')).body.zugang).toBeNull();
      } finally {
        if (vorher === undefined) delete process.env.ARASUL_ZUGANG;
        else process.env.ARASUL_ZUGANG = vorher;
      }
    });

    test('should report internet_reachable false when ping fails', async () => {
      childProcess.execFile.mockImplementation((...allArgs) => {
        const cb =
          typeof allArgs[allArgs.length - 1] === 'function' ? allArgs[allArgs.length - 1] : null;
        const cmd = allArgs[0];
        if (cmd === 'ping') {
          if (cb) cb(new Error('ping: connect: Network is unreachable'), null);
        } else {
          if (cb) cb(null, { stdout: '5.1.2', stderr: '' });
        }
        return {};
      });

      axios.get.mockRejectedValue(new Error('Connection refused'));

      const response = await request(app).get('/api/system/network');

      expect(response.status).toBe(200);
      expect(response.body.internet_reachable).toBe(false);
    });

    test('should use execFile (not exec) for ping to prevent shell injection', async () => {
      childProcess.execFile.mockImplementation((...allArgs) => {
        const cb =
          typeof allArgs[allArgs.length - 1] === 'function' ? allArgs[allArgs.length - 1] : null;
        if (cb) cb(null, { stdout: '', stderr: '' });
        return {};
      });
      axios.get.mockRejectedValue(new Error('ECONNREFUSED'));

      await request(app).get('/api/system/network');

      const pingCall = childProcess.execFile.mock.calls.find(([cmd]) => cmd === 'ping');
      expect(pingCall).toBeDefined();

      const [cmd, args] = pingCall;
      expect(cmd).toBe('ping');
      // Args must be an array (not a shell string) - no shell injection possible
      expect(Array.isArray(args)).toBe(true);
      // Last arg should be the literal IP, not a shell expression
      expect(args[args.length - 1]).toBe('8.8.8.8');
    });
  });

  // ============================================================================
  // POST /api/system/reload-config -- gestrichen (04.10.2026)
  // ============================================================================
  // Der Weg lud nichts neu und antwortete trotzdem „reloaded"; `./arasul
  // reload-config` rief ihn ohne Anmeldung und warnte deshalb immer.
  describe('POST /api/system/reload-config', () => {
    test('gibt es nicht mehr', async () => {
      const response = await request(app).post('/api/system/reload-config');
      expect(response.status).toBe(404);
    });
  });

  /**
   * Der Einrichtungsassistent ist mit Phase D4 gestrichen (28.08.2026).
   *
   * Hier standen zwei Proben darauf, dass `setup-complete` und `setup-skip`
   * keine abgeschriebene Schrittnummer mehr schreiben. Es gibt beide Wege
   * nicht mehr; die Begruendung steht in `routes/system/system.js`. Was
   * bleibt, ist die Probe, dass sie WIRKLICH weg sind -- ein Weg, den niemand
   * mehr baut, aber der noch antwortet, ist der Anfang seiner Rueckkehr.
   */
  describe('Kein Einrichtungsassistent mehr (D4)', () => {
    test.each([
      ['get', '/api/system/setup-status'],
      ['post', '/api/system/setup-complete'],
      ['put', '/api/system/setup-step'],
      ['post', '/api/system/setup-skip'],
    ])('%s %s gibt es nicht mehr', async (verb, pfad) => {
      const antwort = await request(app)[verb](pfad).send({});
      expect(antwort.status).toBe(404);
    });
  });
});
