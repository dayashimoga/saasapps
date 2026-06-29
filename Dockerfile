FROM node:20-slim AS base

# Install build dependencies for native compilation if required
RUN apt-get update && apt-get install -y python3 make g++ && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy root configurations
COPY package.json package-lock.json* tsconfig.json turbo.json eslint.config.js .eslintrc.json ./

# Copy shared packages configurations to allow cached dependency installations
COPY packages/shared-types/package.json ./packages/shared-types/
COPY packages/design-system/package.json ./packages/design-system/
COPY packages/ui/package.json ./packages/ui/
COPY packages/authentication/package.json ./packages/authentication/
COPY packages/ai/package.json ./packages/ai/
COPY packages/database/package.json ./packages/database/
COPY packages/api-sdk/package.json ./packages/api-sdk/
COPY packages/core/package.json ./packages/core/

# Copy apps configurations
COPY apps/api-worker/package.json ./apps/api-worker/
COPY apps/web-memory/package.json ./apps/web-memory/
COPY apps/web-employees/package.json ./apps/web-employees/
COPY apps/web-reality/package.json ./apps/web-reality/
COPY apps/web-enterprise-search/package.json ./apps/web-enterprise-search/
COPY apps/web-vault/package.json ./apps/web-vault/
COPY apps/web-contract/package.json ./apps/web-contract/
COPY apps/web-feedback/package.json ./apps/web-feedback/
COPY apps/web-knowledge-graph/package.json ./apps/web-knowledge-graph/
COPY apps/web-shopping/package.json ./apps/web-shopping/
COPY apps/web-investment/package.json ./apps/web-investment/
COPY apps/web-creators/package.json ./apps/web-creators/
COPY apps/web-learning/package.json ./apps/web-learning/
COPY apps/web-sustainability/package.json ./apps/web-sustainability/

COPY apps/mobile-contract/package.json ./apps/mobile-contract/
COPY apps/mobile-creators/package.json ./apps/mobile-creators/
COPY apps/mobile-employees/package.json ./apps/mobile-employees/
COPY apps/mobile-enterprise-search/package.json ./apps/mobile-enterprise-search/
COPY apps/mobile-feedback/package.json ./apps/mobile-feedback/
COPY apps/mobile-investment/package.json ./apps/mobile-investment/
COPY apps/mobile-knowledge-graph/package.json ./apps/mobile-knowledge-graph/
COPY apps/mobile-learning/package.json ./apps/mobile-learning/
COPY apps/mobile-memory/package.json ./apps/mobile-memory/
COPY apps/mobile-reality/package.json ./apps/mobile-reality/
COPY apps/mobile-shopping/package.json ./apps/mobile-shopping/
COPY apps/mobile-sustainability/package.json ./apps/mobile-sustainability/
COPY apps/mobile-vault/package.json ./apps/mobile-vault/

# Install dependencies using standard workspaces
RUN npm install --legacy-peer-deps

# Copy source code files
COPY packages ./packages
COPY apps ./apps

# Build shared libraries to resolve internal typescript compilation
RUN npx turbo run build --filter=@monorepo/shared-types --filter=@monorepo/design-system --filter=@monorepo/ui --filter=@monorepo/authentication --filter=@monorepo/ai --filter=@monorepo/database --filter=@monorepo/api-sdk --filter=@monorepo/core
