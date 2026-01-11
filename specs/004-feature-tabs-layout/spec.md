# Feature Specification: Tabbed Interface Layout

**Feature Branch**: `004-feature-tabs-layout`  
**Created**: 2025-02-24  
**Status**: Draft  
**Input**: User description: "change the design so every feature will be under a tab in the app. llike a tab for the 3d view, a tab for slice view, a tab for the HU filtering view (bone, fat etc..), and in the future, tabs for segmentation for models and more future features. so for now lets implement the tab view and split the existing features among tabs for easier debugging and development."

## Clarifications

### Session 2026-01-07
- Q: Should HU Filtering changes be global (affecting 3D View tab) or isolated to the specific tab? → A: **Isolated State**. Total separation of view for easier debugging.
- Q: How should camera state (rotation/zoom) behave when switching between 3D-capable tabs? → A: **Independent Cameras**. Each tab maintains its own view state.
- Q: Should slice navigation (current slice index) be synchronized between tabs (e.g. Slice View vs 3D View)? → A: **Independent**. Slice navigation is isolated.
- Q: Should the VTK Renderer be shared or separate instances per tab? → A: **Separate Renderers**. Each tab maintains its own independent VTK Renderer instance for maximum isolation.

## User Scenarios & Testing

### User Story 1 - Tabbed Navigation (Priority: P1)

As a user, I want to access different application modes (3D, Slice, Filtering) via a top-level tab bar so that the interface is less cluttered and I can focus on one task at a time.

**Why this priority**: Core request to reorganize the UI. Allows separating conflicting controls.

**Independent Test**: Can be tested by verifying the presence of the tab bar and that clicking tabs changes the visible content area.

**Acceptance Scenarios**:

1. **Given** the application is loaded, **When** I look at the top/main layout, **Then** I see tabs for "3D View", "Slice View", and "HU Filtering".
2. **Given** I am on the "3D View" tab, **When** I click "Slice View", **Then** the main content updates to show the Slice interface and the "Slice View" tab becomes active.

---

### User Story 2 - 3D View Tab (Priority: P1)

As a user, I want a dedicated 3D visualization tab where I can interact with the volume rendering and apply presets.

**Why this priority**: Essential functionality (viewing the 3D model).

**Independent Test**: Verify that the 3D Viewport and Preset Selector are visible in this tab, but Slice controls are not.

**Acceptance Scenarios**:

1. **Given** I am on the "3D View" tab, **When** I load a volume, **Then** I see the 3D rendering.
2. **Given** I am on the "3D View" tab, **When** I look for controls, **Then** I see the "3D Presets" selector but NOT the slice sliders or segmentation tools.
3. **Given** I interact with the viewport in this tab, **Then** it behaves as a 3D Interactor (rotating volume).

---

### User Story 3 - Slice View Tab (Priority: P1)

As a user, I want a dedicated Slice View tab where I can scroll through 2D slices without 3D distractions.

**Why this priority**: Essential functionality (viewing DICOM/NIfTI slices).

**Independent Test**: Verify that the Viewport is in 2D mode and Slice Sliders are visible.

**Acceptance Scenarios**:

1. **Given** I am on the "Slice View" tab, **When** I load a volume, **Then** I see a 2D slice view (MPR).
2. **Given** I am on the "Slice View" tab, **When** I look for controls, **Then** I see the Slice Slider controls (Window/Level, Slice Index if applicable).
3. **Given** I interact with the viewport in this tab, **Then** it behaves as a 2D Interactor (pan/zoom image).

---

### User Story 4 - HU Filtering Tab (Priority: P2)

As a user, I want a dedicated tab for density filtering (Hounsfield Units) to isolate tissues like bone or fat.

**Why this priority**: Explicitly requested feature for tissue analysis.

**Independent Test**: Verify presence of Segmentation/Filtering controls in this tab.

**Acceptance Scenarios**:

1. **Given** I am on the "HU Filtering" tab, **When** I adjust the filtering controls (e.g., Min/Max HU), **Then** the visible volume updates to reflect the mask/threshold.
2. **Given** I am on the "HU Filtering" tab, **Then** I see specific controls for "Segmentation" or "HU Thresholding".
3. **Given** I switch away from this tab, **Then** the main 3D view (in the 3D tab) MUST NOT show the filters applied in this tab (Isolation).

### Edge Cases

- **Loading New File**: What happens if I drop a file while in "HU Filtering" tab? *Expectation*: File loads, creating a new primary volume, and view likely resets or stays in current mode.
- **Window Resize**: Tabs and content should resize gracefully.
- **State Persistence**: HU Filtering state is NOT preserved (or at least not applied) when switching to 3D View.
- **Camera persistence**: Camera position/rotation is unique to each tab. Switching tabs restores the last known camera state for that specific tab.

## Requirements

### Functional Requirements

- **FR-001**: The application MUST display a navigation container (Tabs) at the top of the main content area (below header).
- **FR-002**: The "3D View" tab MUST display the Viewport in 3D Mode and the Preset Selection controls.
- **FR-003**: The "Slice View" tab MUST display the Viewport in 2D/Slice Mode and the Helper controls (Slice Sliders).
- **FR-004**: The "HU Filtering" tab MUST display the Viewport (mode flexible, likely 3D or specific Mask mode) and the Segmentation/Threshold controls.
- **FR-005**: Switching tabs MUST update the Viewport's internal mode (3D vs 2D) via the `ViewerStore` or `ViewerManager`.
- **FR-006**: The currently active volume MUST persist when switching tabs (reloading not required).
- **FR-007**: The architecture MUST allow adding new tabs (e.g. "Segmentation", "AI Models") with minimal code changes.
- **FR-008**: **State Isolation**: Visual filters applied in "HU Filtering" (e.g. thresholds) MUST NOT affect the rendering in the "3D View" or "Slice View" tabs.
- **FR-009**: The application MUST maintain separate camera states (position, rotation, zoom) for each tab; rotating the model in "HU Filtering" MUST NOT rotate the view in "3D View".
- **FR-010**: **Slice Isolation**: Changing the slice index (scrolling) in "Slice View" MUST NOT affect the slice planes (if any) displayed in "3D View" or "HU Filtering" tabs. Each tab tracks its own "Current Slice" index.
- **FR-011**: The architecture MUST instantiate a separate VTK Renderer (and corresponding Viewport Manager/Context) for each tab to ensure complete isolation of render state.

### Key Entities

- **ViewerState**: Holds the `viewportMode` (3D vs 2D vs features) and `activeTab` identifier.
- **PrimaryVolume**: The data object shared across all view tabs.

## Success Criteria

### Measurable Outcomes

- **SC-001**: Users can switch between 3D and Slice views with a single click (1 interaction).
- **SC-002**: Specific controls (e.g., Slice Slider) are NOT visible when in 3D View tab (UI Cleanliness).
- **SC-003**: Application renders the correct mode (3D/2D) immediately (<200ms) upon tab switch.
