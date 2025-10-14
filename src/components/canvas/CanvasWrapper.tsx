'use client';

import dynamic from 'next/dynamic';

// Dynamically import BaseCanva to avoid SSR issues with Konva
const BaseCanva = dynamic(() => import('./BaseCanva'), {
  ssr: false,
  loading: () => <div className="w-full h-full flex items-center justify-center">Loading canvas...</div>
});

interface CanvasWrapperProps {
  containerHeight?: string | number;
  canvasId?: string;
}

export default function CanvasWrapper({ containerHeight, canvasId }: CanvasWrapperProps) {
  return (
    <BaseCanva containerHeight={containerHeight} canvasId={canvasId} />
  );
}