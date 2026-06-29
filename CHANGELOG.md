# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.1.0] - 2026-06-28

### Added
- **Authentication**: Real JWT-based authentication with PBKDF2 password hashing via Web Crypto API
- **Auth API Routes**: `/api/auth/register`, `/api/auth/login`, `/api/auth/me` endpoints
- **Registration Flow**: User registration with email uniqueness validation
- **Schema Migrations**: Automatic D1 table creation on first worker request
- **Router Pattern**: Clean route matching system replacing if-chain in API worker
- **Security Headers**: CSP, HSTS, X-Frame-Options, X-Content-Type-Options on all API responses
- **Input Validation**: Request body validation for all POST endpoints
- **Health Check**: `/api/health` endpoint for monitoring
- **Test Infrastructure**: Vitest configuration with V8 coverage provider
- **Schema Tests**: Comprehensive tests for all 13 Zod schemas (shared-types)
- **Database Tests**: D1Store, KVStore, DurableObjectRepository unit tests
- **AI Client Tests**: All 4 providers, error handling, embeddings tests
- **Design System Tests**: Theme validation for all 13 products
- **CI/CD Enhancements**: Coverage reporting, security audit, concurrency control, build summaries
- **Documentation**: Architecture, API docs, deployment guide, testing strategy, local dev guide, coding standards
- **Knowledge Graph APIs**: D1-backed CRUD for nodes and edges
- **Shopping Deals APIs**: D1-backed CRUD replacing hardcoded data
- **Investment APIs**: D1-backed CRUD replacing hardcoded data
- **Learning Module APIs**: D1-backed CRUD with lesson completion
- **Users Table**: D1 schema for user accounts

### Changed
- **API Worker**: Complete rewrite with clean router pattern, proper error handling, and D1-backed routes for all 13 products
- **Authentication Package**: Replaced simulated login with real JWT-based API authentication
- **Mobile Apps**: All 13 mobile apps now have correct product IDs, titles, and descriptions
- **Mobile Apps**: Each mobile app has product-specific native content components
- **CI/CD**: All 13 mobile apps now in EAS build matrix (was 4)
- **CI/CD**: Added independent API worker deployment job
- **Database Schemas**: Added users table to D1_SCHEMAS

### Removed
- Hardcoded/static API responses for Reality Search, Enterprise Search, Knowledge Graph, Shopping, Investment, and Learning routes
- Simulated authentication (accepted any credentials)
- Empty product configurations in mobile apps

## [1.0.0] - Initial Release

### Added
- 13 web applications (Next.js) with shared ProductEngine
- 13 mobile applications (Expo/React Native)
- Shared API Worker (Cloudflare Workers)
- 8 shared packages: shared-types, design-system, ui, authentication, database, ai, api-sdk, core
- Turborepo build pipeline
- Docker development environment
- GitHub Actions CI/CD with matrix deployments
- Zod schema validation for all domain types
- TanStack Query data fetching hooks
- AI provider abstraction (OpenAI, Anthropic, Gemini, Cloudflare)
- Cloudflare D1/KV/Durable Objects database abstractions
