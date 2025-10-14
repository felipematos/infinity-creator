// Provider configuration types
export type ProviderName = 'fal' | 'kie' | 'runware' | 'wavespeed' | 'openai';

export interface ProviderConfig {
  name: ProviderName;
  displayName: string;
  apiKey: string;
  enabled: boolean;
  // Additional provider-specific configuration
  endpoint?: string;
  options?: Record<string, any>;
}

export interface ModelToggleConfig {
  modelId: string;
  enabled: boolean;
}

export interface ProviderModelsConfig {
  provider: ProviderName;
  imageModels: ModelToggleConfig[];
  videoModels: ModelToggleConfig[];
}

export interface ProvidersSettings {
  providers: Record<ProviderName, ProviderConfig>;
  modelToggles: Record<ProviderName, ProviderModelsConfig>;
}

// Default provider configurations
export const DEFAULT_PROVIDERS: Record<ProviderName, Omit<ProviderConfig, 'apiKey'>> = {
  fal: {
    name: 'fal',
    displayName: 'Fal.ai',
    enabled: true,
  },
  kie: {
    name: 'kie',
    displayName: 'KIE.AI',
    enabled: false,
  },
  runware: {
    name: 'runware',
    displayName: 'Runware',
    enabled: false,
  },
  wavespeed: {
    name: 'wavespeed',
    displayName: 'Wavespeed',
    enabled: false,
  },
  openai: {
    name: 'openai',
    displayName: 'OpenAI',
    enabled: false,
  },
};
