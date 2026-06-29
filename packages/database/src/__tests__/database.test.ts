import { describe, it, expect, vi, beforeEach } from 'vitest';
import { D1Store, KVStore, DurableObjectRepository, MissingBindingError, DatabaseQueryError, D1_SCHEMAS } from '../index';

// Mock Cloudflare D1 binding
function createMockD1(results: any[] = [], success = true) {
  return {
    prepare: vi.fn().mockReturnValue({
      bind: vi.fn().mockReturnThis(),
      all: vi.fn().mockResolvedValue({ results, success, meta: { duration: 1, changes: 0, last_row_id: 0 } }),
      run: vi.fn().mockResolvedValue({ results: [], success, meta: { duration: 1, changes: 1, last_row_id: 1 } }),
    }),
  };
}

// Mock Cloudflare KV binding
function createMockKV(store: Record<string, string> = {}) {
  return {
    get: vi.fn().mockImplementation((key: string) => Promise.resolve(store[key] || null)),
    put: vi.fn().mockImplementation((key: string, value: string) => { store[key] = value; return Promise.resolve(); }),
    delete: vi.fn().mockImplementation((key: string) => { delete store[key]; return Promise.resolve(); }),
    list: vi.fn().mockImplementation((opts?: { prefix?: string }) => {
      const keys = Object.keys(store)
        .filter(k => !opts?.prefix || k.startsWith(opts.prefix))
        .map(name => ({ name }));
      return Promise.resolve({ keys, list_complete: true });
    }),
  };
}

describe('MissingBindingError', () => {
  it('creates error with correct message', () => {
    const err = new MissingBindingError('D1Database');
    expect(err.message).toContain('D1Database');
    expect(err.name).toBe('MissingBindingError');
  });
});

describe('DatabaseQueryError', () => {
  it('creates error with query and details', () => {
    const err = new DatabaseQueryError('SELECT * FROM users', 'table not found');
    expect(err.message).toContain('SELECT * FROM users');
    expect(err.message).toContain('table not found');
    expect(err.name).toBe('DatabaseQueryError');
  });
});

describe('D1Store', () => {
  it('throws MissingBindingError when no binding provided', () => {
    expect(() => new D1Store(undefined)).toThrow(MissingBindingError);
  });

  it('throws MissingBindingError with null binding', () => {
    expect(() => new D1Store(null as any)).toThrow(MissingBindingError);
  });

  describe('executeQuery', () => {
    it('executes a query and returns results', async () => {
      const mockData = [{ id: '1', name: 'test' }];
      const d1Binding = createMockD1(mockData);
      const store = new D1Store(d1Binding);

      const results = await store.executeQuery('SELECT * FROM users');
      expect(results).toEqual(mockData);
      expect(d1Binding.prepare).toHaveBeenCalledWith('SELECT * FROM users');
    });

    it('passes parameters via bind', async () => {
      const d1Binding = createMockD1([]);
      const store = new D1Store(d1Binding);
      const bindMock = d1Binding.prepare().bind;

      await store.executeQuery('SELECT * FROM users WHERE id = ?', ['user-1']);
      expect(bindMock).toHaveBeenCalledWith('user-1');
    });

    it('throws DatabaseQueryError on failed query', async () => {
      const d1Binding = createMockD1([], false);
      const store = new D1Store(d1Binding);

      await expect(store.executeQuery('BAD QUERY')).rejects.toThrow(DatabaseQueryError);
    });

    it('wraps unexpected errors as DatabaseQueryError', async () => {
      const d1Binding = {
        prepare: vi.fn().mockReturnValue({
          bind: vi.fn().mockReturnThis(),
          all: vi.fn().mockRejectedValue(new Error('Network failure')),
        }),
      };
      const store = new D1Store(d1Binding);

      await expect(store.executeQuery('SELECT 1')).rejects.toThrow(DatabaseQueryError);
    });
  });

  describe('runCommand', () => {
    it('executes a command and returns success', async () => {
      const d1Binding = createMockD1();
      const store = new D1Store(d1Binding);

      const result = await store.runCommand('INSERT INTO users VALUES (?, ?)', ['1', 'test']);
      expect(result).toBe(true);
    });

    it('throws DatabaseQueryError on failure', async () => {
      const d1Binding = {
        prepare: vi.fn().mockReturnValue({
          bind: vi.fn().mockReturnThis(),
          run: vi.fn().mockRejectedValue(new Error('Constraint violation')),
        }),
      };
      const store = new D1Store(d1Binding);

      await expect(store.runCommand('INSERT INTO users VALUES (?)', ['1'])).rejects.toThrow(DatabaseQueryError);
    });
  });
});

describe('KVStore', () => {
  it('throws MissingBindingError when no binding provided', () => {
    expect(() => new KVStore(undefined)).toThrow(MissingBindingError);
  });

  describe('get', () => {
    it('returns parsed JSON value', async () => {
      const kvBinding = createMockKV({ 'key1': JSON.stringify({ data: 'test' }) });
      const store = new KVStore(kvBinding);

      const result = await store.get<{ data: string }>('key1');
      expect(result).toEqual({ data: 'test' });
    });

    it('returns null for missing key', async () => {
      const kvBinding = createMockKV({});
      const store = new KVStore(kvBinding);

      const result = await store.get('nonexistent');
      expect(result).toBeNull();
    });

    it('returns raw string when JSON parse fails', async () => {
      const kvBinding = createMockKV({ 'key1': 'plain-string' });
      const store = new KVStore(kvBinding);

      const result = await store.get<string>('key1');
      expect(result).toBe('plain-string');
    });
  });

  describe('put', () => {
    it('serializes objects as JSON', async () => {
      const kvBinding = createMockKV();
      const store = new KVStore(kvBinding);

      await store.put('key1', { data: 'test' });
      expect(kvBinding.put).toHaveBeenCalledWith('key1', '{"data":"test"}', undefined);
    });

    it('stores strings directly', async () => {
      const kvBinding = createMockKV();
      const store = new KVStore(kvBinding);

      await store.put('key1', 'plain-value');
      expect(kvBinding.put).toHaveBeenCalledWith('key1', 'plain-value', undefined);
    });

    it('passes TTL when provided', async () => {
      const kvBinding = createMockKV();
      const store = new KVStore(kvBinding);

      await store.put('key1', 'value', 3600);
      expect(kvBinding.put).toHaveBeenCalledWith('key1', 'value', { expirationTtl: 3600 });
    });
  });

  describe('delete', () => {
    it('calls delete on the binding', async () => {
      const kvBinding = createMockKV();
      const store = new KVStore(kvBinding);

      await store.delete('key1');
      expect(kvBinding.delete).toHaveBeenCalledWith('key1');
    });
  });

  describe('list', () => {
    it('returns all keys without prefix', async () => {
      const kvBinding = createMockKV({ 'a': '1', 'b': '2', 'c': '3' });
      const store = new KVStore(kvBinding);

      const keys = await store.list();
      expect(keys).toEqual(['a', 'b', 'c']);
    });

    it('filters keys by prefix', async () => {
      const kvBinding = createMockKV({ 'vault_1': '1', 'vault_2': '2', 'other_3': '3' });
      const store = new KVStore(kvBinding);

      const keys = await store.list('vault_');
      expect(keys).toEqual(['vault_1', 'vault_2']);
    });
  });
});

describe('DurableObjectRepository', () => {
  function createMockState() {
    const storage = new Map<string, any>();
    return {
      storage: {
        get: vi.fn().mockImplementation((key: string) => Promise.resolve(storage.get(key))),
        put: vi.fn().mockImplementation((key: string, value: any) => { storage.set(key, value); return Promise.resolve(); }),
        delete: vi.fn().mockImplementation((key: string) => { const had = storage.has(key); storage.delete(key); return Promise.resolve(had); }),
        list: vi.fn().mockImplementation(() => Promise.resolve(storage)),
      },
    };
  }

  it('gets a value from storage', async () => {
    const state = createMockState();
    state.storage.get.mockResolvedValueOnce('stored-value');
    const repo = new DurableObjectRepository(state);

    const result = await repo.getValue('key');
    expect(result).toBe('stored-value');
  });

  it('returns undefined for missing key', async () => {
    const state = createMockState();
    const repo = new DurableObjectRepository(state);

    const result = await repo.getValue('missing');
    expect(result).toBeUndefined();
  });

  it('sets a value', async () => {
    const state = createMockState();
    const repo = new DurableObjectRepository(state);

    await repo.setValue('key', 'value');
    expect(state.storage.put).toHaveBeenCalledWith('key', 'value');
  });

  it('deletes a value', async () => {
    const state = createMockState();
    state.storage.delete.mockResolvedValueOnce(true);
    const repo = new DurableObjectRepository(state);

    const result = await repo.deleteValue('key');
    expect(result).toBe(true);
  });
});

describe('D1_SCHEMAS', () => {
  it('contains schemas for all expected tables', () => {
    const expectedTables = ['users', 'memories', 'employees', 'contracts', 'feedback', 'investments', 'footprints', 'transactions'];
    for (const table of expectedTables) {
      expect(D1_SCHEMAS).toHaveProperty(table);
      expect(D1_SCHEMAS[table as keyof typeof D1_SCHEMAS]).toContain('CREATE TABLE IF NOT EXISTS');
    }
  });

  it('all schemas contain PRIMARY KEY', () => {
    for (const schema of Object.values(D1_SCHEMAS)) {
      expect(schema).toContain('PRIMARY KEY');
    }
  });

  it('users schema has UNIQUE email constraint', () => {
    expect(D1_SCHEMAS.users).toContain('UNIQUE');
    expect(D1_SCHEMAS.users).toContain('email');
  });
});
