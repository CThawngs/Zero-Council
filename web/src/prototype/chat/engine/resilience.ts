/**
 * Timeout racing, AbortSignal propagation, transient error detection, and failure classification
 * for individual advisor turns.
 */

import type { TurnFailureReason } from './types.ts';

export interface ClassifiedProviderError {
  status: number;
  code: string;
  upstreamStatus?: number;
  reason: TurnFailureReason;
}

const extractUpstreamStatus = (detail: string): number | undefined => {
  const match = /\b(400|401|402|403|404|408|429|500|502|503|504|520|521|522|524|529)\b/.exec(
    detail
  );
  return match ? Number(match[1]) : undefined;
};

/** Maps a raw provider/network error message to a structured HTTP status, error code, and UI reason. */
export const classifyProviderHttpError = (
  detail: string,
  isTimeout = false
): ClassifiedProviderError => {
  const upstreamStatus = extractUpstreamStatus(detail);
  if (isTimeout) {
    return { status: 504, code: 'PROVIDER_TIMEOUT', reason: 'timeout' };
  }
  if (
    !/\b(504|522|524)\b/.test(detail) &&
    /\b(PROVIDER_TIMEOUT|timed?\s*out|timeout|ETIMEDOUT|TimeoutError|UND_ERR_HEADERS_TIMEOUT|UND_ERR_BODY_TIMEOUT)\b/i.test(
      detail
    )
  ) {
    return { status: 504, code: 'PROVIDER_TIMEOUT', reason: 'timeout' };
  }
  if (
    /\b(PROVIDER_NOT_CONNECTED|KEY_NOT_FOUND|EMPTY_KEY|missing[_ -]?api[_ -]?key|no[_ -]?api[_ -]?key)\b/i.test(
      detail
    )
  ) {
    return { status: 404, code: 'PROVIDER_NOT_CONNECTED', reason: 'missing-key' };
  }
  if (
    /\b(401|403|PROVIDER_AUTH_FAILED|INVALID_KEY|API_KEY_INVALID|invalid[_ -]?api[_ -]?key|incorrect[_ -]?api[_ -]?key|unauthori[sz]ed|unauthenticated|authentication[_ -]?failed)\b/i.test(
      detail
    )
  ) {
    return {
      status: 502,
      code: 'PROVIDER_AUTH_FAILED',
      upstreamStatus: upstreamStatus === 401 || upstreamStatus === 403 ? upstreamStatus : undefined,
      reason: 'provider-auth',
    };
  }
  if (
    /\b(402|429|PROVIDER_RATE_LIMITED|RATE_LIMITED|rate[_ -]?limit|too many requests|INSUFFICIENT_CREDITS|insufficient[_ -]?balance|quota)\b/i.test(
      detail
    )
  ) {
    return {
      status: upstreamStatus === 402 ? 402 : 429,
      code: 'PROVIDER_RATE_LIMITED',
      upstreamStatus: upstreamStatus ?? 429,
      reason: 'rate-limit',
    };
  }
  if (
    /\b(503|520|521|522|524|529|PROVIDER_UNAVAILABLE|service[_ -]?unavailable|overloaded|overloaded_error|capacity|temporarily[_ -]?unavailable)\b/i.test(
      detail
    )
  ) {
    return {
      status: 503,
      code: 'PROVIDER_UNAVAILABLE',
      upstreamStatus: upstreamStatus ?? 503,
      reason: 'provider-unavailable',
    };
  }
  if (/\b(502|PROVIDER_BAD_GATEWAY|bad[_ -]?gateway)\b/i.test(detail)) {
    return {
      status: 502,
      code: 'PROVIDER_BAD_GATEWAY',
      upstreamStatus: upstreamStatus ?? 502,
      reason: 'provider-unavailable',
    };
  }
  if (/\b(504|PROVIDER_GATEWAY_TIMEOUT|gateway[_ -]?timeout)\b/i.test(detail)) {
    return {
      status: 504,
      code: 'PROVIDER_GATEWAY_TIMEOUT',
      upstreamStatus: upstreamStatus ?? 504,
      reason: 'provider-unavailable',
    };
  }
  if (
    /\b(NETWORK_ERROR|Failed to fetch|fetch failed|Load failed|NetworkError|network[_ -]?error|ERR_INTERNET_DISCONNECTED|ENOTFOUND|EAI_AGAIN|ECONNREFUSED|ECONNRESET|ENETUNREACH|EHOSTUNREACH|socket hang up)\b/i.test(
      detail
    )
  ) {
    return { status: 503, code: 'NETWORK_ERROR', reason: 'network-error' };
  }
  return {
    status: 502,
    code: 'PROVIDER_ERROR',
    ...(upstreamStatus ? { upstreamStatus } : {}),
    reason: 'provider-error',
  };
};

/** Categorizes raw provider/network failure messages into actionable UI failure reasons. */
export const classifyTurnFailureReason = (
  detail: string,
  isTimeout = false
): TurnFailureReason => classifyProviderHttpError(detail, isTimeout).reason;

export const isClientTimeoutError = (error: unknown, detail: string): boolean => {
  const name = (error as { name?: string } | null)?.name;
  if (name === 'TimeoutError') return true;
  if (/\b504\b/.test(detail)) return false;
  return /\b(timed?\s*out|timeout|ETIMEDOUT|UND_ERR_HEADERS_TIMEOUT|UND_ERR_BODY_TIMEOUT)\b/i.test(
    detail
  );
};

/**
 * True ONLY for fast-failing transient upstream blips (HTTP 429/502/503/504 or TCP/DNS reset).
 * Client/turn timeouts NEVER auto-retry because re-sending a slow reasoning prompt doubles spend.
 */
export const isTransient = (error: unknown): boolean => {
  const detail = error instanceof Error ? error.message : String(error);
  if (isClientTimeoutError(error, detail)) return false;
  return /\b(429|502|503|504|520|521|522|524|529|overloaded|service[_ -]?unavailable|PROVIDER_UNAVAILABLE|PROVIDER_BAD_GATEWAY|PROVIDER_GATEWAY_TIMEOUT|PROVIDER_RATE_LIMITED|NETWORK_ERROR|Failed to fetch|fetch failed|Load failed|NetworkError|rate[_ -]?limit|RATE_LIMITED|ECONNRESET|EAI_AGAIN|ECONNREFUSED|ENOTFOUND|ENETUNREACH|EHOSTUNREACH|ECONNABORTED|socket hang up)\b/i.test(
    detail
  );
};

const createChildTurnAbort = (
  parentSignal?: AbortSignal
): { controller: AbortController; dispose: () => void } => {
  const controller = new AbortController();
  if (!parentSignal) return { controller, dispose: () => {} };
  if (parentSignal.aborted) {
    controller.abort(parentSignal.reason);
    return { controller, dispose: () => {} };
  }
  const forwardAbort = () => controller.abort(parentSignal.reason);
  parentSignal.addEventListener('abort', forwardAbort, { once: true });
  return {
    controller,
    dispose: () => parentSignal.removeEventListener('abort', forwardAbort),
  };
};

export const sleepWithJitterAndAbort = (baseMs: number, signal?: AbortSignal): Promise<void> => {
  if (baseMs <= 0 || signal?.aborted) return Promise.resolve();
  const jittered = Math.max(1, Math.round(baseMs * (0.8 + Math.random() * 0.4)));
  return new Promise<void>((resolve) => {
    const onAbort = () => {
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, jittered);
    signal?.addEventListener('abort', onAbort, { once: true });
  });
};

/** Runs `runAttempt` with a dedicated child AbortSignal bounded by `timeoutMs`. */
export const executeBoundedAttempt = async <T>(
  parentSignal: AbortSignal | undefined,
  timeoutMs: number,
  runAttempt: (attemptSignal: AbortSignal) => Promise<T> | T
): Promise<{ value: T } | { timedOut: true }> => {
  const { controller, dispose } = createChildTurnAbort(parentSignal);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const expiry = new Promise<{ timedOut: true }>((resolve) => {
    timer = setTimeout(() => {
      controller.abort(new DOMException('Turn timed out', 'TimeoutError'));
      resolve({ timedOut: true });
    }, timeoutMs);
  });
  try {
    const work = Promise.resolve().then(() => runAttempt(controller.signal));
    const raced = await Promise.race([work.then((value) => ({ value })), expiry]);
    if ('timedOut' in raced) {
      work.catch(() => undefined);
    }
    return raced;
  } finally {
    clearTimeout(timer);
    controller.abort();
    dispose();
  }
};
