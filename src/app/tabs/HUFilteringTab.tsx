import { IsolatedViewport } from '@/components/viewer/IsolatedViewport';
import { useViewerStore } from '@/store/viewerStore';

interface HUFilteringTabProps {
    className?: string;
}

export function HUFilteringTab({ className }: HUFilteringTabProps) {
    const activeTab = useViewerStore(s => s.activeTab);
    const isActive = activeTab === 'view-hu';

    return (
        <IsolatedViewport 
            tabId="view-hu" 
            isActive={isActive} 
            className={className}
        />
    );
}
