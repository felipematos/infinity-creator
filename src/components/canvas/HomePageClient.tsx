"use client";

import { useState, lazy, Suspense, useEffect } from 'react';
import { RecentGeneration_tmp } from '@/components/application/recent-generation';
import CanvasWrapper from '@/components/canvas/CanvasWrapper';
import AiMultiGeneratorApp from '@/components/application/ai-multi-generator-canva';

const CanvasSidebar = lazy(() => import('@/components/canvas/CanvasSidebar').then(mod => ({ default: mod.CanvasSidebar })));

interface HomePageClientProps {
  locale: string;
}

export function HomePageClient({ locale }: HomePageClientProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [currentCanvasId, setCurrentCanvasId] = useState('canvas-1');
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div>Loading canvas...</div>
      </div>
    );
  }

  return (
    <>
      <div className="min-h-screen flex mx-auto flex-col relative">
        {/* Canvas Sidebar */}
        <Suspense fallback={<div>Loading...</div>}>
          <CanvasSidebar
            isOpen={sidebarOpen}
            onToggle={() => setSidebarOpen(!sidebarOpen)}
            onCanvasSelect={setCurrentCanvasId}
            currentCanvasId={currentCanvasId}
          />
        </Suspense>

        {/* Canvas container - takes full viewport height */}
        <div className="flex-1">
          <CanvasWrapper
            containerHeight="100vh"
            canvasId={currentCanvasId}
          />
        </div>

        {/* AI Generation Panel - Floating at bottom */}
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 max-w-4xl w-full px-4">
          <AiMultiGeneratorApp />
        </div>

        <RecentGeneration_tmp />

      </div>
    </>
  );
}