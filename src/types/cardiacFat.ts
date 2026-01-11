/**
 * Cardiac Fat Types
 * Feature: 006-epicardial-fat-display
 * 
 * Type definitions for the cardiac fat analysis feature.
 */

// ============================================================================
// Heart Chamber Structures (TotalSegmentator heartchambers_highres)
// ============================================================================

// Internal IDs used in the application
export type HeartChamberId = 
  | 'heart_myocardium'
  | 'heart_atrium_left'
  | 'heart_ventricle_left'
  | 'heart_atrium_right'
  | 'heart_ventricle_right'
  | 'aorta'
  | 'pulmonary_artery';

export const ALL_HEART_CHAMBER_IDS: HeartChamberId[] = [
  'heart_myocardium',
  'heart_atrium_left',
  'heart_ventricle_left',
  'heart_atrium_right',
  'heart_ventricle_right',
  'aorta',
  'pulmonary_artery'
];

// Map filenames to chamber IDs (handles both naming conventions)
export const FILENAME_TO_CHAMBER_ID: Record<string, HeartChamberId> = {
  // TotalSegmentator actual output names
  'heart_myocardium': 'heart_myocardium',
  'heart_atrium_left': 'heart_atrium_left',
  'heart_atrium_right': 'heart_atrium_right',
  'heart_ventricle_left': 'heart_ventricle_left',
  'heart_ventricle_right': 'heart_ventricle_right',
  'aorta': 'aorta',
  'pulmonary_artery': 'pulmonary_artery',
  // Alternative names (without heart_ prefix)
  'myocardium': 'heart_myocardium',
  'atrium_left': 'heart_atrium_left',
  'atrium_right': 'heart_atrium_right',
  'ventricle_left': 'heart_ventricle_left',
  'ventricle_right': 'heart_ventricle_right',
};

export interface HeartChamberDefinition {
  id: HeartChamberId;
  name: string;
  color: [number, number, number]; // RGB 0-1
}

export const HEART_CHAMBER_DEFINITIONS: Record<HeartChamberId, HeartChamberDefinition> = {
  heart_myocardium: { id: 'heart_myocardium', name: 'Myocardium', color: [0.8, 0.2, 0.2] },
  heart_atrium_left: { id: 'heart_atrium_left', name: 'Left Atrium', color: [0.9, 0.4, 0.4] },
  heart_ventricle_left: { id: 'heart_ventricle_left', name: 'Left Ventricle', color: [0.7, 0.1, 0.1] },
  heart_atrium_right: { id: 'heart_atrium_right', name: 'Right Atrium', color: [0.4, 0.4, 0.9] },
  heart_ventricle_right: { id: 'heart_ventricle_right', name: 'Right Ventricle', color: [0.2, 0.2, 0.8] },
  aorta: { id: 'aorta', name: 'Aorta', color: [1.0, 0.3, 0.3] },
  pulmonary_artery: { id: 'pulmonary_artery', name: 'Pulmonary Artery', color: [0.5, 0.5, 0.9] }
};

// ============================================================================
// HU Threshold Range
// ============================================================================

export interface HUThresholdRange {
  lower: number;
  upper: number;
  isValid: boolean;
}

export const DEFAULT_FAT_HU_RANGE: HUThresholdRange = {
  lower: -190,
  upper: -30,
  isValid: true
};

// ============================================================================
// Heart Region Constraint
// ============================================================================

export interface HeartRegionConstraint {
  enabled: boolean;
  marginMm: number;
  computedMarginVoxels: [number, number, number] | null;
}

export const DEFAULT_HEART_CONSTRAINT: HeartRegionConstraint = {
  enabled: true,
  marginMm: 15,
  computedMarginVoxels: null
};

// ============================================================================
// Fat Display Mode
// ============================================================================

export type FatDisplayMode = 'volume' | 'surface';

// ============================================================================
// Heart Chamber Structure (Runtime State)
// ============================================================================

export interface HeartChamberStructure {
  id: HeartChamberId;
  name: string;
  loaded: boolean;
  visible: boolean;
  color: [number, number, number];
  mesh?: HeartMeshData;
  vtkImageData?: unknown; // Binary mask (vtkImageData)
}

export interface HeartMeshData {
  actor: unknown;       // vtkActor
  mapper: unknown;      // vtkMapper
  polyData: unknown;    // vtkPolyData
  polygonCount: number;
}

// ============================================================================
// GPU Adaptive State
// ============================================================================

export type GPUCapability = 'high' | 'medium' | 'low';

export interface GPUAdaptiveState {
  detectedCapability: GPUCapability;
  currentQuality: GPUCapability;
  frameRate: number;
  isReducedQuality: boolean;
  reductionReason?: string;
  isSwiftShader?: boolean;  // Software WebGL - severely limited memory
  maxTextureMemoryBytes?: number;  // Maximum texture allocation size in bytes
  maxTextureDimension?: number;    // MAX_TEXTURE_SIZE from WebGL
}

export const DEFAULT_GPU_STATE: GPUAdaptiveState = {
  detectedCapability: 'medium',
  currentQuality: 'medium',
  frameRate: 60,
  isReducedQuality: false,
  isSwiftShader: false,
  // Default to 1GB texture limit (conservative for most GPUs)
  // Will be updated by GPU detection
  maxTextureMemoryBytes: 1024 * 1024 * 1024,
  maxTextureDimension: 16384
};

// ============================================================================
// Fat Display Settings
// ============================================================================

export const DEFAULT_FAT_COLOR: [number, number, number] = [0.9, 0.75, 0.2]; // Yellow-orange
export const DEFAULT_FAT_OPACITY = 0.6;
export const DEFAULT_CONSTRAINT_MARGIN_MM = 15;
export const EXCLUDED_FAT_COLOR: [number, number, number] = [0.5, 0.5, 0.5]; // Gray

// ============================================================================
// Cardiac Fat State (Store Slice)
// ============================================================================

export interface CardiacFatState {
  // Fat Detection Settings
  huThreshold: HUThresholdRange;
  
  // Heart Region Constraint
  heartRegionConstraint: HeartRegionConstraint;
  
  // Display Settings
  displayMode: FatDisplayMode;
  fatOpacity: number;               // 0.0 - 1.0
  fatColor: [number, number, number]; // RGB 0-1
  showExcludedFat: boolean;         // Show gray fat outside constraint
  showBoundaryOutline: boolean;     // Show wireframe around heart region
  fatEnabled: boolean;              // Master toggle for fat display
  
  // Computed Data (non-serializable references, stored in manager)
  constraintMaskReady: boolean;     // Dilated union mask computed
  fatVolumeReady: boolean;          // Fat volume ready for rendering
  
  // Processing State
  isComputingMask: boolean;
  maskComputeProgress: number;      // 0-100
  
  // Loaded Heart Structures
  heartStructures: Map<string, HeartChamberStructure>;
  heartStructureWarnings: string[]; // Missing structures
  
  // GPU Adaptation
  gpuState: GPUAdaptiveState;
}

// ============================================================================
// Store Actions (for viewerStore extension)
// ============================================================================

export interface CardiacFatActions {
  // Threshold actions
  setFatHUThreshold: (lower: number, upper: number) => void;
  resetFatHUThreshold: () => void;

  // Constraint actions
  setHeartConstraintEnabled: (enabled: boolean) => void;
  setHeartConstraintMargin: (marginMm: number) => void;
  setConstraintMaskReady: (ready: boolean) => void;

  // Display actions
  setFatDisplayMode: (mode: FatDisplayMode) => void;
  setFatOpacity: (opacity: number) => void;
  setFatColor: (color: [number, number, number]) => void;
  setShowExcludedFat: (show: boolean) => void;
  setShowBoundaryOutline: (show: boolean) => void;
  setFatEnabled: (enabled: boolean) => void;
  setFatVolumeReady: (ready: boolean) => void;

  // Heart structure actions
  setHeartStructures: (structures: Map<string, HeartChamberStructure>) => void;
  setHeartStructureVisibility: (id: HeartChamberId, visible: boolean) => void;
  setHeartStructureWarnings: (warnings: string[]) => void;
  addHeartStructure: (structure: HeartChamberStructure) => void;

  // Processing state
  setMaskComputing: (computing: boolean, progress?: number) => void;

  // GPU state
  setGPUState: (state: Partial<GPUAdaptiveState>) => void;

  // Clear all
  clearCardiacFat: () => void;
}

// ============================================================================
// Worker Messages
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
