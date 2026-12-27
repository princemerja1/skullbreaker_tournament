/**
 * Centralized Tournament Scope Isolation for CHARUSAT SPOURAL'27.
 *
 * Because this rebranded portal shares a Supabase database that contains historical
 * SkullBreaker tournaments, every public, API, overlay, and admin query filters
 * through this module so ONLY the SPOURAL'27 tournament is visible — without
 * modifying or deleting any existing SkullBreaker database rows.
 */

export const SPOURAL_BRAND_SCOPE = "spoural-27";
export const DEFAULT_SPOURAL_TOURNAMENT_NAME = "SPOURAL'27";
export const DEFAULT_SPOURAL_TOURNAMENT_SLUG = "spoural-27";

export interface ScopedTournamentLike {
  id?: string | null;
  name?: string | null;
  slug?: string | null;
  point_system?: any;
}

/**
 * Returns true ONLY if the tournament belongs to SPOURAL'27.
 * Rejects all historical SkullBreaker tournaments (sb-*, the-collapse, the-hunt, etc.).
 */
export function isSpouralTournament(tournament: ScopedTournamentLike | null | undefined): boolean {
  if (!tournament) return false;

  const explicitSlug = process.env.NEXT_PUBLIC_TOURNAMENT_SCOPE_SLUG?.trim().toLowerCase();
  const slug = (tournament.slug || "").trim().toLowerCase();

  if (explicitSlug) {
    return slug === explicitSlug;
  }

  // 1. Explicit metadata tag inside point_system JSONB
  if (tournament.point_system && typeof tournament.point_system === "object") {
    if (tournament.point_system.brand_scope === SPOURAL_BRAND_SCOPE) {
      return true;
    }
  }

  // 2. Canonical SPOURAL'27 slug matches (e.g., "spoural-27", "spoural27", "spoural27-x-charusat")
  if (
    slug === "spoural-27" ||
    slug === "spoural27" ||
    slug === "spoural-2027" ||
    slug === "spoural27-x-charusat" ||
    slug.startsWith("spoural-27-") ||
    slug.startsWith("spoural27-")
  ) {
    return true;
  }

  // 3. Canonical SPOURAL'27 name match (e.g., "SPOURAL'27", "Spoural27 x Charusat", "SPOURAL 2027")
  const normalizedName = (tournament.name || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  if (normalizedName.includes("spoural27") || normalizedName.includes("spoural2027")) {
    return true;
  }

  return false;
}

/**
 * Filters a list of tournaments down to ONLY the SPOURAL'27 tournament (at most 1).
 */
export function filterSpouralTournaments<T extends ScopedTournamentLike>(
  tournaments: T[] | null | undefined
): T[] {
  if (!tournaments || tournaments.length === 0) return [];
  const matched = tournaments.filter((t) => isSpouralTournament(t));
  // Enforce single-tournament visibility (SPOURAL'27 only)
  return matched.slice(0, 1);
}
