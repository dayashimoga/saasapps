# Local Development Guide

## Prerequisites

- **Node.js** 20+ with npm 10+
- **Git** for version control
- **Docker** (optional, for containerized development)

## Quick Start

### 1. Clone and Install

```bash
git clone <repository-url>
cd monorepoappideas
npm install
```

### 2. Run a Web Application

```bash
# Start the Memory Layer web app (default)
npx turbo run dev --filter=@monorepo/web-memory

# Start any other product
npx turbo run dev --filter=@monorepo/web-employees
npx turbo run dev --filter=@monorepo/web-vault
```

Open `http://localhost:3000` to access the dashboard.

### 3. Run the API Worker

```bash
cd apps/api-worker
npx wrangler dev
```

The API runs on `http://localhost:8787`.

**Required Environment Variables** (in `apps/api-worker/.dev.vars`):

```env
JWT_SECRET=your-secret-key-minimum-32-chars
```

### 4. Run a Mobile App

```bash
cd apps/mobile-memory
npx expo start
```

Set the API URL for mobile development:

```env
EXPO_PUBLIC_API_URL=http://<your-local-ip>:8787
```

## Development Workflow

### Build All Packages

```bash
npm run build
```

### Type Check

```bash
npm run type-check
```

### Lint

```bash
npm run lint
```

### Run Tests

```bash
npm run test
```

### Clean All Build Artifacts

```bash
npm run clean
```

## Docker Development

### Run Tests in Docker

```bash
docker compose run --rm test
```

### Run Linting in Docker

```bash
docker compose run --rm lint
```

### Start a Web App in Docker

```bash
docker compose up dev-web
```

## Environment Configuration

### API Worker (`apps/api-worker/wrangler.toml`)

| Binding | Purpose | Required |
|---------|---------|----------|
| `DB` | Cloudflare D1 database | Yes |
| `KV` | Cloudflare KV namespace | Optional (vault features) |
| `JWT_SECRET` | JWT signing secret | Yes (for auth) |

### AI Features

Set API keys as environment variables or in `.dev.vars`:

```env
OPENAI_API_KEY=sk-...
ANTHROPIC_API_KEY=sk-ant-...
GOOGLE_AI_API_KEY=AIza...
CLOUDFLARE_ACCOUNT_ID=...
CLOUDFLARE_AI_API_TOKEN=...
```

## Troubleshooting

### Common Issues

| Issue | Solution |
|-------|----------|
| `MissingBindingError` | Ensure D1 database is configured in `wrangler.toml` |
| `MissingApiKeyError` | Set the required AI provider API key |
| TypeScript build errors | Run `npm run build` to build shared packages first |
| Module not found | Run `npm install` from the root directory |
| Port already in use | Kill the process on port 3000/8787 and retry |

### Build Order

Packages must be built in dependency order. Turborepo handles this automatically, but if building manually:

1. `@monorepo/shared-types`
2. `@monorepo/design-system`
3. `@monorepo/database`
4. `@monorepo/ai`
5. `@monorepo/ui`
6. `@monorepo/authentication`
7. `@monorepo/api-sdk`
8. `@monorepo/core`
9. Web/Mobile apps
