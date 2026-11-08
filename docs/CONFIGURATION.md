# Platform Configuration Guide

This guide covers all runtime configuration mechanisms for the Skullbreaker Tournament platform, including environment variables, database configuration, tenant settings, and white-label branding.

---

## 1. Configuration Hierarchy

The application resolves configuration in the following order of precedence:
1. **Dynamic Database Settings**: Organization-level customizations (`organizations.theme_config`).
2. **Environment Variables**: Server and client environment variables (`.env.local` / system environment).
3. **Static Default Configs**: Fallback defaults in `config/branding.ts` and `lib/env.ts`.

---

## 2. Environment Variables Matrix

### Required Variables
These variables must be defined in `.env.local` or your production environment:

| Variable | Scope | Description | Example / Default |
| :--- | :--- | :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | Public / Client | Supabase Project API URL | `https://your-project.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public / Client | Supabase Anonymous Client Key | `eyJhbGciOi...` |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-Only | Supabase Privileged Key for Admin Tasks | `eyJhbGciOi...` |
| `NEXT_PUBLIC_APP_URL` | Public / Client | Base application URL for links and webhooks | `http://localhost:3000` |

### Optional Rebranding Variables
| Variable | Scope | Description | Default |
| :--- | :--- | :--- | :--- |
| `NEXT_PUBLIC_APP_NAME` | Public | Display name of the platform | `Skullbreaker` |
| `NEXT_PUBLIC_COMPANY_NAME` | Public | Legal entity name in footer | `Skullbreaker Esports` |
| `NEXT_PUBLIC_SUPPORT_EMAIL` | Public | Support contact email | `support@skullbreaker.com` |
| `NEXT_PUBLIC_TERMS_URL` | Public | Link to terms of service | `/terms` |
| `NEXT_PUBLIC_PRIVACY_URL` | Public | Link to privacy policy | `/privacy` |

### Optional Integrations
| Variable | Scope | Description | Default |
| :--- | :--- | :--- | :--- |
| `RAZORPAY_KEY_ID` | Server-Only | Razorpay Key ID | Empty (Payments disabled) |
| `RAZORPAY_KEY_SECRET` | Server-Only | Razorpay Key Secret | Empty |
| `RAZORPAY_WEBHOOK_SECRET` | Server-Only | Secret for validating webhook signatures | Empty |
| `GEMINI_API_KEY` | Server-Only | Google Gemini API key for OCR fallback | Empty |
| `GROQ_API_KEY` | Server-Only | Groq Cloud API key for fast vision fallback | Empty |

---

## 3. Runtime Environment Validation

Environment variables are validated at build and runtime using Zod in `lib/env.ts`:

```typescript
import { env } from "@/lib/env";

// Type-safe access:
const appUrl = env.NEXT_PUBLIC_APP_URL;
```

If any required variable is missing or malformed, the application throws a descriptive validation error at startup rather than failing unpredictably during execution.

---

## 4. White-Label Branding Engine

The platform can be rebranded without modifying any source code:
- **Application Code**: Reads exclusively from `config/branding.ts`.
- **Environment Overrides**: Set `NEXT_PUBLIC_APP_NAME="Apex League"` in your deployment settings.
- **Logos & Favicons**: Place replacement assets in `public/brand/`:
  - `logo.png` (Main header logo)
  - `icon.png` (App favicon & mobile icon)
  - `og-image.png` (Social preview card)

For step-by-step branding instructions, refer to [REBRANDING.md](REBRANDING.md).

