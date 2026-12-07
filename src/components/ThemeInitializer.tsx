"use client";

import { useEffect } from "react";
import { getStoredTheme, subscribeDashboardTheme } from "@/lib/theme";

export function ThemeInitializer() {
  useEffect(() => {
    const sync = (theme: "light" | "dark") => {
      document.documentElement.classList.toggle("dark", theme === "dark");
      document.documentElement.setAttribute("data-theme", theme);
    };

    sync(getStoredTheme());
    return subscribeDashboardTheme(sync);
  }, []);

  return null;
}
