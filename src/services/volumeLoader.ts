import { useViewerStore } from '@/store/viewerStore';
import vtkITKHelper from '@kitware/vtk.js/Common/DataModel/ITKHelper';
import vtkImageData from '@kitware/vtk.js/Common/DataModel/ImageData';
import vtkDataArray from '@kitware/vtk.js/Common/Core/DataArray';
// @ts-ignore
import { readImage } from '@itk-wasm/image-io';

// Maximum voxels for software rendering (SwiftShader) - ~50 million voxels
const MAX_SWIFTSHADER_VOXELS = 50_000_000;

// Default texture memory limit (conservative - Chrome/ANGLE limits to ~1GB)
// We use 800MB as a safe default with margin
const DEFAULT_MAX_TEXTURE_BYTES = 800 * 1024 * 1024;

/**
 * Calculate the memory size of a volume texture in bytes
 * VTK.js uses 16-bit (2 bytes) per voxel for CT data typically
 */
function calculateVolumeTextureSize(dims: number[], bytesPerVoxel: number = 2): number {
  return dims[0] * dims[1] * dims[2] * bytesPerVoxel;
}

/**
 * Downsample a vtkImageData volume by factor of 2 in each dimension
 */
function downsampleVolume(vtkImage: vtkImageData, factor: number = 2): vtkImageData {
  const dims = vtkImage.getDimensions();
  const spacing = vtkImage.getSpacing();
  const origin = vtkImage.getOrigin();
  const direction = vtkImage.getDirection();
  const scalars = vtkImage.getPointData().getScalars();
  const data = scalars.getData();
  
  // New dimensions (rounded down)
  const newDims = [
    Math.floor(dims[0] / factor),
    Math.floor(dims[1] / factor),
    Math.floor(dims[2] / factor)
  ];
  
  // New spacing (scaled up)
  const newSpacing = [
    spacing[0] * factor,
    spacing[1] * factor,
    spacing[2] * factor
  ];
  
  // Create new data array - use average of neighboring voxels
  const newSize = newDims[0] * newDims[1] * newDims[2];
  const newData = new Int16Array(newSize);
  
  for (let z = 0; z < newDims[2]; z++) {
    for (let y = 0; y < newDims[1]; y++) {
      for (let x = 0; x < newDims[0]; x++) {
        // Average the voxels in the factor x factor x factor block
        let sum = 0;
        let count = 0;
        for (let dz = 0; dz < factor && z * factor + dz < dims[2]; dz++) {
          for (let dy = 0; dy < factor && y * factor + dy < dims[1]; dy++) {
            for (let dx = 0; dx < factor && x * factor + dx < dims[0]; dx++) {
              const srcIdx = (x * factor + dx) + 
                           (y * factor + dy) * dims[0] + 
                           (z * factor + dz) * dims[0] * dims[1];
              sum += data[srcIdx];
              count++;
            }
          }
        }
        const dstIdx = x + y * newDims[0] + z * newDims[0] * newDims[1];
        newData[dstIdx] = Math.round(sum / count);
      }
    }
  }
  
  // Create new vtkImageData
  const downsampled = vtkImageData.newInstance();
  downsampled.setDimensions(newDims);
  downsampled.setSpacing(newSpacing);
  downsampled.setOrigin(origin);
  downsampled.setDirection(direction);
  
  const newScalars = vtkDataArray.newInstance({
    numberOfComponents: 1,
    values: newData,
    name: 'Scalars'
  });
  downsampled.getPointData().setScalars(newScalars);
  
  console.log(`[volumeLoader] Downsampled from ${dims.join('x')} to ${newDims.join('x')}`);
  
  return downsampled;
}

export async function loadVolume(files: FileList | File[]): Promise<void> {
    const fileArray = Array.from(files);
    if (fileArray.length === 0) return;

    const store = useViewerStore.getState();
    store.setLoading(true, 0);

    try {
      let itkImage;
      const file = fileArray[0];

      if (file.name.endsWith('.nii.gz') || file.name.endsWith('.nii')) {
          const result = await readImage(file);
          itkImage = result.image;
          result.webWorker && result.webWorker.terminate(); 
      } else {
        const { image, webWorker } = await readImage(file);
        itkImage = image;
        webWorker && webWorker.terminate();
      }

      // Convert to VTK
      let vtkImage = vtkITKHelper.convertItkToVtkImage(itkImage);
      
      // Get GPU state for memory limits
      const gpuState = store.cardiacFat?.gpuState;
      const dims = vtkImage.getDimensions();
      const totalVoxels = dims[0] * dims[1] * dims[2];
      const scalars = vtkImage.getPointData().getScalars();
      const bytesPerVoxel = scalars.getElementComponentSize() || 2; // Default to 2 bytes (Int16)
      const textureSize = calculateVolumeTextureSize(dims, bytesPerVoxel);
      
      // Get the max texture memory (from GPU detection or use default)
      const maxTextureMemory = gpuState?.maxTextureMemoryBytes ?? DEFAULT_MAX_TEXTURE_BYTES;
      
      console.log(`[volumeLoader] Volume: ${dims.join('x')}, ${totalVoxels} voxels, ${(textureSize / (1024*1024)).toFixed(0)}MB texture`);
      console.log(`[volumeLoader] GPU max texture memory: ${(maxTextureMemory / (1024*1024)).toFixed(0)}MB`);
      
      let downsampleReason: string | null = null;
      let downsampleFactor = 1;
      
      // Check 1: SwiftShader (software WebGL) - strict voxel limit
      if (gpuState?.isSwiftShader && totalVoxels > MAX_SWIFTSHADER_VOXELS) {
        downsampleReason = 'software rendering';
        while (totalVoxels / Math.pow(downsampleFactor + 1, 3) > MAX_SWIFTSHADER_VOXELS) {
          downsampleFactor++;
        }
        downsampleFactor++;
      }
      // Check 2: Texture memory limit exceeded (even with hardware WebGL)
      else if (textureSize > maxTextureMemory) {
        downsampleReason = 'GPU texture memory limit';
        // Calculate factor needed to fit in memory
        // Factor of 2 reduces memory by 8x (2^3)
        let currentSize = textureSize;
        while (currentSize > maxTextureMemory * 0.9) { // 90% to leave margin
          downsampleFactor++;
          currentSize = textureSize / Math.pow(downsampleFactor, 3);
        }
      }
      
      // Apply downsampling if needed
      if (downsampleFactor > 1) {
        console.warn(`[volumeLoader] Volume texture (${(textureSize / (1024*1024)).toFixed(0)}MB) exceeds limit (${(maxTextureMemory / (1024*1024)).toFixed(0)}MB), downsampling by ${downsampleFactor}x`);
        
        vtkImage = downsampleVolume(vtkImage, downsampleFactor);
        
        const newDims = vtkImage.getDimensions();
        const newTextureSize = calculateVolumeTextureSize(newDims, bytesPerVoxel);
        console.log(`[volumeLoader] After downsampling: ${newDims.join('x')}, ${(newTextureSize / (1024*1024)).toFixed(0)}MB texture`);
        
        // Update GPU state to indicate reduced quality
        store.setGPUState({
          isReducedQuality: true,
          reductionReason: `Volume downsampled ${downsampleFactor}x due to ${downsampleReason}`
        });
        
        // Show warning to user (non-blocking)
        setTimeout(() => {
          alert(`Volume was automatically downsampled by ${downsampleFactor}x to fit in GPU memory.\n\nOriginal: ${dims.join('x')} (${(textureSize / (1024*1024)).toFixed(0)}MB)\nDownsampled: ${newDims.join('x')} (${(newTextureSize / (1024*1024)).toFixed(0)}MB)\n\nReason: ${downsampleReason}`);
        }, 100);
      }
      
      const finalDims = vtkImage.getDimensions();
      const spacing = vtkImage.getSpacing();
      const origin = vtkImage.getOrigin();
      const finalScalars = vtkImage.getPointData().getScalars();
      const range = finalScalars.getRange();

      // Updates GLOBAL store, which triggers ALL managers
      store.setPrimaryVolume({
        dimensions: [finalDims[0], finalDims[1], finalDims[2]],
        spacing: [spacing[0], spacing[1], spacing[2]],
        origin: [origin[0], origin[1], origin[2]],
        range: [range[0], range[1]],
      }, vtkImage);

      store.setLoading(false, 100);

    } catch (error) {
      console.error('Error loading volume:', error);
      store.setLoading(false);
    }
}
