import { describe, it, expect } from "vitest";
import {
  SPOURAL_BRAND_SCOPE,
  isSpouralTournament,
  filterSpouralTournaments,
} from "@/lib/tournament-scope";

describe("SPOURAL'27 Tournament Scope Isolation", () => {
  it("accepts tournaments tagged with brand_scope or canonical SPOURAL'27 slug/name", () => {
    expect(isSpouralTournament({ slug: "spoural-27", name: "SPOURAL'27" })).toBe(true);
    expect(isSpouralTournament({ slug: "spoural27", name: "Spoural 27" })).toBe(true);
    expect(
      isSpouralTournament({
        slug: "custom-slug",
        name: "CHARUSAT Championship",
        point_system: { brand_scope: SPOURAL_BRAND_SCOPE },
      })
    ).toBe(true);
  });

  it("rejects all historical SkullBreaker tournaments", () => {
    expect(isSpouralTournament({ slug: "sb-horizon", name: "The Horizon" })).toBe(false);
    expect(isSpouralTournament({ slug: "sb-charge", name: "The Charge" })).toBe(false);
    expect(isSpouralTournament({ slug: "the-collapse-mufreqwq", name: "The Collapse" })).toBe(false);
    expect(isSpouralTournament({ slug: "the-hunt-admin", name: "The Hunt" })).toBe(false);
    expect(isSpouralTournament(null)).toBe(false);
  });

  it("filters a list down to at most one SPOURAL'27 tournament", () => {
    const list = [
      { id: "1", slug: "sb-horizon", name: "The Horizon" },
      { id: "2", slug: "spoural-27", name: "SPOURAL'27" },
      { id: "3", slug: "spoural27-backup", name: "SPOURAL'27 Backup" },
      { id: "4", slug: "the-grind", name: "The Grind" },
    ];
    const filtered = filterSpouralTournaments(list);
    expect(filtered).toHaveLength(1);
    expect(filtered[0].id).toBe("2");
  });
});
