# Data Model

## Overview

All structured data is stored in Cloudflare D1 (SQLite-compatible). Key-value data uses Cloudflare KV. Schemas auto-migrate on first API worker request.

## Entity Relationship Diagram

```mermaid
erDiagram
    USERS {
        text id PK
        text email UK
        text name
        text passwordHash
        text role
        text createdAt
    }

    MEMORIES {
        text id PK
        text text
        text tags
        text timestamp
        real score
    }

    EMPLOYEES {
        text id PK
        text name
        text role
        text systemPrompt
        text status
        text skills
    }

    CONTRACTS {
        text contractId PK
        text title
        text clientName
        real value
        text status
        text clauses
        text signatures
    }

    FEEDBACK {
        text id PK
        text customerEmail
        text feedbackText
        integer rating
        text sentiment
        text category
        text timestamp
    }

    FOOTPRINTS {
        text id PK
        text activityType
        real carbonOutputKg
        real carbonOffsetKg
        integer pointsEarned
        text timestamp
    }

    TRANSACTIONS {
        text paymentId PK
        text creatorId
        real amount
        text currency
        text timestamp
        text senderNote
    }

    REALITY_SEARCHES {
        text id PK
        text query
        text title
        text url
        text snippet
        integer reliability
        text timestamp
    }

    ENTERPRISE_DOCS {
        text docId PK
        text title
        text content
        text type
        text lastModified
    }

    KNOWLEDGE_NODES {
        text id PK
        text label
        text type
        text properties
    }

    KNOWLEDGE_EDGES {
        text id PK
        text source FK
        text target FK
        text relationship
    }

    SHOPPING_DEALS {
        text id PK
        text query
        text productName
        real originalPrice
        real dealPrice
        text storeName
        text couponCode
        real savingPercent
        text timestamp
    }

    INVESTMENT_RECOMMENDATIONS {
        text id PK
        text ticker
        text action
        text riskLevel
        real priceAtRecommendation
        text ratingReason
        text timestamp
    }

    LEARNING_MODULES {
        text lessonId PK
        text title
        text subject
        integer completed
        integer pointsEarned
        text quizQuestions
    }

    KNOWLEDGE_NODES ||--o{ KNOWLEDGE_EDGES : "source/target"
```

## Table Descriptions

| Table | Product Domain | Storage | Primary Key |
|-------|---------------|---------|-------------|
| `users` | Authentication | D1 | `id` (UUID) |
| `memories` | AI Memory Layer | D1 | `id` (UUID) |
| `employees` | Digital Employees | D1 | `id` (UUID) |
| `contracts` | Contract OS | D1 | `contractId` (UUID) |
| `feedback` | Feedback Intel | D1 | `id` (UUID) |
| `footprints` | Sustainability | D1 | `id` (UUID) |
| `transactions` | Creator Payments | D1 | `paymentId` (UUID) |
| `reality_searches` | Reality Search | D1 | `id` (UUID) |
| `enterprise_docs` | Enterprise Search | D1 | `docId` (UUID) |
| `knowledge_nodes` | Knowledge Graph | D1 | `id` (UUID) |
| `knowledge_edges` | Knowledge Graph | D1 | `id` (UUID) |
| `shopping_deals` | Shopping Assistant | D1 | `id` (UUID) |
| `investment_recommendations` | Investment Copilot | D1 | `id` (UUID) |
| `learning_modules` | Learning Companion | D1 | `lessonId` (UUID) |

## KV Namespace

| Prefix | Product | Value Type |
|--------|---------|-----------|
| `vault_` | Data Vault | JSON (encrypted vault records) |

## JSON-Encoded Columns

Some D1 columns store JSON-encoded arrays/objects:

| Table | Column | JSON Type |
|-------|--------|-----------|
| `memories` | `tags` | `string[]` |
| `employees` | `skills` | `string[]` |
| `contracts` | `clauses` | `string[]` |
| `contracts` | `signatures` | `{signerName, signedAt}[]` |
| `knowledge_nodes` | `properties` | `Record<string, any>` |
| `learning_modules` | `quizQuestions` | `{question, options, answerIndex}[]` |

## Type Safety

All data types are defined as Zod schemas in `@monorepo/shared-types`:

- Server-side: Raw D1 rows are parsed/serialized manually (JSON columns)
- Client-side: API responses are validated against Zod schemas in `@monorepo/api-sdk`
- Compile-time: TypeScript types inferred from Zod via `z.infer<>`
