# API Documentation

## Base URL

- **Local Development**: `http://localhost:8787`
- **Production**: Configured via Cloudflare Workers custom domain

## Authentication

All endpoints (except auth routes and health check) accept an optional `Authorization` header:

```
Authorization: Bearer <jwt_token>
```

Tokens are obtained via `/api/auth/login` or `/api/auth/register`.

## Common Headers

All responses include:

| Header | Value |
|--------|-------|
| `Content-Type` | `application/json` |
| `Access-Control-Allow-Origin` | `*` |
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `DENY` |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` |

## Error Responses

All errors return:

```json
{ "error": "Human-readable error message" }
```

| Status | Meaning |
|--------|---------|
| 400 | Bad Request — missing or invalid fields |
| 401 | Unauthorized — invalid or expired token |
| 404 | Not Found — no matching route |
| 409 | Conflict — resource already exists |
| 500 | Internal Server Error |
| 503 | Service Unavailable — missing server configuration |

---

## Health Check

### `GET /api/health`

Returns server health status.

**Response:**
```json
{ "status": "healthy", "timestamp": "2024-01-15T10:30:00.000Z" }
```

---

## Authentication

### `POST /api/auth/register`

Register a new user account.

**Request Body:**
```json
{
  "email": "user@company.com",
  "password": "securePassword123",
  "name": "John Doe"
}
```

**Constraints:**
- `password` must be ≥ 8 characters
- `email` must be unique

**Response (201):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiJ9...",
  "user": { "id": "uuid", "email": "user@company.com", "name": "John Doe", "role": "user" }
}
```

### `POST /api/auth/login`

Authenticate with email and password.

**Request Body:**
```json
{
  "email": "user@company.com",
  "password": "securePassword123"
}
```

**Response (200):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiJ9...",
  "user": { "id": "uuid", "email": "user@company.com", "name": "John Doe", "role": "user" }
}
```

### `GET /api/auth/me`

Get the currently authenticated user profile. Requires `Authorization` header.

**Response (200):**
```json
{
  "user": { "id": "uuid", "email": "user@company.com", "name": "John Doe", "role": "user" }
}
```

---

## Product APIs

### 1. AI Memory Layer

#### `GET /api/memories`
Returns all stored memories, ordered by timestamp descending.

#### `POST /api/memories`
Create a new memory.

**Body:** `{ "text": "Remember this", "tags": ["user", "web"] }`

---

### 2. Autonomous Digital Employees

#### `GET /api/employees`
Returns all digital employees.

#### `POST /api/employees`
Create a new employee.

**Body:** `{ "name": "Agent Alpha", "role": "Data Analyst", "systemPrompt": "...", "skills": ["Python"] }`

---

### 3. Reality Search Engine

#### `GET /api/reality-search?q=<query>`
Search physical world data. Query parameter `q` is required.

---

### 4. Enterprise Search

#### `GET /api/enterprise-search?q=<query>`
Search across all enterprise documents. Query parameter `q` is required.

---

### 5. Personal Data Vault

#### `GET /api/vault`
Returns all vault secrets (from Cloudflare KV).

#### `POST /api/vault`
Store a new secret.

**Body:** `{ "name": "API_KEY", "value": "secret-value" }`

---

### 6. AI Contract Operating System

#### `GET /api/contracts`
Returns all contracts.

#### `POST /api/contracts`
Create a new contract.

**Body:** `{ "title": "Service Agreement", "clientName": "Acme Corp", "value": 50000, "clauses": ["SLA"] }`

---

### 7. Customer Feedback Intelligence

#### `GET /api/feedback`
Returns all feedback, ordered by timestamp descending.

#### `POST /api/feedback`
Submit new feedback.

**Body:** `{ "email": "customer@example.com", "text": "Great!", "rating": 5, "sentiment": "positive", "category": "General" }`

---

### 8. Company Knowledge Graph

#### `GET /api/knowledge-graph`
Returns all nodes and edges.

#### `POST /api/knowledge-graph/nodes`
Create a new node.

**Body:** `{ "label": "Company HQ", "type": "location", "properties": {} }`

#### `POST /api/knowledge-graph/edges`
Create a new edge.

**Body:** `{ "source": "node-id-1", "target": "node-id-2", "relationship": "LOCATED_AT" }`

---

### 9. Smart Shopping Assistant

#### `GET /api/shopping-deals?q=<query>`
Search for shopping deals. Query parameter `q` is required.

#### `POST /api/shopping-deals`
Add a new deal.

**Body:** `{ "productName": "Laptop", "originalPrice": 1200, "dealPrice": 999, "storeName": "TechStore" }`

---

### 10. AI Investment Co-Pilot

#### `GET /api/investments`
Returns all investment recommendations.

#### `POST /api/investments`
Create a new recommendation.

**Body:** `{ "ticker": "NVDA", "action": "buy", "riskLevel": "high", "priceAtRecommendation": 120.0, "ratingReason": "..." }`

---

### 11. Creator Micro-Payments

#### `GET /api/transactions`
Returns all payment transactions.

#### `POST /api/transactions`
Send a micro-payment.

**Body:** `{ "creatorId": "creator-1", "amount": 5.99, "senderNote": "Great content!" }`

---

### 12. Gamified Learning

#### `GET /api/learning`
Returns all learning modules.

#### `POST /api/learning`
Create a new learning module.

**Body:** `{ "title": "TypeScript Basics", "subject": "Programming", "pointsEarned": 100 }`

#### `POST /api/learning/:lessonId/complete`
Mark a lesson as completed.

---

### 13. Sustainability Tracker

#### `GET /api/footprints`
Returns all activity footprints.

#### `POST /api/footprints`
Log a new sustainability activity.

**Body:** `{ "type": "transport", "carbon": 10.5, "offset": 3.2 }`
