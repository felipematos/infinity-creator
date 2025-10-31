/**
 * Model Synchronization Service
 *
 * Provides functionality to sync models from Fal Platform API
 * and integrate them with the existing model configuration system.
 */

import {
  FalPlatformApiClient,
  FalModelInfo,
  ModelSearchParams,
  convertFalModelToInternal,
  getFalPlatformApi,
} from './falPlatformApi';
import { ModelSeriesSetting } from './commonModel';

// ================= Storage Keys =================

const STORAGE_KEY_MODELS = 'fal_platform_models';
const STORAGE_KEY_LAST_SYNC = 'fal_platform_last_sync';
const STORAGE_KEY_PRICING = 'fal_platform_pricing';

// Sync interval: 24 hours
const SYNC_INTERVAL_MS = 24 * 60 * 60 * 1000;

// ================= Types =================

export interface ModelSyncResult {
  success: boolean;
  modelsCount: number;
  lastSync: number;
  error?: string;
}

export interface CachedModels {
  models: ModelSeriesSetting[];
  timestamp: number;
  version: string;
}

// ================= Model Sync Service =================

export class ModelSyncService {
  private apiClient: FalPlatformApiClient;
  private isBrowser: boolean;

  constructor(apiKey?: string) {
    this.apiClient = getFalPlatformApi({ apiKey });
    this.isBrowser = typeof window !== 'undefined';
  }

  /**
   * Check if models need to be synced
   */
  shouldSync(): boolean {
    if (!this.isBrowser) return false;

    const lastSync = this.getLastSyncTime();
    if (!lastSync) return true;

    const now = Date.now();
    return now - lastSync > SYNC_INTERVAL_MS;
  }

  /**
   * Get last sync timestamp
   */
  private getLastSyncTime(): number | null {
    if (!this.isBrowser) return null;

    try {
      const stored = localStorage.getItem(STORAGE_KEY_LAST_SYNC);
      return stored ? parseInt(stored, 10) : null;
    } catch (error) {
      console.error('Failed to get last sync time:', error);
      return null;
    }
  }

  /**
   * Set last sync timestamp
   */
  private setLastSyncTime(timestamp: number): void {
    if (!this.isBrowser) return;

    try {
      localStorage.setItem(STORAGE_KEY_LAST_SYNC, timestamp.toString());
    } catch (error) {
      console.error('Failed to set last sync time:', error);
    }
  }

  /**
   * Get cached models from localStorage
   */
  getCachedModels(): ModelSeriesSetting[] {
    if (!this.isBrowser) return [];

    try {
      const stored = localStorage.getItem(STORAGE_KEY_MODELS);
      if (!stored) return [];

      const cached: CachedModels = JSON.parse(stored);
      return cached.models;
    } catch (error) {
      console.error('Failed to get cached models:', error);
      return [];
    }
  }

  /**
   * Save models to localStorage
   */
  private saveCachedModels(models: ModelSeriesSetting[]): void {
    if (!this.isBrowser) return;

    try {
      const cached: CachedModels = {
        models,
        timestamp: Date.now(),
        version: '1.0',
      };
      localStorage.setItem(STORAGE_KEY_MODELS, JSON.stringify(cached));
    } catch (error) {
      console.error('Failed to save cached models:', error);
    }
  }

  /**
   * Sync models from Platform API
   *
   * @param force Force sync even if not needed
   * @returns Sync result
   */
  async syncModels(force: boolean = false): Promise<ModelSyncResult> {
    // Check if sync is needed
    if (!force && !this.shouldSync()) {
      const cached = this.getCachedModels();
      return {
        success: true,
        modelsCount: cached.length,
        lastSync: this.getLastSyncTime() || Date.now(),
      };
    }

    try {
      console.log('Starting model sync from Fal Platform API...');

      // Fetch all models
      const allModels: FalModelInfo[] = [];
      let offset = 0;
      const limit = 100;
      let hasMore = true;

      while (hasMore) {
        const response = await this.apiClient.searchModels({
          limit,
          offset,
          includeDeprecated: false,
        });

        allModels.push(...response.models);
        offset += limit;
        hasMore = response.models.length === limit && offset < response.total;

        // Prevent infinite loop
        if (offset > 10000) break;
      }

      console.log(`Fetched ${allModels.length} models from Platform API`);

      // Convert to internal format
      const convertedModels = allModels.map(convertFalModelToInternal);

      // Save to cache
      this.saveCachedModels(convertedModels);
      this.setLastSyncTime(Date.now());

      return {
        success: true,
        modelsCount: convertedModels.length,
        lastSync: Date.now(),
      };
    } catch (error) {
      console.error('Model sync failed:', error);
      return {
        success: false,
        modelsCount: 0,
        lastSync: this.getLastSyncTime() || 0,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Get pricing for a specific model
   *
   * @param modelId Model ID
   * @returns Pricing information
   */
  async getModelPricing(modelId: string) {
    try {
      const pricing = await this.apiClient.getModelPricing(modelId);

      if (pricing && this.isBrowser) {
        // Cache pricing
        try {
          const cached = localStorage.getItem(STORAGE_KEY_PRICING);
          const pricingCache = cached ? JSON.parse(cached) : {};
          pricingCache[modelId] = {
            ...pricing,
            timestamp: Date.now(),
          };
          localStorage.setItem(STORAGE_KEY_PRICING, JSON.stringify(pricingCache));
        } catch (error) {
          console.error('Failed to cache pricing:', error);
        }
      }

      return pricing;
    } catch (error) {
      console.error(`Failed to get pricing for ${modelId}:`, error);

      // Try to get cached pricing
      if (this.isBrowser) {
        try {
          const cached = localStorage.getItem(STORAGE_KEY_PRICING);
          if (cached) {
            const pricingCache = JSON.parse(cached);
            const modelPricing = pricingCache[modelId];
            if (modelPricing && Date.now() - modelPricing.timestamp < SYNC_INTERVAL_MS) {
              return modelPricing;
            }
          }
        } catch (e) {
          // Ignore cache errors
        }
      }

      return null;
    }
  }

  /**
   * Clear cached models and force resync
   */
  clearCache(): void {
    if (!this.isBrowser) return;

    try {
      localStorage.removeItem(STORAGE_KEY_MODELS);
      localStorage.removeItem(STORAGE_KEY_LAST_SYNC);
      localStorage.removeItem(STORAGE_KEY_PRICING);
      console.log('Model cache cleared');
    } catch (error) {
      console.error('Failed to clear cache:', error);
    }
  }

  /**
   * Get sync status information
   */
  getSyncStatus(): {
    hasCachedModels: boolean;
    cachedCount: number;
    lastSync: number | null;
    needsSync: boolean;
  } {
    const cached = this.getCachedModels();
    const lastSync = this.getLastSyncTime();

    return {
      hasCachedModels: cached.length > 0,
      cachedCount: cached.length,
      lastSync,
      needsSync: this.shouldSync(),
    };
  }
}

// ================= Singleton Instance =================

let syncService: ModelSyncService | null = null;

/**
 * Get or create the model sync service singleton
 *
 * @param apiKey Optional API key
 * @returns Model sync service instance
 */
export function getModelSyncService(apiKey?: string): ModelSyncService {
  if (!syncService || apiKey) {
    syncService = new ModelSyncService(apiKey);
  }
  return syncService;
}

// ================= Helper Functions =================

/**
 * Merge platform models with static models
 * Platform models take precedence for IDs that exist in both
 */
export function mergeModels(
  staticModels: Record<string, ModelSeriesSetting[]>,
  platformModels: ModelSeriesSetting[]
): Record<string, ModelSeriesSetting[]> {
  // Create a map of platform models by ID for quick lookup
  const platformModelMap = new Map<string, ModelSeriesSetting>();
  platformModels.forEach(model => {
    platformModelMap.set(model.id, model);
  });

  // Merge static models with platform models
  const merged: Record<string, ModelSeriesSetting[]> = {};

  // First, add all static model categories
  for (const [category, models] of Object.entries(staticModels)) {
    merged[category] = models.map(model => {
      // If platform has this model, use platform version (with updated pricing)
      const platformModel = platformModelMap.get(model.id);
      if (platformModel) {
        return {
          ...model, // Keep static configuration (apiInput, rules, etc.)
          ...platformModel, // Overwrite with platform data (pricing, badges, etc.)
          apiInput: model.apiInput, // Preserve static apiInput configuration
        };
      }
      return model;
    });
  }

  // Add a category for platform-only models
  const platformOnlyModels = platformModels.filter(model => {
    // Check if model exists in any static category
    return !Object.values(staticModels).some(categoryModels =>
      categoryModels.some(staticModel => staticModel.id === model.id)
    );
  });

  if (platformOnlyModels.length > 0) {
    merged['platform_discovered'] = platformOnlyModels;
  }

  return merged;
}
