import { describe, it, expect } from "vitest";
import { branding, getBranding } from "@/config/branding";

describe("Universal Branding Configuration", () => {
  it("provides complete default CHARUSAT SPOURAL branding and dual-logo parameters", () => {
    expect(branding.appName).toContain("CHARUSAT");
    expect(branding.shortName).toBe("SPOURAL");
    expect(branding.universityName).toBe("CHARUSAT");
    expect(branding.eventName).toBe("SPOURAL");
    expect(branding.description).toBeDefined();
    expect(branding.organization.name).toContain("CHARUSAT");
    expect(branding.urls.appUrl).toBeDefined();
    expect(branding.theme.primaryColor).toBeDefined();
    expect(branding.assets.logoUrl).toBe("/logos/charusat-logo.svg");
    expect(branding.assets.eventLogoUrl).toBe("/logos/spoural-logo.svg");
    expect(branding.assets.logoSquareUrl).toBe("/logos/spoural-icon.svg");
  });

  it("allows tenant runtime overrides without mutating default branding", () => {
    const customBranding = getBranding({
      appName: "Vanguard Championship Series",
      shortName: "VCS",
      organization: {
        name: "Vanguard Gaming Inc",
        website: "https://vanguard.gg",
        supportEmail: "contact@vanguard.gg",
      },
    });

    expect(customBranding.appName).toBe("Vanguard Championship Series");
    expect(customBranding.shortName).toBe("VCS");
    expect(customBranding.organization.name).toBe("Vanguard Gaming Inc");
    expect(customBranding.organization.supportEmail).toBe("contact@vanguard.gg");

    // Defaults remain intact
    expect(branding.appName).not.toBe("Vanguard Championship Series");
  });

  it("correctly preserves nested defaults when partial overrides are passed", () => {
    const partial = getBranding({
      theme: {
        primaryColor: "#3b82f6",
        accentColor: "#60a5fa",
        backgroundColor: "#000000",
        surfaceColor: "#111111",
        fontFamily: "sans-serif",
      },
    });

    expect(partial.theme.primaryColor).toBe("#3b82f6");
    expect(partial.urls.appUrl).toBe(branding.urls.appUrl);
    expect(partial.assets.logoUrl).toBe(branding.assets.logoUrl);
  });
});

