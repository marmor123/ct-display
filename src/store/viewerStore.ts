import { create } from 'zustand';
import { ViewportMode } from '../types/service';
import type { MeshQuality, Structure, Category } from '../types/segmentation';
import type { 
  CardiacFatState, 
  FatDisplayMode, 
  HeartChamberId,
  HeartChamberStructure,
  GPUAdaptiveState
} from '../types/cardiacFat';
import {
  DEFAULT_FAT_HU_RANGE,
  DEFAULT_HEART_CONSTRAINT,
  DEFAULT_FAT_COLOR,
  DEFAULT_FAT_OPACITY,
  DEFAULT_GPU_STATE
} from '../types/cardiacFat';
import { CATEGORIES } from '../constants/anatomyCategories';

export interface VolumeMetadata {
  dimensions: [number, number, number];
  spacing: [number, number, number];
  origin: [number, number, number];
  range: [number, number];
}

export type TabId = 'view-3d' | 'view-slice' | 'view-hu' | 'view-segmentation' | 'view-cardiac-fat';

export interface TabViewState {
  // Navigation
  viewportMode: ViewportMode;
  
  // Slice Navigation
  sliceIndices: { x: number; y: number; z: number };
  
  // Rendering Parameters
  windowLevel: { width: number; level: number };
  activePresetId: string;
  
  // Visibility
  anatomyVisibility: Record<number, boolean>;
}

export interface ViewerState {
  // --- SHARED DATA ---
  primaryVolume: VolumeMetadata | null;
  // Shared VTK Image Data Object (non-serializable)
  volumeData: any | null; 
  
  segmentationLoaded: boolean;
  isLoading: boolean;
  loadProgress: number; // 0-100
  
  // --- UI STATE ---
  activeTab: TabId;

  // --- ISOLATED VIEW STATES ---
  viewStates: Record<TabId, TabViewState>;
  
  // --- SEGMENTATION STATE ---
  segmentation: {
    structures: Map<string, Structure>;
    categories: Category[];
    loadedFiles: string[];
    meshQuality: MeshQuality;
    isProcessing: boolean;
  };
  
  // --- CARDIAC FAT STATE ---
  cardiacFat: CardiacFatState;
  
  // --- ACTIONS ---
  // Shared Actions
  setPrimaryVolume: (meta: VolumeMetadata, data: any) => void;
  setSegmentationLoaded: (loaded: boolean) => void;
  setLoading: (loading: boolean, progress?: number) => void;
  setActiveTab: (tab: TabId) => void;

  // Tab-Specific Actions
  setTabViewportMode: (tabId: TabId, mode: ViewportMode) => void;
  setTabSliceIndex: (tabId: TabId, axis: 'x' | 'y' | 'z', index: number) => void;
  setTabWindowLevel: (tabId: TabId, width: number, level: number) => void;
  setTabPreset: (tabId: TabId, presetId: string) => void;
  setTabStructureVisibility: (tabId: TabId, id: number, visible: boolean) => void;
  
  // Segmentation Actions
  setSegmentationStructures: (structures: Map<string, Structure>) => void;
  updateStructure: (id: string, updates: Partial<Structure>) => void;
  setStructureVisibility: (structureId: string, visible: boolean) => void;
  setCategoryExpanded: (categoryId: string, expanded: boolean) => void;
  setMeshQuality: (quality: MeshQuality) => void;
  setSegmentationProcessing: (isProcessing: boolean) => void;
  addLoadedFile: (filename: string) => void;
  clearSegmentations: () => void;
  
  // --- CARDIAC FAT ACTIONS ---
  setFatHUThreshold: (lower: number, upper: number) => void;
  resetFatHUThreshold: () => void;
  setHeartConstraintEnabled: (enabled: boolean) => void;
  setHeartConstraintMargin: (marginMm: number) => void;
  setConstraintMaskReady: (ready: boolean) => void;
  setFatDisplayMode: (mode: FatDisplayMode) => void;
  setFatOpacity: (opacity: number) => void;
  setFatColor: (color: [number, number, number]) => void;
  setShowExcludedFat: (show: boolean) => void;
  setShowBoundaryOutline: (show: boolean) => void;
  setFatEnabled: (enabled: boolean) => void;
  setFatVolumeReady: (ready: boolean) => void;
  setHeartStructures: (structures: Map<string, HeartChamberStructure>) => void;
  setHeartStructureVisibility: (id: HeartChamberId, visible: boolean) => void;
  setHeartStructureWarnings: (warnings: string[]) => void;
  addHeartStructure: (structure: HeartChamberStructure) => void;
  setMaskComputing: (computing: boolean, progress?: number) => void;
  setGPUState: (state: Partial<GPUAdaptiveState>) => void;
  clearCardiacFat: () => void;
  
  // Initialize default state for a tab (if needed explicitly)
  initTabState: (tabId: TabId) => void;
}

const DEFAULT_SLICE_INDICES = { x: 0, y: 0, z: 0 };
const DEFAULT_WINDOW_LEVEL = { width: 400, level: 40 };

const createDefaultTabState = (mode: ViewportMode = '3d'): TabViewState => ({
  viewportMode: mode,
  sliceIndices: { ...DEFAULT_SLICE_INDICES },
  windowLevel: { ...DEFAULT_WINDOW_LEVEL },
  activePresetId: 'bone',
  anatomyVisibility: {},
});

const createDefaultSegmentationState = () => ({
  structures: new Map<string, Structure>(),
  categories: CATEGORIES.map(c => ({ ...c, structureIds: [...c.structureIds] })),
  loadedFiles: [] as string[],
  meshQuality: 'medium' as MeshQuality,
  isProcessing: false,
});

const createDefaultCardiacFatState = (): CardiacFatState => ({
  huThreshold: { ...DEFAULT_FAT_HU_RANGE },
  heartRegionConstraint: { ...DEFAULT_HEART_CONSTRAINT },
  displayMode: 'volume',
  fatOpacity: DEFAULT_FAT_OPACITY,
  fatColor: [...DEFAULT_FAT_COLOR],
  showExcludedFat: false,
  showBoundaryOutline: false,
  fatEnabled: true,
  constraintMaskReady: false,
  fatVolumeReady: false,
  isComputingMask: false,
  maskComputeProgress: 0,
  heartStructures: new Map<string, HeartChamberStructure>(),
  heartStructureWarnings: [],
  gpuState: { ...DEFAULT_GPU_STATE },
});

export const useViewerStore = create<ViewerState>((set) => ({
  primaryVolume: null,
  volumeData: null,
  segmentationLoaded: false,
  isLoading: false,
  loadProgress: 0,
  
  activeTab: 'view-3d',

  viewStates: {
    'view-3d': createDefaultTabState('3d'),
    'view-slice': createDefaultTabState('axial'), // Default to axial for slice view
    'view-hu': createDefaultTabState('3d'),
    'view-segmentation': createDefaultTabState('3d'),
    'view-cardiac-fat': createDefaultTabState('3d'),
  },
  
  segmentation: createDefaultSegmentationState(),
  
  cardiacFat: createDefaultCardiacFatState(),

  setPrimaryVolume: (meta, data) => set((state) => {
    // When volume loads, reset slices for all tabs to the center
    const centerSlices = {
      x: Math.floor(meta.dimensions[0] / 2),
      y: Math.floor(meta.dimensions[1] / 2),
      z: Math.floor(meta.dimensions[2] / 2),
    };

    // Calculate default Window/Level from range
    const [min, max] = meta.range;
    const width = max - min;
    const level = min + (width / 2);
    
    // Heuristic: If valid CT range (-1000 to 3000 approx), prefer CT Soft Tissue default (400/40)
    // Otherwise use full range
    const isCT = min < -500 && max > 1000;
    const defaultWindowLevel = isCT ? { width: 400, level: 40 } : { width, level };
    
    // Default Preset: Use 'bone' only if high signals exist, else 'ct-standard' or generic
    const defaultPreset = isCT ? 'bone' : 'ct-standard'; // 'ct-standard' usually displays full range well

    const newViewStates: Record<TabId, TabViewState> = { ...state.viewStates };
    (Object.keys(newViewStates) as TabId[]).forEach((key) => {
      newViewStates[key] = {
        ...newViewStates[key],
        sliceIndices: centerSlices,
        windowLevel: defaultWindowLevel,
        activePresetId: defaultPreset
      };
    });

    return { 
      primaryVolume: meta,
      volumeData: data,
      viewStates: newViewStates
    };
  }),

  setSegmentationLoaded: (loaded) => set({ segmentationLoaded: loaded }),
  
  setLoading: (loading, progress) => 
    set((state) => ({ 
      isLoading: loading, 
      loadProgress: progress !== undefined ? progress : state.loadProgress 
    })),

  setActiveTab: (tab) => set({ activeTab: tab }),

  setTabViewportMode: (tabId, mode) => set((state) => ({
    viewStates: {
      ...state.viewStates,
      [tabId]: {
        ...state.viewStates[tabId],
        viewportMode: mode
      }
    }
  })),

  setTabSliceIndex: (tabId, axis, index) => set((state) => ({
    viewStates: {
      ...state.viewStates,
      [tabId]: {
        ...state.viewStates[tabId],
        sliceIndices: {
          ...state.viewStates[tabId].sliceIndices,
          [axis]: index
        }
      }
    }
  })),

  setTabWindowLevel: (tabId, width, level) => set((state) => ({
    viewStates: {
      ...state.viewStates,
      [tabId]: {
        ...state.viewStates[tabId],
        windowLevel: { width, level }
      }
    }
  })),

  setTabPreset: (tabId, presetId) => set((state) => ({
    viewStates: {
      ...state.viewStates,
      [tabId]: {
        ...state.viewStates[tabId],
        activePresetId: presetId
      }
    }
  })),

  setTabStructureVisibility: (tabId, id, visible) => set((state) => ({
    viewStates: {
      ...state.viewStates,
      [tabId]: {
        ...state.viewStates[tabId],
        anatomyVisibility: {
          ...state.viewStates[tabId].anatomyVisibility,
          [id]: visible
        }
      }
    }
  })),

  // --- SEGMENTATION ACTIONS ---
  
  setSegmentationStructures: (structures) => set((state) => ({
    segmentation: { ...state.segmentation, structures }
  })),
  
  updateStructure: (id, updates) => set((state) => {
    const newStructures = new Map(state.segmentation.structures);
    const existing = newStructures.get(id);
    if (existing) {
      newStructures.set(id, { ...existing, ...updates });
    }
    return { segmentation: { ...state.segmentation, structures: newStructures } };
  }),
  
  setStructureVisibility: (structureId, visible) => set((state) => {
    const newStructures = new Map(state.segmentation.structures);
    const structure = newStructures.get(structureId);
    if (structure) {
      newStructures.set(structureId, { ...structure, visible });
    }
    return { segmentation: { ...state.segmentation, structures: newStructures } };
  }),
  
  setCategoryExpanded: (categoryId, expanded) => set((state) => ({
    segmentation: {
      ...state.segmentation,
      categories: state.segmentation.categories.map(c =>
        c.id === categoryId ? { ...c, expanded } : c
      )
    }
  })),
  
  setMeshQuality: (quality) => set((state) => ({
    segmentation: { ...state.segmentation, meshQuality: quality }
  })),
  
  setSegmentationProcessing: (isProcessing) => set((state) => ({
    segmentation: { ...state.segmentation, isProcessing }
  })),
  
  addLoadedFile: (filename) => set((state) => ({
    segmentation: {
      ...state.segmentation,
      loadedFiles: [...state.segmentation.loadedFiles, filename]
    }
  })),
  
  clearSegmentations: () => set(() => ({
    segmentation: createDefaultSegmentationState()
  })),

  // --- CARDIAC FAT ACTIONS ---
  
  setFatHUThreshold: (lower, upper) => set((state) => ({
    cardiacFat: {
      ...state.cardiacFat,
      huThreshold: {
        lower,
        upper,
        isValid: lower < upper
      }
    }
  })),
  
  resetFatHUThreshold: () => set((state) => ({
    cardiacFat: {
      ...state.cardiacFat,
      huThreshold: { ...DEFAULT_FAT_HU_RANGE }
    }
  })),
  
  setHeartConstraintEnabled: (enabled) => set((state) => ({
    cardiacFat: {
      ...state.cardiacFat,
      heartRegionConstraint: {
        ...state.cardiacFat.heartRegionConstraint,
        enabled
      }
    }
  })),
  
  setHeartConstraintMargin: (marginMm) => set((state) => ({
    cardiacFat: {
      ...state.cardiacFat,
      heartRegionConstraint: {
        ...state.cardiacFat.heartRegionConstraint,
        marginMm,
        computedMarginVoxels: null // Reset, will be recomputed
      }
    }
  })),
  
  setConstraintMaskReady: (ready) => set((state) => ({
    cardiacFat: {
      ...state.cardiacFat,
      constraintMaskReady: ready
    }
  })),
  
  setFatDisplayMode: (mode) => set((state) => ({
    cardiacFat: {
      ...state.cardiacFat,
      displayMode: mode
    }
  })),
  
  setFatOpacity: (opacity) => set((state) => ({
    cardiacFat: {
      ...state.cardiacFat,
      fatOpacity: Math.max(0, Math.min(1, opacity))
    }
  })),
  
  setFatColor: (color) => set((state) => ({
    cardiacFat: {
      ...state.cardiacFat,
      fatColor: color
    }
  })),
  
  setShowExcludedFat: (show) => set((state) => ({
    cardiacFat: {
      ...state.cardiacFat,
      showExcludedFat: show
    }
  })),
  
  setShowBoundaryOutline: (show) => set((state) => ({
    cardiacFat: {
      ...state.cardiacFat,
      showBoundaryOutline: show
    }
  })),
  
  setFatEnabled: (enabled) => set((state) => ({
    cardiacFat: {
      ...state.cardiacFat,
      fatEnabled: enabled
    }
  })),
  
  setFatVolumeReady: (ready) => set((state) => ({
    cardiacFat: {
      ...state.cardiacFat,
      fatVolumeReady: ready
    }
  })),
  
  setHeartStructures: (structures) => set((state) => ({
    cardiacFat: {
      ...state.cardiacFat,
      heartStructures: structures
    }
  })),
  
  setHeartStructureVisibility: (id, visible) => set((state) => {
    const newStructures = new Map(state.cardiacFat.heartStructures);
    const structure = newStructures.get(id);
    if (structure) {
      newStructures.set(id, { ...structure, visible });
    }
    return {
      cardiacFat: {
        ...state.cardiacFat,
        heartStructures: newStructures
      }
    };
  }),
  
  setHeartStructureWarnings: (warnings) => set((state) => ({
    cardiacFat: {
      ...state.cardiacFat,
      heartStructureWarnings: warnings
    }
  })),
  
  addHeartStructure: (structure) => set((state) => {
    const newStructures = new Map(state.cardiacFat.heartStructures);
    newStructures.set(structure.id, structure);
    return {
      cardiacFat: {
        ...state.cardiacFat,
        heartStructures: newStructures
      }
    };
  }),
  
  setMaskComputing: (computing, progress) => set((state) => ({
    cardiacFat: {
      ...state.cardiacFat,
      isComputingMask: computing,
      maskComputeProgress: progress !== undefined ? progress : state.cardiacFat.maskComputeProgress
    }
  })),
  
  setGPUState: (gpuStateUpdate) => set((state) => ({
    cardiacFat: {
      ...state.cardiacFat,
      gpuState: {
        ...state.cardiacFat.gpuState,
        ...gpuStateUpdate
      }
    }
  })),
  
  clearCardiacFat: () => set(() => ({
    cardiacFat: createDefaultCardiacFatState()
  })),

  initTabState: (tabId) => set((state) => ({
     viewStates: {
        ...state.viewStates,
        [tabId]: createDefaultTabState()
     }
  })),
}));
