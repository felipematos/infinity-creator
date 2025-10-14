"use client";

import { useState, lazy, Suspense, useEffect } from 'react';
import { RecentGeneration_tmp } from '@/components/application/recent-generation';
import LanguageSelector from '@/components/basicLayout/LanguageSelector';
import CanvasWrapper from '@/components/canvas/CanvasWrapper';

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
      <div className="min-h-screen flex mx-auto flex-col px-2 py-8 relative">
        {/* Language Selector - Top Right */}
        <div className="absolute top-4 right-4 z-50">
          <LanguageSelector currentLocale={locale} />
        </div>

        {/* Canvas Sidebar */}
        <Suspense fallback={<div>Loading...</div>}>
          <CanvasSidebar
            isOpen={sidebarOpen}
            onToggle={() => setSidebarOpen(!sidebarOpen)}
            onCanvasSelect={setCurrentCanvasId}
            currentCanvasId={currentCanvasId}
          />
        </Suspense>

        {/* Canvas container - takes most of the available space */}
        <div className="flex-1">
          <CanvasWrapper
            containerHeight="calc(100vh - 50px)"
            canvasId={currentCanvasId}
          />
        </div>

        <RecentGeneration_tmp />

      </div>
    </>
  );
}