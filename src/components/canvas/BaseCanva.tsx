"use client";

import React, { useEffect, useRef, useState, useCallback, useMemo } from "react";
import { Stage, Layer } from "react-konva";
import Konva from "konva";


import { CanvasImageEnhanced } from "./CanvasImageEnhanced";
import CanvasImageMetaDialog from "./CanvasImageMetaDialog";
import CanvasVideoMetaDialog from "./CanvasVideoMetaDialog";
import { ImageEditorDialog } from "./ImageEditorDialog";
import { ImageCropDialog } from "./ImageCropDialog";
import { CanvasVideo } from "./CanvasVideo";
import { VideoFrameExtractDialog } from "./VideoFrameExtractDialog";
import { TrimMediaDialog } from "./TrimMediaDialog";
import { ZoomControls } from "./ZoomControls";
import { VideoOverlays } from "./VideoOverlays";
import { ImageOverlays } from "./ImageOverlays";
import { MiniMap } from "./MiniMap";
import { CanvasContextMenu } from "./CanvasContextMenu";
import { SelectionBoxComponent } from "./SelectionBox";
import { PreviewPlaceholderComponent } from "./PreviewPlaceholder";
import {
  ContextMenu,
  ContextMenuTrigger,
} from "@/components/ui/shadcn-ui/context-menu";
import type { PlacedImage, PlacedVideo, HistoryState, PreviewPlaceholder } from "@/types/canvas";
import HelpPanel from "./HelpPanel";
import {
  handleCombineImages,
  handleWheel,
  handleMouseDown,
  handleMouseMove,
  handleMouseUp,
  handleFileUpload as handleFileUploadUtil,
  handleSelect,
  handleTouchStart as handleTouchStartUtil,
  handleTouchMove as handleTouchMoveUtil,
  handleTouchEnd as handleTouchEndUtil,
} from "./functions/canvasFunctions";





import { MobileToolbar } from "@/components/canvas/MobileToolbar";


import { useIsMobile } from "@/hooks/use-mobile";
import { ActiveTaskInCanvas } from '@/components/application/recent-generation';

import { handleImageRemoveBackground, handleImageUpcale } from "./functions/handleGeneration/handleImageUtils";




import { canvasStorage, type CanvasState, } from "@/lib/storage";
import {
  imageToCanvasElement,
  videoToCanvasElement,
} from "@/utils/canvas/canvas-utils"
import { normalizeToBase64 } from "@/utils/tools/ImagePreProcess";
import { findSettingByModelId } from "@/lib/ai-model-setting/modelSetting";
import { computePlacement } from "@/utils/tools/generationResultHelper";

import { Switch } from "@/components/ui/shadcn-ui/switch";
import { Label } from "@/components/ui/shadcn-ui/label";
import { Button } from "@/components/ui/shadcn-ui/button";

import {
  handleGenerationStart,
  handleGenerationComplete,
} from '@/utils/handleGeneration/imageQueuePersist'
import { useUserSettingStore } from '@/hooks/stores/user-setting';
import { useSettingValue } from '@/hooks/stores/user-setting';
import { Toaster, toast } from 'sonner';


interface CanvasProps {
  className?: string;
  containerHeight?: string | number;
  canvasId?: string;
}

export default function MinimalInfiniteCanvas({ className = "", containerHeight = "100vh", canvasId = "canvas-1" }: CanvasProps) {

  const isMobile = useIsMobile();
  /* ----------------------- user data ralated ----------------------- */
  const tempFalApiKey = useSettingValue<string>("falApiKey");
  // Get API key directly from store as fallback - use useMemo to make it reactive
  const apiKeyToUse = useMemo(() => {
    const directApiKey = useUserSettingStore.getState().getSetting('falApiKey') as string;
    return tempFalApiKey || directApiKey;
  }, [tempFalApiKey]);

  const handle_options = useMemo(() => ({
    isClient: true,
    customApiKey: apiKeyToUse,
  }), [apiKeyToUse]);




  const [isPureMode, setIsPureMode] = useState(false);


  /* ----------------------- state & refs ----------------------- */

  const [images, setImages] = useState<PlacedImage[]>([]);
  const [videos, setVideos] = useState<PlacedVideo[]>([]);
  const [hiddenVideoControlsIds, setHiddenVideoControlsIds] = useState<
    Set<string>
  >(new Set());
  const [isStorageLoaded, setIsStorageLoaded] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isDraggingImage, setIsDraggingImage] = useState(false);
  const [isDraggingVideo, setIsDraggingVideo] = useState(false);

  const [dragStartPositions, setDragStartPositions] = useState<Map<string, { x: number; y: number }>>(new Map());
  const [isSelecting, setIsSelecting] = useState(false);
  const [isDraggingCanvas, setIsDraggingCanvas] = useState(false);
  const [canvasDragStart, setCanvasDragStart] = useState({ x: 0, y: 0 });
  // history
  const [history, setHistory] = useState<HistoryState[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  // CanvasContextMenu 
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStatus, setGenerationStatus] = useState("");

  const [isolateInputValue, setIsolateInputValue] = useState("");
  const [isIsolating, setIsIsolating] = useState(false);
  const [isolateTarget, setIsolateTarget] = useState<string | null>(null);
  const [croppingImageId, setCroppingImageId] = useState<string | null>(null);
  const [selectionBox, setSelectionBox] = useState<{
    startX: number;
    startY: number;
    endX: number;
    endY: number;
    visible: boolean;
  }>({
    startX: 0,
    startY: 0,
    endX: 0,
    endY: 0,
    visible: false,
  });

  // Preview placeholder state
  const [previewPlaceholder, setPreviewPlaceholder] = useState<PreviewPlaceholder>({
    x: 0,
    y: 0,
    width: 0,
    height: 0,
    visible: false,
    text: "Generation result will display here",
    count: 1
  });


  const stageRef = useRef<Konva.Stage>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [canvasSize, setCanvasSize] = useState({
    width: 1200,
    height: 800,
  });
  const [isCanvasReady, setIsCanvasReady] = useState(false);
  const [viewport, setViewport] = useState({ x: 0, y: 0, scale: 1 });
  const [isClient, setIsClient] = useState(false);
  const isInitialMount = useRef(true);

  // Show preview placeholder for generation
  const showPreviewPlaceholder = useCallback((count: number = 1, text?: string) => {
    // Use the same placement logic as computePlacement for consistency
    const naturalWidth = 300; // Default width for preview
    const naturalHeight = 300; // Default height for preview
    const { x, y, width, height } = computePlacement(
      naturalWidth,
      naturalHeight,
      0, // First index for preview
      viewport,
      canvasSize
    );

    // Calculate total area needed for multiple items
    const totalWidth = count > 1 ? width + (count - 1) * 20 : width;
    const totalHeight = count > 1 ? height + (count - 1) * 20 : height;

    setPreviewPlaceholder({
      x,
      y,
      width: totalWidth,
      height: totalHeight,
      visible: true,
      text: text || "Generation result will display here",
      count
    });
  }, [viewport, canvasSize]);

  // Hide preview placeholder
  const hidePreviewPlaceholder = useCallback(() => {
    setPreviewPlaceholder(prev => ({ ...prev, visible: false }));
  }, []);
  // Mobile touch helpers
  const [lastTouchDistance, setLastTouchDistance] = useState<number | null>(null);
  const [lastTouchCenter, setLastTouchCenter] = useState<{ x: number; y: number } | null>(null);
  const [isTouchingImage, setIsTouchingImage] = useState(false);

  // Meta dialog state
  const [metaDialogOpen, setMetaDialogOpen] = useState(false);
  const [metaDialogImage, setMetaDialogImage] = useState<PlacedImage | null>(null);
  const [metaDialogMeta, setMetaDialogMeta] = useState<Record<string, unknown> | null>(null);
  const [metaDialogVideoOpen, setMetaDialogVideoOpen] = useState(false);
  const [metaDialogVideo, setMetaDialogVideo] = useState<PlacedVideo | null>(null);



  // Image editor dialog state
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editorTargetImage, setEditorTargetImage] = useState<PlacedImage | null>(null);
  const [isCropOpen, setIsCropOpen] = useState(false);
  const [cropTargetImage, setCropTargetImage] = useState<PlacedImage | null>(null);
  const [isVideoFrameDialogOpen, setIsVideoFrameDialogOpen] = useState(false);
  const [isTrimMediaDialogOpen, setIsTrimMediaDialogOpen] = useState(false);
  const [processTargetVideo, setProcessTargetVideo] = useState<PlacedVideo | null>(null);

  const isDragging = useMemo(() => {
    return isDraggingCanvas || isDraggingImage || isDraggingVideo;
  }, [isDraggingCanvas, isDraggingImage, isDraggingVideo]);

  // when the outer menu or double-clicking sets the croppingImageId, open a new Crop Dialog
  useEffect(() => {
    if (!croppingImageId) return;
    const img = images.find((i) => i.id === croppingImageId);
    if (img) {
      setCropTargetImage(img);
      setIsCropOpen(true);
    }
    // reset old state, avoid outer component thinking it is still cropping
    setCroppingImageId(null);
  }, [croppingImageId, images]);


  useEffect(() => {
    setIsClient(true);
    const updateDimensions = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        setCanvasSize({
          width: rect.width,
          height: rect.height
        });
      } else {
        // Fallback to window dimensions if container not available
        setCanvasSize({
          width: window.innerWidth,
          height: window.innerHeight - 200 // Reserve space for header/footer
        });
      }
    };

    updateDimensions();
    window.addEventListener('resize', updateDimensions);

    // Use ResizeObserver for more accurate container size tracking
    let resizeObserver: ResizeObserver;
    if (containerRef.current && window.ResizeObserver) {
      resizeObserver = new ResizeObserver(updateDimensions);
      resizeObserver.observe(containerRef.current);
    }

    return () => {
      window.removeEventListener('resize', updateDimensions);
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
    };
  }, [])
  // Prevent body scrolling on mobile
  useEffect(() => {
    if (isPureMode) {
      // Prevent scrolling on mobile when in pure mode
      document.body.style.overflow = "hidden";
      document.body.style.position = "fixed";
      document.body.style.width = "100%";
      document.body.style.height = "100%";
    } else {
      // Restore normal scrolling when not in pure mode
      document.body.style.overflow = "";
      document.body.style.position = "";
      document.body.style.width = "";
      document.body.style.height = "";
    }

    // Cleanup function: always restore original styles when component unmounts
    return () => {
      document.body.style.overflow = "";
      document.body.style.position = "";
      document.body.style.width = "";
      document.body.style.height = "";
    };
  }, [isPureMode]);
  // Save state to history
  const saveToHistory = useCallback(() => {
    const newState = {
      images: [...images],
      videos: [...videos],
      selectedIds: [...selectedIds],
    };
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(newState);
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  }, [images, videos, selectedIds, history, historyIndex]);

  // Undo
  const undo = useCallback(() => {
    if (historyIndex > 0) {
      const prevState = history[historyIndex - 1];
      setImages(prevState.images);
      setVideos(prevState.videos || []);
      setSelectedIds(prevState.selectedIds);
      setHistoryIndex(historyIndex - 1);
    }
  }, [history, historyIndex]);

  // Redo
  const redo = useCallback(() => {
    if (historyIndex < history.length - 1) {
      const nextState = history[historyIndex + 1];
      setImages(nextState.images);
      setVideos(nextState.videos || []);
      setSelectedIds(nextState.selectedIds);
      setHistoryIndex(historyIndex + 1);
    }
  }, [history, historyIndex]);

  // Save initial state
  useEffect(() => {
    if (history.length === 0) {
      saveToHistory();
    }
  }, []);

  // Set canvas ready state after mount
  useEffect(() => {
    // Only set canvas ready after we have valid dimensions
    if (canvasSize.width > 0 && canvasSize.height > 0) {
      setIsCanvasReady(true);
    }
  }, [canvasSize]);

  // Update canvas size on window resize
  useEffect(() => {
    const updateCanvasSize = () => {
      setCanvasSize({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    };

    // Set initial size
    updateCanvasSize();

    // Update on resize
    window.addEventListener("resize", updateCanvasSize);
    return () => window.removeEventListener("resize", updateCanvasSize);
  }, []);
  /* ----------------------- storage ---------------------------- */
  // Save current state to storage
  const saveToStorage = useCallback(async () => {
    if (typeof window === 'undefined') return; // Skip on server
    
    try {
      // setIsSaving(true);

      // Save canvas state (positions, transforms, etc.)
      const canvasState: CanvasState = {
        elements: [
          ...images.map(imageToCanvasElement),
          ...videos.map(videoToCanvasElement),
        ],
        backgroundColor: "#ffffff",
        lastModified: Date.now(),
        viewport: viewport,
      };
      canvasStorage.saveCanvasState(canvasState, canvasId);

      // Save actual image data to IndexedDB
      for (const image of images) {
        // Skip if it's a placeholder for generation
        if (
          image.src.startsWith("data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP")
        )
          continue;

        // Check if we already have this image stored
        const existingImage = await canvasStorage.getImage(image.id);
        if (!existingImage) {
          const base64 = await normalizeToBase64([image.src]);
          await canvasStorage.saveImage(base64[0], image.id, image?.meta || {});
        }
      }

      // Save video data to IndexedDB
      for (const video of videos) {
        // Skip if it's a placeholder for generation
        if (
          video.src.startsWith("data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP")
        )
          continue;

        // Check if we already have this video stored
        const existingVideo = await canvasStorage.getVideo(video.id);
        if (!existingVideo) {

          const base64 = await normalizeToBase64([video.src]);

          await canvasStorage.saveVideo(base64[0], video.duration, video.id, video?.isAudio, video?.meta);
        }
      }

      // Clean up unused images and videos
      await canvasStorage.cleanupOldData();

      // Brief delay to show the indicator
      // setTimeout(() => setIsSaving(false), 300);
    } catch (error) {
      console.error("Failed to save to storage:", error);
      // setIsSaving(false);
    }
  }, [images, videos, viewport]);

  // Load state from storage
  const loadFromStorage = useCallback(async () => {
    if (typeof window === 'undefined') {
      // On server, just set loaded state without actually loading
      setIsStorageLoaded(true);
      return;
    }
    
    try {
      const canvasState = canvasStorage.getCanvasState(canvasId);
      if (!canvasState) {
        setIsStorageLoaded(true);
        return;
      }

      const loadedImages: PlacedImage[] = [];
      const loadedVideos: PlacedVideo[] = [];

      for (const element of canvasState.elements) {
        if (element.type === "image" && element.imageId) {
          const imageData = await canvasStorage.getImage(element.imageId);

          if (imageData) {
            loadedImages.push({
              id: element.id,
              src: imageData.originalDataUrl,
              x: element.transform.x,
              y: element.transform.y,
              width: element.width || 300,
              height: element.height || 300,
              rotation: element.transform.rotation,
              ...(element.transform.cropBox && {
                cropX: element.transform.cropBox.x,
                cropY: element.transform.cropBox.y,
                cropWidth: element.transform.cropBox.width,
                cropHeight: element.transform.cropBox.height,
              }),
              meta: imageData?.meta,
            });
          }
        } else if (element.type === "video" && element.videoId) {
          const videoData = await canvasStorage.getVideo(element.videoId);

          if (videoData) {
            loadedVideos.push({
              id: element.id,
              src: videoData.originalDataUrl,
              x: element.transform.x,
              y: element.transform.y,
              width: element.width || 300,
              height: element.height || 300,
              rotation: element.transform.rotation,
              isVideo: true,
              duration: element.duration || videoData.duration,
              currentTime: element.currentTime || 0,
              isPlaying: element.isPlaying || false,
              volume: element.volume || 1,
              muted: element.muted || false,
              isLoaded: false, // Initialize as not loaded
              ...(element.transform.cropBox && {
                cropX: element.transform.cropBox.x,
                cropY: element.transform.cropBox.y,
                cropWidth: element.transform.cropBox.width,
                cropHeight: element.transform.cropBox.height,
              }),
              meta: videoData?.meta,
              isAudio: videoData?.isAudio,
            });
          }
        } else if (element.type === "audio" && element.videoId) {
          const videoData = await canvasStorage.getVideo(element.videoId);
          if (videoData) {
            loadedVideos.push({
              id: element.id,
              src: videoData.originalDataUrl,
              x: element.transform.x,
              y: element.transform.y,
              width: element.width || 300,
              height: element.height || 300,
              rotation: element.transform.rotation,
              isVideo: false,
              duration: element.duration || videoData.duration,
              currentTime: element.currentTime || 0,
              isPlaying: element.isPlaying || false,
              volume: element.volume || 1,
              muted: element.muted || false,
              isLoaded: false, // Initialize as not loaded
              ...(element.transform.cropBox && {
                cropX: element.transform.cropBox.x,
                cropY: element.transform.cropBox.y,
                cropWidth: element.transform.cropBox.width,
                cropHeight: element.transform.cropBox.height,
              }),
              meta: videoData?.meta,
              isAudio: true,
            });
          }
        }
      }

      // Set loaded images and videos
      if (loadedImages.length > 0) {
        setImages(loadedImages);
      }

      if (loadedVideos.length > 0) {
        setVideos(loadedVideos);
      }

      // Restore viewport if available
      if (canvasState.viewport) {
        setViewport(canvasState.viewport);
      }
    } catch (error) {
      console.error("Failed to load from storage:", error);
      toast.error("Failed to restore canvas");
    } finally {
      setIsStorageLoaded(true);
    }
  }, [canvasId]);

  // Load from storage on mount with error handling
  useEffect(() => {
    const loadStorage = async () => {
      try {
        await loadFromStorage();
      } catch (error) {
        console.error('Failed to load from storage:', error);
        // Set storage as loaded even if it fails to prevent infinite loading
        setIsStorageLoaded(true);
      }
    };
    loadStorage();
  }, []); // Only run on mount

  // Auto-save to storage when images change (with debounce)
  useEffect(() => {
    if (!isStorageLoaded) return; // Don't save until we've loaded

    const timeoutId = setTimeout(() => {
      saveToStorage();
    }, 1000); // Save after 1 second of no changes

    return () => clearTimeout(timeoutId);
  }, [images, videos, viewport, isStorageLoaded, saveToStorage]);

  // Initialize default canvas only on first load
  useEffect(() => {
    if (typeof window === 'undefined') return; // Skip on server
    if (!isStorageLoaded) return;

    // Check if this specific canvas has any saved state
    const canvasState = canvasStorage.getCanvasState(canvasId);
    if (canvasState) return; // Canvas already has saved state

    // Check if we've already initialized this canvas
    const hasInitialized = localStorage.getItem(`canvas-initialized-${canvasId}`);
    if (hasInitialized) return;

    // Initialize empty canvas for first-time load
    const initializeCanvas = async () => {
      try {
        console.log(`Initializing canvas ${canvasId} for the first time...`);

        const emptyCanvas = {
          state: {
            elements: [],
            backgroundColor: "#ffffff",
            lastModified: Date.now(),
            viewport: { x: 0, y: 0, scale: 1 }
          },
          images: [],
          videos: []
        };

        // Save the empty canvas state
        canvasStorage.saveCanvasState(emptyCanvas.state, canvasId);

        // Mark this canvas as initialized
        localStorage.setItem(`canvas-initialized-${canvasId}`, 'true');

        console.log(`Canvas ${canvasId} initialized successfully`);
      } catch (err) {
        console.error(`Failed to initialize canvas ${canvasId}:`, err);
      }
    };

    initializeCanvas();
  }, [isStorageLoaded, canvasId]);

  // Reload canvas data when canvasId changes
  useEffect(() => {
    // Skip on initial mount - let the initial load effect handle it
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }

    // Clear current canvas content
    setImages([]);
    setVideos([]);
    setSelectedIds([]);
    setIsStorageLoaded(false);

    // Load new canvas data
    const reloadStorage = async () => {
      try {
        const canvasState = canvasStorage.getCanvasState(canvasId);
        if (!canvasState) {
          setIsStorageLoaded(true);
          return;
        }

        const loadedImages: PlacedImage[] = [];
        const loadedVideos: PlacedVideo[] = [];

        for (const element of canvasState.elements) {
          if (element.type === "image" && element.imageId) {
            const imageData = await canvasStorage.getImage(element.imageId);

            if (imageData) {
              loadedImages.push({
                id: element.id,
                src: imageData.originalDataUrl,
                x: element.transform.x,
                y: element.transform.y,
                width: element.width || 300,
                height: element.height || 300,
                rotation: element.transform.rotation,
                ...(element.transform.cropBox && {
                  cropX: element.transform.cropBox.x,
                  cropY: element.transform.cropBox.y,
                  cropWidth: element.transform.cropBox.width,
                  cropHeight: element.transform.cropBox.height,
                }),
                meta: imageData?.meta,
              });
            }
          } else if (element.type === "video" && element.videoId) {
            const videoData = await canvasStorage.getVideo(element.videoId);

            if (videoData) {
              loadedVideos.push({
                id: element.id,
                src: videoData.originalDataUrl,
                x: element.transform.x,
                y: element.transform.y,
                width: element.width || 300,
                height: element.height || 300,
                rotation: element.transform.rotation,
                isVideo: true,
                duration: element.duration || videoData.duration,
                currentTime: element.currentTime || 0,
                isPlaying: element.isPlaying || false,
                volume: element.volume || 1,
                muted: element.muted || false,
                isLoaded: false,
                ...(element.transform.cropBox && {
                  cropX: element.transform.cropBox.x,
                  cropY: element.transform.cropBox.y,
                  cropWidth: element.transform.cropBox.width,
                  cropHeight: element.transform.cropBox.height,
                }),
                meta: videoData?.meta,
                isAudio: videoData?.isAudio,
              });
            }
          } else if (element.type === "audio" && element.videoId) {
            const videoData = await canvasStorage.getVideo(element.videoId);
            if (videoData) {
              loadedVideos.push({
                id: element.id,
                src: videoData.originalDataUrl,
                x: element.transform.x,
                y: element.transform.y,
                width: element.width || 300,
                height: element.height || 300,
                rotation: element.transform.rotation,
                isVideo: false,
                duration: element.duration || videoData.duration,
                currentTime: element.currentTime || 0,
                isPlaying: element.isPlaying || false,
                volume: element.volume || 1,
                muted: element.muted || false,
                isLoaded: false,
                ...(element.transform.cropBox && {
                  cropX: element.transform.cropBox.x,
                  cropY: element.transform.cropBox.y,
                  cropWidth: element.transform.cropBox.width,
                  cropHeight: element.transform.cropBox.height,
                }),
                meta: videoData?.meta,
                isAudio: true,
              });
            }
          }
        }

        // Set loaded images and videos
        if (loadedImages.length > 0) {
          setImages(loadedImages);
        }

        if (loadedVideos.length > 0) {
          setVideos(loadedVideos);
        }

        // Restore viewport if available
        if (canvasState.viewport) {
          setViewport(canvasState.viewport);
        }
      } catch (error) {
        console.error('Failed to reload canvas:', canvasId, error);
      } finally {
        setIsStorageLoaded(true);
      }
    };

    reloadStorage();
  }, [canvasId]); // Only depend on canvasId changes


  /* ----------------------- helpers ---------------------------- */

  const handleExportCanvasData = useCallback(async () => {
    try {
      const data = await canvasStorage.exportCanvasData();
      const json = JSON.stringify(data, null, 2);
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      a.href = url;
      a.download = `canvas_export_${timestamp}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success('Exported successfully, download started');
    } catch (error) {
      console.error('Failed to export canvas data:', error);
      toast.error('Export failed, please try again');
    }
  }, []);
  // Validate imported canvas data format
  const validateCanvasData = (data: any): data is { state: any; images: any[]; videos?: any[] } => {
    if (!data || typeof data !== 'object') return false;
    
    // Check required fields
    if (!data.state || typeof data.state !== 'object') return false;
    if (!Array.isArray(data.images)) return false;
    
    // Validate state structure
    const state = data.state;
    if (!Array.isArray(state.elements) || typeof state.lastModified !== 'number') return false;
    
    // Validate images array
    for (const image of data.images) {
      if (!image.id || typeof image.id !== 'string') return false;
      if (!image.originalDataUrl || typeof image.originalDataUrl !== 'string') return false;
      if (typeof image.createdAt !== 'number') return false;
    }
    
    // Validate videos array if present
    if (data.videos) {
      if (!Array.isArray(data.videos)) return false;
      for (const video of data.videos) {
        if (!video.id || typeof video.id !== 'string') return false;
        if (!video.originalDataUrl || typeof video.originalDataUrl !== 'string') return false;
        if (typeof video.createdAt !== 'number') return false;
      }
    }
    
    return true;
  };

  const handleImportCanvasData = useCallback(async () => {
    try {
      // Create file input element
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.json,application/json';
      input.style.display = 'none';
      
      // Handle file selection
      const fileSelected = new Promise<File | null>((resolve) => {
        input.onchange = (e) => {
          const file = (e.target as HTMLInputElement).files?.[0] || null;
          resolve(file);
        };
        input.oncancel = () => resolve(null);
      });
      
      // Trigger file picker
      document.body.appendChild(input);
      input.click();
      
      const file = await fileSelected;
      document.body.removeChild(input);
      
      if (!file) {
        toast.info('No file selected');
        return;
      }
      
      // Validate file type
      if (!file.name.toLowerCase().endsWith('.json')) {
        toast.error('Please select a JSON file');
        return;
      }
      
      // Read and parse file
      const fileContent = await file.text();
      let importData;
      
      try {
        importData = JSON.parse(fileContent);
      } catch (parseError) {
        toast.error('Invalid file format, please select a valid JSON file');
        return;
      }
      
      // Validate data structure
      if (!validateCanvasData(importData)) {
        toast.error('File data format does not match, please select a file generated by the export function');
        return;
      }
      
      // Import the data
      await canvasStorage.importCanvasData(importData, canvasId);
      loadFromStorage();
      toast.success('Import successful! Canvas data has been restored');
      
    } catch (error) {
      console.error('Failed to import canvas data:', error);
      toast.error('Import failed, please check the file format and try again');
    }
  }, [loadFromStorage]);


  const handleDelete = () => {
    // Save to history before deleting
    saveToHistory();
    setImages((prev) => prev.filter((img) => !selectedIds.includes(img.id)));
    setVideos((prev) => prev.filter((vid) => !selectedIds.includes(vid.id)));
    setSelectedIds([]);
  };
  const handleDuplicate = () => {
    // Save to history before duplicating
    saveToHistory();

    // Duplicate selected images
    const selectedImages = images.filter((img) => selectedIds.includes(img.id));
    const newImages = selectedImages.map((img) => ({
      ...img,
      id: `img-${Date.now()}-${Math.random()}`,
      x: img.x + 20,
      y: img.y + 20,
    }));

    // Duplicate selected videos
    const selectedVideos = videos.filter((vid) => selectedIds.includes(vid.id));
    const newVideos = selectedVideos.map((vid) => ({
      ...vid,
      id: `vid-${Date.now()}-${Math.random()}`,
      x: vid.x + 20,
      y: vid.y + 20,
      // Reset playback state for duplicated videos
      currentTime: 0,
      isPlaying: false,
    }));

    // Update both arrays
    setImages((prev) => [...prev, ...newImages]);
    setVideos((prev) => [...prev, ...newVideos]);

    // Select all duplicated items
    const newIds = [
      ...newImages.map((img) => img.id),
      ...newVideos.map((vid) => vid.id),
    ];
    setSelectedIds(newIds);
  };



  const selectAllItems = useCallback(() => {
    setSelectedIds(images.map(img => img.id).concat(videos.map(vid => vid.id)));
    // toast.info(`Selected ${images.length + videos.length} elements`);
  }, [images, videos]);

  // 取消选择
  const clearSelection = useCallback(() => {
    setSelectedIds([]);
  }, []);

  // Group drag move handler: move all selected items (images + videos) together
  const onGroupDragMove = useCallback(
    (activeId: string, nodeX: number, nodeY: number) => {
      const startPosOfActive = dragStartPositions.get(activeId);
      if (!startPosOfActive) return;

      const deltaX = nodeX - startPosOfActive.x;
      const deltaY = nodeY - startPosOfActive.y;

      setImages((prev) =>
        prev.map((img) => {
          if (!selectedIds.includes(img.id)) return img;
          const imgStartPos = dragStartPositions.get(img.id);
          if (!imgStartPos) return img;
          if (img.id === activeId) {
            return { ...img, x: nodeX, y: nodeY };
          }
          return { ...img, x: imgStartPos.x + deltaX, y: imgStartPos.y + deltaY };
        }),
      );

      setVideos((prev) =>
        prev.map((vid) => {
          if (!selectedIds.includes(vid.id)) return vid;
          const vidStartPos = dragStartPositions.get(vid.id);
          if (!vidStartPos) return vid;
          if (vid.id === activeId) {
            return { ...vid, x: nodeX, y: nodeY };
          }
          return { ...vid, x: vidStartPos.x + deltaX, y: vidStartPos.y + deltaY };
        }),
      );
    },
    [dragStartPositions, setImages, setVideos, selectedIds],
  );





  const handleImageEditor = useCallback((id: string) => {
    const img = images.find(i => i.id === id);
    if (!img) return;
    setEditorTargetImage(img);
    setIsEditorOpen(true);
  }, [images]);


  const handleOpenVideoFrameExtract = useCallback((videoId: string) => {
    const vid = videos.find(v => v.id === videoId) || null;
    if (!vid) return;
    setProcessTargetVideo(vid);
    setIsVideoFrameDialogOpen(true);
  }, [videos]);

  const handleOpenTrimMedia = useCallback((videoId: string) => {
    const vid = videos.find(v => v.id === videoId) || null;
    if (!vid) return;
    setProcessTargetVideo(vid);
    setIsTrimMediaDialogOpen(true);
  }, [videos]);

  // 图层管理函数

  const sendToFront = useCallback(() => {
    if (selectedIds.length === 0) return;

    const includesImage = images.some((img) => selectedIds.includes(img.id));
    const includesVideo = videos.some((vid) => selectedIds.includes(vid.id));

    saveToHistory();

    if (includesImage && !includesVideo) {
      setImages((prev) => {
        const selectedImages = selectedIds
          .map((id) => prev.find((img) => img.id === id))
          .filter(Boolean) as PlacedImage[];
        const remainingImages = prev.filter((img) => !selectedIds.includes(img.id));
        return [...remainingImages, ...selectedImages];
      });
    } else if (includesVideo && !includesImage) {
      setVideos((prev) => {
        const selectedVideos = selectedIds
          .map((id) => prev.find((v) => v.id === id))
          .filter(Boolean) as PlacedVideo[];
        const remainingVideos = prev.filter((v) => !selectedIds.includes(v.id));
        return [...remainingVideos, ...selectedVideos];
      });
    }
  }, [selectedIds, images, videos, saveToHistory]);

  const sendToBack = useCallback(() => {
    if (selectedIds.length === 0) return;

    const includesImage = images.some((img) => selectedIds.includes(img.id));
    const includesVideo = videos.some((vid) => selectedIds.includes(vid.id));

    saveToHistory();

    if (includesImage && !includesVideo) {
      setImages((prev) => {
        const selectedImages = selectedIds
          .map((id) => prev.find((img) => img.id === id))
          .filter(Boolean) as PlacedImage[];
        const remainingImages = prev.filter((img) => !selectedIds.includes(img.id));
        return [...selectedImages, ...remainingImages];
      });
    } else if (includesVideo && !includesImage) {
      setVideos((prev) => {
        const selectedVideos = selectedIds
          .map((id) => prev.find((v) => v.id === id))
          .filter(Boolean) as PlacedVideo[];
        const remainingVideos = prev.filter((v) => !selectedIds.includes(v.id));
        return [...selectedVideos, ...remainingVideos];
      });
    }
  }, [selectedIds, images, videos, saveToHistory]);

  const bringForward = useCallback(() => {
    if (selectedIds.length === 0) return;

    const includesImage = images.some((img) => selectedIds.includes(img.id));
    const includesVideo = videos.some((vid) => selectedIds.includes(vid.id));

    saveToHistory();

    if (includesImage && !includesVideo) {
      setImages((prev) => {
        const result = [...prev];
        for (let i = result.length - 2; i >= 0; i--) {
          if (selectedIds.includes(result[i].id) && !selectedIds.includes(result[i + 1].id)) {
            [result[i], result[i + 1]] = [result[i + 1], result[i]];
          }
        }
        return result;
      });
    } else if (includesVideo && !includesImage) {
      setVideos((prev) => {
        const result = [...prev];
        for (let i = result.length - 2; i >= 0; i--) {
          if (selectedIds.includes(result[i].id) && !selectedIds.includes(result[i + 1].id)) {
            [result[i], result[i + 1]] = [result[i + 1], result[i]];
          }
        }
        return result;
      });
    }
  }, [selectedIds, images, videos, saveToHistory]);

  const sendBackward = useCallback(() => {
    if (selectedIds.length === 0) return;

    const includesImage = images.some((img) => selectedIds.includes(img.id));
    const includesVideo = videos.some((vid) => selectedIds.includes(vid.id));

    saveToHistory();

    if (includesImage && !includesVideo) {
      setImages((prev) => {
        const result = [...prev];
        for (let i = 1; i < result.length; i++) {
          if (selectedIds.includes(result[i].id) && !selectedIds.includes(result[i - 1].id)) {
            [result[i], result[i - 1]] = [result[i - 1], result[i]];
          }
        }
        return result;
      });
    } else if (includesVideo && !includesImage) {
      setVideos((prev) => {
        const result = [...prev];
        for (let i = 1; i < result.length; i++) {
          if (selectedIds.includes(result[i].id) && !selectedIds.includes(result[i - 1].id)) {
            [result[i], result[i - 1]] = [result[i - 1], result[i]];
          }
        }
        return result;
      });
    }
  }, [selectedIds, images, videos, saveToHistory]);

  const handleFileUpload = (
    files: FileList | null,
    position?: { x: number; y: number },
  ) => {
    handleFileUploadUtil(files, position, viewport, canvasSize, setImages, setVideos);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();

    // Get drop position relative to the stage
    const stage = stageRef.current;
    if (stage) {
      const container = stage.container();
      const rect = container.getBoundingClientRect();
      const dropPosition = {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      };
      handleFileUpload(e.dataTransfer.files, dropPosition);
    } else {
      handleFileUpload(e.dataTransfer.files);
    }
  };

  // keyboard shortcut handle
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Check if target is an input element
      const isInputElement =
        e.target && (e.target as HTMLElement).matches("input, textarea");

      // select all Ctrl+A
      if ((e.ctrlKey || e.metaKey) && e.key === 'a' && !isInputElement) {
        e.preventDefault();
        selectAllItems();
      }
      // undo Ctrl+Z
      else if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      }
      // redo Ctrl+Y or Ctrl+Shift+Z
      else if (
        ((e.ctrlKey || e.metaKey) && e.key === 'y') ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'z')
      ) {
        e.preventDefault();
        redo();
      }
      // delete Deletee/Backspace .key === 'Delete'
      else if ((e.key === 'Delete' || e.key === 'Backspace') && !isInputElement) {
        e.preventDefault();
        handleDelete();
      }
      // copy Ctrl+D
      else if ((e.ctrlKey || e.metaKey) && (e.key === 'd' || e.key === 'v') && !isInputElement) {
        e.preventDefault();
        handleDuplicate();
      }
      // cancel selection Escape
      else if (e.key === 'Escape') {
        e.preventDefault();
        clearSelection();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectAllItems, handleDelete, handleDuplicate, clearSelection, undo, redo]);

  // Touch event handlers for mobile (pinch-to-zoom + pan) moved to canvasFunctions

  /* ----------------------- image utils handle ----------------------- */
  const handleCanvasImageRemoveBackground = async (image: PlacedImage) => {

    const model_id = "image-remove-bg-imageutils"
    const model_setting = findSettingByModelId(model_id)
    if (!model_setting) {
      toast.error("Model not found")
      return
    }
    if (!handle_options.customApiKey) {
      toast.error("API key is required")
      return
    }
    let generationId = crypto.randomUUID();
    try {
      generationId = handleGenerationStart(
        {
          prompt: "remove background",
          model_id: model_id,
          type: "image",
        },
      ) as string;
      if (!generationId) {
        throw new Error('You have reached the maximum number of concurrent generations');
      }

      showPreviewPlaceholder(1, "Removing background...");
      setGenerationStatus?.('')
      await handleImageRemoveBackground({
        image,
        setImages,
        viewport,
        canvasSize,
        setGenerationStatus,
        options: handle_options,
      });


    } catch (err: any) {
      toast.error(err?.message || 'Some Unkonw erro happened');
      console.error('imageUpScale error', err)
      setGenerationStatus?.(err?.message || 'Some Unkonw erro happened')
    } finally {
      handleGenerationComplete(
        generationId,
      );
      // Hide preview placeholder after generation completes
      hidePreviewPlaceholder();
    }

  }
  const handleCanvasImageUpcale = async (image: PlacedImage) => {

    const model_id = "image-upscale-recraft-crisp"
    const model_setting = findSettingByModelId(model_id)
    if (!model_setting) {
      toast.error("Model not found")
      return
    }
    if (!handle_options.customApiKey) {
      toast.error("API key is required")
      return
    }
    let generationId = crypto.randomUUID();
    try {
      generationId = handleGenerationStart(
        {
          prompt: "upscale image",
          model_id: model_id,
          type: "image",
        }) as string;
      if (!generationId) {
        throw new Error('You have reached the maximum number of concurrent generations');
      }

      showPreviewPlaceholder(1, "Generating...");
      setGenerationStatus?.('')
      await handleImageUpcale({
        image,
        setImages,
        viewport,
        canvasSize,
        setGenerationStatus,
        options: handle_options,
      });
    } catch (err: any) {
      toast.error(err?.message || 'Some Unkonw erro happened');
      console.error('imageUpScale error', err)
      setGenerationStatus?.(err?.message || 'Some Unkonw erro happened')

    } finally {
      handleGenerationComplete(
        generationId,
      );
      // Hide preview placeholder after generation completes
      hidePreviewPlaceholder();
    }
  }
  /* ----------------------- JSX ------------------------------- */
  if (!isClient) {
    return (
      <div
        className={`w-full flex items-center justify-center border rounded-lg ${className}`}
        style={{ height: containerHeight }}
      >
        <div className="">Loading...</div>
      </div>
    );
  }

  return (
    <div className="w-full h-full relative select-none">
      <Toaster
        position="top-center"

        offset={{ top: '30%' }}
        richColors

      />
      {/* !isMobile || */}
      {true && (
        <div
          ref={containerRef}
          className={`relative bg-background rounded-lg overflow-hidden w-full ${className}`}
          style={{ height: containerHeight }}
          // onDrop={e => {
          //   e.preventDefault();
          //   if (e.dataTransfer.files) addFiles(e.dataTransfer.files);
          // }}
          onDrop={handleDrop}
          onDragOver={(e) => e.preventDefault()}
          onDragEnter={(e) => e.preventDefault()}
          onDragLeave={(e) => e.preventDefault()}
        >
          <ContextMenu
            onOpenChange={(open) => {
              if (!open) {

              }
            }}
          >
            <ContextMenuTrigger asChild>
              <div
                className="relative bg-background canvas-dot-grid overflow-hidden w-full h-full"
                style={{
                  height: `${canvasSize.height}px`,
                  width: `${canvasSize.width}px`,
                  minHeight: `${canvasSize.height}px`,
                  minWidth: `${canvasSize.width}px`,
                  cursor: "default",
                  WebkitTouchCallout: "none",
                  touchAction: "none",
                }}
              >
                <Stage
                  ref={stageRef}
                  width={canvasSize.width}
                  height={canvasSize.height}
                  x={viewport.x}
                  y={viewport.y}
                  scaleX={viewport.scale}
                  scaleY={viewport.scale}
                  draggable={false}
                  onMouseDown={(e) => handleMouseDown(e, stageRef, viewport, setIsDraggingCanvas, setCanvasDragStart, clearSelection, setIsSelecting, setSelectionBox)}
                  onMouseMove={(e) => handleMouseMove(e, stageRef, isDraggingCanvas, canvasDragStart, setViewport, setCanvasDragStart, isSelecting, viewport, setSelectionBox)}
                  onMouseUp={(e) => handleMouseUp(isDraggingCanvas, setIsDraggingCanvas, isSelecting, selectionBox, images, videos, setSelectedIds, toast, setIsSelecting, setSelectionBox)}
                  onTouchStart={(e) => handleTouchStartUtil(
                    e,
                    stageRef,
                    viewport,
                    images,
                    setLastTouchDistance,
                    setLastTouchCenter,
                    setIsTouchingImage
                  )}
                  onTouchMove={(e) => handleTouchMoveUtil(
                    e,
                    stageRef,
                    viewport,
                    setViewport,
                    lastTouchDistance,
                    lastTouchCenter,
                    setLastTouchDistance,
                    setLastTouchCenter,
                    isSelecting,
                    isDraggingImage,
                    isTouchingImage
                  )}
                  onTouchEnd={(e) => handleTouchEndUtil(
                    e,
                    setLastTouchDistance,
                    setLastTouchCenter,
                    setIsTouchingImage
                  )}
                  onContextMenu={e => {
                    // check if clicked image
                    const stage = e.target.getStage();
                    if (!stage) return;

                    const point = stage.getPointerPosition();
                    if (!point) return;

                    // convert to canvas coordinate
                    const canvasPoint = {
                      x: (point.x - viewport.x) / viewport.scale,
                      y: (point.y - viewport.y) / viewport.scale,
                    };

                    // check if clicked image (check from back to front, get the topmost image)
                    const clickedImage = [...images].reverse().find((img) => {
                      return (
                        canvasPoint.x >= img.x &&
                        canvasPoint.x <= img.x + img.width &&
                        canvasPoint.y >= img.y &&
                        canvasPoint.y <= img.y + img.height
                      );
                    });

                    if (clickedImage) {
                      if (!selectedIds.includes(clickedImage.id)) {
                        // if clicked image is not selected, only select that image
                        setSelectedIds([clickedImage.id]);
                      }
                      // keep current selection for multi-select context menu
                    }
                  }}
                  onWheel={(e) => handleWheel(e, stageRef, viewport, setViewport)}
                >
                  <Layer>
                    {/* selection box */}
                    <SelectionBoxComponent selectionBox={selectionBox} />

                    {/* preview placeholder */}
                    <PreviewPlaceholderComponent
                      placeholder={previewPlaceholder}
                      viewport={viewport}
                    />

                    {/* render images */}
                    {images.map((image) => (
                      <CanvasImageEnhanced
                        key={image.id}
                        image={image}
                        isSelected={selectedIds.includes(image.id)}
                        onSelect={(e) => handleSelect(image.id, e, setSelectedIds)}
                        onChange={(newAttrs) => {
                          setImages((prev) =>
                            prev.map((img) =>
                              img.id === image.id ? { ...img, ...newAttrs } : img,
                            ),
                          );
                        }}
                        // onDoubleClick={() => {
                        //   setCroppingImageId(image.id);
                        //   const img = images.find(i => i.id === image.id);
                        //   if (!img) return;
                        //   setCropTargetImage(img);
                        //   setIsCropOpen(true);
                        // }}
                        onDragStart={() => {
                          // if dragging unselected item, only select that item
                          let currentSelectedIds = selectedIds;
                          if (!selectedIds.includes(image.id)) {
                            currentSelectedIds = [image.id];
                            setSelectedIds(currentSelectedIds);
                          }

                          setIsDraggingImage(true);
                          // save positions of all selected items
                          const positions = new Map<string, { x: number; y: number }>();
                          currentSelectedIds.forEach((id) => {
                            const img = images.find((i) => i.id === id);
                            if (img) {
                              positions.set(id, { x: img.x, y: img.y });
                              return;
                            }
                            const vid = videos.find((v) => v.id === id);
                            if (vid) {
                              positions.set(id, { x: vid.x, y: vid.y });
                            }
                          });
                          setDragStartPositions(positions);
                        }}
                        onDragEnd={() => {
                          setIsDraggingImage(false);
                          saveToHistory();
                          setDragStartPositions(new Map());
                        }}
                        selectedIds={selectedIds}
                        images={images}
                        setImages={setImages}
                        isDraggingImage={isDraggingImage}
                        isCroppingImage={croppingImageId === image.id}
                        dragStartPositions={dragStartPositions}
                        onGroupDragMove={onGroupDragMove}

                      />
                    ))}


                    {/* Render videos */}
                    {videos
                      .filter((video) => {
                        // Performance optimization: only render visible videos
                        const buffer = 100; // pixels buffer
                        const viewBounds = {
                          left: -viewport.x / viewport.scale - buffer,
                          top: -viewport.y / viewport.scale - buffer,
                          right:
                            (canvasSize.width - viewport.x) / viewport.scale +
                            buffer,
                          bottom:
                            (canvasSize.height - viewport.y) /
                            viewport.scale +
                            buffer,
                        };

                        return !(
                          video.x + video.width < viewBounds.left ||
                          video.x > viewBounds.right ||
                          video.y + video.height < viewBounds.top ||
                          video.y > viewBounds.bottom
                        );
                      })
                      .map((video) => (
                        <CanvasVideo
                          key={video.id}
                          video={video}
                          isSelected={selectedIds.includes(video.id)}
                          onSelect={(e) => handleSelect(video.id, e, setSelectedIds)}
                          onChange={(newAttrs) => {
                            setVideos((prev) =>
                              prev.map((vid) =>
                                vid.id === video.id
                                  ? { ...vid, ...newAttrs }
                                  : vid,
                              ),
                            );
                          }}
                          onDragStart={() => {
                            // If dragging a selected item in a multi-selection, keep the selection
                            // If dragging an unselected item, select only that item
                            let currentSelectedIds = selectedIds;
                            if (!selectedIds.includes(video.id)) {
                              currentSelectedIds = [video.id];
                              setSelectedIds(currentSelectedIds);
                            }

                            setIsDraggingVideo(true);
                            // Hide video controls during drag
                            setHiddenVideoControlsIds(
                              (prev) => new Set([...prev, video.id]),
                            );
                            // Save positions of all selected items
                            const positions = new Map<
                              string,
                              { x: number; y: number }
                            >();
                            currentSelectedIds.forEach((id) => {
                              const vid = videos.find((v) => v.id === id);
                              if (vid) {
                                positions.set(id, { x: vid.x, y: vid.y });
                                return;
                              }
                              const img = images.find((i) => i.id === id);
                              if (img) {
                                positions.set(id, { x: img.x, y: img.y });
                              }
                            });
                            setDragStartPositions(positions);
                          }}
                          onGroupDragMove={onGroupDragMove}
                          onDragEnd={() => {
                            setIsDraggingVideo(false);
                            // Show video controls after drag ends
                            setHiddenVideoControlsIds((prev) => {
                              const newSet = new Set(prev);
                              newSet.delete(video.id);
                              return newSet;
                            });
                            saveToHistory();
                            setDragStartPositions(new Map());
                          }}
                          selectedIds={selectedIds}
                          videos={videos}
                          setVideos={setVideos}
                          isDraggingVideo={isDraggingVideo}
                          isCroppingVideo={false}
                          dragStartPositions={dragStartPositions}
                          onResizeStart={() =>
                            setHiddenVideoControlsIds(
                              (prev) => new Set([...prev, video.id]),
                            )
                          }
                          onResizeEnd={() =>
                            setHiddenVideoControlsIds((prev) => {
                              const newSet = new Set(prev);
                              newSet.delete(video.id);
                              return newSet;
                            })
                          }

                        />
                      ))}

                  </Layer>
                </Stage>

                {/* Meta Dialog rendered outside of Konva tree */}
                {
                  metaDialogVideoOpen && (
                    <CanvasVideoMetaDialog
                      open={metaDialogVideoOpen}
                      onOpenChange={(open) => setMetaDialogVideoOpen(open)}
                      video={metaDialogVideo}
                      meta={metaDialogMeta}
                    />
                  )
                }
                {
                  metaDialogOpen && (
                    <CanvasImageMetaDialog
                      open={metaDialogOpen}
                      onOpenChange={(open) => setMetaDialogOpen(open)}
                      image={metaDialogImage}
                      meta={metaDialogMeta}
                    />
                  )
                }


                {editorTargetImage && (
                  <ImageEditorDialog
                    image={editorTargetImage}
                    setImages={setImages}
                    isOpen={isEditorOpen}
                    onClose={() => setIsEditorOpen(false)}
                  />
                )}
                {cropTargetImage && (
                  <ImageCropDialog
                    image={cropTargetImage}
                    setImages={setImages}
                    isOpen={isCropOpen}
                    onClose={() => setIsCropOpen(false)}
                  />
                )}
                {processTargetVideo && isVideoFrameDialogOpen && (
                  <VideoFrameExtractDialog
                    video={processTargetVideo}
                    setImages={setImages}
                    isOpen={isVideoFrameDialogOpen}
                    onClose={() => setIsVideoFrameDialogOpen(false)}
                  />
                )}
                {processTargetVideo && isTrimMediaDialogOpen && (
                  <TrimMediaDialog
                    video={processTargetVideo}
                    setVideos={setVideos}
                    isOpen={isTrimMediaDialogOpen}
                    onClose={() => setIsTrimMediaDialogOpen(false)}
                  />
                )}
              </div>
            </ContextMenuTrigger>
            <CanvasContextMenu
              selectedIds={selectedIds}
              images={images}
              videos={videos}
              isGenerating={isGenerating}
              handleDuplicate={handleDuplicate}
              handleCombineImages={() => handleCombineImages(selectedIds, images, setImages, setSelectedIds, saveToHistory)}
              handleDelete={handleDelete}
              handleRemoveImageBackground={handleCanvasImageRemoveBackground}
              handleImageUpcale={handleCanvasImageUpcale}

              setCroppingImageId={setCroppingImageId}
              sendToFront={sendToFront}
              sendToBack={sendToBack}
              bringForward={bringForward}
              sendBackward={sendBackward}
              onEditImage={handleImageEditor}
              onOpenVideoFrameExtract={handleOpenVideoFrameExtract}
              onOpenTrimMedia={handleOpenTrimMedia}
            />
          </ContextMenu>

          {/* zoom control */}
          <ZoomControls
            viewport={viewport}
            setViewport={setViewport}
            canvasSize={canvasSize}
            undo={undo}
            redo={redo}
            canUndo={historyIndex > 0}
            canRedo={historyIndex < history.length - 1}
          />

          {/* mini map */}
          <MiniMap
            images={images}
            videos={videos}
            viewport={viewport}
            canvasSize={canvasSize}
          />


          <div className="absolute top-4 left-4 z-10 flex flex-col gap-2 select-none hidden md:block">


            <div className="flex flex-col items-start justify-center gap-2 mt-4">
              {/* <div className="flex items-center space-x-2">
                <Switch id="pure-mode"
                  className='cursor-pointer'
                  checked={isPureMode}
                  onCheckedChange={(checked) => setIsPureMode(checked)}
                />
                <Label htmlFor="pure-mode">{isPureMode ? 'Fixed Mode' : 'Scroll Mode'}</Label>
              </div> */}

              <div className="flex items-center space-x-2 gap-2">
                <Switch id="preview-placeholder"
                  className='cursor-pointer'
                  checked={previewPlaceholder.visible}
                  onCheckedChange={(checked) => {
                    if (checked) {
                      showPreviewPlaceholder(1, "Generation result will display here");
                    } else {
                      hidePreviewPlaceholder();
                    }
                  }}
                />
                <Label htmlFor="preview-placeholder">Generation Area</Label>
              </div>

              <HelpPanel />
            </div>

          </div>
          <div className="absolute top-20  left-4 z-20 flex flex-col items-start gap-2">


            {/* Mobile tool icons - animated based on selection */}
            {
              isMobile && (
                <MobileToolbar
                  selectedIds={selectedIds}
                  images={images}
                  handleDuplicate={handleDuplicate}
                  handleCombineImages={() => handleCombineImages(selectedIds, images, setImages, setSelectedIds, saveToHistory)}
                  handleDelete={handleDelete}
                  setCroppingImageId={setCroppingImageId}
                  sendToFront={sendToFront}
                  sendToBack={sendToBack}
                  bringForward={bringForward}
                  sendBackward={sendBackward}
                  onEditImage={handleImageEditor}
                />
              )
            }

          </div>

          {/* Video Controls Overlays */}
          {
            (
              <VideoOverlays
                videos={videos}
                selectedIds={selectedIds}
                viewport={viewport}
                hiddenVideoControlsIds={hiddenVideoControlsIds}
                setVideos={setVideos}
                isDraggingVideo={isDragging}
                onRequestMetaDialog={(video, meta) => {
                  setMetaDialogVideo(video);
                  setMetaDialogMeta(meta);
                  setMetaDialogVideoOpen(true);
                }}
              />
            )
          }
          {
            (
              <ImageOverlays
                images={images}
                viewport={viewport}
                selectedIds={selectedIds}
                isDraggingImage={isDragging}
                onRequestMetaDialog={(img, meta) => {
                  setMetaDialogImage(img);
                  setMetaDialogMeta(meta);
                  setMetaDialogOpen(true);
                }}
              />
            )
          }



        </div>
      )
      }



      <div className="md:absolute md:top-1/2 md:left-4 md:-translate-y-1/2">
        <ActiveTaskInCanvas />
        {/* className="hidden md:block" */}
      </div>

    </div >

  );
}
