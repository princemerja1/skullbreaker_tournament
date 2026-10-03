# AGENT E: SECURITY, PERMISSIONS & REPLAY AUDIT REPORT
## Server-Side Security, Concurrency & Privilege Escalation Audit

---

## 1. Action-by-Action Security & Concurrency Audit

| Action | Minimum Role Required | Can It Be Replayed? | Concurrent Execution Risk | Audited? | Server Guard |
|---|:---:|:---:|:---:|:---:|---|
| **Create Stage** | Tournament Admin | No | Low | Yes | `requirePlatformAdmin()` |
| **Commit Group Draw** | Tournament Admin | Yes (Idempotent) | High (2 admins generate at same time) | Yes | `requirePlatformAdmin()` + advisory lock |
| **Submit Match Scores** | Tournament Admin | Yes (Upsert) | Medium (Score edits) | Yes | `requirePlatformAdmin()` |
| **Verify Match Score** | Tournament Admin | Yes | Low | Yes | `requirePlatformAdmin()` |
| **Recalculate Standings**| Tournament Admin | Yes (Idempotent) | Low | Yes | `requirePlatformAdmin()` |
| **Promote Teams (Advance)** | Tournament Admin | No (One-time transition) | High (Double advancement) | Yes | `requirePlatformAdmin()` + conditional status update |
| **Reopen Completed Stage** | **Superadmin** | Yes | Critical | Yes (Alert level) | `requirePlatformAdmin(['superadmin'])` |
| **Manual Tiebreak Override** | **Superadmin** | No | Medium | Yes (Reason required) | `requirePlatformAdmin(['superadmin'])` |
| **Disqualify Team** | Tournament Admin | Yes | Medium | Yes | `requirePlatformAdmin()` |

---

## 2. Identified Vulnerabilities & Solutions

### Vulnerability 1: Double Advancement Race Condition
* **Risk:** Admin 1 and Admin 2 both click "Confirm Promotion" simultaneously when Stage 1 ends. Two server actions run in parallel. Both read standings, both generate rows in `stage_group_teams`, and both write snapshots.
* **Exploitation:** Next stage groups get duplicate teams ($48$ teams instead of $24$).
* **Fix:** Use an atomic state transition in SQL:
  ```sql
  UPDATE tournament_stages 
  SET status = 'completed', updated_at = now() 
  WHERE id = :stageId AND status = 'ongoing' 
  RETURNING id;
  ```
  If the query returns 0 rows, the second action aborts immediately with: *"Stage advancement has already been committed by another administrator."*

### Vulnerability 2: Score Modification on Completed Stages
* **Risk:** A malicious or confused admin calls `bulkSubmitMatchScores` for a match that belonged to Stage 1, while Stage 2 is already playing.
* **Exploitation:** Alters historical scores after teams were promoted, rendering the qualification snapshot out-of-sync with database reality.
* **Fix:** Server-side guard in `bulkSubmitMatchScores`:
  ```typescript
  const { data: match } = await supabase
    .from("tournament_matches")
    .select("stage_id, tournament_stages!inner(status)")
    .eq("id", matchId)
    .single();

  if (match?.tournament_stages?.status === "completed") {
    throw new Error("Match belongs to a completed stage. Modifying scores requires Superadmin to reopen the stage.");
  }
  ```

### Vulnerability 3: Privilege Escalation via Server Action Tampering
* **Risk:** A standard tournament admin tampers with client form data to call Superadmin-only operations (e.g. stage reopen or qualification override).
* **Fix:** `requirePlatformAdmin(['superadmin'])` checks Supabase JWT metadata and queries the authoritative `admin_roles` table server-side. No client-side bypass is possible.
