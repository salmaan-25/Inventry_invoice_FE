import { API_ERROR_CODE } from '../constants/apiErrorCodes';
import { MESSAGES } from '../constants/messages';
import { parseApiError } from './apiError';

const FREEZE_STORAGE_KEY = 'login_freeze_state';
const DEFAULT_THROTTLE_FREEZE_SECONDS = 300;

export interface ParsedLoginError {
  code: string;
  message: string;
  status?: number;
  remainingAttempts: number | null;
  maxAttempts: number | null;
  freezeSeconds: number;
  isFrozen: boolean;
}

export interface PersistedFreezeState {
  freezeUntilMs: number;
  message: string;
  maxAttempts: number | null;
}

function isRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null;
}

function toOptionalNonNegativeInt(val: unknown): number | null {
  if (typeof val === 'number' && Number.isFinite(val) && val >= 0) {
    return Math.floor(val);
  }
  return null;
}

function extractSecondsFromMessage(message: string): number | null {
  const secMatch = message.match(/(\d+)\s*seconds?/i);
  if (secMatch && secMatch[1]) {
    const val = Number(secMatch[1]);
    if (Number.isFinite(val) && val > 0) return Math.ceil(val);
  }

  const minMatch = message.match(/(\d+)\s*minutes?/i);
  if (minMatch && minMatch[1]) {
    const val = Number(minMatch[1]);
    if (Number.isFinite(val) && val > 0) return Math.ceil(val * 60);
  }

  return null;
}

/**
 * Parses `/api/auth/login/` error responses for remaining attempts, freeze duration,
 * and backend-provided messages across 400 (attempts 1-5) and 429 (throttled) responses.
 */
export function parseLoginError(error: unknown): ParsedLoginError {
  const parsed = parseApiError(error);
  const rawObj = isRecord(error) ? error : {};
  const dataObj = isRecord(rawObj.data) ? rawObj.data : {};

  const retryAfterFromError = toOptionalNonNegativeInt(rawObj.retryAfterSeconds);
  const retryAfterFromData = toOptionalNonNegativeInt(dataObj.retryAfterSeconds);
  const freezeSecondsFromPayload = toOptionalNonNegativeInt(dataObj.freeze_seconds);

  const maxAttempts = toOptionalNonNegativeInt(dataObj.max_attempts);
  let remainingAttempts = toOptionalNonNegativeInt(dataObj.remaining_attempts);

  const isThrottled =
    parsed.status === 429 || parsed.code === API_ERROR_CODE.THROTTLED;

  let freezeSeconds = freezeSecondsFromPayload ?? 0;

  if (freezeSeconds <= 0 && isThrottled) {
    freezeSeconds =
      retryAfterFromError ??
      retryAfterFromData ??
      extractSecondsFromMessage(parsed.detail) ??
      DEFAULT_THROTTLE_FREEZE_SECONDS;
  }

  const isFrozen = freezeSeconds > 0 || isThrottled;
  if (isFrozen) {
    remainingAttempts = 0;
  }

  const isAuthFailure =
    parsed.status === 400 ||
    parsed.status === 401 ||
    parsed.code === API_ERROR_CODE.VALIDATION_ERROR ||
    parsed.code === API_ERROR_CODE.NOT_AUTHENTICATED;

  const fallbackMessage = isThrottled
    ? MESSAGES.auth.throttled
    : isAuthFailure
      ? MESSAGES.auth.invalidCredentials
      : MESSAGES.general.unexpectedError;

  // Prefer the explicit backend message whenever present
  const message =
    typeof dataObj.message === 'string' && dataObj.message.trim() !== ''
      ? dataObj.message.trim()
      : parsed.detail && parsed.detail !== MESSAGES.general.unexpectedError
        ? parsed.detail
        : fallbackMessage;

  return {
    code: parsed.code,
    message,
    status: parsed.status,
    remainingAttempts,
    maxAttempts,
    freezeSeconds,
    isFrozen,
  };
}

export function formatCountdown(totalSeconds: number): string {
  const clamped = Math.max(0, Math.ceil(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function saveLoginFreeze(
  freezeSeconds: number,
  message: string,
  maxAttempts: number | null
): PersistedFreezeState | null {
  if (freezeSeconds <= 0) return null;
  const state: PersistedFreezeState = {
    freezeUntilMs: Date.now() + freezeSeconds * 1000,
    message,
    maxAttempts,
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(FREEZE_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota / private-mode errors
    }
  }
  return state;
}

export function loadLoginFreeze(): PersistedFreezeState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(FREEZE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedFreezeState>;
    if (
      typeof parsed.freezeUntilMs !== 'number' ||
      !Number.isFinite(parsed.freezeUntilMs) ||
      parsed.freezeUntilMs <= Date.now()
    ) {
      window.localStorage.removeItem(FREEZE_STORAGE_KEY);
      return null;
    }
    return {
      freezeUntilMs: parsed.freezeUntilMs,
      message:
        typeof parsed.message === 'string' && parsed.message.trim() !== ''
          ? parsed.message
          : MESSAGES.auth.throttled,
      maxAttempts:
        typeof parsed.maxAttempts === 'number' && Number.isFinite(parsed.maxAttempts)
          ? parsed.maxAttempts
          : null,
    };
  } catch {
    return null;
  }
}

export function clearLoginFreeze(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(FREEZE_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}
