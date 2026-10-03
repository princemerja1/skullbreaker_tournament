# 05 — API / Server Actions Design
## Agent 5: Backend/API Architect

---

## 1. Architecture Pattern

This project uses **Next.js Server Actions** (not REST API routes) for all admin mutations. Public data is loaded via **React Server Components** (RSC). The qualifier system follows this established pattern.

**Existing files to MODIFY:**
- `app/actions/stage-actions.ts` — Stage lifecycle operations
- `app/actions/v2-admin.ts` — Score save operations (add aggregation hook)

**New files to CREATE:**
- `lib/qualifier-engine.ts` — Core qualifier business logic
- `lib/audit-log.ts` — Audit logging utility

---

## 2. Server Actions Catalog

### 2A. EXISTING — MODIFY

---

#### `saveMatchScores` (in v2-admin.ts)

**Current:** Saves match_results and match_player_results.  
**Modification:** After save, call `aggregateGroupScores()` if match has a `stage_group_id`.

```typescript
// AFTER existing save logic, ADD:
if (match.stage_group_id) {
  await aggregateGroupScores(supabase, match.stage_group_id);
  await logAuditEvent({
    actorId: admin.user.id,
    action: 'match_scores_saved',
    entityType: 'tournament_match',
    entityId: matchId,
    tournamentId: match.tournament_id,
    newState: { scores: resultsData },
  });
}
```

---

#### `updateStageStatus` (in stage-actions.ts)

**Current:** Updates status directly, auto-promotes on completion.  
**Modification:** Add state machine validation, audit logging, and group draw preview step.

```typescript
export async function updateStageStatus(
  stageId: string,
  tournamentId: string,
  status: StageStatus
) {
  const admin = await requirePlatformAdmin();

  // NEW: Validate state transition
  const { data: stage } = await supabase
    .from("tournament_stages")
    .select("status")
    .eq("id", stageId)
    .single();

  if (!validateStageTransition(stage.status, status)) {
    throw new Error(`Invalid transition: ${stage.status} → ${status}`);
  }

  // NEW: Guard - reopen requires superadmin
  if (stage.status === "completed" && status === "ongoing") {
    await requirePlatformAdmin(["superadmin"]);
  }

  // ... existing logic ...

  // NEW: Audit log
  await logAuditEvent({
    actorId: admin.user.id,
    action: 'stage_status_changed',
    entityType: 'tournament_stage',
    entityId: stageId,
    tournamentId,
    previousState: { status: stage.status },
    newState: { status },
  });
}
```

---

#### `generateStageGroups` (in stage-actions.ts)

**Modification:** Add preview mode, audit logging. Stop overwriting `tournament_teams.room_slot`.

```typescript
export async function generateStageGroups(
  stageId: string,
  tournamentId: string,
  options?: { previewOnly?: boolean }
) {
  // ... existing team collection logic ...

  const distribution = calculateGroupDistribution(teams, groupSize, seedingMethod);

  // NEW: Preview mode - return distribution without committing
  if (options?.previewOnly) {
    return { preview: true, distribution };
  }

  // ... existing insert logic (REMOVE tournament_teams.room_slot sync) ...

  // NEW: Audit log
  await logAuditEvent({
    actorId: admin.user.id,
    action: 'groups_generated',
    entityType: 'tournament_stage',
    entityId: stageId,
    tournamentId,
    newState: { groupsCount: distribution.length, teamsCount: teams.length },
  });
}
```

---

#### `promoteQualifiedTeamsToNextStage` (in stage-actions.ts)

**Modification:** Implement points carry-forward. Add audit logging.

```typescript
// AFTER collecting promoted teams, BEFORE inserting into next stage:

// NEW: Handle points carry-forward
let carryForwardData: Record<string, { points: number; kills: number }> = {};
if (currentStage.points_carry_forward) {
  const { data: currentGroupTeams } = await supabase
    .from("stage_group_teams")
    .select("team_id, total_points, total_kills")
    .in("stage_group_id", currentGroupIds)
    .eq("is_qualified", true);

  for (const t of currentGroupTeams || []) {
    carryForwardData[t.team_id] = {
      points: t.total_points,
      kills: t.total_kills,
    };
  }
}

// When inserting stage_group_teams for next stage:
const assignment = {
  stage_group_id: groupId,
  team_id: teamId,
  total_points: carryForwardData[teamId]?.points || 0,
  total_kills: carryForwardData[teamId]?.kills || 0,
  // ... other fields
};
```

---

### 2B. NEW SERVER ACTIONS

---

#### `aggregateGroupScores`

**File:** `lib/qualifier-engine.ts`  
**Auth:** Service client (called internally, not directly from client)  
**Purpose:** Idempotent full recalculation of group standings from match_results

```typescript
export async function aggregateGroupScores(
  supabase: SupabaseClient,
  stageGroupId: string
): Promise<GroupStandings> {
  // Option A: Call the PostgreSQL function
  await supabase.rpc('aggregate_group_scores', { p_stage_group_id: stageGroupId });

  // Option B: Do it in application code for portability
  const { data: matches } = await supabase
    .from("tournament_matches")
    .select("id")
    .eq("stage_group_id", stageGroupId)
    .eq("status", "completed");

  const matchIds = (matches || []).map(m => m.id);

  const { data: results } = await supabase
    .from("match_results")
    .select("team_id, points, kills, placement")
    .in("match_id", matchIds);

  // Aggregate per team
  const teamAggregates = new Map<string, TeamAggregate>();
  for (const r of results || []) {
    const agg = teamAggregates.get(r.team_id) || { points: 0, kills: 0, wwcd: 0, best: 0, matches: 0 };
    agg.points += r.points;
    agg.kills += r.kills;
    if (r.placement === 1) agg.wwcd += 1;
    if (r.points > agg.best) agg.best = r.points;
    agg.matches += 1;
    teamAggregates.set(r.team_id, agg);
  }

  // Update stage_group_teams
  for (const [teamId, agg] of teamAggregates) {
    await supabase
      .from("stage_group_teams")
      .update({
        total_points: agg.points,
        total_kills: agg.kills,
        wwcd_count: agg.wwcd,
        best_match_score: agg.best,
        matches_played: agg.matches,
      })
      .eq("stage_group_id", stageGroupId)
      .eq("team_id", teamId);
  }

  return fetchGroupStandings(supabase, stageGroupId);
}
```

---

#### `determineQualification`

**File:** `lib/qualifier-engine.ts`  
**Auth:** Called from `completeStage` (admin-guarded)  
**Purpose:** Apply tiebreakers and mark teams as qualified/not-qualified

```typescript
export async function determineQualification(
  supabase: SupabaseClient,
  stageGroupId: string,
  qualifyCount: number,
  adminId?: string
): Promise<QualificationResult> {
  // 1. Aggregate scores (ensure fresh data)
  await aggregateGroupScores(supabase, stageGroupId);

  // 2. Fetch all teams in group
  const { data: teams } = await supabase
    .from("stage_group_teams")
    .select(`
      id, team_id, total_points, total_kills, wwcd_count, best_match_score,
      matches_played, is_bye,
      tournament_teams!inner(team_name, is_disqualified)
    `)
    .eq("stage_group_id", stageGroupId)
    .eq("is_bye", false);

  // 3. Apply tiebreaker cascade
  const ranked = applyTieBreakers(teams || []);

  // 4. Flag unresolvable ties at cutoff boundary
  const tiebreakerFlags = detectCutoffTies(ranked, qualifyCount);

  // 5. Mark qualification
  for (let i = 0; i < ranked.length; i++) {
    const isDisqualified = ranked[i].tournament_teams?.is_disqualified;
    const isQualified = !isDisqualified && i < qualifyCount;

    await supabase
      .from("stage_group_teams")
      .update({ is_qualified: isQualified, qualification_rank: i + 1 })
      .eq("id", ranked[i].id);
  }

  // 6. Save qualification snapshot
  await supabase.from("qualification_snapshots").insert({
    stage_id: /* from group's stage */,
    stage_group_id: stageGroupId,
    tournament_id: /* from stage's tournament */,
    qualify_count: qualifyCount,
    snapshot_data: { standings: ranked, cutoff_line: qualifyCount },
    tiebreaker_flags: tiebreakerFlags,
    determined_by: adminId || null,
    determination_method: adminId ? 'manual' : 'auto',
  });

  return { ranked, tiebreakerFlags, qualifiedCount: qualifyCount };
}
```

---

#### `previewAdvancement`

**File:** `app/actions/stage-actions.ts`  
**Auth:** `requirePlatformAdmin()`  
**Purpose:** Show admin exactly which teams will advance before committing

```typescript
export async function previewAdvancement(
  stageId: string,
  tournamentId: string
): Promise<AdvancementPreview> {
  await requirePlatformAdmin();
  const supabase = createServiceClient();

  // Aggregate all groups, apply tiebreakers, return ranked lists
  const { data: groups } = await supabase
    .from("stage_groups")
    .select("id, group_name")
    .eq("stage_id", stageId);

  const { data: stage } = await supabase
    .from("tournament_stages")
    .select("qualify_count")
    .eq("id", stageId)
    .single();

  const preview = [];
  for (const group of groups || []) {
    const standings = await aggregateGroupScores(supabase, group.id);
    const ranked = applyTieBreakers(standings);
    const cutoff = stage?.qualify_count || 4;

    preview.push({
      groupName: group.group_name,
      groupId: group.id,
      standings: ranked,
      cutoff,
      qualifyingTeams: ranked.slice(0, cutoff),
      eliminatedTeams: ranked.slice(cutoff),
      ties: detectCutoffTies(ranked, cutoff),
    });
  }

  return { stageId, preview, totalQualifying: preview.reduce((sum, g) => sum + g.qualifyingTeams.length, 0) };
}
```

---

#### `logAuditEvent`

**File:** `lib/audit-log.ts`  
**Auth:** Service client (internal only)  

```typescript
export async function logAuditEvent(params: {
  actorId: string;
  actorEmail?: string;
  action: string;
  entityType: string;
  entityId: string;
  tournamentId?: string;
  previousState?: Record<string, unknown>;
  newState?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  try {
    const supabase = createServiceClient();
    await supabase.from("audit_logs").insert({
      actor_id: params.actorId,
      actor_email: params.actorEmail,
      action: params.action,
      entity_type: params.entityType,
      entity_id: params.entityId,
      tournament_id: params.tournamentId || null,
      previous_state: params.previousState || null,
      new_state: params.newState || null,
      metadata: params.metadata || null,
    });
  } catch (err) {
    // Never fail the parent operation
    console.error("[AuditLog] Failed to log event:", err);
  }
}
```

---

#### `getAuditLogs`

**File:** `app/actions/stage-actions.ts`  
**Auth:** `requirePlatformAdmin(['superadmin'])`  

```typescript
export async function getAuditLogs(params: {
  tournamentId?: string;
  entityType?: string;
  entityId?: string;
  action?: string;
  page?: number;
  pageSize?: number;
}): Promise<{ logs: AuditLog[]; total: number }> {
  await requirePlatformAdmin(["superadmin"]);
  const supabase = createServiceClient();

  let query = supabase
    .from("audit_logs")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false });

  if (params.tournamentId) query = query.eq("tournament_id", params.tournamentId);
  if (params.entityType) query = query.eq("entity_type", params.entityType);
  if (params.action) query = query.eq("action", params.action);

  const page = params.page || 1;
  const pageSize = params.pageSize || 50;
  query = query.range((page - 1) * pageSize, page * pageSize - 1);

  const { data, count, error } = await query;
  if (error) throw new Error(`Failed to fetch audit logs: ${error.message}`);

  return { logs: data || [], total: count || 0 };
}
```

---

## 3. Pure Functions (lib/qualifier-engine.ts)

### `validateStageTransition`

```typescript
const ALLOWED_TRANSITIONS: Record<StageStatus, StageStatus[]> = {
  pending: ['group_draw'],
  group_draw: ['group_draw', 'ongoing'],  // group_draw → group_draw = redo
  ongoing: ['completed'],
  completed: ['ongoing'],  // reopen (superadmin only, validated separately)
};

export function validateStageTransition(from: StageStatus, to: StageStatus): boolean {
  return ALLOWED_TRANSITIONS[from]?.includes(to) ?? false;
}
```

### `applyTieBreakers`

```typescript
export function applyTieBreakers(teams: StageGroupTeamWithStats[]): StageGroupTeamWithStats[] {
  return [...teams].sort((a, b) => {
    // Disqualified teams always last
    const aDQ = a.tournament_teams?.is_disqualified ?? false;
    const bDQ = b.tournament_teams?.is_disqualified ?? false;
    if (aDQ && !bDQ) return 1;
    if (!aDQ && bDQ) return -1;

    // Level 1: Total Points DESC
    if (a.total_points !== b.total_points) return b.total_points - a.total_points;

    // Level 2: Total Kills DESC
    if (a.total_kills !== b.total_kills) return b.total_kills - a.total_kills;

    // Level 3: WWCD Count DESC
    if (a.wwcd_count !== b.wwcd_count) return b.wwcd_count - a.wwcd_count;

    // Level 4: Best Single Match Score DESC
    if (a.best_match_score !== b.best_match_score) return b.best_match_score - a.best_match_score;

    // Level 5: Unresolvable tie
    return 0;
  });
}
```

### `detectCutoffTies`

```typescript
export function detectCutoffTies(
  ranked: StageGroupTeamWithStats[],
  cutoff: number
): TiebreakerFlag[] {
  if (cutoff <= 0 || cutoff >= ranked.length) return [];

  const lastQualified = ranked[cutoff - 1];
  const firstEliminated = ranked[cutoff];

  if (!lastQualified || !firstEliminated) return [];

  // Check if the team at cutoff boundary has identical stats
  const isTied =
    lastQualified.total_points === firstEliminated.total_points &&
    lastQualified.total_kills === firstEliminated.total_kills &&
    lastQualified.wwcd_count === firstEliminated.wwcd_count &&
    lastQualified.best_match_score === firstEliminated.best_match_score;

  if (isTied) {
    return [{
      type: 'cutoff_tie',
      teamA: lastQualified.team_id,
      teamB: firstEliminated.team_id,
      rank: cutoff,
      message: `Teams at rank ${cutoff} and ${cutoff + 1} have identical stats. Admin decision required.`,
    }];
  }

  return [];
}
```

---

## 4. Validation & Error Codes

| Operation | Validation | Error |
|-----------|-----------|-------|
| Generate groups | Stage must be `pending` or `group_draw` | "Cannot draw groups: stage is {status}" |
| Complete stage | Stage must be `ongoing` | "Cannot complete: stage is not ongoing" |
| Complete stage | Must have ≥ 1 completed match with results | "Cannot complete: no match results found" |
| Reopen stage | Must be `completed`, caller must be superadmin | "Only superadmins can reopen completed stages" |
| Save scores | Match must not belong to a completed stage | "Cannot modify scores: stage is completed" |
| Promote teams | Must have ≥ 1 qualified team | "No teams qualified to promote" |
| Promote teams | Next stage must exist | "No subsequent stage defined" |

---

## 5. Rate Limiting

| Action | Limit | Scope |
|--------|-------|-------|
| Score save | 10 per minute per admin | Per actor_id |
| Group draw generation | 3 per minute per tournament | Per tournament_id |
| Stage status change | 5 per minute per admin | Per actor_id |
| Audit log read | 30 per minute per admin | Per actor_id |
| Public leaderboard | 60 per minute per IP | Per IP |

**Implementation:** Extend existing `rate-limit.ts` with named limiters. Note: in-memory rate limiting resets on Vercel cold starts. For production hardening, consider Vercel KV or Upstash Redis (Phase 14).
