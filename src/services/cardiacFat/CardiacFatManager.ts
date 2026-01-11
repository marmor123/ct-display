/**
 * CardiacFatManager
 * Feature: 006-epicardial-fat-display
 * 
 * Service for managing cardiac fat visualization including:
 * - Heart chamber mesh rendering
 * - Fat volume rendering with HU thresholding
 * - Heart region constraint with dilation
 * - GPU adaptive quality
 */

import '@kitware/vtk.js/Rendering/Profiles/Volume';
import vtkGenericRenderWindow from '@kitware/vtk.js/Rendering/Misc/GenericRenderWindow';
import vtkVolume from '@kitware/vtk.js/Rendering/Core/Volume';
import vtkVolumeMapper from '@kitware/vtk.js/Rendering/Core/VolumeMapper';
import vtkColorTransferFunction from '@kitware/vtk.js/Rendering/Core/ColorTransferFunction';
import vtkPiecewiseFunction from '@kitware/vtk.js/Common/DataModel/PiecewiseFunction';
import vtkInteractorStyleTrackballCamera from '@kitware/vtk.js/Interaction/Style/InteractorStyleTrackballCamera';
import vtkActor from '@kitware/vtk.js/Rendering/Core/Actor';
import vtkMapper from '@kitware/vtk.js/Rendering/Core/Mapper';
import vtkImageData from '@kitware/vtk.js/Common/DataModel/ImageData';
import vtkDataArray from '@kitware/vtk.js/Common/Core/DataArray';
// @ts-ignore - vtk.js missing type declarations for ImageMarchingCubes
import vtkImageMarchingCubes from '@kitware/vtk.js/Filters/General/ImageMarchingCubes';
// @ts-ignore - vtk.js missing type declarations for MatrixBuilder
import vtkMatrixBuilder from '@kitware/vtk.js/Common/Core/MatrixBuilder';

import { useViewerStore } from '@/store/viewerStore';
import type { 
  HeartChamberId, 
  HeartChamberStructure,
  FatDisplayMode
} from '@/types/cardiacFat';
import {
  HEART_CHAMBER_DEFINITIONS,
  ALL_HEART_CHAMBER_IDS
} from '@/types/cardiacFat';

/**
 * Interface for CardiacFatManager service
 */
export interface ICardiacFatService {
  initialize(container: HTMLDivElement): void;
  dispose(): void;
  loadHeartStructures(files: File[]): Promise<{ loaded: HeartChamberId[]; warnings: string[] }>;
  setHeartChamberVisibility(id: HeartChamberId, visible: boolean): void;
  setHUThreshold(range: { lower: number; upper: number }): boolean;
  setConstraintEnabled(enabled: boolean): void;
  setConstraintMargin(marginMm: number): Promise<void>;
  setDisplayMode(mode: FatDisplayMode): void;
  setFatOpacity(opacity: number): void;
  setFatColor(color: [number, number, number]): void;
  setShowExcludedFat(show: boolean): void;
  setShowBoundaryOutline(show: boolean): void;
  exportFatMask(): Promise<Blob>;
  resetCamera(): void;
  pauseRendering(): void;
  resumeRendering(): void;
  resize(): void;
}

export class CardiacFatManager implements ICardiacFatService {
  private genericRenderWindow: vtkGenericRenderWindow | null = null;
  private container: HTMLDivElement | null = null;
  
  // Volume rendering for fat
  private fatVolumeActor: vtkVolume | null = null;
  private fatVolumeMapper: any = null;
  private fatColorTF: vtkColorTransferFunction | null = null;
  private fatOpacityTF: vtkPiecewiseFunction | null = null;
  
  // Surface mesh for fat (alternative display mode)
  private fatSurfaceActor: vtkActor | null = null;
  private fatSurfaceMapper: vtkMapper | null = null;
  private currentDisplayMode: FatDisplayMode = 'volume';
  
  // Heart chamber meshes
  private heartMeshActors: Map<HeartChamberId, vtkActor> = new Map();
  private heartMeshMappers: Map<HeartChamberId, vtkMapper> = new Map();
  
  // Boundary outline
  private boundaryActor: vtkActor | null = null;
  
  // Excluded fat display (fat outside constraint region)
  private excludedFatActor: vtkVolume | null = null;
  private excludedFatMapper: any = null;
  private excludedFatColorTF: vtkColorTransferFunction | null = null;
  private excludedFatOpacityTF: vtkPiecewiseFunction | null = null;
  
  // State
  public isPaused: boolean = false;
  private renderRequest: number | null = null;
  
  // Volume data references
  private primaryVolumeData: any = null;
  // These fields are used when implementing constraint masking (T022-T024)
  private constraintMask: Uint8Array | null = null;
  private _maskedFatVolume: any = null;
  
  /** Get the masked fat volume (constraint applied) */
  public get maskedFatVolume(): any {
    return this._maskedFatVolume;
  }
  
  // Store subscription cleanup
  private unsubStore: (() => void) | null = null;
  
  // Web Worker for dilation
  private dilationWorker: Worker | null = null;
  
  // GPU adaptive rendering state
  private frameTimestamps: number[] = [];
  private frameRateMonitorId: number | null = null;
  private qualityDegradationActive = false;

  constructor() {
    console.log('[CardiacFatManager] Instantiated');
  }

  /**
   * Check if WebGL context has been initialized
   */
  isInitialized(): boolean {
    return this.genericRenderWindow !== null;
  }
  
  /**
   * Detect GPU capabilities based on WebGL context and device heuristics
   * T038: GPU capability detection
   */
  private detectGPUCapabilities(): void {
    if (!this.genericRenderWindow) return;
    
    const renderWindow = this.genericRenderWindow.getRenderWindow();
    const openGLRenderWindow = renderWindow.getViews()[0];
    
    // Get WebGL context
    const gl = openGLRenderWindow?.getContext() as WebGL2RenderingContext | null;
    if (!gl) {
      console.warn('[CardiacFatManager] Could not get WebGL context for GPU detection');
      useViewerStore.getState().setGPUState({ 
        detectedCapability: 'low',
        currentQuality: 'low',
        reductionReason: 'WebGL context unavailable'
      });
      return;
    }
    
    // Get MAX_TEXTURE_SIZE
    const maxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    console.log(`[CardiacFatManager] MAX_TEXTURE_SIZE: ${maxTextureSize}`);
    
    // Get renderer info
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    let renderer = 'Unknown';
    if (debugInfo) {
      renderer = gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL);
      console.log(`[CardiacFatManager] GPU Renderer: ${renderer}`);
    }
    
    // Device memory heuristics (Chrome only)
    const deviceMemory = (navigator as any).deviceMemory ?? 4; // GB, default to 4 if not available
    console.log(`[CardiacFatManager] Device Memory: ${deviceMemory} GB`);
    
    // Determine capability level
    let capability: 'high' | 'medium' | 'low';
    let reductionReason: string | undefined;
    
    // High: Modern dedicated GPU, high memory, large texture support
    if (maxTextureSize >= 16384 && deviceMemory >= 8) {
      capability = 'high';
    }
    // Medium: Integrated GPU or moderate resources
    else if (maxTextureSize >= 8192 && deviceMemory >= 4) {
      capability = 'medium';
    }
    // Low: Limited GPU or memory
    else {
      capability = 'low';
      reductionReason = `Limited GPU resources (texture: ${maxTextureSize}, memory: ${deviceMemory}GB)`;
    }
    
    // Check for SwiftShader (software WebGL) - force to low and set flag
    const isSwiftShader = /SwiftShader/i.test(renderer);
    if (isSwiftShader) {
      capability = 'low';
      reductionReason = 'Software WebGL (SwiftShader) - very limited GPU memory';
      console.warn('[CardiacFatManager] SwiftShader detected - software rendering has severe memory limitations');
    }
    
    // Check for known low-power GPUs
    const lowPowerPatterns = [/Intel\s+(UHD|HD)\s+Graphics/i, /Mali/i, /Adreno\s+[0-4]/i];
    if (lowPowerPatterns.some(p => p.test(renderer))) {
      if (capability === 'high') capability = 'medium';
      reductionReason = `Low-power GPU detected: ${renderer}`;
    }
    
    console.log(`[CardiacFatManager] Detected GPU capability: ${capability}`);
    
    useViewerStore.getState().setGPUState({
      detectedCapability: capability,
      currentQuality: capability,
      isReducedQuality: capability === 'low',
      reductionReason,
      isSwiftShader
    });
    
    // Apply quality settings based on capability
    this.applyQualitySettings(capability);
  }
  
  /**
   * Apply rendering quality settings based on GPU capability
   * Sample distance is scaled relative to the base sample distance calculated for the volume
   */
  private applyQualitySettings(quality: 'high' | 'medium' | 'low'): void {
    if (!this.fatVolumeMapper || !this.primaryVolumeData) return;
    
    // Calculate base sample distance for this volume
    const dims = this.primaryVolumeData.getDimensions();
    const spacing = this.primaryVolumeData.getSpacing();
    const diagonal = Math.sqrt(
      (dims[0] * spacing[0]) ** 2 + 
      (dims[1] * spacing[1]) ** 2 + 
      (dims[2] * spacing[2]) ** 2
    );
    const minSpacing = Math.min(spacing[0], spacing[1], spacing[2]);
    const maxSteps = Math.max(1000, Math.ceil(diagonal / minSpacing) + 100);
    const baseSampleDistance = Math.max(0.5, diagonal / (maxSteps - 50));
    
    // Apply quality multiplier
    let sampleDistance: number;
    switch (quality) {
      case 'high':
        sampleDistance = baseSampleDistance;
        break;
      case 'medium':
        sampleDistance = baseSampleDistance * 1.4;
        break;
      case 'low':
        sampleDistance = baseSampleDistance * 2.4;
        break;
    }
    
    this.fatVolumeMapper.setSampleDistance(sampleDistance);
    
    console.log(`[CardiacFatManager] Applied ${quality} quality settings`);
    this.qualityDegradationActive = quality !== useViewerStore.getState().cardiacFat.gpuState.detectedCapability;
  }
  
  /**
   * Start frame rate monitoring for adaptive quality (T039)
   */
  private startFrameRateMonitoring(): void {
    if (this.frameRateMonitorId !== null) return;
    
    const measureFrameRate = () => {
      const now = performance.now();
      this.frameTimestamps.push(now);
      
      // Keep last 60 frames (about 1 second at 60fps)
      while (this.frameTimestamps.length > 60) {
        this.frameTimestamps.shift();
      }
      
      // Calculate FPS from timestamps
      if (this.frameTimestamps.length > 10) {
        const deltaMs = now - this.frameTimestamps[0];
        const fps = Math.round((this.frameTimestamps.length - 1) * 1000 / deltaMs);
        
        const state = useViewerStore.getState();
        const { gpuState } = state.cardiacFat;
        
        // Only update if significantly different
        if (Math.abs(fps - gpuState.frameRate) > 5) {
          state.setGPUState({ frameRate: fps });
        }
        
        // Check for frame rate degradation
        if (fps < 30 && !this.qualityDegradationActive) {
          this.degradeQuality('Frame rate below 30 FPS');
        } else if (fps > 45 && this.qualityDegradationActive) {
          this.restoreQuality();
        }
      }
      
      this.frameRateMonitorId = requestAnimationFrame(measureFrameRate);
    };
    
    this.frameRateMonitorId = requestAnimationFrame(measureFrameRate);
  }
  
  /**
   * Stop frame rate monitoring
   */
  private stopFrameRateMonitoring(): void {
    if (this.frameRateMonitorId !== null) {
      cancelAnimationFrame(this.frameRateMonitorId);
      this.frameRateMonitorId = null;
    }
  }
  
  /**
   * Degrade rendering quality to improve frame rate (T039)
   */
  private degradeQuality(reason: string): void {
    const state = useViewerStore.getState();
    const { gpuState } = state.cardiacFat;
    
    let newQuality: 'high' | 'medium' | 'low';
    if (gpuState.currentQuality === 'high') {
      newQuality = 'medium';
    } else if (gpuState.currentQuality === 'medium') {
      newQuality = 'low';
    } else {
      return; // Already at lowest quality
    }
    
    console.log(`[CardiacFatManager] Degrading quality from ${gpuState.currentQuality} to ${newQuality}: ${reason}`);
    
    state.setGPUState({
      currentQuality: newQuality,
      isReducedQuality: true,
      reductionReason: reason
    });
    
    this.applyQualitySettings(newQuality);
    this.qualityDegradationActive = true;
  }
  
  /**
   * Restore rendering quality if frame rate improves
   */
  private restoreQuality(): void {
    const state = useViewerStore.getState();
    const { gpuState } = state.cardiacFat;
    
    if (gpuState.currentQuality === gpuState.detectedCapability) {
      this.qualityDegradationActive = false;
      return;
    }
    
    let newQuality: 'high' | 'medium' | 'low';
    if (gpuState.currentQuality === 'low') {
      newQuality = gpuState.detectedCapability === 'high' ? 'medium' : gpuState.detectedCapability;
    } else if (gpuState.currentQuality === 'medium') {
      newQuality = 'high';
    } else {
      return;
    }
    
    // Don't restore beyond detected capability
    const qualityOrder = ['low', 'medium', 'high'];
    const detectedIndex = qualityOrder.indexOf(gpuState.detectedCapability);
    const newIndex = qualityOrder.indexOf(newQuality);
    if (newIndex > detectedIndex) {
      newQuality = gpuState.detectedCapability;
    }
    
    console.log(`[CardiacFatManager] Restoring quality to ${newQuality}`);
    
    state.setGPUState({
      currentQuality: newQuality,
      isReducedQuality: newQuality !== gpuState.detectedCapability,
      reductionReason: undefined
    });
    
    this.applyQualitySettings(newQuality);
    this.qualityDegradationActive = newQuality !== gpuState.detectedCapability;
  }

  initialize(container: HTMLDivElement): void {
    if (this.container === container) return;
    
    console.log('[CardiacFatManager] Initializing');
    this.container = container;

    // Check if container has valid dimensions - defer if not ready
    const rect = container.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) {
      console.log('[CardiacFatManager] Container has no dimensions, deferring initialization');
      requestAnimationFrame(() => this.initialize(container));
      return;
    }

    // Create VTK render window
    this.genericRenderWindow = vtkGenericRenderWindow.newInstance({
      background: [0, 0, 0],
    });
    this.genericRenderWindow.setContainer(container);
    this.genericRenderWindow.resize();

    // Set 3D interactor style
    const interactor = this.genericRenderWindow.getInteractor();
    interactor.setInteractorStyle(vtkInteractorStyleTrackballCamera.newInstance());

    // Initialize transfer functions for fat rendering
    this.initializeFatTransferFunctions();

    // Setup store subscriptions
    this.setupStoreSubscriptions();

    // Initialize Web Worker for dilation
    this.initializeDilationWorker();
    
    // Detect GPU capabilities and start monitoring (T038, T039)
    this.detectGPUCapabilities();
    this.startFrameRateMonitoring();

    // Check if volume already exists
    const state = useViewerStore.getState();
    if (state.volumeData) {
      this.primaryVolumeData = state.volumeData;
      this.setupFatVolumeRendering();
    }

    // Initial render
    this.genericRenderWindow.getRenderer().resetCamera();
    this.genericRenderWindow.getRenderWindow().render();

    // Handle resize
    window.addEventListener('resize', this.onResize);
  }

  dispose(): void {
    console.log('[CardiacFatManager] Disposing');
    
    // Stop frame rate monitoring
    this.stopFrameRateMonitoring();
    
    // Cleanup store subscription
    if (this.unsubStore) {
      this.unsubStore();
      this.unsubStore = null;
    }
    
    // Cleanup worker
    if (this.dilationWorker) {
      this.dilationWorker.terminate();
      this.dilationWorker = null;
    }
    
    // Cleanup VTK objects
    if (this.fatVolumeActor) {
      this.genericRenderWindow?.getRenderer().removeVolume(this.fatVolumeActor);
      this.fatVolumeActor.delete();
      this.fatVolumeActor = null;
    }
    
    // Cleanup fat surface actor
    if (this.fatSurfaceActor) {
      this.genericRenderWindow?.getRenderer().removeActor(this.fatSurfaceActor);
      this.fatSurfaceActor.delete();
      this.fatSurfaceActor = null;
    }
    this.fatSurfaceMapper = null;
    
    // Cleanup excluded fat actor
    if (this.excludedFatActor) {
      this.genericRenderWindow?.getRenderer().removeVolume(this.excludedFatActor);
      this.excludedFatActor.delete();
      this.excludedFatActor = null;
    }
    this.excludedFatMapper = null;
    this.excludedFatColorTF = null;
    this.excludedFatOpacityTF = null;
    
    // Cleanup heart mesh actors
    this.heartMeshActors.forEach((actor) => {
      this.genericRenderWindow?.getRenderer().removeActor(actor);
      actor.delete();
    });
    this.heartMeshActors.clear();
    this.heartMeshMappers.clear();
    
    // Cleanup boundary actor
    if (this.boundaryActor) {
      this.genericRenderWindow?.getRenderer().removeActor(this.boundaryActor);
      this.boundaryActor.delete();
      this.boundaryActor = null;
    }
    
    // Cleanup render window
    window.removeEventListener('resize', this.onResize);
    
    if (this.genericRenderWindow) {
      this.genericRenderWindow.delete();
      this.genericRenderWindow = null;
    }
    
    this.container = null;
  }

  private initializeFatTransferFunctions(): void {
    const state = useViewerStore.getState();
    const { huThreshold, fatColor, fatOpacity } = state.cardiacFat;
    
    // Color transfer function for fat
    this.fatColorTF = vtkColorTransferFunction.newInstance();
    this.updateFatColorTransferFunction(huThreshold.lower, huThreshold.upper, fatColor);
    
    // Opacity transfer function
    this.fatOpacityTF = vtkPiecewiseFunction.newInstance();
    this.updateFatOpacityTransferFunction(huThreshold.lower, huThreshold.upper, fatOpacity);
  }

  private updateFatColorTransferFunction(
    lower: number, 
    upper: number, 
    color: [number, number, number]
  ): void {
    if (!this.fatColorTF) return;
    
    this.fatColorTF.removeAllPoints();
    
    // Below range: black (invisible via opacity)
    this.fatColorTF.addRGBPoint(lower - 1, 0, 0, 0);
    
    // Fat range: yellow-orange gradient
    this.fatColorTF.addRGBPoint(lower, color[0], color[1], color[2]);
    this.fatColorTF.addRGBPoint(upper, color[0] * 1.05, color[1] * 1.05, color[2] * 0.9);
    
    // Above range: black
    this.fatColorTF.addRGBPoint(upper + 1, 0, 0, 0);
  }

  private updateFatOpacityTransferFunction(
    lower: number, 
    upper: number, 
    opacity: number
  ): void {
    if (!this.fatOpacityTF) return;
    
    this.fatOpacityTF.removeAllPoints();
    
    // Zero opacity outside fat range
    this.fatOpacityTF.addPoint(lower - 1, 0.0);
    this.fatOpacityTF.addPoint(lower, opacity);
    this.fatOpacityTF.addPoint(upper, opacity);
    this.fatOpacityTF.addPoint(upper + 1, 0.0);
  }

  private setupFatVolumeRendering(): void {
    if (!this.genericRenderWindow || !this.primaryVolumeData) return;
    
    // Debug: Log CT volume spatial info
    const ctOrigin = this.primaryVolumeData.getOrigin();
    const ctSpacing = this.primaryVolumeData.getSpacing();
    const ctDimensions = this.primaryVolumeData.getDimensions();
    const ctDirection = this.primaryVolumeData.getDirection();
    const ctBounds = this.primaryVolumeData.getBounds();
    console.log('[CardiacFatManager] CT VOLUME SPATIAL INFO:');
    console.log('  Origin:', JSON.stringify(ctOrigin));
    console.log('  Spacing:', JSON.stringify(ctSpacing));
    console.log('  Dimensions:', JSON.stringify(ctDimensions));
    console.log('  Direction:', JSON.stringify(ctDirection));
    console.log('  Bounds [xmin,xmax,ymin,ymax,zmin,zmax]:', JSON.stringify(ctBounds));
    
    const renderer = this.genericRenderWindow.getRenderer();
    
    // Remove existing fat volume actor
    if (this.fatVolumeActor) {
      renderer.removeVolume(this.fatVolumeActor);
      this.fatVolumeActor.delete();
    }
    
    // Create volume mapper
    this.fatVolumeMapper = vtkVolumeMapper.newInstance();
    this.fatVolumeMapper.setInputData(this.primaryVolumeData);
    
    // Calculate appropriate sample distance for large volumes
    const dims = this.primaryVolumeData.getDimensions();
    const spacing = this.primaryVolumeData.getSpacing();
    const diagonal = Math.sqrt(
      (dims[0] * spacing[0]) ** 2 + 
      (dims[1] * spacing[1]) ** 2 + 
      (dims[2] * spacing[2]) ** 2
    );
    const minSpacing = Math.min(spacing[0], spacing[1], spacing[2]);
    const maxSteps = Math.max(1000, Math.ceil(diagonal / minSpacing) + 100);
    const sampleDistance = Math.max(0.7, diagonal / (maxSteps - 50));
    
    this.fatVolumeMapper.setMaximumSamplesPerRay(maxSteps);
    this.fatVolumeMapper.setSampleDistance(sampleDistance);
    
    console.log(`[CardiacFatManager] Volume mapper: diagonal=${diagonal.toFixed(1)}, sampleDist=${sampleDistance.toFixed(3)}, maxSteps=${maxSteps}`);
    
    // Create volume actor
    this.fatVolumeActor = vtkVolume.newInstance();
    this.fatVolumeActor.setMapper(this.fatVolumeMapper);
    
    // Apply transfer functions
    const volumeProperty = this.fatVolumeActor.getProperty();
    if (this.fatColorTF) {
      volumeProperty.setRGBTransferFunction(0, this.fatColorTF);
    }
    if (this.fatOpacityTF) {
      volumeProperty.setScalarOpacity(0, this.fatOpacityTF);
    }
    volumeProperty.setInterpolationTypeToLinear();
    volumeProperty.setShade(true);
    volumeProperty.setAmbient(0.2);
    volumeProperty.setDiffuse(0.7);
    volumeProperty.setSpecular(0.3);
    
    // Add to renderer (visibility controlled by fatEnabled state)
    const state = useViewerStore.getState();
    if (state.cardiacFat.fatEnabled) {
      renderer.addVolume(this.fatVolumeActor);
    }
    
    renderer.resetCamera();
    this.requestRender();
    
    console.log('[CardiacFatManager] Fat volume rendering setup complete');
  }

  private setupStoreSubscriptions(): void {
    if (this.unsubStore) this.unsubStore();

    this.unsubStore = useViewerStore.subscribe((state, prevState) => {
      // Volume data changed
      if (state.volumeData !== prevState.volumeData) {
        console.log('[CardiacFatManager] Volume data changed');
        this.primaryVolumeData = state.volumeData;
        // Only setup if not paused (lazy load to save GPU memory)
        if (!this.isPaused) {
          this.setupFatVolumeRendering();
        }
      }

      // Cardiac Fat state changes
      const cardiacFat = state.cardiacFat;
      const prevCardiacFat = prevState.cardiacFat;
      
      // HU Threshold changed
      if (cardiacFat.huThreshold !== prevCardiacFat.huThreshold) {
        this.updateFatColorTransferFunction(
          cardiacFat.huThreshold.lower,
          cardiacFat.huThreshold.upper,
          cardiacFat.fatColor
        );
        this.updateFatOpacityTransferFunction(
          cardiacFat.huThreshold.lower,
          cardiacFat.huThreshold.upper,
          cardiacFat.fatOpacity
        );
        this.requestRender();
      }
      
      // Fat opacity changed
      if (cardiacFat.fatOpacity !== prevCardiacFat.fatOpacity) {
        this.updateFatOpacityTransferFunction(
          cardiacFat.huThreshold.lower,
          cardiacFat.huThreshold.upper,
          cardiacFat.fatOpacity
        );
        this.requestRender();
      }
      
      // Fat color changed
      if (cardiacFat.fatColor !== prevCardiacFat.fatColor) {
        this.updateFatColorTransferFunction(
          cardiacFat.huThreshold.lower,
          cardiacFat.huThreshold.upper,
          cardiacFat.fatColor
        );
        this.requestRender();
      }
      
      // Fat enabled toggle
      if (cardiacFat.fatEnabled !== prevCardiacFat.fatEnabled) {
        this.setFatVisibility(cardiacFat.fatEnabled);
      }
      
      // Display mode changed
      if (cardiacFat.displayMode !== prevCardiacFat.displayMode) {
        this.handleDisplayModeChange(cardiacFat.displayMode);
      }
      
      // Constraint changes
      if (cardiacFat.heartRegionConstraint !== prevCardiacFat.heartRegionConstraint) {
        // Handle constraint changes (will recompute mask)
        this.handleConstraintChange(cardiacFat.heartRegionConstraint);
      }
      
      // Heart structure visibility changes
      if (cardiacFat.heartStructures !== prevCardiacFat.heartStructures) {
        // Check if new structures were added (have vtkImageData but no mesh yet)
        let needsMeshGeneration = false;
        cardiacFat.heartStructures.forEach((structure, id) => {
          const prevStructure = prevCardiacFat.heartStructures.get(id);
          if (structure.vtkImageData && (!prevStructure || !prevStructure.vtkImageData)) {
            needsMeshGeneration = true;
          }
        });
        
        if (needsMeshGeneration) {
          this.generateAllHeartMeshes();
        } else {
          this.updateHeartChamberVisibility();
        }
      }
    });
  }

  private initializeDilationWorker(): void {
    try {
      this.dilationWorker = new Worker(
        new URL('@/workers/dilationWorker.ts', import.meta.url),
        { type: 'module' }
      );
      
      this.dilationWorker.onmessage = (event) => {
        this.handleWorkerMessage(event.data);
      };
      
      this.dilationWorker.onerror = (error) => {
        console.error('[CardiacFatManager] Worker error:', error);
        useViewerStore.getState().setMaskComputing(false);
      };
      
      console.log('[CardiacFatManager] Dilation worker initialized');
    } catch (error) {
      console.error('[CardiacFatManager] Failed to initialize worker:', error);
    }
  }

  private handleWorkerMessage(message: any): void {
    const store = useViewerStore.getState();
    
    switch (message.type) {
      case 'progress':
        store.setMaskComputing(true, message.percent);
        break;
        
      case 'result':
        if (message.stage === 'union') {
          // Union complete, now compute dilation
          this.startDilation(message.mask, message.dimensions);
        } else {
          // Dilation complete
          this.constraintMask = new Uint8Array(message.mask);
          store.setMaskComputing(false);
          store.setConstraintMaskReady(true);
          this.applyConstraintMask();
        }
        break;
        
      case 'error':
        console.error('[CardiacFatManager] Worker error:', message.message);
        store.setMaskComputing(false);
        break;
    }
  }

  /**
   * Start dilation computation after union is complete
   */
  private startDilation(unionMask: ArrayBuffer, dimensions: [number, number, number]): void {
    if (!this.dilationWorker) return;
    
    const state = useViewerStore.getState();
    const marginMm = state.cardiacFat.heartRegionConstraint.marginMm;
    
    // Get spacing from first structure
    let spacing: [number, number, number] | null = null;
    state.cardiacFat.heartStructures.forEach((structure) => {
      if (structure.vtkImageData && !spacing) {
        const imageData = structure.vtkImageData as any;
        spacing = imageData.getSpacing() as [number, number, number];
      }
    });
    
    if (!spacing) {
      console.error('[CardiacFatManager] Cannot get spacing for dilation');
      state.setMaskComputing(false);
      return;
    }
    
    this.dilationWorker.postMessage({
      type: 'compute-dilation',
      unionMask,
      dimensions,
      spacing,
      marginMm
    });
  }

  private setFatVisibility(visible: boolean): void {
    if (!this.genericRenderWindow) return;
    
    const renderer = this.genericRenderWindow.getRenderer();
    
    if (this.currentDisplayMode === 'volume') {
      if (this.fatVolumeActor) {
        if (visible) {
          if (!renderer.getVolumes().includes(this.fatVolumeActor)) {
            renderer.addVolume(this.fatVolumeActor);
          }
        } else {
          renderer.removeVolume(this.fatVolumeActor);
        }
      }
    } else if (this.currentDisplayMode === 'surface') {
      if (this.fatSurfaceActor) {
        if (visible) {
          if (!renderer.getActors().includes(this.fatSurfaceActor)) {
            renderer.addActor(this.fatSurfaceActor);
          }
        } else {
          renderer.removeActor(this.fatSurfaceActor);
        }
      }
    }
    
    this.requestRender();
  }

  private handleDisplayModeChange(mode: FatDisplayMode): void {
    if (!this.genericRenderWindow) return;
    
    console.log('[CardiacFatManager] Display mode changed to:', mode);
    this.currentDisplayMode = mode;
    
    const renderer = this.genericRenderWindow.getRenderer();
    const state = useViewerStore.getState();
    const fatEnabled = state.cardiacFat.fatEnabled;
    
    if (mode === 'volume') {
      // Switch to volume rendering
      if (this.fatSurfaceActor) {
        renderer.removeActor(this.fatSurfaceActor);
      }
      if (this.fatVolumeActor && fatEnabled) {
        if (!renderer.getVolumes().includes(this.fatVolumeActor)) {
          renderer.addVolume(this.fatVolumeActor);
        }
      }
    } else if (mode === 'surface') {
      // Switch to surface mesh
      if (this.fatVolumeActor) {
        renderer.removeVolume(this.fatVolumeActor);
      }
      // Generate surface mesh if not already created
      if (!this.fatSurfaceActor) {
        this.generateFatSurfaceMesh();
      }
      if (this.fatSurfaceActor && fatEnabled) {
        if (!renderer.getActors().includes(this.fatSurfaceActor)) {
          renderer.addActor(this.fatSurfaceActor);
        }
      }
    }
    
    this.requestRender();
  }

  /**
   * Generate surface mesh from fat volume using marching cubes (T029)
   */
  private generateFatSurfaceMesh(): void {
    const volumeData = this._maskedFatVolume || this.primaryVolumeData;
    if (!volumeData || !this.genericRenderWindow) {
      console.warn('[CardiacFatManager] Cannot generate fat surface - no volume data');
      return;
    }
    
    const state = useViewerStore.getState();
    const { huThreshold, fatColor, fatOpacity } = state.cardiacFat;
    
    try {
      // Create binary mask from HU threshold
      const scalars = volumeData.getPointData().getScalars();
      if (!scalars) return;
      
      const data = scalars.getData() as Int16Array | Float32Array;
      const dims = volumeData.getDimensions();
      const size = dims[0] * dims[1] * dims[2];
      
      // Create binary mask for fat
      const fatMask = new Uint8Array(size);
      for (let i = 0; i < size; i++) {
        const hu = data[i];
        if (hu >= huThreshold.lower && hu <= huThreshold.upper) {
          fatMask[i] = 1;
        }
      }
      
      // Create vtkImageData for marching cubes input
      const maskImageData = vtkImageData.newInstance();
      maskImageData.setDimensions(dims);
      maskImageData.setSpacing(volumeData.getSpacing());
      maskImageData.setOrigin(volumeData.getOrigin());
      
      const maskScalars = vtkDataArray.newInstance({
        numberOfComponents: 1,
        values: fatMask,
        name: 'fatMask'
      });
      maskImageData.getPointData().setScalars(maskScalars);
      
      // Run marching cubes
      const marchingCubes = vtkImageMarchingCubes.newInstance();
      marchingCubes.setInputData(maskImageData);
      marchingCubes.setContourValue(0.5);
      marchingCubes.setComputeNormals(true);
      marchingCubes.setMergePoints(true);
      marchingCubes.update();
      
      const polyData = marchingCubes.getOutputData();
      
      // Apply direction matrix transform to mesh points
      // vtkImageMarchingCubes ignores direction matrix, so we need to correct manually
      const direction = volumeData.getDirection();
      const origin = volumeData.getOrigin();
      const needsTransform = 
        Math.abs(direction[0] - 1) > 0.001 || Math.abs(direction[1]) > 0.001 || Math.abs(direction[2]) > 0.001 ||
        Math.abs(direction[3]) > 0.001 || Math.abs(direction[4] - 1) > 0.001 || Math.abs(direction[5]) > 0.001 ||
        Math.abs(direction[6]) > 0.001 || Math.abs(direction[7]) > 0.001 || Math.abs(direction[8] - 1) > 0.001;
      
      if (needsTransform) {
        const points = polyData.getPoints();
        const numPoints = points.getNumberOfPoints();
        const pointData = points.getData();
        
        console.log(`[CardiacFatManager] Applying direction transform to fat surface mesh (${numPoints} points)`);
        
        for (let i = 0; i < numPoints; i++) {
          const x = pointData[i * 3];
          const y = pointData[i * 3 + 1];
          const z = pointData[i * 3 + 2];
          
          const ox = x - origin[0];
          const oy = y - origin[1];
          const oz = z - origin[2];
          
          const nx = direction[0] * ox + direction[1] * oy + direction[2] * oz;
          const ny = direction[3] * ox + direction[4] * oy + direction[5] * oz;
          const nz = direction[6] * ox + direction[7] * oy + direction[8] * oz;
          
          pointData[i * 3] = origin[0] + nx;
          pointData[i * 3 + 1] = origin[1] + ny;
          pointData[i * 3 + 2] = origin[2] + nz;
        }
        
        points.modified();
        polyData.modified();
      }
      
      // Clean up existing surface actor
      if (this.fatSurfaceActor) {
        this.genericRenderWindow.getRenderer().removeActor(this.fatSurfaceActor);
        this.fatSurfaceActor.delete();
      }
      
      // Create mapper and actor
      this.fatSurfaceMapper = vtkMapper.newInstance();
      this.fatSurfaceMapper.setInputData(polyData);
      
      this.fatSurfaceActor = vtkActor.newInstance();
      this.fatSurfaceActor.setMapper(this.fatSurfaceMapper);
      
      // Set color and opacity
      this.fatSurfaceActor.getProperty().setColor(...fatColor);
      this.fatSurfaceActor.getProperty().setOpacity(fatOpacity);
      this.fatSurfaceActor.getProperty().setAmbient(0.2);
      this.fatSurfaceActor.getProperty().setDiffuse(0.7);
      this.fatSurfaceActor.getProperty().setSpecular(0.3);
      
      const polyCount = polyData.getPolys()?.getNumberOfCells() || 0;
      console.log(`[CardiacFatManager] Generated fat surface mesh, polygons: ${polyCount}`);
      
    } catch (error) {
      console.error('[CardiacFatManager] Failed to generate fat surface mesh:', error);
    }
  }

  private handleConstraintChange(constraint: any): void {
    console.log('[CardiacFatManager] Constraint changed:', constraint);
    
    if (!constraint.enabled) {
      // Constraint disabled - use original volume
      if (this.fatVolumeMapper && this.primaryVolumeData) {
        this.fatVolumeMapper.setInputData(this.primaryVolumeData);
        this.requestRender();
      }
      return;
    }
    
    // Constraint enabled - trigger mask computation
    this.computeConstraintMaskAsync();
  }

  /**
   * Compute constraint mask asynchronously using web worker
   */
  private async computeConstraintMaskAsync(): Promise<void> {
    const state = useViewerStore.getState();
    const structures = state.cardiacFat.heartStructures;
    
    if (structures.size === 0) {
      console.warn('[CardiacFatManager] No heart structures loaded for constraint');
      state.setHeartStructureWarnings(['Load heart segmentations to enable constraint']);
      return;
    }
    
    // Use web worker for dilation
    if (!this.dilationWorker) {
      console.error('[CardiacFatManager] Dilation worker not initialized');
      return;
    }
    
    state.setMaskComputing(true, 0);
    
    // Collect masks from structures
    const masks: ArrayBuffer[] = [];
    let dimensions: [number, number, number] | null = null;
    let spacing: [number, number, number] | null = null;
    
    structures.forEach((structure) => {
      if (!structure.vtkImageData) return;
      
      const imageData = structure.vtkImageData as any;
      const scalars = imageData.getPointData().getScalars();
      if (!scalars) return;
      
      const data = scalars.getData() as Uint8Array;
      // Clone the buffer - handle both ArrayBuffer and SharedArrayBuffer
      const clonedBuffer = new ArrayBuffer(data.byteLength);
      new Uint8Array(clonedBuffer).set(new Uint8Array(data.buffer, data.byteOffset, data.byteLength));
      masks.push(clonedBuffer);
      
      if (!dimensions) {
        dimensions = imageData.getDimensions() as [number, number, number];
        spacing = imageData.getSpacing() as [number, number, number];
      }
    });
    
    if (masks.length === 0 || !dimensions || !spacing) {
      console.warn('[CardiacFatManager] No valid masks for constraint');
      state.setMaskComputing(false);
      return;
    }
    
    // Step 1: Compute union
    this.dilationWorker.postMessage({
      type: 'compute-union',
      masks,
      dimensions
    });
  }

  private updateHeartChamberVisibility(): void {
    const state = useViewerStore.getState();
    const structures = state.cardiacFat.heartStructures;
    
    structures.forEach((structure, id) => {
      const actor = this.heartMeshActors.get(id as HeartChamberId);
      if (actor) {
        actor.setVisibility(structure.visible);
      }
    });
    
    this.requestRender();
  }

  /**
   * Generate mesh for a heart chamber using Marching Cubes (T010)
   */
  private generateHeartChamberMesh(structure: HeartChamberStructure): void {
    if (!structure.vtkImageData || !this.genericRenderWindow) {
      console.warn(`[CardiacFatManager] Cannot generate mesh for ${structure.id}: missing vtkImageData or renderer`);
      return;
    }
    
    const renderer = this.genericRenderWindow.getRenderer();
    
    // Remove existing mesh if present
    const existingActor = this.heartMeshActors.get(structure.id);
    if (existingActor) {
      renderer.removeActor(existingActor);
      existingActor.delete();
      this.heartMeshActors.delete(structure.id);
    }
    
    try {
      // Cast vtkImageData to access VTK methods
      const imageData = structure.vtkImageData as any;
      
      // Debug: Log the spatial info of the heart chamber volume
      const origin = imageData.getOrigin();
      const spacing = imageData.getSpacing();
      const dimensions = imageData.getDimensions();
      const direction = imageData.getDirection();
      const segBounds = imageData.getBounds();
      console.log(`[CardiacFatManager] HEART STRUCTURE ${structure.id} SPATIAL INFO:`);
      console.log('  Origin:', JSON.stringify(origin));
      console.log('  Spacing:', JSON.stringify(spacing));
      console.log('  Dimensions:', JSON.stringify(dimensions));
      console.log('  Direction:', JSON.stringify(direction));
      console.log('  Bounds [xmin,xmax,ymin,ymax,zmin,zmax]:', JSON.stringify(segBounds));
      
      // Run Marching Cubes on the binary mask
      // Note: vtkImageMarchingCubes outputs coordinates as origin + index*spacing
      // but does NOT apply the direction matrix. We need to correct this.
      const marchingCubes = vtkImageMarchingCubes.newInstance();
      marchingCubes.setInputData(imageData);
      marchingCubes.setContourValue(0.5); // Binary threshold
      marchingCubes.setComputeNormals(true);
      marchingCubes.setMergePoints(true);
      marchingCubes.update();
      
      const polyData = marchingCubes.getOutputData();
      
      // Get points data for potential transformation
      const points = polyData.getPoints();
      const numPoints = points.getNumberOfPoints();
      const pointData = points.getData();
      
      // Debug: Calculate bounds manually before transform
      let minX = Infinity, maxX = -Infinity;
      let minY = Infinity, maxY = -Infinity;
      let minZ = Infinity, maxZ = -Infinity;
      for (let i = 0; i < numPoints; i++) {
        const x = pointData[i * 3];
        const y = pointData[i * 3 + 1];
        const z = pointData[i * 3 + 2];
        minX = Math.min(minX, x); maxX = Math.max(maxX, x);
        minY = Math.min(minY, y); maxY = Math.max(maxY, y);
        minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);
      }
      console.log(`[CardiacFatManager] ${structure.id} MESH BOUNDS (before transform): X[${minX.toFixed(1)},${maxX.toFixed(1)}] Y[${minY.toFixed(1)},${maxY.toFixed(1)}] Z[${minZ.toFixed(1)},${maxZ.toFixed(1)}]`);
      
      // Check if direction matrix needs correction
      // vtkImageMarchingCubes outputs: P = origin + index * spacing (ignoring direction)
      // But correct world coordinate is: P = origin + D * (index * spacing)
      // 
      // For direction [-1,0,0, 0,-1,0, 0,0,1]:
      //   P_correct.x = origin.x + (-1) * index.x * spacing.x = origin.x - index.x * spacing.x
      //   P_wrong.x   = origin.x + index.x * spacing.x
      // 
      // To correct: P_correct = origin + D * (P_wrong - origin)
      // Which means: new_offset = D * old_offset
      
      const needsTransform = 
        Math.abs(direction[0] - 1) > 0.001 || Math.abs(direction[1]) > 0.001 || Math.abs(direction[2]) > 0.001 ||
        Math.abs(direction[3]) > 0.001 || Math.abs(direction[4] - 1) > 0.001 || Math.abs(direction[5]) > 0.001 ||
        Math.abs(direction[6]) > 0.001 || Math.abs(direction[7]) > 0.001 || Math.abs(direction[8] - 1) > 0.001;
      
      if (needsTransform) {
        console.log(`[CardiacFatManager] ${structure.id} applying direction matrix transform: [${direction.slice(0,3).join(',')}], [${direction.slice(3,6).join(',')}], [${direction.slice(6,9).join(',')}]`);
        
        // Transform each point: P_new = origin + D * (P_old - origin)
        for (let i = 0; i < numPoints; i++) {
          const x = pointData[i * 3];
          const y = pointData[i * 3 + 1];
          const z = pointData[i * 3 + 2];
          
          // Offset from origin
          const ox = x - origin[0];
          const oy = y - origin[1];
          const oz = z - origin[2];
          
          // Apply 3x3 direction matrix to offset
          // Direction is stored row-major: [row0col0, row0col1, row0col2, row1col0, ...]
          const nx = direction[0] * ox + direction[1] * oy + direction[2] * oz;
          const ny = direction[3] * ox + direction[4] * oy + direction[5] * oz;
          const nz = direction[6] * ox + direction[7] * oy + direction[8] * oz;
          
          // New world position
          pointData[i * 3] = origin[0] + nx;
          pointData[i * 3 + 1] = origin[1] + ny;
          pointData[i * 3 + 2] = origin[2] + nz;
        }
        
        // Mark as modified so VTK recalculates bounds
        points.modified();
        polyData.modified();
        
        // Recalculate bounds after transform
        minX = Infinity; maxX = -Infinity;
        minY = Infinity; maxY = -Infinity;
        minZ = Infinity; maxZ = -Infinity;
        for (let i = 0; i < numPoints; i++) {
          const x = pointData[i * 3];
          const y = pointData[i * 3 + 1];
          const z = pointData[i * 3 + 2];
          minX = Math.min(minX, x); maxX = Math.max(maxX, x);
          minY = Math.min(minY, y); maxY = Math.max(maxY, y);
          minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);
        }
        console.log(`[CardiacFatManager] ${structure.id} MESH BOUNDS (after transform): X[${minX.toFixed(1)},${maxX.toFixed(1)}] Y[${minY.toFixed(1)},${maxY.toFixed(1)}] Z[${minZ.toFixed(1)},${maxZ.toFixed(1)}]`);
      }
      
      // Create mapper and actor
      const mapper = vtkMapper.newInstance();
      mapper.setInputData(polyData);
      
      const actor = vtkActor.newInstance();
      actor.setMapper(mapper);
      
      // Set color from structure definition
      actor.getProperty().setColor(...structure.color);
      actor.getProperty().setOpacity(0.85);
      actor.getProperty().setAmbient(0.2);
      actor.getProperty().setDiffuse(0.7);
      actor.getProperty().setSpecular(0.3);
      
      // Store and add to renderer
      this.heartMeshActors.set(structure.id, actor);
      this.heartMeshMappers.set(structure.id, mapper);
      
      if (structure.visible) {
        renderer.addActor(actor);
      }
      
      console.log(`[CardiacFatManager] Generated mesh for ${structure.id}, polygons: ${polyData.getPolys()?.getNumberOfCells() || 0}`);
      
    } catch (error) {
      console.error(`[CardiacFatManager] Failed to generate mesh for ${structure.id}:`, error);
    }
  }

  /**
   * Generate meshes for all loaded heart structures
   */
  private generateAllHeartMeshes(): void {
    const state = useViewerStore.getState();
    const structures = state.cardiacFat.heartStructures;
    
    console.log(`[CardiacFatManager] Generating meshes for ${structures.size} heart structures`);
    
    structures.forEach((structure) => {
      if (structure.vtkImageData) {
        this.generateHeartChamberMesh(structure);
      }
    });
    
    // Reset camera to show all content
    if (this.genericRenderWindow) {
      this.genericRenderWindow.getRenderer().resetCamera();
      this.requestRender();
    }
    
    // If constraint is enabled and we have structures, compute the constraint mask
    // This ensures fat is constrained after loading heart structures
    if (state.cardiacFat.heartRegionConstraint.enabled && structures.size > 0) {
      console.log('[CardiacFatManager] Heart structures loaded with constraint enabled - computing mask');
      this.computeConstraintMaskAsync();
    }
  }

  private applyConstraintMask(): void {
    if (!this.constraintMask || !this.primaryVolumeData || !this.fatVolumeMapper) {
      console.warn('[CardiacFatManager] Cannot apply constraint mask - missing dependencies');
      return;
    }
    
    const state = useViewerStore.getState();
    if (!state.cardiacFat.heartRegionConstraint.enabled) {
      // Constraint disabled - use original volume
      this.fatVolumeMapper.setInputData(this.primaryVolumeData);
      this.requestRender();
      return;
    }
    
    console.log('[CardiacFatManager] Applying constraint mask, size:', this.constraintMask.length);
    
    try {
      // Get original volume data
      const originalScalars = this.primaryVolumeData.getPointData().getScalars();
      if (!originalScalars) {
        throw new Error('Primary volume has no scalar data');
      }
      
      const originalData = originalScalars.getData() as Int16Array | Float32Array;
      const dimensions = this.primaryVolumeData.getDimensions();
      const spacing = this.primaryVolumeData.getSpacing();
      const origin = this.primaryVolumeData.getOrigin();
      
      const size = dimensions[0] * dimensions[1] * dimensions[2];
      
      if (this.constraintMask.length !== size) {
        console.warn(`[CardiacFatManager] Mask size mismatch: expected ${size}, got ${this.constraintMask.length}`);
        // Try to use original volume
        this.fatVolumeMapper.setInputData(this.primaryVolumeData);
        this.requestRender();
        return;
      }
      
      // Create masked data (voxels outside mask -> air)
      const AIR_HU = -1000;
      const maskedData = new Int16Array(size);
      
      for (let i = 0; i < size; i++) {
        if (this.constraintMask[i] > 0) {
          maskedData[i] = originalData[i];
        } else {
          maskedData[i] = AIR_HU;
        }
      }
      
      // Create masked vtkImageData (MUST include direction matrix!)
      const maskedImageData = vtkImageData.newInstance();
      maskedImageData.setDimensions(dimensions);
      maskedImageData.setSpacing(spacing);
      maskedImageData.setOrigin(origin);
      // CRITICAL: Copy direction matrix so rendering is spatially correct
      maskedImageData.setDirection(this.primaryVolumeData.getDirection());
      
      const maskedScalars = vtkDataArray.newInstance({
        numberOfComponents: 1,
        values: maskedData,
        name: 'maskedHU'
      });
      
      maskedImageData.getPointData().setScalars(maskedScalars);
      
      // Store and apply to mapper
      this._maskedFatVolume = maskedImageData;
      this.fatVolumeMapper.setInputData(maskedImageData);
      
      console.log('[CardiacFatManager] Constraint mask applied successfully');
      
      // Generate boundary outline if enabled
      this.updateBoundaryOutline();
      
      // Update excluded fat display if enabled
      this.updateExcludedFatDisplay();
      
      this.requestRender();
      
    } catch (error) {
      console.error('[CardiacFatManager] Failed to apply constraint mask:', error);
    }
  }
  
  /**
   * Update boundary outline wireframe rendering (T041)
   * Creates a wireframe mesh from the dilated constraint mask surface
   */
  private updateBoundaryOutline(): void {
    const renderer = this.genericRenderWindow?.getRenderer();
    if (!renderer) return;
    
    const state = useViewerStore.getState();
    const { showBoundaryOutline } = state.cardiacFat;
    
    // Remove existing boundary actor
    if (this.boundaryActor) {
      renderer.removeActor(this.boundaryActor);
      this.boundaryActor.delete();
      this.boundaryActor = null;
    }
    
    // Don't create boundary if not enabled or no mask
    if (!showBoundaryOutline || !this.constraintMask || !this.primaryVolumeData) {
      this.requestRender();
      return;
    }
    
    try {
      console.log('[CardiacFatManager] Generating boundary outline wireframe');
      
      const dimensions = this.primaryVolumeData.getDimensions();
      const spacing = this.primaryVolumeData.getSpacing();
      const origin = this.primaryVolumeData.getOrigin();
      
      // Create vtkImageData from constraint mask
      const maskImageData = vtkImageData.newInstance();
      maskImageData.setDimensions(dimensions);
      maskImageData.setSpacing(spacing);
      maskImageData.setOrigin(origin);
      
      const maskScalars = vtkDataArray.newInstance({
        numberOfComponents: 1,
        values: new Uint8Array(this.constraintMask),
        name: 'boundaryMask'
      });
      
      maskImageData.getPointData().setScalars(maskScalars);
      
      // Use marching cubes to extract surface
      const marchingCubes = vtkImageMarchingCubes.newInstance({
        contourValue: 0.5,
        computeNormals: false
      });
      marchingCubes.setInputData(maskImageData);
      marchingCubes.update();
      
      const polyData = marchingCubes.getOutputData();
      
      if (!polyData || polyData.getNumberOfPoints() === 0) {
        console.log('[CardiacFatManager] No boundary surface generated');
        return;
      }
      
      // Apply direction matrix transform to mesh points
      const direction = this.primaryVolumeData.getDirection();
      const needsTransform = 
        Math.abs(direction[0] - 1) > 0.001 || Math.abs(direction[1]) > 0.001 || Math.abs(direction[2]) > 0.001 ||
        Math.abs(direction[3]) > 0.001 || Math.abs(direction[4] - 1) > 0.001 || Math.abs(direction[5]) > 0.001 ||
        Math.abs(direction[6]) > 0.001 || Math.abs(direction[7]) > 0.001 || Math.abs(direction[8] - 1) > 0.001;
      
      if (needsTransform) {
        const points = polyData.getPoints();
        const numPoints = points.getNumberOfPoints();
        const pointData = points.getData();
        
        for (let i = 0; i < numPoints; i++) {
          const x = pointData[i * 3];
          const y = pointData[i * 3 + 1];
          const z = pointData[i * 3 + 2];
          
          const ox = x - origin[0];
          const oy = y - origin[1];
          const oz = z - origin[2];
          
          const nx = direction[0] * ox + direction[1] * oy + direction[2] * oz;
          const ny = direction[3] * ox + direction[4] * oy + direction[5] * oz;
          const nz = direction[6] * ox + direction[7] * oy + direction[8] * oz;
          
          pointData[i * 3] = origin[0] + nx;
          pointData[i * 3 + 1] = origin[1] + ny;
          pointData[i * 3 + 2] = origin[2] + nz;
        }
        
        points.modified();
        polyData.modified();
      }
      
      // Create wireframe mapper
      const mapper = vtkMapper.newInstance();
      mapper.setInputData(polyData);
      
      // Create wireframe actor
      this.boundaryActor = vtkActor.newInstance();
      this.boundaryActor.setMapper(mapper);
      
      // Set wireframe properties
      const property = this.boundaryActor.getProperty();
      property.setColor(0.2, 0.8, 1.0); // Cyan wireframe
      property.setOpacity(0.4);
      property.setEdgeVisibility(true);
      property.setEdgeColor(0.2, 0.8, 1.0);
      property.setRepresentation(1); // Wireframe mode
      property.setLineWidth(1);
      
      renderer.addActor(this.boundaryActor);
      
      console.log('[CardiacFatManager] Boundary outline created with', polyData.getNumberOfPoints(), 'points');
      this.requestRender();
      
    } catch (error) {
      console.error('[CardiacFatManager] Failed to generate boundary outline:', error);
    }
  }
  
  /**
   * Update excluded fat display (T043)
   * Shows fat outside the heart region constraint in gray
   */
  private updateExcludedFatDisplay(): void {
    const renderer = this.genericRenderWindow?.getRenderer();
    if (!renderer) return;
    
    const state = useViewerStore.getState();
    const { showExcludedFat, huThreshold, heartRegionConstraint } = state.cardiacFat;
    
    // Remove existing excluded fat actor
    if (this.excludedFatActor) {
      renderer.removeVolume(this.excludedFatActor);
      this.excludedFatActor.delete();
      this.excludedFatActor = null;
      this.excludedFatMapper = null;
      this.excludedFatColorTF = null;
      this.excludedFatOpacityTF = null;
    }
    
    // Don't create if not enabled, no mask, or no constraint
    if (!showExcludedFat || !this.constraintMask || !this.primaryVolumeData || !heartRegionConstraint.enabled) {
      this.requestRender();
      return;
    }
    
    try {
      console.log('[CardiacFatManager] Generating excluded fat volume');
      
      const originalScalars = this.primaryVolumeData.getPointData().getScalars();
      if (!originalScalars) return;
      
      const originalData = originalScalars.getData() as Int16Array | Float32Array;
      const dimensions = this.primaryVolumeData.getDimensions();
      const spacing = this.primaryVolumeData.getSpacing();
      const origin = this.primaryVolumeData.getOrigin();
      
      const size = dimensions[0] * dimensions[1] * dimensions[2];
      
      // Create volume showing only fat OUTSIDE constraint region
      const AIR_HU = -1000;
      const excludedData = new Int16Array(size);
      
      for (let i = 0; i < size; i++) {
        // Outside mask AND in fat HU range
        if (this.constraintMask[i] === 0) {
          excludedData[i] = originalData[i];
        } else {
          excludedData[i] = AIR_HU;
        }
      }
      
      // Create excluded fat vtkImageData (MUST include direction matrix!)
      const excludedImageData = vtkImageData.newInstance();
      excludedImageData.setDimensions(dimensions);
      excludedImageData.setSpacing(spacing);
      excludedImageData.setOrigin(origin);
      // CRITICAL: Copy direction matrix so rendering is spatially correct
      excludedImageData.setDirection(this.primaryVolumeData.getDirection());
      
      const excludedScalars = vtkDataArray.newInstance({
        numberOfComponents: 1,
        values: excludedData,
        name: 'excludedFatHU'
      });
      
      excludedImageData.getPointData().setScalars(excludedScalars);
      
      // Create volume mapper with appropriate sample distance for large volumes
      const diagonal = Math.sqrt(
        (dimensions[0] * spacing[0]) ** 2 + 
        (dimensions[1] * spacing[1]) ** 2 + 
        (dimensions[2] * spacing[2]) ** 2
      );
      const minSpacing = Math.min(spacing[0], spacing[1], spacing[2]);
      const maxSteps = Math.max(1000, Math.ceil(diagonal / minSpacing) + 100);
      const sampleDistance = Math.max(1.0, diagonal / (maxSteps - 50) * 2); // Lower quality for excluded fat
      
      this.excludedFatMapper = vtkVolumeMapper.newInstance();
      this.excludedFatMapper.setInputData(excludedImageData);
      this.excludedFatMapper.setMaximumSamplesPerRay(maxSteps);
      this.excludedFatMapper.setSampleDistance(sampleDistance);
      
      // Create gray transfer functions
      this.excludedFatColorTF = vtkColorTransferFunction.newInstance();
      this.excludedFatColorTF.addRGBPoint(huThreshold.lower - 1, 0, 0, 0);
      this.excludedFatColorTF.addRGBPoint(huThreshold.lower, 0.5, 0.5, 0.5); // Gray
      this.excludedFatColorTF.addRGBPoint(huThreshold.upper, 0.6, 0.6, 0.6);
      this.excludedFatColorTF.addRGBPoint(huThreshold.upper + 1, 0, 0, 0);
      
      this.excludedFatOpacityTF = vtkPiecewiseFunction.newInstance();
      this.excludedFatOpacityTF.addPoint(huThreshold.lower - 1, 0.0);
      this.excludedFatOpacityTF.addPoint(huThreshold.lower, 0.2); // Semi-transparent
      this.excludedFatOpacityTF.addPoint(huThreshold.upper, 0.2);
      this.excludedFatOpacityTF.addPoint(huThreshold.upper + 1, 0.0);
      
      // Create volume actor
      this.excludedFatActor = vtkVolume.newInstance();
      this.excludedFatActor.setMapper(this.excludedFatMapper);
      
      const volumeProperty = this.excludedFatActor.getProperty();
      volumeProperty.setRGBTransferFunction(0, this.excludedFatColorTF);
      volumeProperty.setScalarOpacity(0, this.excludedFatOpacityTF);
      volumeProperty.setInterpolationTypeToLinear();
      volumeProperty.setShade(false); // Flat shading for excluded fat
      
      renderer.addVolume(this.excludedFatActor);
      
      console.log('[CardiacFatManager] Excluded fat display created');
      this.requestRender();
      
    } catch (error) {
      console.error('[CardiacFatManager] Failed to create excluded fat display:', error);
    }
  }

  // ============================================================================
  // Public API Implementation
  // ============================================================================

  async loadHeartStructures(files: File[]): Promise<{ loaded: HeartChamberId[]; warnings: string[] }> {
    const loaded: HeartChamberId[] = [];
    const warnings: string[] = [];
    
    for (const file of files) {
      // Extract structure ID from filename
      const structureId = file.name.replace(/\.nii\.gz$/i, '').replace(/\.nii$/i, '') as HeartChamberId;
      
      if (!ALL_HEART_CHAMBER_IDS.includes(structureId)) {
        console.log(`[CardiacFatManager] Skipping non-heart structure: ${structureId}`);
        continue;
      }
      
      try {
        // TODO: Implement actual NIfTI loading using heartChamberLoader
        console.log(`[CardiacFatManager] Loading heart structure: ${structureId}`);
        
        const definition = HEART_CHAMBER_DEFINITIONS[structureId];
        const structure: HeartChamberStructure = {
          id: structureId,
          name: definition.name,
          loaded: true,
          visible: true,
          color: definition.color,
        };
        
        useViewerStore.getState().addHeartStructure(structure);
        loaded.push(structureId);
        
      } catch (error) {
        console.error(`[CardiacFatManager] Failed to load ${structureId}:`, error);
        warnings.push(`Failed to load ${structureId}`);
      }
    }
    
    // Check for missing structures
    const missingStructures = ALL_HEART_CHAMBER_IDS.filter(id => !loaded.includes(id));
    if (missingStructures.length > 0 && loaded.length > 0) {
      warnings.push(`Missing structures: ${missingStructures.join(', ')}`);
    }
    
    useViewerStore.getState().setHeartStructureWarnings(warnings);
    
    return { loaded, warnings };
  }

  setHeartChamberVisibility(id: HeartChamberId, visible: boolean): void {
    useViewerStore.getState().setHeartStructureVisibility(id, visible);
  }

  setHUThreshold(range: { lower: number; upper: number }): boolean {
    const isValid = range.lower < range.upper;
    if (isValid) {
      useViewerStore.getState().setFatHUThreshold(range.lower, range.upper);
    }
    return isValid;
  }

  setConstraintEnabled(enabled: boolean): void {
    useViewerStore.getState().setHeartConstraintEnabled(enabled);
  }

  async setConstraintMargin(marginMm: number): Promise<void> {
    useViewerStore.getState().setHeartConstraintMargin(marginMm);
    // TODO: Trigger mask recomputation via worker
  }

  setDisplayMode(mode: FatDisplayMode): void {
    useViewerStore.getState().setFatDisplayMode(mode);
  }

  setFatOpacity(opacity: number): void {
    useViewerStore.getState().setFatOpacity(opacity);
  }

  setFatColor(color: [number, number, number]): void {
    useViewerStore.getState().setFatColor(color);
  }

  setShowExcludedFat(show: boolean): void {
    useViewerStore.getState().setShowExcludedFat(show);
    // Update the excluded fat visualization
    this.updateExcludedFatDisplay();
  }

  setShowBoundaryOutline(show: boolean): void {
    useViewerStore.getState().setShowBoundaryOutline(show);
    // Update the boundary outline visualization
    this.updateBoundaryOutline();
  }

  async exportFatMask(): Promise<Blob> {
    // TODO: Implement NIfTI export using fatExporter
    throw new Error('Export not yet implemented');
  }

  resetCamera(): void {
    if (this.genericRenderWindow) {
      this.genericRenderWindow.getRenderer().resetCamera();
      this.requestRender();
    }
  }

  pauseRendering(): void {
    if (this.isPaused) return;
    this.isPaused = true;
    console.log('[CardiacFatManager] Paused');
    
    if (this.renderRequest) {
      cancelAnimationFrame(this.renderRequest);
      this.renderRequest = null;
    }
    
    // Release GPU resources when paused to save memory for other tabs
    this.releaseGPUResources();
  }
  
  /**
   * Release GPU resources to free memory when tab is paused
   */
  private releaseGPUResources(): void {
    const renderer = this.genericRenderWindow?.getRenderer();
    if (!renderer) return;
    
    // Remove and delete fat volume actor
    if (this.fatVolumeActor) {
      renderer.removeVolume(this.fatVolumeActor);
      this.fatVolumeActor.delete();
      this.fatVolumeActor = null;
      this.fatVolumeMapper = null;
      console.log('[CardiacFatManager] Released fat volume GPU resources');
    }
    
    // Remove excluded fat actor
    if (this.excludedFatActor) {
      renderer.removeVolume(this.excludedFatActor);
      this.excludedFatActor.delete();
      this.excludedFatActor = null;
      this.excludedFatMapper = null;
    }
    
    // Remove fat surface actor
    if (this.fatSurfaceActor) {
      renderer.removeActor(this.fatSurfaceActor);
      this.fatSurfaceActor.delete();
      this.fatSurfaceActor = null;
    }
    
    // Remove boundary actor
    if (this.boundaryActor) {
      renderer.removeActor(this.boundaryActor);
      this.boundaryActor.delete();
      this.boundaryActor = null;
    }
    
    // Remove heart mesh actors
    this.heartMeshActors.forEach((actor) => {
      renderer.removeActor(actor);
      actor.delete();
    });
    this.heartMeshActors.clear();
    this.heartMeshMappers.clear();
  }

  resumeRendering(): void {
    if (!this.isPaused) return;
    this.isPaused = false;
    console.log('[CardiacFatManager] Resumed');
    
    // Lazy load: setup volume rendering if we have data but no actor
    if (this.primaryVolumeData && !this.fatVolumeActor) {
      console.log('[CardiacFatManager] Lazy loading volume rendering on resume');
      this.setupFatVolumeRendering();
      
      // Re-apply constraint if it was enabled
      const state = useViewerStore.getState();
      if (state.cardiacFat.heartRegionConstraint.enabled && this.constraintMask) {
        this.applyConstraintMask();
      }
      
      // Re-generate heart meshes if we had them loaded
      if (this.heartMeshActors.size === 0 && state.cardiacFat.heartStructures.size > 0) {
        // Get structures from state and regenerate
        state.cardiacFat.heartStructures.forEach((structure) => {
          if (structure.vtkImageData) {
            this.generateHeartChamberMesh(structure);
          }
        });
      }
    }
    
    if (this.genericRenderWindow) {
      this.genericRenderWindow.getRenderer().resetCamera();
      this.forceRender();
    }
  }

  resize(): void {
    if (!this.genericRenderWindow || !this.container) return;
    
    console.log('[CardiacFatManager] Resize called');
    this.genericRenderWindow.resize();
    
    if (!this.isPaused) {
      this.forceRender();
    }
  }

  // ============================================================================
  // Private Rendering Helpers
  // ============================================================================

  private onResize = (): void => {
    if (this.genericRenderWindow && this.container) {
      this.genericRenderWindow.resize();
      if (!this.isPaused) {
        this.requestRender();
      }
    }
  };

  private requestRender(): void {
    if (this.isPaused || this.renderRequest) return;
    
    this.renderRequest = requestAnimationFrame(() => {
      this.renderRequest = null;
      if (!this.isPaused && this.genericRenderWindow) {
        this.genericRenderWindow.getRenderWindow().render();
      }
    });
  }

  private forceRender(): void {
    if (!this.genericRenderWindow) return;
    
    if (this.renderRequest) {
      cancelAnimationFrame(this.renderRequest);
      this.renderRequest = null;
    }
    
    this.genericRenderWindow.getRenderWindow().render();
    console.log('[CardiacFatManager] Force rendered');
  }
}
