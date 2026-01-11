/**
 * Segmentation Viewport Component
 * Feature: 005-totalsegmentator-integration
 * 
 * Dedicated viewport for rendering anatomical structure meshes.
 * Uses SegmentationViewerManager instead of the generic ViewerManager.
 */

import { useEffect, useRef } from 'react';
import { SegmentationViewerManager } from '@/services/segmentation/SegmentationViewerManager';
import { cn } from '@/utils/cn';

interface SegmentationViewportProps {
  isActive: boolean;
  className?: string;
}

export function SegmentationViewport({ isActive, className }: SegmentationViewportProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const managerRef = useRef<SegmentationViewerManager | null>(null);
  const isActiveRef = useRef(isActive);
  
  // Keep ref in sync for use in initialization
  isActiveRef.current = isActive;

  useEffect(() => {
    if (!containerRef.current) return;

    // Create dedicated segmentation viewer manager
    const manager = new SegmentationViewerManager();
    managerRef.current = manager;
    
    // Only initialize WebGL context if this tab is active (lazy loading)
    if (isActiveRef.current) {
      manager.initialize(containerRef.current);
    }

    return () => {
      manager.destroy();
      managerRef.current = null;
    };
  }, []);

  // Handle Pause/Resume based on active state
  useEffect(() => {
    const manager = managerRef.current;
    if (!manager) return;

    if (isActive) {
      // Initialize if not yet initialized (lazy initialization for inactive tabs)
      if (!manager.isInitialized() && containerRef.current) {
        manager.initialize(containerRef.current);
      }
      
      requestAnimationFrame(() => {
        manager.resize();
        manager.resumeRendering();
        
        setTimeout(() => {
          manager.resize();
        }, 50);
      });
    } else {
      manager.pauseRendering();
    }
  }, [isActive]);

  return (
    <div 
      className={cn(
        "w-full h-full bg-black relative overflow-hidden", 
        className,
        !isActive && "invisible pointer-events-none"
      )}
      style={{
        position: isActive ? 'relative' : 'absolute',
        inset: isActive ? undefined : 0,
      }}
    >
      <div ref={containerRef} className="w-full h-full" />
      
      {/* Debug overlay */}
      <div className="absolute top-2 left-2 text-white/30 text-xs pointer-events-none">
        Tab: view-segmentation {isActive ? '(Active)' : '(Paused)'}
      </div>
    </div>
  );
}
