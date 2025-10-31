"use client"

import React, { useState } from 'react';
import { Key, Eye, EyeOff } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/shadcn-ui/card";
import { Input } from "@/components/ui/shadcn-ui/input";
import { Label } from "@/components/ui/shadcn-ui/label";
import { Switch } from "@/components/ui/shadcn-ui/switch";
import { Button } from "@/components/ui/shadcn-ui/button";
import { Badge } from "@/components/ui/shadcn-ui/badge";
import { useProviderSettings } from '@/hooks/useProviderSettings';
import { ProviderName } from '@/types/providers';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { ModelPlatformSync } from './model-platform-sync';

interface ProviderSettingsProps {
  className?: string;
}

export function ProviderSettings({ className }: ProviderSettingsProps) {
  const { t } = useTranslation();
  const {
    providersConfig,
    setApiKey,
    toggleProvider,
    getProviderModels,
  } = useProviderSettings();

  const [visibleKeys, setVisibleKeys] = useState<Record<ProviderName, boolean>>({} as any);
  const [pendingApiKeys, setPendingApiKeys] = useState<Record<ProviderName, string>>({} as any);

  const toggleKeyVisibility = (provider: ProviderName) => {
    setVisibleKeys(prev => ({
      ...prev,
      [provider]: !prev[provider],
    }));
  };

  const handleApiKeyChange = (provider: ProviderName, value: string) => {
    // Store in pending state, don't save immediately
    setPendingApiKeys(prev => ({
      ...prev,
      [provider]: value,
    }));
  };

  const handleSaveApiKey = (provider: ProviderName) => {
    const apiKey = pendingApiKeys[provider] || '';
    setApiKey(provider, apiKey);
    toast.success(t('components:provider-settings.apiKeySaved', { provider: providersConfig[provider].displayName }));
  };

  const handleProviderToggle = (provider: ProviderName, enabled: boolean) => {
    toggleProvider(provider, enabled);
    toast.success(`${providersConfig[provider].displayName} ${enabled ? 'enabled' : 'disabled'}`);
  };

  const providers = Object.keys(providersConfig) as ProviderName[];

  return (
    <div className={className}>
      <div className="space-y-4">
        <div>
          <h3 className="text-lg font-semibold mb-2">{t('components:provider-settings.title')}</h3>
          <p className="text-sm text-muted-foreground">
            {t('components:provider-settings.description')}
          </p>
        </div>

        <div className="space-y-3">
          {providers.map((provider) => {
            const config = providersConfig[provider];
            const { imageModels, videoModels } = getProviderModels(provider);

            return (
              <Card key={provider}>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3 flex-1">
                      <Switch
                        checked={config.enabled}
                        onCheckedChange={(checked) => handleProviderToggle(provider, checked)}
                      />
                      <div className="flex-1">
                        <CardTitle className="text-base">{config.displayName}</CardTitle>
                        <CardDescription className="text-xs mt-1">
                          {imageModels.length + videoModels.length} {t('components:provider-settings.modelsAvailable')}
                        </CardDescription>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {config.enabled && (
                        <>
                          <Badge variant="secondary" className="text-xs">
                            {imageModels.length} {t('components:provider-settings.image')}
                          </Badge>
                          <Badge variant="secondary" className="text-xs">
                            {videoModels.length} {t('components:provider-settings.video')}
                          </Badge>
                        </>
                      )}
                    </div>
                  </div>
                </CardHeader>

                {config.enabled && (
                  <CardContent className="space-y-4">
                    {/* API Key Input */}
                    <div className="space-y-2">
                      <Label htmlFor={`${provider}-key`} className="text-sm font-medium">
                        {t('components:provider-settings.apiKey')}
                      </Label>
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <Key className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input
                            id={`${provider}-key`}
                            type={visibleKeys[provider] ? "text" : "password"}
                            value={pendingApiKeys[provider] ?? config.apiKey}
                            onChange={(e) => handleApiKeyChange(provider, e.target.value)}
                            placeholder={t('components:provider-settings.apiKeyPlaceholder', { provider: config.displayName })}
                            className="pl-10 pr-10"
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="absolute right-1 top-1/2 transform -translate-y-1/2 h-7 w-7"
                            onClick={() => toggleKeyVisibility(provider)}
                          >
                            {visibleKeys[provider] ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </Button>
                        </div>
                        <Button
                          onClick={() => handleSaveApiKey(provider)}
                          disabled={!pendingApiKeys[provider] && !config.apiKey}
                          size="default"
                        >
                          {t('components:provider-settings.save')}
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                )}
              </Card>
            );
          })}
        </div>

        {/* Platform Model Sync */}
        <div className="mt-6">
          <ModelPlatformSync />
        </div>
      </div>
    </div>
  );
}
