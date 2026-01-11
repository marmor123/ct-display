import { useViewerStore, TabId } from '@/store/viewerStore';
import { cn } from '@/utils/cn';

interface TabBarProps {
  tabs: {id: TabId, label: string}[];
  className?: string;
}

export function TabBar({ tabs, className }: TabBarProps) {
  const activeTab = useViewerStore(s => s.activeTab);
  const setActiveTab = useViewerStore(s => s.setActiveTab);

  return (
    <div className={cn("flex gap-1 bg-muted/30 p-1 rounded-md", className)}>
        {tabs.map(tab => (
           <button 
               key={tab.id}
               onClick={() => setActiveTab(tab.id)}
               data-state={activeTab === tab.id ? 'active' : 'inactive'}
               className={cn(
                   "px-3 py-1 rounded-sm text-xs font-medium transition-all", 
                   activeTab === tab.id 
                       ? "bg-primary text-primary-foreground shadow-sm" 
                       : "hover:bg-muted text-muted-foreground hover:text-foreground"
               )}
           >
               {tab.label}
           </button>
        ))}
    </div>
  );
}
