# Enterprise Multi-Product Monorepo — Implementation Plan

## Current State Assessment

The repository already has a solid foundation:

- **27 apps**: 13 web (Next.js) + 13 mobile (Expo) + 1 API worker (Cloudflare)
- **8 shared packages**: `shared-types`, `design-system`, `ui`, `authentication`, `database`, `ai`, `api-sdk`, `core`
- **White-label engine**: `@monorepo/core` drives all 13 products via a single `ProductEngine` component
- **Cloudflare-native**: D1, KV, Durable Objects abstractions in `@monorepo/database`
- **CI/CD**: Basic GitHub Actions with matrix builds for Cloudflare + Expo
- **Type safety**: Zod schemas in `shared-types`, validated in `api-sdk`
- **13 product domains**: Memory, Employees, Reality, Enterprise-Search, Vault, Contract, Feedback, Knowledge-Graph, Shopping, Investment, Creators, Learning, Sustainability

### Critical Gaps Identified

| Gap | Severity | Details |
|-----|----------|---------|
| No tests exist anywhere | 🔴 Critical | Zero test files, no test infrastructure |
| Auth is simulated | 🔴 Critical | `login()` accepts any email/password, creates mock user |
| Some API routes return hardcoded data | 🟡 Major | Routes 3, 4, 8, 9, 10, 12 return static arrays instead of querying D1 |
| No lint/type-check scripts in packages | 🟡 Major | Individual packages lack lint/type-check scripts |
| Mobile apps are incomplete | 🟡 Major | `mobile-memory/app/index.tsx` has empty `productId`, `title`, `desc` |
| Missing D1 schema migrations | 🟡 Major | No migration runner — schemas defined but not applied |
| No offline capabilities | 🟡 Major | No service worker, no local caching strategy |
| Documentation is skeletal | 🟠 Moderate | Only 3 doc files, all brief |
| No security headers | 🟠 Moderate | CSP mentioned in README but not implemented |
| Single monolith `core/src/index.tsx` | 🟠 Moderate | 915-line file with all 13 product views |

---

## User Review Required

> [!IMPORTANT]
> **Credit Budget Constraint**: You specified ~200 AI credits remaining. This is a massive undertaking that would realistically require 500+ credits for full implementation. I need to prioritize ruthlessly.

> [!WARNING]
> **The directive asks for "no TODOs, no placeholders, no mock business logic."** However, authentication currently simulates login (accepts any credentials). Real auth requires an OAuth provider (Auth0, Clerk, etc.) or a custom JWT implementation with password hashing. Similarly, AI features require actual API keys. I will implement proper architecture that **works with real credentials when provided** and **clearly documents the external dependency** rather than faking success.

> [!IMPORTANT]
> **Scope vs. Quality Trade-off**: Building 13 fully unique SaaS products (each with complete UI, backend, responsive web, native mobile, offline, import/export, search, settings, accessibility, analytics, onboarding) is a multi-team, multi-month effort. I will focus on making the **architecture production-grade** and the **shared platform complete**, then ensure all 13 products work correctly through the white-label engine pattern (which is architecturally sound).

---

## Open Questions

> [!IMPORTANT]
> **Q1: Priority Order** — Given credit constraints, I propose this priority:
> 1. Fix all broken/incomplete code (hardcoded API routes, empty mobile configs)
> 2. Add proper test infrastructure + comprehensive tests for all packages
> 3. Decompose the 915-line core monolith into proper modules
> 4. Fix authentication to be production-ready (real JWT, proper password handling)
> 5. Add missing package scripts (lint, type-check, test, build)
> 6. Enhance CI/CD with coverage, security audit, dependency audit
> 7. Complete documentation
> 8. Add offline/service-worker capabilities
>
> **Do you agree with this priority, or should I reorder?**

> [!IMPORTANT]
> **Q2: Auth Provider** — For production auth, should I:
> - **(A)** Implement JWT auth with bcrypt password hashing against D1 (self-contained, no external dependency)?
> - **(B)** Integrate with a specific provider (Auth0, Clerk, Supabase Auth)? If so, which?
> - **(C)** Keep the current architecture but document it as requiring external credentials?

> [!IMPORTANT]
> **Q3: Which apps to fully flesh out for mobile?** — Currently only 4 mobile apps are in the Expo build matrix. The mobile apps are thin wrappers. Should I:
> - **(A)** Ensure all 13 mobile apps have complete, working native screens?
> - **(B)** Focus on making the 4 existing ones (memory, employees, investment, sustainability) production-ready?

---

## Proposed Changes

### Phase 1: Fix Critical Bugs & Complete Broken Code

#### API Worker — Fix Hardcoded Routes
##### [MODIFY] [index.ts](file:///h:/monorepoappideas/apps/api-worker/src/index.ts)
- Routes 3 (Reality Search), 4 (Enterprise Search), 8 (Knowledge Graph), 9 (Shopping), 10 (Investment), 12 (Learning) return hardcoded arrays
- Refactor all routes to query D1 with proper `CREATE TABLE IF NOT EXISTS` initialization
- Add D1 schema migration runner that auto-creates tables on first request
- Add proper input validation using Zod schemas from `@monorepo/shared-types`
- Refactor routing from if-chain to a clean router pattern

#### Mobile Apps — Fix Empty Configs
##### [MODIFY] All 13 `mobile-*/app/index.tsx` files
- Set correct `productId`, `title`, and `description` for each mobile app
- Ensure `ProductNativeContent` switch-case covers all 13 products

#### Authentication — Production-Ready JWT
##### [MODIFY] [index.tsx](file:///h:/monorepoappideas/packages/authentication/src/index.tsx)
- Replace simulated login with real API call to `/api/auth/login`
- Store JWT token (not user object) in secure storage
- Add token refresh, expiry handling, and logout cleanup

##### [MODIFY] [index.ts](file:///h:/monorepoappideas/apps/api-worker/src/index.ts)
- Add `/api/auth/login` and `/api/auth/register` routes
- Implement proper password hashing (Web Crypto API, not bcrypt — Workers compatible)
- JWT creation and validation using Web Crypto API
- Add `users` table to D1 schemas

---

### Phase 2: Decompose Core Monolith

#### Core Package — Modular Architecture
##### [MODIFY] [index.tsx](file:///h:/monorepoappideas/packages/core/src/index.tsx)
- Split 915-line file into modular structure:
  ```
  packages/core/src/
  ├── index.ts                    # Re-exports
  ├── engine/
  │   ├── ProductEngine.tsx       # Main engine component
  │   └── ProductDashboardShell.tsx
  ├── views/
  │   ├── AIMemoryView.tsx
  │   ├── DigitalEmployeesView.tsx
  │   ├── RealitySearchView.tsx
  │   ├── EnterpriseSearchView.tsx
  │   ├── DataVaultView.tsx
  │   ├── ContractsView.tsx
  │   ├── FeedbackView.tsx
  │   ├── KnowledgeGraphView.tsx
  │   ├── ShoppingView.tsx
  │   ├── InvestmentView.tsx
  │   ├── CreatorsView.tsx
  │   ├── LearningView.tsx
  │   └── SustainabilityView.tsx
  └── utils/
      └── product-icons.tsx
  ```

---

### Phase 3: Test Infrastructure & Comprehensive Tests

#### Root Configuration
##### [NEW] `vitest.workspace.ts` — Vitest workspace configuration
##### [MODIFY] [package.json](file:///h:/monorepoappideas/package.json) — Add test:coverage script

#### Package Tests
For each of the 8 packages, add test files:

##### [NEW] `packages/shared-types/src/__tests__/schemas.test.ts`
- Validate all 13 Zod schemas with valid/invalid data
- Edge cases: missing fields, wrong types, boundary values

##### [NEW] `packages/database/src/__tests__/d1-store.test.ts`
- Mock Cloudflare D1 binding, test executeQuery, runCommand
- Test error handling: MissingBindingError, DatabaseQueryError

##### [NEW] `packages/database/src/__tests__/kv-store.test.ts`
- Mock KV binding, test get/put/delete/list

##### [NEW] `packages/ai/src/__tests__/ai-client.test.ts`
- Test provider selection, error handling, missing API key errors
- Test embedText deterministic fallback
- Mock fetch for each provider

##### [NEW] `packages/api-sdk/src/__tests__/api-client.test.ts`
- Mock fetch, test all 13 SDK methods
- Test Zod validation on responses
- Test error handling (ApiError)

##### [NEW] `packages/design-system/src/__tests__/themes.test.ts`
- Test getTheme for all 13 products
- Test fallback behavior

##### [NEW] `packages/authentication/src/__tests__/auth.test.ts`
- Test login flow, token storage, logout

#### API Worker Tests
##### [NEW] `apps/api-worker/src/__tests__/worker.test.ts`
- Test all 13 route groups (GET/POST)
- Test CORS handling
- Test error responses
- Test auth header parsing

#### Add test scripts to all package.json files
##### [MODIFY] All 8 `packages/*/package.json` — Add `"test": "vitest run"`, `"type-check": "tsc --noEmit"`, `"lint": "eslint src"`

---

### Phase 4: Enhanced CI/CD

##### [MODIFY] [ci.yml](file:///h:/monorepoappideas/.github/workflows/ci.yml)
- Add coverage reporting with thresholds (90% statements/branches/functions/lines)
- Add security audit (`npm audit`)
- Add dependency audit
- Add PR validation with status checks
- Add build verification step
- Optimize with better caching

##### [NEW] `.github/workflows/pr-validation.yml`
- Lightweight PR checks: lint, type-check, test, build

---

### Phase 5: Complete Documentation

##### [MODIFY] [README.md](file:///h:/monorepoappideas/README.md) — Update with accurate architecture
##### [MODIFY] [srs.md](file:///h:/monorepoappideas/docs/srs.md) — Complete functional/non-functional requirements
##### [MODIFY] [security_architecture.md](file:///h:/monorepoappideas/docs/security_architecture.md) — Complete security documentation
##### [MODIFY] [data_model.md](file:///h:/monorepoappideas/docs/data_model.md) — Complete data model documentation
##### [NEW] `docs/architecture.md` — Technical architecture document
##### [NEW] `docs/adr/` — Architecture Decision Records directory
##### [NEW] `docs/deployment.md` — Cloudflare + Expo deployment guide
##### [NEW] `docs/testing-strategy.md` — Testing strategy document
##### [NEW] `docs/api-documentation.md` — API endpoint documentation
##### [NEW] `docs/local-development.md` — Developer setup guide
##### [NEW] `docs/coding-standards.md` — Coding standards
##### [NEW] `CHANGELOG.md` — Changelog

---

### Phase 6: Quality Polish

#### ESLint & Formatting
##### [MODIFY] [.eslintrc.json](file:///h:/monorepoappideas/.eslintrc.json) — Ensure comprehensive rules
##### [MODIFY] [.prettierrc](file:///h:/monorepoappideas/.prettierrc) — Consistent formatting

#### Security Headers
##### [NEW] `apps/api-worker/src/middleware/security-headers.ts` — CSP, HSTS, X-Frame-Options

#### Offline Support (Web)
##### [NEW] `packages/core/src/hooks/useOfflineStorage.ts` — IndexedDB caching layer

---

## Verification Plan

### Automated Tests
```bash
# Full validation suite
npm run type-check    # TypeScript compilation across all packages
npm run lint          # ESLint across all packages
npm run test          # Vitest across all packages
npm run build         # Turborepo build all packages and apps

# Coverage report
npx vitest run --coverage
```

### Manual Verification
- Run `npm run dev` for a web app and verify UI renders
- Check that API worker handles all 13 routes correctly
- Verify mobile app configs are correct
- Review GitHub Actions workflow syntax

---

## Execution Strategy (Credit-Efficient)

Given the ~200 credit constraint, I will:

1. **Batch file operations**: Create/modify multiple files in single tool calls where possible
2. **Reuse patterns**: The 13 product views follow identical patterns — generate via templates
3. **Test in bulk**: Write all test files before running validation once
4. **No unnecessary rewrites**: Keep working code intact, fix only what's broken
5. **Validate at the end**: Run full build/lint/test suite once after all changes

Estimated credit usage: ~80-120 credits for implementation, ~20-30 for validation
