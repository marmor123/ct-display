# Feature Specification: Orthogonal Slicing & Debugging

**Feature Branch**: `002-ortho-slice-debug`  
**Created**: 2026-01-06  
**Status**: Draft  
**Input**: User description: "Add a robust debugging to the project and add a feature to be able to dissect the ct in a x/y/z plane."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Robust Debugging Panel (Priority: P1)

Users (and developers) need a reliable way to view application logs, errors, and system status directly within the application interface, especially to diagnose environment issues like COOP/COEP headers or WebGL context failures without opening browser dev tools.

**Why this priority**: Essential for troubleshooting the application across different environments and browsers where dev tools might not be accessible or where errors are silent.

**Independent Test**: Can be tested by triggering a known error (e.g., bad file) or log event and verifying it appears in the panel.

**Acceptance Scenarios**:

1. **Given** the application is running, **When** the user clicks the "Debug" toggle, **Then** an overlay panel appears showing system status (COOP/COEP) and recent logs.
2. **Given** the debug panel is open, **When** a console error occurs, **Then** the error is captured and displayed in red text with a timestamp.
3. **Given** the debug panel has logs, **When** the user clicks "Clear", **Then** the log history is emptied.

---

### User Story 2 - Orthogonal Slice Views (MPR) (Priority: P2)

Users need to view the CT volume as 2D slices in the three standard anatomical planes (Axial, Sagittal, Coronal) to inspect internal structures that are occluded in the 3D volume view. This "dissection" capability is fundamental for medical image analysis.

**Why this priority**: Provides the core diagnostic view required for detailed inspection of the CT data ("dissecting the ct").

**Independent Test**: Load a volume and verify the user can switch to each of the 3 planar views and see the correct anatomical slices.

**Acceptance Scenarios**:

1. **Given** a loaded volume, **When** the user selects "Axial View", **Then** the viewport displays the data sliced from top-to-bottom (Z-axis).
2. **Given** a 2D slice view is active, **When** the user scrolls the mouse wheel, **Then** the view updates to show the next/previous slice in the sequence.
3. **Given** a 2D slice view, **When** the user drags the mouse (Left Button), **Then** the image window (contrast) and level (brightness) adjust to reveal different tissue densities.
4. **Given** any view, **When** the user selects a different plane (Sagittal/Coronal), **Then** the camera orientation updates to show that specific orthogonal plane.

### Edge Cases

- **Non-cubic volumes**: Volumes with anisotropic spacing (e.g., thick slices) must be rendered with correct aspect ratio in all planes.
- **Single slice volumes**: If a file has only 1 slice, scrolling should be disabled or limited.
- **Window/Level bounds**: W/L values should be clamped to the data range (e.g., -1024 to 3072 HU) to prevent rendering artifacts.

## Clarifications

### Session 2026-01-06
- Q: Should the layout be a Single Viewport (swapping modes) or a Quad-View (simultaneous views)? → A: Single Viewport Swapping (Option A) is chosen for now to keep the UI clean, with Quad-View considered as a possible future option.
- Q: How should the 2D slices be rendered? → A: Image Reslicing (vtkImageReslice/vtkImageSlice) is chosen for better performance and accuracy compared to volume cropping.
- Q: How should the Viewport Mode be managed? → A: State-Driven (Option A); add `viewportMode` to the global store to sync UI and Renderer.
- Q: What is the mouse interaction model for 2D views? → A: Left Click Drag = Window/Level; Right Click Drag = Pan/Zoom (Standard Radiology Convention).
- Q: Should 2D Window/Level and 3D Color Presets be synchronized? → A: Independent; 2D uses Window/Level (Grayscale), 3D uses Color Presets. Switching modes switches parameters automatically.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST provide a toggleable Debug Panel visible over the main content.
- **FR-002**: Debug Panel MUST display real-time status of `crossOriginIsolated` (COOP/COEP) security context.
- **FR-003**: System MUST capture and display application logs, warnings, and error messages in the Debug Panel.
- **FR-004**: System MUST allow users to switch the Viewport mode between: 3D Volume, Axial (XY), Sagittal (YZ), and Coronal (XZ).
- **FR-005**: In 2D view modes, the System MUST render a single slice of the volume aligned with the selected plane.
- **FR-006**: In 2D view modes, Mouse Wheel interaction MUST change the current slice index (scroll through the volume).
- **FR-007**: In 2D view modes, overlay text MUST display the current Slice Number and Total Slices (e.g., "Slice: 50/120").
- **FR-008**: In 2D view modes, Left Mouse Drag MUST adjust the Window Width and Window Level of the image.
- **FR-009**: The System MUST maintain independent visualization states for 3D (Color Preset) and 2D (Window/Level) modes, restoring the appropriate state automatically when switching.

### Success Criteria

- **Efficiency**: User can switch anatomical planes in under 1 second.
- **Performance**: Slicing through the volume (scrolling) maintains at least 30 FPS.
- **Diagnostic Utility**: Users can visualize soft tissue and bone structures clearly using Window/Level adjustments in 2D.
- **Reliability**: Debug panel successfully captures 100% of application-level errors during file loading.

### Assumptions

- The existing viewing engine can be extended to support 2D rendering modes.
- "Dissect" implies non-destructive viewing (slicing), not removing data from the 3D volume (cropping).
- **[Entity 2]**: [What it represents, relationships to other entities]

## Success Criteria *(mandatory)*

<!--
  ACTION REQUIRED: Define measurable success criteria.
  These must be technology-agnostic and measurable.
-->

### Measurable Outcomes

- **SC-001**: [Measurable metric, e.g., "Users can complete account creation in under 2 minutes"]
- **SC-002**: [Measurable metric, e.g., "System handles 1000 concurrent users without degradation"]
- **SC-003**: [User satisfaction metric, e.g., "90% of users successfully complete primary task on first attempt"]
- **SC-004**: [Business metric, e.g., "Reduce support tickets related to [X] by 50%"]
