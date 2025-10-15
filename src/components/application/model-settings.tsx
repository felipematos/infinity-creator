"use client"

import React, { useState, useMemo } from 'react';
import { Layers, ChevronDown, ChevronUp, DollarSign, Image, Video } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/shadcn-ui/card";
import { Badge } from "@/components/ui/shadcn-ui/badge";
import { Switch } from "@/components/ui/shadcn-ui/switch";
import { Button } from "@/components/ui/shadcn-ui/button";
import { Input } from "@/components/ui/shadcn-ui/input";
import { Separator } from "@/components/ui/shadcn-ui/separator";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/shadcn-ui/collapsible";
import { useProviderSettings } from '@/hooks/useProviderSettings';
import { all_image_model, all_video_model, ModelSeriesSetting } from '@/lib/ai-model-setting/commonModel';
import { useTranslation } from 'react-i18next';

interface ModelSettingsProps {
  className?: string;
  initialExpandedModelId?: string;
}

interface ModelCardProps {
  model: ModelSeriesSetting;
  type: 'image' | 'video';
  isEnabled: boolean;
  onToggle: (enabled: boolean) => void;
}

function ModelCard({ model, type, isEnabled, onToggle, initialExpanded = false }: ModelCardProps & { initialExpanded?: boolean }) {
  const { t } = useTranslation();
  const [isExpanded, setIsExpanded] = useState(initialExpanded);

  // Scroll into view if initially expanded
  const cardRef = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    if (initialExpanded && cardRef.current) {
      setTimeout(() => {
        cardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 100);
    }
  }, [initialExpanded]);

  const providerNames = model.provider?.join(', ') || 'Unknown';
  const costInfo = model.pricing;

  return (
    <Card ref={cardRef} className={`transition-all ${isEnabled ? '' : 'opacity-60'} ${initialExpanded ? 'ring-2 ring-primary' : ''}`}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <CardTitle className="text-base">{model.label}</CardTitle>
              {model.badge && model.badge.map((badge, idx) => (
                <Badge key={idx} variant="secondary" className="text-xs">
                  {badge}
                </Badge>
              ))}
            </div>
            <CardDescription className="text-xs mt-1 line-clamp-2">
              {model.description || t('components:model-settings.noDescription')}
            </CardDescription>

            {/* Type, Provider, and Cost Info */}
            <div className="flex items-center gap-3 mt-2 flex-wrap text-xs text-muted-foreground">
              <div className="flex items-center gap-1">
                {type === 'image' ? (
                  <Image className="h-3 w-3" />
                ) : (
                  <Video className="h-3 w-3" />
                )}
                <span>{type === 'image' ? t('components:model-settings.textToImage') : t('components:model-settings.textToVideo')}</span>
              </div>
              <div className="flex items-center gap-1">
                <Layers className="h-3 w-3" />
                <span>{providerNames}</span>
              </div>
              {costInfo && (
                <div className="flex items-center gap-1">
                  <DollarSign className="h-3 w-3" />
                  <span>
                    ${costInfo.amount}/{costInfo.unit}
                  </span>
                </div>
              )}
            </div>
          </div>

          <Switch
            checked={isEnabled}
            onCheckedChange={onToggle}
          />
        </div>
      </CardHeader>

      {/* Expandable Details Section */}
      <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
        <CardContent className="pt-0">
          <CollapsibleTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-between p-2 h-auto"
            >
              <span className="text-xs font-medium">
                {isExpanded ? t('components:model-settings.hideDetails') : t('components:model-settings.showDetails')}
              </span>
              {isExpanded ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </Button>
          </CollapsibleTrigger>

          <CollapsibleContent className="space-y-3 mt-3">
            <Separator />

            {/* Full Description */}
            {model.description && (
              <div>
                <h4 className="text-sm font-semibold mb-1">{t('components:model-settings.description')}</h4>
                <p className="text-xs text-muted-foreground">{model.description}</p>
              </div>
            )}

            {/* Pricing Details */}
            {costInfo && (
              <div>
                <h4 className="text-sm font-semibold mb-1">{t('components:model-settings.pricing')}</h4>
                <div className="text-xs text-muted-foreground space-y-1">
                  <p>${costInfo.amount} per {costInfo.unit}</p>
                  {costInfo.description && <p>{costInfo.description}</p>}
                  {costInfo.resolutionTiers && (
                    <div className="mt-2">
                      <p className="font-medium">{t('components:model-settings.resolutionTiers')}:</p>
                      <ul className="list-disc list-inside ml-2">
                        {Object.entries(costInfo.resolutionTiers).map(([resolution, price]) => (
                          <li key={resolution}>{resolution}: ${price}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Supported Aspect Ratios */}
            {model.supportedAspectRatios && model.supportedAspectRatios.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold mb-1">{t('components:model-settings.supportedAspectRatios')}</h4>
                <div className="flex flex-wrap gap-1">
                  {model.supportedAspectRatios.map((ratio, idx) => (
                    <Badge key={idx} variant="outline" className="text-xs">
                      {ratio}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Custom Parameters */}
            {model.customParameters && model.customParameters.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold mb-1">{t('components:model-settings.parameters')}</h4>
                <div className="space-y-2">
                  {model.customParameters.map((param, idx) => (
                    <div key={idx} className="text-xs">
                      <p className="font-medium">{param.label}</p>
                      <p className="text-muted-foreground">
                        {t('components:model-settings.type')}: {param.type} | {t('components:model-settings.default')}: {String(param.defaultValue)}
                      </p>
                      {param.description && (
                        <p className="text-muted-foreground">{param.description}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Tags */}
            {model.tag && model.tag.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold mb-1">{t('components:model-settings.tags')}</h4>
                <div className="flex flex-wrap gap-1">
                  {model.tag.map((tag, idx) => (
                    <Badge key={idx} variant="outline" className="text-xs">
                      {tag}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {/* API Info */}
            {model.apiInput && (
              <div>
                <h4 className="text-sm font-semibold mb-1">{t('components:model-settings.apiEndpoint')}</h4>
                <p className="text-xs text-muted-foreground font-mono">
                  {model.apiInput.endpoint || t('components:model-settings.dynamic')}
                </p>
              </div>
            )}
          </CollapsibleContent>
        </CardContent>
      </Collapsible>
    </Card>
  );
}

export function ModelSettings({ className, initialExpandedModelId }: ModelSettingsProps) {
  const { t } = useTranslation();
  const {
    modelTogglesConfig,
    toggleModel,
    isModelEnabled,
  } = useProviderSettings();

  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'image' | 'video'>('all');

  // Combine all models with their enabled state
  const allModels = useMemo(() => {
    const imageModels = all_image_model.map(model => ({
      ...model,
      type: 'image' as const,
      isEnabled: model.provider?.some(provider =>
        isModelEnabled(provider as any, model.id)
      ) ?? true,
    }));

    const videoModels = all_video_model.map(model => ({
      ...model,
      type: 'video' as const,
      isEnabled: model.provider?.some(provider =>
        isModelEnabled(provider as any, model.id)
      ) ?? true,
    }));

    return [...imageModels, ...videoModels];
  }, [isModelEnabled]);

  // Auto-set filter type based on initial expanded model
  React.useEffect(() => {
    if (initialExpandedModelId) {
      const model = allModels.find(m => m.id === initialExpandedModelId);
      if (model) {
        setFilterType(model.type);
      }
    }
  }, [initialExpandedModelId, allModels]);

  // Filter models based on search and type
  const filteredModels = useMemo(() => {
    return allModels.filter(model => {
      const matchesSearch = searchQuery === '' ||
        model.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
        model.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        model.tag?.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase())) ||
        model.provider?.some(provider => provider.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesType = filterType === 'all' || model.type === filterType;

      return matchesSearch && matchesType;
    });
  }, [allModels, searchQuery, filterType]);

  const handleModelToggle = (model: ModelSeriesSetting, type: 'image' | 'video', enabled: boolean) => {
    // Toggle for all providers that support this model
    model.provider?.forEach(provider => {
      toggleModel(provider as any, model.id, type, enabled);
    });
  };

  const imageCount = allModels.filter(m => m.type === 'image').length;
  const videoCount = allModels.filter(m => m.type === 'video').length;
  const enabledCount = allModels.filter(m => m.isEnabled).length;

  return (
    <div className={className}>
      <div className="space-y-4">
        {/* Header */}
        <div>
          <h3 className="text-lg font-semibold mb-2">{t('components:model-settings.title')}</h3>
          <p className="text-sm text-muted-foreground">
            {t('components:model-settings.description')}
          </p>
          <div className="flex gap-2 mt-2">
            <Badge variant="secondary">
              {enabledCount}/{allModels.length} {t('components:model-settings.enabled')}
            </Badge>
            <Badge variant="outline">
              {imageCount} {t('components:model-settings.image')}
            </Badge>
            <Badge variant="outline">
              {videoCount} {t('components:model-settings.video')}
            </Badge>
          </div>
        </div>

        {/* Search and Filter */}
        <div className="flex gap-2 flex-wrap">
          <Input
            placeholder={t('components:model-settings.searchPlaceholder')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="flex-1 min-w-[200px]"
          />
          <div className="flex gap-1">
            <Button
              variant={filterType === 'all' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilterType('all')}
            >
              {t('components:model-settings.all')}
            </Button>
            <Button
              variant={filterType === 'image' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilterType('image')}
            >
              <Image className="h-4 w-4 mr-1" />
              {t('components:model-settings.image')}
            </Button>
            <Button
              variant={filterType === 'video' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilterType('video')}
            >
              <Video className="h-4 w-4 mr-1" />
              {t('components:model-settings.video')}
            </Button>
          </div>
        </div>

        {/* Models Grid */}
        <div className="grid grid-cols-1 gap-3 max-h-[500px] overflow-y-auto pr-2">
          {filteredModels.length > 0 ? (
            filteredModels.map((model) => (
              <ModelCard
                key={model.id}
                model={model}
                type={model.type}
                isEnabled={model.isEnabled}
                onToggle={(enabled) => handleModelToggle(model, model.type, enabled)}
                initialExpanded={initialExpandedModelId === model.id}
              />
            ))
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              {t('components:model-settings.noModelsFound')}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
