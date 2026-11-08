# Environment Configuration & Variables Reference

All runtime and build configuration is managed through environment variables.

---

## 1. Required Variables (Core Application)

| Variable | Scope | Description | Example |
| :--- | :--- | :--- | :--- |
| `NEXT_PUBLIC_APP_URL` | Public / Browser | Fully qualified public application URL | `http://localhost:3000` |
| `NEXT_PUBLIC_SUPABASE_URL` | Public / Browser | Supabase project URL | `https://xyz.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public / Browser | Supabase anonymous public client key | `eyJhbGciOi...` |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only | Secret service role key (bypasses RLS for admin) | `eyJhbGciOi...` |

---

## 2. Optional Integrations

| Variable | Scope | Subsystem | Description |
| :--- | :--- | :--- | :--- |
| `RAZORPAY_KEY_ID` | Server | Payments | Razorpay API key ID for tournament registration checkouts |
| `RAZORPAY_KEY_SECRET` | Server | Payments | Razorpay API secret key for HMAC verification |
| `RAZORPAY_WEBHOOK_SECRET` | Server | Payments | Webhook secret for asynchronous capture confirmation |
| `STEAMGRIDDB_API_KEY` | Server | CMS / Media | Fetches game hero banners and logos |
| `GEMINI_API_KEY` | Server | AI / Vision | Multimodal scoreboard and payment OCR extraction |
| `GROQ_API_KEY` | Server | AI / Vision | Vision LLM extraction alternative |
| `OCR_API_KEY` | Server | OCR Ingest | Shared token for Python OCR client to sync match results |
| `EMAIL_USER` | Server | SMTP / Alerts | SMTP sender email address |
| `EMAIL_PASS` | Server | SMTP / Alerts | SMTP password or app-specific password |

---

## 3. Optional White-Label Branding Overrides

| Variable | Scope | Default Value | Description |
| :--- | :--- | :--- | :--- |
| `NEXT_PUBLIC_APP_NAME` | Public | `Skullbreaker Esports` | Display title for the platform |
| `NEXT_PUBLIC_SHORT_NAME` | Public | `Skullbreaker` | Short brand title in header and mobile |
| `NEXT_PUBLIC_TAGLINE` | Public | `Competitive Esports Tournament Platform` | Tagline in hero sections |
| `NEXT_PUBLIC_ORG_NAME` | Public | `Skullbreaker Esports Platform` | Parent legal organization |
| `NEXT_PUBLIC_ORG_WEBSITE` | Public | `https://skullbreaker.in` | External homepage link |
| `NEXT_PUBLIC_SUPPORT_EMAIL` | Public | `support@skullbreaker.in` | Support contact email |
| `NEXT_PUBLIC_SUPPORT_PHONE` | Public | `+91 97247 68500` | Support telephone / WhatsApp |
| `NEXT_PUBLIC_PRIMARY_COLOR` | Public | `#dc2626` | Primary accent color |
| `NEXT_PUBLIC_ACCENT_COLOR` | Public | `#f97316` | Secondary accent color |

