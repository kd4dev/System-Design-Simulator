import { describe, it, expect, beforeEach, vi } from 'vitest';
import { setAuthTokenGetter, apiGet } from '../../lib/api';

describe('Auth Token Integration', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('attaches token from tokenGetter to API requests', async () => {
    setAuthTokenGetter(async () => 'clerk-jwt-token-12345');

    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ status: 'ok' }),
    });
    global.fetch = mockFetch;

    await apiGet('/health');

    expect(mockFetch).toHaveBeenCalledTimes(1);
    const [, options] = mockFetch.mock.calls[0];
    const headers = options.headers as Headers;
    expect(headers.get('Authorization')).toBe('Bearer clerk-jwt-token-12345');
  });
});
