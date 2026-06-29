# Testing Strategy

## Overview

This monorepo implements an enterprise-grade testing framework with comprehensive coverage across all shared packages and applications.

## Test Framework

- **Test Runner**: Vitest (compatible with Jest API, fast ESM-native execution)
- **Coverage Provider**: V8
- **Assertion Library**: Vitest built-in `expect` (Jest-compatible)
- **Mocking**: Vitest `vi.fn()`, `vi.spyOn()`, `vi.mock()`

## Coverage Requirements

| Metric | Threshold |
|--------|-----------|
| Statements | ≥ 90% |
| Branches | ≥ 90% |
| Functions | ≥ 90% |
| Lines | ≥ 90% |

## Test Categories

### Unit Tests
Tests for individual functions, classes, and modules in isolation.

| Package | Test File | What It Covers |
|---------|-----------|----------------|
| `@monorepo/shared-types` | `schemas.test.ts` | All 13 Zod schemas: valid data, invalid data, boundary values, enums, optional fields |
| `@monorepo/database` | `database.test.ts` | D1Store, KVStore, DurableObjectRepository, error types, schema definitions |
| `@monorepo/ai` | `ai-client.test.ts` | All 4 AI providers, error handling, embeddings, custom configs |
| `@monorepo/design-system` | `themes.test.ts` | All 13 product themes, field validation, fallback behavior |

### Integration Tests
Tests that verify interactions between packages.

- API SDK → Shared Types (Zod validation of API responses)
- API Worker → Database (D1 query execution)
- Authentication → API Worker (JWT flow)

### API Tests
Tests for the Cloudflare Worker API covering all 13 product route groups:
- CORS preflight handling
- Route matching and parameter extraction
- Input validation (missing fields, invalid types)
- Authentication header parsing
- Error response formatting

## Running Tests

```bash
# Run all tests
npm run test

# Run tests with coverage
npx vitest run --coverage

# Run tests for a specific package
npx vitest run --filter=shared-types

# Run tests in watch mode (development)
npx vitest

# Generate coverage report
npx vitest run --coverage --reporter=verbose
```

## CI Integration

Tests run automatically in GitHub Actions on every push and pull request:
1. TypeScript type checking
2. ESLint linting
3. Vitest test execution with coverage
4. Coverage threshold enforcement (90% minimum)
5. Coverage report artifact upload

## Test File Locations

```
packages/shared-types/src/__tests__/schemas.test.ts
packages/database/src/__tests__/database.test.ts
packages/ai/src/__tests__/ai-client.test.ts
packages/design-system/src/__tests__/themes.test.ts
```

## Mocking Strategy

### Cloudflare Bindings
D1 and KV bindings are mocked via factory functions that simulate the Cloudflare API surface:
- `createMockD1()` — returns a mock D1 database with configurable results
- `createMockKV()` — returns a mock KV namespace backed by an in-memory object

### Network Requests
API calls are mocked via `vi.spyOn(globalThis, 'fetch')` to test AI providers and API SDK methods without real network access.

### Browser APIs
`localStorage` is mocked for authentication tests to simulate session storage.
