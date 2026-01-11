/**
 * Segmentation Service Contracts
 * 
 * Feature: 005-totalsegmentator-integration
 * Purpose: Define interfaces for segmentation loading, mesh generation, and rendering
 */

import type { MeshQuality, Structure, Category, MeshData } from '@/types/segmentation';

// ============================================================================
// Segmentation Loader Service
// ============================================================================

/**
 * Service for loading and parsing NIfTI segmentation files
 */
export interface ISegmentationLoader {
  /**
   * Load multiple NIfTI segmentation files
   * @param files - Array of .nii.gz files
   * @returns Map of structure ID to vtkImageData
   */
  loadFiles(files: File[]): Promise<Map<string, any>>;

  /**
   * Load a single NIfTI file and convert to vtkImageData
   * @param file - Single .nii.gz file
   * @returns Structure ID and vtkImageData
   */
  loadSingleFile(file: File): Promise<{ id: string; vtkImage: any }>;

  /**
   * Extract structure ID from filename
   * @param filename - e.g., "liver.nii.gz"
   * @returns Structure ID - e.g., "liver"
   */
  extractStructureId(filename: string): string;
}

/**
 * Progress callback for batch loading
 */
export type LoadProgressCallback = (loaded: number, total: number, currentFile: string) => void;

// ============================================================================
// Mesh Generator Service
// ============================================================================

/**
 * Service for generating 3D surface meshes from segmentation volumes
 */
export interface IMeshGenerator {
  /**
   * Generate a mesh from a binary segmentation volume
   * @param vtkImageData - Input binary volume
   * @param quality - Mesh quality setting
   * @returns Generated mesh data
   */
  generateMesh(vtkImageData: any, quality: MeshQuality): Promise<MeshData>;

  /**
   * Downsample a volume for reduced polygon count
   * @param vtkImageData - Input volume
   * @param factor - Downsample factor (1 = no change, 2 = half resolution)
   * @returns Downsampled volume
   */
  downsampleVolume(vtkImageData: any, factor: number): any;

  /**
   * Dispose of mesh resources to free memory
   * @param meshData - Mesh to dispose
   */
  disposeMesh(meshData: MeshData): void;
}

/**
 * Marching cubes configuration
 */
export interface MarchingCubesConfig {
  contourValue: number;      // Default: 0.5 for binary masks
  computeNormals: boolean;   // Default: true
  mergePoints: boolean;      // Default: true
}

// ============================================================================
// Structure Catalog Service
// ============================================================================

/**
 * Service for managing structure definitions and categorization
 */
export interface IStructureCatalog {
  /**
   * Get all known structure definitions
   */
  getAllStructures(): StructureDefinition[];

  /**
   * Get all category definitions
   */
  getAllCategories(): Category[];

  /**
   * Find structure definition by ID
   * @param id - Structure ID (e.g., "liver")
   */
  getStructureById(id: string): StructureDefinition | undefined;

  /**
   * Get category for a structure
   * @param structureId - Structure ID
   */
  getCategoryForStructure(structureId: string): Category | undefined;

  /**
   * Get structures in a category
   * @param categoryId - Category ID
   */
  getStructuresInCategory(categoryId: string): StructureDefinition[];
}

/**
 * Pre-defined structure metadata
 */
export interface StructureDefinition {
  id: string;
  name: string;
  categoryId: string;
  defaultColor: [number, number, number]; // RGB 0-1
}

// ============================================================================
// Segmentation Renderer Interface
// ============================================================================

/**
 * Interface for managing segmentation mesh rendering
 */
export interface ISegmentationRenderer {
  /**
   * Add a mesh actor to the renderer
   * @param structureId - Structure identifier
   * @param meshData - Mesh to add
   */
  addMesh(structureId: string, meshData: MeshData): void;

  /**
   * Remove a mesh actor from the renderer
   * @param structureId - Structure to remove
   */
  removeMesh(structureId: string): void;

  /**
   * Set visibility of a structure's mesh
   * @param structureId - Structure identifier
   * @param visible - Visibility state
   */
  setMeshVisibility(structureId: string, visible: boolean): void;

  /**
   * Set color of a structure's mesh
   * @param structureId - Structure identifier
   * @param color - RGB color (0-1 range)
   */
  setMeshColor(structureId: string, color: [number, number, number]): void;

  /**
   * Set opacity of a structure's mesh
   * @param structureId - Structure identifier
   * @param opacity - Opacity (0-1)
   */
  setMeshOpacity(structureId: string, opacity: number): void;

  /**
   * Clear all meshes from the renderer
   */
  clearAllMeshes(): void;

  /**
   * Trigger a render update
   */
  render(): void;
}

// ============================================================================
// TotalSegmentator API Service (P3)
// ============================================================================

/**
 * Service for interacting with totalsegmentator.com (P3 - deferred)
 * Note: Requires proxy server due to CORS restrictions
 */
export interface ITotalSegmentatorApi {
  /**
   * Check if the service is available
   */
  isAvailable(): Promise<boolean>;

  /**
   * Upload a CT volume for segmentation
   * @param file - NIfTI or DICOM.zip file (max 400MB)
   * @param options - Segmentation options
   * @returns Job ID for tracking progress
   */
  uploadForSegmentation(file: File, options: SegmentationOptions): Promise<string>;

  /**
   * Check status of a segmentation job
   * @param jobId - Job identifier
   */
  checkStatus(jobId: string): Promise<JobStatus>;

  /**
   * Download completed segmentation results
   * @param jobId - Job identifier
   * @returns Array of segmentation files
   */
  downloadResults(jobId: string): Promise<File[]>;
}

export interface SegmentationOptions {
  task: 'total' | 'lung_vessels' | 'body' | 'cerebral_bleed' | 'hip_implant' | 'coronary_arteries' | 'pleural_pericard_effusion';
  fastProcessing: boolean;
  calculateStatistics: boolean;
}

export interface JobStatus {
  state: 'pending' | 'processing' | 'complete' | 'error';
  progress: number; // 0-100
  message?: string;
  downloadUrl?: string;
}
