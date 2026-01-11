/**
 * Fat Exporter Service
 * Feature: 006-epicardial-fat-display
 * 
 * Exports detected fat regions as NIfTI binary masks for downstream analysis.
 * Supports both unconstrained and constrained (pericardial) fat exports.
 */

import { writeImage, type Image } from '@itk-wasm/image-io';
import type vtkImageData from '@kitware/vtk.js/Common/DataModel/ImageData';
import { DEFAULT_FAT_HU_RANGE } from '@/types/cardiacFat';

/**
 * Export options
 */
export interface FatExportOptions {
  sourceFilename?: string;
  huRange: { lower: number; upper: number };
  constraintEnabled: boolean;
  constraintMargin?: number;
}

/**
 * Generate filename for exported fat mask
 */
export function generateExportFilename(options: FatExportOptions): string {
  const timestamp = new Date().toISOString().slice(0, 19).replace(/[T:]/g, '-');
  const sourcePart = options.sourceFilename 
    ? options.sourceFilename.replace(/\.(nii|nii\.gz)$/i, '') + '_'
    : '';
  const huPart = `HU${options.huRange.lower}to${options.huRange.upper}`;
  const constraintPart = options.constraintEnabled 
    ? `_constrained${options.constraintMargin || 15}mm`
    : '_unconstrained';
  
  return `${sourcePart}fat_mask_${huPart}${constraintPart}_${timestamp}.nii.gz`;
}

/**
 * Create binary fat mask from volume data based on HU thresholds
 */
export function createFatMask(
  volumeData: vtkImageData,
  huRange: { lower: number; upper: number },
  constraintMask?: Uint8Array
): Uint8Array {
  const scalars = volumeData.getPointData().getScalars();
  if (!scalars) {
    throw new Error('Volume has no scalar data');
  }
  
  const data = scalars.getData() as Int16Array | Float32Array;
  const dimensions = volumeData.getDimensions();
  const size = dimensions[0] * dimensions[1] * dimensions[2];
  
  const fatMask = new Uint8Array(size);
  
  for (let i = 0; i < size; i++) {
    const hu = data[i];
    const isInFatRange = hu >= huRange.lower && hu <= huRange.upper;
    const isInConstraint = !constraintMask || constraintMask[i] > 0;
    
    if (isInFatRange && isInConstraint) {
      fatMask[i] = 1;
    }
  }
  
  return fatMask;
}

/**
 * Convert vtkImageData mask to ITK Image format
 */
function vtkMaskToItkImage(
  volumeData: vtkImageData,
  mask: Uint8Array
): Image {
  const dimensions = volumeData.getDimensions();
  const spacing = volumeData.getSpacing();
  const origin = volumeData.getOrigin();
  const direction = volumeData.getDirection();
  
  // Create ITK Image
  const itkImage: Image = {
    imageType: {
      dimension: 3,
      componentType: 'uint8',
      pixelType: 'Scalar',
      components: 1,
    },
    name: 'fat_mask',
    origin: [origin[0], origin[1], origin[2]],
    spacing: [spacing[0], spacing[1], spacing[2]],
    direction: new Float64Array([
      direction[0], direction[1], direction[2],
      direction[3], direction[4], direction[5],
      direction[6], direction[7], direction[8]
    ]),
    size: [dimensions[0], dimensions[1], dimensions[2]],
    data: mask,
    metadata: new Map(),
  };
  
  return itkImage;
}

/**
 * Export fat mask as NIfTI file
 */
export async function exportFatMask(
  volumeData: vtkImageData,
  huRange: { lower: number; upper: number } = DEFAULT_FAT_HU_RANGE,
  constraintMask?: Uint8Array,
  options: Partial<FatExportOptions> = {}
): Promise<Blob> {
  console.log('[FatExporter] Creating fat mask...');
  
  // Create binary fat mask
  const fatMask = createFatMask(volumeData, huRange, constraintMask);
  
  // Count fat voxels
  let fatVoxelCount = 0;
  for (let i = 0; i < fatMask.length; i++) {
    if (fatMask[i] > 0) fatVoxelCount++;
  }
  console.log(`[FatExporter] Fat mask has ${fatVoxelCount} voxels`);
  
  if (fatVoxelCount === 0) {
    throw new Error('No fat voxels detected in the specified HU range');
  }
  
  // Convert to ITK Image
  const itkImage = vtkMaskToItkImage(volumeData, fatMask);
  
  // Generate filename
  const filename = generateExportFilename({
    sourceFilename: options.sourceFilename,
    huRange,
    constraintEnabled: !!constraintMask,
    constraintMargin: options.constraintMargin,
  });
  
  console.log(`[FatExporter] Writing NIfTI file: ${filename}`);
  
  // Write to NIfTI format
  const { webWorker, serializedImage } = await writeImage(itkImage, filename);
  webWorker?.terminate();
  
  // Create Blob from serialized data
  // Handle potential SharedArrayBuffer backing by creating a proper ArrayBuffer copy
  const sourceData = serializedImage.data;
  const arrayBuffer = new ArrayBuffer(sourceData.byteLength);
  const targetArray = new Uint8Array(arrayBuffer);
  targetArray.set(new Uint8Array(sourceData.buffer, sourceData.byteOffset, sourceData.byteLength));
  const blob = new Blob([targetArray], { type: 'application/gzip' });
  
  console.log(`[FatExporter] Export complete: ${blob.size} bytes`);
  
  return blob;
}

/**
 * Trigger browser download of the fat mask file
 */
export function downloadFatMask(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  
  console.log(`[FatExporter] Downloaded: ${filename}`);
}

/**
 * Complete export workflow: create mask, write NIfTI, trigger download
 */
export async function exportAndDownloadFatMask(
  volumeData: vtkImageData,
  huRange: { lower: number; upper: number },
  constraintMask?: Uint8Array,
  options: Partial<FatExportOptions> = {}
): Promise<void> {
  const blob = await exportFatMask(volumeData, huRange, constraintMask, options);
  
  const filename = generateExportFilename({
    sourceFilename: options.sourceFilename,
    huRange,
    constraintEnabled: !!constraintMask,
    constraintMargin: options.constraintMargin,
  });
  
  downloadFatMask(blob, filename);
}
