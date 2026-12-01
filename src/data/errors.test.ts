import { describe, expect, it } from 'vitest';
import { AppError, toAppError } from './errors';

describe('toAppError', () => {
  it('maps Firebase error codes to messages the UI can explain', () => {
    expect(toAppError({ code: 'auth/invalid-credential' }).key).toBe('wrongCredentials');
    expect(toAppError({ code: 'permission-denied' }).key).toBe('permissionDenied');
    expect(toAppError({ code: 'auth/network-request-failed' }).key).toBe('offline');
  });

  it('keeps AppErrors and falls back to "unknown"', () => {
    const err = new AppError('expiredCode');
    expect(toAppError(err)).toBe(err);
    expect(toAppError({ code: 'auth/something-new' }).key).toBe('unknown');
    expect(toAppError(new Error('boom')).key).toBe('unknown');
    expect(toAppError(null).key).toBe('unknown');
  });
});
