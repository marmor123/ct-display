/**
 * Cardiac Fat Controls Component
 * Feature: 006-epicardial-fat-display
 * 
 * Control panel for cardiac fat analysis tab.
 * Provides HU threshold sliders, constraint toggles, and display options.
 */

import React, { useCallback, useState, useRef, useEffect } from 'react';
import { useViewerStore } from '@/store/viewerStore';
import { DEFAULT_FAT_HU_RANGE } from '@/types/cardiacFat';

export const CardiacFatControls: React.FC = () => {
  const heartStructureCount = useViewerStore(s => s.cardiacFat.heartStructures.size);
  const fatEnabled = useViewerStore(s => s.cardiacFat.fatEnabled);
  const huThreshold = useViewerStore(s => s.cardiacFat.huThreshold);
  const fatOpacity = useViewerStore(s => s.cardiacFat.fatOpacity);
  const displayMode = useViewerStore(s => s.cardiacFat.displayMode);
  const heartRegionConstraint = useViewerStore(s => s.cardiacFat.heartRegionConstraint);
  const showBoundaryOutline = useViewerStore(s => s.cardiacFat.showBoundaryOutline);
  const showExcludedFat = useViewerStore(s => s.cardiacFat.showExcludedFat);
  const heartStructureWarnings = useViewerStore(s => s.cardiacFat.heartStructureWarnings);
  const gpuState = useViewerStore(s => s.cardiacFat.gpuState);
  
  // Store actions
  const setFatEnabled = useViewerStore(s => s.setFatEnabled);
  const setFatHUThreshold = useViewerStore(s => s.setFatHUThreshold);
  const resetFatHUThreshold = useViewerStore(s => s.resetFatHUThreshold);
  const setFatOpacity = useViewerStore(s => s.setFatOpacity);
  const setFatDisplayMode = useViewerStore(s => s.setFatDisplayMode);
  const setHeartConstraintEnabled = useViewerStore(s => s.setHeartConstraintEnabled);
  const setHeartConstraintMargin = useViewerStore(s => s.setHeartConstraintMargin);
  const setShowBoundaryOutline = useViewerStore(s => s.setShowBoundaryOutline);
  const setShowExcludedFat = useViewerStore(s => s.setShowExcludedFat);
  
  // Local state for debouncing HU sliders
  const [localLowerHU, setLocalLowerHU] = useState(huThreshold.lower);
  const [localUpperHU, setLocalUpperHU] = useState(huThreshold.upper);
  const [localMargin, setLocalMargin] = useState(heartRegionConstraint.marginMm);
  
  // Debounce refs
  const huDebounceRef = useRef<NodeJS.Timeout | null>(null);
  const marginDebounceRef = useRef<NodeJS.Timeout | null>(null);
  
  // Sync local state with store changes
  useEffect(() => {
    setLocalLowerHU(huThreshold.lower);
    setLocalUpperHU(huThreshold.upper);
  }, [huThreshold.lower, huThreshold.upper]);
  
  useEffect(() => {
    setLocalMargin(heartRegionConstraint.marginMm);
  }, [heartRegionConstraint.marginMm]);
  
  // Debounced HU update
  const handleHUChange = useCallback((lower: number, upper: number) => {
    setLocalLowerHU(lower);
    setLocalUpperHU(upper);
    
    if (huDebounceRef.current) {
      clearTimeout(huDebounceRef.current);
    }
    
    huDebounceRef.current = setTimeout(() => {
      if (lower < upper) {
        setFatHUThreshold(lower, upper);
      }
    }, 150); // Fast feedback, <500ms requirement
  }, [setFatHUThreshold]);
  
  // Debounced margin update
  const handleMarginChange = useCallback((margin: number) => {
    setLocalMargin(margin);
    
    if (marginDebounceRef.current) {
      clearTimeout(marginDebounceRef.current);
    }
    
    marginDebounceRef.current = setTimeout(() => {
      setHeartConstraintMargin(margin);
    }, 300);
  }, [setHeartConstraintMargin]);
  
  const isValidHURange = localLowerHU < localUpperHU;
  
  // Informational messages for edge cases (T045)
  const volumeData = useViewerStore(s => s.volumeData);
  const isComputingMask = useViewerStore(s => s.cardiacFat.isComputingMask);
  
  // Check for edge case messages
  const getInfoMessages = (): { type: 'info' | 'warning'; text: string }[] => {
    const messages: { type: 'info' | 'warning'; text: string }[] = [];
    
    // No volume loaded
    if (!volumeData) {
      messages.push({ type: 'info', text: 'Load a CT volume to begin cardiac fat analysis' });
      return messages;
    }
    
    // No heart structures when constraint is enabled
    if (heartRegionConstraint.enabled && heartStructureCount === 0) {
      messages.push({ type: 'warning', text: 'Heart chamber segmentations required for constraint mode' });
    }
    
    // Mask computing in progress
    if (isComputingMask) {
      messages.push({ type: 'info', text: 'Computing constraint mask...' });
    }
    
    // Partial structures loaded
    if (heartStructureCount > 0 && heartStructureCount < 6) {
      messages.push({ type: 'info', text: `Only ${heartStructureCount}/6+ heart structures loaded - results may be partial` });
    }
    
    return messages;
  };
  
  const infoMessages = getInfoMessages();
  
  return (
    <div className="flex flex-col gap-4">
      {/* Header Panel */}
      <div className="bg-background/90 backdrop-blur p-4 rounded-lg shadow-lg border">
        <h3 className="font-medium text-sm mb-2">Cardiac Fat Analysis</h3>
        <p className="text-xs text-muted-foreground mb-3">
          {heartStructureCount > 0 
            ? `${heartStructureCount} heart structures loaded`
            : 'Load heart chamber segmentations to begin'}
        </p>
        
        {/* Warnings */}
        {heartStructureWarnings.length > 0 && (
          <div className="mb-3 p-2 bg-yellow-500/10 border border-yellow-500/20 rounded text-xs text-yellow-600">
            {heartStructureWarnings.map((warning, i) => (
              <p key={i}>⚠️ {warning}</p>
            ))}
          </div>
        )}
        
        {/* Info Messages (T045) */}
        {infoMessages.map((msg, i) => (
          <div 
            key={i}
            className={`mb-2 p-2 rounded text-xs ${
              msg.type === 'warning' 
                ? 'bg-yellow-500/10 border border-yellow-500/20 text-yellow-600'
                : 'bg-blue-500/10 border border-blue-500/20 text-blue-400'
            }`}
          >
            {msg.type === 'warning' ? '⚠️' : 'ℹ️'} {msg.text}
          </div>
        ))}
        
        {/* GPU Quality Warning */}
        {gpuState.isReducedQuality && (
          <div className="mb-3 p-2 bg-orange-500/10 border border-orange-500/20 rounded text-xs text-orange-600">
            ⚡ Reduced quality mode: {gpuState.reductionReason || 'GPU limitations detected'}
          </div>
        )}
        
        {/* Fat Display Toggle */}
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={fatEnabled}
            onChange={(e) => setFatEnabled(e.target.checked)}
            className="rounded"
          />
          <span className="text-sm">Show Fat Volume</span>
        </label>
      </div>
      
      {/* HU Threshold Controls */}
      <div className="bg-background/90 backdrop-blur p-4 rounded-lg shadow-lg border">
        <h4 className="font-medium text-sm mb-3">Fat Detection (HU Range)</h4>
        
        {/* Lower HU */}
        <div className="mb-3">
          <label className="text-xs text-muted-foreground block mb-1">
            Lower Threshold: {localLowerHU} HU
          </label>
          <input
            type="range"
            min={-250}
            max={-50}
            value={localLowerHU}
            onChange={(e) => handleHUChange(Number(e.target.value), localUpperHU)}
            className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer"
          />
        </div>
        
        {/* Upper HU */}
        <div className="mb-3">
          <label className="text-xs text-muted-foreground block mb-1">
            Upper Threshold: {localUpperHU} HU
          </label>
          <input
            type="range"
            min={-100}
            max={50}
            value={localUpperHU}
            onChange={(e) => handleHUChange(localLowerHU, Number(e.target.value))}
            className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer"
          />
        </div>
        
        {/* Validation warning */}
        {!isValidHURange && (
          <p className="text-xs text-red-500 mb-2">
            ⚠️ Lower threshold must be less than upper threshold
          </p>
        )}
        
        {/* Reset Button */}
        <button
          onClick={resetFatHUThreshold}
          className="text-xs px-3 py-1 bg-secondary text-secondary-foreground rounded hover:bg-secondary/80"
        >
          Reset to Default ({DEFAULT_FAT_HU_RANGE.lower} to {DEFAULT_FAT_HU_RANGE.upper})
        </button>
      </div>
      
      {/* Heart Region Constraint */}
      <div className="bg-background/90 backdrop-blur p-4 rounded-lg shadow-lg border">
        <h4 className="font-medium text-sm mb-3">Heart Region Constraint</h4>
        
        <label className="flex items-center gap-2 cursor-pointer mb-3">
          <input
            type="checkbox"
            checked={heartRegionConstraint.enabled}
            onChange={(e) => setHeartConstraintEnabled(e.target.checked)}
            disabled={heartStructureCount === 0}
            className="rounded"
          />
          <span className="text-sm">Limit to Pericardial Region</span>
        </label>
        
        {heartStructureCount === 0 && heartRegionConstraint.enabled && (
          <p className="text-xs text-yellow-500 mb-2">
            ⚠️ Load heart segmentations to enable constraint
          </p>
        )}
        
        {/* Margin Slider */}
        {heartRegionConstraint.enabled && heartStructureCount > 0 && (
          <div className="mb-3">
            <label className="text-xs text-muted-foreground block mb-1">
              Margin: {localMargin} mm
            </label>
            <input
              type="range"
              min={0}
              max={50}
              value={localMargin}
              onChange={(e) => handleMarginChange(Number(e.target.value))}
              className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Dilation radius around heart structures
            </p>
          </div>
        )}
        
        {/* Boundary Outline Toggle */}
        <label className="flex items-center gap-2 cursor-pointer mb-2">
          <input
            type="checkbox"
            checked={showBoundaryOutline}
            onChange={(e) => setShowBoundaryOutline(e.target.checked)}
            disabled={!heartRegionConstraint.enabled}
            className="rounded"
          />
          <span className="text-xs text-muted-foreground">Show Boundary Outline</span>
        </label>
        
        {/* Excluded Fat Toggle */}
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={showExcludedFat}
            onChange={(e) => setShowExcludedFat(e.target.checked)}
            disabled={!heartRegionConstraint.enabled}
            className="rounded"
          />
          <span className="text-xs text-muted-foreground">Show Excluded Fat (gray)</span>
        </label>
      </div>
      
      {/* Display Settings */}
      <div className="bg-background/90 backdrop-blur p-4 rounded-lg shadow-lg border">
        <h4 className="font-medium text-sm mb-3">Display Settings</h4>
        
        {/* Display Mode */}
        <div className="mb-3">
          <label className="text-xs text-muted-foreground block mb-1">
            Render Mode
          </label>
          <select
            value={displayMode}
            onChange={(e) => setFatDisplayMode(e.target.value as 'volume' | 'surface')}
            className="w-full px-2 py-1.5 text-xs rounded border bg-background"
          >
            <option value="volume">Volume Render</option>
            <option value="surface">Surface Mesh</option>
          </select>
        </div>
        
        {/* Opacity Slider */}
        <div className="mb-3">
          <label className="text-xs text-muted-foreground block mb-1">
            Fat Opacity: {Math.round(fatOpacity * 100)}%
          </label>
          <input
            type="range"
            min={0}
            max={100}
            value={fatOpacity * 100}
            onChange={(e) => setFatOpacity(Number(e.target.value) / 100)}
            className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer"
          />
        </div>
      </div>
      
      {/* Export Fat Mask */}
      <ExportFatMaskButton />
      
      {/* Heart Structures List (future: when structures are loaded) */}
      {heartStructureCount > 0 && (
        <HeartStructuresList />
      )}
    </div>
  );
};

/**
 * List of loaded heart structures with visibility toggles
 */
const HeartStructuresList: React.FC = () => {
  const heartStructures = useViewerStore(s => s.cardiacFat.heartStructures);
  const setHeartStructureVisibility = useViewerStore(s => s.setHeartStructureVisibility);
  
  const structures = Array.from(heartStructures.values());
  
  if (structures.length === 0) return null;
  
  return (
    <div className="bg-background/90 backdrop-blur p-4 rounded-lg shadow-lg border">
      <h4 className="font-medium text-sm mb-3">Heart Structures</h4>
      <div className="space-y-2 max-h-48 overflow-y-auto">
        {structures.map((structure) => (
          <label 
            key={structure.id} 
            className="flex items-center gap-2 cursor-pointer hover:bg-white/5 p-1 rounded"
          >
            <input
              type="checkbox"
              checked={structure.visible}
              onChange={(e) => setHeartStructureVisibility(structure.id, e.target.checked)}
              className="rounded"
            />
            <span
              className="w-3 h-3 rounded-full"
              style={{
                backgroundColor: `rgb(${Math.round(structure.color[0] * 255)}, ${Math.round(structure.color[1] * 255)}, ${Math.round(structure.color[2] * 255)})`
              }}
            />
            <span className="text-xs">{structure.name}</span>
          </label>
        ))}
      </div>
    </div>
  );
};

/**
 * Export Fat Mask Button Component
 */
const ExportFatMaskButton: React.FC = () => {
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  
  const volumeData = useViewerStore(s => s.volumeData);
  const huThreshold = useViewerStore(s => s.cardiacFat.huThreshold);
  const heartRegionConstraint = useViewerStore(s => s.cardiacFat.heartRegionConstraint);
  const constraintMaskReady = useViewerStore(s => s.cardiacFat.constraintMaskReady);
  
  const handleExport = useCallback(async () => {
    if (!volumeData) {
      setExportError('No volume data loaded');
      return;
    }
    
    setIsExporting(true);
    setExportError(null);
    
    try {
      // Dynamic import to avoid loading export code until needed
      const { exportAndDownloadFatMask } = await import('@/services/cardiacFat/fatExporter');
      
      // Get constraint mask from manager if constraint is enabled and ready
      // Note: For now we export without constraint mask from store - 
      // full integration requires passing the mask from CardiacFatManager
      const constraintMask = heartRegionConstraint.enabled && constraintMaskReady
        ? undefined // TODO: Get from CardiacFatManager
        : undefined;
      
      await exportAndDownloadFatMask(
        volumeData,
        { lower: huThreshold.lower, upper: huThreshold.upper },
        constraintMask,
        {
          constraintMargin: heartRegionConstraint.marginMm,
        }
      );
      
    } catch (error) {
      console.error('[CardiacFatControls] Export failed:', error);
      setExportError(error instanceof Error ? error.message : 'Export failed');
    } finally {
      setIsExporting(false);
    }
  }, [volumeData, huThreshold, heartRegionConstraint, constraintMaskReady]);
  
  return (
    <div className="bg-background/90 backdrop-blur p-4 rounded-lg shadow-lg border">
      <h4 className="font-medium text-sm mb-3">Export</h4>
      
      <button
        onClick={handleExport}
        disabled={isExporting || !volumeData}
        className={`w-full px-4 py-2 text-sm rounded transition-colors ${
          isExporting || !volumeData
            ? 'bg-muted text-muted-foreground cursor-not-allowed'
            : 'bg-primary text-primary-foreground hover:bg-primary/90'
        }`}
      >
        {isExporting ? (
          <span className="flex items-center justify-center gap-2">
            <span className="animate-spin w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full" />
            Exporting...
          </span>
        ) : (
          'Export Fat Mask (NIfTI)'
        )}
      </button>
      
      {!volumeData && (
        <p className="text-xs text-muted-foreground mt-2">
          Load a CT volume to enable export
        </p>
      )}
      
      {heartRegionConstraint.enabled && !constraintMaskReady && (
        <p className="text-xs text-yellow-500 mt-2">
          ⚠️ Constraint mask not computed - will export unconstrained
        </p>
      )}
      
      {exportError && (
        <p className="text-xs text-red-500 mt-2">
          ❌ {exportError}
        </p>
      )}
    </div>
  );
};
