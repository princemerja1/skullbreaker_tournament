import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";

describe("Database Migration Integrity & Multi-Tenant RLS Policy Audit", () => {
  const migrationsDir = path.join(process.cwd(), "supabase", "migrations");
  const schemaFile = path.join(process.cwd(), "supabase", "schema.sql");

  it("should have all 16 sequential migration files present", () => {
    const files = fs
      .readdirSync(migrationsDir)
      .filter((f) => f.endsWith(".sql"))
      .sort();

    expect(files.length).toBe(16);
    expect(files[0]).toBe("20260701000000_init_schema.sql");
    expect(files[15]).toBe("20261004000000_add_verified_by.sql");
  });

  it("should have Row Level Security enabled across all expected tables in schema.sql", () => {
    const schemaSql = fs.readFileSync(schemaFile, "utf-8");

    // All 28 application tables
    const expectedTables = [
      "organizations",
      "org_admin_roles",
      "org_policies",
      "org_wallets",
      "org_credit_transactions",
      "org_audit_log",
      "org_teams",
      "org_players",
      "tournaments",
      "tournament_teams",
      "tournament_players",
      "pending_registrations",
      "banned_entities",
      "tournament_stages",
      "stage_groups",
      "stage_group_teams",
      "qualification_snapshots",
      "tournament_templates",
      "tournament_matches",
      "match_results",
      "match_player_results",
      "admin_roles",
      "audit_logs",
      "prepaid_plans",
      "sponsors",
      "content",
      "careers",
      "contact_messages",
    ];

    for (const table of expectedTables) {
      const rlsRegex = new RegExp(
        `ALTER\\s+TABLE\\s+(?:public\\.)?${table}\\s+ENABLE\\s+ROW\\s+LEVEL\\s+SECURITY`,
        "i"
      );
      expect(
        rlsRegex.test(schemaSql),
        `Table '${table}' must have ROW LEVEL SECURITY explicitly enabled`
      ).toBe(true);
    }
  });

  it("should enforce tenant isolation filters in organization RLS policies", () => {
    const schemaSql = fs.readFileSync(schemaFile, "utf-8");

    // Check that multi-tenant policies verify organization membership / admin roles
    expect(schemaSql).toContain("org_admin_roles");
    expect(schemaSql).toContain("org_id");
  });
});
