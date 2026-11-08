# Production Deployment Guide

This guide details the deployment of the Skullbreaker Tournament platform to production environments.

---

## 1. Hosting Architecture

The platform consists of two deployable tiers:
1. **Next.js Web Application**: Deployable to any Node.js hosting platform (Vercel, Railway, AWS ECS, or Docker on a Linux VPS).
2. **PostgreSQL Database & Storage**: Managed Supabase project or self-hosted Supabase instance.
3. *(Optional)* **Autonomous OCR Subsystem**: Deployable as an independent Python service or run on an operator's workstation.

---

## 2. Prerequisites & Environment Setup

Before deploying, ensure you have:
- Node.js 20.x LTS or higher
- An active Supabase project (or PostgreSQL 14+ database)
- Domain with SSL/TLS certificate configured

### Setting Environment Variables in Production
Configure the following mandatory variables in your hosting provider's dashboard:
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOi...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOi...
NEXT_PUBLIC_APP_URL=https://tournaments.yourdomain.com

# Optional White-Label Rebranding:
NEXT_PUBLIC_APP_NAME="Apex League"
NEXT_PUBLIC_COMPANY_NAME="Apex Esports Inc."
NEXT_PUBLIC_SUPPORT_EMAIL="support@yourdomain.com"

# Optional Payment Gateway:
RAZORPAY_KEY_ID=rzp_live_xxx
RAZORPAY_KEY_SECRET=your_secret_here
RAZORPAY_WEBHOOK_SECRET=your_webhook_secret_here
```

---

## 3. Database Initialization & Migration

1. In your production Supabase dashboard, navigate to the **SQL Editor**.
2. Apply the consolidated schema file `supabase/schema.sql` (or apply the 16 migrations sequentially from `supabase/migrations/`).
3. Ensure Supabase Storage bucket `team-logos` is created:
   - Bucket Visibility: **Public**
   - Allowed MIME types: `image/png`, `image/jpeg`, `image/webp`
   - Max file size: `5MB`
4. Run the seed script if you want initial test tournaments and scoring configurations:
   ```bash
   npm run db:seed
   ```

---

## 4. Building & Running the Next.js Application

### Standard Node.js / VPS Deployment
```bash
# 1. Install production dependencies:
npm ci

# 2. Build production assets using Webpack:
npx next build --webpack

# 3. Start the production server:
npm run start
```

### Vercel Deployment
1. Connect your GitHub repository to Vercel.
2. In **Project Settings** > **Build & Development Settings**:
   - Framework Preset: `Next.js`
   - Build Command: `next build --webpack`
3. Add all environment variables from `.env.example`.
4. Deploy.

---

## 5. Deployment Verification Checklist

After deploying, verify the following core flows:
- [ ] Homepage loads cleanly at the production URL with valid SSL.
- [ ] User registration and email login operate without CORS or cookie domain issues.
- [ ] Tournament feed renders published tournaments.
- [ ] Team registration uploads logo to Supabase Storage and creates pending team record.
- [ ] `/overlay` route renders transparent OBS overlay without runtime console errors.
- [ ] Test webhook delivery if using Razorpay payments.

