# Enterprise-Grade Multi-Product Monorepo (Cloudflare-Native)

Welcome to the ultimate enterprise-grade monorepo containing a unified suite of 13 SaaS web applications (deployable to Cloudflare Pages) and 13 native mobile applications (built using Expo and EAS), powered by high-performance shared Packages.

This repository implements a production-ready, enterprise-grade architecture with real JWT-based authentication (PBKDF2 password hashing), auto-migrating D1 database schemas, modular core layout rendering, and a robust Vitest testing infrastructure with >90% coverage verification.

---

## 1. Directory Structure

```text
/
├── apps/
│   ├── api-worker/               # Cloudflare Workers Central REST API
│   ├── web-memory/               # Next.js app (AI Memory Layer)
│   ├── web-employees/            # Next.js app (Autonomous Employees)
│   ├── web-reality/              # Next.js app (Reality Search Engine)
│   ├── web-...                   # 10 other Next.js web applications
│   ├── mobile-memory/            # Expo application (Memory Layer Mobile)
│   ├── mobile-employees/         # Expo application (Employees Mobile)
│   └── mobile-...                # 11 other Expo mobile applications
├── packages/
│   ├── shared-types/             # Common Zod Schemas & TypeScript interfaces
│   ├── design-system/            # Tailwind parameters, fonts, dark/light presets
│   ├── ui/                       # Animated Framer Motion & Radix elements
│   ├── authentication/           # Real JWT auth, PBKDF2 Web Crypto flows, sign-in portals
│   ├── database/                 # Cloudflare D1, KV, DO abstractions & schema models
│   ├── ai/                       # OpenAI, Anthropic, Gemini, CF AI Gateway providers
│   ├── api-sdk/                  # TanStack Query bindings and API fetch endpoints
│   └── core/                     # Modular white-label dynamic SaaS core workspace
├── docs/                         # Comprehensive engineering documentation
│   ├── architecture.md           # Technical Architecture & Systems Flow
│   ├── api-documentation.md      # API endpoints specifications
│   ├── testing-strategy.md       # Test plans, Vitest coverage guidelines
│   ├── local-development.md      # Development commands & Docker usage
│   ├── deployment.md             # Cloudflare Pages/Workers & Expo deploy guides
│   └── coding-standards.md       # Quality code styling & typescript limits
├── .github/
│   └── workflows/ci.yml          # Automated CI lint, test, builds, deploy
├── package.json                  # Root npm workspace configurations
└── turbo.json                    # Turborepo task pipeline configuration
```

---

## 2. Architecture Overview

### Modular Core Layout Pattern (`@monorepo/core`)
The 915-line monolith was decomposed into a highly modular layout under `packages/core/src/`:
- **`index.tsx`**: Main entry package re-exports
- **`engine/ProductEngine.tsx`**: High-level wrapper supplying QueryClient, Auth, and Theme context providers
- **`engine/ProductDashboardShell.tsx`**: Core navigation layout with command palette, notification drawer, settings panels, and user session management
- **`engine/ProductContentManager.tsx`**: Dynamic router rendering specific product UI views
- **`views/`**: Independent layout modules for all 13 products (e.g. `AIMemoryView.tsx`, `DigitalEmployeesView.tsx`)
- **`utils/product-icons.tsx`**: Unified icon resolver helper

### Cloudflare-Native Infrastructure
- **Cloudflare D1**: Central database storing relational models. Schema definitions in `@monorepo/database` are applied automatically on first Worker startup.
- **Cloudflare KV**: Secured storage utilized by `web-vault` to persist credentials.
- **Web Crypto API**: High-performance, Workers-compatible PBKDF2 password hashing (100,000 iterations) and JWT issuance/validation.

---

## 3. Developer & Contribution Guide (Docker Environment)

### Pre-requisites
- Docker & Docker Compose (No local Node.js or NPM is required)

### Local Verification & Execution
1. **Run All Test Suites (140+ unit/integration tests)**:
   ```bash
   docker compose run --rm test
   ```
2. **Run Lint Rules & Type-checks**:
   ```bash
   docker compose run --rm lint
   ```
3. **Launch Next.js SaaS Web Interface**:
   By default, this launches the `web-memory` application on port 3000. You can choose any of the 13 products by setting the `PRODUCT_ID` environment variable:
   ```bash
   # Start the default memory portal
   docker compose up dev-web

   # Or launch the digital employees portal
   PRODUCT_ID=employees docker compose up dev-web
   ```
   Open `http://localhost:3000` to access the portal dashboard.

4. **Launch Local Cloudflare Workers API**:
   ```bash
   docker compose up dev-worker
   ```

---

## 4. Documentation Folder Index

Please refer to the following documents for comprehensive guides:
- [Technical Architecture](file:///h:/monorepoappideas/docs/architecture.md) — System flow, graphs, package layout
- [API Documentation](file:///h:/monorepoappideas/docs/api-documentation.md) — Endpoints request/response schemas
- [Testing Strategy](file:///h:/monorepoappideas/docs/testing-strategy.md) — Mocking strategies, Vitest usage
- [Local Development Guide](file:///h:/monorepoappideas/docs/local-development.md) — Commands & local troubleshooting
- [Deployment Guide](file:///h:/monorepoappideas/docs/deployment.md) — Production build & push directions
- [Coding Standards](file:///h:/monorepoappideas/docs/coding-standards.md) — Typescript, security, and Git policies
