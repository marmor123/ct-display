import { MainLayout } from '@/app/layouts/MainLayout';
import { View3DTab } from '@/app/tabs/View3DTab';
import { SliceViewTab } from '@/app/tabs/SliceViewTab';
import { HUFilteringTab } from '@/app/tabs/HUFilteringTab';
import { SegmentationTab, SegmentationTabSidebar } from '@/app/tabs/SegmentationTab';
import { CardiacFatTab, CardiacFatTabSidebar } from '@/app/tabs/CardiacFatTab';
import { View3DControls } from '@/components/viewer/controls/View3DControls';
import { SliceControls } from '@/components/viewer/controls/SliceControls';
import { HUControls } from '@/components/viewer/controls/HUControls';
import { useViewerStore } from '@/store/viewerStore';

function App() {
  const activeTab = useViewerStore(s => s.activeTab);

  const getControls = () => {
      switch (activeTab) {
          case 'view-3d': return <View3DControls />;
          case 'view-slice': return <SliceControls />;
          case 'view-hu': return <HUControls />;
          case 'view-segmentation': return <SegmentationTabSidebar />;
          case 'view-cardiac-fat': return <CardiacFatTabSidebar />;
          default: return null;
      }
  };

  return (
    <MainLayout
        sidebar={getControls()}
    >
        {/* Render ALL viewports to preserve context (they self-manage visibility/pausing) */}
        <View3DTab className="absolute inset-0" />
        <SliceViewTab className="absolute inset-0" />
        <HUFilteringTab className="absolute inset-0" />
        <SegmentationTab className="absolute inset-0" />
        <CardiacFatTab className="absolute inset-0" />
    </MainLayout>
  );
}

export default App;
