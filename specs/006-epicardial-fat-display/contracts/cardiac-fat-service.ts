/**
 * Cardiac Fat Service Contract
 * Feature: 006-epicardial-fat-display
 * 
 * Defines interfaces for the cardiac fat analysis service.
 */

// ============================================================================
// Core Types
// ============================================================================

export type HeartChamberId = 
  | 'myocardium'
  | 'atrium_left'
  | 'ventricle_left'
  | 'atrium_right'
  | 'ventricle_right'
  | 'aorta'
  | 'pulmonary_artery';

export type FatDisplayMode = 'volume' | 'surface';

export interface HUThresholdRange {
  lower: number;
  upper: number;
  isValid: boolean;
}

export interface HeartRegionConstraint {
  enabled: boolean;
  marginMm: number;
  computedMarginVoxels: [number, number, number] | null;
}

// ============================================================================
// Heart Chamber Structure
// ============================================================================

export interface HeartChamberStructure {
  id: HeartChamberId;
  name: string;
  loaded: boolean;
  visible: boolean;
  color: [number, number, number];
  mesh?: MeshData;
  vtkImageData?: unknown;
}

export interface MeshData {
  actor: unknown;
  mapper: unknown;
  polyData: unknown;
  polygonCount: number;
}

// ============================================================================
// Service Interface
// ============================================================================

export interface ICardiacFatService {
  /**
   * Initialize the service with a DOM container for VTK rendering
   */
  initialize(container: HTMLDivElement): void;

  /**
   * Clean up resources when service is destroyed
   */
  dispose(): void;

  /**
   * Load heart chamber segmentation files
   * @param files - NIfTI files for heart structures
   * @returns Structure IDs that were successfully loaded, and warnings for missing
   */
  loadHeartStructures(files: File[]): Promise<{
    loaded: HeartChamberId[];
    warnings: string[];
  }>;

  /**
   * Set visibility for a specific heart chamber
   */
  setHeartChamberVisibility(id: HeartChamberId, visible: boolean): void;

  /**
   * Update HU threshold range for fat detection
   * @param range - New threshold range
   * @returns Whether the range is valid
   */
  setHUThreshold(range: { lower: number; upper: number }): boolean;

  /**
   * Enable/disable heart region constraint
   */
  setConstraintEnabled(enabled: boolean): void;

  /**
   * Set margin for heart region constraint
   * @param marginMm - Margin in millimeters
   * @returns Promise that resolves when dilation is complete
   */
  setConstraintMargin(marginMm: number): Promise<void>;

  /**
   * Set fat display mode
   */
  setDisplayMode(mode: FatDisplayMode): void;

  /**
   * Set fat opacity (0.0 - 1.0)
   */
  setFatOpacity(opacity: number): void;

  /**
   * Set fat color
   */
  setFatColor(color: [number, number, number]): void;

  /**
   * Toggle display of excluded fat (outside constraint) in gray
   */
  setShowExcludedFat(show: boolean): void;

  /**
   * Toggle boundary outline wireframe
   */
  setShowBoundaryOutline(show: boolean): void;

  /**
   * Export current fat mask as NIfTI file
   * @returns Blob of the NIfTI file
   */
  exportFatMask(): Promise<Blob>;

  /**
   * Reset camera to fit all visible content
   */
  resetCamera(): void;

  /**
   * Pause rendering (when tab is hidden)
   */
  pauseRendering(): void;

  /**
   * Resume rendering (when tab is shown)
   */
  resumeRendering(): void;
}

// ============================================================================
// Mask Computation Worker Messages
// ============================================================================

export interface MaskComputeRequest {
  type: 'compute-union' | 'compute-dilation';
  masks?: ArrayBuffer[];          // For union
  unionMask?: ArrayBuffer;        // For dilation
  dimensions: [number, number, number];
  spacing: [number, number, number];
  marginMm?: number;              // For dilation
}

export interface MaskComputeProgress {
  type: 'progress';
  percent: number;
  stage: 'union' | 'dilation';
}

export interface MaskComputeResult {
  type: 'result';
  mask: ArrayBuffer;
  dimensions: [number, number, number];
}

export interface MaskComputeError {
  type: 'error';
  message: string;
}

export type MaskWorkerMessage = MaskComputeProgress | MaskComputeResult | MaskComputeError;

// ============================================================================
// Store Actions
// ============================================================================

export interface CardiacFatActions {
  // Threshold actions
  setFatHUThreshold: (lower: number, upper: number) => void;
  resetFatHUThreshold: () => void;

  // Constraint actions
  setHeartConstraintEnabled: (enabled: boolean) => void;
  setHeartConstraintMargin: (marginMm: number) => void;
  setConstraintMask: (mask: unknown | null) => void;

  // Display actions
  setFatDisplayMode: (mode: FatDisplayMode) => void;
  setFatOpacity: (opacity: number) => void;
  setFatColor: (color: [number, number, number]) => void;
  setShowExcludedFat: (show: boolean) => void;
  setShowBoundaryOutline: (show: boolean) => void;

  // Heart structure actions
  setHeartStructures: (structures: Map<string, HeartChamberStructure>) => void;
  setHeartStructureVisibility: (id: HeartChamberId, visible: boolean) => void;
  setHeartStructureWarnings: (warnings: string[]) => void;

  // Processing state
  setMaskComputing: (computing: boolean, progress?: number) => void;

  // Clear all
  clearCardiacFat: () => void;
}

// ============================================================================
// Constants
// ============================================================================

export const DEFAULT_FAT_HU_RANGE: HUThresholdRange = {
  lower: -190,
  upper: -30,
  isValid: true
};

export const DEFAULT_FAT_COLOR: [number, number, number] = [0.9, 0.75, 0.2]; // Yellow-orange

export const DEFAULT_FAT_OPACITY = 0.6;

export const DEFAULT_CONSTRAINT_MARGIN_MM = 15;

export const HEART_CHAMBER_DEFINITIONS: Record<HeartChamberId, { name: string; color: [number, number, number] }> = {
  myocardium: { name: 'Myocardium', color: [0.8, 0.2, 0.2] },
  atrium_left: { name: 'Left Atrium', color: [0.9, 0.4, 0.4] },
  ventricle_left: { name: 'Left Ventricle', color: [0.7, 0.1, 0.1] },
  atrium_right: { name: 'Right Atrium', color: [0.4, 0.4, 0.9] },
  ventricle_right: { name: 'Right Ventricle', color: [0.2, 0.2, 0.8] },
  aorta: { name: 'Aorta', color: [1.0, 0.3, 0.3] },
  pulmonary_artery: { name: 'Pulmonary Artery', color: [0.5, 0.5, 0.9] }
};

export const ALL_HEART_CHAMBER_IDS: HeartChamberId[] = [
  'myocardium',
  'atrium_left',
  'ventricle_left',
  'atrium_right',
  'ventricle_right',
  'aorta',
  'pulmonary_artery'
];
