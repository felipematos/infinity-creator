import { useMemo } from 'react';
import { ModelSeriesSetting } from '@/lib/ai-model-setting/commonModel';
import { useProviderSettings } from './useProviderSettings';
import {
  filterModelsByProviderSettings,
  filterModelSeriesByProviderSettings,
} from '@/lib/ai-model-setting/modelFilters';

/**
 * Hook to get filtered models based on provider settings
 * @param models Array of models to filter
 * @returns Filtered array of models
 */
export function useFilteredModels(models: ModelSeriesSetting[]): ModelSeriesSetting[] {
  const { providersConfig, modelTogglesConfig } = useProviderSettings();

  return useMemo(() => {
    return filterModelsByProviderSettings(models, providersConfig, modelTogglesConfig);
  }, [models, providersConfig, modelTogglesConfig]);
}

/**
 * Hook to get filtered model series based on provider settings
 * @param modelSeries Record of model series to filter
 * @returns Filtered record of model series
 */
export function useFilteredModelSeries(
  modelSeries: Record<string, ModelSeriesSetting[]>
): Record<string, ModelSeriesSetting[]> {
  const { providersConfig, modelTogglesConfig } = useProviderSettings();

  return useMemo(() => {
    return filterModelSeriesByProviderSettings(
      modelSeries,
      providersConfig,
      modelTogglesConfig
    );
  }, [modelSeries, providersConfig, modelTogglesConfig]);
}
