# Database Architecture & Migration Guide

This document is the authoritative technical manual for the PostgreSQL database architecture powering the Skullbreaker Tournament Platform.

---

## 1. Authoritative Architecture & Single Source of Truth

The database architecture is designed exclusively for **PostgreSQL 14+** (hosted natively on Supabase or any standard managed PostgreSQL instance).

### Directory & File Standards
- **Authoritative Source of Truth**: `supabase/migrations/` (16 versioned, chronological SQL migration files).
- **Consolidated Snapshot**: `supabase/schema.sql` (generated directly from the 16 migrations via `npm run db:schema`).
- **Seed Scripts**: `scripts/seed-db.ts` (idempotent, safe reference data).
- **Client Access Layer**:
  - `lib/supabase/server.ts` (Next.js server-side clients: `createClient`, `createServiceClient`, `createStaticClient`).
  - `lib/supabase/client.ts` (Browser-side client: `createBrowserClient`).

---

## 2. Chronological Migration Inventory

All migrations are ordered by timestamp and executed in sequence.

| # | Migration File | Primary Purpose | Key Changes |
| :--- | :--- | :--- | :--- |
| 1 | `20260701000000_init_schema.sql` | Base schema initialization | Initial core tables (`admin_roles`, `tournaments`, `tournament_teams`, `tournament_players`, `tournament_matches`, `match_results`, `pending_registrations`, `contact_messages`, `match_player_results`, `org_teams`, `org_players`, `sponsors`, `content`, `careers`). |
| 2 | `20260706074910_add_auto_verify.sql` | Automatic payment verification | Adds `auto_verify` boolean flag to `tournaments`. |
| 3 | `20260708101500_drop_notifications.sql` | Notification refactoring | Drops legacy notifications table in favor of real-time broadcast and locks down `admin_roles` user self-read policy. |
| 4 | `20260729000000_disqualify_and_ban.sql` | Integrity & bans | Creates `banned_entities` table and adds `is_disqualified` flags to teams and players. |
| 5 | `20260730000000_add_match_penalties.sql` | Tournament rule enforcement | Adds `penalty_points` and `penalty_reason` to `match_results`. |
| 6 | `20260804000000_add_free_slot_details.sql` | Promotional slot support | Adds `has_free_slot`, `free_slot_discount`, `net_fee`, and `free_slot_source_tournament_id` to `tournament_teams`. |
| 7 | `20260805000000_multi_tenant_orgs.sql` | Multi-tenancy | Creates `organizations`, `org_admin_roles`, `org_audit_log`, and links `tournaments.org_id`. |
| 8 | `20260819000000_org_policies.sql` | Organization rules | Creates `org_policies` table for custom terms, anti-cheat, rules, and refund policies. |
| 9 | `20260820000000_super_admin_deals_enhancements.sql` | Superadmin controls | Adds commission rates, custom deals, and billing cycles to organizations. |
| 10 | `20260821000000_org_prepaid_system.sql` | Prepaid credits & wallets | Creates `org_wallets`, `org_credit_transactions`, and `prepaid_plans`. |
| 11 | `20260822000000_tournament_organising_cost.sql` | Financial tracking | Adds `cost_of_organising` to `tournaments`. |
| 12 | `20260922000000_enable_rls_all_tables.sql` | Complete RLS lockdown | Enables Row Level Security across all application tables and defines strict access policies. |
| 13 | `20260924000000_multi_stage_qualifier.sql` | Multi-stage tournament engine | Creates `tournament_stages`, `stage_groups`, `stage_group_teams`, and `tournament_templates`. |
| 14 | `20261001000000_qualifier_system_enhancements.sql` | Tiebreakers & audit trails | Creates `audit_logs`, `qualification_snapshots`, and adds WWCD tiebreaker tracking to `stage_group_teams`. |
| 15 | `20261003000000_cascade_stage_matches.sql` | Cascade consistency | Enforces `ON DELETE CASCADE` from `tournament_matches` to `tournament_stages` and `stage_groups`. |
| 16 | `20261004000000_add_verified_by.sql` | Verification provenance | Adds `verified_by` provenance tracking to `tournament_teams`. |

---

## 3. Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    ORGANIZATIONS ||--o{ TOURNAMENTS : "hosts"
    ORGANIZATIONS ||--o{ ORG_ADMIN_ROLES : "managed by"
    ORGANIZATIONS ||--|| ORG_WALLETS : "has balance"
    ORGANIZATIONS ||--o{ ORG_CREDIT_TRANSACTIONS : "logs billing"
    ORGANIZATIONS ||--o{ ORG_POLICIES : "configures"

    TOURNAMENTS ||--o{ TOURNAMENT_TEAMS : "registers"
    TOURNAMENTS ||--o{ TOURNAMENT_STAGES : "structures"
    TOURNAMENTS ||--o{ TOURNAMENT_MATCHES : "schedules"
    TOURNAMENTS ||--o{ AUDIT_LOGS : "audits"

    TOURNAMENT_TEAMS ||--o{ TOURNAMENT_PLAYERS : "consists of"
    TOURNAMENT_TEAMS ||--o{ MATCH_RESULTS : "scores in"
    TOURNAMENT_TEAMS ||--o{ STAGE_GROUP_TEAMS : "assigned to"

    TOURNAMENT_STAGES ||--o{ STAGE_GROUPS : "splits into"
    STAGE_GROUPS ||--o{ STAGE_GROUP_TEAMS : "contains"
    STAGE_GROUPS ||--o{ TOURNAMENT_MATCHES : "plays"

    TOURNAMENT_MATCHES ||--o{ MATCH_RESULTS : "records"
    TOURNAMENT_MATCHES ||--o{ MATCH_PLAYER_RESULTS : "tracks frags"

    ORG_TEAMS ||--o{ ORG_PLAYERS : "showcases"
```

---

## 4. Table Structure Summary

The database consists of **28 core tables**:

### Core Platform & Tournaments
1. `tournaments`: Tournament metadata, game format, max teams, entry fee, prize pool, point system, multi-stage flags.
2. `tournament_teams`: Registered teams, captain contacts, payment verification, room slots, qualification status.
3. `tournament_players`: Individual squad members, in-game nicknames, substitute flags.
4. `tournament_matches`: Scheduled match rooms, map configurations, round timing, room ID & password.
5. `match_results`: Team performance per match (kills, placement, score, penalties).
6. `match_player_results`: Individual player kill records per match.
7. `pending_registrations`: Temporary holding table for unverified checkout attempts.

### Multi-Stage Qualifier System
8. `tournament_stages`: Ordered tournament stages (e.g., Round 1 Qualifiers, Semi-Finals, Grand Finals).
9. `stage_groups`: Group partitions within a stage (e.g., Group A, Group B).
10. `stage_group_teams`: Group standings, points carry-forward, WWCD tracking, qualification rank.
11. `tournament_templates`: Reusable bracket configurations (e.g., 32 â†’ 16, 64 â†’ Semi â†’ Finals).
12. `qualification_snapshots`: Immutable audit checkpoints recording advancement decisions.

### Multi-Tenant Organizations
13. `organizations`: White-label tenant profiles, branding colors, custom domain flags, payment UPI/QR info.
14. `org_admin_roles`: Scoped administrative roles per organization (`org_owner`, `org_admin`, `org_moderator`).
15. `org_policies`: Customized rules, privacy, terms, and anti-cheat documentation.
16. `org_wallets`: Tournament credit balance and quota management.
17. `org_credit_transactions`: Immutable billing ledger for credits, top-ups, and tournament hosting fees.
18. `prepaid_plans`: Subscription tiers available for organization self-service.
19. `org_audit_log`: Security audit trail of organizational modifications.

### Security, Compliance & CMS
20. `admin_roles`: Platform superadmin and tournament administrator roles.
21. `banned_entities`: Anti-cheat blacklist (IGNs, phone numbers, user IDs, team names).
22. `audit_logs`: Global administrative audit log.
23. `contact_messages`: Public support inbox submissions.
24. `content`: News articles, blog posts, and media announcements.
25. `sponsors`: Active event partners and sponsors.
26. `careers`: Job openings and application listings.
27. `org_teams`: Showcase organization teams (for organizational homepage / roster display).
28. `org_players`: Showcase roster players.

---

## 5. Security & Row Level Security (RLS) Audit

1. **Row Level Security**: Enabled across **100% (28/28) of all database tables**.
2. **Access Model**:
   - **Service Role Key**: Used strictly on the server (`createServiceClient()`) to bypass RLS for administrative mutations, automated OCR ingest, and score tallying.
   - **Anon / Authenticated Roles**: Locked to read-only `SELECT` policies for public tournament data, standings, and news.
   - **User Writes**: Strictly constrained by RLS `WITH CHECK (auth.uid() = user_id)`.
   - **Contact Form**: Restricted to unauthenticated `INSERT WITH CHECK (true)` with zero public `SELECT` policies.
   - **Audit Logs & Pending Registrations**: Blocked from public read access entirely.

---

## 6. Fresh Database Setup & Initialization Workflow

### Step 1: Create Database Project
Create a new project on [Supabase](https://supabase.com) or start a local PostgreSQL container.

### Step 2: Configure Environment
Copy `.env.example` to `.env.local` and set:
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

### Step 3: Apply Migrations
You can apply migrations using either method:

**Method A: Supabase Dashboard SQL Editor**
1. Open the Supabase Dashboard -> **SQL Editor**.
2. Paste the contents of `supabase/schema.sql` and click **Run**.

**Method B: Supabase CLI (Local Development)**
```bash
npx supabase db push
```

### Step 4: Seed Default Reference Data
Run the idempotent seed script:
```bash
npm run db:seed
```

This populates default tournament templates, prepaid plans, and demonstration data without any sensitive records.

---

## 7. Schema Synchronization

Whenever a new migration file is created in `supabase/migrations/`:
1. Name it following the timestamp pattern: `YYYYMMDDHHMMSS_description.sql`.
2. Run the synchronization script:
   ```bash
   npm run db:schema
   ```
3. Commit both the migration file and the updated `supabase/schema.sql`.

