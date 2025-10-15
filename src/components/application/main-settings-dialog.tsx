"use client"

import * as React from "react"
import {
  Settings,
  Key,
  Info,
  Globe,
  Palette,
  Layers,
} from "lucide-react"
import { useTranslation } from 'react-i18next'

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/shadcn-ui/breadcrumb"
import { Button } from "@/components/ui/shadcn-ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/shadcn-ui/dialog"
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
} from "@/components/ui/shadcn-ui/sidebar"
import { ProviderSettings } from "./provider-settings"
import { LanguageSettings } from "./language-settings"
import { ThemeSettings } from "./theme-settings"
import { ModelSettings } from "./model-settings"

interface MainSettingsDialogProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  defaultCategory?: string;
  initialExpandedModelId?: string;
}

export function MainSettingsDialog({ open, onOpenChange, defaultCategory, initialExpandedModelId }: MainSettingsDialogProps) {
  const { t } = useTranslation();
  const [internalOpen, setInternalOpen] = React.useState(false)

  const settingsCategories = React.useMemo(() => [
    { name: t('components:settings-dialog.apiProviders'), icon: Key, component: "providers" },
    { name: t('components:settings-dialog.models'), icon: Layers, component: "models" },
    { name: "Theme", icon: Palette, component: "theme" },
    { name: t('components:settings-dialog.language'), icon: Globe, component: "language" },
    { name: t('components:settings-dialog.about'), icon: Info, component: "about" },
  ], [t]);

  const [selectedCategory, setSelectedCategory] = React.useState(
    defaultCategory || settingsCategories[0]?.name
  )

  // Auto-switch to Models tab if initialExpandedModelId is provided
  React.useEffect(() => {
    if (initialExpandedModelId) {
      setSelectedCategory(t('components:settings-dialog.models'))
    }
  }, [initialExpandedModelId, t])

  // Use controlled or uncontrolled state
  const isControlled = open !== undefined && onOpenChange !== undefined
  const dialogOpen = isControlled ? open : internalOpen
  const setDialogOpen = isControlled ? onOpenChange : setInternalOpen

  const renderContent = () => {
    const apiProvidersLabel = t('components:settings-dialog.apiProviders');
    const modelsLabel = t('components:settings-dialog.models');
    const themeLabel = "Theme";
    const languageLabel = t('components:settings-dialog.language');
    const aboutLabel = t('components:settings-dialog.about');

    if (selectedCategory === apiProvidersLabel) {
      return <ProviderSettings />
    } else if (selectedCategory === modelsLabel) {
      return <ModelSettings initialExpandedModelId={initialExpandedModelId} />
    } else if (selectedCategory === themeLabel) {
      return <ThemeSettings />
    } else if (selectedCategory === languageLabel) {
      return <LanguageSettings />
    } else if (selectedCategory === aboutLabel) {
      return (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold">{t('components:settings-dialog.about')}</h3>
          <p className="text-sm text-muted-foreground">
            {t('components:settings-dialog.aboutDescription')}
          </p>
          <p className="text-sm text-muted-foreground">
            {t('components:settings-dialog.builtWith')}
          </p>
        </div>
      )
    }
    return <div>Select a category</div>
  }

  return (
    <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
      {/* Only show trigger button when in uncontrolled mode */}
      {!isControlled && (
        <DialogTrigger asChild>
          <Button variant="outline" className="w-full justify-start" size="sm">
            <Settings className="h-4 w-4 mr-2" />
            {t('components:settings-dialog.title')}
          </Button>
        </DialogTrigger>
      )}
      {isControlled && (
        <DialogTrigger asChild>
          <Button variant="ghost" size="icon">
            <Settings className="h-4 w-4 cursor-pointer" />
          </Button>
        </DialogTrigger>
      )}
      <DialogContent className="overflow-hidden p-0 md:max-h-[600px] md:max-w-[800px] lg:max-w-[900px]">
        <DialogTitle className="sr-only">{t('components:settings-dialog.title')}</DialogTitle>
        <DialogDescription className="sr-only">
          {t('components:settings-dialog.description')}
        </DialogDescription>
        <SidebarProvider className="items-start">
          <Sidebar collapsible="none" className="hidden md:flex">
            <SidebarContent>
              <SidebarGroup>
                <SidebarGroupContent>
                  <SidebarMenu>
                    {settingsCategories.map((category) => (
                      <SidebarMenuItem key={category.name}>
                        <SidebarMenuButton
                          onClick={() => setSelectedCategory(category.name)}
                          isActive={selectedCategory === category.name}
                          className="cursor-pointer"
                        >
                          <category.icon />
                          <span>{category.name}</span>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    ))}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            </SidebarContent>
          </Sidebar>
          <main className="flex h-[600px] flex-1 flex-col overflow-hidden">
            <header className="flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear">
              <div className="flex items-center gap-2 px-4">
                <Breadcrumb>
                  <BreadcrumbList>
                    <BreadcrumbItem className="hidden md:block">
                      <BreadcrumbLink>{t('components:settings-dialog.title')}</BreadcrumbLink>
                    </BreadcrumbItem>
                    <BreadcrumbSeparator className="hidden md:block" />
                    <BreadcrumbItem>
                      <BreadcrumbPage>{selectedCategory}</BreadcrumbPage>
                    </BreadcrumbItem>
                  </BreadcrumbList>
                </Breadcrumb>
              </div>
            </header>

            {/* Mobile category selector */}
            <div className="md:hidden px-4 pb-4">
              <div className="flex flex-wrap gap-2">
                {settingsCategories.map((category) => (
                  <Button
                    key={category.name}
                    variant={selectedCategory === category.name ? "default" : "outline"}
                    size="sm"
                    onClick={() => setSelectedCategory(category.name)}
                    className="gap-2"
                  >
                    <category.icon className="h-4 w-4" />
                    {category.name}
                  </Button>
                ))}
              </div>
            </div>

            <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-4 pt-0">
              {renderContent()}
            </div>
          </main>
        </SidebarProvider>
      </DialogContent>
    </Dialog>
  )
}
