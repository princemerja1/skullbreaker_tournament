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
  }
};

export function getTheme(themeName?: string): ThemeColors {
  const name = (themeName || "red").toLowerCase();
  return themes[name] || themes.red;
}
