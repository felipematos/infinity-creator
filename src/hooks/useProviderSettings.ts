import { useCallback, useMemo } from 'react';
import { useUserSettingStore } from './stores/user-setting';
import {
  ProviderName,
  ProviderConfig,
  ProviderModelsConfig,
  ProvidersSettings,
  DEFAULT_PROVIDERS,
  ModelToggleConfig,
} from '@/types/providers';
import { all_image_model, all_video_model } from '@/lib/ai-model-setting/commonModel';

const PROVIDERS_STORAGE_KEY = 'providers.config';
const MODEL_TOGGLES_STORAGE_KEY = 'providers.modelToggles';

export function useProviderSettings() {
  const { setSetting } = useUserSettingStore();

  // Subscribe to the persistentSettings state directly to trigger re-renders
  const persistentSettings = useUserSettingStore((state) => state.persistentSettings);

  // Get providers configuration
  const providersConfig = useMemo(() => {
    const stored = (persistentSettings[PROVIDERS_STORAGE_KEY]?.value ?? undefined) as Record<ProviderName, ProviderConfig> | undefined;

    // Always merge with defaults to pick up latest display names and new providers
    const defaultConfig: Record<ProviderName, ProviderConfig> = {} as any;
    Object.entries(DEFAULT_PROVIDERS).forEach(([key, value]) => {
      const providerName = key as ProviderName;
      const storedProvider = stored?.[providerName];

      defaultConfig[providerName] = {
        ...value,
        apiKey: storedProvider?.apiKey || '',
        enabled: storedProvider?.enabled ?? value.enabled,
        // Always use latest displayName from defaults
        displayName: value.displayName,
      };
    });

    return defaultConfig;
  }, [persistentSettings]);

  // Get model toggles configuration
  const modelTogglesConfig = useMemo(() => {
    const stored = persistentSettings[MODEL_TOGGLES_STORAGE_KEY]?.value as Record<ProviderName, ProviderModelsConfig> | undefined;

    if (!stored) {
      // Initialize with all models enabled by default
      const defaultToggles: Record<ProviderName, ProviderModelsConfig> = {} as any;

      Object.keys(DEFAULT_PROVIDERS).forEach((providerKey) => {
        const provider = providerKey as ProviderName;

        // Get models for this provider
        const imageModels = all_image_model
          .filter(model => model.provider?.includes(provider))
          .map(model => ({ modelId: model.id, enabled: true }));

        const videoModels = all_video_model
          .filter(model => model.provider?.includes(provider))
          .map(model => ({ modelId: model.id, enabled: true }));

        defaultToggles[provider] = {
          provider,
          imageModels,
          videoModels,
        };
      });

      return defaultToggles;
    }

    return stored;
  }, [persistentSettings]);

  // Update a provider's configuration
  const updateProvider = useCallback((providerName: ProviderName, updates: Partial<ProviderConfig>) => {
    const newConfig = {
      ...providersConfig,
      [providerName]: {
        ...providersConfig[providerName],
        ...updates,
      },
    };

    setSetting(PROVIDERS_STORAGE_KEY, newConfig as any, { persistent: true });
  }, [providersConfig, setSetting]);

  // Update a provider's API key
  const setApiKey = useCallback((providerName: ProviderName, apiKey: string) => {
    updateProvider(providerName, { apiKey });
  }, [updateProvider]);

  // Toggle a provider's enabled state
  const toggleProvider = useCallback((providerName: ProviderName, enabled: boolean) => {
    updateProvider(providerName, { enabled });
  }, [updateProvider]);

  // Toggle a model's enabled state
  const toggleModel = useCallback((providerName: ProviderName, modelId: string, modelType: 'image' | 'video', enabled: boolean) => {
    const currentToggles = modelTogglesConfig[providerName] || {
      provider: providerName,
      imageModels: [],
      videoModels: [],
    };

    const modelArray = modelType === 'image' ? 'imageModels' : 'videoModels';
    const models = [...currentToggles[modelArray]];
    const modelIndex = models.findIndex(m => m.modelId === modelId);

    if (modelIndex >= 0) {
      models[modelIndex] = { ...models[modelIndex], enabled };
    } else {
      models.push({ modelId, enabled });
    }

    const newToggles = {
      ...modelTogglesConfig,
      [providerName]: {
        ...currentToggles,
        [modelArray]: models,
      },
    };

    setSetting(MODEL_TOGGLES_STORAGE_KEY, newToggles as any, { persistent: true });
  }, [modelTogglesConfig, setSetting]);

  // Get enabled models for a provider
  const getEnabledModels = useCallback((providerName: ProviderName, modelType?: 'image' | 'video') => {
    const toggles = modelTogglesConfig[providerName];
    if (!toggles) return [];

    if (modelType === 'image') {
      return toggles.imageModels.filter(m => m.enabled).map(m => m.modelId);
    } else if (modelType === 'video') {
      return toggles.videoModels.filter(m => m.enabled).map(m => m.modelId);
    } else {
      return [
        ...toggles.imageModels.filter(m => m.enabled).map(m => m.modelId),
        ...toggles.videoModels.filter(m => m.enabled).map(m => m.modelId),
      ];
    }
  }, [modelTogglesConfig]);

  // Check if a specific model is enabled
  const isModelEnabled = useCallback((providerName: ProviderName, modelId: string) => {
    const toggles = modelTogglesConfig[providerName];
    if (!toggles) return true; // Default to enabled if not configured

    const allModels = [...toggles.imageModels, ...toggles.videoModels];
    const modelToggle = allModels.find(m => m.modelId === modelId);

    return modelToggle ? modelToggle.enabled : true; // Default to enabled
  }, [modelTogglesConfig]);

  // Get models for a provider
  const getProviderModels = useCallback((providerName: ProviderName) => {
    const imageModels = all_image_model.filter(model =>
      model.provider?.includes(providerName)
    );

    const videoModels = all_video_model.filter(model =>
      model.provider?.includes(providerName)
    );

    return { imageModels, videoModels };
  }, []);

  return {
    providersConfig,
    modelTogglesConfig,
    updateProvider,
    setApiKey,
    toggleProvider,
    toggleModel,
    getEnabledModels,
    isModelEnabled,
    getProviderModels,
  };
}
