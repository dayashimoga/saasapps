# Software Requirements Specification (SRS)

## 1. Introduction

This system is an enterprise-grade multi-product platform monorepo containing 13 independent SaaS products sharing unified core packages. Every client app compiles as a statically deployable Next.js web application (Cloudflare Pages) or an Expo native mobile application (Android/iOS).

### 1.1 Purpose
Provide a unified platform for building, testing, deploying, and maintaining 13 independent commercial SaaS products with shared infrastructure.

### 1.2 Scope
The platform covers: user authentication, data storage (Cloudflare D1/KV), AI provider abstraction, cross-platform UI, CI/CD automation, and comprehensive testing.

---

## 2. Functional Requirements

### 2.1 Identity & Access Portal
- **FR-1.1**: Users must register with email, password (≥8 characters), and name
- **FR-1.2**: Passwords must be hashed using PBKDF2 with 100,000 iterations via Web Crypto API
- **FR-1.3**: Upon successful authentication, a JWT token (HS256, 24h expiry) must be issued
- **FR-1.4**: JWT tokens must be stored in client storage and included in API request headers
- **FR-1.5**: Token validation must occur on every authenticated API request
- **FR-1.6**: Users must be able to sign out, clearing all stored session data

### 2.2 Client-SDK Query Lifecycle
- **FR-2.1**: All API queries must execute asynchronously via TanStack Query hooks
- **FR-2.2**: Queries must retry automatically (minimum 2 attempts) for network resilience
- **FR-2.3**: All API responses must be validated against Zod schemas before use
- **FR-2.4**: Mutation success must trigger automatic cache invalidation and refetch

### 2.3 AI Provider Abstraction
- **FR-3.1**: The system must support OpenAI, Anthropic, Gemini, and Cloudflare AI providers
- **FR-3.2**: Provider, model, and base URL must be configurable per instance
- **FR-3.3**: Missing API keys must raise `MissingApiKeyError` with provider name
- **FR-3.4**: Network failures must raise `ApiConnectionError` with details
- **FR-3.5**: Text embeddings must be available for vector search use cases

### 2.4 API Worker
- **FR-4.1**: All 13 product domains must have D1-backed CRUD endpoints
- **FR-4.2**: Database schema migrations must run automatically on first request
- **FR-4.3**: All POST endpoints must validate required fields and return 400 for invalid input
- **FR-4.4**: CORS preflight requests must be handled on all routes
- **FR-4.5**: A health check endpoint must be available at `/api/health`

### 2.5 Product-Specific Requirements

| Product | Key Features |
|---------|-------------|
| Memory Layer | Store/retrieve AI memories with tags and relevance scores |
| Digital Employees | Create/manage autonomous AI agents with skills and status |
| Reality Search | Query-based search with reliability percentages |
| Enterprise Search | Multi-source document search (PDF, Slack, Email, Notion, Jira) |
| Data Vault | Encrypted credential storage via Cloudflare KV |
| Contract OS | Contract lifecycle management with clauses and signatures |
| Feedback Intel | Customer feedback with sentiment analysis and ratings |
| Knowledge Graph | Entity-relationship graph with nodes and edges |
| Shopping Assistant | Price comparison with deal tracking and coupons |
| Investment Copilot | Stock recommendations with risk levels |
| Creator Payments | Micro-payment transactions with sender notes |
| Learning Companion | Gamified lessons with quiz questions and XP points |
| Sustainability | Carbon footprint tracking with eco-points |

---

## 3. Non-Functional Requirements

### 3.1 Performance
- Next.js pages must use code-splitting and lazy loading
- Target Lighthouse performance score > 95
- API response time < 200ms at edge (P95)

### 3.2 Security
- All API responses include security headers (CSP, HSTS, X-Frame-Options)
- Passwords hashed with PBKDF2 (100,000 iterations, SHA-256)
- JWT tokens signed with HS256, 24-hour expiry
- Vault secrets encoded before storage

### 3.3 Scalability
- Cloudflare Workers auto-scale globally
- D1 database supports read replicas
- KV storage has eventual consistency with TTL support

### 3.4 Reliability
- API retries: minimum 2 attempts on failure
- Offline session restoration from cached user profile
- Graceful error handling with structured error responses

### 3.5 Testing
- Coverage thresholds: ≥90% (statements, branches, functions, lines)
- All tests must pass with 100% pass rate
- No skipped or flaky tests permitted

### 3.6 Accessibility
- Semantic HTML with proper ARIA attributes
- Keyboard navigation support
- Form labels and error announcements
- Color contrast compliance
