import React from 'react';
import { useViewerStore } from '../../store/viewerStore';
import { Layers, Box, Columns, Rows } from 'lucide-react';
import { cn } from '../../utils/cn';

export const ViewportControls: React.FC = () => {
    const activeTab = useViewerStore(s => s.activeTab);
    const viewState = useViewerStore(s => s.viewStates[s.activeTab]);
    const primaryVolume = useViewerStore(s => s.primaryVolume);
    const setTabViewportMode = useViewerStore(s => s.setTabViewportMode);
    const setTabSliceIndex = useViewerStore(s => s.setTabSliceIndex);

    const viewportMode = viewState?.viewportMode ?? '3d';
    const sliceIndices = viewState?.sliceIndices ?? { x: 0, y: 0, z: 0 };
    const windowLevel = viewState?.windowLevel ?? { width: 400, level: 40 };

    const setViewportMode = (mode: any) => setTabViewportMode(activeTab, mode);
    const setSliceIndex = (axis: 'x'|'y'|'z', val: number) => setTabSliceIndex(activeTab, axis, val);

    if (!primaryVolume) return null;

    const { dimensions } = primaryVolume;
    
    // The view-slice tab is dedicated to 2D slice viewing - no 3D mode
    const isSliceOnlyTab = activeTab === 'view-slice';
    
    // Determine current axis helper
    const getAxisInfo = () => {
        switch (viewportMode) {
            case 'axial': return { axis: 'z' as const, max: dimensions[2], label: 'Axial (Z)' };
            case 'sagittal': return { axis: 'x' as const, max: dimensions[0], label: 'Sagittal (X)' };
            case 'coronal': return { axis: 'y' as const, max: dimensions[1], label: 'Coronal (Y)' };
            default: return null;
        }
    };

    const axisInfo = getAxisInfo();
    const currentSlice = axisInfo ? sliceIndices[axisInfo.axis] : 0;

    return (
        <div className="bg-background/90 p-2 rounded-lg shadow-lg backdrop-blur border flex flex-col gap-3 min-w-[200px]">
            <div className="flex gap-1 bg-muted/50 p-1 rounded-md">
                {!isSliceOnlyTab && (
                    <ModeButton mode="3d" current={viewportMode} onClick={setViewportMode} icon={<Box size={14} />} label="3D" />
                )}
                <ModeButton mode="axial" current={viewportMode} onClick={setViewportMode} icon={<Layers size={14} />} label="Axial" />
                <ModeButton mode="sagittal" current={viewportMode} onClick={setViewportMode} icon={<Columns size={14} />} label="Sag" />
                <ModeButton mode="coronal" current={viewportMode} onClick={setViewportMode} icon={<Rows size={14} />} label="Cor" />
            </div>

            {axisInfo && (
                <div className="space-y-1.5 px-1">
                    <div className="flex justify-between text-xs font-medium text-muted-foreground w-full">
                        <span>Slice {currentSlice + 1}</span>
                        <span className="opacity-70">/ {axisInfo.max}</span>
                    </div>
                    <input 
                        type="range" 
                        min={0} 
                        max={axisInfo.max - 1} 
                        value={currentSlice}
                        onChange={(e) => setSliceIndex(axisInfo.axis, Number(e.target.value))}
                        className="w-full h-1.5 rounded-lg appearance-none cursor-pointer bg-muted-foreground/30 accent-primary hover:accent-primary/80"
                    />
                    <div className="flex justify-between text-[10px] text-muted-foreground pt-1">
                        <span>W: {windowLevel.width.toFixed(0)}</span>
                        <span>L: {windowLevel.level.toFixed(0)}</span>
                    </div>
                </div>
            )}
        </div>
    );
};

const ModeButton = ({ mode, current, onClick, icon, label }: any) => (
    <button
        onClick={() => onClick(mode)}
        className={cn(
            "flex-1 flex flex-col sm:flex-row items-center justify-center gap-1.5 py-1.5 px-2 rounded-sm text-[10px] sm:text-xs font-medium transition-all",
            current === mode 
                ? "bg-primary text-primary-foreground shadow-sm" 
                : "hover:bg-muted text-muted-foreground hover:text-foreground"
        )}
        title={label}
    >
        {icon}
        <span>{label}</span>
    </button>
);
