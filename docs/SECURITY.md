# Security Policy, Access Control & Credential Handling

The Skullbreaker Tournament platform is built with a security-first architecture. This document outlines our security policies, access control model, credential handling standards, historical Git security considerations, and vulnerability disclosure procedures.

---

## 1. Security Architecture & Threat Model

### Row-Level Security (RLS)
The database enforces Row Level Security on **100% of tables (28 of 28)**.
- **Tenant Isolation**: Organizations and tournaments cannot access, query, or modify records belonging to other tenants.
- **Player & Squad Protection**: Squad rosters, phone numbers, and payment details can only be viewed or modified by the assigned squad captain, organization staff, or superadmins.
- **Audit Logging**: Critical mutations (score overrides, room adjustments, promotions) are recorded in `audit_logs` and `org_audit_log`.

### Secret Management & Redaction
- Server-side secrets (`SUPABASE_SERVICE_ROLE_KEY`, `RAZORPAY_KEY_SECRET`, `GEMINI_API_KEY`, `GROQ_API_KEY`) are restricted exclusively to server execution contexts (Node.js runtime) and are never bundled into client JavaScript.
- All application exceptions pass through `lib/errors.ts` to strip database connection strings, JWTs, and internal stack traces before logging or serializing to clients.

---

## 2. Historical Git Credential Exposure & Mandatory Rotation

> [!WARNING]
> **CRITICAL REPOSITORY SECURITY NOTICE**
> 
> In earlier development stages of this repository, sensitive local configuration files (such as `.env.local` or service account keys) may have been committed to historical Git commits.
> 
> Merely removing these files from the current Git index or adding them to `.gitignore` does **NOT** purge them from historical commit snapshots. Any cloned copy of the repository retains past commit objects unless the history is purged using tools like `git filter-repo` or BFG Repo-Cleaner.

### Mandatory Credential Rotation Protocol
Anyone deploying this platform to production must assume all historical credentials found in previous commits are compromised. Before launching in production:
1. **Rotate Supabase API Keys**: Generate new `anon` and `service_role` keys in the Supabase Dashboard under Project Settings > API.
2. **Rotate Payment Gateway Secrets**: Regenerate Razorpay Key Secret and Webhook Secret in the Razorpay Dashboard.
3. **Rotate Vision AI Keys**: Revoke and regenerate Google Gemini API and Groq Cloud API tokens.
4. **Enforce `.gitignore`**: Verify that `.env*`, `credentials.json`, `*.pem`, `*.key`, and `supabase/.temp/` remain untracked.

---

## 3. Webhook & Payment Security

- **Cryptographic Signature Verification**: The Razorpay webhook handler (`/api/register/verify-payment`) computes an HMAC-SHA256 signature using `RAZORPAY_WEBHOOK_SECRET` and rejects any payload whose signature does not match byte-for-byte.
- **Idempotent Mutations**: Database transactions verify payment idempotency before reserving team slots or marking registrations as paid.

---

## 4. Reporting a Security Vulnerability

If you discover a security vulnerability, **please do not disclose it publicly or open a public GitHub issue**.

### Reporting Steps:
1. Email your report directly to the security team:
   - **`security@skullbreaker.com`** (or your configured `NEXT_PUBLIC_SUPPORT_EMAIL`).
2. Provide:
   - Vulnerability classification (e.g., RLS bypass, CSRF, IDOR).
   - Clear reproduction steps or proof-of-concept payload.
   - Affected files and route endpoints.
3. You will receive an acknowledgment within **48 hours**.
4. We coordinate a private fix and security patch before any public release.
