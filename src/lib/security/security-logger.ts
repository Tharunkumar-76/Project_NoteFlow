/**
 * Structured Security Logger
 *
 * Outputs JSON-formatted security events to stderr, which is the standard
 * output target for production log aggregators (CloudWatch, Datadog, etc.).
 *
 * Also includes a lightweight anomaly detector that flags IPs with
 * suspiciously high failure rates.
 */

// ── Event Types ─────────────────────────────────────────────────────────────

export type SecurityEventType =
  | 'AUTH_LOGIN_SUCCESS'
  | 'AUTH_LOGIN_FAILURE'
  | 'AUTH_REGISTER'
  | 'AUTH_LOCKOUT'
  | 'RATE_LIMIT_HIT'
  | 'API_ERROR'
  | 'SUSPICIOUS_ACTIVITY';

export type LogLevel = 'info' | 'warn' | 'error' | 'critical';

export interface SecurityEvent {
  timestamp: string;
  level: LogLevel;
  event: SecurityEventType;
  ip: string;
  userId?: string;
  path?: string;
  method?: string;
  statusCode?: number;
  message?: string;
  metadata?: Record<string, unknown>;
}

// ── Core Logger ─────────────────────────────────────────────────────────────

function emitLog(entry: SecurityEvent): void {
  const line = JSON.stringify(entry);
  // stderr is the standard channel for structured production logs
  process.stderr.write(`[SECURITY] ${line}\n`);
}

function buildEvent(
  level: LogLevel,
  event: SecurityEventType,
  ip: string,
  overrides?: Partial<SecurityEvent>,
): SecurityEvent {
  return {
    timestamp: new Date().toISOString(),
    level,
    event,
    ip,
    ...overrides,
  };
}

// ── Public API ──────────────────────────────────────────────────────────────

export const securityLog = {
  /** Successful login */
  loginSuccess(ip: string, userId: string) {
    emitLog(buildEvent('info', 'AUTH_LOGIN_SUCCESS', ip, { userId }));
  },

  /** Failed login attempt */
  loginFailure(ip: string, userId: string, reason?: string) {
    emitLog(buildEvent('warn', 'AUTH_LOGIN_FAILURE', ip, { userId, message: reason }));
    anomalyTracker.record(ip, 'AUTH_LOGIN_FAILURE');
  },

  /** Account locked after too many failures */
  accountLockout(ip: string, userId: string) {
    emitLog(buildEvent('warn', 'AUTH_LOCKOUT', ip, { userId, message: 'Account locked due to repeated failed attempts' }));
    anomalyTracker.record(ip, 'AUTH_LOCKOUT');
  },

  /** New user registration */
  register(ip: string, userId: string) {
    emitLog(buildEvent('info', 'AUTH_REGISTER', ip, { userId }));
  },

  /** Rate limiter triggered */
  rateLimitHit(ip: string, path: string) {
    emitLog(buildEvent('warn', 'RATE_LIMIT_HIT', ip, { path, message: 'Rate limit exceeded' }));
    anomalyTracker.record(ip, 'RATE_LIMIT_HIT');
  },

  /** API error (5xx) */
  apiError(ip: string, path: string, method: string, statusCode: number, error?: string) {
    emitLog(buildEvent('error', 'API_ERROR', ip, { path, method, statusCode, message: error }));
  },

  /** Suspicious activity flagged by the anomaly detector or custom logic */
  suspicious(ip: string, reason: string, metadata?: Record<string, unknown>) {
    emitLog(buildEvent('critical', 'SUSPICIOUS_ACTIVITY', ip, { message: reason, metadata }));
  },
};

// ── Anomaly Detector ────────────────────────────────────────────────────────

interface AnomalyRecord {
  failures: number;
  rateLimits: number;
  lockouts: number;
  windowStart: number;
}

const ANOMALY_WINDOW_MS = 5 * 60 * 1000;       // 5-minute rolling window
const FAILURE_THRESHOLD = 10;                   // failures per window to flag
const RATE_LIMIT_THRESHOLD = 5;                 // rate-limit hits per window
const anomalyMap = new Map<string, AnomalyRecord>();

const anomalyTracker = {
  record(ip: string, event: SecurityEventType) {
    const now = Date.now();
    let rec = anomalyMap.get(ip);

    // Reset if window expired
    if (!rec || now - rec.windowStart > ANOMALY_WINDOW_MS) {
      rec = { failures: 0, rateLimits: 0, lockouts: 0, windowStart: now };
    }

    if (event === 'AUTH_LOGIN_FAILURE') rec.failures++;
    if (event === 'RATE_LIMIT_HIT') rec.rateLimits++;
    if (event === 'AUTH_LOCKOUT') rec.lockouts++;

    anomalyMap.set(ip, rec);

    // Check thresholds
    if (rec.failures >= FAILURE_THRESHOLD) {
      securityLog.suspicious(ip, `High login failure rate: ${rec.failures} failures in ${ANOMALY_WINDOW_MS / 1000}s`, {
        failures: rec.failures,
        rateLimits: rec.rateLimits,
        lockouts: rec.lockouts,
      });
      // Reset to avoid alert flooding
      rec.failures = 0;
    }

    if (rec.rateLimits >= RATE_LIMIT_THRESHOLD) {
      securityLog.suspicious(ip, `Excessive rate-limit hits: ${rec.rateLimits} in ${ANOMALY_WINDOW_MS / 1000}s`, {
        rateLimits: rec.rateLimits,
      });
      rec.rateLimits = 0;
    }
  },
};

// Periodic cleanup to prevent memory leaks
if (typeof setInterval !== 'undefined') {
  setInterval(() => {
    const now = Date.now();
    for (const [ip, rec] of Array.from(anomalyMap.entries())) {
      if (now - rec.windowStart > ANOMALY_WINDOW_MS) {
        anomalyMap.delete(ip);
      }
    }
  }, 5 * 60 * 1000).unref?.();
}
