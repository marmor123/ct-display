export type ViewportMode = '3d' | 'axial' | 'sagittal' | 'coronal';

export interface IViewerService {
  /**
   * Initialize the 3D rendering engine in the provided specific container.
   */
  initialize(container: HTMLDivElement): void;

  /**
   * Load a DICOM series or NIfTI file as the background volume.
   */
  loadVolume(files: FileList | File[]): Promise<void>;

  /**
   * Load a segmentation mask (NIfTI) to overlay.
   */
  loadSegmentation(file: File): Promise<void>;

  /**
   * Apply a specific transfer function preset to the main volume.
   */
  setTransferFunctionPreset(presetId: string): void;

  /**
   * Update visibility of a specific segmentation label.
   * @param labelId The integer value in the segmentation mask
   * @param visible Whether it should be rendered
   */
  setSegmentationVisibility(labelId: number, visible: boolean): void;

  /**
   * Clean up WebGL contexts and listeners.
   */
  destroy(): void;

  /**
   * Set the current viewport mode (3D, Axial, Sagittal, Coronal).
   */
  setViewportMode(mode: ViewportMode): void;

  /**
   * Set the current slice index for the active 2D view.
   */
  setSliceIndex(index: number): void;

  /**
   * Set Window/Level for 2D views.
   */
  setWindowLevel(width: number, level: number): void;

  /**
   * Pause rendering loop to save resources (e.g. when tab hidden)
   */
  pauseRendering(): void;

  /**
   * Resume rendering loop
   */
  resumeRendering(): void;
}

export type SegmentationEvent = {
  type: 'segmentationLoaded';
  // Array of found unique integer labels in the mask
  labels: number[];
};
