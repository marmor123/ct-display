import { ReactNode } from 'react';
import { TabBar } from '@/components/navigation/TabBar';
import { useViewerStore, TabId } from '@/store/viewerStore';
import { FileDropZone } from '@/components/viewer/FileDropZone';
import { RenderDebugPanel } from '@/components/debug/RenderDebugPanel';

const TABS: {id: TabId, label: string}[] = [
    { id: 'view-3d', label: '3D View' },
    { id: 'view-slice', label: 'Slice Analysis' },
    { id: 'view-hu', label: 'HU Filtering' },
    { id: 'view-segmentation', label: 'Segmentation' },
    { id: 'view-cardiac-fat', label: 'Cardiac Fat' },
];

interface MainLayoutProps {
  children: ReactNode; // The stacked viewports
  sidebar?: ReactNode; // Controls overlay for active tab
}

export function MainLayout({ children, sidebar }: MainLayoutProps) {
  const isLoading = useViewerStore(s => s.isLoading);
  const primaryVolume = useViewerStore(s => s.primaryVolume);
  
  return (
    <div className="h-screen w-screen bg-black relative flex flex-col overflow-hidden">
      {/* Header / Toolbar */}
      <div className="h-12 bg-background border-b flex items-center px-4 shrink-0 z-10">
        <h1 className="font-bold text-lg mr-8">Medical 3D Viewer</h1>
        
        <TabBar tabs={TABS} />

        <div className="ml-4 text-xs text-muted-foreground">
          {primaryVolume ? `Volume: ${primaryVolume.dimensions.join('x')}` : 'No Volume Loaded'}
        </div>
        {isLoading && <div className="ml-auto text-yellow-500 text-sm animate-pulse">Processing...</div>}
      </div>

      {/* Main Content Area */}
      <div className="flex-1 relative">
        {/* Render Viewports (Children should be the stack of IsolatedViewports) */}
        {children}

        {/* Global Drop Zone */}
        <FileDropZone />
        
        {/* Debug Panel */}
        <RenderDebugPanel />
        
        {/* Controls Overlay (Sidebar) */}
        {sidebar && (
            <div className="absolute top-4 right-4 z-10 w-64 flex flex-col gap-4 pointer-events-none max-h-[calc(100vh-4rem)] overflow-y-auto pr-2 pb-2">
            <div className="pointer-events-auto">
                {sidebar}
            </div>
            </div>
        )}
      </div>
    </div>
  );
}
