# API Provider Settings Documentation

## Overview

The API Provider Settings system allows users to manage multiple AI model providers (Fal.ai, Kling.ai, Runware, Wavespeed, OpenAI) and control which models are enabled for each provider.

## Features

- **Multiple Provider Support**: Configure API keys for 5 different providers
- **Model Toggle System**: Enable/disable individual image and video models per provider
- **Persistent Storage**: Settings are saved to localStorage using the Zustand store
- **Filtered Models**: Only enabled models from active providers appear in the UI
- **Secure Key Storage**: API keys are stored client-side with visibility toggle

## File Structure

```
src/
├── types/
│   └── providers.ts                    # Provider types and defaults
├── hooks/
│   ├── useProviderSettings.ts          # Hook for provider configuration
│   └── useFilteredModels.ts            # Hook for filtering models
├── lib/
│   └── ai-model-setting/
│       └── modelFilters.ts             # Model filtering utilities
└── components/
    └── application/
        ├── provider-settings.tsx        # Main provider settings UI
        └── main-settings-dialog.tsx     # Settings dialog wrapper
```

## Usage Examples

### 1. Open Settings Dialog

Add the `MainSettingsDialog` component to your layout:

```tsx
import { MainSettingsDialog } from '@/components/application/main-settings-dialog';

export default function Layout() {
  return (
    <div>
      {/* Settings button in header/navbar */}
      <MainSettingsDialog />
    </div>
  );
}
```

### 2. Use Filtered Models in Model Selection

Update your model selection components to use filtered models:

```tsx
import { useFilteredModelSeries } from '@/hooks/useFilteredModels';
import { common_model_serise_setting } from '@/lib/ai-model-setting/commonModel';

function ModelSelector() {
  // Get filtered models based on provider settings
  const filteredModels = useFilteredModelSeries(common_model_serise_setting);

  return (
    <ModelSettingsDialog
      modelSeries={filteredModels} // Use filtered models
      onModelSelect={handleModelSelect}
      currentModel={currentModel}
    />
  );
}
```

### 3. Check Provider Status

```tsx
import { useProviderSettings } from '@/hooks/useProviderSettings';

function MyComponent() {
  const { providersConfig, isModelEnabled } = useProviderSettings();

  // Check if Fal.ai is enabled
  const isFalEnabled = providersConfig.fal?.enabled;

  // Check if a specific model is enabled
  const isFluxEnabled = isModelEnabled('fal', 'flux-schnell');

  return <div>Fal.ai: {isFalEnabled ? 'Enabled' : 'Disabled'}</div>;
}
```

### 4. Get Enabled Models for a Provider

```tsx
import { useProviderSettings } from '@/hooks/useProviderSettings';

function ProviderInfo() {
  const { getEnabledModels } = useProviderSettings();

  // Get all enabled image models for Fal.ai
  const enabledImageModels = getEnabledModels('fal', 'image');

  return (
    <div>
      <h3>Enabled Image Models: {enabledImageModels.length}</h3>
    </div>
  );
}
```

## Provider Configuration Structure

### ProvidersConfig

```typescript
{
  fal: {
    name: 'fal',
    displayName: 'Fal.ai',
    apiKey: 'sk-xxx...',
    enabled: true,
  },
  // ... other providers
}
```

### ModelTogglesConfig

```typescript
{
  fal: {
    provider: 'fal',
    imageModels: [
      { modelId: 'flux-schnell', enabled: true },
      { modelId: 'flux-dev', enabled: false },
    ],
    videoModels: [
      { modelId: 'wan2-2-text2video', enabled: true },
    ],
  },
}
```

## Storage Keys

- `providers.config` - Provider configurations (API keys, enabled status)
- `providers.modelToggles` - Individual model toggle states

## API Reference

### useProviderSettings()

Returns:
- `providersConfig` - Current provider configurations
- `modelTogglesConfig` - Current model toggle states
- `updateProvider(provider, updates)` - Update a provider's config
- `setApiKey(provider, key)` - Set a provider's API key
- `toggleProvider(provider, enabled)` - Enable/disable a provider
- `toggleModel(provider, modelId, type, enabled)` - Toggle a specific model
- `getEnabledModels(provider, type?)` - Get list of enabled models
- `isModelEnabled(provider, modelId)` - Check if a model is enabled
- `getProviderModels(provider)` - Get all available models for a provider

### useFilteredModels(models)

Filters an array of models based on provider settings.

**Parameters:**
- `models` - Array of ModelSeriesSetting

**Returns:**
- Filtered array of models

### useFilteredModelSeries(modelSeries)

Filters a record of model series based on provider settings.

**Parameters:**
- `modelSeries` - Record<string, ModelSeriesSetting[]>

**Returns:**
- Filtered record of model series

## Adding a New Provider

1. Update `src/types/providers.ts`:

```typescript
export type ProviderName = 'fal' | 'kling' | 'runware' | 'wavespeed' | 'openai' | 'newprovider';

export const DEFAULT_PROVIDERS: Record<ProviderName, Omit<ProviderConfig, 'apiKey'>> = {
  // ... existing providers
  newprovider: {
    name: 'newprovider',
    displayName: 'New Provider',
    enabled: false,
  },
};
```

2. Add models with the new provider in `commonModel.ts`:

```typescript
const new_model: ModelSeriesSetting = {
  id: 'new-model-id',
  label: 'New Model',
  provider: ['newprovider'],
  // ... other config
};
```

3. The UI will automatically include the new provider and its models.

## Localization

Translation strings are in `src/locales/*/components.json` under the `provider-settings` and `settings-dialog` keys.

## Security Notes

- API keys are stored in localStorage (client-side only)
- Keys are sent directly from the browser to AI providers
- Users should use secure browser environments
- Keys can be hidden/shown with the eye icon
- Consider implementing key encryption for production use

## Future Enhancements

- [ ] Add provider health checks
- [ ] Model usage statistics
- [ ] Provider-specific configuration options
- [ ] API key validation
- [ ] Import/export settings
- [ ] Provider connection testing
