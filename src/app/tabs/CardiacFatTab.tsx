/**
 * Cardiac Fat Tab Component
 * Feature: 006-epicardial-fat-display
 * 
 * 5th tab for visualizing epicardial fat alongside heart chamber segmentations.
 * Uses HU thresholding (-190 to -30 HU) to detect adipose tissue.
 */

import { useCallback, useEffect, useRef, ErrorInfo, Component, ReactNode } from 'react';
import { useViewerStore } from '@/store/viewerStore';
import { CardiacFatManager } from '@/services/cardiacFat/CardiacFatManager';
import { HeartChamberDropZone } from '@/components/viewer/HeartChamberDropZone';
import { cn } from '@/utils/cn';

interface CardiacFatTabProps {
  className?: string;
}

/**
 * Error Boundary for Cardiac Fat Tab
 */
class CardiacFatErrorBoundary extends Component<
  { children: ReactNode; onReset: () => void },
  { hasError: boolean; error: Error | null }
> {
  constructor(props: { children: ReactNode; onReset: () => void }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[CardiacFatTab] Error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="absolute inset-0 flex items-center justify-center bg-background">
          <div className="text-center p-8 max-w-md">
            <div className="text-4xl mb-4">⚠️</div>
            <h2 className="text-xl font-bold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">
              {this.state.error?.message || 'An error occurred while loading cardiac fat analysis'}
            </p>
            <button
              onClick={() => {
                this.setState({ hasError: false, error: null });
                this.props.onReset();
              }}
              className="px-4 py-2 bg-primary text-primary-foreground rounded hover:bg-primary/90"
            >
              Try Again
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

/**
 * Internal viewport component for Cardiac Fat rendering
 */
function CardiacFatViewport({ isActive, className }: { isActive: boolean; className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const managerRef = useRef<CardiacFatManager | null>(null);
  const isActiveRef = useRef(isActive);
  const heartStructureCount = useViewerStore(s => s.cardiacFat.heartStructures.size);
  
  // Keep ref in sync for use in initialization
  isActiveRef.current = isActive;

  useEffect(() => {
    if (!containerRef.current) return;

    // Instantiate CardiacFatManager
    const manager = new CardiacFatManager();
    managerRef.current = manager;
    
    // Only initialize WebGL context if this tab is active (lazy loading)
    if (isActiveRef.current) {
      manager.initialize(containerRef.current);
    }

    return () => {
      manager.dispose();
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

  // Dynamic import of HeartChamberDropZone to avoid circular deps
  // const HeartChamberDropZone = require('@/components/viewer/HeartChamberDropZone').HeartChamberDropZone;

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
      
      {/* Heart Chamber Drop Zone */}
      {isActive && <HeartChamberDropZone />}
      
      {/* Tab identifier */}
      <div className="absolute top-2 left-2 text-white/30 text-xs pointer-events-none">
        Tab: view-cardiac-fat {isActive ? '(Active)' : '(Paused)'} | {heartStructureCount} structures
      </div>
    </div>
  );
}

export function CardiacFatTab({ className }: CardiacFatTabProps) {
  const activeTab = useViewerStore(s => s.activeTab);
  const isActive = activeTab === 'view-cardiac-fat';
  const isComputingMask = useViewerStore(s => s.cardiacFat.isComputingMask);
  const maskProgress = useViewerStore(s => s.cardiacFat.maskComputeProgress);
  const clearCardiacFat = useViewerStore(s => s.clearCardiacFat);

  const handleReset = useCallback(() => {
    clearCardiacFat();
  }, [clearCardiacFat]);

  // Keyboard shortcuts
  useEffect(() => {
    if (!isActive) return;

    const handleKeyDown = (_e: KeyboardEvent) => {
      // Reserved for future shortcuts
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isActive]);

  return (
    <CardiacFatErrorBoundary onReset={handleReset}>
      <CardiacFatViewport
        isActive={isActive}
        className={className}
      />
      
      {/* Processing indicator */}
      {isActive && isComputingMask && (
        <div className="absolute inset-0 bg-black/50 flex items-center justify-center z-20 pointer-events-none">
          <div className="bg-background p-4 rounded-lg shadow-lg">
            <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">
              Computing heart region mask... {maskProgress > 0 ? `${maskProgress}%` : ''}
            </p>
          </div>
        </div>
      )}
    </CardiacFatErrorBoundary>
  );
}

/**
 * Cardiac Fat Tab Sidebar
 * Uses CardiacFatControls component with HU sliders, constraint toggles, etc.
 */
export { CardiacFatControls as CardiacFatTabSidebar } from '@/components/viewer/controls/CardiacFatControls';
