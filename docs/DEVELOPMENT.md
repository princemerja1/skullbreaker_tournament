# Developer Guide & Local Workflow

This document provides a guide for software engineers developing, testing, and debugging the Skullbreaker Tournament platform.

---

## 1. Local Development Environment

### Recommended Tooling
- **Editor**: VS Code, Cursor, or WebStorm.
- **Node.js**: v20.12.0 or higher.
- **Package Manager**: npm 10+.
- **Database**: Local Supabase CLI instance or remote Supabase sandbox project.
- **Python**: 3.10+ with `virtualenv` for OCR development.

---

## 2. Day-to-Day Development Workflow

### Starting the Web Development Server
```bash
npm run dev
```
The application starts at `http://localhost:3000`. Fast Refresh automatically updates components on edit.

### Running Automated Unit & Integration Tests
We use Vitest for fast, deterministic unit and workflow testing:
```bash
# Run all tests once:
npm run test

# Run tests in interactive watch mode:
npx vitest watch
```

### Database Schema Synchronization
When working with database changes:
1. Always add a new migration in `supabase/migrations/` using timestamp prefix:
   `YYYYMMDDHHMMSS_description.sql`
2. Never edit historical migrations directly.
3. Regenerate the authoritative schema snapshot:
   ```bash
   npm run db:schema
   ```
4. Seed test fixtures idempotently:
   ```bash
   npm run db:seed
   ```

---

## 3. Code Quality & Standards

### Type Safety
- Strict TypeScript (`"strict": true` in `tsconfig.json`).
- Avoid using `any` or `@ts-ignore` without explicit comments explaining why.
- Server Actions must validate incoming payloads using Zod or typed domain schemas.

### Component Guidelines
- Place reusable UI components in `components/ui/`.
- Domain components live in feature-specific directories (`components/tournaments/`, `components/brand/`, `components/onboarding/`).
- Server Components are the default. Add `"use client";` only when components require browser APIs, local state, or client event listeners.

### Safe Error Handling
- Never throw raw database errors or expose internal stack traces to client components.
- Use `lib/errors.ts`:
  ```typescript
  import { sanitizeError, safeLogger } from "@/lib/errors";

  try {
    // database operation
  } catch (error) {
    safeLogger.error("Failed to update tournament slot", error);
    throw new Error(sanitizeError(error));
  }
  ```

---

## 4. Production Build Verification

Before opening a pull request or deploying, verify that the production bundle compiles cleanly:
```bash
# Production webpack build:
npx next build --webpack
```
Verify that all static routes and server functions compile with zero errors.

