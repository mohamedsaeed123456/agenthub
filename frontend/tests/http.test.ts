import { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { http, onSessionExpired } from '@/shared/api/http';

/** Replaces the network: each URL answers with the status that `answer` returns. */
function fakeServer(answer: (url: string) => [number, string?]) {
  const calls: string[] = [];
  http.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
    const url = config.url ?? '';
    calls.push(url);
    const [status, code] = answer(url);
    const response = { status, statusText: '', headers: {}, config, data: { error: { code } } };
    if (status >= 400) throw new AxiosError('failed', undefined, config, null, response);
    return response;
  };
  return calls;
}

const expired = vi.fn();

beforeEach(() => {
  expired.mockReset();
  onSessionExpired(expired);
});

describe('http client', () => {
  it('refreshes once for parallel requests, then retries them', async () => {
    let refreshed = false;
    const calls = fakeServer((url) => {
      if (url === '/auth/refresh') {
        refreshed = true;
        return [200];
      }
      return [refreshed ? 200 : 401];
    });

    await Promise.all([http.get('/a'), http.get('/b')]);

    expect(calls.filter((url) => url === '/auth/refresh')).toHaveLength(1);
    expect(calls).toHaveLength(5);
  });

  it('reports an expired session when refresh fails', async () => {
    fakeServer(() => [401, 'UNAUTHORIZED']);
    await expect(http.get('/a')).rejects.toThrow();
    expect(expired).toHaveBeenCalledOnce();
  });

  it('retries without signing out when another tab refreshed first', async () => {
    let attempts = 0;
    fakeServer((url) => {
      if (url === '/auth/refresh') return [401, 'REFRESH_RACE'];
      return [attempts++ === 0 ? 401 : 200];
    });

    await expect(http.get('/a')).resolves.toMatchObject({ status: 200 });
    expect(expired).not.toHaveBeenCalled();
  });

  it('does not refresh after a failed login', async () => {
    const calls = fakeServer(() => [401]);
    await expect(http.post('/auth/login')).rejects.toThrow();
    expect(calls).toEqual(['/auth/login']);
  });
});
