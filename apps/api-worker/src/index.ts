import { D1Store, KVStore, D1_SCHEMAS } from '@monorepo/database';

export interface Env {
  DB?: any;
  KV?: any;
  JWT_SECRET?: string;
}

interface RouteContext {
  request: Request;
  env: Env;
  url: URL;
  d1: D1Store;
  kv: KVStore | null;
  userId: string;
  params: Record<string, string>;
}

type RouteHandler = (ctx: RouteContext) => Promise<Response>;

interface Route {
  method: string;
  pattern: RegExp;
  paramNames: string[];
  handler: RouteHandler;
}

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, PATCH, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

const SECURITY_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'X-XSS-Protection': '1; mode=block',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
};

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...CORS_HEADERS,
      ...SECURITY_HEADERS,
      'Content-Type': 'application/json',
    },
  });
}

function errorResponse(message: string, status: number): Response {
  return jsonResponse({ error: message }, status);
}

// --- Pagination Helpers ---
function getPagination(url: URL): { page: number; limit: number; offset: number } {
  const page = Math.max(1, parseInt(url.searchParams.get('page') || '1', 10));
  const limit = Math.min(100, Math.max(1, parseInt(url.searchParams.get('limit') || '20', 10)));
  return { page, limit, offset: (page - 1) * limit };
}

function paginatedResponse(rows: any[], page: number, limit: number, total?: number) {
  return jsonResponse({
    data: rows,
    pagination: {
      page,
      limit,
      count: rows.length,
      ...(total !== undefined ? { total, totalPages: Math.ceil(total / limit) } : {}),
    },
  });
}

// --- JWT Utilities using Web Crypto API ---
async function createJWT(payload: Record<string, unknown>, secret: string): Promise<string> {
  const header = { alg: 'HS256', typ: 'JWT' };
  const now = Math.floor(Date.now() / 1000);
  const fullPayload = { ...payload, iat: now, exp: now + 86400 }; // 24h expiry

  const encodedHeader = base64UrlEncode(JSON.stringify(header));
  const encodedPayload = base64UrlEncode(JSON.stringify(fullPayload));
  const signingInput = `${encodedHeader}.${encodedPayload}`;

  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(signingInput));
  const encodedSignature = base64UrlEncode(String.fromCharCode(...new Uint8Array(signature)));

  return `${signingInput}.${encodedSignature}`;
}

async function verifyJWT(token: string, secret: string): Promise<Record<string, unknown> | null> {
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [encodedHeader, encodedPayload, encodedSignature] = parts;
  const signingInput = `${encodedHeader}.${encodedPayload}`;

  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['verify']
  );

  const signatureBytes = Uint8Array.from(base64UrlDecode(encodedSignature), c => c.charCodeAt(0));
  const valid = await crypto.subtle.verify('HMAC', key, signatureBytes, new TextEncoder().encode(signingInput));

  if (!valid) return null;

  const payload = JSON.parse(base64UrlDecode(encodedPayload));
  if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) return null;

  return payload;
}

function base64UrlEncode(str: string): string {
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecode(str: string): string {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/');
  return atob(padded);
}

// --- Password Hashing using Web Crypto API (PBKDF2) ---
async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derivedBits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' },
    keyMaterial,
    256
  );
  const hashArray = new Uint8Array(derivedBits);
  const saltHex = Array.from(salt).map(b => b.toString(16).padStart(2, '0')).join('');
  const hashHex = Array.from(hashArray).map(b => b.toString(16).padStart(2, '0')).join('');
  return `${saltHex}:${hashHex}`;
}

async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [saltHex, storedHashHex] = stored.split(':');
  if (!saltHex || !storedHashHex) return false;

  const salt = new Uint8Array(saltHex.match(/.{2}/g)!.map(byte => parseInt(byte, 16)));
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derivedBits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' },
    keyMaterial,
    256
  );
  const hashHex = Array.from(new Uint8Array(derivedBits)).map(b => b.toString(16).padStart(2, '0')).join('');
  return hashHex === storedHashHex;
}

// --- Audit Logger ---
async function logAudit(d1: D1Store, userId: string, action: string, resource: string, resourceId: string | null, details: Record<string, unknown> = {}, request?: Request) {
  try {
    await d1.runCommand(
      'INSERT INTO audit_logs (id, userId, action, resource, resourceId, details, ipAddress, timestamp) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [crypto.randomUUID(), userId, action, resource, resourceId, JSON.stringify(details), request?.headers.get('cf-connecting-ip') || 'unknown', new Date().toISOString()]
    );
  } catch { /* non-blocking */ }
}

// --- Auth Requirement Helper ---
function requireAuth(ctx: RouteContext): Response | null {
  if (ctx.userId === 'anonymous') {
    return errorResponse('Authentication required', 401);
  }
  return null;
}

// --- Schema Migration ---
const ADDITIONAL_SCHEMAS = {
  reality_searches: `
    CREATE TABLE IF NOT EXISTS reality_searches (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL DEFAULT 'anonymous',
      query TEXT NOT NULL,
      title TEXT NOT NULL,
      url TEXT NOT NULL,
      snippet TEXT NOT NULL,
      reliability INTEGER NOT NULL,
      isSaved INTEGER DEFAULT 0,
      timestamp TEXT NOT NULL
    );
  `,
  enterprise_docs: `
    CREATE TABLE IF NOT EXISTS enterprise_docs (
      docId TEXT PRIMARY KEY,
      userId TEXT NOT NULL DEFAULT 'anonymous',
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      type TEXT NOT NULL,
      source TEXT DEFAULT 'upload',
      permissions TEXT DEFAULT '[]',
      lastModified TEXT NOT NULL
    );
  `,
  knowledge_nodes: `
    CREATE TABLE IF NOT EXISTS knowledge_nodes (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL DEFAULT 'anonymous',
      label TEXT NOT NULL,
      type TEXT NOT NULL,
      properties TEXT DEFAULT '{}'
    );
  `,
  knowledge_edges: `
    CREATE TABLE IF NOT EXISTS knowledge_edges (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL DEFAULT 'anonymous',
      source TEXT NOT NULL,
      target TEXT NOT NULL,
      relationship TEXT NOT NULL
    );
  `,
  shopping_deals: `
    CREATE TABLE IF NOT EXISTS shopping_deals (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL DEFAULT 'anonymous',
      query TEXT NOT NULL,
      productName TEXT NOT NULL,
      originalPrice REAL NOT NULL,
      dealPrice REAL NOT NULL,
      storeName TEXT NOT NULL,
      couponCode TEXT,
      savingPercent REAL NOT NULL,
      isWishlisted INTEGER DEFAULT 0,
      timestamp TEXT NOT NULL
    );
  `,
  investment_recommendations: `
    CREATE TABLE IF NOT EXISTS investment_recommendations (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL DEFAULT 'anonymous',
      ticker TEXT NOT NULL,
      action TEXT NOT NULL,
      riskLevel TEXT NOT NULL,
      priceAtRecommendation REAL NOT NULL,
      ratingReason TEXT NOT NULL,
      portfolioId TEXT,
      isWatchlisted INTEGER DEFAULT 0,
      timestamp TEXT NOT NULL
    );
  `,
  learning_modules: `
    CREATE TABLE IF NOT EXISTS learning_modules (
      lessonId TEXT PRIMARY KEY,
      userId TEXT NOT NULL DEFAULT 'anonymous',
      title TEXT NOT NULL,
      subject TEXT NOT NULL,
      completed INTEGER NOT NULL DEFAULT 0,
      pointsEarned INTEGER NOT NULL DEFAULT 0,
      quizQuestions TEXT NOT NULL DEFAULT '[]',
      isBookmarked INTEGER DEFAULT 0,
      streakDays INTEGER DEFAULT 0,
      lastCompletedAt TEXT
    );
  `,
  wishlists: `
    CREATE TABLE IF NOT EXISTS wishlists (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      productId TEXT NOT NULL,
      itemId TEXT NOT NULL,
      itemName TEXT NOT NULL,
      metadata TEXT DEFAULT '{}',
      createdAt TEXT NOT NULL
    );
  `,
  creator_profiles: `
    CREATE TABLE IF NOT EXISTS creator_profiles (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      displayName TEXT NOT NULL,
      bio TEXT DEFAULT '',
      category TEXT DEFAULT 'general',
      avatarUrl TEXT DEFAULT '',
      totalEarnings REAL DEFAULT 0,
      followerCount INTEGER DEFAULT 0,
      createdAt TEXT NOT NULL,
      updatedAt TEXT
    );
  `,
};

async function runMigrations(d1: D1Store): Promise<void> {
  const allSchemas = { ...D1_SCHEMAS, ...ADDITIONAL_SCHEMAS };
  for (const schema of Object.values(allSchemas)) {
    await d1.runCommand(schema.trim());
  }
}

// --- Route Definitions ---
function defineRoute(method: string, path: string, handler: RouteHandler): Route {
  const paramNames: string[] = [];
  const patternStr = path.replace(/:([^/]+)/g, (_match, paramName) => {
    paramNames.push(paramName);
    return '([^/]+)';
  });
  return {
    method,
    pattern: new RegExp(`^${patternStr}$`),
    paramNames,
    handler,
  };
}

function matchRoute(routes: Route[], method: string, pathname: string): { handler: RouteHandler; params: Record<string, string> } | null {
  for (const route of routes) {
    if (route.method !== method) continue;
    const match = pathname.match(route.pattern);
    if (match) {
      const params: Record<string, string> = {};
      route.paramNames.forEach((name, i) => {
        params[name] = match[i + 1];
      });
      return { handler: route.handler, params };
    }
  }
  return null;
}

// ============================================================
// ROUTE HANDLERS
// ============================================================

// --- Auth Routes ---
const authRegister: RouteHandler = async (ctx) => {
  const body = await ctx.request.json() as { email?: string; password?: string; name?: string };
  if (!body.email || !body.password || !body.name) {
    return errorResponse('Missing required fields: email, password, name', 400);
  }
  if (body.password.length < 8) {
    return errorResponse('Password must be at least 8 characters', 400);
  }

  const existing = await ctx.d1.executeQuery('SELECT id FROM users WHERE email = ?', [body.email]);
  if (existing.length > 0) {
    return errorResponse('An account with this email already exists', 409);
  }

  const id = crypto.randomUUID();
  const passwordHash = await hashPassword(body.password);
  const now = new Date().toISOString();

  await ctx.d1.runCommand(
    'INSERT INTO users (id, email, name, passwordHash, role, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [id, body.email, body.name, passwordHash, 'user', now, now]
  );

  if (!ctx.env.JWT_SECRET) {
    return errorResponse('Server authentication is not configured. Set JWT_SECRET environment variable.', 503);
  }

  const token = await createJWT({ sub: id, email: body.email, role: 'user' }, ctx.env.JWT_SECRET);
  await logAudit(ctx.d1, id, 'register', 'users', id, { email: body.email }, ctx.request);
  return jsonResponse({ token, user: { id, email: body.email, name: body.name, role: 'user' } });
};

const authLogin: RouteHandler = async (ctx) => {
  const body = await ctx.request.json() as { email?: string; password?: string };
  if (!body.email || !body.password) {
    return errorResponse('Missing required fields: email, password', 400);
  }

  const users = await ctx.d1.executeQuery<{ id: string; email: string; name: string; passwordHash: string; role: string }>(
    'SELECT id, email, name, passwordHash, role FROM users WHERE email = ?',
    [body.email]
  );

  if (users.length === 0) {
    return errorResponse('Invalid email or password', 401);
  }

  const user = users[0];
  const passwordValid = await verifyPassword(body.password, user.passwordHash);
  if (!passwordValid) {
    return errorResponse('Invalid email or password', 401);
  }

  if (!ctx.env.JWT_SECRET) {
    return errorResponse('Server authentication is not configured. Set JWT_SECRET environment variable.', 503);
  }

  const token = await createJWT({ sub: user.id, email: user.email, role: user.role }, ctx.env.JWT_SECRET);
  await logAudit(ctx.d1, user.id, 'login', 'users', user.id, {}, ctx.request);
  return jsonResponse({
    token,
    user: { id: user.id, email: user.email, name: user.name, role: user.role },
  });
};

const authMe: RouteHandler = async (ctx) => {
  const authErr = requireAuth(ctx);
  if (authErr) return authErr;
  const users = await ctx.d1.executeQuery<{ id: string; email: string; name: string; role: string; avatarUrl: string; locale: string; theme: string }>(
    'SELECT id, email, name, role, avatarUrl, locale, theme FROM users WHERE id = ?',
    [ctx.userId]
  );
  if (users.length === 0) {
    return errorResponse('User not found', 404);
  }
  return jsonResponse({ user: users[0] });
};

const updateProfile: RouteHandler = async (ctx) => {
  const authErr = requireAuth(ctx);
  if (authErr) return authErr;
  const body = await ctx.request.json() as { name?: string; avatarUrl?: string; locale?: string; theme?: string };
  const fields: string[] = [];
  const values: any[] = [];
  if (body.name) { fields.push('name = ?'); values.push(body.name); }
  if (body.avatarUrl !== undefined) { fields.push('avatarUrl = ?'); values.push(body.avatarUrl); }
  if (body.locale) { fields.push('locale = ?'); values.push(body.locale); }
  if (body.theme) { fields.push('theme = ?'); values.push(body.theme); }
  if (fields.length === 0) return errorResponse('No fields to update', 400);
  fields.push('updatedAt = ?');
  values.push(new Date().toISOString());
  values.push(ctx.userId);
  await ctx.d1.runCommand(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, values);
  await logAudit(ctx.d1, ctx.userId, 'update_profile', 'users', ctx.userId, body, ctx.request);
  return jsonResponse({ success: true });
};

// --- 1. AI Memory Layer ---
const getMemories: RouteHandler = async (ctx) => {
  const { page, limit, offset } = getPagination(ctx.url);
  const search = ctx.url.searchParams.get('q') || '';
  const tag = ctx.url.searchParams.get('tag') || '';
  const category = ctx.url.searchParams.get('category') || '';

  let where = 'WHERE userId = ?';
  const params: any[] = [ctx.userId === 'anonymous' ? 'anonymous' : ctx.userId];

  if (search) { where += ' AND text LIKE ?'; params.push(`%${search}%`); }
  if (tag) { where += ' AND tags LIKE ?'; params.push(`%${tag}%`); }
  if (category) { where += ' AND category = ?'; params.push(category); }

  const rows = await ctx.d1.executeQuery(`SELECT * FROM memories ${where} ORDER BY timestamp DESC LIMIT ? OFFSET ?`, [...params, limit, offset]);
  const parsed = rows.map((r: any) => ({ ...r, tags: JSON.parse(r.tags), isFavorite: Boolean(r.isFavorite) }));
  return paginatedResponse(parsed, page, limit);
};

const createMemory: RouteHandler = async (ctx) => {
  const body = await ctx.request.json() as { text?: string; tags?: string[]; category?: string; collectionId?: string };
  if (!body.text) return errorResponse('Missing required field: text', 400);

  const now = new Date().toISOString();
  const record = {
    id: crypto.randomUUID(),
    userId: ctx.userId,
    text: body.text,
    tags: JSON.stringify(body.tags || []),
    category: body.category || 'general',
    collectionId: body.collectionId || null,
    isFavorite: 0,
    timestamp: now,
    score: Math.random() * 0.2 + 0.8,
    createdAt: now,
    updatedAt: now,
  };
  await ctx.d1.runCommand(
    'INSERT INTO memories (id, userId, text, tags, category, collectionId, isFavorite, timestamp, score, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [record.id, record.userId, record.text, record.tags, record.category, record.collectionId, record.isFavorite, record.timestamp, record.score, record.createdAt, record.updatedAt]
  );
  await logAudit(ctx.d1, ctx.userId, 'create', 'memories', record.id, { text: body.text.substring(0, 50) }, ctx.request);
  return jsonResponse({ ...record, tags: body.tags || [], isFavorite: false });
};

const updateMemory: RouteHandler = async (ctx) => {
  const id = ctx.params.id;
  const body = await ctx.request.json() as { text?: string; tags?: string[]; category?: string; isFavorite?: boolean };
  const fields: string[] = [];
  const values: any[] = [];
  if (body.text) { fields.push('text = ?'); values.push(body.text); }
  if (body.tags) { fields.push('tags = ?'); values.push(JSON.stringify(body.tags)); }
  if (body.category) { fields.push('category = ?'); values.push(body.category); }
  if (body.isFavorite !== undefined) { fields.push('isFavorite = ?'); values.push(body.isFavorite ? 1 : 0); }
  if (fields.length === 0) return errorResponse('No fields to update', 400);
  fields.push('updatedAt = ?');
  values.push(new Date().toISOString());
  values.push(id);
  values.push(ctx.userId === 'anonymous' ? 'anonymous' : ctx.userId);
  await ctx.d1.runCommand(`UPDATE memories SET ${fields.join(', ')} WHERE id = ? AND userId = ?`, values);
  await logAudit(ctx.d1, ctx.userId, 'update', 'memories', id, {}, ctx.request);
  return jsonResponse({ success: true });
};

const deleteMemory: RouteHandler = async (ctx) => {
  const id = ctx.params.id;
  await ctx.d1.runCommand('DELETE FROM memories WHERE id = ? AND userId = ?', [id, ctx.userId === 'anonymous' ? 'anonymous' : ctx.userId]);
  await logAudit(ctx.d1, ctx.userId, 'delete', 'memories', id, {}, ctx.request);
  return jsonResponse({ success: true });
};

// --- 2. Autonomous Digital Employees ---
const getEmployees: RouteHandler = async (ctx) => {
  const { page, limit, offset } = getPagination(ctx.url);
  const search = ctx.url.searchParams.get('q') || '';
  const department = ctx.url.searchParams.get('department') || '';

  let where = 'WHERE userId = ?';
  const params: any[] = [ctx.userId === 'anonymous' ? 'anonymous' : ctx.userId];
  if (search) { where += ' AND (name LIKE ? OR role LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }
  if (department) { where += ' AND department = ?'; params.push(department); }

  const rows = await ctx.d1.executeQuery(`SELECT * FROM employees ${where} ORDER BY createdAt DESC LIMIT ? OFFSET ?`, [...params, limit, offset]);
  const parsed = rows.map((r: any) => ({ ...r, skills: JSON.parse(r.skills), goals: JSON.parse(r.goals || '[]'), activityLog: JSON.parse(r.activityLog || '[]') }));
  return paginatedResponse(parsed, page, limit);
};

const createEmployee: RouteHandler = async (ctx) => {
  const body = await ctx.request.json() as { name?: string; role?: string; department?: string; systemPrompt?: string; skills?: string[]; goals?: string[] };
  if (!body.name || !body.role) return errorResponse('Missing required fields: name, role', 400);

  const now = new Date().toISOString();
  const record = {
    id: crypto.randomUUID(),
    userId: ctx.userId,
    name: body.name,
    role: body.role,
    department: body.department || '',
    systemPrompt: body.systemPrompt || '',
    status: 'idle',
    skills: JSON.stringify(body.skills || []),
    goals: JSON.stringify(body.goals || []),
    activityLog: JSON.stringify([]),
    createdAt: now,
    updatedAt: now,
  };
  await ctx.d1.runCommand(
    'INSERT INTO employees (id, userId, name, role, department, systemPrompt, status, skills, goals, activityLog, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [record.id, record.userId, record.name, record.role, record.department, record.systemPrompt, record.status, record.skills, record.goals, record.activityLog, record.createdAt, record.updatedAt]
  );
  await logAudit(ctx.d1, ctx.userId, 'create', 'employees', record.id, { name: body.name }, ctx.request);
  return jsonResponse({ ...record, skills: body.skills || [], goals: body.goals || [], activityLog: [] });
};

const updateEmployee: RouteHandler = async (ctx) => {
  const id = ctx.params.id;
  const body = await ctx.request.json() as { name?: string; role?: string; department?: string; systemPrompt?: string; skills?: string[]; goals?: string[]; status?: string };
  const fields: string[] = [];
  const values: any[] = [];
  if (body.name) { fields.push('name = ?'); values.push(body.name); }
  if (body.role) { fields.push('role = ?'); values.push(body.role); }
  if (body.department !== undefined) { fields.push('department = ?'); values.push(body.department); }
  if (body.systemPrompt !== undefined) { fields.push('systemPrompt = ?'); values.push(body.systemPrompt); }
  if (body.skills) { fields.push('skills = ?'); values.push(JSON.stringify(body.skills)); }
  if (body.goals) { fields.push('goals = ?'); values.push(JSON.stringify(body.goals)); }
  if (body.status) { fields.push('status = ?'); values.push(body.status); }
  if (fields.length === 0) return errorResponse('No fields to update', 400);
  fields.push('updatedAt = ?');
  values.push(new Date().toISOString());
  values.push(id);
  values.push(ctx.userId === 'anonymous' ? 'anonymous' : ctx.userId);
  await ctx.d1.runCommand(`UPDATE employees SET ${fields.join(', ')} WHERE id = ? AND userId = ?`, values);
  return jsonResponse({ success: true });
};

const deleteEmployee: RouteHandler = async (ctx) => {
  const id = ctx.params.id;
  await ctx.d1.runCommand('DELETE FROM employees WHERE id = ? AND userId = ?', [id, ctx.userId === 'anonymous' ? 'anonymous' : ctx.userId]);
  return jsonResponse({ success: true });
};

// --- 3. Reality Search Engine ---
const searchReality: RouteHandler = async (ctx) => {
  const query = ctx.url.searchParams.get('q') || '';
  if (!query) return errorResponse('Query parameter "q" is required', 400);
  const { page, limit, offset } = getPagination(ctx.url);

  const rows = await ctx.d1.executeQuery(
    'SELECT * FROM reality_searches WHERE (userId = ? OR userId = ?) AND (query LIKE ? OR title LIKE ?) ORDER BY timestamp DESC LIMIT ? OFFSET ?',
    [ctx.userId, 'anonymous', `%${query}%`, `%${query}%`, limit, offset]
  );
  return jsonResponse({
    query,
    timestamp: new Date().toISOString(),
    results: rows,
    pagination: { page, limit, count: rows.length },
  });
};

const saveSearch: RouteHandler = async (ctx) => {
  const body = await ctx.request.json() as { query?: string; title?: string; url?: string; snippet?: string; reliability?: number };
  if (!body.query || !body.title || !body.url) return errorResponse('Missing required fields: query, title, url', 400);

  const record = {
    id: crypto.randomUUID(),
    userId: ctx.userId,
    query: body.query,
    title: body.title,
    url: body.url,
    snippet: body.snippet || '',
    reliability: body.reliability || 50,
    isSaved: 1,
    timestamp: new Date().toISOString(),
  };
  await ctx.d1.runCommand(
    'INSERT INTO reality_searches (id, userId, query, title, url, snippet, reliability, isSaved, timestamp) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [record.id, record.userId, record.query, record.title, record.url, record.snippet, record.reliability, record.isSaved, record.timestamp]
  );
  return jsonResponse(record);
};

// --- 4. Enterprise Search ---
const searchEnterprise: RouteHandler = async (ctx) => {
  const query = ctx.url.searchParams.get('q') || '';
  if (!query) return errorResponse('Query parameter "q" is required', 400);
  const docType = ctx.url.searchParams.get('type') || '';
  const { page, limit, offset } = getPagination(ctx.url);

  let where = '(userId = ? OR userId = ?) AND (title LIKE ? OR content LIKE ?)';
  const params: any[] = [ctx.userId, 'anonymous', `%${query}%`, `%${query}%`];
  if (docType) { where += ' AND type = ?'; params.push(docType); }

  const rows = await ctx.d1.executeQuery(
    `SELECT * FROM enterprise_docs WHERE ${where} ORDER BY lastModified DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  return paginatedResponse(rows, page, limit);
};

const indexDocument: RouteHandler = async (ctx) => {
  const body = await ctx.request.json() as { title?: string; content?: string; type?: string; source?: string };
  if (!body.title || !body.content || !body.type) return errorResponse('Missing required fields: title, content, type', 400);

  const record = {
    docId: crypto.randomUUID(),
    userId: ctx.userId,
    title: body.title,
    content: body.content,
    type: body.type,
    source: body.source || 'upload',
    permissions: JSON.stringify([]),
    lastModified: new Date().toISOString(),
  };
  await ctx.d1.runCommand(
    'INSERT INTO enterprise_docs (docId, userId, title, content, type, source, permissions, lastModified) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [record.docId, record.userId, record.title, record.content, record.type, record.source, record.permissions, record.lastModified]
  );
  return jsonResponse(record);
};

const deleteDocument: RouteHandler = async (ctx) => {
  const id = ctx.params.id;
  await ctx.d1.runCommand('DELETE FROM enterprise_docs WHERE docId = ? AND userId = ?', [id, ctx.userId]);
  return jsonResponse({ success: true });
};

// --- 5. Personal Data Vault ---
const getVaultSecrets: RouteHandler = async (ctx) => {
  if (!ctx.kv) return jsonResponse({ data: [], pagination: { page: 1, limit: 20, count: 0 } });
  const keys = await ctx.kv.list(`vault_${ctx.userId}_`);
  const items: unknown[] = [];
  for (const key of keys) {
    const val = await ctx.kv.get<unknown>(key);
    if (val) items.push(val);
  }
  return jsonResponse({ data: items, pagination: { page: 1, limit: items.length, count: items.length } });
};

const createVaultSecret: RouteHandler = async (ctx) => {
  const body = await ctx.request.json() as { name?: string; value?: string; category?: string };
  if (!body.name || !body.value) return errorResponse('Missing required fields: name, value', 400);

  const record = {
    recordId: crypto.randomUUID(),
    secretName: body.name,
    encryptedValue: body.value, // already encrypted client-side with AES-GCM
    category: body.category || 'password',
    updatedBy: ctx.userId,
    lastUpdated: new Date().toISOString(),
  };
  if (ctx.kv) {
    await ctx.kv.put(`vault_${ctx.userId}_${record.recordId}`, record);
  }
  await logAudit(ctx.d1, ctx.userId, 'create', 'vault', record.recordId, { name: body.name }, ctx.request);
  return jsonResponse(record);
};

const deleteVaultSecret: RouteHandler = async (ctx) => {
  const id = ctx.params.id;
  if (ctx.kv) {
    await ctx.kv.delete(`vault_${ctx.userId}_${id}`);
  }
  await logAudit(ctx.d1, ctx.userId, 'delete', 'vault', id, {}, ctx.request);
  return jsonResponse({ success: true });
};

// --- 6. AI Contract Operating System ---
const getContracts: RouteHandler = async (ctx) => {
  const { page, limit, offset } = getPagination(ctx.url);
  const search = ctx.url.searchParams.get('q') || '';
  const status = ctx.url.searchParams.get('status') || '';

  let where = 'WHERE userId = ?';
  const params: any[] = [ctx.userId === 'anonymous' ? 'anonymous' : ctx.userId];
  if (search) { where += ' AND (title LIKE ? OR clientName LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }
  if (status) { where += ' AND status = ?'; params.push(status); }

  const rows = await ctx.d1.executeQuery(`SELECT * FROM contracts ${where} ORDER BY createdAt DESC LIMIT ? OFFSET ?`, [...params, limit, offset]);
  const parsed = rows.map((r: any) => ({
    ...r,
    clauses: JSON.parse(r.clauses),
    signatures: JSON.parse(r.signatures),
  }));
  return paginatedResponse(parsed, page, limit);
};

const createContract: RouteHandler = async (ctx) => {
  const body = await ctx.request.json() as { title?: string; clientName?: string; value?: number; clauses?: string[]; renewalDate?: string; notes?: string };
  if (!body.title || !body.clientName) return errorResponse('Missing required fields: title, clientName', 400);

  const now = new Date().toISOString();
  const record = {
    contractId: crypto.randomUUID(),
    userId: ctx.userId,
    title: body.title,
    clientName: body.clientName,
    value: body.value || 0,
    status: 'draft',
    clauses: JSON.stringify(body.clauses || []),
    signatures: JSON.stringify([]),
    renewalDate: body.renewalDate || null,
    notes: body.notes || '',
    createdAt: now,
    updatedAt: now,
  };
  await ctx.d1.runCommand(
    'INSERT INTO contracts (contractId, userId, title, clientName, value, status, clauses, signatures, renewalDate, notes, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [record.contractId, record.userId, record.title, record.clientName, record.value, record.status, record.clauses, record.signatures, record.renewalDate, record.notes, record.createdAt, record.updatedAt]
  );
  await logAudit(ctx.d1, ctx.userId, 'create', 'contracts', record.contractId, { title: body.title }, ctx.request);
  return jsonResponse({ ...record, clauses: body.clauses || [], signatures: [] });
};

const updateContract: RouteHandler = async (ctx) => {
  const id = ctx.params.id;
  const body = await ctx.request.json() as { title?: string; clientName?: string; value?: number; status?: string; clauses?: string[]; renewalDate?: string; notes?: string };
  const fields: string[] = [];
  const values: any[] = [];
  if (body.title) { fields.push('title = ?'); values.push(body.title); }
  if (body.clientName) { fields.push('clientName = ?'); values.push(body.clientName); }
  if (body.value !== undefined) { fields.push('value = ?'); values.push(body.value); }
  if (body.status) { fields.push('status = ?'); values.push(body.status); }
  if (body.clauses) { fields.push('clauses = ?'); values.push(JSON.stringify(body.clauses)); }
  if (body.renewalDate !== undefined) { fields.push('renewalDate = ?'); values.push(body.renewalDate); }
  if (body.notes !== undefined) { fields.push('notes = ?'); values.push(body.notes); }
  if (fields.length === 0) return errorResponse('No fields to update', 400);
  fields.push('updatedAt = ?');
  values.push(new Date().toISOString());
  values.push(id);
  values.push(ctx.userId === 'anonymous' ? 'anonymous' : ctx.userId);
  await ctx.d1.runCommand(`UPDATE contracts SET ${fields.join(', ')} WHERE contractId = ? AND userId = ?`, values);
  return jsonResponse({ success: true });
};

const deleteContract: RouteHandler = async (ctx) => {
  const id = ctx.params.id;
  await ctx.d1.runCommand('DELETE FROM contracts WHERE contractId = ? AND userId = ?', [id, ctx.userId === 'anonymous' ? 'anonymous' : ctx.userId]);
  return jsonResponse({ success: true });
};

// --- 7. Customer Feedback Intelligence ---
const getFeedback: RouteHandler = async (ctx) => {
  const { page, limit, offset } = getPagination(ctx.url);
  const sentiment = ctx.url.searchParams.get('sentiment') || '';
  const category = ctx.url.searchParams.get('category') || '';
  const minRating = ctx.url.searchParams.get('minRating') || '';

  let where = 'WHERE userId = ?';
  const params: any[] = [ctx.userId === 'anonymous' ? 'anonymous' : ctx.userId];
  if (sentiment) { where += ' AND sentiment = ?'; params.push(sentiment); }
  if (category) { where += ' AND category = ?'; params.push(category); }
  if (minRating) { where += ' AND rating >= ?'; params.push(parseInt(minRating, 10)); }

  const rows = await ctx.d1.executeQuery(`SELECT * FROM feedback ${where} ORDER BY timestamp DESC LIMIT ? OFFSET ?`, [...params, limit, offset]);
  return paginatedResponse(rows, page, limit);
};

const getFeedbackAnalytics: RouteHandler = async (ctx) => {
  const uid = ctx.userId === 'anonymous' ? 'anonymous' : ctx.userId;
  const [avgRating] = await ctx.d1.executeQuery<{ avg: number }>('SELECT AVG(rating) as avg FROM feedback WHERE userId = ?', [uid]);
  const sentimentCounts = await ctx.d1.executeQuery<{ sentiment: string; cnt: number }>('SELECT sentiment, COUNT(*) as cnt FROM feedback WHERE userId = ? GROUP BY sentiment', [uid]);
  const categoryCounts = await ctx.d1.executeQuery<{ category: string; cnt: number }>('SELECT category, COUNT(*) as cnt FROM feedback WHERE userId = ? GROUP BY category', [uid]);
  const totalCount = await ctx.d1.executeQuery<{ cnt: number }>('SELECT COUNT(*) as cnt FROM feedback WHERE userId = ?', [uid]);
  // NPS calculation: (promoters - detractors) / total * 100
  const promoters = await ctx.d1.executeQuery<{ cnt: number }>('SELECT COUNT(*) as cnt FROM feedback WHERE userId = ? AND rating >= 4', [uid]);
  const detractors = await ctx.d1.executeQuery<{ cnt: number }>('SELECT COUNT(*) as cnt FROM feedback WHERE userId = ? AND rating <= 2', [uid]);
  const total = totalCount[0]?.cnt || 0;
  const nps = total > 0 ? Math.round(((promoters[0]?.cnt || 0) - (detractors[0]?.cnt || 0)) / total * 100) : 0;

  return jsonResponse({
    averageRating: avgRating?.avg || 0,
    totalFeedback: total,
    nps,
    sentimentDistribution: sentimentCounts,
    categoryDistribution: categoryCounts,
  });
};

const createFeedback: RouteHandler = async (ctx) => {
  const body = await ctx.request.json() as { email?: string; text?: string; rating?: number; sentiment?: string; category?: string; source?: string };
  if (!body.email || !body.text || !body.rating) return errorResponse('Missing required fields: email, text, rating', 400);

  const now = new Date().toISOString();
  const record = {
    id: crypto.randomUUID(),
    userId: ctx.userId,
    customerEmail: body.email,
    feedbackText: body.text,
    rating: body.rating,
    sentiment: body.sentiment || 'neutral',
    category: body.category || 'general',
    source: body.source || 'web',
    assignedTo: null,
    status: 'open',
    timestamp: now,
    createdAt: now,
    updatedAt: now,
  };
  await ctx.d1.runCommand(
    'INSERT INTO feedback (id, userId, customerEmail, feedbackText, rating, sentiment, category, source, assignedTo, status, timestamp, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [record.id, record.userId, record.customerEmail, record.feedbackText, record.rating, record.sentiment, record.category, record.source, record.assignedTo, record.status, record.timestamp, record.createdAt, record.updatedAt]
  );
  return jsonResponse(record);
};

const deleteFeedback: RouteHandler = async (ctx) => {
  const id = ctx.params.id;
  await ctx.d1.runCommand('DELETE FROM feedback WHERE id = ? AND userId = ?', [id, ctx.userId === 'anonymous' ? 'anonymous' : ctx.userId]);
  return jsonResponse({ success: true });
};

// --- 8. Company Knowledge Graph ---
const getKnowledgeGraph: RouteHandler = async (ctx) => {
  const uid = ctx.userId === 'anonymous' ? 'anonymous' : ctx.userId;
  const nodes = await ctx.d1.executeQuery('SELECT * FROM knowledge_nodes WHERE userId = ? OR userId = ?', [uid, 'anonymous']);
  const edges = await ctx.d1.executeQuery('SELECT * FROM knowledge_edges WHERE userId = ? OR userId = ?', [uid, 'anonymous']);
  const parsedNodes = nodes.map((n: any) => ({ ...n, properties: JSON.parse(n.properties || '{}') }));
  return jsonResponse({ nodes: parsedNodes, edges });
};

const createKnowledgeNode: RouteHandler = async (ctx) => {
  const body = await ctx.request.json() as { label?: string; type?: string; properties?: Record<string, unknown> };
  if (!body.label || !body.type) return errorResponse('Missing required fields: label, type', 400);

  const record = {
    id: crypto.randomUUID(),
    userId: ctx.userId,
    label: body.label,
    type: body.type,
    properties: JSON.stringify(body.properties || {}),
  };
  await ctx.d1.runCommand(
    'INSERT INTO knowledge_nodes (id, userId, label, type, properties) VALUES (?, ?, ?, ?, ?)',
    [record.id, record.userId, record.label, record.type, record.properties]
  );
  return jsonResponse({ ...record, properties: body.properties || {} });
};

const createKnowledgeEdge: RouteHandler = async (ctx) => {
  const body = await ctx.request.json() as { source?: string; target?: string; relationship?: string };
  if (!body.source || !body.target || !body.relationship) {
    return errorResponse('Missing required fields: source, target, relationship', 400);
  }

  const record = { id: crypto.randomUUID(), userId: ctx.userId, ...body };
  await ctx.d1.runCommand(
    'INSERT INTO knowledge_edges (id, userId, source, target, relationship) VALUES (?, ?, ?, ?, ?)',
    [record.id, record.userId, record.source, record.target, record.relationship]
  );
  return jsonResponse(record);
};

const deleteKnowledgeNode: RouteHandler = async (ctx) => {
  const id = ctx.params.id;
  const uid = ctx.userId === 'anonymous' ? 'anonymous' : ctx.userId;
  await ctx.d1.runCommand('DELETE FROM knowledge_edges WHERE (source = ? OR target = ?) AND userId = ?', [id, id, uid]);
  await ctx.d1.runCommand('DELETE FROM knowledge_nodes WHERE id = ? AND userId = ?', [id, uid]);
  return jsonResponse({ success: true });
};

// --- 9. Universal Smart Shopping Assistant ---
const getShoppingDeals: RouteHandler = async (ctx) => {
  const query = ctx.url.searchParams.get('q') || '';
  if (!query) return errorResponse('Query parameter "q" is required', 400);
  const { page, limit, offset } = getPagination(ctx.url);

  const rows = await ctx.d1.executeQuery(
    'SELECT * FROM shopping_deals WHERE (userId = ? OR userId = ?) AND (query LIKE ? OR productName LIKE ?) ORDER BY savingPercent DESC LIMIT ? OFFSET ?',
    [ctx.userId, 'anonymous', `%${query}%`, `%${query}%`, limit, offset]
  );
  return paginatedResponse(rows.map((r: any) => ({ ...r, isWishlisted: Boolean(r.isWishlisted) })), page, limit);
};

const createShoppingDeal: RouteHandler = async (ctx) => {
  const body = await ctx.request.json() as {
    query?: string; productName?: string; originalPrice?: number;
    dealPrice?: number; storeName?: string; couponCode?: string; savingPercent?: number;
  };
  if (!body.productName || body.originalPrice === undefined || body.dealPrice === undefined || !body.storeName) {
    return errorResponse('Missing required fields: productName, originalPrice, dealPrice, storeName', 400);
  }

  const record = {
    id: crypto.randomUUID(),
    userId: ctx.userId,
    query: body.query || '',
    productName: body.productName,
    originalPrice: body.originalPrice,
    dealPrice: body.dealPrice,
    storeName: body.storeName,
    couponCode: body.couponCode || null,
    savingPercent: body.savingPercent || Math.round(((body.originalPrice - body.dealPrice) / body.originalPrice) * 100),
    isWishlisted: 0,
    timestamp: new Date().toISOString(),
  };
  await ctx.d1.runCommand(
    'INSERT INTO shopping_deals (id, userId, query, productName, originalPrice, dealPrice, storeName, couponCode, savingPercent, isWishlisted, timestamp) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [record.id, record.userId, record.query, record.productName, record.originalPrice, record.dealPrice, record.storeName, record.couponCode, record.savingPercent, record.isWishlisted, record.timestamp]
  );
  return jsonResponse({ ...record, isWishlisted: false });
};

const deleteShoppingDeal: RouteHandler = async (ctx) => {
  const id = ctx.params.id;
  await ctx.d1.runCommand('DELETE FROM shopping_deals WHERE id = ? AND userId = ?', [id, ctx.userId]);
  return jsonResponse({ success: true });
};

// --- 10. AI Investment Co-Pilot ---
const getInvestments: RouteHandler = async (ctx) => {
  const { page, limit, offset } = getPagination(ctx.url);
  const ticker = ctx.url.searchParams.get('ticker') || '';
  const action = ctx.url.searchParams.get('action') || '';

  let where = 'WHERE userId = ?';
  const params: any[] = [ctx.userId === 'anonymous' ? 'anonymous' : ctx.userId];
  if (ticker) { where += ' AND ticker = ?'; params.push(ticker); }
  if (action) { where += ' AND action = ?'; params.push(action); }

  const rows = await ctx.d1.executeQuery(`SELECT * FROM investment_recommendations ${where} ORDER BY timestamp DESC LIMIT ? OFFSET ?`, [...params, limit, offset]);
  return paginatedResponse(rows.map((r: any) => ({ ...r, isWatchlisted: Boolean(r.isWatchlisted) })), page, limit);
};

const createInvestment: RouteHandler = async (ctx) => {
  const body = await ctx.request.json() as {
    ticker?: string; action?: string; riskLevel?: string;
    priceAtRecommendation?: number; ratingReason?: string; portfolioId?: string;
  };
  if (!body.ticker || !body.action || !body.riskLevel || body.priceAtRecommendation === undefined || !body.ratingReason) {
    return errorResponse('Missing required fields: ticker, action, riskLevel, priceAtRecommendation, ratingReason', 400);
  }

  const record = {
    id: crypto.randomUUID(),
    userId: ctx.userId,
    ticker: body.ticker,
    action: body.action,
    riskLevel: body.riskLevel,
    priceAtRecommendation: body.priceAtRecommendation,
    ratingReason: body.ratingReason,
    portfolioId: body.portfolioId || null,
    isWatchlisted: 0,
    timestamp: new Date().toISOString(),
  };
  await ctx.d1.runCommand(
    'INSERT INTO investment_recommendations (id, userId, ticker, action, riskLevel, priceAtRecommendation, ratingReason, portfolioId, isWatchlisted, timestamp) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [record.id, record.userId, record.ticker, record.action, record.riskLevel, record.priceAtRecommendation, record.ratingReason, record.portfolioId, record.isWatchlisted, record.timestamp]
  );
  return jsonResponse({ ...record, isWatchlisted: false });
};

const deleteInvestment: RouteHandler = async (ctx) => {
  const id = ctx.params.id;
  await ctx.d1.runCommand('DELETE FROM investment_recommendations WHERE id = ? AND userId = ?', [id, ctx.userId === 'anonymous' ? 'anonymous' : ctx.userId]);
  return jsonResponse({ success: true });
};

// --- 11. Creator Micro-Payment Platform ---
const getTransactions: RouteHandler = async (ctx) => {
  const { page, limit, offset } = getPagination(ctx.url);
  const rows = await ctx.d1.executeQuery(
    'SELECT * FROM transactions WHERE userId = ? ORDER BY timestamp DESC LIMIT ? OFFSET ?',
    [ctx.userId === 'anonymous' ? 'anonymous' : ctx.userId, limit, offset]
  );
  return paginatedResponse(rows, page, limit);
};

const createTransaction: RouteHandler = async (ctx) => {
  const body = await ctx.request.json() as { creatorId?: string; amount?: number; senderNote?: string };
  if (!body.creatorId || body.amount === undefined) return errorResponse('Missing required fields: creatorId, amount', 400);
  if (body.amount <= 0) return errorResponse('Amount must be positive', 400);

  const now = new Date().toISOString();
  const record = {
    paymentId: crypto.randomUUID(),
    userId: ctx.userId,
    creatorId: body.creatorId,
    amount: body.amount,
    currency: 'USD',
    timestamp: now,
    senderNote: body.senderNote || null,
    status: 'completed',
    createdAt: now,
    updatedAt: now,
  };
  await ctx.d1.runCommand(
    'INSERT INTO transactions (paymentId, userId, creatorId, amount, currency, timestamp, senderNote, status, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [record.paymentId, record.userId, record.creatorId, record.amount, record.currency, record.timestamp, record.senderNote, record.status, record.createdAt, record.updatedAt]
  );
  return jsonResponse(record);
};

// Creator profiles
const getCreatorProfile: RouteHandler = async (ctx) => {
  const creatorId = ctx.params.id;
  const profiles = await ctx.d1.executeQuery('SELECT * FROM creator_profiles WHERE id = ? OR userId = ?', [creatorId, creatorId]);
  if (profiles.length === 0) return errorResponse('Creator profile not found', 404);
  return jsonResponse(profiles[0]);
};

const upsertCreatorProfile: RouteHandler = async (ctx) => {
  const body = await ctx.request.json() as { displayName?: string; bio?: string; category?: string; avatarUrl?: string };
  if (!body.displayName) return errorResponse('Missing required field: displayName', 400);

  const now = new Date().toISOString();
  const existing = await ctx.d1.executeQuery('SELECT id FROM creator_profiles WHERE userId = ?', [ctx.userId]);
  if (existing.length > 0) {
    await ctx.d1.runCommand(
      'UPDATE creator_profiles SET displayName = ?, bio = ?, category = ?, avatarUrl = ?, updatedAt = ? WHERE userId = ?',
      [body.displayName, body.bio || '', body.category || 'general', body.avatarUrl || '', now, ctx.userId]
    );
    return jsonResponse({ success: true, updated: true });
  }

  const record = {
    id: crypto.randomUUID(),
    userId: ctx.userId,
    displayName: body.displayName,
    bio: body.bio || '',
    category: body.category || 'general',
    avatarUrl: body.avatarUrl || '',
    totalEarnings: 0,
    followerCount: 0,
    createdAt: now,
    updatedAt: now,
  };
  await ctx.d1.runCommand(
    'INSERT INTO creator_profiles (id, userId, displayName, bio, category, avatarUrl, totalEarnings, followerCount, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [record.id, record.userId, record.displayName, record.bio, record.category, record.avatarUrl, record.totalEarnings, record.followerCount, record.createdAt, record.updatedAt]
  );
  return jsonResponse(record);
};

// --- 12. Gamified Learning Companion ---
const getLearningModules: RouteHandler = async (ctx) => {
  const { page, limit, offset } = getPagination(ctx.url);
  const subject = ctx.url.searchParams.get('subject') || '';
  const completed = ctx.url.searchParams.get('completed');

  let where = 'WHERE userId = ?';
  const params: any[] = [ctx.userId === 'anonymous' ? 'anonymous' : ctx.userId];
  if (subject) { where += ' AND subject = ?'; params.push(subject); }
  if (completed !== null && completed !== '') { where += ' AND completed = ?'; params.push(completed === 'true' ? 1 : 0); }

  const rows = await ctx.d1.executeQuery(`SELECT * FROM learning_modules ${where} LIMIT ? OFFSET ?`, [...params, limit, offset]);
  const parsed = rows.map((r: any) => ({
    ...r,
    completed: Boolean(r.completed),
    isBookmarked: Boolean(r.isBookmarked),
    quizQuestions: JSON.parse(r.quizQuestions),
  }));
  return paginatedResponse(parsed, page, limit);
};

const completeLesson: RouteHandler = async (ctx) => {
  const lessonId = ctx.params.lessonId;
  const uid = ctx.userId === 'anonymous' ? 'anonymous' : ctx.userId;
  const existing = await ctx.d1.executeQuery('SELECT lessonId, pointsEarned, streakDays FROM learning_modules WHERE lessonId = ? AND userId = ?', [lessonId, uid]);
  if (existing.length === 0) {
    return errorResponse('Lesson not found', 404);
  }
  const now = new Date().toISOString();
  const lesson = existing[0] as any;
  const newStreak = (lesson.streakDays || 0) + 1;
  await ctx.d1.runCommand('UPDATE learning_modules SET completed = 1, streakDays = ?, lastCompletedAt = ? WHERE lessonId = ? AND userId = ?', [newStreak, now, lessonId, uid]);
  await logAudit(ctx.d1, ctx.userId, 'complete_lesson', 'learning_modules', lessonId, { points: lesson.pointsEarned, streak: newStreak }, ctx.request);
  return jsonResponse({ success: true, pointsEarned: lesson.pointsEarned, streakDays: newStreak });
};

const createLearningModule: RouteHandler = async (ctx) => {
  const body = await ctx.request.json() as {
    title?: string; subject?: string; pointsEarned?: number;
    quizQuestions?: Array<{ question: string; options: string[]; answerIndex: number }>;
  };
  if (!body.title || !body.subject) return errorResponse('Missing required fields: title, subject', 400);

  const record = {
    lessonId: crypto.randomUUID(),
    userId: ctx.userId,
    title: body.title,
    subject: body.subject,
    completed: 0,
    pointsEarned: body.pointsEarned || 0,
    quizQuestions: JSON.stringify(body.quizQuestions || []),
    isBookmarked: 0,
    streakDays: 0,
    lastCompletedAt: null,
  };
  await ctx.d1.runCommand(
    'INSERT INTO learning_modules (lessonId, userId, title, subject, completed, pointsEarned, quizQuestions, isBookmarked, streakDays, lastCompletedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [record.lessonId, record.userId, record.title, record.subject, record.completed, record.pointsEarned, record.quizQuestions, record.isBookmarked, record.streakDays, record.lastCompletedAt]
  );
  return jsonResponse({
    ...record,
    completed: false,
    isBookmarked: false,
    quizQuestions: body.quizQuestions || [],
  });
};

const deleteLearningModule: RouteHandler = async (ctx) => {
  const id = ctx.params.id;
  await ctx.d1.runCommand('DELETE FROM learning_modules WHERE lessonId = ? AND userId = ?', [id, ctx.userId === 'anonymous' ? 'anonymous' : ctx.userId]);
  return jsonResponse({ success: true });
};

// --- 13. Sustainability Tracker ---
const getFootprints: RouteHandler = async (ctx) => {
  const { page, limit, offset } = getPagination(ctx.url);
  const activityType = ctx.url.searchParams.get('type') || '';

  let where = 'WHERE userId = ?';
  const params: any[] = [ctx.userId === 'anonymous' ? 'anonymous' : ctx.userId];
  if (activityType) { where += ' AND activityType = ?'; params.push(activityType); }

  const rows = await ctx.d1.executeQuery(`SELECT * FROM footprints ${where} ORDER BY timestamp DESC LIMIT ? OFFSET ?`, [...params, limit, offset]);
  return paginatedResponse(rows, page, limit);
};

const getFootprintAnalytics: RouteHandler = async (ctx) => {
  const uid = ctx.userId === 'anonymous' ? 'anonymous' : ctx.userId;
  const totalCarbon = await ctx.d1.executeQuery<{ total: number }>('SELECT SUM(carbonOutputKg) as total FROM footprints WHERE userId = ?', [uid]);
  const totalOffset = await ctx.d1.executeQuery<{ total: number }>('SELECT SUM(carbonOffsetKg) as total FROM footprints WHERE userId = ?', [uid]);
  const totalPoints = await ctx.d1.executeQuery<{ total: number }>('SELECT SUM(pointsEarned) as total FROM footprints WHERE userId = ?', [uid]);
  const byType = await ctx.d1.executeQuery<{ activityType: string; cnt: number; totalCarbon: number }>('SELECT activityType, COUNT(*) as cnt, SUM(carbonOutputKg) as totalCarbon FROM footprints WHERE userId = ? GROUP BY activityType', [uid]);

  return jsonResponse({
    totalCarbonKg: totalCarbon[0]?.total || 0,
    totalOffsetKg: totalOffset[0]?.total || 0,
    totalPoints: totalPoints[0]?.total || 0,
    netCarbonKg: (totalCarbon[0]?.total || 0) - (totalOffset[0]?.total || 0),
    byActivityType: byType,
  });
};

const createFootprint: RouteHandler = async (ctx) => {
  const body = await ctx.request.json() as { type?: string; carbon?: number; offset?: number };
  if (!body.type || body.carbon === undefined || body.offset === undefined) {
    return errorResponse('Missing required fields: type, carbon, offset', 400);
  }

  const now = new Date().toISOString();
  const record = {
    id: crypto.randomUUID(),
    userId: ctx.userId,
    activityType: body.type,
    carbonOutputKg: body.carbon,
    carbonOffsetKg: body.offset,
    pointsEarned: Math.round(body.offset * 3),
    timestamp: now,
    createdAt: now,
    updatedAt: now,
  };
  await ctx.d1.runCommand(
    'INSERT INTO footprints (id, userId, activityType, carbonOutputKg, carbonOffsetKg, pointsEarned, timestamp, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [record.id, record.userId, record.activityType, record.carbonOutputKg, record.carbonOffsetKg, record.pointsEarned, record.timestamp, record.createdAt, record.updatedAt]
  );
  return jsonResponse(record);
};

const deleteFootprint: RouteHandler = async (ctx) => {
  const id = ctx.params.id;
  await ctx.d1.runCommand('DELETE FROM footprints WHERE id = ? AND userId = ?', [id, ctx.userId === 'anonymous' ? 'anonymous' : ctx.userId]);
  return jsonResponse({ success: true });
};

// --- Cross-cutting: Collections ---
const getCollections: RouteHandler = async (ctx) => {
  const productId = ctx.url.searchParams.get('productId') || '';
  let where = 'WHERE userId = ?';
  const params: any[] = [ctx.userId];
  if (productId) { where += ' AND productId = ?'; params.push(productId); }
  const rows = await ctx.d1.executeQuery(`SELECT * FROM collections ${where} ORDER BY createdAt DESC`, params);
  return jsonResponse(rows);
};

const createCollection: RouteHandler = async (ctx) => {
  const body = await ctx.request.json() as { name?: string; description?: string; productId?: string; color?: string };
  if (!body.name || !body.productId) return errorResponse('Missing required fields: name, productId', 400);
  const now = new Date().toISOString();
  const record = {
    id: crypto.randomUUID(),
    userId: ctx.userId,
    name: body.name,
    description: body.description || '',
    productId: body.productId,
    color: body.color || '#6366f1',
    itemCount: 0,
    createdAt: now,
    updatedAt: now,
  };
  await ctx.d1.runCommand(
    'INSERT INTO collections (id, userId, name, description, productId, color, itemCount, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [record.id, record.userId, record.name, record.description, record.productId, record.color, record.itemCount, record.createdAt, record.updatedAt]
  );
  return jsonResponse(record);
};

const deleteCollection: RouteHandler = async (ctx) => {
  const id = ctx.params.id;
  await ctx.d1.runCommand('DELETE FROM collections WHERE id = ? AND userId = ?', [id, ctx.userId]);
  return jsonResponse({ success: true });
};

// --- Cross-cutting: Audit Logs ---
const getAuditLogs: RouteHandler = async (ctx) => {
  const authErr = requireAuth(ctx);
  if (authErr) return authErr;
  const { page, limit, offset } = getPagination(ctx.url);
  const rows = await ctx.d1.executeQuery('SELECT * FROM audit_logs WHERE userId = ? ORDER BY timestamp DESC LIMIT ? OFFSET ?', [ctx.userId, limit, offset]);
  return paginatedResponse(rows, page, limit);
};

// --- Cross-cutting: Activity History ---
const getActivityHistory: RouteHandler = async (ctx) => {
  const { page, limit, offset } = getPagination(ctx.url);
  const productId = ctx.url.searchParams.get('productId') || '';
  let where = 'WHERE userId = ?';
  const params: any[] = [ctx.userId === 'anonymous' ? 'anonymous' : ctx.userId];
  if (productId) { where += ' AND productId = ?'; params.push(productId); }
  const rows = await ctx.d1.executeQuery(`SELECT * FROM activity_history ${where} ORDER BY timestamp DESC LIMIT ? OFFSET ?`, [...params, limit, offset]);
  return paginatedResponse(rows, page, limit);
};

// --- Cross-cutting: Bookmarks ---
const getBookmarks: RouteHandler = async (ctx) => {
  const resourceType = ctx.url.searchParams.get('type') || '';
  let where = 'WHERE userId = ?';
  const params: any[] = [ctx.userId];
  if (resourceType) { where += ' AND resourceType = ?'; params.push(resourceType); }
  const rows = await ctx.d1.executeQuery(`SELECT * FROM bookmarks ${where} ORDER BY createdAt DESC`, params);
  return jsonResponse(rows);
};

const createBookmark: RouteHandler = async (ctx) => {
  const body = await ctx.request.json() as { resourceType?: string; resourceId?: string; label?: string };
  if (!body.resourceType || !body.resourceId) return errorResponse('Missing required fields: resourceType, resourceId', 400);
  const record = {
    id: crypto.randomUUID(),
    userId: ctx.userId,
    resourceType: body.resourceType,
    resourceId: body.resourceId,
    label: body.label || '',
    createdAt: new Date().toISOString(),
  };
  await ctx.d1.runCommand(
    'INSERT INTO bookmarks (id, userId, resourceType, resourceId, label, createdAt) VALUES (?, ?, ?, ?, ?, ?)',
    [record.id, record.userId, record.resourceType, record.resourceId, record.label, record.createdAt]
  );
  return jsonResponse(record);
};

const deleteBookmark: RouteHandler = async (ctx) => {
  const id = ctx.params.id;
  await ctx.d1.runCommand('DELETE FROM bookmarks WHERE id = ? AND userId = ?', [id, ctx.userId]);
  return jsonResponse({ success: true });
};

// --- Cross-cutting: Export/Import ---
const exportData: RouteHandler = async (ctx) => {
  const resource = ctx.params.resource;
  const uid = ctx.userId === 'anonymous' ? 'anonymous' : ctx.userId;
  const tableMap: Record<string, string> = {
    memories: 'memories',
    employees: 'employees',
    contracts: 'contracts',
    feedback: 'feedback',
    investments: 'investment_recommendations',
    footprints: 'footprints',
    transactions: 'transactions',
    learning: 'learning_modules',
  };
  const table = tableMap[resource];
  if (!table) return errorResponse('Unknown resource type', 400);
  const rows = await ctx.d1.executeQuery(`SELECT * FROM ${table} WHERE userId = ?`, [uid]);
  return jsonResponse({ resource, exportedAt: new Date().toISOString(), count: rows.length, data: rows });
};

// --- Health check ---
const healthCheck: RouteHandler = async () => {
  return jsonResponse({ status: 'healthy', version: '2.0.0', timestamp: new Date().toISOString() });
};

// --- Route Registry ---
const routes: Route[] = [
  // Health
  defineRoute('GET', '/api/health', healthCheck),
  defineRoute('GET', '/api/v1/health', healthCheck),

  // Auth (both versioned and unversioned for backward compat)
  defineRoute('POST', '/api/auth/register', authRegister),
  defineRoute('POST', '/api/auth/login', authLogin),
  defineRoute('GET', '/api/auth/me', authMe),
  defineRoute('PATCH', '/api/auth/me', updateProfile),
  defineRoute('POST', '/api/v1/auth/register', authRegister),
  defineRoute('POST', '/api/v1/auth/login', authLogin),
  defineRoute('GET', '/api/v1/auth/me', authMe),
  defineRoute('PATCH', '/api/v1/auth/me', updateProfile),

  // 1. Memories
  defineRoute('GET', '/api/memories', getMemories),
  defineRoute('POST', '/api/memories', createMemory),
  defineRoute('PUT', '/api/memories/:id', updateMemory),
  defineRoute('DELETE', '/api/memories/:id', deleteMemory),

  // 2. Employees
  defineRoute('GET', '/api/employees', getEmployees),
  defineRoute('POST', '/api/employees', createEmployee),
  defineRoute('PUT', '/api/employees/:id', updateEmployee),
  defineRoute('DELETE', '/api/employees/:id', deleteEmployee),

  // 3. Reality Search
  defineRoute('GET', '/api/reality-search', searchReality),
  defineRoute('POST', '/api/reality-search', saveSearch),

  // 4. Enterprise Search
  defineRoute('GET', '/api/enterprise-search', searchEnterprise),
  defineRoute('POST', '/api/enterprise-docs', indexDocument),
  defineRoute('DELETE', '/api/enterprise-docs/:id', deleteDocument),

  // 5. Vault
  defineRoute('GET', '/api/vault', getVaultSecrets),
  defineRoute('POST', '/api/vault', createVaultSecret),
  defineRoute('DELETE', '/api/vault/:id', deleteVaultSecret),

  // 6. Contracts
  defineRoute('GET', '/api/contracts', getContracts),
  defineRoute('POST', '/api/contracts', createContract),
  defineRoute('PUT', '/api/contracts/:id', updateContract),
  defineRoute('DELETE', '/api/contracts/:id', deleteContract),

  // 7. Feedback
  defineRoute('GET', '/api/feedback', getFeedback),
  defineRoute('GET', '/api/feedback/analytics', getFeedbackAnalytics),
  defineRoute('POST', '/api/feedback', createFeedback),
  defineRoute('DELETE', '/api/feedback/:id', deleteFeedback),

  // 8. Knowledge Graph
  defineRoute('GET', '/api/knowledge-graph', getKnowledgeGraph),
  defineRoute('POST', '/api/knowledge-graph/nodes', createKnowledgeNode),
  defineRoute('POST', '/api/knowledge-graph/edges', createKnowledgeEdge),
  defineRoute('DELETE', '/api/knowledge-graph/nodes/:id', deleteKnowledgeNode),

  // 9. Shopping
  defineRoute('GET', '/api/shopping-deals', getShoppingDeals),
  defineRoute('POST', '/api/shopping-deals', createShoppingDeal),
  defineRoute('DELETE', '/api/shopping-deals/:id', deleteShoppingDeal),

  // 10. Investments
  defineRoute('GET', '/api/investments', getInvestments),
  defineRoute('POST', '/api/investments', createInvestment),
  defineRoute('DELETE', '/api/investments/:id', deleteInvestment),

  // 11. Transactions & Creators
  defineRoute('GET', '/api/transactions', getTransactions),
  defineRoute('POST', '/api/transactions', createTransaction),
  defineRoute('GET', '/api/creators/:id', getCreatorProfile),
  defineRoute('POST', '/api/creators', upsertCreatorProfile),

  // 12. Learning
  defineRoute('GET', '/api/learning', getLearningModules),
  defineRoute('POST', '/api/learning', createLearningModule),
  defineRoute('POST', '/api/learning/:lessonId/complete', completeLesson),
  defineRoute('DELETE', '/api/learning/:id', deleteLearningModule),

  // 13. Sustainability
  defineRoute('GET', '/api/footprints', getFootprints),
  defineRoute('GET', '/api/footprints/analytics', getFootprintAnalytics),
  defineRoute('POST', '/api/footprints', createFootprint),
  defineRoute('DELETE', '/api/footprints/:id', deleteFootprint),

  // Cross-cutting
  defineRoute('GET', '/api/collections', getCollections),
  defineRoute('POST', '/api/collections', createCollection),
  defineRoute('DELETE', '/api/collections/:id', deleteCollection),
  defineRoute('GET', '/api/audit-logs', getAuditLogs),
  defineRoute('GET', '/api/activity-history', getActivityHistory),
  defineRoute('GET', '/api/bookmarks', getBookmarks),
  defineRoute('POST', '/api/bookmarks', createBookmark),
  defineRoute('DELETE', '/api/bookmarks/:id', deleteBookmark),
  defineRoute('GET', '/api/export/:resource', exportData),
];

// --- Main Worker ---
let migrated = false;

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // CORS Preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: CORS_HEADERS });
    }

    try {
      const d1 = new D1Store(env.DB);
      const kv = env.KV ? new KVStore(env.KV) : null;

      // Run migrations once per worker instance
      if (!migrated) {
        await runMigrations(d1);
        migrated = true;
      }

      // Extract user identity from JWT
      let userId = 'anonymous';
      const authHeader = request.headers.get('Authorization');
      if (authHeader?.startsWith('Bearer ') && env.JWT_SECRET) {
        const token = authHeader.substring(7);
        const payload = await verifyJWT(token, env.JWT_SECRET);
        if (payload?.sub) {
          userId = payload.sub as string;
        }
      }

      // Route matching
      const matched = matchRoute(routes, request.method, url.pathname);
      if (!matched) {
        return errorResponse('Not Found', 404);
      }

      const ctx: RouteContext = {
        request,
        env,
        url,
        d1,
        kv,
        userId,
        params: matched.params,
      };

      return matched.handler(ctx);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Internal server error';
      return errorResponse(message, 500);
    }
  },
};
