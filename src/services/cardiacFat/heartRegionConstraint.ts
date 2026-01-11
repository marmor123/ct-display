/**
 * Heart Region Constraint Service
 * Feature: 006-epicardial-fat-display
 * 
 * Creates a spatial constraint mask from heart chamber segmentations.
 * Uses spherical dilation to expand the heart region by a configurable margin.
 */

import vtkImageData from '@kitware/vtk.js/Common/DataModel/ImageData';
import vtkDataArray from '@kitware/vtk.js/Common/Core/DataArray';
import type { HeartChamberStructure } from '@/types/cardiacFat';

/**
 * Result of constraint mask computation
 */
export interface ConstraintMaskResult {
  mask: Uint8Array;
  dimensions: [number, number, number];
  spacing: [number, number, number];
  origin: [number, number, number];
  voxelCount: number;
}

/**
 * Compute union of multiple heart chamber masks
 * @param structures - Map of heart chamber structures with vtkImageData
 * @returns Combined binary mask or null if no valid structures
 */
export function computeHeartUnionMask(
  structures: Map<string, HeartChamberStructure>
): { mask: Uint8Array; dimensions: [number, number, number]; spacing: [number, number, number]; origin: [number, number, number] } | null {
  let unionMask: Uint8Array | null = null;
  let dimensions: [number, number, number] | null = null;
  let spacing: [number, number, number] | null = null;
  let origin: [number, number, number] | null = null;
  
  structures.forEach((structure) => {
    if (!structure.vtkImageData) return;
    
    const imageData = structure.vtkImageData as vtkImageData;
    const scalars = imageData.getPointData().getScalars();
    if (!scalars) return;
    
    const data = scalars.getData() as Uint8Array | Int16Array | Float32Array;
    const dims = imageData.getDimensions() as [number, number, number];
    const sp = imageData.getSpacing() as [number, number, number];
    const orig = imageData.getOrigin() as [number, number, number];
    
    if (!unionMask) {
      // First structure - initialize arrays
      dimensions = dims;
      spacing = sp;
      origin = orig;
      const size = dims[0] * dims[1] * dims[2];
      unionMask = new Uint8Array(size);
      
      // Copy first structure's mask
      for (let i = 0; i < size; i++) {
        unionMask[i] = data[i] > 0 ? 1 : 0;
      }
    } else {
      // Verify dimensions match
      if (dims[0] !== dimensions![0] || dims[1] !== dimensions![1] || dims[2] !== dimensions![2]) {
        console.warn(`[HeartRegionConstraint] Dimension mismatch for ${structure.id}: expected ${dimensions}, got ${dims}`);
        return;
      }
      
      // Union with existing mask
      const size = dimensions![0] * dimensions![1] * dimensions![2];
      for (let i = 0; i < size; i++) {
        if (data[i] > 0) {
          unionMask[i] = 1;
        }
      }
    }
  });
  
  if (!unionMask || !dimensions || !spacing || !origin) {
    return null;
  }
  
  return { mask: unionMask, dimensions, spacing, origin };
}

/**
 * Convert margin from mm to voxels based on spacing
 */
export function marginMmToVoxels(
  marginMm: number, 
  spacing: [number, number, number]
): [number, number, number] {
  return [
    Math.ceil(marginMm / spacing[0]),
    Math.ceil(marginMm / spacing[1]),
    Math.ceil(marginMm / spacing[2])
  ];
}

/**
 * Apply spherical dilation to a binary mask
 * This is a simplified CPU implementation - use dilationWorker for better performance
 * @param mask - Input binary mask
 * @param dimensions - Volume dimensions [x, y, z]
 * @param marginVoxels - Dilation radius in voxels for each axis
 * @returns Dilated mask
 */
export function dilateMask(
  mask: Uint8Array,
  dimensions: [number, number, number],
  marginVoxels: [number, number, number],
  onProgress?: (percent: number) => void
): Uint8Array {
  const [dimX, dimY, dimZ] = dimensions;
  const [radiusX, radiusY, radiusZ] = marginVoxels;
  const size = dimX * dimY * dimZ;
  
  // Create output mask
  const dilated = new Uint8Array(size);
  
  // Build spherical kernel offsets
  const kernelOffsets: { dx: number; dy: number; dz: number }[] = [];
  for (let dz = -radiusZ; dz <= radiusZ; dz++) {
    for (let dy = -radiusY; dy <= radiusY; dy++) {
      for (let dx = -radiusX; dx <= radiusX; dx++) {
        // Check if within ellipsoid
        const normalizedDist = 
          (dx / radiusX) ** 2 + 
          (dy / radiusY) ** 2 + 
          (dz / radiusZ) ** 2;
        if (normalizedDist <= 1.0) {
          kernelOffsets.push({ dx, dy, dz });
        }
      }
    }
  }
  
  console.log(`[HeartRegionConstraint] Dilation kernel has ${kernelOffsets.length} voxels`);
  
  // Apply dilation
  let lastProgress = 0;
  for (let z = 0; z < dimZ; z++) {
    // Progress reporting
    const progress = Math.floor((z / dimZ) * 100);
    if (progress > lastProgress) {
      lastProgress = progress;
      onProgress?.(progress);
    }
    
    for (let y = 0; y < dimY; y++) {
      for (let x = 0; x < dimX; x++) {
        const idx = x + y * dimX + z * dimX * dimY;
        
        if (mask[idx] > 0) {
          // This voxel is part of heart - dilate it
          for (const { dx, dy, dz } of kernelOffsets) {
            const nx = x + dx;
            const ny = y + dy;
            const nz = z + dz;
            
            // Bounds check
            if (nx >= 0 && nx < dimX && ny >= 0 && ny < dimY && nz >= 0 && nz < dimZ) {
              const nidx = nx + ny * dimX + nz * dimX * dimY;
              dilated[nidx] = 1;
            }
          }
        }
      }
    }
  }
  
  onProgress?.(100);
  
  // Count dilated voxels
  let dilatedCount = 0;
  for (let i = 0; i < size; i++) {
    if (dilated[i] > 0) dilatedCount++;
  }
  console.log(`[HeartRegionConstraint] Dilated mask has ${dilatedCount} voxels (${(dilatedCount / size * 100).toFixed(2)}%)`);
  
  return dilated;
}

/**
 * Apply constraint mask to a volume by setting voxels outside mask to -1000 HU (air)
 * @param volumeData - Original vtkImageData with HU values
 * @param constraintMask - Binary mask (1 = inside heart region, 0 = outside)
 * @returns New vtkImageData with masked values
 */
export function applyMaskToVolume(
  volumeData: vtkImageData,
  constraintMask: Uint8Array
): vtkImageData {
  const scalars = volumeData.getPointData().getScalars();
  if (!scalars) {
    throw new Error('Volume has no scalar data');
  }
  
  const originalData = scalars.getData() as Int16Array | Float32Array;
  const dimensions = volumeData.getDimensions();
  const spacing = volumeData.getSpacing();
  const origin = volumeData.getOrigin();
  
  const size = dimensions[0] * dimensions[1] * dimensions[2];
  
  if (constraintMask.length !== size) {
    throw new Error(`Mask size mismatch: expected ${size}, got ${constraintMask.length}`);
  }
  
  // Create new scalar data with masked values
  const maskedData = new Int16Array(size);
  const AIR_HU = -1000;
  
  for (let i = 0; i < size; i++) {
    if (constraintMask[i] > 0) {
      // Inside heart region - keep original value
      maskedData[i] = originalData[i];
    } else {
      // Outside heart region - set to air
      maskedData[i] = AIR_HU;
    }
  }
  
  // Create new vtkImageData
  const maskedImageData = vtkImageData.newInstance();
  maskedImageData.setDimensions(dimensions);
  maskedImageData.setSpacing(spacing);
  maskedImageData.setOrigin(origin);
  
  const maskedScalars = vtkDataArray.newInstance({
    numberOfComponents: 1,
    values: maskedData,
    name: 'maskedScalars'
  });
  
  maskedImageData.getPointData().setScalars(maskedScalars);
  
  return maskedImageData;
}

/**
 * Compute complete constraint mask pipeline
 * @param structures - Heart chamber structures
 * @param marginMm - Dilation margin in mm
 * @param onProgress - Progress callback
 * @returns ConstraintMaskResult or null
 */
export async function computeConstraintMask(
  structures: Map<string, HeartChamberStructure>,
  marginMm: number,
  onProgress?: (percent: number) => void
): Promise<ConstraintMaskResult | null> {
  // Step 1: Compute union (0-20%)
  onProgress?.(0);
  const unionResult = computeHeartUnionMask(structures);
  if (!unionResult) {
    console.warn('[HeartRegionConstraint] No valid heart structures for union');
    return null;
  }
  onProgress?.(20);
  
  // Step 2: Convert margin to voxels
  const marginVoxels = marginMmToVoxels(marginMm, unionResult.spacing);
  console.log(`[HeartRegionConstraint] Margin ${marginMm}mm = ${marginVoxels} voxels`);
  
  // Step 3: Dilate mask (20-100%)
  const dilatedMask = dilateMask(
    unionResult.mask,
    unionResult.dimensions,
    marginVoxels,
    (p) => onProgress?.(20 + p * 0.8)
  );
  
  // Count voxels
  let voxelCount = 0;
  for (let i = 0; i < dilatedMask.length; i++) {
    if (dilatedMask[i] > 0) voxelCount++;
  }
  
  return {
    mask: dilatedMask,
    dimensions: unionResult.dimensions,
    spacing: unionResult.spacing,
    origin: unionResult.origin,
    voxelCount
  };
}
