// Custom Errors for Production Databases
export class MissingBindingError extends Error {
  constructor(bindingName: string) {
    super(`Cloudflare binding "${bindingName}" is missing in the current context.`);
    this.name = 'MissingBindingError';
  }
}

export class DatabaseQueryError extends Error {
  constructor(query: string, details: string) {
    super(`Database execution failed for query: "${query}". Details: ${details}`);
    this.name = 'DatabaseQueryError';
  }
}

// ----------------------------------------------------
// 1. Cloudflare KV Store Wrapper
// ----------------------------------------------------
export interface CloudflareKV {
  get(key: string, options?: { type?: 'text' | 'json' | 'arrayBuffer' | 'stream' }): Promise<any>;
  put(key: string, value: string | ArrayBuffer | ArrayBufferView | ReadableStream, options?: { expirationTtl?: number }): Promise<void>;
  delete(key: string): Promise<void>;
  list(options?: { prefix?: string; limit?: number; cursor?: string }): Promise<{ keys: { name: string }[]; list_complete: boolean; cursor?: string }>;
}

export class KVStore {
  private kv: CloudflareKV;

  constructor(kvBinding?: CloudflareKV) {
    if (!kvBinding) {
      throw new MissingBindingError('KVNamespace');
    }
    this.kv = kvBinding;
  }

  async get<T>(key: string): Promise<T | null> {
    const val = await this.kv.get(key, { type: 'text' });
    if (!val) return null;
    try {
      return JSON.parse(val) as T;
    } catch {
      return val as unknown as T;
    }
  }

  async put(key: string, value: any, ttlSeconds?: number): Promise<void> {
    const serialized = typeof value === 'string' ? value : JSON.stringify(value);
    await this.kv.put(key, serialized, ttlSeconds ? { expirationTtl: ttlSeconds } : undefined);
  }

  async delete(key: string): Promise<void> {
    await this.kv.delete(key);
  }

  async list(prefix?: string): Promise<string[]> {
    const res = await this.kv.list(prefix ? { prefix } : undefined);
    return res.keys.map(k => k.name);
  }
}

// ----------------------------------------------------
// 2. Cloudflare D1 Store Wrapper
// ----------------------------------------------------
export interface D1Result<T = any> {
  results: T[];
  success: boolean;
  error?: string;
  meta: {
    duration: number;
    changes: number;
    last_row_id: number;
  };
}

export interface D1PreparedStatement {
  bind(...values: any[]): D1PreparedStatement;
  all<T = any>(): Promise<D1Result<T>>;
  run(): Promise<D1Result>;
}

export interface CloudflareD1 {
  prepare(query: string): D1PreparedStatement;
}

export class D1Store {
  private db: CloudflareD1;

  constructor(d1Binding?: CloudflareD1) {
    if (!d1Binding) {
      throw new MissingBindingError('D1Database');
    }
    this.db = d1Binding;
  }

  async executeQuery<T = any>(query: string, params: any[] = []): Promise<T[]> {
    try {
      const stmt = this.db.prepare(query).bind(...params);
      const res = await stmt.all<T>();
      if (!res.success) {
        throw new Error(res.error || 'Unknown execution error');
      }
      return res.results;
    } catch (err: any) {
      throw new DatabaseQueryError(query, err.message);
    }
  }

  async runCommand(query: string, params: any[] = []): Promise<boolean> {
    try {
      const stmt = this.db.prepare(query).bind(...params);
      const res = await stmt.run();
      return res.success;
    } catch (err: any) {
      throw new DatabaseQueryError(query, err.message);
    }
  }
}

// ----------------------------------------------------
// 3. Durable Object Storage Abstraction
// ----------------------------------------------------
export interface DurableObjectState {
  storage: {
    get<T>(key: string): Promise<T | undefined>;
    put(key: string, value: any): Promise<void>;
    delete(key: string): Promise<boolean>;
    list<T>(): Promise<Map<string, T>>;
  };
}

export class DurableObjectRepository {
  private state: DurableObjectState;

  constructor(state: DurableObjectState) {
    this.state = state;
  }

  async getValue<T>(key: string): Promise<T | undefined> {
    return this.state.storage.get<T>(key);
  }

  async setValue(key: string, value: any): Promise<void> {
    await this.state.storage.put(key, value);
  }

  async deleteValue(key: string): Promise<boolean> {
    return this.state.storage.delete(key);
  }
}

// ----------------------------------------------------
// 4. SQL Schema Definitions for D1 Setup
// ----------------------------------------------------
export const D1_SCHEMAS = {
  users: `
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      passwordHash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user',
      avatarUrl TEXT DEFAULT '',
      locale TEXT DEFAULT 'en',
      theme TEXT DEFAULT 'system',
      createdAt TEXT NOT NULL,
      updatedAt TEXT
    );
  `,
  memories: `
    CREATE TABLE IF NOT EXISTS memories (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL DEFAULT 'anonymous',
      text TEXT NOT NULL,
      tags TEXT NOT NULL,
      category TEXT DEFAULT 'general',
      collectionId TEXT,
      isFavorite INTEGER DEFAULT 0,
      timestamp TEXT NOT NULL,
      score REAL NOT NULL,
      createdAt TEXT,
      updatedAt TEXT
    );
  `,
  employees: `
    CREATE TABLE IF NOT EXISTS employees (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL DEFAULT 'anonymous',
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      department TEXT DEFAULT '',
      systemPrompt TEXT NOT NULL,
      status TEXT NOT NULL,
      skills TEXT NOT NULL,
      goals TEXT DEFAULT '[]',
      activityLog TEXT DEFAULT '[]',
      createdAt TEXT,
      updatedAt TEXT
    );
  `,
  contracts: `
    CREATE TABLE IF NOT EXISTS contracts (
      contractId TEXT PRIMARY KEY,
      userId TEXT NOT NULL DEFAULT 'anonymous',
      title TEXT NOT NULL,
      clientName TEXT NOT NULL,
      value REAL NOT NULL,
      status TEXT NOT NULL,
      clauses TEXT NOT NULL,
      signatures TEXT NOT NULL,
      renewalDate TEXT,
      notes TEXT DEFAULT '',
      createdAt TEXT,
      updatedAt TEXT
    );
  `,
  feedback: `
    CREATE TABLE IF NOT EXISTS feedback (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL DEFAULT 'anonymous',
      customerEmail TEXT NOT NULL,
      feedbackText TEXT NOT NULL,
      rating INTEGER NOT NULL,
      sentiment TEXT NOT NULL,
      category TEXT NOT NULL,
      source TEXT DEFAULT 'web',
      assignedTo TEXT,
      status TEXT DEFAULT 'open',
      timestamp TEXT NOT NULL,
      createdAt TEXT,
      updatedAt TEXT
    );
  `,
  investments: `
    CREATE TABLE IF NOT EXISTS investments (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL DEFAULT 'anonymous',
      ticker TEXT NOT NULL,
      action TEXT NOT NULL,
      riskLevel TEXT NOT NULL,
      priceAtRecommendation REAL NOT NULL,
      ratingReason TEXT NOT NULL,
      portfolioId TEXT,
      timestamp TEXT NOT NULL,
      createdAt TEXT,
      updatedAt TEXT
    );
  `,
  footprints: `
    CREATE TABLE IF NOT EXISTS footprints (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL DEFAULT 'anonymous',
      activityType TEXT NOT NULL,
      carbonOutputKg REAL NOT NULL,
      carbonOffsetKg REAL NOT NULL,
      pointsEarned INTEGER NOT NULL,
      timestamp TEXT NOT NULL,
      createdAt TEXT,
      updatedAt TEXT
    );
  `,
  transactions: `
    CREATE TABLE IF NOT EXISTS transactions (
      paymentId TEXT PRIMARY KEY,
      userId TEXT NOT NULL DEFAULT 'anonymous',
      creatorId TEXT NOT NULL,
      amount REAL NOT NULL,
      currency TEXT NOT NULL,
      timestamp TEXT NOT NULL,
      senderNote TEXT,
      status TEXT DEFAULT 'completed',
      createdAt TEXT,
      updatedAt TEXT
    );
  `,

  // Cross-cutting tables shared by all products
  audit_logs: `
    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      action TEXT NOT NULL,
      resource TEXT NOT NULL,
      resourceId TEXT,
      details TEXT DEFAULT '{}',
      ipAddress TEXT,
      timestamp TEXT NOT NULL
    );
  `,
  user_preferences: `
    CREATE TABLE IF NOT EXISTS user_preferences (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      preferenceKey TEXT NOT NULL,
      preferenceValue TEXT NOT NULL,
      updatedAt TEXT NOT NULL,
      UNIQUE(userId, preferenceKey)
    );
  `,
  collections: `
    CREATE TABLE IF NOT EXISTS collections (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT DEFAULT '',
      productId TEXT NOT NULL,
      color TEXT DEFAULT '#6366f1',
      itemCount INTEGER DEFAULT 0,
      createdAt TEXT NOT NULL,
      updatedAt TEXT
    );
  `,
  bookmarks: `
    CREATE TABLE IF NOT EXISTS bookmarks (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      resourceType TEXT NOT NULL,
      resourceId TEXT NOT NULL,
      label TEXT DEFAULT '',
      createdAt TEXT NOT NULL
    );
  `,
  activity_history: `
    CREATE TABLE IF NOT EXISTS activity_history (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      productId TEXT NOT NULL,
      actionType TEXT NOT NULL,
      description TEXT NOT NULL,
      metadata TEXT DEFAULT '{}',
      timestamp TEXT NOT NULL
    );
  `
};
