# ADMIN PERMISSION & ACCESS CONTROL MATRIX
## Agent 8: Permissions & Security Specialist

---

## 1. Role Hierarchy Definitions

* **Superadmin:** Platform owner / head organizer. Can modify anything, reopen completed stages, override qualification decisions, and inspect raw audit logs.
* **Tournament Admin (Scorekeeper / Marshal):** Operates live tournaments, generates groups, schedules matches, inputs scores, verifies results, and advances stages.
* **Participant (Team Captain / Player):** Enters tournament, submits payment proofs, views match schedule, room slots, credentials, and live standings.
* **Public / Spectator:** Views brackets, public standings, stream embeds, and qualification badges.

---

## 2. Server-Side Enforcement Matrix

All mutations are executed through Next.js Server Actions using `requirePlatformAdmin()` or service-role validation.

| Administrative Action | Tournament Admin | Superadmin | Participant | Public | Server Guard Function |
|---|:---:|:---:|:---:|:---:|---|
| **View Qualifier Pipeline & Standings** | ✅ | ✅ | ✅ | ✅ | Public RSC Read / Cache |
| **Create / Configure Stage** | ✅ | ✅ | ❌ | ❌ | `requirePlatformAdmin()` |
| **Delete Stage** | ✅ | ✅ | ❌ | ❌ | `requirePlatformAdmin()` |
| **Trigger Auto-Define Pipeline** | ✅ | ✅ | ❌ | ❌ | `requirePlatformAdmin()` |
| **Preview Group Draw (Dry Run)** | ✅ | ✅ | ❌ | ❌ | `requirePlatformAdmin()` |
| **Commit Group Draw** | ✅ | ✅ | ❌ | ❌ | `requirePlatformAdmin()` |
| **Re-Draw / Shuffle Groups** | ✅ | ✅ | ❌ | ❌ | `requirePlatformAdmin()` |
| **Move Team Between Groups** | ✅ | ✅ | ❌ | ❌ | `requirePlatformAdmin()` |
| **Create / Schedule Matches** | ✅ | ✅ | ❌ | ❌ | `requirePlatformAdmin()` |
| **Broadcast Room ID & Password** | ✅ | ✅ | ❌ | ❌ | `requirePlatformAdmin()` |
| **Input / Save Match Scores** | ✅ | ✅ | ❌ | ❌ | `requirePlatformAdmin()` |
| **Verify Match Score (Lock Form)** | ✅ | ✅ | ❌ | ❌ | `requirePlatformAdmin()` |
| **Edit Verified Match Scores** | ✅ | ✅ | ❌ | ❌ | `requirePlatformAdmin()` |
| **Apply Team Penalty Points** | ✅ | ✅ | ❌ | ❌ | `requirePlatformAdmin()` |
| **Recalculate Group Standings** | ✅ | ✅ | ❌ | ❌ | `requirePlatformAdmin()` |
| **Preview Advancement** | ✅ | ✅ | ❌ | ❌ | `requirePlatformAdmin()` |
| **Advance Teams / Complete Stage** | ✅ | ✅ | ❌ | ❌ | `requirePlatformAdmin()` |
| **Reopen Completed Stage** | ❌ | ✅ | ❌ | ❌ | `requirePlatformAdmin(['superadmin'])` |
| **Manual Qualification Override** | ❌ | ✅ | ❌ | ❌ | `requirePlatformAdmin(['superadmin'])` |
| **Disqualify / Reinstate Team** | ✅ | ✅ | ❌ | ❌ | `requirePlatformAdmin()` |
| **View System Audit Logs** | ❌ | ✅ | ❌ | ❌ | `requirePlatformAdmin(['superadmin'])` |
| **Export Tournament Data / CSV** | ✅ | ✅ | ❌ | ❌ | `requirePlatformAdmin()` |

---

## 3. Row-Level Security (RLS) & API Security Policies

1. **`audit_logs` Table:**
   * `SELECT`: Disabled for anonymous and authenticated users; accessible only by service-role or users with verified role `superadmin`.
   * `INSERT`: Service-role only (invoked via `logAuditEvent()`).
   * `UPDATE` / `DELETE`: **FORBIDDEN (No policy exists)**. Audit logs are strictly immutable write-once records.
2. **`qualification_snapshots` Table:**
   * `SELECT`: Public read enabled (`true`). Allows players, spectators, and casters to verify that qualification rankings were calculated fairly and deterministically at stage completion time.
   * `INSERT`: Service-role only.
   * `UPDATE` / `DELETE`: **FORBIDDEN**. Snapshots can never be modified.
3. **`match_results` & `tournament_matches` Tables:**
   * Public read enabled via anon client.
   * All mutations routed through authenticated server actions guarded by `requirePlatformAdmin()`.
