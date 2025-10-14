import { ModelSeriesSetting } from "./commonModel";
import { ProviderName } from "@/types/providers";

/**
 * Filter models based on enabled providers and model toggles
 */
export function filterModelsByProviderSettings(
  models: ModelSeriesSetting[],
  providersConfig: Record<ProviderName, { enabled: boolean; apiKey: string }>,
  modelTogglesConfig: Record<ProviderName, { imageModels: { modelId: string; enabled: boolean }[]; videoModels: { modelId: string; enabled: boolean }[] }>
): ModelSeriesSetting[] {
  return models.filter((model) => {
    // Check if model has a provider
    if (!model.provider || model.provider.length === 0) {
      return true; // Include models without provider specification
    }

    // Check if at least one provider is enabled and has an API key
    const hasEnabledProvider = model.provider.some((providerName) => {
      const provider = providersConfig[providerName as ProviderName];
      return provider?.enabled && provider?.apiKey?.trim().length > 0;
    });

    if (!hasEnabledProvider) {
      return false;
    }

    // Check if the model is enabled in toggle settings
    const isModelEnabled = model.provider.some((providerName) => {
      const toggles = modelTogglesConfig[providerName as ProviderName];
      if (!toggles) return true; // If no toggles config, include by default

      // Check in both image and video models
      const allToggles = [...toggles.imageModels, ...toggles.videoModels];
      const modelToggle = allToggles.find((t) => t.modelId === model.id);

      return modelToggle ? modelToggle.enabled : true; // Default to enabled if not found
    });

    return isModelEnabled;
  });
}

/**
 * Filter a record of model series by provider settings
 */
export function filterModelSeriesByProviderSettings(
  modelSeries: Record<string, ModelSeriesSetting[]>,
  providersConfig: Record<ProviderName, { enabled: boolean; apiKey: string }>,
  modelTogglesConfig: Record<ProviderName, { imageModels: { modelId: string; enabled: boolean }[]; videoModels: { modelId: string; enabled: boolean }[] }>
): Record<string, ModelSeriesSetting[]> {
  const filtered: Record<string, ModelSeriesSetting[]> = {};

  Object.entries(modelSeries).forEach(([category, models]) => {
    const filteredModels = filterModelsByProviderSettings(
      models,
      providersConfig,
      modelTogglesConfig
    );

    // Only include categories that have models after filtering
    if (filteredModels.length > 0) {
      filtered[category] = filteredModels;
    }
  });

  return filtered;
}

/**
 * Check if a specific provider is configured and enabled
 */
export function isProviderEnabled(
  providerName: ProviderName,
  providersConfig: Record<ProviderName, { enabled: boolean; apiKey: string }>
): boolean {
  const provider = providersConfig[providerName];
  return provider?.enabled && provider?.apiKey?.trim().length > 0;
}
