/**
 * Mesh Generator Service
 * Feature: 005-totalsegmentator-integration
 * 
 * Generates 3D meshes from binary label data using VTK.js Marching Cubes.
 */

import vtkImageData from '@kitware/vtk.js/Common/DataModel/ImageData';
// @ts-ignore - vtk.js missing type declarations
import vtkImageMarchingCubes from '@kitware/vtk.js/Filters/General/ImageMarchingCubes';
import vtkDataArray from '@kitware/vtk.js/Common/Core/DataArray';
import vtkMapper from '@kitware/vtk.js/Rendering/Core/Mapper';
import vtkActor from '@kitware/vtk.js/Rendering/Core/Actor';
import type { MeshQuality, MeshData } from '@/types/segmentation';
import { MESH_QUALITY_SETTINGS } from '@/types/segmentation';
import type { SegmentationLoadResult } from './segmentationLoader';

/**
 * Result of mesh generation
 */
export interface MeshGenerationResult {
  structureId: string;
  meshData: MeshData;
  color: [number, number, number];
}

/**
 * Generate a mesh from binary label data using Marching Cubes
 */
export function generateMesh(
  segmentation: SegmentationLoadResult,
  quality: MeshQuality = 'medium',
  color: [number, number, number] = [0.5, 0.5, 0.5]
): MeshGenerationResult {
  const settings = MESH_QUALITY_SETTINGS[quality];
  const { labelData, dimensions, spacing, origin, structureId } = segmentation;
  
  // Apply downsampling if needed for quality setting
  const { 
    processedData, 
    processedDimensions, 
    processedSpacing 
  } = downsampleIfNeeded(labelData, dimensions, spacing, settings.downsampleFactor);
  
  // Create VTK.js image data
  const imageData = vtkImageData.newInstance();
  imageData.setDimensions(processedDimensions);
  imageData.setSpacing(processedSpacing);
  imageData.setOrigin(origin);
  
  // Create scalar data array
  const scalars = vtkDataArray.newInstance({
    numberOfComponents: 1,
    values: processedData,
    name: 'scalars'
  });
  
  imageData.getPointData().setScalars(scalars);
  
  // Run Marching Cubes
  const marchingCubes = vtkImageMarchingCubes.newInstance();
  marchingCubes.setInputData(imageData);
  marchingCubes.setContourValue(0.5); // Binary threshold
  marchingCubes.setComputeNormals(true);
  marchingCubes.setMergePoints(true);
  marchingCubes.update();
  
  const polyData = marchingCubes.getOutputData();
  
  // Create mapper and actor
  const mapper = vtkMapper.newInstance();
  mapper.setInputData(polyData);
  
  const actor = vtkActor.newInstance();
  actor.setMapper(mapper);
  
  // Set color
  actor.getProperty().setColor(color[0], color[1], color[2]);
  actor.getProperty().setOpacity(0.9);
  
  // Count polygons
  const polys = polyData.getPolys();
  const polygonCount = polys ? Math.floor(polys.getNumberOfCells()) : 0;

  const meshData: MeshData = {
    actor,
    mapper,
    polyData,
    polygonCount,
    quality
  };
  
  return {
    structureId,
    meshData,
    color
  };
}

/**
 * Downsample volume data to reduce mesh complexity
 */
function downsampleIfNeeded(
  data: Uint8Array | Float32Array | Int16Array,
  dimensions: [number, number, number],
  spacing: [number, number, number],
  factor: number
): {
  processedData: Float32Array;
  processedDimensions: [number, number, number];
  processedSpacing: [number, number, number];
} {
  // Factor of 1 means no downsampling
  if (factor === 1) {
    return {
      processedData: new Float32Array(data),
      processedDimensions: dimensions,
      processedSpacing: spacing
    };
  }
  
  const [dx, dy, dz] = dimensions;
  const newDx = Math.ceil(dx / factor);
  const newDy = Math.ceil(dy / factor);
  const newDz = Math.ceil(dz / factor);
  
  const processedData = new Float32Array(newDx * newDy * newDz);
  
  // Simple max-pooling downsampling to preserve structure boundaries
  for (let z = 0; z < newDz; z++) {
    for (let y = 0; y < newDy; y++) {
      for (let x = 0; x < newDx; x++) {
        let maxVal = 0;
        
        // Sample the block
        for (let sz = 0; sz < factor && z * factor + sz < dz; sz++) {
          for (let sy = 0; sy < factor && y * factor + sy < dy; sy++) {
            for (let sx = 0; sx < factor && x * factor + sx < dx; sx++) {
              const srcX = x * factor + sx;
              const srcY = y * factor + sy;
              const srcZ = z * factor + sz;
              const srcIdx = srcZ * dy * dx + srcY * dx + srcX;
              maxVal = Math.max(maxVal, data[srcIdx]);
            }
          }
        }
        
        const dstIdx = z * newDy * newDx + y * newDx + x;
        processedData[dstIdx] = maxVal;
      }
    }
  }
  
  return {
    processedData,
    processedDimensions: [newDx, newDy, newDz],
    processedSpacing: [
      spacing[0] * factor,
      spacing[1] * factor,
      spacing[2] * factor
    ]
  };
}

/**
 * Generate meshes for multiple segmentations in batch
 */
export async function generateMeshes(
  segmentations: SegmentationLoadResult[],
  quality: MeshQuality = 'medium',
  colors: Map<string, [number, number, number]>,
  onProgress?: (current: number, total: number, structureId: string) => void
): Promise<MeshGenerationResult[]> {
  const results: MeshGenerationResult[] = [];
  
  for (let i = 0; i < segmentations.length; i++) {
    const seg = segmentations[i];
    onProgress?.(i + 1, segmentations.length, seg.structureId);
    
    // Use setTimeout to yield to the main thread for UI updates
    await new Promise(resolve => setTimeout(resolve, 0));
    
    try {
      const color = colors.get(seg.structureId) ?? [0.5, 0.5, 0.5];
      const result = generateMesh(seg, quality, color);
      results.push(result);
    } catch (error) {
      console.error(`Failed to generate mesh for: ${seg.structureId}`, error);
    }
  }
  
  return results;
}
