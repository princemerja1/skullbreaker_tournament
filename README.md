# BGMI Tournament Registration — Skullbreaker

Production-ready tournament registration site built with **Next.js**, **TypeScript**, **Tailwind CSS**, **Supabase**, and **Razorpay**.

## Features

- 16 team slots, ₹30 entry fee (configurable in admin)
- Razorpay checkout with server-side signature verification
- Webhook backup for `payment.captured` events
- Registration IDs: `CTX-BGMI-001`, `CTX-BGMI-002`, …
- Public teams list (name + logo only)
- Public leaderboard with auto-ranked scores
- Password-protected admin dashboard at `/secret-admin`
- Rate-limited registration API

## Quick Start

### 1. Clone and install

```bash
npm install
cp .env.example .env.local
```

### 2. Supabase setup

1. Create a project at [supabase.com](https://supabase.com).
2. Run `supabase/schema.sql` in the **SQL Editor**.
3. Create a **Storage** bucket named `team-logos`:
   - Public bucket (for logo URLs)
   - Allowed MIME: `image/png`
4. Copy **Project URL**, **anon key**, and **service role key** to `.env.local`.

### 3. Razorpay setup

1. Create account at [razorpay.com](https://razorpay.com) (Test mode for development).
2. Add to `.env.local`:
   - `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET`
   - `NEXT_PUBLIC_RAZORPAY_KEY_ID` (same as Key ID)
3. Configure **Webhook** in Razorpay Dashboard:
   - URL: `https://your-domain.com/api/webhook`
   - Event: `payment.captured`
   - Secret → `RAZORPAY_WEBHOOK_SECRET`

### 4. Admin & app URL

```env
ADMIN_PASSWORD=your-strong-password
ADMIN_SESSION_SECRET=random-32-char-minimum-secret
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 5. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Admin: [http://localhost:3000/secret-admin](http://localhost:3000/secret-admin).

## Deploy to Vercel

1. Push repo to GitHub.
2. Import project in [Vercel](https://vercel.com).
3. Add all environment variables from `.env.example`.
4. Set `NEXT_PUBLIC_APP_URL` to your production URL.
5. Update Razorpay webhook URL to `https://your-app.vercel.app/api/webhook`.

## Project Structure

```
app/
├── page.tsx                 # Home
├── register/                # Registration + Razorpay
├── teams/                   # Public team list
├── leaderboard/
├── rules/
├── success/
├── secret-admin/            # Admin dashboard
└── api/
    ├── create-order/
    ├── verify-payment/
    ├── webhook/
    └── admin/export-csv/

components/                  # UI + feature components
lib/                         # Supabase, Razorpay, validators
types/
supabase/schema.sql
```

## Payment Flow

1. User submits form → `POST /api/create-order`
2. Logo uploaded to Supabase Storage; pending row created
3. Razorpay order created; checkout opens
4. On success → `POST /api/verify-payment` (signature verified)
5. Team + players saved; registration ID assigned
6. Webhook handles duplicate/retry safely (idempotent by order ID)

**Never trust client-side payment status alone.**

## Security Notes

- All writes use Supabase **service role** on the server only
- Zod validation on forms and API bodies
- Razorpay HMAC signature verification (checkout + webhook)
- Admin protected via HTTP-only JWT cookie
- Registration endpoint rate-limited (5 req/min per IP)

## Extending to Multiple Tournaments

The schema uses a `settings` table and generic `teams` structure. To support multiple tournaments later:

1. Add `tournament_id` to `teams`, `settings`, `leaderboard`
2. Scope queries by active tournament slug from URL or subdomain
3. Keep Razorpay `notes.tournament_id` for reconciliation

## License

Private — Skullbreaker Esports.
