/**
 * Segmentation Tab Component
 * Feature: 005-totalsegmentator-integration
 * 
 * 4th tab for visualizing TotalSegmentator anatomical structure segmentations.
 * Run TotalSegmentator locally: python -m totalsegmentator -i scan.nii.gz -o segmentations --fast
 */

import { useCallback, useEffect, ErrorInfo, Component, ReactNode } from 'react';
import { useViewerStore } from '@/store/viewerStore';
import { SegmentationViewport } from '@/components/viewer/SegmentationViewport';
import { StructureList } from '@/components/viewer/StructureList';
import { SegmentationDropZone } from '@/components/viewer/SegmentationDropZone';
import { MESH_QUALITY_SETTINGS, type MeshQuality } from '@/types/segmentation';

interface SegmentationTabProps {
  className?: string;
}

/**
 * Error Boundary for Segmentation Tab (T043)
 */
class SegmentationErrorBoundary extends Component<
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
    console.error('[SegmentationTab] Error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="absolute inset-0 flex items-center justify-center bg-background">
          <div className="text-center p-8 max-w-md">
            <div className="text-4xl mb-4">⚠️</div>
            <h2 className="text-xl font-bold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">
              {this.state.error?.message || 'An error occurred while loading segmentations'}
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

export function SegmentationTab({ className }: SegmentationTabProps) {
  const activeTab = useViewerStore(s => s.activeTab);
  const isActive = activeTab === 'view-segmentation';
  const isProcessing = useViewerStore(s => s.segmentation.isProcessing);
  const clearSegmentations = useViewerStore(s => s.clearSegmentations);
  const structures = useViewerStore(s => s.segmentation.structures);
  const setStructureVisibility = useViewerStore(s => s.setStructureVisibility);

  const handleReset = useCallback(() => {
    clearSegmentations();
  }, [clearSegmentations]);

  // T044: Keyboard shortcuts
  useEffect(() => {
    if (!isActive) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Escape: Hide all structures
      if (e.key === 'Escape') {
        structures.forEach((_, id) => {
          setStructureVisibility(id, false);
        });
      }
      
      // Ctrl+A: Select/show all structures
      if ((e.ctrlKey || e.metaKey) && e.key === 'a') {
        e.preventDefault();
        structures.forEach((_, id) => {
          setStructureVisibility(id, true);
        });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isActive, structures, setStructureVisibility]);

  return (
    <SegmentationErrorBoundary onReset={handleReset}>
      <SegmentationViewport
        isActive={isActive}
        className={className}
      />
      
      {/* Segmentation-specific drop zone overlay */}
      {isActive && <SegmentationDropZone />}
      
      {/* Processing indicator */}
      {isActive && isProcessing && (
        <div className="absolute inset-0 bg-black/50 flex items-center justify-center z-20 pointer-events-none">
          <div className="bg-background p-4 rounded-lg shadow-lg">
            <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">Processing segmentations...</p>
          </div>
        </div>
      )}
    </SegmentationErrorBoundary>
  );
}

/**
 * Sidebar controls for the Segmentation tab
 */
export function SegmentationTabSidebar() {
  const structureCount = useViewerStore(s => s.segmentation.structures.size);
  const meshQuality = useViewerStore(s => s.segmentation.meshQuality);
  const setMeshQuality = useViewerStore(s => s.setMeshQuality);
  
  const handleQualityChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setMeshQuality(e.target.value as MeshQuality);
  };
  
  return (
    <div className="flex flex-col gap-4">
      <div className="bg-background/90 backdrop-blur p-4 rounded-lg shadow-lg border">
        <h3 className="font-medium text-sm mb-2">Segmentation Viewer</h3>
        <p className="text-xs text-muted-foreground mb-3">
          {structureCount > 0 
            ? `${structureCount} structures loaded`
            : 'Drag & drop .nii.gz segmentation files'}
        </p>
        
        {/* Mesh Quality Selector */}
        <div>
          <label className="text-xs text-muted-foreground block mb-1">
            Mesh Quality
          </label>
          <select
            value={meshQuality}
            onChange={handleQualityChange}
            className="w-full px-2 py-1.5 text-xs rounded border bg-background"
          >
            {Object.entries(MESH_QUALITY_SETTINGS).map(([key, settings]) => (
              <option key={key} value={key}>
                {settings.label}
              </option>
            ))}
          </select>
          <p className="text-xs text-muted-foreground mt-1">
            Higher quality = more detail, slower loading
          </p>
        </div>
      </div>
      
      {structureCount > 0 && <StructureList />}
    </div>
  );
}
