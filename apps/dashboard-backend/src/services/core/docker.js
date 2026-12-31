/**
 * Docker service module
 * Interacts with Docker daemon to get service statuses.
 * Connects via Docker Socket Proxy (DOCKER_HOST) or direct socket fallback.
 */

const Docker = require('dockerode');
const logger = require('../../utils/logger');
const { lokaleKiAn, KI_DIENSTE } = require('../../utils/bausteine');

// Create Docker client: prefer DOCKER_HOST (tcp://docker-proxy:2375), fallback to socket
function createDockerClient() {
  const dockerHost = process.env.DOCKER_HOST;
  if (dockerHost && dockerHost.startsWith('tcp://')) {
    const stripped = dockerHost.replace('tcp://', '');
    const [host, port] = stripped.split(':');
    logger.info(`Docker client connecting via proxy: ${host}:${port}`);
    return new Docker({ host, port: parseInt(port || '2375') });
  }
  return new Docker({ socketPath: dockerHost || '/var/run/docker.sock' });
}

const docker = createDockerClient();

// Service name mappings
const SERVICE_NAMES = {
  'llm-service': 'llm',
  'embedding-service': 'embeddings',
  'postgres-db': 'postgres',
  'dashboard-backend': 'dashboard_backend',
  'dashboard-frontend': 'dashboard_frontend',
  'metrics-collector': 'metrics',
  'self-healing-agent': 'self_healing',
  'reverse-proxy': 'proxy',
};

/**
 * Die Dienste, die dieses Geraet faehrt. Ohne lokale KI fehlen die beiden
 * KI-Dienste ganz: `unknown` in der Liste laese sich wie eine Stoerung.
 */
function dienstNamen() {
  if (lokaleKiAn()) {
    return SERVICE_NAMES;
  }
  return Object.fromEntries(
    Object.entries(SERVICE_NAMES).filter(([container]) => !KI_DIENSTE.includes(container))
  );
}

/**
 * Get status of all relevant services
 */
async function getAllServicesStatus() {
  const statuses = {};
  const namen = dienstNamen();

  try {
    const containers = await docker.listContainers({ all: true });

    // Initialize all services as unknown
    Object.values(namen).forEach(name => {
      statuses[name] = { status: 'unknown', health: 'unknown' };
    });

    containers.forEach(container => {
      const containerName = container.Names[0].replace('/', '');

      // Try exact match first, then try to match by suffix (handles prefixed container names)
      let serviceName = namen[containerName];
      if (!serviceName) {
        // Check if container name ends with a known service name (e.g., "e4ba42a12982_postgres-db" -> "postgres-db")
        for (const [knownName, mappedName] of Object.entries(namen)) {
          if (containerName.endsWith(knownName) || containerName.endsWith('_' + knownName)) {
            serviceName = mappedName;
            break;
          }
        }
      }

      if (serviceName) {
        let status = 'unknown';
        let health = 'unknown';

        // Map Docker state to our status
        if (container.State === 'running') {
          status = 'healthy';

          // Check health status if available
          if (container.Status.includes('(healthy)')) {
            health = 'healthy';
          } else if (container.Status.includes('(unhealthy)')) {
            status = 'failed';
            health = 'unhealthy';
          } else if (container.Status.includes('(starting)')) {
            status = 'starting';
            health = 'starting';
          }
        } else if (container.State === 'restarting') {
          status = 'restarting';
          health = 'restarting';
        } else if (container.State === 'exited') {
          status = 'exited';
          health = 'failed';
        } else if (container.State === 'paused') {
          status = 'paused';
          health = 'paused';
        }

        statuses[serviceName] = {
          status,
          health,
          state: container.State,
          containerName,
        };
      }
    });

    return statuses;
  } catch (error) {
    logger.error(`Error getting service statuses: ${error.message}`);
    return statuses;
  }
}

/**
 * Restart a container
 */
async function restartContainer(containerName) {
  try {
    const container = docker.getContainer(containerName);
    await container.restart();
    logger.info(`Container ${containerName} restarted successfully`);
    return true;
  } catch (error) {
    logger.error(`Error restarting container ${containerName}: ${error.message}`);
    return false;
  }
}

module.exports = {
  docker,
  getAllServicesStatus,
  restartContainer,
};
