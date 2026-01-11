/**
 * Segmentation Viewer Manager
 * Feature: 005-totalsegmentator-integration
 * 
 * Specialized viewer manager for the Segmentation tab that renders
 * anatomical structures as 3D surface meshes.
 */

import '@kitware/vtk.js/Rendering/Profiles/Geometry';
import vtkGenericRenderWindow from '@kitware/vtk.js/Rendering/Misc/GenericRenderWindow';
import vtkActor from '@kitware/vtk.js/Rendering/Core/Actor';
import vtkInteractorStyleTrackballCamera from '@kitware/vtk.js/Interaction/Style/InteractorStyleTrackballCamera';

import { useViewerStore } from '@/store/viewerStore';
import type { Structure } from '@/types/segmentation';

/**
 * Manager for the segmentation visualization viewport
 */
export class SegmentationViewerManager {
  private genericRenderWindow: vtkGenericRenderWindow | null = null;
  private container: HTMLDivElement | null = null;
  private structureActorIds: Set<string> = new Set(); // Track which structures have actors in renderer
  public isPaused: boolean = false;
  private renderRequest: number | null = null;
  private unsubStore: (() => void) | null = null;

  constructor() {
    console.log('[SegmentationViewerManager] Instantiated');
  }

  /**
   * Check if WebGL context has been initialized
   */
  isInitialized(): boolean {
    return this.genericRenderWindow !== null;
  }

  initialize(container: HTMLDivElement): void {
    if (this.container === container) return;
    
    console.log('[SegmentationViewerManager] Initializing');
    this.container = container;

    // Check if container has valid dimensions - defer if not ready
    const rect = container.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) {
      console.log('[SegmentationViewerManager] Container has no dimensions, deferring initialization');
      requestAnimationFrame(() => this.initialize(container));
      return;
    }

    // Create VTK render window
    this.genericRenderWindow = vtkGenericRenderWindow.newInstance({
      background: [0.1, 0.1, 0.15], // Slightly lighter background for mesh viewing
    });
    this.genericRenderWindow.setContainer(container);
    this.genericRenderWindow.resize();

    // Set interactor style for 3D navigation
    const interactor = this.genericRenderWindow.getInteractor();
    interactor.setInteractorStyle(vtkInteractorStyleTrackballCamera.newInstance());

    // Force initial render
    this.genericRenderWindow.getRenderer().resetCamera();
    this.genericRenderWindow.getRenderWindow().render();

    // Handle resize
    window.addEventListener('resize', this.onResize);

    // Subscribe to store changes
    this.setupStoreSubscriptions();

    // Check if structures already exist
    const state = useViewerStore.getState();
    if (state.segmentation.structures.size > 0) {
      this.syncStructures(state.segmentation.structures);
    }
  }

  private setupStoreSubscriptions(): void {
    if (this.unsubStore) this.unsubStore();

    this.unsubStore = useViewerStore.subscribe((state, prevState) => {
      // Check for structure changes
      if (state.segmentation.structures !== prevState.segmentation.structures) {
        this.syncStructures(state.segmentation.structures);
      }
    });
  }

  /**
   * Sync VTK actors with store structures
   * The MeshData already contains the vtkActor, so we just need to add/remove from renderer
   */
  private syncStructures(structures: Map<string, Structure>): void {
    if (!this.genericRenderWindow) return;

    const renderer = this.genericRenderWindow.getRenderer();

    // Remove actors for structures that no longer exist
    for (const id of this.structureActorIds) {
      if (!structures.has(id)) {
        // Structure was removed - but we don't have a direct reference to its actor
        // The mesh data owns the actor, so we need to find it
        this.structureActorIds.delete(id);
      }
    }

    // Add/update actors for current structures
    for (const [id, structure] of structures.entries()) {
      if (!structure.mesh) continue;
      
      const actor = structure.mesh.actor as vtkActor;
      if (!actor) continue;

      if (!this.structureActorIds.has(id)) {
        // New structure - add actor to renderer
        renderer.addActor(actor);
        this.structureActorIds.add(id);
      }
      
      // Update visibility
      actor.setVisibility(structure.visible);
      
      // Update color
      const [r, g, b] = structure.color;
      actor.getProperty().setColor(r, g, b);
    }

    // Reset camera on first load
    if (structures.size > 0 && this.structureActorIds.size > 0) {
      renderer.resetCamera();
    }

    this.requestRender();
  }

  /**
   * Set visibility for a specific structure
   */
  setStructureVisibility(structureId: string, visible: boolean): void {
    const state = useViewerStore.getState();
    const structure = state.segmentation.structures.get(structureId);
    if (structure?.mesh?.actor) {
      (structure.mesh.actor as vtkActor).setVisibility(visible);
      this.requestRender();
    }
  }

  /**
   * Update structure color
   */
  setStructureColor(structureId: string, color: [number, number, number]): void {
    const state = useViewerStore.getState();
    const structure = state.segmentation.structures.get(structureId);
    if (structure?.mesh?.actor) {
      (structure.mesh.actor as vtkActor).getProperty().setColor(color[0], color[1], color[2]);
      this.requestRender();
    }
  }

  pauseRendering(): void {
    if (this.isPaused) return;
    this.isPaused = true;
    console.log('[SegmentationViewerManager] Paused');
    if (this.renderRequest) {
      cancelAnimationFrame(this.renderRequest);
      this.renderRequest = null;
    }
  }

  resumeRendering(): void {
    if (!this.isPaused) return;
    this.isPaused = false;
    console.log('[SegmentationViewerManager] Resumed');
    this.genericRenderWindow?.getRenderer().resetCamera();
    this.forceRender();
  }

  resize(): void {
    if (!this.genericRenderWindow || !this.container) return;
    console.log('[SegmentationViewerManager] Resize');
    this.genericRenderWindow.resize();
    if (!this.isPaused) {
      this.forceRender();
    }
  }

  private forceRender(): void {
    if (!this.genericRenderWindow) return;
    if (this.renderRequest) {
      cancelAnimationFrame(this.renderRequest);
      this.renderRequest = null;
    }
    this.genericRenderWindow.getRenderWindow().render();
  }

  private requestRender(): void {
    if (this.renderRequest || this.isPaused) return;
    this.renderRequest = requestAnimationFrame(() => {
      this.genericRenderWindow?.getRenderWindow().render();
      this.renderRequest = null;
    });
  }

  private onResize = (): void => {
    this.resize();
  };

  resetCamera(): void {
    if (!this.genericRenderWindow) return;
    this.genericRenderWindow.getRenderer().resetCamera();
    this.requestRender();
  }

  destroy(): void {
    console.log('[SegmentationViewerManager] Destroying');
    
    if (this.unsubStore) {
      this.unsubStore();
      this.unsubStore = null;
    }

    window.removeEventListener('resize', this.onResize);

    if (this.renderRequest) {
      cancelAnimationFrame(this.renderRequest);
      this.renderRequest = null;
    }

    // Clear actor tracking (actors are owned by Structure.mesh)
    this.structureActorIds.clear();

    if (this.genericRenderWindow) {
      this.genericRenderWindow.delete();
      this.genericRenderWindow = null;
    }

    this.container = null;
  }
}
