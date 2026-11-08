# Complete Installation & Quickstart Manual

This manual provides exact, reproducible steps for setting up the platform on a fresh developer machine.

---

## 1. System Requirements

| Runtime / Tool | Version Required | Notes |
| :--- | :--- | :--- |
| **Node.js** | `>= 20.x` (LTS recommended, tested on v20 & v24) | Core Next.js web application runtime |
| **npm** | `>= 10.x` | Standard Node package manager |
| **PostgreSQL** | `>= 14.x` (or Supabase Cloud) | Authoritative database engine |
| **Python** | `>= 3.10` (Optional) | Required only if running local live OCR streamer |
| **OS** | Windows 10/11, macOS, or Linux (Ubuntu 22.04+) | Cross-platform web application |

---

## 2. Step-by-Step Installation

### Step 1: Clone Repository
```bash
git clone https://github.com/your-org/tournament-platform.git
cd tournament-platform
```

### Step 2: Install Node Dependencies
```bash
npm install
```

### Step 3: Configure Environment Variables
Copy the configuration template:
```bash
cp .env.example .env.local
```
Fill in your database URL and keys in `.env.local`:
```env
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
```

### Step 4: Apply Database Migrations & Schema
Apply the authoritative schema directly into your PostgreSQL or Supabase instance:
- Open your Supabase Dashboard -> **SQL Editor**.
- Execute the contents of `supabase/schema.sql`.

Alternatively, push migrations using Supabase CLI:
```bash
npx supabase db push
```

### Step 5: Seed Default Reference Data
Populate official qualifier brackets, prepaid subscription plans, and demonstration data:
```bash
npm run db:seed
```

### Step 6: Start the Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 3. Production Deployment & Build

To compile an optimized production distribution:
```bash
npm run build
npm run start
```

