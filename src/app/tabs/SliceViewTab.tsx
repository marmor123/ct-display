import { IsolatedViewport } from '@/components/viewer/IsolatedViewport';
import { useViewerStore } from '@/store/viewerStore';

interface SliceViewTabProps {
    className?: string;
}

export function SliceViewTab({ className }: SliceViewTabProps) {
    const activeTab = useViewerStore(s => s.activeTab);
    const isActive = activeTab === 'view-slice';

    return (
        <IsolatedViewport 
            tabId="view-slice" 
            isActive={isActive} 
            className={className}
        />
    );
}
