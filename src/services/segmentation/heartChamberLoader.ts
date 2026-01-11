/**
 * Heart Chamber Loader Service
 * Feature: 006-epicardial-fat-display
 * 
 * Loads TotalSegmentator heartchambers_highres NIfTI files.
 * These are the 7 heart structures: heart_myocardium, heart_atrium_left, heart_ventricle_left,
 * heart_atrium_right, heart_ventricle_right, aorta, pulmonary_artery
 */

import { readImage } from '@itk-wasm/image-io';
import vtkITKHelper from '@kitware/vtk.js/Common/DataModel/ITKHelper';
import type { HeartChamberId, HeartChamberStructure } from '@/types/cardiacFat';
import { 
  ALL_HEART_CHAMBER_IDS, 
  HEART_CHAMBER_DEFINITIONS,
  FILENAME_TO_CHAMBER_ID
} from '@/types/cardiacFat';

/**
 * Result of loading a heart chamber segmentation file
 */
export interface HeartChamberLoadResult {
  structureId: HeartChamberId;
  displayName: string;
  vtkImageData: any; // vtkImageData
  dimensions: [number, number, number];
  spacing: [number, number, number];
  origin: [number, number, number];
}

/**
 * Check if a filename corresponds to a heart chamber structure
 */
export function isHeartChamberFile(filename: string): boolean {
  const baseName = extractBaseName(filename);
  return baseName in FILENAME_TO_CHAMBER_ID;
}

/**
 * Extract base name from filename (removes path and .nii.gz extension)
 * @example "C:\path\heart_atrium_left.nii.gz" → "heart_atrium_left"
 * @example "atrium_left.nii.gz" → "atrium_left"
 */
function extractBaseName(filename: string): string {
  // Handle both forward and back slashes
  const parts = filename.split(/[/\\]/);
  const basename = parts[parts.length - 1];
  return basename.replace(/\.nii\.gz$/i, '').replace(/\.nii$/i, '');
}

/**
 * Map filename to heart chamber ID
 */
function filenameToStructureId(filename: string): HeartChamberId | null {
  const baseName = extractBaseName(filename);
  return FILENAME_TO_CHAMBER_ID[baseName] ?? null;
}

/**
 * Load a single heart chamber NIfTI file
 */
export async function loadHeartChamberFile(file: File): Promise<HeartChamberLoadResult | null> {
  const structureId = filenameToStructureId(file.name);
  
  // Validate it's a heart chamber structure
  if (!structureId || !ALL_HEART_CHAMBER_IDS.includes(structureId)) {
    console.log(`[HeartChamberLoader] Skipping non-heart structure: ${file.name}`);
    return null;
  }
  
  try {
    console.log(`[HeartChamberLoader] Loading ${file.name} as ${structureId}`);
    
    // Read the NIfTI file using itk-wasm
    const { image, webWorker } = await readImage(file);
    webWorker?.terminate();
    
    // Convert to VTK image data
    const vtkImageData = vtkITKHelper.convertItkToVtkImage(image);
    
    // Get dimensions and spatial info
    const dimensions: [number, number, number] = [
      image.size[0],
      image.size[1],
      image.size[2]
    ];
    
    const spacing: [number, number, number] = [
      image.spacing[0],
      image.spacing[1],
      image.spacing[2]
    ];
    
    const origin: [number, number, number] = [
      image.origin[0],
      image.origin[1],
      image.origin[2]
    ];
    
    const definition = HEART_CHAMBER_DEFINITIONS[structureId];
    
    return {
      structureId,
      displayName: definition.name,
      vtkImageData,
      dimensions,
      spacing,
      origin
    };
  } catch (error) {
    console.error(`[HeartChamberLoader] Failed to load ${file.name}:`, error);
    return null;
  }
}

/**
 * Load multiple heart chamber files
 */
export async function loadHeartChamberFiles(
  files: File[],
  onProgress?: (current: number, total: number, filename: string) => void
): Promise<{
  loaded: HeartChamberLoadResult[];
  warnings: string[];
}> {
  const loaded: HeartChamberLoadResult[] = [];
  const warnings: string[] = [];
  
  // Filter to only NIfTI files
  const niftiFiles = files.filter(file => {
    const name = file.name.toLowerCase();
    return name.endsWith('.nii') || name.endsWith('.nii.gz');
  });
  
  // Filter to only heart chamber structures
  const heartFiles = niftiFiles.filter(file => isHeartChamberFile(file.name));
  
  if (heartFiles.length === 0) {
    warnings.push('No heart chamber segmentation files found');
    return { loaded, warnings };
  }
  
  // Load each file
  for (let i = 0; i < heartFiles.length; i++) {
    const file = heartFiles[i];
    onProgress?.(i + 1, heartFiles.length, file.name);
    
    const result = await loadHeartChamberFile(file);
    if (result) {
      loaded.push(result);
    } else {
      warnings.push(`Failed to load: ${file.name}`);
    }
  }
  
  // Check for missing heart structures
  const loadedIds = loaded.map(r => r.structureId);
  const missingIds = ALL_HEART_CHAMBER_IDS.filter(id => !loadedIds.includes(id));
  
  if (missingIds.length > 0 && loaded.length > 0) {
    warnings.push(`Missing heart structures: ${missingIds.map(id => HEART_CHAMBER_DEFINITIONS[id].name).join(', ')}`);
  }
  
  return { loaded, warnings };
}

/**
 * Convert HeartChamberLoadResult to HeartChamberStructure for store
 */
export function toHeartChamberStructure(result: HeartChamberLoadResult): HeartChamberStructure {
  const definition = HEART_CHAMBER_DEFINITIONS[result.structureId];
  
  return {
    id: result.structureId,
    name: definition.name,
    loaded: true,
    visible: true,
    color: definition.color,
    vtkImageData: result.vtkImageData
  };
}

/**
 * Detect heartchambers_highres files from a list of files
 */
export function detectHeartChamberFiles(files: File[]): {
  heartFiles: File[];
  otherFiles: File[];
} {
  const heartFiles: File[] = [];
  const otherFiles: File[] = [];
  
  for (const file of files) {
    if (isHeartChamberFile(file.name)) {
      heartFiles.push(file);
    } else {
      otherFiles.push(file);
    }
  }
  
  return { heartFiles, otherFiles };
}
