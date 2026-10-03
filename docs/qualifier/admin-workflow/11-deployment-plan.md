# 11 — Deployment Plan
## Agent 10: DevOps / Deployment Architect

---

## 1. Existing Infrastructure (KEEP)

| Component | Service | Status |
|-----------|---------|--------|
| **Application hosting** | Vercel (serverless) | ✅ Active |
| **Database** | Supabase (PostgreSQL 15, hosted) | ✅ Active |
| **DNS/CDN** | Cloudflare | ✅ Active |
| **Storage** | Supabase Storage (team-logos bucket) | ✅ Active |
| **Auth** | Supabase Auth | ✅ Active |
| **Version control** | Git (local + GitHub) | ✅ Active |
| **CI/CD** | Vercel auto-deploy on push | ✅ Active |

---

## 2. Environment Configuration

### Environment Variables (No New Variables Needed)

The qualifier system uses the same Supabase connection and auth as the rest of the app. No additional services required.

| Variable | Used By | New |
|----------|---------|-----|
| `NEXT_PUBLIC_SUPABASE_URL` | All Supabase queries | Existing |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public reads | Existing |
| `SUPABASE_SERVICE_ROLE_KEY` | Admin mutations, score aggregation, audit logging | Existing |

---

## 3. Database Migration Deployment

### Pre-Deployment Checklist

1. **Backup database** before running migration
   ```bash
   npm run db:backup
   ```

2. **Review migration SQL** — `supabase/migrations/20261001000000_qualifier_system_enhancements.sql`

3. **Test migration on staging** (Supabase branching or local dev)

### Migration Steps

**Option A: Supabase Dashboard (Recommended for production)**
1. Open Supabase Dashboard → SQL Editor
2. Paste migration SQL
3. Execute
4. Verify new tables: `audit_logs`, `qualification_snapshots`
5. Verify altered table: `stage_group_teams` has new columns
6. Verify function: `aggregate_group_scores` exists

**Option B: Supabase CLI (if configured)**
```bash
supabase db push
```

### Rollback Plan

```sql
-- Rollback migration (if needed)
DROP FUNCTION IF EXISTS public.aggregate_group_scores;
DROP TABLE IF EXISTS public.qualification_snapshots;
DROP TABLE IF EXISTS public.audit_logs;
ALTER TABLE public.stage_group_teams 
  DROP COLUMN IF EXISTS wwcd_count,
  DROP COLUMN IF EXISTS best_match_score,
  DROP COLUMN IF EXISTS matches_played;
```

---

## 4. Deployment Phases

### Phase 1: Database Migration (Zero Downtime)

**Risk:** LOW — All changes are additive (new tables, new columns with defaults).  
**Downtime:** ZERO — Existing queries are unaffected.

1. Run migration SQL on production Supabase
2. Verify tables created
3. No application deploy needed yet

### Phase 2: Backend Deployment (Code Changes)

**Risk:** LOW — Changes are backward compatible.  
**Strategy:** Deploy to Vercel (auto on push to main)

1. Push code changes to main branch
2. Vercel auto-builds and deploys
3. Verify:
   - Score save triggers aggregation (test with a match in a multi-stage tournament)
   - Audit log entries appear in `audit_logs` table
   - State machine validation works (try invalid transitions)

### Phase 3: Frontend Deployment (UI Changes)

**Risk:** LOW — New pages/components, no existing pages modified destructively.  
**Strategy:** Deploy with backend (same push)

1. New admin qualifier page accessible at `/admin/tournaments/[id]/qualifier`
2. New components render correctly
3. Existing tournament pages show new qualification badges

---

## 5. Monitoring

### Application Monitoring (Existing — KEEP)

| Tool | Purpose |
|------|---------|
| Vercel Analytics | Page load times, error rates |
| Vercel Speed Insights | Core Web Vitals |
| `console.error` in server actions | Error logging (visible in Vercel logs) |

### New Monitoring for Qualifier

| What to Monitor | How | Alert Threshold |
|-----------------|-----|----------------|
| Score aggregation errors | `console.error` in `aggregateGroupScores` | Any error |
| Audit log write failures | `console.error` in `logAuditEvent` | Any error |
| Stage completion failures | `console.error` in `completeStage` | Any error |
| Qualification tie flags | Query `qualification_snapshots.tiebreaker_flags` | Any non-empty flags |

### Database Monitoring (Supabase Dashboard)

| Metric | Check Frequency | Threshold |
|--------|----------------|-----------|
| Database size | Weekly | < 500MB (free tier), < 8GB (pro) |
| Connection count | During tournaments | < 50 concurrent |
| Slow queries | After each tournament | > 1s |
| `audit_logs` row count | Monthly | < 100K (consider archival above) |

---

## 6. Backup Strategy

### Database Backups

| Type | Frequency | Method |
|------|-----------|--------|
| Supabase auto-backup | Daily | Supabase managed (pro plan) |
| Manual pre-migration backup | Before each migration | `npm run db:backup` (scripts/backup-db.js) |
| Pre-tournament backup | Before major tournaments | Manual SQL export via Dashboard |

### Application Backups

| Type | Method |
|------|--------|
| Code | Git (GitHub) |
| Deployment rollback | Vercel instant rollback to previous deployment |

---

## 7. Performance Considerations for Deployment

### Vercel Serverless Limits

| Limit | Value | Impact |
|-------|-------|--------|
| Function execution time | 10s (Hobby), 60s (Pro) | Stage completion + promotion must complete within limit |
| Memory | 1024MB (default) | Score aggregation for large groups is well within limits |
| Cold start | ~500ms | First request after idle may be slow |

### Mitigation

- Stage completion with promotion for a 200-team tournament takes ~3-5s → well within limits
- If approaching timeout: split promotion into separate server action call (async)
- Cold start: Vercel keeps functions warm during active usage

---

## 8. Staged Rollout Plan

```
Week 1: Database migration + core backend
  ├── Run migration
  ├── Deploy qualifier-engine.ts, audit-log.ts
  ├── Deploy modified stage-actions.ts (state machine, audit)
  ├── Deploy modified v2-admin.ts (aggregation hook)
  └── Test with existing tournaments (backward compatible)

Week 2: Admin UI
  ├── Deploy qualifier pipeline editor
  ├── Deploy group draw preview
  ├── Deploy advancement preview
  ├── Deploy audit log viewer
  └── Test full admin workflow

Week 3: Public experience
  ├── Deploy qualification badges
  ├── Deploy leaderboard group tabs
  ├── Deploy enhanced bracket view
  ├── Deploy stage progress timeline
  └── Test public pages

Week 4: Hardening
  ├── Run consistency checks on existing data
  ├── Fix any aggregation mismatches
  ├── Monitor error logs
  └── Collect admin feedback
```
