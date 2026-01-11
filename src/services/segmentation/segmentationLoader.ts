/**
 * Segmentation Loader Service
 * Feature: 005-totalsegmentator-integration
 * 
 * Loads NIfTI segmentation files using itk-wasm.
 */

import { readImage } from '@itk-wasm/image-io';
import { filenameToStructureId, getStructureDisplayName } from '@/constants/anatomyCategories';

/**
 * Result of parsing a NIfTI segmentation file
 */
export interface SegmentationLoadResult {
  structureId: string;
  displayName: string;
  labelData: Uint8Array | Float32Array | Int16Array;
  dimensions: [number, number, number];
  spacing: [number, number, number];
  origin: [number, number, number];
  direction: number[];
}

/**
 * Load a NIfTI segmentation file and extract label data
 */
export async function loadSegmentationFile(file: File): Promise<SegmentationLoadResult> {
  // Read the NIfTI file using itk-wasm
  const { image } = await readImage(file);
  
  // Extract structure ID from filename (e.g., "liver.nii.gz" -> "liver")
  const structureId = filenameToStructureId(file.name);
  const displayName = getStructureDisplayName(structureId);
  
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
  
  // Extract direction matrix (3x3 flattened to 9 elements)
  const direction: number[] = [];
  for (let i = 0; i < image.direction.length; i++) {
    direction.push(Number(image.direction[i]));
  }
  
  // Get the label data as typed array
  let labelData: Uint8Array | Float32Array | Int16Array;
  
  // Handle different pixel types from NIfTI
  if (image.data instanceof Uint8Array) {
    labelData = image.data;
  } else if (image.data instanceof Float32Array) {
    labelData = image.data;
  } else if (image.data instanceof Int16Array) {
    labelData = image.data;
  } else {
    // Convert other types to Uint8Array
    labelData = new Uint8Array(image.data as ArrayLike<number>);
  }
  
  return {
    structureId,
    displayName,
    labelData,
    dimensions,
    spacing,
    origin,
    direction
  };
}

/**
 * Process multiple segmentation files
 */
export async function loadSegmentationFiles(
  files: File[],
  onProgress?: (current: number, total: number, filename: string) => void
): Promise<SegmentationLoadResult[]> {
  const results: SegmentationLoadResult[] = [];
  
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    onProgress?.(i + 1, files.length, file.name);
    
    try {
      const result = await loadSegmentationFile(file);
      results.push(result);
    } catch (error) {
      console.error(`Failed to load segmentation file: ${file.name}`, error);
      // Continue with other files
    }
  }
  
  return results;
}

/**
 * Filter files to only include valid NIfTI segmentation files
 */
export function filterNiftiFiles(files: FileList | File[]): File[] {
  const fileArray = Array.from(files);
  return fileArray.filter(file => {
    const name = file.name.toLowerCase();
    return name.endsWith('.nii') || name.endsWith('.nii.gz');
  });
}
