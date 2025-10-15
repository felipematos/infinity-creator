"use client";

import { useEffect, useState } from "react";
import { useUserSettingStore } from "@/hooks/stores/user-setting";

export type Theme = "light" | "dark";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);

  // Get theme from user settings store (persistent)
  const storedTheme = useUserSettingStore((state) =>
    state.getSetting("theme") as Theme | undefined
  );

  useEffect(() => {
    setMounted(true);

    // Apply theme on mount and when it changes
    const theme = storedTheme || "dark"; // Default to dark

    // Apply theme class to html element
    const root = document.documentElement;
    root.classList.remove("light", "dark");
    root.classList.add(theme);
  }, [storedTheme]);

  // Prevent flash of unstyled content
  if (!mounted) {
    return <>{children}</>;
  }

  return <>{children}</>;
}
