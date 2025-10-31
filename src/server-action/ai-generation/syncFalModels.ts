"use server";

/**
 * Server action for syncing Fal models from Platform API
 *
 * This runs on the server side to avoid exposing API keys in client code
 */

import {
  FalPlatformApiClient,
  ModelSearchParams,
  convertFalModelToInternal,
  FalModelInfo,
} from '@/lib/ai-model-setting/falPlatformApi';

export interface SyncModelsResult {
  success: boolean;
  models?: any[];
  totalCount: number;
  error?: string;
}

/**
 * Fetch models from Fal Platform API
 *
 * @param apiKey Optional API key (can be provided by user or use env var)
 * @param params Search parameters
 * @returns Models and sync result
 */
export async function syncFalModelsAction(
  apiKey?: string,
  params: ModelSearchParams = {}
): Promise<SyncModelsResult> {
  try {
    // Use provided API key or fall back to environment variable
    const key = apiKey || process.env.FAL_API_KEY || '';

    const client = new FalPlatformApiClient({
      apiKey: key,
    });

    console.log('Fetching models from Fal Platform API...');

    // Fetch all models
    const allModels: FalModelInfo[] = [];
    let offset = 0;
    const limit = params.limit || 100;
    let hasMore = true;
    let attempts = 0;
    const maxAttempts = 100; // Prevent infinite loop

    while (hasMore && attempts < maxAttempts) {
      try {
        const response = await client.searchModels({
          ...params,
          limit,
          offset,
        });

        if (response.models && response.models.length > 0) {
          allModels.push(...response.models);
          offset += response.models.length;
          hasMore = response.models.length === limit && offset < response.total;
        } else {
          hasMore = false;
        }

        attempts++;
      } catch (error) {
        console.error('Error fetching models batch:', error);
        hasMore = false;
      }
    }

    if (allModels.length === 0) {
      console.warn('No models fetched from Platform API - API may not be available yet');
      return {
        success: false,
        totalCount: 0,
        error: 'Platform API returned no models. The API may not be publicly available yet.',
      };
    }

    console.log(`Successfully fetched ${allModels.length} models`);

    // Convert to internal format
    const convertedModels = allModels.map(convertFalModelToInternal);

    return {
      success: true,
      models: convertedModels,
      totalCount: convertedModels.length,
    };
  } catch (error) {
    console.error('Failed to sync Fal models:', error);
    return {
      success: false,
      totalCount: 0,
      error: error instanceof Error ? error.message : 'Unknown error occurred',
    };
  }
}

/**
 * Get pricing for a specific model
 */
export async function getModelPricingAction(
  modelId: string,
  apiKey?: string
): Promise<{
  success: boolean;
  pricing?: any;
  error?: string;
}> {
  try {
    const key = apiKey || process.env.FAL_API_KEY || '';
    const client = new FalPlatformApiClient({ apiKey: key });

    const pricing = await client.getModelPricing(modelId);

    if (!pricing) {
      return {
        success: false,
        error: 'Pricing not found',
      };
    }

    return {
      success: true,
      pricing,
    };
  } catch (error) {
    console.error(`Failed to get pricing for ${modelId}:`, error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred',
    };
  }
}

/**
 * Get category counts from Platform API
 */
export async function getCategoryCountsAction(
  apiKey?: string
): Promise<{
  success: boolean;
  counts?: Array<{ category: string; count: number }>;
  error?: string;
}> {
  try {
    const key = apiKey || process.env.FAL_API_KEY || '';
    const client = new FalPlatformApiClient({ apiKey: key });

    const counts = await client.getCategoryCounts();

    return {
      success: true,
      counts,
    };
  } catch (error) {
    console.error('Failed to get category counts:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred',
    };
  }
}
