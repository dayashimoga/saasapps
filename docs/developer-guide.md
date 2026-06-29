# Developer & Onboarding Guide

Welcome to the Enterprise Multi-Product Monorepo developer guide. Follow these instructions to set up, build, test, and troubleshoot your workspace.

## 🛠️ Prerequisites
This monorepo utilizes Docker for all development tasks. You do not need to install Node, NPM, or Wrangler on your host machine.

- **Docker Desktop** (with Compose capability)
- **Git**

---

## 🚀 Getting Started

### 1. Build and Start the Backend API
Start Wrangler (Miniflare D1 SQLite database + KV storage) inside local Docker container:
```bash
docker compose up -d dev-worker
```
The API becomes available at `http://localhost:8787/api`.

### 2. Start All Web Applications + API Simultaneously
To build and run all 13 SaaS portals and the backend in parallel, run the fully automated PowerShell script:
```powershell
powershell -File scripts/docker-build-and-run-all.ps1
```
Or use the compose service directly:
```bash
docker compose up all-apps
```
This runs Next.js compilers for all 13 workspaces and maps all client ports locally.

### 3. Start a Single Web Application
To run only one Next.js web application, set the `PRODUCT_ID` environment variable and run the dev-web builder:
```bash
# Example: Start Memory Layer web application (Port 3000)
$env:PRODUCT_ID="memory"
docker compose up dev-web
```

Each product runs on its own dedicated local port:
- `memory`: 3000
- `employees`: 3001
- `reality`: 3002
- `enterprise-search`: 3003
- `vault`: 3004
- `contract`: 3005
- `feedback`: 3006
- `knowledge-graph`: 3007
- `shopping`: 3008
- `investment`: 3009
- `creators`: 3010
- `learning`: 3011
- `sustainability`: 3012

---

## 🧪 Testing & Code Verification

### 1. Run Unit/Integration Tests
Runs the test suites (Vitest) for all packages inside the container:
```bash
docker compose run test
```

### 2. Run Linters & TypeScript Compiler Checks
Validates code style compliance and type correctness:
```bash
docker compose run lint
```

### 3. Run Automated E2E Verification
Runs the E2E feature verification checks (authenticating and testing CRUD features for all 13 domains) against the live container backend.

**Option A (Run in Docker container):**
```bash
docker compose exec dev-worker node scripts/e2e-features-test.js
```

**Option B (Run on Windows host via PowerShell):**
```powershell
powershell -File scripts/e2e-features-test.ps1
```

---

## 🔍 Database Troubleshooting & Slates Cleanups
If you encounter SQL schema drift or database mismatch warnings during development:

1. Stop the running containers:
   ```bash
   docker compose down
   ```
2. Delete Wrangler's local cache and state database directory:
   ```powershell
   Remove-Item -Path apps/api-worker/.wrangler/state -Recurse -Force -ErrorAction SilentlyContinue
   ```
3. Re-start the worker backend (all migrations will execute on clean tables):
   ```bash
   docker compose up -d dev-worker
   ```
