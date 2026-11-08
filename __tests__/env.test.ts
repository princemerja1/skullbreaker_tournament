import { describe, it, expect } from "vitest";
import { validateEnv } from "@/lib/env";

describe("Environment Validation Module", () => {
  it("validates valid environment configuration successfully", () => {
    const valid = validateEnv({
      NEXT_PUBLIC_APP_URL: "https://example.com",
      NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key-12345",
      SUPABASE_SERVICE_ROLE_KEY: "service-key-12345",
    });

    expect(valid.valid).toBe(true);
    expect(valid.errors).toHaveLength(0);
  });

  it("identifies invalid URL in NEXT_PUBLIC_APP_URL", () => {
    const invalid = validateEnv({
      NEXT_PUBLIC_APP_URL: "not-a-valid-url",
      NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key-12345",
      SUPABASE_SERVICE_ROLE_KEY: "service-key-12345",
    });

    expect(invalid.valid).toBe(false);
    expect(invalid.errors.some((e) => e.includes("NEXT_PUBLIC_APP_URL"))).toBe(true);
  });

  it("tolerates missing optional external API keys without failing validation", () => {
    const withoutOptional = validateEnv({
      NEXT_PUBLIC_APP_URL: "http://localhost:3000",
      NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key-123",
      SUPABASE_SERVICE_ROLE_KEY: "service-key-123",
    });

    expect(withoutOptional.valid).toBe(true);
  });
});

