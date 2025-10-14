# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Infinite Canvas AI Omnigen is an infinite canvas image and video editor with comprehensive AI model integration. Built on Next.js 15 with React 19, it uses React Konva for high-performance 2D canvas rendering and integrates with fal.ai for AI-powered generation capabilities. The project supports multiple languages and uses client-side API key management for direct AI model access.

## Development Commands

```bash
# Development
npm run dev          # Start development server on http://localhost:3000

# Production
npm run build        # Build for production
npm run start        # Start production server

# Code Quality
npm run lint         # Run ESLint
```

## Architecture Overview

### Tech Stack
- **Framework**: Next.js 15 (App Router) with React 19
- **Canvas**: React Konva for 2D rendering
- **AI Integration**: fal.ai SDK (client-side)
- **Video Processing**: ffmpeg.wasm (browser-based)
- **Styling**: Tailwind CSS v4 + Shadcn/ui components
- **Storage**: IndexedDB for media + localStorage for state
- **State Management**: Zustand with persist middleware
- **i18n**: next-i18n-router with react-i18next

### Project Structure

```
src/
├── app/                          # Next.js App Router
│   ├── [locale]/                 # Internationalized routes
│   │   ├── layout.tsx            # Locale-specific layout
│   │   └── page.tsx              # Main canvas page
│   └── layout.tsx                # Root layout
├── components/
│   ├── canvas/                   # Canvas-related components
│   │   ├── BaseCanva.tsx         # Core canvas component
│   │   ├── CanvasImage*.tsx      # Image rendering & editing
│   │   ├── CanvasVideo*.tsx      # Video rendering & playback
│   │   ├── functions/            # Canvas utilities
│   │   │   └── canvasFunctions.ts # Event handlers, transformations
│   │   └── *Dialog.tsx           # Modal dialogs for editing
│   ├── application/              # Main app features
│   │   ├── ai-multi-generator-canva.tsx # AI generation interface
│   │   ├── recent-generation.tsx        # Generation history
│   │   └── setting-dialog.tsx           # Settings UI
│   ├── ui/                       # Reusable UI components
│   │   └── shadcn-ui/            # Shadcn components
│   ├── provider/                 # Context providers
│   │   ├── TranslationsProvider.tsx # i18n provider
│   │   └── AnalyzeProvider.tsx      # Analytics
│   └── basicLayout/              # Layout components
│       └── LanguageSelector.tsx  # Language switcher
├── hooks/
│   └── stores/                   # Zustand stores
│       ├── user-setting.ts       # User settings store (persistent + temporary)
│       └── user-generation.ts    # Generation tasks & history
├── lib/
│   ├── ai-model-setting/         # AI model configurations
│   │   ├── modelSetting.ts       # Model registry & lookup
│   │   ├── commonModel.ts        # Model definitions
│   │   └── aspectRatio.ts        # Aspect ratio presets
│   ├── i18n/                     # Internationalization
│   │   ├── i18nConfig.ts         # Locale configuration
│   │   └── i18n.ts               # i18n initialization
│   ├── storage.ts                # IndexedDB wrapper for canvas data
│   └── utils.ts                  # Common utilities
├── server-action/
│   └── ai-generation/            # AI generation handlers
│       ├── falGen_client.ts      # Client-side fal.ai integration
│       ├── falGen.ts             # Server-side fal.ai (legacy)
│       └── schema/               # Zod schemas
├── utils/
│   ├── canvas/                   # Canvas utilities
│   ├── handleGeneration/         # Generation processing
│   │   ├── handleFal.ts          # Image generation
│   │   └── handleFalVideo.ts     # Video generation
│   └── tools/                    # Helper utilities
├── types/
│   └── canvas.ts                 # Canvas type definitions
├── locales/                      # Translation files
│   └── [locale]/                 # Per-locale JSON files
│       ├── components.json
│       ├── pageInfo.json
│       └── app/generator.json
└── style/
    └── globals.css               # Global styles
```

## Key Architecture Patterns

### Canvas System
The infinite canvas is built on React Konva with a multi-layer architecture:
- **BaseCanva.tsx**: Main canvas component managing viewport, state, and event handlers
- **CanvasImage/Video components**: Individual renderable items with transformations
- **canvasFunctions.ts**: Pure functions for mouse/touch events, zooming, panning
- State stored in Zustand + IndexedDB for persistence

### Storage Architecture
Two-tier storage system:
1. **IndexedDB** (via `lib/storage.ts`):
   - Stores binary media data (images up to 20MB, videos up to 60MB)
   - Managed by `CanvasStorage` class
   - Handles media lifecycle (save, get, delete, cleanup)

2. **localStorage**:
   - Canvas state (element positions, transforms, viewport)
   - User settings (via `user-setting.ts` store)
   - Generation history (via `user-generation.ts` store)

### State Management with Zustand

#### User Settings Store (`hooks/stores/user-setting.ts`)
Dual-mode store with persistent and temporary settings:
- **Persistent settings**: Saved to localStorage indefinitely (e.g., API keys, preferences)
- **Temporary settings**: In-memory with TTL (default 2h), not persisted (e.g., session tokens)
- API: `setSetting(key, value, { persistent: true/false, ttl?: number })`

#### Generation Store (`hooks/stores/user-generation.ts`)
Manages AI generation lifecycle:
- **Active tasks**: Tracks concurrent generation jobs with status (preprocessing → generating → completed)
- **Recent generations**: History with expiration times
- **Temporary generations**: Session-only results
- Enforces concurrency limits based on subscription level

### AI Integration
Client-side AI generation flow:
1. User configures model/prompt in `ai-multi-generator-canva.tsx`
2. Model settings fetched from `lib/ai-model-setting/modelSetting.ts`
3. API call made via `server-action/ai-generation/falGen_client.ts`
4. fal.ai SDK uses user's API key from localStorage
5. Results processed by `utils/handleGeneration/handleFal.ts`
6. Images/videos added to canvas via `CanvasStorage`

### Internationalization
- 9 supported languages (en, zh-CN, zh-TW, ja, fr, de, es, ko, pt)
- Route-based locale detection: `/[locale]/page`
- Translation files in `src/locales/[locale]/`
- Three namespaces: `pageInfo`, `components`, `app/generator`
- Server-side translation loading in layout, client-side usage via `TranslationsProvider`

## Important Implementation Details

### Canvas Event Handling
All canvas interactions go through functions in `components/canvas/functions/canvasFunctions.ts`:
- `handleMouseDown/Move/Up`: Desktop interactions
- `handleTouchStart/Move/End`: Mobile interactions
- `handleWheel`: Zoom with pinch support
- State updates are batched for performance

### Media Processing
- **Images**: Compressed with `browser-image-compression` before storage
- **Videos**: Processed with ffmpeg.wasm for trimming/frame extraction
- **File uploads**: Handled by `handleFileUploadUtil` with type detection
- All media stored in IndexedDB with metadata

### Generation Task Lifecycle
```typescript
// 1. Start task (returns generationId or null if limit reached)
const genId = createGenerationStore.getState().startGeneration({
  prompt: "...",
  model: "model_id",
  type: "image"
});

// 2. Update status as processing
updateGenerationStatus(genId, GenerationStatus.GENERATING, { predictionId: "..." });

// 3. Complete and remove from active tasks
completeGeneration(genId);

// 4. Add to history
setRecentGenerations([result], isTemporary);
```

### Type Definitions
Key types in `src/types/canvas.ts`:
- `PlacedImage`: Canvas image with transform, crop, metadata
- `PlacedVideo`: Extends PlacedImage with playback controls
- `HistoryState`: Undo/redo state snapshot
- `CanvasViewport`: Camera position and zoom

### Webpack Configuration
Special configuration in `next.config.ts`:
- Client-side fallbacks for Node.js modules (fs, net, dns, etc.)
- Canvas aliasing disabled to prevent conflicts
- FFmpeg.wasm integration
- Server actions body size limit: 4MB

## Code Style Guidelines

From `.cursor/rules/project-code-rule.mdc`:
- **Code comments**: Written in English
- **External text/UI**: Written in Simplified Chinese (translate to target locale via i18n)
- Use TypeScript strict mode
- Prefer functional components with hooks

## Model Configuration

AI models are defined in `src/lib/ai-model-setting/commonModel.ts` with structure:
```typescript
interface ModelSeriesSetting {
  id: string;                    // Unique model identifier
  label: string;                 // Display name
  apiInput: {
    endpoint: string;            // fal.ai API endpoint
    inputSchema: ApiInputSchema; // Input parameter mapping
  };
  tag?: string[];               // Searchable tags
  badge?: string[];             // UI badges (e.g., "free to try")
}
```

To add a new model:
1. Add definition to `common_model_serise_setting` in `commonModel.ts`
2. Define input schema with parameter mappings
3. Model will be automatically available in UI

## Testing Considerations

When testing:
- IndexedDB initialization happens async - wait for `canvasStorage.init()`
- Canvas rendering requires DOM - use proper React testing setup
- Mock fal.ai client for generation tests
- Test with different locales by changing route parameter
- Zustand stores can be reset between tests

## Performance Optimization

- Images lazy-loaded with React Konva's caching
- Viewport culling for off-screen elements
- Debounced autosave for canvas state
- Expired items automatically cleaned from stores
- Use `useMemo`/`useCallback` for expensive canvas calculations

## Common Pitfalls

1. **Don't store large data in Zustand**: Use IndexedDB via `canvasStorage` for media
2. **Always check for browser environment**: Many features (IndexedDB, localStorage) fail on server
3. **Handle expired items**: Call `clearExpiredItems()` and `clearExpiredTasks()` periodically
4. **API keys**: User provides own key, stored in localStorage (client-side only)
5. **Locale handling**: Always use `await params.locale` in App Router (Next.js 15 async params)
6. **Canvas coordinates**: Transform between screen space and canvas space based on viewport

## Environment Setup

No environment variables required for basic functionality. Optional:
- Custom fal.ai proxy configuration
- Analytics keys (via `AnalyzeProvider`)

Users provide their own fal.ai API keys through the settings UI.
