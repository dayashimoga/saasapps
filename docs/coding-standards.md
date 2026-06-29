# Coding Standards

## TypeScript

- **Strict mode**: `strict: true` in all `tsconfig.json`
- **No `any` in production code**: Use specific types or generics
- **Zod schemas**: All external data boundaries validated with Zod
- **Explicit return types**: Required for exported functions
- **Barrel exports**: Use `index.ts` re-exports for clean public APIs

## Code Organization

- **One concern per file**: Components, hooks, utilities separated
- **Feature-first structure**: Group by feature, not file type
- **Shared code in packages**: Never duplicate between apps

## Naming Conventions

| Element | Convention | Example |
|---------|-----------|---------|
| Files (components) | PascalCase | `ProductEngine.tsx` |
| Files (utilities) | camelCase | `productIcons.ts` |
| Files (tests) | `*.test.ts` | `schemas.test.ts` |
| React Components | PascalCase | `SignInScreen` |
| Hooks | `use` prefix | `useAuth` |
| Interfaces | PascalCase | `AuthContextProps` |
| Constants | UPPER_SNAKE | `CORS_HEADERS` |
| Zod Schemas | PascalCase + `Schema` | `AIMemorySchema` |
| Error Classes | PascalCase + `Error` | `MissingApiKeyError` |

## Error Handling

- **Custom error classes**: Extend `Error` with descriptive names
- **Never swallow errors**: Always log or re-throw
- **User-facing errors**: Provide actionable messages
- **API errors**: Return structured JSON with status codes

## Security

- **No secrets in code**: Use environment variables
- **Input validation**: Validate all user input at API boundaries
- **CORS headers**: Set on every response
- **Security headers**: CSP, HSTS, X-Frame-Options on all endpoints
- **Password hashing**: PBKDF2 with 100,000 iterations via Web Crypto API
- **JWT tokens**: HS256 with 24-hour expiry

## Testing

- **Test file location**: Co-located in `__tests__/` directories
- **Naming**: `<module>.test.ts`
- **Coverage minimum**: 90% for statements, branches, functions, lines
- **No skipped tests**: All tests must pass
- **Mocking**: Use Vitest `vi.fn()` for dependencies

## Git Conventions

- **Commit messages**: Conventional Commits format (`feat:`, `fix:`, `docs:`, etc.)
- **Branch naming**: `feature/`, `fix/`, `docs/` prefixes
- **PR reviews**: Required before merge to `main`
