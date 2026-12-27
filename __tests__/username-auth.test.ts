import { describe, it, expect } from "vitest";
import {
  USERNAME_AUTH_DOMAIN,
  validateUsername,
  usernameToAuthEmail,
  formatAccountHandle,
} from "@/lib/username-auth";

describe("Username & Password Authentication Helpers", () => {
  it("validates clean usernames and rejects invalid characters or lengths", () => {
    expect(validateUsername("23ce001")).toBeNull();
    expect(validateUsername("gamer_tag.01")).toBeNull();
    expect(validateUsername("admin@example.com")).toBeNull();
    expect(validateUsername("ab")).toContain("between 3 and 30");
    expect(validateUsername("bad space")).toContain("only contain");
    expect(validateUsername("")).toBe("Username is required.");
  });

  it("maps usernames deterministically to internal auth emails while preserving legacy emails", () => {
    expect(usernameToAuthEmail("23CE001")).toBe(`23ce001@${USERNAME_AUTH_DOMAIN}`);
    expect(usernameToAuthEmail("  player_one  ")).toBe(`player_one@${USERNAME_AUTH_DOMAIN}`);
    expect(usernameToAuthEmail("Admin@Domain.com")).toBe("admin@domain.com");
  });

  it("formats account handles cleanly without exposing synthetic auth domain", () => {
    expect(formatAccountHandle(`23ce001@${USERNAME_AUTH_DOMAIN}`, { username: "23CE001" })).toBe("@23CE001");
    expect(formatAccountHandle(`player1@${USERNAME_AUTH_DOMAIN}`, null)).toBe("@player1");
    expect(formatAccountHandle("captain@gmail.com", null)).toBe("captain@gmail.com");
  });
});
