import '@kitware/vtk.js/Rendering/Profiles/Volume';
import vtkGenericRenderWindow from '@kitware/vtk.js/Rendering/Misc/GenericRenderWindow';
import vtkVolume from '@kitware/vtk.js/Rendering/Core/Volume';
import vtkVolumeMapper from '@kitware/vtk.js/Rendering/Core/VolumeMapper';
import vtkITKHelper from '@kitware/vtk.js/Common/DataModel/ITKHelper';
import vtkInteractorStyleTrackballCamera from '@kitware/vtk.js/Interaction/Style/InteractorStyleTrackballCamera';
import vtkColorTransferFunction from '@kitware/vtk.js/Rendering/Core/ColorTransferFunction';
import vtkPiecewiseFunction from '@kitware/vtk.js/Common/DataModel/PiecewiseFunction';
import vtkImageMapper from '@kitware/vtk.js/Rendering/Core/ImageMapper';
import vtkImageSlice from '@kitware/vtk.js/Rendering/Core/ImageSlice';
import vtkInteractorStyleImage from '@kitware/vtk.js/Interaction/Style/InteractorStyleImage';

import { useViewerStore, TabId } from '@/store/viewerStore';
import { PRESETS } from '@/constants/presets';
import { ViewportMode } from '@/types/service';

// @ts-ignore - types might be missing for some itk modules
import { readImage } from '@itk-wasm/image-io';
import { IViewerService } from '@/types/service';

import { viewerRegistry } from './ViewerRegistry';

/**
 * Test if WebGL is available and functioning
 * Returns detailed diagnostics about WebGL support
 */
function testWebGLAvailability(): { available: boolean; error?: string; renderer?: string; contextType?: string } {
  try {
    const canvas = document.createElement('canvas');
    
    // Try WebGL2 first, then WebGL1
    let gl: WebGLRenderingContext | WebGL2RenderingContext | null = null;
    let contextType = '';
    
    try {
      gl = canvas.getContext('webgl2');
      if (gl) contextType = 'webgl2';
    } catch (e) {
      console.log('[WebGL] WebGL2 not available:', e);
    }
    
    if (!gl) {
      try {
        gl = canvas.getContext('webgl');
        if (gl) contextType = 'webgl';
      } catch (e) {
        console.log('[WebGL] WebGL1 not available:', e);
      }
    }
    
    if (!gl) {
      // Try experimental-webgl as last resort
      try {
        gl = canvas.getContext('experimental-webgl') as WebGLRenderingContext;
        if (gl) contextType = 'experimental-webgl';
      } catch (e) {
        console.log('[WebGL] experimental-webgl not available:', e);
      }
    }
    
    if (!gl) {
      return { 
        available: false, 
        error: 'No WebGL context available. Check chrome://gpu for WebGL status.'
      };
    }
    
    // Get renderer info
    let renderer = 'Unknown';
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    if (debugInfo) {
      renderer = gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || 'Unknown';
      const vendor = gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL) || 'Unknown';
      console.log('[WebGL] Vendor:', vendor);
      console.log('[WebGL] Renderer:', renderer);
    }
    
    // Check for context loss
    if (gl.isContextLost()) {
      return { 
        available: false, 
        error: 'WebGL context was lost immediately after creation',
        renderer,
        contextType
      };
    }
    
    // Clean up test context
    const loseContext = gl.getExtension('WEBGL_lose_context');
    if (loseContext) {
      loseContext.loseContext();
    }
    
    return { available: true, renderer, contextType };
  } catch (e) {
    return { available: false, error: `Exception during WebGL test: ${e}` };
  }
}

// Slicing mode constants for vtkImageMapper
const SlicingMode = {
  I: 0,  // Slice along I (typically X/Sagittal)
  J: 1,  // Slice along J (typically Y/Coronal)
  K: 2,  // Slice along K (typically Z/Axial)
  X: 3,
  Y: 4,
  Z: 5,
};

export class ViewerManager implements IViewerService {
  public readonly id: TabId;
  private genericRenderWindow: vtkGenericRenderWindow | null = null;
  private container: HTMLDivElement | null = null;
  private volumeActor: vtkVolume | null = null;
  
  // Error state for initialization failures
  public initError: string | null = null;
  
  // Local reference to shared data
  private primaryImage: any = null; // vtkImageData shared via store
  private segmentationActor: vtkVolume | null = null;

  // MPR Components - using vtkImageMapper directly (simpler than vtkImageReslice)
  private imageMapper: any | null = null; 
  private imageActor: any | null = null; 
  private mprStyle: any | null = null; 
  
  private currentMode: ViewportMode = '3d';
  public isPaused: boolean = false;  // Public for debugging
  private renderRequest: number | null = null;

  constructor(id: TabId) {
    this.id = id;
    console.log(`[ViewerManager:${this.id}] Instantiated`);
    viewerRegistry.register(id, this);
  }

  /**
   * Check if WebGL context has been initialized
   */
  isInitialized(): boolean {
    return this.genericRenderWindow !== null;
  }

  initialize(container: HTMLDivElement): void {
    if (this.container === container) return;
    
    console.log(`[ViewerManager:${this.id}] Initializing in container:`, container);
    this.container = container;

    // Check if container has valid dimensions - defer if not ready
    const rect = container.getBoundingClientRect();
    console.log(`[ViewerManager:${this.id}] Container dimensions: ${rect.width}x${rect.height}`);
    if (rect.width === 0 || rect.height === 0) {
      console.log(`[ViewerManager:${this.id}] Container has no dimensions, deferring initialization`);
      // Defer initialization until container has dimensions
      requestAnimationFrame(() => this.initialize(container));
      return;
    }

    // Test WebGL availability before proceeding
    const webglTest = testWebGLAvailability();
    console.log(`[ViewerManager:${this.id}] WebGL test result:`, webglTest);
    if (!webglTest.available) {
      console.error(`[ViewerManager:${this.id}] WebGL not available:`, webglTest.error);
      // Store error info for the component to display
      this.initError = webglTest.error || 'WebGL context creation failed';
      return; // Don't throw, just return - component will check initError
    }
    console.log(`[ViewerManager:${this.id}] WebGL test passed, renderer: ${webglTest.renderer}`);

    try {
      // Create VTK render window
      console.log(`[ViewerManager:${this.id}] Creating VTK GenericRenderWindow`);
      this.genericRenderWindow = vtkGenericRenderWindow.newInstance({
        background: [0, 0, 0],
      });
      this.genericRenderWindow.setContainer(container);
      this.genericRenderWindow.resize();
      
      // Detect GPU capabilities early (only once, first manager to initialize)
      this.detectGPUCapabilities();
      
      // Add WebGL context loss handling
      const canvas = container.querySelector('canvas');
      if (canvas) {
        canvas.addEventListener('webglcontextlost', this.onWebGLContextLost);
        canvas.addEventListener('webglcontextrestored', this.onWebGLContextRestored);
      }

      // Set interactor style
      const interactor = this.genericRenderWindow.getInteractor();
      interactor.setInteractorStyle(vtkInteractorStyleTrackballCamera.newInstance());

      // Defer initial render to next frame to ensure WebGL context is ready
      console.log(`[ViewerManager:${this.id}] Deferring initial render to next frame`);
      requestAnimationFrame(() => {
        if (!this.genericRenderWindow) return;
        try {
          this.genericRenderWindow.getRenderer().resetCamera();
          this.genericRenderWindow.getRenderWindow().render();
          console.log(`[ViewerManager:${this.id}] Initial render successful`);
        } catch (renderError) {
          console.error(`[ViewerManager:${this.id}] Initial render failed:`, renderError);
          // Don't throw - just log and continue without rendering
        }
      });

      // Handle resize
      window.addEventListener('resize', this.onResize);
      
      // Handle scroll for MPR
      container.addEventListener('wheel', this.onScroll, { passive: false });

      // Store Subscriptions
      this.setupStoreSubscriptions();

      // Check if store already has a volume (if we are initializing late)
      const state = useViewerStore.getState();
      const myState = state.viewStates[this.id];

      // REQUIRED: Sync initial state from store before rendering
      if (myState) {
          this.currentMode = myState.viewportMode;
          // Apply initial Window/Level
          if (this.imageActor) {
               this.imageActor.getProperty().setColorWindow(myState.windowLevel.width);
               this.imageActor.getProperty().setColorLevel(myState.windowLevel.level);
          }
      }

      // Only setup volume rendering if not paused (active tab)
      // Paused tabs will setup when resumed (lazy loading to save GPU memory)
      if (state.volumeData && !this.primaryImage) {
          this.primaryImage = state.volumeData;
          if (!this.isPaused) {
              this.setupVolumeRendering();
          }
      }
      
      console.log(`[ViewerManager:${this.id}] Initialization complete`);
    } catch (error) {
      console.error(`[ViewerManager:${this.id}] Failed to initialize VTK:`, error);
      // Clean up partial initialization
      this.genericRenderWindow = null;
      throw error;
    }
  }

  private unsubStore: (() => void) | null = null;

  private setupStoreSubscriptions() {
      if (this.unsubStore) this.unsubStore();

      this.unsubStore = useViewerStore.subscribe((state: any, prevState: any) => {
          // 1. Check for Shared Volume Data Update
          if (state.volumeData !== prevState.volumeData) {
             console.log(`[ViewerManager:${this.id}] Volume Data changed/loaded`);
             this.primaryImage = state.volumeData;
             // Only setup immediately if not paused (lazy load for inactive tabs)
             if (!this.isPaused) {
                 this.setupVolumeRendering();
             }
          }

          // 2. Tab Specific State
          const myState = state.viewStates[this.id];
          const prevMyState = prevState.viewStates[this.id];

          if (!myState) return;

          // Viewport Mode
          if (!prevMyState || myState.viewportMode !== prevMyState.viewportMode) {
              this.setViewportMode(myState.viewportMode);
          }

          // Slice Indices
          const axis = myState.viewportMode === 'axial' ? 'z' : myState.viewportMode === 'sagittal' ? 'x' : 'y';
          if (!prevMyState || myState.sliceIndices[axis] !== prevMyState.sliceIndices[axis]) {
             if (myState.viewportMode !== '3d') {
                this.setSliceIndex(myState.sliceIndices[axis]);
             }
          }
          
           // Window/Level
          if (!prevMyState || myState.windowLevel !== prevMyState.windowLevel) {
              if (myState.windowLevel.width !== prevMyState.windowLevel.width || 
                  myState.windowLevel.level !== prevMyState.windowLevel.level) {
                  this.setWindowLevel(myState.windowLevel.width, myState.windowLevel.level);
              }
          }
          
          // Preset
           if (!prevMyState || myState.activePresetId !== prevMyState.activePresetId) {
              this.setTransferFunctionPreset(myState.activePresetId);
          }
          
          // Visibility updates... (omitted for brevity, assume triggered explicitly or add check here)
          // Ideally check anatomyVisibility diff
          if (!prevMyState || myState.anatomyVisibility !== prevMyState.anatomyVisibility) {
             // Iterate and update? Or just trigger generic update?
             // Since visibility affects segmentation colors:
             this.updateSegmentationColorMap();
             this.requestRender();
          }
      });
  }

  public pauseRendering() {
      if (this.isPaused) return;
      this.isPaused = true;
      console.log(`[ViewerManager:${this.id}] Paused`);
      if (this.renderRequest) {
          cancelAnimationFrame(this.renderRequest);
          this.renderRequest = null;
      }
      
      // Free GPU memory when paused (lazy loading will restore on resume)
      this.releaseGPUResources();
  }
  
  /**
   * Release GPU resources (volume mapper, textures) to free memory
   * Called when tab is paused to allow other tabs to use GPU memory
   */
  private releaseGPUResources(): void {
      const renderer = this.genericRenderWindow?.getRenderer();
      if (!renderer) return;
      
      // Remove and delete volume actor (frees 3D texture memory)
      if (this.volumeActor) {
          renderer.removeVolume(this.volumeActor);
          this.volumeActor.delete();
          this.volumeActor = null;
          console.log(`[ViewerManager:${this.id}] Released volume GPU resources`);
      }
      
      // Keep imageMapper/imageActor as they use less memory (2D slices)
      // and are needed for 2D modes
  }

  public resumeRendering() {
      if (!this.isPaused) return;
      this.isPaused = false;
      console.log(`[ViewerManager:${this.id}] Resumed, mode=${this.currentMode}`);
      
      // Lazy load: Setup volume rendering now if we have data but haven't set it up yet
      if (this.primaryImage && !this.volumeActor) {
          console.log(`[ViewerManager:${this.id}] Lazy loading volume rendering on resume`);
          this.setupVolumeRendering();
      }
      
      // Force pipeline update for 2D modes
      if (this.currentMode !== '3d') {
          if (this.imageMapper) {
              this.imageMapper.update();
          }
          // Reset camera to ensure proper view after resume
          this.resetCameraToPlane(this.currentMode);
      } else {
          // For 3D mode, just reset camera
          this.genericRenderWindow?.getRenderer().resetCamera();
      }
      
      // Force immediate render (bypass requestRender throttle)
      this.forceRender();
  }

  public resize() {
      if (!this.genericRenderWindow || !this.container) return;
      
      console.log(`[ViewerManager:${this.id}] Resize called, paused=${this.isPaused}`);
      
      // Resize even if paused - we need correct dimensions when we resume
      this.genericRenderWindow.resize();
      
      // If not paused, trigger render
      if (!this.isPaused) {
          this.forceRender();
      }
  }
  
  private forceRender() {
      if (!this.genericRenderWindow || this.webglContextLost) return;
      
      // Cancel any pending render
      if (this.renderRequest) {
          cancelAnimationFrame(this.renderRequest);
          this.renderRequest = null;
      }
      
      // Force synchronous render
      this.genericRenderWindow.getRenderWindow().render();
      console.log(`[ViewerManager:${this.id}] Force rendered`);
  }

  private onScroll = (e: WheelEvent) => {
    if (this.currentMode === '3d' || this.isPaused) return;
    
    e.preventDefault();
    e.stopPropagation();

    const store = useViewerStore.getState();
    const myState = store.viewStates[this.id];
    if (!store.primaryVolume) return;

    const axisIdx = this.currentMode === 'sagittal' ? 0 : this.currentMode === 'coronal' ? 1 : 2;
    const axisName = this.currentMode === 'sagittal' ? 'x' : this.currentMode === 'coronal' ? 'y' : 'z';
    
    const max = store.primaryVolume.dimensions[axisIdx];
    const current = myState.sliceIndices[axisName];
    
    const delta = Math.sign(e.deltaY);
    const next = Math.max(0, Math.min(max - 1, current + delta));
    
    if (next !== current) {
        // Update STORE, which triggers subscription -> setSliceIndex -> render
        store.setTabSliceIndex(this.id, axisName, next);
    }
  };

  private onResize = () => {
    if (this.genericRenderWindow && this.container) {
      this.genericRenderWindow.resize();
      if (!this.isPaused) {
          this.requestRender();
      }
    }
  };
  
  private static gpuDetected = false;
  
  /**
   * Detect GPU capabilities and store in global state
   * Only runs once for the first ViewerManager to initialize
   */
  private detectGPUCapabilities(): void {
    if (ViewerManager.gpuDetected) return;
    ViewerManager.gpuDetected = true;
    
    const canvas = this.container?.querySelector('canvas');
    if (!canvas) return;
    
    const gl = (canvas as HTMLCanvasElement).getContext('webgl2') || 
               (canvas as HTMLCanvasElement).getContext('webgl');
    if (!gl) return;
    
    // Get renderer info
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    let renderer = 'Unknown';
    if (debugInfo) {
      renderer = gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL);
    }
    
    // Get MAX_TEXTURE_SIZE - this determines max texture dimension
    const maxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    console.log(`[ViewerManager] MAX_TEXTURE_SIZE: ${maxTextureSize}`);
    
    // Estimate available texture memory
    // ANGLE/Vulkan backend on Chrome limits to ~1GB per allocation
    // We use a conservative limit based on device memory
    const deviceMemory = (navigator as any).deviceMemory ?? 4; // GB
    
    // Calculate max texture memory - use conservative estimates
    // Chrome ANGLE backend typically limits allocations to 1GB even with more VRAM
    // The error shows "maximum allocation size allowed (1073741824)" = 1GB
    let maxTextureMemoryBytes = 800 * 1024 * 1024; // Default 800MB (safe margin under 1GB)
    
    if (deviceMemory >= 16) {
      maxTextureMemoryBytes = 900 * 1024 * 1024; // 900MB for high-end systems
    } else if (deviceMemory >= 8) {
      maxTextureMemoryBytes = 800 * 1024 * 1024; // 800MB
    } else if (deviceMemory >= 4) {
      maxTextureMemoryBytes = 600 * 1024 * 1024; // 600MB
    } else {
      maxTextureMemoryBytes = 400 * 1024 * 1024; // 400MB for low-end systems
    }
    
    console.log(`[ViewerManager] Device memory: ${deviceMemory}GB, Max texture memory: ${(maxTextureMemoryBytes / (1024*1024)).toFixed(0)}MB`);
    
    // Check for SwiftShader
    const isSwiftShader = /SwiftShader/i.test(renderer);
    if (isSwiftShader) {
      console.warn(`[ViewerManager] SwiftShader (software WebGL) detected - large volumes will be downsampled`);
      maxTextureMemoryBytes = 200 * 1024 * 1024; // Only 200MB for SwiftShader
    }
    
    // Update store with detected capabilities
    const gpuState: any = {
      isSwiftShader,
      maxTextureMemoryBytes,
      maxTextureDimension: maxTextureSize,
      detectedCapability: isSwiftShader ? 'low' : (deviceMemory >= 8 ? 'high' : 'medium'),
      currentQuality: isSwiftShader ? 'low' : (deviceMemory >= 8 ? 'high' : 'medium'),
      isReducedQuality: isSwiftShader,
      reductionReason: isSwiftShader ? 'Software WebGL (SwiftShader) - very limited GPU memory' : undefined
    };
    
    useViewerStore.getState().setGPUState(gpuState);
    
    console.log(`[ViewerManager] GPU Renderer: ${renderer}, SwiftShader: ${isSwiftShader}, maxTextureMemory: ${(maxTextureMemoryBytes / (1024*1024)).toFixed(0)}MB`);
  }
  
  private webglContextLost = false;
  
  private onWebGLContextLost = (event: Event) => {
    event.preventDefault();
    this.webglContextLost = true;
    console.warn(`[ViewerManager:${this.id}] WebGL context lost - likely GPU memory exhaustion`);
    
    // Cancel any pending renders
    if (this.renderRequest) {
      cancelAnimationFrame(this.renderRequest);
      this.renderRequest = null;
    }
  };
  
  private onWebGLContextRestored = () => {
    console.log(`[ViewerManager:${this.id}] WebGL context restored`);
    this.webglContextLost = false;
    
    // Re-setup rendering if we have volume data
    if (this.primaryImage) {
      this.setupVolumeRendering();
    }
  };

  // This method can be called on ANY instance, but updates the Global Store
  async loadVolume(files: FileList | File[]): Promise<void> {
    const fileArray = Array.from(files);
    console.log(`[ViewerManager:${this.id}] loadVolume called`);
    if (fileArray.length === 0) return;

    const store = useViewerStore.getState();
    store.setLoading(true, 0);

    try {
      let itkImage;
      const file = fileArray[0];

      if (file.name.endsWith('.nii.gz') || file.name.endsWith('.nii')) {
          const result = await readImage(file);
          itkImage = result.image;
          result.webWorker && result.webWorker.terminate(); 
      } else {
        const { image, webWorker } = await readImage(file);
        itkImage = image;
        webWorker && webWorker.terminate();
      }

      // Convert to VTK
      const vtkImage = vtkITKHelper.convertItkToVtkImage(itkImage);
      
      const dims = vtkImage.getDimensions();
      const spacing = vtkImage.getSpacing();
      const origin = vtkImage.getOrigin();
      const scalars = vtkImage.getPointData().getScalars();
      const range = scalars.getRange();

      // Updates GLOBAL store, which triggers ALL managers
      store.setPrimaryVolume({
        dimensions: [dims[0], dims[1], dims[2]],
        spacing: [spacing[0], spacing[1], spacing[2]],
        origin: [origin[0], origin[1], origin[2]],
        range: [range[0], range[1]],
      }, vtkImage);

      store.setLoading(false, 100);

    } catch (error) {
      console.error('Error loading volume:', error);
      store.setLoading(false);
    }
  }

  private setupVolumeRendering() {
    if (!this.genericRenderWindow || !this.primaryImage) return;

    const renderer = this.genericRenderWindow.getRenderer();

    // Remove old actor
    if (this.volumeActor) {
      renderer.removeVolume(this.volumeActor);
      this.volumeActor.delete();
      this.volumeActor = null;
    }

    // Create new actor/mapper
    const mapper = vtkVolumeMapper.newInstance();
    mapper.setInputData(this.primaryImage);
    
    // Calculate appropriate sample distance for large volumes
    // This prevents "number of steps required > maximum steps" error
    const dims = this.primaryImage.getDimensions();
    const spacing = this.primaryImage.getSpacing();
    const diagonal = Math.sqrt(
      (dims[0] * spacing[0]) ** 2 + 
      (dims[1] * spacing[1]) ** 2 + 
      (dims[2] * spacing[2]) ** 2
    );
    
    // Default VTK max samples is 1000, we increase it for large volumes
    // Also set sample distance based on volume size
    const minSpacing = Math.min(spacing[0], spacing[1], spacing[2]);
    const maxSteps = Math.max(1000, Math.ceil(diagonal / minSpacing) + 100);
    const sampleDistance = Math.max(minSpacing, diagonal / (maxSteps - 50));
    
    mapper.setMaximumSamplesPerRay(maxSteps);
    mapper.setSampleDistance(sampleDistance);
    
    console.log(`[ViewerManager:${this.id}] Volume mapper configured: diagonal=${diagonal.toFixed(1)}, sampleDist=${sampleDistance.toFixed(3)}, maxSteps=${maxSteps}`);

    this.volumeActor = vtkVolume.newInstance();
    this.volumeActor.setMapper(mapper);

    // Apply current preset from tab state
    const state = useViewerStore.getState().viewStates[this.id];
    this.setTransferFunctionPreset(state.activePresetId);
    
    if (this.currentMode === '3d') {
        renderer.addVolume(this.volumeActor);
        renderer.resetCamera();
    } else {
        renderer.removeVolume(this.volumeActor);
        
        if (this.imageMapper) {
            // Update the mapper with the new image data
            this.imageMapper.setInputData(this.primaryImage);
        } else {
            this.setupMPR();
        }
        
        if (this.imageActor && !renderer.getViewProps().includes(this.imageActor)) {
            renderer.addViewProp(this.imageActor);
        }
        
        // Critical: Update pipeline before resetting camera to ensure bounds are valid
        if (this.imageMapper) {
             this.imageMapper.update();
        }

        this.updateSliceOrientation(this.currentMode);
        this.resetCameraToPlane(this.currentMode);
    }
    
    this.requestRender();
  }

  private setupMPR() {
    if (!this.primaryImage || this.imageMapper) return;

    // Use vtkImageMapper directly - it has built-in slicing support
    this.imageMapper = vtkImageMapper.newInstance();
    this.imageMapper.setInputData(this.primaryImage);
    
    // Set initial slicing mode based on current viewport mode
    const store = useViewerStore.getState();
    const myState = store.viewStates[this.id];
    const mode = myState.viewportMode !== '3d' ? myState.viewportMode : 'axial';
    
    // Set slicing mode: K=Z (axial), I=X (sagittal), J=Y (coronal)
    if (mode === 'axial') {
        this.imageMapper.setSlicingMode(SlicingMode.K);
    } else if (mode === 'sagittal') {
        this.imageMapper.setSlicingMode(SlicingMode.I);
    } else {
        this.imageMapper.setSlicingMode(SlicingMode.J);
    }
    
    // Set initial slice to center
    const axis = mode === 'axial' ? 'z' : mode === 'sagittal' ? 'x' : 'y';
    this.imageMapper.setSlice(myState.sliceIndices[axis]);

    this.imageActor = vtkImageSlice.newInstance();
    this.imageActor.setMapper(this.imageMapper);

    // Initial Window/Level from Tab State
    this.imageActor.getProperty().setColorWindow(myState.windowLevel.width);
    this.imageActor.getProperty().setColorLevel(myState.windowLevel.level);

    this.mprStyle = vtkInteractorStyleImage.newInstance();
    this.mprStyle.onInteractionEvent(() => {
        const property = this.imageActor?.getProperty();
        if (property) {
             useViewerStore.getState().setTabWindowLevel(
                 this.id,
                 property.getColorWindow(), 
                 property.getColorLevel()
             );
        }
    });
    
    console.log(`[ViewerManager:${this.id}] setupMPR complete, mode=${mode}, slice=${myState.sliceIndices[axis]}`);
  }


  async loadSegmentation(file: File): Promise<void> {
    const store = useViewerStore.getState();
    // Implementation should likely serve global segmentation data similar to volumeData
    // For now, load locally but assume store has flag
    // In "Separate Renderers" model, we'd need shared Segmentation data object too.
    // For MVP, assuming segmentation is re-processed or shared. 
    // Correct approach: Store holds segmentation data, Managers subscribe.
    // For T010 completeness, I'll update it to work minimally locally or update store.
    // Spec doesn't strictly define Segmentation data flow, but implies "HU Filtering" uses it.
    
    console.warn("loadSegmentation: Full shared segmentation logic pending. Loading locally.");
    
    try {
      store.setLoading(true, 10);
      const { image: itkImage, webWorker } = await readImage(file);
      webWorker.terminate();
      
      const vtkImage = vtkITKHelper.convertItkToVtkImage(itkImage);
      // TODO: Propagate this to store if other tabs need it
      
      this.setupSegmentationRendering(vtkImage);
      
      store.setSegmentationLoaded(true);
      store.setLoading(false, 100);

    } catch (error) {
      console.error('Error loading segmentation:', error);
      store.setLoading(false);
    }
  }

  private setupSegmentationRendering(image: any) {
    if (!this.genericRenderWindow) return;
    const renderer = this.genericRenderWindow.getRenderer();
    
    if (this.segmentationActor) {
      renderer.removeVolume(this.segmentationActor);
      this.segmentationActor.delete();
      this.segmentationActor = null;
    }

    const mapper = vtkVolumeMapper.newInstance();
    mapper.setInputData(image);
    
    this.segmentationActor = vtkVolume.newInstance();
    this.segmentationActor.setMapper(mapper);

    const property = this.segmentationActor.getProperty();
    property.setInterpolationTypeToNearest();
    
    this.updateSegmentationColorMap();

    renderer.addVolume(this.segmentationActor);
    this.requestRender();
    
    const store = useViewerStore.getState();
    store.setTabStructureVisibility(this.id, 1, true);
    store.setTabStructureVisibility(this.id, 2, true);
  }

  private updateSegmentationColorMap() {
    if (!this.segmentationActor) return;

    const store = useViewerStore.getState();
    const visibility = store.viewStates[this.id].anatomyVisibility;

    const cfun = vtkColorTransferFunction.newInstance();
    const ofun = vtkPiecewiseFunction.newInstance();

    cfun.addRGBPoint(0, 0, 0, 0);
    ofun.addPoint(0, 0);

    if (visibility[1] !== false) {
       cfun.addRGBPoint(1, 1, 0, 0);
       ofun.addPoint(1, 0.5);
    } else {
       ofun.addPoint(1, 0);
    }

    if (visibility[2] !== false) {
       cfun.addRGBPoint(2, 0, 0, 1);
       ofun.addPoint(2, 0.5);
    } else {
       ofun.addPoint(2, 0);
    }
    
    const property = this.segmentationActor.getProperty();
    property.setRGBTransferFunction(0, cfun);
    property.setScalarOpacity(0, ofun);
  }

  setTransferFunctionPreset(presetId: string): void {
    if (!this.volumeActor) return;
    
    const preset = PRESETS.find(p => p.id === presetId);
    if (!preset) return;

    const rgb = vtkColorTransferFunction.newInstance();
    const opacity = vtkPiecewiseFunction.newInstance();

    preset.points.forEach(p => {
      rgb.addRGBPoint(p.x, p.r, p.g, p.b);
      opacity.addPoint(p.x, p.a);
    });

    const property = this.volumeActor.getProperty();
    property.setRGBTransferFunction(0, rgb);
    property.setScalarOpacity(0, opacity);
    property.setInterpolationTypeToLinear();

    this.requestRender();
    
    // Update store (cycle check handled by store check mostly)
    useViewerStore.getState().setTabPreset(this.id, presetId);
  }

  setSegmentationVisibility(labelId: number, visible: boolean): void {
    useViewerStore.getState().setTabStructureVisibility(this.id, labelId, visible);
    this.updateSegmentationColorMap();
    this.requestRender();
  }

  setViewportMode(mode: ViewportMode): void {
    if (this.currentMode === mode || !this.genericRenderWindow) return;
    
    if (mode !== '3d') {
        this.setupMPR();
    }

    const renderer = this.genericRenderWindow.getRenderer();
    const interactor = this.genericRenderWindow.getInteractor();
    const store = useViewerStore.getState();

    this.currentMode = mode;
    store.setTabViewportMode(this.id, mode);

    if (mode === '3d') {
        if (this.imageActor) renderer.removeViewProp(this.imageActor);
        if (this.volumeActor) renderer.addVolume(this.volumeActor);
        if (this.segmentationActor) renderer.addVolume(this.segmentationActor);
        
        interactor.setInteractorStyle(vtkInteractorStyleTrackballCamera.newInstance());
        renderer.getActiveCamera().setParallelProjection(false);
        renderer.resetCamera();
    } else {
        if (this.volumeActor) renderer.removeVolume(this.volumeActor);
        if (this.segmentationActor) renderer.removeVolume(this.segmentationActor);
        
        const volumes = renderer.getVolumes();
        if (volumes && volumes.length > 0) {
            [...volumes].forEach(v => renderer.removeVolume(v));
        }

        if (this.imageActor) renderer.addViewProp(this.imageActor);
        
        if (this.mprStyle) interactor.setInteractorStyle(this.mprStyle);
        renderer.getActiveCamera().setParallelProjection(true);
        
        this.updateSliceOrientation(mode);
        this.resetCameraToPlane(mode);
    }
    
    this.requestRender();
  }

  private requestRender() {
      if (this.renderRequest || this.isPaused || this.webglContextLost) return;
      this.renderRequest = requestAnimationFrame(() => {
          if (!this.webglContextLost) {
              this.genericRenderWindow?.getRenderWindow().render();
          }
          this.renderRequest = null;
      });
  }

  setSliceIndex(index: number): void {
     if (!this.imageMapper || !this.primaryImage) return;

     const store = useViewerStore.getState();
     const mode = this.currentMode;
     if (mode === '3d') return;

     // vtkImageMapper uses direct slice index
     this.imageMapper.setSlice(index);
     
     this.requestRender();
     
     // Update store
     const axis = mode === 'axial' ? 'z' : mode === 'sagittal' ? 'x' : 'y';
     store.setTabSliceIndex(this.id, axis, index);
  }

  setWindowLevel(width: number, level: number): void {
      if (this.imageActor) {
          this.imageActor.getProperty().setColorWindow(width);
          this.imageActor.getProperty().setColorLevel(level);
          this.requestRender();
      }
      useViewerStore.getState().setTabWindowLevel(this.id, width, level);
  }

  private updateSliceOrientation(mode: ViewportMode) {
      if (!this.imageMapper || !this.primaryImage) return;
      
      // Set slicing mode: K=Z (axial), I=X (sagittal), J=Y (coronal)
      if (mode === 'axial') {
          this.imageMapper.setSlicingMode(SlicingMode.K);
      } else if (mode === 'sagittal') {
          this.imageMapper.setSlicingMode(SlicingMode.I);
      } else if (mode === 'coronal') {
          this.imageMapper.setSlicingMode(SlicingMode.J);
      }
      
      // Get current slice index for this mode and apply
      const store = useViewerStore.getState();
      const myState = store.viewStates[this.id];
      const axis = mode === 'axial' ? 'z' : mode === 'sagittal' ? 'x' : 'y';
      this.imageMapper.setSlice(myState.sliceIndices[axis]);
      
      console.log(`[ViewerManager:${this.id}] updateSliceOrientation: mode=${mode}, slice=${myState.sliceIndices[axis]}`);
  }

  private resetCameraToPlane(mode: ViewportMode) {
       const renderer = this.genericRenderWindow?.getRenderer();
       if (!renderer || !this.primaryImage) {
           console.warn(`[ViewerManager:${this.id}] resetCameraToPlane: missing renderer or primaryImage`);
           return;
       }

       const camera = renderer.getActiveCamera();
       
       // Get image bounds for proper camera positioning
       const bounds = this.primaryImage.getBounds();
       const center = [
           (bounds[0] + bounds[1]) / 2,
           (bounds[2] + bounds[3]) / 2,
           (bounds[4] + bounds[5]) / 2
       ];
       
       // Distance for camera (use largest dimension)
       const dims = [
           bounds[1] - bounds[0],
           bounds[3] - bounds[2],
           bounds[5] - bounds[4]
       ];
       const maxDim = Math.max(...dims);
       
       console.log(`[ViewerManager:${this.id}] resetCameraToPlane: mode=${mode}, center=[${center.map(v=>v.toFixed(1)).join(',')}], maxDim=${maxDim.toFixed(1)}`);
       
       if (mode === 'axial') {
           // Looking down Z axis at XY plane
           camera.setPosition(center[0], center[1], center[2] + maxDim);
           camera.setFocalPoint(center[0], center[1], center[2]);
           camera.setViewUp(0, -1, 0);
       } else if (mode === 'sagittal') {
           // Looking along X axis at YZ plane
           camera.setPosition(center[0] + maxDim, center[1], center[2]);
           camera.setFocalPoint(center[0], center[1], center[2]);
           camera.setViewUp(0, 0, 1);
       } else if (mode === 'coronal') {
           // Looking along Y axis at XZ plane
           camera.setPosition(center[0], center[1] + maxDim, center[2]);
           camera.setFocalPoint(center[0], center[1], center[2]);
           camera.setViewUp(0, 0, 1);
       }
       
       // Use parallel projection for slices
       camera.setParallelProjection(true);
       
       // Reset to fit the current actor bounds
       renderer.resetCamera();
       
       // Restore view up after reset (reset can modify it)
       if (mode === 'axial') camera.setViewUp(0, -1, 0);
       if (mode === 'sagittal') camera.setViewUp(0, 0, 1);
       if (mode === 'coronal') camera.setViewUp(0, 0, 1);
  }

  destroy(): void {
    console.log(`[ViewerManager:${this.id}] Destroying`);
    viewerRegistry.unregister(this.id);
    window.removeEventListener('resize', this.onResize);
    this.container?.removeEventListener('wheel', this.onScroll);
    
    // Remove WebGL context event listeners
    const canvas = this.container?.querySelector('canvas');
    if (canvas) {
      canvas.removeEventListener('webglcontextlost', this.onWebGLContextLost);
      canvas.removeEventListener('webglcontextrestored', this.onWebGLContextRestored);
    }
    
    if (this.unsubStore) this.unsubStore();
    
    if (this.renderRequest) {
        cancelAnimationFrame(this.renderRequest);
    }

    if (this.genericRenderWindow) {
      if (this.container) {
        this.genericRenderWindow.setContainer(null as any);
      }
      this.genericRenderWindow.delete();
      this.genericRenderWindow = null;
    }
    this.container = null;
  }
}
