"use client"

import * as React from "react"
import { Moon, Sun } from "lucide-react"
import { useTranslation } from 'react-i18next'
import { Label } from "@/components/ui/shadcn-ui/label"
import { Button } from "@/components/ui/shadcn-ui/button"
import { useUserSettingStore } from "@/hooks/stores/user-setting"

export type Theme = "light" | "dark"

export function ThemeSettings() {
  const { t } = useTranslation()

  // Get current theme from store
  const currentTheme = useUserSettingStore((state) =>
    (state.getSetting("theme") as Theme) || "dark"
  )

  const handleThemeChange = (theme: Theme) => {
    // Save to persistent storage
    useUserSettingStore.getState().setSetting("theme", theme, { persistent: true })

    // Apply theme immediately
    const root = document.documentElement
    root.classList.remove("light", "dark")
    root.classList.add(theme)
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-2">Theme</h3>
        <p className="text-sm text-muted-foreground mb-4">
          Choose your preferred theme for the application
        </p>
      </div>

      <div className="space-y-4">
        <div className="flex flex-col gap-3">
          <Label className="text-base font-medium">Select Theme</Label>

          <div className="grid grid-cols-2 gap-3">
            <Button
              variant={currentTheme === "light" ? "default" : "outline"}
              className="h-auto flex-col gap-2 py-4"
              onClick={() => handleThemeChange("light")}
            >
              <Sun className="h-6 w-6" />
              <span>Light</span>
            </Button>

            <Button
              variant={currentTheme === "dark" ? "default" : "outline"}
              className="h-auto flex-col gap-2 py-4"
              onClick={() => handleThemeChange("dark")}
            >
              <Moon className="h-6 w-6" />
              <span>Dark</span>
            </Button>
          </div>
        </div>

        <div className="rounded-lg border p-4">
          <div className="flex items-center justify-between mb-2">
            <Label className="font-medium">Current Theme</Label>
            <span className="text-sm text-muted-foreground capitalize">{currentTheme}</span>
          </div>
          <p className="text-xs text-muted-foreground">
            {currentTheme === "light"
              ? "A bright interface optimized for well-lit environments"
              : "A dark interface that reduces eye strain in low-light conditions"}
          </p>
        </div>
      </div>
    </div>
  )
}
