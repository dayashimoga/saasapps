# Technical Architecture

## System Overview

This monorepo is an enterprise-grade product platform containing **13 independent SaaS applications** that share a common engineering substrate. Every application targets two deployment surfaces:

- **Web**: Next.js applications deployed to Cloudflare Pages
- **Mobile**: React Native applications built with Expo/EAS

## Architecture Principles

| Principle | Implementation |
|-----------|---------------|
| Domain Driven Design | Each product owns its domain types, API routes, and UI views |
| Clean Architecture | Business logic in shared packages, presentation in apps |
| Hexagonal Architecture | Database/AI adapters behind interfaces (`D1Store`, `KVStore`, `AIClient`) |
| SOLID | Single-responsibility packages, open for extension via providers |
| Repository Pattern | `D1Store`, `KVStore`, `DurableObjectRepository` abstract storage |
| Dependency Injection | `AIClient` accepts provider/key/model config at construction |

## Layered Architecture

```mermaid
graph TB
    subgraph "Presentation Layer"
        WEB["Web Apps (Next.js)"]
        MOB["Mobile Apps (Expo)"]
    end

    subgraph "Application Layer"
        CORE["@monorepo/core - Product Engine"]
        AUTH["@monorepo/authentication"]
        SDK["@monorepo/api-sdk"]
    end

    subgraph "Domain Layer"
        TYPES["@monorepo/shared-types (Zod Schemas)"]
    end

    subgraph "Infrastructure Layer"
        DB["@monorepo/database (D1, KV, DO)"]
        AI["@monorepo/ai (OpenAI, Anthropic, Gemini, CF)"]
        WORKER["API Worker (Cloudflare Workers)"]
    end

    subgraph "Design Layer"
        DS["@monorepo/design-system"]
        UI["@monorepo/ui"]
    end

    WEB --> CORE
    MOB --> SDK
    CORE --> AUTH
    CORE --> SDK
    CORE --> UI
    SDK --> TYPES
    WORKER --> DB
    WORKER --> TYPES
    UI --> DS
    AUTH --> UI
```

## Package Dependency Graph

```
@monorepo/shared-types    → (none, leaf)
@monorepo/design-system   → (none, leaf)
@monorepo/database        → shared-types
@monorepo/ai              → (none, leaf)
@monorepo/ui              → design-system
@monorepo/authentication  → ui
@monorepo/api-sdk         → shared-types
@monorepo/core            → ui, authentication, api-sdk, ai, design-system
```

## Data Flow

1. **User Action** → React component captures interaction
2. **API SDK** → TanStack Query hook calls `ApiClient.request()` with Zod validation
3. **HTTP Request** → Fetch to Cloudflare Worker API endpoint
4. **Router** → Worker matches route pattern, extracts JWT identity
5. **Handler** → Route handler validates input, executes D1/KV query
6. **Response** → JSON response with CORS + security headers
7. **Cache Update** → TanStack Query invalidates and refetches

## Authentication Flow

1. User submits credentials on `SignInScreen`
2. `POST /api/auth/login` validates password via PBKDF2 (Web Crypto API)
3. Worker issues JWT (HS256, 24h expiry) signed with `JWT_SECRET`
4. Client stores JWT in `localStorage` under `session_token` key
5. All subsequent API calls include `Authorization: Bearer <token>`
6. Worker verifies JWT on each request, extracts `userId`

## Database Architecture

### Cloudflare D1 (SQL)
- Primary storage for structured data
- Tables: `users`, `memories`, `employees`, `contracts`, `feedback`, `footprints`, `transactions`, `reality_searches`, `enterprise_docs`, `knowledge_nodes`, `knowledge_edges`, `shopping_deals`, `investment_recommendations`, `learning_modules`
- Auto-migration on first worker request

### Cloudflare KV (Key-Value)
- Used for: Vault secrets (encrypted credentials)
- Prefix-based namespacing: `vault_<recordId>`

### Cloudflare Durable Objects
- Abstraction provided via `DurableObjectRepository`
- Designed for: real-time collaboration features (future)

## Security Architecture

| Layer | Mechanism |
|-------|-----------|
| Transport | HTTPS (Cloudflare edge TLS) |
| Authentication | JWT (HS256) with PBKDF2 password hashing |
| Authorization | Role-based (`user`, `admin`) in JWT claims |
| Input Validation | Zod schema validation on API responses |
| CORS | Configurable origin whitelist |
| Headers | CSP, HSTS, X-Frame-Options, X-Content-Type-Options |
| Secrets | Base64 encoded vault values (upgrade path: AES-GCM encryption) |

## Deployment Architecture

### Web (Cloudflare Pages)
- Each web app builds as a Next.js static/SSR application
- Deployed independently via `wrangler pages deploy`
- Edge-first rendering via Cloudflare's global network

### API (Cloudflare Workers)
- Single shared API worker handles all 13 product domains
- D1 and KV bindings configured in `wrangler.toml`
- Auto-scaling, zero cold starts

### Mobile (Expo/EAS)
- Android: APK and AAB artifacts via EAS Build
- iOS: IPA artifacts when signing credentials are available
- OTA updates via Expo Updates

## External Dependencies

| Dependency | Purpose | Required |
|-----------|---------|----------|
| Cloudflare Account | D1, KV, Workers, Pages hosting | Yes (for deployment) |
| OpenAI API Key | AI text generation & embeddings | Optional |
| Anthropic API Key | AI text generation | Optional |
| Google AI API Key | Gemini text generation | Optional |
| Expo/EAS Account | Mobile app builds | Yes (for mobile builds) |
| Apple Developer Account | iOS IPA signing | Optional |
| Google Play Console | Android AAB publishing | Optional |
