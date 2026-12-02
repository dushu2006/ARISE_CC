import { describe, expect, it, vi } from 'vitest';
import { AriseAPIError, handleAPIResponse, withRetry } from './errorHandling';

describe('FastAPI error handling', () => {
  const payload = { code: 'TIMEOUT', message: 'Timed out', recoverable: true };
  it.each([payload, { error: payload }])('preserves server errors', async body => {
    const response = Response.json(body, { status: 504 });
    await expect(handleAPIResponse(response)).rejects.toMatchObject({
      errorCode: 'TIMEOUT', isRecoverable: true, message: 'Timed out',
    });
  });
  it('supports an empty success and a non-JSON proxy failure', async () => {
    await expect(handleAPIResponse(new Response(null, { status: 204 }))).resolves.toBeUndefined();
    await expect(handleAPIResponse(new Response('offline', { status: 502 }))).rejects.toBeInstanceOf(AriseAPIError);
  });
  it('only retries recoverable errors within the configured attempt limit', async () => {
    const request = vi.fn(() => handleAPIResponse(Response.json(payload, { status: 504 })));
    await expect(withRetry(request, { baseDelay: 0, maxAttempts: 2 })).rejects.toThrow('Timed out');
    expect(request).toHaveBeenCalledTimes(2);
    await expect(withRetry(request, { maxAttempts: 0 })).rejects.toThrow(RangeError);
    expect(request).toHaveBeenCalledTimes(2);
  });
});
