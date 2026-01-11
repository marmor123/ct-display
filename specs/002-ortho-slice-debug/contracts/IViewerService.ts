
export type ViewportMode = '3d' | 'axial' | 'sagittal' | 'coronal';

export interface IViewerService {
  initialize(container: HTMLDivElement): void;
  loadVolume(file: File): Promise<void>;
  cleanup(): void;
  
  // Existing render methods
  setVolumeColor(presetName: string): void;
  setVolumeOpacity(opacity: number): void;
  setWindowLevel(level: number, window: number): void; // Updated signature if needed, or reuse

  // New features
  setViewportMode(mode: ViewportMode): void;
  setSliceIndex(index: number): void;
  
  // Events
  onSliceChanged(callback: (index: number) => void): void;
}
