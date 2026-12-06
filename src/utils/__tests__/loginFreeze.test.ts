import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import {
  clearLoginFreeze,
  formatCountdown,
  loadLoginFreeze,
  parseLoginError,
  saveLoginFreeze,
} from '../loginFreeze';

describe('loginFreeze util', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-06T12:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
    localStorage.clear();
  });

  it('parses failed attempts 1-4 (400 Bad Request) with remaining_attempts and max_attempts', () => {
    const error = {
      status: 400,
      data: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid credentials. Please try again. 4 attempts remaining before login freezes.',
        fields: {
          non_field_errors: ['Invalid credentials. Please try again.'],
        },
        details: [],
        remaining_attempts: 4,
        max_attempts: 5,
        freeze_seconds: 0,
      },
    };

    const parsed = parseLoginError(error);
    expect(parsed.message).toBe(
      'Invalid credentials. Please try again. 4 attempts remaining before login freezes.'
    );
    expect(parsed.remainingAttempts).toBe(4);
    expect(parsed.maxAttempts).toBe(5);
    expect(parsed.freezeSeconds).toBe(0);
    expect(parsed.isFrozen).toBe(false);
  });

  it('parses 5th failed attempt triggering 300s freeze (400 Bad Request)', () => {
    const error = {
      status: 400,
      data: {
        code: 'VALIDATION_ERROR',
        message:
          'Invalid credentials. Please try again. Login is now frozen for 5 minutes due to too many failed attempts.',
        fields: {
          non_field_errors: ['Invalid credentials. Please try again.'],
        },
        details: [],
        remaining_attempts: 0,
        max_attempts: 5,
        freeze_seconds: 300,
      },
    };

    const parsed = parseLoginError(error);
    expect(parsed.isFrozen).toBe(true);
    expect(parsed.freezeSeconds).toBe(300);
    expect(parsed.remainingAttempts).toBe(0);
    expect(parsed.maxAttempts).toBe(5);
    expect(parsed.message).toContain('Login is now frozen for 5 minutes');
  });

  it('parses 429 THROTTLED response using Retry-After or seconds in message', () => {
    const errorFromMessage = {
      status: 429,
      data: {
        code: 'THROTTLED',
        message: 'Request was throttled. Try again in 298 seconds.',
        fields: {},
        details: [],
      },
    };

    const parsedMsg = parseLoginError(errorFromMessage);
    expect(parsedMsg.isFrozen).toBe(true);
    expect(parsedMsg.freezeSeconds).toBe(298);
    expect(parsedMsg.remainingAttempts).toBe(0);
    expect(parsedMsg.message).toBe('Request was throttled. Try again in 298 seconds.');

    const errorWithHeader = {
      ...errorFromMessage,
      retryAfterSeconds: 295,
    };
    const parsedHeader = parseLoginError(errorWithHeader);
    expect(parsedHeader.freezeSeconds).toBe(295);
  });

  it('formats countdown cleanly as MM:SS', () => {
    expect(formatCountdown(300)).toBe('05:00');
    expect(formatCountdown(298)).toBe('04:58');
    expect(formatCountdown(9)).toBe('00:09');
    expect(formatCountdown(0)).toBe('00:00');
  });

  it('persists, reloads, and expires freeze state cleanly in localStorage', () => {
    const saved = saveLoginFreeze(300, 'Login is now frozen for 5 minutes.', 5);
    expect(saved).not.toBeNull();

    const loaded = loadLoginFreeze();
    expect(loaded?.message).toBe('Login is now frozen for 5 minutes.');
    expect(loaded?.maxAttempts).toBe(5);

    vi.advanceTimersByTime(301 * 1000);
    expect(loadLoginFreeze()).toBeNull();

    saveLoginFreeze(60, 'Frozen', 5);
    clearLoginFreeze();
    expect(loadLoginFreeze()).toBeNull();
  });
});
