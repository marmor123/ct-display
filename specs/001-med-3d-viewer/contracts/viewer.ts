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
}

export type SegmentationEvent = {
  type: 'segmentationLoaded';
  // Array of found unique integer labels in the mask
  labels: number[];
};
