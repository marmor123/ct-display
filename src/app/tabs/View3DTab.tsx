import { IsolatedViewport } from '@/components/viewer/IsolatedViewport';
import { useViewerStore } from '@/store/viewerStore';

interface View3DTabProps {
    className?: string;
}

export function View3DTab({ className }: View3DTabProps) {
    const activeTab = useViewerStore(s => s.activeTab);
    const isActive = activeTab === 'view-3d';

    return (
        <IsolatedViewport 
            tabId="view-3d" 
            isActive={isActive} 
            className={className}
        />
    );
}
