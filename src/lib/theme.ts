export type ProjectTheme = "neutral" | "green" | "blue" | "dark";

export type ThemeTokens = {
  label: string;
  isDark: boolean;
  pageBg: string;
  surfaceBg: string;
  surfaceBorder: string;
  textPrimary: string;
  textMuted: string;
  accentBg: string;
  accentBgHover: string;
  accentText: string;
  tabActiveBorder: string;
  tabActiveText: string;
  kanbanAddHover: string;
  swatch: string;
};

export const THEMES: Record<ProjectTheme, ThemeTokens> = {
  neutral: {
    label: "Default",
    isDark: false,
    pageBg: "bg-neutral-50",
    surfaceBg: "bg-white",
    surfaceBorder: "border-neutral-200",
    textPrimary: "text-neutral-900",
    textMuted: "text-neutral-500",
    accentBg: "bg-neutral-900",
    accentBgHover: "hover:bg-neutral-700",
    accentText: "text-white",
    tabActiveBorder: "border-neutral-900",
    tabActiveText: "text-neutral-900",
    kanbanAddHover: "hover:bg-neutral-200/60",
    swatch: "bg-neutral-800",
  },
  green: {
    label: "Green",
    isDark: false,
    pageBg: "bg-emerald-50/40",
    surfaceBg: "bg-white",
    surfaceBorder: "border-emerald-100",
    textPrimary: "text-neutral-900",
    textMuted: "text-neutral-500",
    accentBg: "bg-emerald-600",
    accentBgHover: "hover:bg-emerald-700",
    accentText: "text-white",
    tabActiveBorder: "border-emerald-600",
    tabActiveText: "text-emerald-700",
    kanbanAddHover: "hover:bg-emerald-100/60",
    swatch: "bg-emerald-600",
  },
  blue: {
    label: "Blue",
    isDark: false,
    pageBg: "bg-blue-50/40",
    surfaceBg: "bg-white",
    surfaceBorder: "border-blue-100",
    textPrimary: "text-neutral-900",
    textMuted: "text-neutral-500",
    accentBg: "bg-blue-600",
    accentBgHover: "hover:bg-blue-700",
    accentText: "text-white",
    tabActiveBorder: "border-blue-600",
    tabActiveText: "text-blue-700",
    kanbanAddHover: "hover:bg-blue-100/60",
    swatch: "bg-blue-600",
  },
  dark: {
    label: "Dark",
    isDark: true,
    pageBg: "bg-neutral-950",
    surfaceBg: "bg-neutral-900",
    surfaceBorder: "border-neutral-800",
    textPrimary: "text-neutral-100",
    textMuted: "text-neutral-400",
    accentBg: "bg-teal-500",
    accentBgHover: "hover:bg-teal-400",
    accentText: "text-neutral-950",
    tabActiveBorder: "border-teal-400",
    tabActiveText: "text-teal-400",
    kanbanAddHover: "hover:bg-neutral-800",
    swatch: "bg-neutral-800",
  },
};

export function getTheme(theme: string | null | undefined): ThemeTokens {
  return THEMES[(theme as ProjectTheme) ?? "neutral"] ?? THEMES.neutral;
}
