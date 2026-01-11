import { ViewportMode } from '../types/service';

// Standard Anatomical Orientations for vtkImageReslice
// The 3x3 portion defines the slicing plane orientation.
// These are standard VTK medical imaging orientation matrices.
//
// Axial: Looking from above (Z-axis), XY plane
// Sagittal: Looking from side (X-axis), YZ plane  
// Coronal: Looking from front (Y-axis), XZ plane
//
// Matrix format for vtkImageReslice (row-major 3x3):
// [Xout_x, Xout_y, Xout_z,   // Output X direction in input coords
//  Yout_x, Yout_y, Yout_z,   // Output Y direction in input coords
//  Zout_x, Zout_y, Zout_z]   // Normal direction (slice direction)
export const ORIENTATION_MATRIX = {
  // Axial: XY plane, looking down Z axis
  // Output X = Input X, Output Y = Input Y, Normal = Input Z
  axial: [
    1, 0, 0,
    0, 1, 0,
    0, 0, 1
  ],
  // Sagittal: YZ plane, looking along X axis
  // Output X = Input Y, Output Y = Input Z, Normal = Input X
  sagittal: [
    0, 0, -1,
    1, 0, 0,
    0, -1, 0
  ],
  // Coronal: XZ plane, looking along Y axis  
  // Output X = Input X, Output Y = Input Z, Normal = Input Y
  coronal: [
    1, 0, 0,
    0, 0, 1,
    0, -1, 0
  ]
};

export const getPlaneNormal = (mode: ViewportMode): [number, number, number] => {
  switch (mode) {
    case 'sagittal': return [1, 0, 0];
    case 'coronal': return [0, 1, 0];
    case 'axial': return [0, 0, 1];
    default: return [0, 0, 1];
  }
};

/**
 * Ensures the value is within the range [0, max].
 */
export const clampIndex = (value: number, max: number): number => {
    return Math.max(0, Math.min(value, max));
};
