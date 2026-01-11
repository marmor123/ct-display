import React from 'react';
import { useViewerStore } from '@/store/viewerStore';
import { Button } from '@/components/ui/button';

export const SegmentationControl: React.FC = () => {
    const activeTab = useViewerStore(s => s.activeTab);
    const viewState = useViewerStore(s => s.viewStates[s.activeTab]);
    const segmentationLoaded = useViewerStore(s => s.segmentationLoaded);
    const setTabStructureVisibility = useViewerStore(s => s.setTabStructureVisibility);

    if (!segmentationLoaded) return null;

    const anatomyVisibility = viewState?.anatomyVisibility || {};

    const toggle = (id: number) => {
        // Current state: if undefined, it's visible (true)
        const isVisible = anatomyVisibility[id] !== false; 
        setTabStructureVisibility(activeTab, id, !isVisible);
    };

    // Helper to get variant
    const getVariant = (id: number) => anatomyVisibility[id] !== false ? "default" : "outline";

    return (
        <div className="bg-background/90 backdrop-blur p-4 rounded-lg shadow-lg border w-full">
            <h3 className="font-medium text-sm mb-3">Segmentation Overlay</h3>
            <div className="flex flex-col gap-2">
                <Button 
                    variant={getVariant(1)}
                    size="sm"
                    className="justify-between w-full"
                    onClick={() => toggle(1)}
                >
                    <span>Liver (Label 1)</span>
                    <div className="w-3 h-3 rounded-full bg-red-500 border border-white" />
                </Button>
                <Button 
                    variant={getVariant(2)}
                    size="sm"
                    className="justify-between w-full"
                    onClick={() => toggle(2)}
                >
                    <span>Kidney (Label 2)</span>
                    <div className="w-3 h-3 rounded-full bg-blue-500 border border-white" />
                </Button>
            </div>
        </div>
    );
};
