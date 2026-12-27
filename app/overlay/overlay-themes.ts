export interface ThemeColors {
  primary: string;
  accent: string;
  glow: string;
  glowLight: string;
  bgRadial: string;
  bgOpacity: string;
  inGameHeader: string;
}

export const themes: Record<string, ThemeColors> = {
  charusat: {
    primary: "#0066b3",
    accent: "#38bdf8",
    glow: "rgba(0, 102, 179, 0.5)",
    glowLight: "rgba(0, 102, 179, 0.12)",
    bgRadial: "rgba(0, 102, 179, 0.25)",
    bgOpacity: "rgba(0, 102, 179, 0.2)",
    inGameHeader: "rgba(0, 102, 179, 0.9)",
  },
  red: {
    primary: "#E60028",
    accent: "#ff3355",
    glow: "rgba(230, 0, 40, 0.5)",
    glowLight: "rgba(230, 0, 40, 0.1)",
    bgRadial: "rgba(230, 0, 40, 0.25)",
    bgOpacity: "rgba(230, 0, 40, 0.2)",
    inGameHeader: "rgba(230, 0, 40, 0.9)",
  },
  blue: {
    primary: "#0066FF",
    accent: "#3385ff",
    glow: "rgba(0, 102, 255, 0.5)",
    glowLight: "rgba(0, 102, 255, 0.1)",
    bgRadial: "rgba(0, 102, 255, 0.25)",
    bgOpacity: "rgba(0, 102, 255, 0.2)",
    inGameHeader: "rgba(0, 102, 255, 0.9)",
  },
  gold: {
    primary: "#FFB300",
    accent: "#ffc233",
    glow: "rgba(255, 179, 0, 0.5)",
    glowLight: "rgba(255, 179, 0, 0.1)",
    bgRadial: "rgba(255, 179, 0, 0.25)",
    bgOpacity: "rgba(255, 179, 0, 0.2)",
    inGameHeader: "rgba(255, 179, 0, 0.9)",
  },
  green: {
    primary: "#10B981",
    accent: "#34d399",
    glow: "rgba(16, 185, 129, 0.5)",
    glowLight: "rgba(16, 185, 129, 0.1)",
    bgRadial: "rgba(16, 185, 129, 0.25)",
    bgOpacity: "rgba(16, 185, 129, 0.2)",
    inGameHeader: "rgba(16, 185, 129, 0.9)",
  },
  purple: {
    primary: "#8B5CF6",
    accent: "#a78bfa",
    glow: "rgba(139, 92, 246, 0.5)",
    glowLight: "rgba(139, 92, 246, 0.1)",
    bgRadial: "rgba(139, 92, 246, 0.25)",
    bgOpacity: "rgba(139, 92, 246, 0.2)",
    inGameHeader: "rgba(139, 92, 246, 0.9)",
  },
  orange: {
    primary: "#F97316",
    accent: "#fb923c",
    glow: "rgba(249, 115, 22, 0.5)",
    glowLight: "rgba(249, 115, 22, 0.1)",
    bgRadial: "rgba(249, 115, 22, 0.25)",
    bgOpacity: "rgba(249, 115, 22, 0.2)",
    inGameHeader: "rgba(249, 115, 22, 0.9)",
  },
  pink: {
    primary: "#EC4899",
    accent: "#f472b6",
    glow: "rgba(236, 72, 153, 0.5)",
    glowLight: "rgba(236, 72, 153, 0.1)",
    bgRadial: "rgba(236, 72, 153, 0.25)",
    bgOpacity: "rgba(236, 72, 153, 0.2)",
    inGameHeader: "rgba(236, 72, 153, 0.9)",
  },
  cyan: {
    primary: "#06B6D4",
    accent: "#22d3ee",
    glow: "rgba(6, 182, 212, 0.5)",
    glowLight: "rgba(6, 182, 212, 0.1)",
    bgRadial: "rgba(6, 182, 212, 0.25)",
    bgOpacity: "rgba(6, 182, 212, 0.2)",
    inGameHeader: "rgba(6, 182, 212, 0.9)",
  },
  lime: {
    primary: "#84CC16",
    accent: "#a3e635",
    glow: "rgba(132, 204, 22, 0.5)",
    glowLight: "rgba(132, 204, 22, 0.1)",
    bgRadial: "rgba(132, 204, 22, 0.25)",
    bgOpacity: "rgba(132, 204, 22, 0.2)",
    inGameHeader: "rgba(132, 204, 22, 0.9)",
  },
  silver: {
    primary: "#94A3B8",
    accent: "#cbd5e1",
    glow: "rgba(148, 163, 184, 0.5)",
    glowLight: "rgba(148, 163, 184, 0.1)",
    bgRadial: "rgba(148, 163, 184, 0.25)",
    bgOpacity: "rgba(148, 163, 184, 0.2)",
    inGameHeader: "rgba(148, 163, 184, 0.9)",
  }
};

export function generateOrgTheme(primaryHex?: string, accentHex?: string): ThemeColors {
  const primary = primaryHex || "#ef4444";
  const accent = accentHex || "#f97316";

  // Convert hex to rgb for opacity variants
  let r = 239, g = 68, b = 68;
  if (primary.startsWith("#") && primary.length === 7) {
    r = parseInt(primary.slice(1, 3), 16);
    g = parseInt(primary.slice(3, 5), 16);
    b = parseInt(primary.slice(5, 7), 16);
  }

  return {
    primary,
    accent,
    glow: `rgba(${r}, ${g}, ${b}, 0.5)`,
    glowLight: `rgba(${r}, ${g}, ${b}, 0.1)`,
    bgRadial: `rgba(${r}, ${g}, ${b}, 0.25)`,
    bgOpacity: `rgba(${r}, ${g}, ${b}, 0.2)`,
    inGameHeader: `rgba(${r}, ${g}, ${b}, 0.9)`,
  };
}

export function getTheme(themeName?: string): ThemeColors {
  if (themeName && themeName.startsWith("#")) {
    return generateOrgTheme(themeName);
  }
  const name = (themeName || "red").toLowerCase();
  return themes[name] || themes.red;
}
