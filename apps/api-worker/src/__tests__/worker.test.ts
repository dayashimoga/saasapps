import { describe, it, expect, vi, beforeEach } from 'vitest';
import worker from '../index';

// Mock DB wrapper
function createMockD1(rows: any[] = [], success = true) {
  const d1 = {
    prepare: vi.fn().mockImplementation(() => ({
      bind: vi.fn().mockImplementation(() => ({
        all: vi.fn().mockResolvedValue({ results: rows, success, meta: { duration: 1 } }),
        run: vi.fn().mockResolvedValue({ success, meta: { duration: 1 } }),
      })),
      all: vi.fn().mockResolvedValue({ results: rows, success, meta: { duration: 1 } }),
      run: vi.fn().mockResolvedValue({ success, meta: { duration: 1 } }),
    })),
  };
  return d1;
}

// Mock KV wrapper
function createMockKV() {
  const store = new Map<string, string>();
  return {
    get: vi.fn().mockImplementation((key: string) => Promise.resolve(store.get(key) || null)),
    put: vi.fn().mockImplementation((key: string, value: string) => { store.set(key, value); return Promise.resolve(); }),
    delete: vi.fn().mockImplementation((key: string) => { store.delete(key); return Promise.resolve(); }),
    list: vi.fn().mockImplementation((opts?: { prefix?: string }) => {
      const keys = Array.from(store.keys())
        .filter(k => !opts?.prefix || k.startsWith(opts.prefix))
        .map(name => ({ name }));
      return Promise.resolve({ keys, list_complete: true });
    }),
  };
}

describe('API Worker', () => {
  const env = {
    JWT_SECRET: 'test-secret-key-32-chars-long-minimum-jwt',
    DB: null as any,
    KV: null as any,
  };

  beforeEach(() => {
    vi.restoreAllMocks();
    env.DB = createMockD1();
    env.KV = createMockKV();
  });

  it('handles GET /api/health successfully', async () => {
    const req = new Request('http://localhost/api/health', { method: 'GET' });
    const res = await worker.fetch(req, env);
    expect(res.status).toBe(200);
    const data = await res.json() as { status: string };
    expect(data.status).toBe('healthy');
  });

  it('responds to OPTIONS preflight with CORS headers', async () => {
    const req = new Request('http://localhost/api/health', { method: 'OPTIONS' });
    const res = await worker.fetch(req, env);
    expect(res.status).toBe(200);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('*');
    expect(res.headers.get('Access-Control-Allow-Methods')).toContain('GET');
  });

  it('returns 404 for unknown route', async () => {
    const req = new Request('http://localhost/api/unknown-endpoint-path', { method: 'GET' });
    const res = await worker.fetch(req, env);
    expect(res.status).toBe(404);
    const data = await res.json() as { error: string };
    expect(data.error).toBe('Not Found');
  });

  describe('Post requests input validation', () => {
    it('returns 400 when missing required fields on POST /api/memories', async () => {
      const req = new Request('http://localhost/api/memories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}), // Missing 'text'
      });
      const res = await worker.fetch(req, env);
      expect(res.status).toBe(400);
      const data = await res.json() as { error: string };
      expect(data.error).toContain('text');
    });
  });

  describe('Auth Routes', () => {
    it('register route checks for missing fields', async () => {
      const req = new Request('http://localhost/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'user@test.com' }), // Missing password & name
      });
      const res = await worker.fetch(req, env);
      expect(res.status).toBe(400);
    });

    it('register route validates password length', async () => {
      const req = new Request('http://localhost/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'user@test.com', password: '123', name: 'User' }), // Password too short
      });
      const res = await worker.fetch(req, env);
      expect(res.status).toBe(400);
      const data = await res.json() as { error: string };
      expect(data.error).toContain('character');
    });
  });
});
