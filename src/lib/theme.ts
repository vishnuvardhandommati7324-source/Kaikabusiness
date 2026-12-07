export type DashboardTheme = "light" | "dark";

const THEME_STORAGE_KEY = "kaika_dashboard_theme";
const THEME_EVENT_NAME = "kaika-theme-change";

export function getStoredTheme(): DashboardTheme {
  if (typeof window === "undefined") return "light";
  const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
  return saved === "dark" ? "dark" : "light";
}

export function applyDashboardTheme(theme: DashboardTheme): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  document.documentElement.classList.toggle("dark", theme === "dark");
  document.documentElement.setAttribute("data-theme", theme);
  window.dispatchEvent(new CustomEvent(THEME_EVENT_NAME, { detail: theme }));
}

export function subscribeDashboardTheme(
  onChange: (theme: DashboardTheme) => void
): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = (e: Event) => {
    const custom = e as CustomEvent<DashboardTheme>;
    if (custom.detail === "dark" || custom.detail === "light") {
      onChange(custom.detail);
    }
  };
  window.addEventListener(THEME_EVENT_NAME, handler);
  return () => window.removeEventListener(THEME_EVENT_NAME, handler);
}
