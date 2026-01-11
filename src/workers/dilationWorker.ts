/**
 * Dilation Worker
 * Feature: 006-epicardial-fat-display
 * 
 * Web Worker for computing mask union and morphological dilation.
 * Runs in background thread to maintain UI responsiveness.
 */

import type { 
  MaskComputeRequest, 
  MaskWorkerMessage 
} from '../types/cardiacFat';

// Handle incoming messages
self.onmessage = (event: MessageEvent<MaskComputeRequest>) => {
  const request = event.data;
  
  try {
    switch (request.type) {
      case 'compute-union':
        computeUnion(request);
        break;
      case 'compute-dilation':
        computeDilation(request);
        break;
      default:
        postError(`Unknown request type: ${(request as MaskComputeRequest).type}`);
    }
  } catch (error) {
    postError(error instanceof Error ? error.message : 'Unknown error occurred');
  }
};

/**
 * Post progress message back to main thread
 */
function postProgress(percent: number, stage: 'union' | 'dilation'): void {
  const message: MaskWorkerMessage = {
    type: 'progress',
    percent,
    stage
  };
  self.postMessage(message);
}

/**
 * Post result message back to main thread
 */
function postResult(mask: ArrayBuffer, dimensions: [number, number, number]): void {
  const message: MaskWorkerMessage = {
    type: 'result',
    mask,
    dimensions
  };
  self.postMessage(message, { transfer: [mask] }); // Transfer ownership
}

/**
 * Post error message back to main thread
 */
function postError(errorMessage: string): void {
  const message: MaskWorkerMessage = {
    type: 'error',
    message: errorMessage
  };
  self.postMessage(message);
}

/**
 * Compute union of multiple binary masks
 * Output: 1 if any input mask has value > 0, else 0
 */
function computeUnion(request: MaskComputeRequest): void {
  const { masks, dimensions } = request;
  
  if (!masks || masks.length === 0) {
    postError('No masks provided for union operation');
    return;
  }
  
  const [dimX, dimY, dimZ] = dimensions;
  const totalVoxels = dimX * dimY * dimZ;
  
  // Create output mask
  const unionMask = new Uint8Array(totalVoxels);
  
  // Convert ArrayBuffers to typed arrays
  const inputMasks = masks.map(buffer => new Uint8Array(buffer));
  
  // Compute union: O(n * m) where n = voxels, m = masks
  const progressInterval = Math.floor(totalVoxels / 20); // 5% increments
  
  for (let i = 0; i < totalVoxels; i++) {
    // Check if any mask has this voxel set
    for (const mask of inputMasks) {
      if (mask[i] > 0) {
        unionMask[i] = 1;
        break;
      }
    }
    
    // Report progress
    if (i % progressInterval === 0) {
      postProgress(Math.floor((i / totalVoxels) * 100), 'union');
    }
  }
  
  postProgress(100, 'union');
  postResult(unionMask.buffer, dimensions);
}

/**
 * Compute morphological dilation with spherical kernel
 * Dilates the mask by marginMm using image spacing
 */
function computeDilation(request: MaskComputeRequest): void {
  const { unionMask, dimensions, spacing, marginMm } = request;
  
  if (!unionMask || !spacing || marginMm === undefined) {
    postError('Missing required parameters for dilation operation');
    return;
  }
  
  const [dimX, dimY, dimZ] = dimensions;
  const [spX, spY, spZ] = spacing;
  const totalVoxels = dimX * dimY * dimZ;
  
  // Convert margin from mm to voxels for each axis
  const radiusX = Math.ceil(marginMm / spX);
  const radiusY = Math.ceil(marginMm / spY);
  const radiusZ = Math.ceil(marginMm / spZ);
  
  const inputMask = new Uint8Array(unionMask);
  const outputMask = new Uint8Array(totalVoxels);
  
  // Copy original mask to output first
  outputMask.set(inputMask);
  
  // Pre-compute spherical kernel offsets for efficiency
  const kernelOffsets: { dx: number; dy: number; dz: number }[] = [];
  const marginMmSquared = marginMm * marginMm;
  
  for (let dz = -radiusZ; dz <= radiusZ; dz++) {
    for (let dy = -radiusY; dy <= radiusY; dy++) {
      for (let dx = -radiusX; dx <= radiusX; dx++) {
        // Check if this offset is within spherical radius (using mm distances)
        const distSquared = (dx * spX) ** 2 + (dy * spY) ** 2 + (dz * spZ) ** 2;
        if (distSquared <= marginMmSquared) {
          kernelOffsets.push({ dx, dy, dz });
        }
      }
    }
  }
  
  // Progress tracking
  const progressInterval = Math.floor(totalVoxels / 20);
  let processedCount = 0;
  
  // Find all set voxels in input and dilate around them
  for (let z = 0; z < dimZ; z++) {
    for (let y = 0; y < dimY; y++) {
      for (let x = 0; x < dimX; x++) {
        const idx = x + y * dimX + z * dimX * dimY;
        
        // Only dilate from set voxels
        if (inputMask[idx] > 0) {
          // Apply kernel
          for (const { dx, dy, dz } of kernelOffsets) {
            const nx = x + dx;
            const ny = y + dy;
            const nz = z + dz;
            
            // Bounds check
            if (nx >= 0 && nx < dimX && ny >= 0 && ny < dimY && nz >= 0 && nz < dimZ) {
              const nidx = nx + ny * dimX + nz * dimX * dimY;
              outputMask[nidx] = 1;
            }
          }
        }
        
        processedCount++;
        if (processedCount % progressInterval === 0) {
          postProgress(Math.floor((processedCount / totalVoxels) * 100), 'dilation');
        }
      }
    }
  }
  
  postProgress(100, 'dilation');
  postResult(outputMask.buffer, dimensions);
}

// TypeScript doesn't know about Web Worker context by default
export {};
