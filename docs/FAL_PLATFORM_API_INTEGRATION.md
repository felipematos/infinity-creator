# Fal Platform API Integration

This document describes the integration of the Fal Platform API for dynamic model discovery and pricing updates.

## Overview

The Fal Platform API Integration allows the application to automatically fetch and sync AI models and their pricing information from Fal's platform API. This provides several benefits:

- **Automatic Model Discovery**: New models added to Fal's platform are automatically available
- **Up-to-date Pricing**: Model pricing is fetched directly from the platform
- **Reduced Manual Configuration**: Less need to manually update model configurations
- **Better User Experience**: Users always have access to the latest models

## Architecture

### Components

1. **falPlatformApi.ts** - Core API client for interacting with Fal Platform API
2. **modelSyncService.ts** - Service layer for syncing and caching models
3. **syncFalModels.ts** - Server actions for fetching models
4. **model-platform-sync.tsx** - UI component for manual model sync
5. **modelSetting.ts** - Updated to support dynamic model loading

### Data Flow

```
User Triggers Sync
       ↓
ModelPlatformSync Component
       ↓
ModelSyncService
       ↓
FalPlatformApiClient
       ↓
Fal Platform API (REST)
       ↓
Cache in localStorage
       ↓
Merge with Static Models
       ↓
Available in Model Registry
```

## API Endpoints

The integration uses the following endpoints (subject to change as the API is in development):

### Model Search
- **Endpoint**: `POST /index/models/query`
- **Purpose**: Search and filter available models
- **Authentication**: API Key (optional for public endpoints)

### Model Details
- **Endpoint**: `GET /index/models/{modelId}`
- **Purpose**: Get detailed information about a specific model
- **Authentication**: API Key (optional)

### Model Pricing
- **Endpoint**: `GET /pricing/models/{modelId}`
- **Purpose**: Get pricing information for a model
- **Authentication**: API Key (optional)

### Category Counts
- **Endpoint**: `GET /index/models/categories/counts`
- **Purpose**: Get model counts by category
- **Authentication**: API Key (optional)

## Usage

### For Users

1. **Setting Up**:
   - Go to Settings → API Providers
   - Enter your Fal API key for the FAL provider
   - Scroll down to the "Fal Platform Model Sync" section

2. **Syncing Models**:
   - Click the "Sync Models" button
   - Wait for the sync to complete
   - New models will appear in the model selector

3. **Auto-sync**:
   - Models are automatically synced every 24 hours
   - Cached models are stored in browser localStorage
   - Click "Clear Cache" to force a fresh sync

### For Developers

#### Using the Platform API Client

```typescript
import { getFalPlatformApi } from '@/lib/ai-model-setting/falPlatformApi';

// Get the client instance
const client = getFalPlatformApi({ apiKey: 'your-api-key' });

// Search for models
const results = await client.searchModels({
  query: 'flux',
  category: 'text-to-image',
  limit: 50
});

// Get model pricing
const pricing = await client.getModelPricing('fal-ai/flux/schnell');
```

#### Using the Sync Service

```typescript
import { getModelSyncService } from '@/lib/ai-model-setting/modelSyncService';

// Get the service instance
const syncService = getModelSyncService('your-api-key');

// Check if sync is needed
if (syncService.shouldSync()) {
  // Sync models
  const result = await syncService.syncModels();
  console.log(`Synced ${result.modelsCount} models`);
}

// Get cached models
const cachedModels = syncService.getCachedModels();
```

#### Accessing Synced Models

```typescript
import { findSettingByModelId, getCompleteModelRegistry } from '@/lib/ai-model-setting/modelSetting';

// Find a model (includes platform-synced models)
const model = findSettingByModelId('fal-ai/flux/dev');

// Get all models including synced ones
const allModels = getCompleteModelRegistry();
```

## Configuration

### Environment Variables

```bash
# Optional: Default API key for server-side requests
FAL_API_KEY=your_fal_api_key
```

### User Settings

The following settings are stored in localStorage:

- `fal_platform_models` - Cached model data
- `fal_platform_last_sync` - Timestamp of last sync
- `fal_platform_pricing` - Cached pricing information
- `falApiKey` (via user settings store) - User's API key

## Types

### FalModelInfo

```typescript
interface FalModelInfo {
  id: string;                 // Model ID (e.g., "fal-ai/flux/schnell")
  name: string;               // Display name
  description: string;        // Model description
  category: ModelCategory[];  // Categories
  tags?: string[];            // Searchable tags
  badges?: string[];          // UI badges
  pricing?: FalModelPricing;  // Pricing information
  deprecated?: boolean;       // Deprecation status
  provider?: string;          // Provider name
}
```

### FalModelPricing

```typescript
interface FalModelPricing {
  unit: 'megapixel' | 'image' | 'second' | 'video' | 'request';
  price: number;              // Cost per unit in USD
  description?: string;       // Additional details
  resolutionTiers?: {         // Resolution-based pricing
    [resolution: string]: number;
  };
}
```

## Caching Strategy

1. **First Load**: Models are loaded from static configuration
2. **Background Sync**: On first use or every 24 hours, models are synced from API
3. **Merge**: Platform models are merged with static models
4. **Priority**: Platform pricing/metadata takes precedence over static data
5. **Fallback**: If API fails, static models are still available

## Error Handling

The integration is designed to be resilient:

- **API Unavailable**: Falls back to static model configuration
- **Network Errors**: Uses cached data if available
- **Invalid Responses**: Logs errors but doesn't crash the app
- **Rate Limits**: Respects 24-hour sync interval to avoid excessive requests

## Current Limitations

1. **API Status**: The Fal Platform API is currently in development
2. **Endpoints**: API endpoints may change before official release
3. **Authentication**: Some endpoints may require authentication
4. **Beta Feature**: This integration is marked as "Beta" in the UI

## Troubleshooting

### Models Not Syncing

1. Check if FAL API key is set in provider settings
2. Look for errors in browser console
3. Try clearing cache and syncing again
4. Verify API key has necessary permissions

### Outdated Pricing

1. Models auto-sync every 24 hours
2. Click "Sync Models" for immediate update
3. Clear cache to force fresh data fetch

### Missing Models

1. Some models may require authentication
2. Check if model is actually available on Fal platform
3. Try syncing with API key provided

## Future Enhancements

- [ ] Real-time model updates via WebSocket
- [ ] Per-model pricing refresh
- [ ] Model capability detection
- [ ] Automatic parameter schema generation
- [ ] Model performance metrics
- [ ] Usage analytics integration

## References

- [Fal Platform API Documentation](https://docs.fal.ai/platform-apis/for-models)
- [Fal Client Library](https://github.com/fal-ai/fal-js)
- [Model Pricing Page](https://fal.ai/pricing)
- [Model Explorer](https://fal.ai/explore/search)
