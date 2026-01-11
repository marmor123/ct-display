/**
 * Segmentation Drop Zone Component
 * Feature: 005-totalsegmentator-integration
 * 
 * Drag & drop zone for loading NIfTI segmentation files.
 */

import { useCallback, useState } from 'react';
import { useViewerStore } from '@/store/viewerStore';
import { 
  filterNiftiFiles, 
  loadSegmentationFiles 
} from '@/services/segmentation/segmentationLoader';
import { generateMeshes } from '@/services/segmentation/meshGenerator';
import { createStructure } from '@/services/segmentation/structureCatalog';
import { getStructureDefinition } from '@/constants/anatomyCategories';
import type { Structure } from '@/types/segmentation';

export function SegmentationDropZone() {
  const [isDragOver, setIsDragOver] = useState(false);
  const structureCount = useViewerStore(s => s.segmentation.structures.size);
  const meshQuality = useViewerStore(s => s.segmentation.meshQuality);
  const setSegmentationProcessing = useViewerStore(s => s.setSegmentationProcessing);
  const setSegmentationStructures = useViewerStore(s => s.setSegmentationStructures);
  const addLoadedFile = useViewerStore(s => s.addLoadedFile);

  const handleFiles = useCallback(async (files: File[]) => {
    const niftiFiles = filterNiftiFiles(files);
    if (niftiFiles.length === 0) return;

    setSegmentationProcessing(true);

    try {
      // Load NIfTI files
      const loadResults = await loadSegmentationFiles(niftiFiles);
      
      // Build color map from structure definitions
      const colors = new Map<string, [number, number, number]>();
      for (const result of loadResults) {
        const def = getStructureDefinition(result.structureId);
        if (def) {
          colors.set(result.structureId, def.defaultColor);
        } else {
          colors.set(result.structureId, [0.5, 0.5, 0.5]);
        }
      }
      
      // Generate meshes
      const meshResults = await generateMeshes(loadResults, meshQuality, colors);
      
      // Create structure objects and update store
      const structures = new Map<string, Structure>();
      
      for (let i = 0; i < loadResults.length; i++) {
        const loadResult = loadResults[i];
        const meshResult = meshResults.find(m => m.structureId === loadResult.structureId);
        
        if (meshResult) {
          const structure = createStructure(loadResult, meshResult);
          structures.set(structure.id, structure);
          addLoadedFile(niftiFiles[i].name);
        }
      }
      
      // Update store with all structures at once
      setSegmentationStructures(structures);
      
    } catch (error) {
      console.error('Failed to process segmentation files:', error);
    } finally {
      setSegmentationProcessing(false);
    }
  }, [meshQuality, setSegmentationProcessing, setSegmentationStructures, addLoadedFile]);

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

  // Show drop zone prominently when no structures are loaded
  if (structureCount === 0) {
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
              d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
            />
          </svg>
          
          <div className="text-center">
            <p className="text-lg font-medium text-foreground">
              Drop segmentation files here
            </p>
            <p className="text-sm text-muted-foreground mt-1">
              or click to browse (.nii, .nii.gz)
            </p>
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

  // Minimal drop zone when structures are already loaded
  return (
    <div
      className={`absolute top-4 right-4 z-10 transition-all ${
        isDragOver ? 'scale-110' : ''
      }`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <label 
        className={`cursor-pointer flex items-center gap-2 px-3 py-2 rounded-lg border transition-colors ${
          isDragOver 
            ? 'border-primary bg-primary/20' 
            : 'border-muted bg-background/80 backdrop-blur hover:border-primary/50'
        }`}
      >
        <svg 
          className="w-4 h-4 text-muted-foreground"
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
        <span className="text-xs text-muted-foreground">Add more</span>
        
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
