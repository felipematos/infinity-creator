/**
 * Fal.ai Platform API Client
 *
 * This module provides access to the Fal.ai Platform APIs for:
 * - Searching and discovering models
 * - Fetching model pricing information
 * - Model metadata and capabilities
 *
 * Documentation: https://docs.fal.ai/platform-apis/for-models
 */

// ================= Types =================

/**
 * Pricing information for a model
 */
export interface FalModelPricing {
  /** Pricing unit (megapixel, image, second, video) */
  unit: 'megapixel' | 'image' | 'second' | 'video' | 'request';
  /** Cost per unit in USD */
  price: number;
  /** Additional pricing details */
  description?: string;
  /** Resolution-based pricing tiers */
  resolutionTiers?: {
    [resolution: string]: number;
  };
}

/**
 * Model category/type
 */
export type ModelCategory =
  | 'text-to-image'
  | 'image-to-image'
  | 'text-to-video'
  | 'image-to-video'
  | 'image-edit'
  | 'video-edit'
  | 'upscale'
  | 'avatar'
  | 'training';

/**
 * Model information from Platform API
 */
export interface FalModelInfo {
  /** Unique model ID (e.g., "fal-ai/flux/schnell") */
  id: string;
  /** Display name */
  name: string;
  /** Model description */
  description: string;
  /** Model category */
  category: ModelCategory[];
  /** Model tags for searchability */
  tags?: string[];
  /** Model badges (e.g., "free to try", "trending") */
  badges?: string[];
  /** Pricing information */
  pricing?: FalModelPricing;
  /** Whether model is deprecated */
  deprecated?: boolean;
  /** Model provider (e.g., "fal-ai", "stability-ai") */
  provider?: string;
  /** Supported input types */
  supportedInputs?: {
    prompt?: boolean;
    image?: boolean;
    video?: boolean;
    audio?: boolean;
  };
  /** Model capabilities metadata */
  capabilities?: {
    aspectRatios?: string[];
    maxResolution?: string;
    videoLength?: number;
  };
}

/**
 * Model search/query parameters
 */
export interface ModelSearchParams {
  /** Search query string */
  query?: string;
  /** Filter by category */
  category?: ModelCategory | ModelCategory[];
  /** Filter by tags */
  tags?: string[];
  /** Include deprecated models */
  includeDeprecated?: boolean;
  /** Limit number of results */
  limit?: number;
  /** Offset for pagination */
  offset?: number;
  /** Sort order */
  sort?: 'trending' | 'newest' | 'name' | 'price';
}

/**
 * API response for model search
 */
export interface ModelSearchResponse {
  models: FalModelInfo[];
  total: number;
  offset: number;
  limit: number;
}

/**
 * Category count information
 */
export interface CategoryCount {
  category: string;
  count: number;
}

// ================= API Client =================

/**
 * Base URL for Fal Platform API
 * Note: The actual endpoint may vary based on final API release
 */
const FAL_PLATFORM_API_BASE = 'https://rest.alpha.fal.ai';

/**
 * Platform API client configuration
 */
export interface FalPlatformApiConfig {
  /** API key for authentication (optional for public endpoints) */
  apiKey?: string;
  /** Custom base URL */
  baseUrl?: string;
}

/**
 * Fal Platform API Client
 */
export class FalPlatformApiClient {
  private config: FalPlatformApiConfig;

  constructor(config: FalPlatformApiConfig = {}) {
    this.config = {
      baseUrl: FAL_PLATFORM_API_BASE,
      ...config,
    };
  }

  /**
   * Get request headers
   */
  private getHeaders(): HeadersInit {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    };

    if (this.config.apiKey) {
      headers['Authorization'] = `Key ${this.config.apiKey}`;
    }

    return headers;
  }

  /**
   * Search for models
   *
   * @param params Search parameters
   * @returns List of models matching the criteria
   */
  async searchModels(params: ModelSearchParams = {}): Promise<ModelSearchResponse> {
    // Note: This endpoint structure is based on common REST API patterns
    // and may need adjustment based on actual API documentation
    const endpoint = `${this.config.baseUrl}/index/models/query`;

    const body = {
      query: params.query || '',
      category: params.category,
      tags: params.tags,
      include_deprecated: params.includeDeprecated || false,
      limit: params.limit || 100,
      offset: params.offset || 0,
      sort: params.sort || 'trending',
    };

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        throw new Error(`API request failed: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      return data as ModelSearchResponse;
    } catch (error) {
      console.error('Failed to search models:', error);
      // Return empty result on error
      return {
        models: [],
        total: 0,
        offset: 0,
        limit: 0,
      };
    }
  }

  /**
   * Get information for a specific model
   *
   * @param modelId Model ID (e.g., "fal-ai/flux/schnell")
   * @returns Model information
   */
  async getModel(modelId: string): Promise<FalModelInfo | null> {
    const endpoint = `${this.config.baseUrl}/index/models/${encodeURIComponent(modelId)}`;

    try {
      const response = await fetch(endpoint, {
        method: 'GET',
        headers: this.getHeaders(),
      });

      if (!response.ok) {
        if (response.status === 404) {
          return null;
        }
        throw new Error(`API request failed: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      return data as FalModelInfo;
    } catch (error) {
      console.error(`Failed to get model ${modelId}:`, error);
      return null;
    }
  }

  /**
   * Get pricing information for a model
   *
   * @param modelId Model ID
   * @returns Pricing information
   */
  async getModelPricing(modelId: string): Promise<FalModelPricing | null> {
    const endpoint = `${this.config.baseUrl}/pricing/models/${encodeURIComponent(modelId)}`;

    try {
      const response = await fetch(endpoint, {
        method: 'GET',
        headers: this.getHeaders(),
      });

      if (!response.ok) {
        if (response.status === 404) {
          return null;
        }
        throw new Error(`API request failed: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      return data as FalModelPricing;
    } catch (error) {
      console.error(`Failed to get pricing for ${modelId}:`, error);
      return null;
    }
  }

  /**
   * Get category counts
   *
   * @returns Category counts
   */
  async getCategoryCounts(): Promise<CategoryCount[]> {
    const endpoint = `${this.config.baseUrl}/index/models/categories/counts`;

    try {
      const response = await fetch(endpoint, {
        method: 'GET',
        headers: this.getHeaders(),
      });

      if (!response.ok) {
        throw new Error(`API request failed: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      return data as CategoryCount[];
    } catch (error) {
      console.error('Failed to get category counts:', error);
      return [];
    }
  }
}

// ================= Singleton Instance =================

let platformApiClient: FalPlatformApiClient | null = null;

/**
 * Get or create the platform API client singleton
 *
 * @param config Optional configuration
 * @returns Platform API client instance
 */
export function getFalPlatformApi(config?: FalPlatformApiConfig): FalPlatformApiClient {
  if (!platformApiClient || config) {
    platformApiClient = new FalPlatformApiClient(config);
  }
  return platformApiClient;
}

// ================= Utility Functions =================

/**
 * Convert FalModelInfo to internal ModelSeriesSetting format
 * This allows seamless integration with existing model configuration
 */
export function convertFalModelToInternal(falModel: FalModelInfo): any {
  return {
    id: falModel.id,
    label: falModel.name,
    description: falModel.description,
    badge: falModel.badges,
    tag: falModel.tags,
    pricing: falModel.pricing ? {
      unit: falModel.pricing.unit,
      amount: falModel.pricing.price,
      description: falModel.pricing.description,
      resolutionTiers: falModel.pricing.resolutionTiers,
    } : undefined,
    type: determineModelType(falModel.category),
    provider: falModel.provider ? [falModel.provider] : undefined,
    supportedAspectRatios: falModel.capabilities?.aspectRatios,
    apiInput: {
      provider: 'fal',
      endpoint: falModel.id,
      rules: [], // Would need to be configured separately
    },
  };
}

/**
 * Determine model type from categories
 */
function determineModelType(categories: ModelCategory[]): 'image' | 'video' | undefined {
  if (categories.some(c => c.includes('video'))) {
    return 'video';
  }
  if (categories.some(c => c.includes('image'))) {
    return 'image';
  }
  return undefined;
}
