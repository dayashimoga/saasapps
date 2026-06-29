# Security Architecture

## Overview

This document describes the security architecture of the enterprise multi-product platform, covering authentication, authorization, data protection, and infrastructure security.

## Authentication

### Password Security
- **Algorithm**: PBKDF2 via Web Crypto API
- **Iterations**: 100,000
- **Hash**: SHA-256
- **Salt**: 16-byte random (crypto.getRandomValues)
- **Storage Format**: `<salt_hex>:<hash_hex>`

### JWT Tokens
- **Algorithm**: HS256
- **Signing Key**: Environment variable `JWT_SECRET`
- **Expiry**: 24 hours from issue time
- **Claims**: `sub` (user ID), `email`, `role`, `iat`, `exp`
- **Transport**: `Authorization: Bearer <token>` header

### Session Management
- Token stored in `localStorage` on web clients
- Session restoration validates token against `/api/auth/me`
- Expired tokens are cleared automatically
- Logout clears all stored session data

## Authorization

### Role-Based Access Control
- **Roles**: `user`, `admin`
- **Default Role**: `user` (on registration)
- **Role Storage**: JWT claims and D1 `users` table
- **Future**: Per-product permission scoping

## API Security

### Request Protection
| Protection | Implementation |
|-----------|---------------|
| CORS | Configurable origin whitelist |
| Rate Limiting | Cloudflare built-in (Workers) |
| Input Validation | Required field checking on all POST endpoints |
| SQL Injection | Parameterized queries via D1 prepared statements |

### Response Security Headers
| Header | Value | Purpose |
|--------|-------|---------|
| `X-Content-Type-Options` | `nosniff` | Prevent MIME type sniffing |
| `X-Frame-Options` | `DENY` | Prevent clickjacking |
| `X-XSS-Protection` | `1; mode=block` | Enable XSS filter |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Control referrer leakage |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=()` | Restrict browser APIs |
| `Content-Security-Policy` | `default-src 'none'; frame-ancestors 'none'` | Prevent XSS and framing |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` | Enforce HTTPS |

## Data Protection

### Data at Rest
- **D1 Database**: Encrypted at rest by Cloudflare
- **KV Storage**: Encrypted at rest by Cloudflare
- **Vault Secrets**: Base64 encoded before storage (upgrade path: AES-GCM via Web Crypto API)

### Data in Transit
- **HTTPS**: Enforced via Cloudflare edge TLS
- **HSTS**: Strict Transport Security header on all responses

## Infrastructure Security

### Cloudflare Workers
- Isolated V8 execution environment per request
- No persistent file system access
- Memory cleared between requests
- Global rate limiting and DDoS protection

### Supply Chain
- `npm audit` runs in CI pipeline
- Dependency updates reviewed via pull requests
- `package-lock.json` committed for reproducible builds

## Threat Model

| Threat | Mitigation |
|--------|-----------|
| Credential stuffing | PBKDF2 with high iteration count |
| Token theft | 24h expiry, HTTPS only |
| XSS | CSP headers, no inline scripts |
| CSRF | Bearer token auth (not cookies) |
| SQL injection | Parameterized D1 queries |
| Clickjacking | X-Frame-Options: DENY |
| Data breach | Cloudflare encryption at rest |

## Compliance Considerations

- **GDPR**: User data stored in configurable regions via Cloudflare
- **SOC 2**: Cloudflare infrastructure is SOC 2 Type II certified
- **PCI DSS**: No credit card data stored directly (payment via external providers)

## Security Roadmap

1. Implement AES-GCM encryption for vault secrets
2. Add TOTP/WebAuthn multi-factor authentication
3. Implement per-resource authorization policies
4. Add API rate limiting per user/IP
5. Implement audit logging for sensitive operations
6. Add CORS origin allowlist (replace wildcard)
