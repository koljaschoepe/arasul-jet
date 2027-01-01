# Self-Healing Agent

Autonomous service monitoring and recovery engine.

## Overview

| Property       | Value           |
| -------------- | --------------- |
| Port           | 9200 (internal) |
| Runtime        | Python 3.10+    |
| Check Interval | 10 seconds      |
| Strategy       | 4-tier recovery |

## Directory Structure

```
self-healing-agent/
├── start.sh                  # Entry point: starts healing_engine.py, nothing else
├── healing_engine.py         # Main recovery engine
├── gpu_recovery.py           # NVIDIA GPU error handling
├── heartbeat.py              # Service health checks
├── post_reboot_validation.py # Post-reboot system validation
├── verify_healing.py         # Manual verification tool
├── logger.py                 # Custom logging
├── requirements.txt          # Python dependencies
├── Dockerfile               # Container definition
└── tests/
    └── test_healing_mock.py  # Unit tests
```

## 4-Tier Recovery Strategy

### Category A: Service Down

Container healthcheck fails 3 consecutive times.

Docker also reports `unhealthy` the moment it stops a container, without a single
failed probe. The agent tells the two apart by `FailingStreak`: a container that
is only being stopped or restarted gets 60 seconds to come back healthy, then it
is healed like any other (`_nur_angehalten`).

**Actions (escalating):**

1. Restart container
2. Stop + Start container
3. Escalate to Category C

### Category B: Overload

Resource thresholds exceeded.

| Resource    | Warning | Critical |
| ----------- | ------- | -------- |
| CPU         | 80%     | 90%      |
| RAM         | 80%     | 90%      |
| GPU         | 90%     | 95%      |
| Temperature | 75°C    | 83°C     |
| Disk        | 80%     | 90%      |

**Actions (escalating):**

1. Clear service cache
2. Reset service session
3. Enable throttling
4. Restart service

**RAM overload has its own lever (Phase C8, 27.08.2026).** Bis B5 wurde hier
n8n angehalten; danach stand der Zweig ohne Hebel da und meldete nur. Seit C8
nimmt er das geladene Modell aus dem Speicher (`entlade_modelle` →
`POST /api/cache/clear` am `llm-service`), gebucht als `model_unload` in
`recovery_actions`. Der Idle-Unload nach `LLM_KEEP_ALIVE_SECONDS` bleibt
davon unberührt — er greift nach Ruhe, eine RAM-Überlast entsteht unter Last.

War kein Modell geladen, wird **kein** Erfolg gebucht: der Speicher liegt dann
woanders, und eine Erfolgsmeldung würde die Eskalation an einen Menschen
verhindern. 5. Escalate to Category C

### Category C: Critical

Multiple failures or system-level issues.

**Triggers:**

- Database connection lost
- 3+ service failures in 10 minutes

**Actions:**

1. Hard restart all affected services
2. Disk cleanup (temporary files)
3. Database vacuum
4. GPU reset (if needed)
5. Full system restart (all containers)

### Category D: Ultima Ratio

System-level emergency.

**Triggers:**

- Disk usage >97%
- Database inconsistent
- GPU permanently failed
- 3 critical events in 30 minutes

**Action:** System reboot (if enabled)

## Monitored Services

| Category    | Services                                                              |
| ----------- | --------------------------------------------------------------------- |
| System      | postgres-db, reverse-proxy, metrics-collector                         |
| Application | llm-service, embedding-service, dashboard-backend, dashboard-frontend |
| Self        | document-indexer                                                      |

## Environment Variables

| Variable                    | Default | Description              |
| --------------------------- | ------- | ------------------------ |
| SELF_HEALING_INTERVAL       | 10      | Check interval (seconds) |
| SELF_HEALING_ENABLED        | true    | Enable healing actions   |
| SELF_HEALING_REBOOT_ENABLED | false   | Enable system reboot     |
| DISK_WARNING_PERCENT        | 80      | Disk warning threshold   |
| DISK_CLEANUP_PERCENT        | 90      | Disk cleanup threshold   |
| DISK_CRITICAL_PERCENT       | 95      | Disk critical threshold  |
| DISK_REBOOT_PERCENT         | 97      | Disk reboot threshold    |
| CPU_OVERLOAD_THRESHOLD      | 90      | CPU critical threshold   |
| RAM_OVERLOAD_THRESHOLD      | 90      | RAM critical threshold   |
| GPU_OVERLOAD_THRESHOLD      | 95      | GPU critical threshold   |
| TEMP_THROTTLE_THRESHOLD     | 83      | Temperature throttle     |
| TEMP_RESTART_THRESHOLD      | 85      | Temperature restart      |

## Event Logging

All healing actions are logged to PostgreSQL:

```sql
INSERT INTO self_healing_events (
  event_type,
  severity,
  description,
  action_taken,
  timestamp
)
```

**Severity levels:** INFO, WARNING, CRITICAL

## GPU Recovery

Handles NVIDIA GPU errors:

- CUDA errors → GPU reset
- Driver failures → Container restart
- Memory leaks → Cache clear + restart
- Temperature throttling → Workload reduction

## Health Check

```bash
python heartbeat.py --test
```

Returns exit code 0 if healthy.

## Dependencies

- docker (7.0.0) - Docker API client
- psycopg2-binary (2.9.9) - PostgreSQL (with connection pooling)
- psutil (5.9.6) - System monitoring
- requests (2.31.0) - HTTP client
- python-dotenv (1.0.0) - Environment configuration

## Connection Pooling

Uses PostgreSQL connection pool to prevent connection exhaustion:

```python
# Pool configuration
MIN_CONNECTIONS = 1
MAX_CONNECTIONS = 5
```

This prevents the "too many connections" issue (HIGH-015 fix).

## Manual Verification

```bash
# Verify healing is working
python verify_healing.py

# Check specific service
docker exec self-healing-agent python -c "from healing_engine import check_service; check_service('llm-service')"
```

## Related Documentation

- [Self-Healing Implementation](../../docs/features/SELF_HEALING_IMPLEMENTATION.md) - Detailed strategy
- [Metrics Collector](../metrics-collector/README.md) - Source of threshold data
