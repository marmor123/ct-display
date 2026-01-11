/**
 * Fat Threshold Service
 * Feature: 006-epicardial-fat-display
 * 
 * Creates VTK transfer functions for HU-based fat visualization.
 * Default fat HU range: -190 to -30 (standard adipose tissue values)
 */

import vtkColorTransferFunction from '@kitware/vtk.js/Rendering/Core/ColorTransferFunction';
import vtkPiecewiseFunction from '@kitware/vtk.js/Common/DataModel/PiecewiseFunction';
import type { HUThresholdRange } from '@/types/cardiacFat';
import { DEFAULT_FAT_COLOR, DEFAULT_FAT_OPACITY } from '@/types/cardiacFat';

/**
 * Fat transfer function configuration
 */
export interface FatTransferFunctionConfig {
  huRange: HUThresholdRange;
  color: [number, number, number];
  opacity: number;
}

/**
 * Create a color transfer function for fat visualization
 * Uses yellow-orange gradient for clinical convention
 */
export function createFatColorTransferFunction(
  config: FatTransferFunctionConfig
): vtkColorTransferFunction {
  const { huRange, color } = config;
  const { lower, upper } = huRange;
  
  const colorTF = vtkColorTransferFunction.newInstance();
  
  // Clear any existing points
  colorTF.removeAllPoints();
  
  // Outside fat range: transparent/black
  // We use opacity=0 for these regions, but set color for smooth gradients
  
  // Below range: invisible (will be transparent via opacity)
  colorTF.addRGBPoint(lower - 1, 0, 0, 0);
  
  // Fat range: yellow-orange gradient
  // Start slightly darker
  colorTF.addRGBPoint(lower, color[0] * 0.9, color[1] * 0.9, color[2] * 0.9);
  
  // Middle of range: full color
  const midHU = (lower + upper) / 2;
  colorTF.addRGBPoint(midHU, color[0], color[1], color[2]);
  
  // End slightly brighter
  colorTF.addRGBPoint(upper, Math.min(1, color[0] * 1.1), Math.min(1, color[1] * 1.1), color[2] * 0.9);
  
  // Above range: invisible
  colorTF.addRGBPoint(upper + 1, 0, 0, 0);
  
  return colorTF;
}

/**
 * Create an opacity transfer function for fat visualization
 * Only fat voxels (within HU range) are visible
 */
export function createFatOpacityTransferFunction(
  config: FatTransferFunctionConfig
): vtkPiecewiseFunction {
  const { huRange, opacity } = config;
  const { lower, upper } = huRange;
  
  const opacityTF = vtkPiecewiseFunction.newInstance();
  
  // Clear existing points
  opacityTF.removeAllPoints();
  
  // Zero opacity outside fat range (hard cutoff)
  opacityTF.addPoint(lower - 1, 0.0);
  
  // Full opacity within fat range
  opacityTF.addPoint(lower, opacity);
  opacityTF.addPoint(upper, opacity);
  
  // Zero opacity above range
  opacityTF.addPoint(upper + 1, 0.0);
  
  return opacityTF;
}

/**
 * Update an existing color transfer function with new parameters
 */
export function updateFatColorTransferFunction(
  colorTF: vtkColorTransferFunction,
  huRange: HUThresholdRange,
  color: [number, number, number]
): void {
  colorTF.removeAllPoints();
  
  const { lower, upper } = huRange;
  const midHU = (lower + upper) / 2;
  
  colorTF.addRGBPoint(lower - 1, 0, 0, 0);
  colorTF.addRGBPoint(lower, color[0] * 0.9, color[1] * 0.9, color[2] * 0.9);
  colorTF.addRGBPoint(midHU, color[0], color[1], color[2]);
  colorTF.addRGBPoint(upper, Math.min(1, color[0] * 1.1), Math.min(1, color[1] * 1.1), color[2] * 0.9);
  colorTF.addRGBPoint(upper + 1, 0, 0, 0);
}

/**
 * Update an existing opacity transfer function with new parameters
 */
export function updateFatOpacityTransferFunction(
  opacityTF: vtkPiecewiseFunction,
  huRange: HUThresholdRange,
  opacity: number
): void {
  opacityTF.removeAllPoints();
  
  const { lower, upper } = huRange;
  
  opacityTF.addPoint(lower - 1, 0.0);
  opacityTF.addPoint(lower, opacity);
  opacityTF.addPoint(upper, opacity);
  opacityTF.addPoint(upper + 1, 0.0);
}

/**
 * Create transfer functions for excluded fat (gray, semi-transparent)
 * Used when showing fat outside the heart region constraint
 */
export function createExcludedFatTransferFunctions(
  huRange: HUThresholdRange
): {
  colorTF: vtkColorTransferFunction;
  opacityTF: vtkPiecewiseFunction;
} {
  const grayColor: [number, number, number] = [0.5, 0.5, 0.5];
  const excludedOpacity = 0.3;
  
  const colorTF = createFatColorTransferFunction({
    huRange,
    color: grayColor,
    opacity: excludedOpacity
  });
  
  const opacityTF = createFatOpacityTransferFunction({
    huRange,
    color: grayColor,
    opacity: excludedOpacity
  });
  
  return { colorTF, opacityTF };
}

/**
 * Get default fat transfer function configuration
 */
export function getDefaultFatConfig(): FatTransferFunctionConfig {
  return {
    huRange: { lower: -190, upper: -30, isValid: true },
    color: [...DEFAULT_FAT_COLOR],
    opacity: DEFAULT_FAT_OPACITY
  };
}

/**
 * Validate HU threshold range
 */
export function validateHURange(lower: number, upper: number): HUThresholdRange {
  return {
    lower,
    upper,
    isValid: lower < upper && lower >= -1024 && upper <= 3071
  };
}

/**
 * Calculate fat volume statistics from vtkImageData
 */
export function calculateFatVolumeStats(
  vtkImageData: any,
  huRange: HUThresholdRange
): {
  voxelCount: number;
  volumeMm3: number;
  volumeCc: number;
} {
  const scalars = vtkImageData.getPointData().getScalars();
  const data = scalars.getData();
  const spacing = vtkImageData.getSpacing();
  
  const voxelVolume = spacing[0] * spacing[1] * spacing[2]; // mm³
  let fatVoxelCount = 0;
  
  for (let i = 0; i < data.length; i++) {
    const hu = data[i];
    if (hu >= huRange.lower && hu <= huRange.upper) {
      fatVoxelCount++;
    }
  }
  
  const volumeMm3 = fatVoxelCount * voxelVolume;
  const volumeCc = volumeMm3 / 1000; // Convert mm³ to cc (cm³)
  
  return {
    voxelCount: fatVoxelCount,
    volumeMm3,
    volumeCc
  };
}
