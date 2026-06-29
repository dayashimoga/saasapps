# Deployment Guide

## Overview

Each application in this monorepo is independently deployable. Web applications deploy to Cloudflare Pages, the API worker deploys to Cloudflare Workers, and mobile applications build via Expo EAS.

## Web Applications — Cloudflare Pages

### Prerequisites

- Cloudflare account (free tier compatible)
- Wrangler CLI authenticated (`npx wrangler login`)

### Manual Deployment

```bash
# 1. Build a specific web app
npx turbo run build --filter=@monorepo/web-memory

# 2. Deploy to Cloudflare Pages
npx wrangler pages deploy apps/web-memory/.next --project-name=web-memory
```

### Automated Deployment (GitHub Actions)

Deployments trigger automatically on push to `main` branch. Required secrets:

| Secret | Description |
|--------|-------------|
| `CLOUDFLARE_API_TOKEN` | Cloudflare API token with Pages/Workers permissions |
| `CLOUDFLARE_ACCOUNT_ID` | Your Cloudflare account identifier |

Each of the 13 web apps deploys independently via matrix strategy.

## API Worker — Cloudflare Workers

### Prerequisites

- Cloudflare D1 database created
- KV namespace created (optional)

### Setup D1 Database

```bash
# Create database
npx wrangler d1 create monorepo-db

# Update wrangler.toml with the database ID
```

### Setup KV Namespace

```bash
# Create KV namespace
npx wrangler kv:namespace create VAULT_KV

# Update wrangler.toml with the namespace ID
```

### Deploy

```bash
cd apps/api-worker
npx wrangler deploy
```

### Environment Variables

Set via Wrangler or Cloudflare dashboard:

```bash
npx wrangler secret put JWT_SECRET
```

## Mobile Applications — Expo EAS

### Prerequisites

- Expo account (`npx eas login`)
- EAS CLI installed

### Build Android APK

```bash
cd apps/mobile-memory
npx eas build --platform android --profile preview --non-interactive
```

### Build iOS IPA

Requires Apple Developer credentials:

```bash
cd apps/mobile-memory
npx eas build --platform ios --profile preview --non-interactive
```

### Automated Builds (GitHub Actions)

Required secrets:

| Secret | Description |
|--------|-------------|
| `EXPO_TOKEN` | Expo access token |
| `APPLE_ID` | Apple Developer ID (for iOS builds) |

## Environment Variables Reference

### API Worker

| Variable | Required | Description |
|----------|----------|-------------|
| `JWT_SECRET` | Yes | Secret key for JWT signing (min 32 chars) |
| `OPENAI_API_KEY` | No | OpenAI API key for AI features |
| `ANTHROPIC_API_KEY` | No | Anthropic API key |
| `GOOGLE_AI_API_KEY` | No | Google AI API key |

### Mobile Apps

| Variable | Required | Description |
|----------|----------|-------------|
| `EXPO_PUBLIC_API_URL` | Yes | API worker URL for mobile clients |
