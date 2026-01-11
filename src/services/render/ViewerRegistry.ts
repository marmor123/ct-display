import { TabId } from '@/store/viewerStore';
import { ViewerManager } from './ViewerManager';

class ViewerRegistry {
    public managers: Map<TabId, ViewerManager> = new Map();

    public register(id: TabId, manager: ViewerManager) {
        this.managers.set(id, manager);
        this.updateGlobal();
    }

    public unregister(id: TabId) {
        this.managers.delete(id);
        this.updateGlobal();
    }

    public get(id: TabId) {
        return this.managers.get(id);
    }

    public getAll() {
        return Array.from(this.managers.values());
    }

    private updateGlobal() {
        // Expose registry with managers as object for debugging
        (window as any).viewerRegistry = {
            managers: Object.fromEntries(this.managers),
            get: (id: TabId) => this.get(id),
        };
    }
}

export const viewerRegistry = new ViewerRegistry();
