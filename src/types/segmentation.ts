/**
 * Segmentation Types
 * Feature: 005-totalsegmentator-integration
 */

// ============================================================================
// Mesh Quality
// ============================================================================

export type MeshQuality = 'low' | 'medium' | 'high';

export interface MeshQualityConfig {
  label: string;
  downsampleFactor: number;
  targetPolygons: number;
}

export const MESH_QUALITY_SETTINGS: Record<MeshQuality, MeshQualityConfig> = {
  low: { label: 'Low (~10k polygons)', downsampleFactor: 4, targetPolygons: 10000 },
  medium: { label: 'Medium (~50k polygons)', downsampleFactor: 2, targetPolygons: 50000 },
  high: { label: 'High (~200k polygons)', downsampleFactor: 1, targetPolygons: 200000 },
};

// ============================================================================
// Structure (Anatomical Entity)
// ============================================================================

export interface Structure {
  id: string;
  name: string;
  categoryId: string;
  color: [number, number, number]; // RGB 0-1
  visible: boolean;
  loaded: boolean;
  mesh?: MeshData;
  vtkImageData?: unknown; // vtkImageData (non-serializable)
}

// ============================================================================
// Mesh Data
// ============================================================================

export interface MeshData {
  actor: unknown;       // vtkActor (non-serializable)
  mapper: unknown;      // vtkMapper (non-serializable)
  polyData: unknown;    // vtkPolyData (non-serializable)
  polygonCount: number;
  quality: MeshQuality;
}

// ============================================================================
// Category
// ============================================================================

export interface Category {
  id: string;
  name: string;
  expanded: boolean;
  structureIds: string[];
  baseColor: [number, number, number]; // HSL
}

// ============================================================================
// Segmentation State (Store Slice)
// ============================================================================

export interface SegmentationState {
  structures: Map<string, Structure>;
  categories: Category[];
  loadedFiles: string[];
  meshQuality: MeshQuality;
  isProcessing: boolean;
}

// ============================================================================
// Structure Definition (Catalog Entry)
// ============================================================================

export interface StructureDefinition {
  id: string;
  name: string;
  categoryId: string;
  defaultColor: [number, number, number]; // RGB 0-1
}

// ============================================================================
// Progress Callback
// ============================================================================

export type LoadProgressCallback = (loaded: number, total: number, currentFile: string) => void;
