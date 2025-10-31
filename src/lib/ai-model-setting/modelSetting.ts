import { ModelSeriesSetting, ApiInputSchema } from "./commonModel";
import { common_model_serise_setting } from "./commonModel";
import { getModelSyncService, mergeModels } from "./modelSyncService";

// Cache for merged models (static + platform)
let mergedModelsCache: Record<string, ModelSeriesSetting[]> | null = null;
let lastCacheUpdate = 0;
const CACHE_TTL = 60000; // 1 minute

/**
 * Get the complete model registry (static + platform models)
 * This function merges static models with dynamically fetched platform models
 */
export function getCompleteModelRegistry(): Record<string, ModelSeriesSetting[]> {
    // Check if we need to refresh cache
    const now = Date.now();
    if (mergedModelsCache && now - lastCacheUpdate < CACHE_TTL) {
        return mergedModelsCache;
    }

    // Get platform models from cache
    const syncService = getModelSyncService();
    const platformModels = syncService.getCachedModels();

    // Merge with static models
    if (platformModels.length > 0) {
        mergedModelsCache = mergeModels(common_model_serise_setting, platformModels);
        lastCacheUpdate = now;
        return mergedModelsCache;
    }

    // Fall back to static models only
    return common_model_serise_setting;
}

/**
 * Force refresh of the model registry cache
 * Call this after syncing models from Platform API
 */
export function refreshModelRegistry(): void {
    mergedModelsCache = null;
    lastCacheUpdate = 0;
}

function getAllMain(
    source: Record<string, ModelSeriesSetting[]> = common_model_serise_setting
): ModelSeriesSetting[] {
    return Object.values(source).flat();
}

/**
 * Get all models including platform-synced models
 */
function getAllModels(): ModelSeriesSetting[] {
    const registry = getCompleteModelRegistry();
    return Object.values(registry).flat();
}

export function findSettingByModelId(
    model_id: string,
    source: Record<string, ModelSeriesSetting[]> = common_model_serise_setting,
    includePlatformModels: boolean = true
): ModelSeriesSetting | undefined {
    if (!model_id) return undefined;

    // If includePlatformModels is true, search in complete registry
    if (includePlatformModels) {
        const allModels = getAllModels();
        return allModels.find(s => s.id === model_id);
    }

    // Otherwise, search in provided source only
    return getAllMain(source).find(s => s.id === model_id);
}

export function findApiPointByModelId(
    model_id: string,
    source: Record<string, ModelSeriesSetting[]> = common_model_serise_setting
): string {
    if (!model_id) return "";
    const setting = findSettingByModelId(model_id, source);
    return setting?.apiInput?.endpoint ?? "";
}

export function findModelsByTag(
    tagString: string,
    source: Record<string, ModelSeriesSetting[]> = common_model_serise_setting,
    includePlatformModels: boolean = true
): ModelSeriesSetting[] {
    if (!tagString) return [];

    // If includePlatformModels is true, search in complete registry
    const models = includePlatformModels ? getAllModels() : getAllMain(source);

    return models.filter(model =>
        model.tag && model.tag.some(tag =>
            tag.toLowerCase().includes(tagString.toLowerCase())
        )
    );
}
export function findfirstFreeModelId(source: Record<string, ModelSeriesSetting[]> = common_model_serise_setting): string | undefined {
    return getAllMain(source).find(model =>
        model.badge && Array.isArray(model.badge) && model.badge.some(badge => badge.toLowerCase().includes('free to try'))
    )?.id;
}

/**
 * get the label of the model by modelId
 * @param modelId the modelId string
 * @param source the model setting data source, default is common_model_serise_setting
 * @returns if the model is found, return its label, otherwise return an empty string
 */
export function findLabelByModelId(
    modelId: string,
    source: Record<string, ModelSeriesSetting[]> = common_model_serise_setting
): string {
    if (!modelId) return "";
    const setting = findSettingByModelId(modelId, source);
    return setting?.label ?? "";
}

