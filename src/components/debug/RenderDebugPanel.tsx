import React, { useEffect, useState } from 'react';
import { useViewerStore } from '../../store/viewerStore';
import { viewerRegistry } from '../../services/render/ViewerRegistry';

interface DebugState {
    mode: string;
    isPaused: boolean;
    hasImageActor: boolean;
    hasImageMapper: boolean;
    volumeCount: number;
    propCount: number;
    mapperSlice: number;
    mapperSlicingMode: string;
    cameraPosition: string;
    bounds: string;
}

export const RenderDebugPanel: React.FC = () => {
    const activeTab = useViewerStore(s => s.activeTab);
    const viewState = useViewerStore(s => s.viewStates[s.activeTab]);
    const primaryVolume = useViewerStore(s => s.primaryVolume);
    const [debugState, setDebugState] = useState<DebugState | null>(null);
    const [isExpanded, setIsExpanded] = useState(true);

    useEffect(() => {
        const updateDebugState = () => {
            const manager = viewerRegistry.get(activeTab);
            if (!manager) {
                setDebugState(null);
                return;
            }

            const grw = (manager as any).genericRenderWindow;
            const renderer = grw?.getRenderer();
            const imageActor = (manager as any).imageActor;
            const imageMapper = (manager as any).imageMapper;
            const primaryImage = (manager as any).primaryImage;

            let mapperSlice = -1;
            let mapperSlicingMode = 'N/A';
            if (imageMapper) {
                try {
                    mapperSlice = imageMapper.getSlice();
                    const mode = imageMapper.getSlicingMode();
                    mapperSlicingMode = mode === 0 ? 'I(Sag)' : mode === 1 ? 'J(Cor)' : mode === 2 ? 'K(Axi)' : `${mode}`;
                } catch (e: any) {
                    mapperSlicingMode = `Error: ${e.message}`;
                }
            }

            let cameraPosition = 'N/A';
            if (renderer) {
                const camera = renderer.getActiveCamera();
                const pos = camera.getPosition();
                const fp = camera.getFocalPoint();
                cameraPosition = `pos:(${pos.map((v: number) => v.toFixed(1)).join(',')}) fp:(${fp.map((v: number) => v.toFixed(1)).join(',')})`;
            }

            let bounds = 'N/A';
            if (primaryImage) {
                const b = primaryImage.getBounds();
                bounds = `[${b[0].toFixed(1)},${b[1].toFixed(1)}] [${b[2].toFixed(1)},${b[3].toFixed(1)}] [${b[4].toFixed(1)},${b[5].toFixed(1)}]`;
            }

            setDebugState({
                mode: (manager as any).currentMode,
                isPaused: (manager as any).isPaused,
                hasImageActor: !!imageActor,
                hasImageMapper: !!imageMapper,
                volumeCount: renderer?.getVolumes()?.length || 0,
                propCount: renderer?.getViewProps()?.length || 0,
                mapperSlice,
                mapperSlicingMode,
                cameraPosition,
                bounds,
            });
        };

        updateDebugState();
        const interval = setInterval(updateDebugState, 500);
        return () => clearInterval(interval);
    }, [activeTab]);

    if (!primaryVolume) return null;

    return (
        <div className="fixed bottom-4 left-4 bg-black/90 text-green-400 font-mono text-xs p-3 rounded-lg shadow-xl border border-green-600 max-w-md z-50">
            <div className="flex justify-between items-center mb-2">
                <span className="font-bold text-green-300">🔧 Render Debug</span>
                <button 
                    onClick={() => setIsExpanded(!isExpanded)}
                    className="text-green-300 hover:text-green-100"
                >
                    {isExpanded ? '▼' : '▶'}
                </button>
            </div>
            
            {isExpanded && (
                <>
                    <div className="space-y-1 border-t border-green-600/50 pt-2">
                        <div><span className="text-green-600">Tab:</span> {activeTab}</div>
                        <div><span className="text-green-600">Store Mode:</span> {viewState?.viewportMode}</div>
                        <div><span className="text-green-600">W/L:</span> {viewState?.windowLevel.width.toFixed(0)} / {viewState?.windowLevel.level.toFixed(0)}</div>
                        <div><span className="text-green-600">Data Range:</span> [{primaryVolume.range[0].toFixed(0)}, {primaryVolume.range[1].toFixed(0)}]</div>
                    </div>
                    
                    {debugState && (
                        <div className="space-y-1 border-t border-green-600/50 pt-2 mt-2">
                            <div><span className="text-green-600">Manager Mode:</span> {debugState.mode}</div>
                            <div><span className="text-green-600">Paused:</span> {debugState.isPaused ? '⏸️ YES' : '▶️ NO'}</div>
                            <div><span className="text-green-600">Has ImageActor:</span> {debugState.hasImageActor ? '✅' : '❌'}</div>
                            <div><span className="text-green-600">Has ImageMapper:</span> {debugState.hasImageMapper ? '✅' : '❌'}</div>
                            <div><span className="text-green-600">Volume Count:</span> {debugState.volumeCount}</div>
                            <div><span className="text-green-600">Prop Count:</span> {debugState.propCount}</div>
                            <div><span className="text-green-600">Mapper Slice:</span> {debugState.mapperSlice}</div>
                            <div><span className="text-green-600">Slicing Mode:</span> {debugState.mapperSlicingMode}</div>
                            <div className="break-all"><span className="text-green-600">Camera:</span> {debugState.cameraPosition}</div>
                            <div className="break-all"><span className="text-green-600">Bounds:</span> {debugState.bounds}</div>
                        </div>
                    )}
                </>
            )}
        </div>
    );
};
