# 07 — Security & Anti-Cheat Architecture
## Agent 7: Security / Anti-Cheat Architect

---

## 1. Threat Model

### 1A. Actor Classification

| Actor | Access Level | Motivation | Risk |
|-------|-------------|------------|------|
| **Participant** | Public (anonymous or authenticated) | Win tournament, gain unfair advantage | 🟡 Medium |
| **Competing team captain** | Authenticated user | Manipulate scores, disrupt rivals | 🟡 Medium |
| **Rogue admin** | Tournament admin role | Sabotage tournament, favor specific teams | 🔴 High |
| **External attacker** | None | DDoS, data theft, reputation damage | 🟡 Medium |
| **Automated bot** | API access | Mass registration, spam, resource exhaustion | 🟡 Medium |

### 1B. Attack Surface Map

| Surface | Vectors |
|---------|---------|
| Registration API | Duplicate registrations, fake payments, ban evasion |
| Score entry (admin) | Inflating kills/placement, phantom teams, score tampering |
| Stage lifecycle (admin) | Premature completion, skipping stages, unauthorized reopens |
| Qualification logic | Manipulating tiebreakers, wildcard abuse, cutoff changes |
| Group draw | Rigging group assignments, repeated redraws until favorable |
| Public leaderboard | Data scraping, cache poisoning (unlikely with RSC) |
| Authentication | Session hijacking, privilege escalation |

---

## 2. Prevention Mechanisms

### 2A. Registration Fraud Prevention (EXISTING — KEEP)

| Mechanism | Status | Implementation |
|-----------|--------|----------------|
| Banned entities check (user_id, whatsapp, IGN, team_name) | ✅ Active | `registration.ts:validateRegistrationAgainstBans` |
| IP-based rate limiting (5 req/min) | ✅ Active | `rate-limit.ts` |
| Payment verification (screenshot + transaction ID) | ✅ Active | Admin manual verification or auto-verify |
| Duplicate transaction ID prevention | ✅ Active | UNIQUE constraint on `tournament_teams.transaction_id` |
| Zod schema validation on all form inputs | ✅ Active | `validators.ts` |

### 2B. Score Integrity (MODIFY + NEW)

| Mechanism | Status | Implementation |
|-----------|--------|----------------|
| Scores entered by admin only (never by participants) | ✅ Active | `requirePlatformAdmin()` guard on all score actions |
| Penalty system (penalty_points, penalty_reason) | ✅ Active | `match_results` table columns |
| **NEW: Completed stage score lock** | 🆕 | Prevent score modifications on matches in completed stages without explicit reopen |
| **NEW: Score save audit trail** | 🆕 | Every score save logged with actor, previous values, new values |
| **NEW: Idempotent aggregation** | 🆕 | Full recalculation from source match_results, never incremental |

**Score Lock Implementation:**
```typescript
// Before saving scores, check stage status
const { data: match } = await supabase
  .from("tournament_matches")
  .select("stage_id, tournament_stages!inner(status)")
  .eq("id", matchId)
  .single();

if (match?.tournament_stages?.status === "completed") {
  throw new Error("Cannot modify scores: stage is completed. Reopen the stage first.");
}
```

### 2C. Stage Lifecycle Protection (NEW)

| Mechanism | Implementation |
|-----------|----------------|
| State machine validation | `validateStageTransition()` — enforced server-side |
| Reopen requires superadmin | `requirePlatformAdmin(['superadmin'])` on completed → ongoing |
| Guard conditions on transitions | `ongoing → completed` requires ≥ 1 match with results |
| Audit log on every transition | `logAuditEvent()` after every status change |

### 2D. Group Draw Integrity (NEW)

| Threat | Mitigation |
|--------|-----------|
| Admin repeatedly redraws until favorable groupings | **Audit log** records every draw attempt with the resulting distribution. Pattern detection by superadmin via audit log viewer. |
| Admin manually places allied teams in weak groups | **Audit log** records manual team moves between groups. Serpentine/random seeding is the default; manual mode is flagged. |
| Group draw overwrites previous assignments without warning | **Preview mode** shows proposed groups before committing. Existing groups must be explicitly confirmed for deletion. |

### 2E. Qualification Tampering Prevention (NEW)

| Threat | Mitigation |
|--------|-----------|
| Admin manually qualifies undeserving team | **Audit log** records manual override with actor and reason. `qualification_snapshots` preserve the algorithmic result for comparison. |
| Wildcard abuse (too many wildcards) | **UI warning** if wildcards exceed 20% of qualified teams. Audit logged. |
| Cutoff changed after qualification to include/exclude specific team | **Audit log** records `qualify_count` changes. `qualification_snapshots` capture the count at decision time. |
| Tiebreaker rigged by choosing favorable rules | **Tiebreaker cascade is deterministic and hardcoded.** Not configurable per tournament (prevents manipulation). |

### 2F. Authentication & Session Security (EXISTING — KEEP)

| Mechanism | Status |
|-----------|--------|
| Supabase Auth with HTTP-only JWT cookies | ✅ Active |
| SSR cookie validation via `@supabase/ssr` | ✅ Active |
| Admin role verification on every mutation | ✅ Active |
| No sensitive data in client-side state | ✅ Active |

---

## 3. Detection Mechanisms

### 3A. Anomaly Detection (NEW — Phase 14)

| Detection | Signal | Action |
|-----------|--------|--------|
| Unusual score patterns | Same team gets exactly the same score across multiple matches | Flag in audit log; admin reviews |
| Rapid re-draws | > 5 group draw attempts in 10 minutes | Rate limit + audit alert |
| Bulk qualification overrides | > 3 manual overrides in 5 minutes | Audit alert to superadmin |
| Score modification on completed match | Any update to match_results after match status = completed | Audit log with "score_modified_after_completion" action |

### 3B. Data Consistency Checks (NEW — Periodic)

Run these as part of admin dashboard health check:

```typescript
// 1. Total points in stage_group_teams matches sum of match_results
async function verifyScoreConsistency(stageGroupId: string): boolean

// 2. No team is in two groups within the same stage  
async function verifyUniqueGroupAssignment(stageId: string): boolean

// 3. Qualified team count doesn't exceed qualify_count
async function verifyQualificationIntegrity(stageId: string): boolean

// 4. No disqualified team is marked as qualified
async function verifyDisqualificationConsistency(stageGroupId: string): boolean
```

---

## 4. Investigation Tools (Admin)

### Audit Log Viewer (NEW)

- **What:** Searchable, filterable log of all admin actions
- **Who can access:** Superadmin only
- **Capabilities:**
  - Filter by tournament, action type, actor, entity, date range
  - View state diffs (before/after)
  - Export to CSV for external review
  - Cannot be modified or deleted (append-only table)

### Qualification Snapshots (NEW)

- **What:** Immutable record of every qualification determination
- **Who can access:** Any admin (read-only)
- **Capabilities:**
  - View exact rankings at the time of qualification
  - Compare algorithmic result vs actual qualification (detect manual overrides)
  - View tiebreaker resolution details

---

## 5. Enforcement Actions

| Action | Trigger | Effect | Reversible |
|--------|---------|--------|-----------|
| Team Disqualification | Admin action | Team excluded from rankings, scores zeroed, cannot qualify | Yes (admin reinstate) |
| Player Disqualification | Admin action | Player kills not counted, team still plays but weakened | Yes (admin reinstate) |
| Ban Entity | Admin action | Blocked from future registrations across all tournaments | Yes (admin removes ban) |
| Score Penalty | Admin action during scoring | Points deducted from match result | Yes (admin removes penalty) |
| Stage Reopen | Superadmin action | Stage unlocked for score modifications | One-way (must re-complete) |

---

## 6. Security Principles Summary

| Principle | Implementation |
|-----------|----------------|
| **Never trust the client** | All scores, qualifications, and state transitions are server-side only |
| **Least privilege** | Tournament admins cannot reopen completed stages; only superadmins can |
| **Auditability** | Every admin mutation logged with actor, timestamp, before/after state |
| **Immutability** | Audit logs and qualification snapshots are append-only (no UPDATE/DELETE) |
| **Determinism** | Tiebreakers are hardcoded, not configurable (prevents manipulation) |
| **Idempotency** | Score aggregation recalculates from source data, never increments |
| **Defense in depth** | Server-side validation + database constraints + RLS + audit trail |
| **Fail closed** | Missing auth → error; missing role → error; invalid transition → error |
