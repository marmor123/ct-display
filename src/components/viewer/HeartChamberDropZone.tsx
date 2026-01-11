/**
 * Heart Chamber Drop Zone Component
 * Feature: 006-epicardial-fat-display
 * 
 * Drag & drop zone for loading:
 * 1. Main CT volume (for fat detection) 
 * 2. TotalSegmentator heartchambers_highres NIfTI files (for heart structure constraint)
 * Integrates with CardiacFatManager for heart structure rendering.
 */

import { useCallback, useState } from 'react';
import { useViewerStore } from '@/store/viewerStore';
import { loadHeartChamberFiles, isHeartChamberFile, toHeartChamberStructure } from '@/services/segmentation/heartChamberLoader';
import { loadVolume } from '@/services/volumeLoader';
import type { HeartChamberStructure } from '@/types/cardiacFat';

export function HeartChamberDropZone() {
  const [isDragOver, setIsDragOver] = useState(false);
  const [loadProgress, setLoadProgress] = useState<string | null>(null);
  const heartStructureCount = useViewerStore(s => s.cardiacFat.heartStructures.size);
  const volumeData = useViewerStore(s => s.volumeData);
  const isComputingMask = useViewerStore(s => s.cardiacFat.isComputingMask);
  const setHeartStructures = useViewerStore(s => s.setHeartStructures);
  const setHeartStructureWarnings = useViewerStore(s => s.setHeartStructureWarnings);
  const setMaskComputing = useViewerStore(s => s.setMaskComputing);

  const handleFiles = useCallback(async (files: File[]) => {
    // Separate heart chamber files from potential CT volume files
    const heartChamberFiles = files.filter(f => isHeartChamberFile(f.name));
    const otherNiftiFiles = files.filter(f => 
      (f.name.endsWith('.nii') || f.name.endsWith('.nii.gz')) && !isHeartChamberFile(f.name)
    );
    
    // If we have a non-heart-chamber NIfTI file, load it as the main CT volume
    if (otherNiftiFiles.length > 0) {
      const ctFile = otherNiftiFiles[0]; // Take the first one
      console.log(`[HeartChamberDropZone] Loading CT volume: ${ctFile.name}`);
      setLoadProgress(`Loading CT volume: ${ctFile.name}...`);
      
      try {
        // loadVolume updates the store directly
        await loadVolume([ctFile]);
        console.log('[HeartChamberDropZone] CT volume loaded successfully');
      } catch (error) {
        console.error('[HeartChamberDropZone] Failed to load CT volume:', error);
        setHeartStructureWarnings([`Failed to load CT volume: ${error instanceof Error ? error.message : String(error)}`]);
      }
    }
    
    // If we have heart chamber files, load them
    if (heartChamberFiles.length > 0) {
      console.log(`[HeartChamberDropZone] Loading ${heartChamberFiles.length} heart chamber files`);
      setHeartStructureWarnings([]);
      setMaskComputing(true, 0);
      setLoadProgress('Loading heart structures...');

      try {
        // Load NIfTI files with progress
        const { loaded, warnings } = await loadHeartChamberFiles(heartChamberFiles, (current, total, filename) => {
          setMaskComputing(true, Math.round((current / total) * 50));
          setLoadProgress(`Loading ${filename} (${current}/${total})`);
        });

        if (loaded.length === 0) {
          setHeartStructureWarnings(['Failed to load any heart chamber files']);
          setLoadProgress(null);
          setMaskComputing(false, 0);
          return;
        }

        // Convert load results to HeartChamberStructure
        const structures = new Map<string, HeartChamberStructure>();
        
        for (const result of loaded) {
          const structure = toHeartChamberStructure(result);
          structures.set(structure.id, structure);
        }

        // Update store
        setHeartStructures(structures);
        setMaskComputing(true, 100);

        console.log(`[HeartChamberDropZone] Loaded ${structures.size} heart structures`);

        // Set any loader warnings
        if (warnings.length > 0) {
          setHeartStructureWarnings(warnings);
        }

      } catch (error) {
        console.error('[HeartChamberDropZone] Error loading heart structures:', error);
        setHeartStructureWarnings([`Error loading files: ${error instanceof Error ? error.message : String(error)}`]);
      } finally {
        setLoadProgress(null);
        setTimeout(() => setMaskComputing(false, 0), 1000);
      }
    } else if (otherNiftiFiles.length === 0) {
      // No valid files at all
      setHeartStructureWarnings(['No valid NIfTI files found. Drop CT volume or heart chamber files.']);
    }
  }, [setHeartStructures, setHeartStructureWarnings, setMaskComputing]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    
    const files = Array.from(e.dataTransfer.files);
    handleFiles(files);
  }, [handleFiles]);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      handleFiles(Array.from(e.target.files));
    }
  }, [handleFiles]);

  // Show loading indicator while computing
  if (isComputingMask && loadProgress) {
    return (
      <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/50">
        <div className="bg-background p-6 rounded-lg shadow-lg text-center">
          <div className="animate-spin w-10 h-10 border-4 border-primary border-t-transparent rounded-full mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">{loadProgress}</p>
        </div>
      </div>
    );
  }

  // Show full-size drop zone when no CT volume loaded or no structures loaded
  if ((!volumeData || heartStructureCount === 0) && !isComputingMask) {
    return (
      <div
        className={`absolute inset-0 z-10 flex items-center justify-center transition-colors ${
          isDragOver ? 'bg-primary/20' : 'bg-transparent'
        }`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <label 
          className={`cursor-pointer flex flex-col items-center gap-4 p-8 rounded-xl border-2 border-dashed transition-colors ${
            isDragOver 
              ? 'border-primary bg-primary/10' 
              : 'border-muted-foreground/30 hover:border-primary/50 hover:bg-muted/50'
          }`}
        >
          <svg 
            className="w-16 h-16 text-muted-foreground"
            fill="none" 
            stroke="currentColor" 
            viewBox="0 0 24 24"
          >
            <path 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              strokeWidth={1.5}
              d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
            />
          </svg>
          
          <div className="text-center">
            <p className="text-lg font-medium text-foreground">
              Drop files here to load
            </p>
            <p className="text-sm text-muted-foreground mt-1">
              or click to browse
            </p>
            
            {/* CT Volume info */}
            <div className="mt-4 pt-3 border-t border-muted-foreground/20">
              <p className="text-xs font-medium text-foreground">
                📁 CT Volume {volumeData ? '✓' : '(not loaded)'}
              </p>
              <p className="text-xs text-muted-foreground">
                Drop any NIfTI file to use as source CT
              </p>
            </div>
            
            {/* Heart structures info */}
            <div className="mt-3 pt-3 border-t border-muted-foreground/20">
              <p className="text-xs font-medium text-foreground">
                ❤️ Heart Structures {heartStructureCount > 0 ? `(${heartStructureCount} loaded)` : '(optional)'}
              </p>
              <p className="text-xs text-muted-foreground">
                heart_myocardium, heart_atrium_left, heart_ventricle_left,
              </p>
              <p className="text-xs text-muted-foreground">
                heart_atrium_right, heart_ventricle_right, aorta, pulmonary_artery
              </p>
            </div>
          </div>
          
          <input
            type="file"
            multiple
            accept=".nii,.nii.gz"
            className="hidden"
            onChange={handleFileInput}
          />
        </label>
      </div>
    );
  }

  // Show compact add button when structures are already loaded
  return (
    <div
      className={`absolute bottom-4 right-4 z-10 ${isDragOver ? 'scale-110' : ''} transition-transform`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <label 
        className={`cursor-pointer flex items-center gap-2 px-4 py-2 rounded-lg border transition-colors ${
          isDragOver 
            ? 'border-primary bg-primary/20' 
            : 'border-muted-foreground/30 bg-background/80 backdrop-blur hover:border-primary/50'
        }`}
      >
        <svg 
          className="w-5 h-5 text-muted-foreground"
          fill="none" 
          stroke="currentColor" 
          viewBox="0 0 24 24"
        >
          <path 
            strokeLinecap="round" 
            strokeLinejoin="round" 
            strokeWidth={2}
            d="M12 4v16m8-8H4"
          />
        </svg>
        <span className="text-sm text-muted-foreground">Add Structures</span>
        
        <input
          type="file"
          multiple
          accept=".nii,.nii.gz"
          className="hidden"
          onChange={handleFileInput}
        />
      </label>
    </div>
  );
}
