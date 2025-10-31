"use client"

import React, { useState, useEffect } from 'react';
import { RefreshCw, Download, AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/shadcn-ui/card";
import { Button } from "@/components/ui/shadcn-ui/button";
import { Badge } from "@/components/ui/shadcn-ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/shadcn-ui/alert";
import { getModelSyncService } from '@/lib/ai-model-setting/modelSyncService';
import { refreshModelRegistry } from '@/lib/ai-model-setting/modelSetting';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { useUserSettingStore } from '@/hooks/stores/user-setting';

interface ModelPlatformSyncProps {
  className?: string;
}

export function ModelPlatformSync({ className }: ModelPlatformSyncProps) {
  const { t } = useTranslation();
  const [syncStatus, setSyncStatus] = useState({
    hasCachedModels: false,
    cachedCount: 0,
    lastSync: null as number | null,
    needsSync: false,
  });
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [syncSuccess, setSyncSuccess] = useState<string | null>(null);

  // Get FAL API key from user settings
  const falApiKey = useUserSettingStore((state) => state.getSetting('falApiKey') as string);

  // Load sync status on mount
  useEffect(() => {
    updateSyncStatus();
  }, []);

  const updateSyncStatus = () => {
    try {
      const syncService = getModelSyncService();
      const status = syncService.getSyncStatus();
      setSyncStatus(status);
    } catch (error) {
      console.error('Failed to get sync status:', error);
    }
  };

  const handleSync = async () => {
    if (isSyncing) return;

    setIsSyncing(true);
    setSyncError(null);
    setSyncSuccess(null);

    try {
      const syncService = getModelSyncService(falApiKey);
      const result = await syncService.syncModels(true);

      if (result.success) {
        setSyncSuccess(
          t('components:model-platform-sync.syncSuccess', {
            count: result.modelsCount,
            defaultValue: `Successfully synced ${result.modelsCount} models from Fal Platform API`,
          })
        );
        toast.success(`Synced ${result.modelsCount} models`);

        // Refresh model registry cache
        refreshModelRegistry();

        // Update status
        updateSyncStatus();
      } else {
        const errorMsg = result.error || t('components:model-platform-sync.syncFailed', {
          defaultValue: 'Failed to sync models from Platform API',
        });
        setSyncError(errorMsg);
        toast.error(errorMsg);
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error occurred';
      setSyncError(errorMsg);
      toast.error(`Sync failed: ${errorMsg}`);
      console.error('Sync error:', error);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleClearCache = () => {
    try {
      const syncService = getModelSyncService();
      syncService.clearCache();
      refreshModelRegistry();
      updateSyncStatus();
      toast.success(t('components:model-platform-sync.cacheCleared', {
        defaultValue: 'Model cache cleared',
      }));
      setSyncSuccess(null);
      setSyncError(null);
    } catch (error) {
      toast.error('Failed to clear cache');
      console.error('Clear cache error:', error);
    }
  };

  const formatLastSync = (timestamp: number | null) => {
    if (!timestamp) return t('components:model-platform-sync.never', { defaultValue: 'Never' });

    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return t('components:model-platform-sync.justNow', { defaultValue: 'Just now' });
    if (diffMins < 60) return t('components:model-platform-sync.minutesAgo', { count: diffMins, defaultValue: `${diffMins} minutes ago` });
    if (diffHours < 24) return t('components:model-platform-sync.hoursAgo', { count: diffHours, defaultValue: `${diffHours} hours ago` });
    return t('components:model-platform-sync.daysAgo', { count: diffDays, defaultValue: `${diffDays} days ago` });
  };

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <CardTitle className="text-base flex items-center gap-2">
              <Download className="h-4 w-4" />
              {t('components:model-platform-sync.title', { defaultValue: 'Fal Platform Model Sync' })}
              <Badge variant="outline" className="text-xs">
                {t('components:model-platform-sync.beta', { defaultValue: 'Beta' })}
              </Badge>
            </CardTitle>
            <CardDescription className="text-xs">
              {t('components:model-platform-sync.description', {
                defaultValue: 'Automatically fetch models and pricing from Fal Platform API',
              })}
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Info Alert */}
        <Alert>
          <Info className="h-4 w-4" />
          <AlertTitle className="text-sm">
            {t('components:model-platform-sync.infoTitle', { defaultValue: 'Platform API Integration' })}
          </AlertTitle>
          <AlertDescription className="text-xs">
            {t('components:model-platform-sync.infoDescription', {
              defaultValue: 'This feature uses the Fal Platform API to automatically discover new models and update pricing information. The API is currently in development.',
            })}
          </AlertDescription>
        </Alert>

        {/* Status Section */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">
              {t('components:model-platform-sync.cachedModels', { defaultValue: 'Cached Models' })}:
            </span>
            <Badge variant={syncStatus.hasCachedModels ? "default" : "secondary"}>
              {syncStatus.cachedCount}
            </Badge>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">
              {t('components:model-platform-sync.lastSync', { defaultValue: 'Last Sync' })}:
            </span>
            <span className="text-xs">{formatLastSync(syncStatus.lastSync)}</span>
          </div>
          {syncStatus.needsSync && (
            <Badge variant="outline" className="w-full justify-center">
              {t('components:model-platform-sync.updateAvailable', { defaultValue: 'Update recommended' })}
            </Badge>
          )}
        </div>

        {/* Success/Error Messages */}
        {syncSuccess && (
          <Alert>
            <CheckCircle2 className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-xs text-green-600">
              {syncSuccess}
            </AlertDescription>
          </Alert>
        )}

        {syncError && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="text-xs">
              {syncError}
            </AlertDescription>
          </Alert>
        )}

        {/* Action Buttons */}
        <div className="flex gap-2">
          <Button
            onClick={handleSync}
            disabled={isSyncing || !falApiKey}
            className="flex-1"
            size="sm"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isSyncing ? 'animate-spin' : ''}`} />
            {isSyncing
              ? t('components:model-platform-sync.syncing', { defaultValue: 'Syncing...' })
              : t('components:model-platform-sync.syncNow', { defaultValue: 'Sync Models' })}
          </Button>
          {syncStatus.hasCachedModels && (
            <Button
              onClick={handleClearCache}
              disabled={isSyncing}
              variant="outline"
              size="sm"
            >
              {t('components:model-platform-sync.clearCache', { defaultValue: 'Clear Cache' })}
            </Button>
          )}
        </div>

        {!falApiKey && (
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="text-xs">
              {t('components:model-platform-sync.apiKeyRequired', {
                defaultValue: 'Fal API key required for model sync. Please set your API key in the FAL provider settings above.',
              })}
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}
