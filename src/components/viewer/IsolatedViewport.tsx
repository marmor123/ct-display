import { useEffect, useRef, useState } from 'react';
import { ViewerManager } from '@/services/render/ViewerManager';
import { TabId } from '@/store/viewerStore';
import { cn } from '@/utils/cn';

interface IsolatedViewportProps {
  tabId: TabId;
  isActive: boolean;
  className?: string;
}

export function IsolatedViewport({ tabId, isActive, className }: IsolatedViewportProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const managerRef = useRef<ViewerManager | null>(null);
  const isActiveRef = useRef(isActive);
  const [initError, setInitError] = useState<string | null>(null);
  
  // Keep ref in sync for use in initialization
  isActiveRef.current = isActive;

  useEffect(() => {
    if (!containerRef.current) return;

    // Create manager instance but don't initialize WebGL yet
    const manager = new ViewerManager(tabId);
    managerRef.current = manager;
    
    // Only initialize WebGL context if this tab is active
    // Inactive tabs will initialize when they become active (lazy loading)
    if (isActiveRef.current) {
      manager.initialize(containerRef.current);
      // Check for initialization error (set by manager if WebGL fails)
      if (manager.initError) {
        setInitError(manager.initError);
      }
    }

    return () => {
      manager.destroy();
      managerRef.current = null;
    };
  }, [tabId]);

  // Handle Pause/Resume based on active state
  useEffect(() => {
    const manager = managerRef.current;
    if (!manager) return;

    if (isActive) {
      // Check for existing error
      if (manager.initError) {
        setInitError(manager.initError);
        return;
      }
      
      // Initialize if not yet initialized (lazy initialization for inactive tabs)
      if (!manager.isInitialized() && containerRef.current) {
        manager.initialize(containerRef.current);
        // Check for initialization error
        if (manager.initError) {
          setInitError(manager.initError);
          return;
        }
      }
      
      // Use requestAnimationFrame to ensure DOM has updated before resize
      requestAnimationFrame(() => {
          manager.resize();
          manager.resumeRendering();
          
          // Double-check resize after a delay for any layout shifts
          setTimeout(() => {
              manager.resize();
          }, 50);
      });
    } else {
      manager.pauseRendering();
    }
  }, [isActive, tabId]);

  // Show error state if initialization failed
  if (initError) {
    return (
      <div className={cn("w-full h-full bg-black flex items-center justify-center", className)}>
        <div className="text-center p-4">
          <div className="text-red-500 text-lg mb-2">⚠️ WebGL Error</div>
          <div className="text-white/70 text-sm max-w-md">{initError}</div>
          <div className="text-white/50 text-xs mt-4">
            Your browser may not support WebGL or GPU resources are exhausted.
            <br />
            Try: chrome://flags → Enable "Override software rendering list"
          </div>
        </div>
      </div>
    );
  }

  return (
    <div 
      className={cn(
        "w-full h-full bg-black relative overflow-hidden", 
        className,
        // Use visibility:hidden (not display:none) to preserve layout and VTK canvas
        !isActive && "invisible pointer-events-none"
      )}
      style={{
        // Ensure the container always has dimensions even when hidden
        position: isActive ? 'relative' : 'absolute',
        inset: isActive ? undefined : 0,
      }}
    >
      <div ref={containerRef} className="w-full h-full" />
      
      {/* Overlay to identify tab debug info */}
      <div className="absolute top-2 left-2 text-white/30 text-xs pointer-events-none">
        Tab: {tabId} {isActive ? '(Active)' : '(Paused)'}
      </div>
    </div>
  );
}
