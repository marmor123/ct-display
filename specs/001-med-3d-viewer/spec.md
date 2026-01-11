# Feature Specification: Medical 3D Viewer

**Feature Branch**: `001-med-3d-viewer`
**Created**: 2026-01-05
**Status**: Draft
**Input**: User description: "Build a web-based 3D medical imaging workstation..."

## Clarifications

### Session 2026-01-05
- Q: How should tissue filtering be implemented (simple thresholds vs. transfer functions)? → A: **1D Transfer Function** is the core mechanism. **Presets** (Bone, Soft Tissue) are the primary UI for users; the manual histogram editor is a secondary "Advanced" view.
- Q: What rendering engine should be used? → A: **VTK.js** (or Cornerstone3D). Must support **Volume Rendering** for CT and **LabelMap/Surface Rendering** for segmentation. Native **NIfTI** support is required.
- Q: What UI framework should be used? → A: **React** with **TypeScript**. State management via **Zustand**. 3D logic must be decoupled from UI components (e.g., custom hooks/classes).
- Q: How should heavy data parsing be handled? → A: **Web Workers** via **itk-wasm**. This provides WASM-based performance for DICOM/NIfTI parsing off the main thread.
- Q: How should the UI input controls be laid out? → A: **Collapsible Sidebar** aligned with the viewport. Must include **Search** and **Categorization/Grouping** to handle large lists of anatomical structures (>100 items).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Core Volume Visualization (Priority: P1)

As a medical professional, I want to load a CT scan (DICOM or NIfTI) and view it in 3D with standard controls, so that I can perform a basic visual assessment of the anatomy.

**Why this priority**: This is the foundational capability. Without loading and rendering the data, no other features are possible.

**Independent Test**: Can be fully tested by loading a sample DICOM series or NIfTI file and verifying the 3D volume appears and responds to mouse interaction.

**Acceptance Scenarios**:

1. **Given** the application is open, **When** I drag and drop a folder of DICOM files or a single NIfTI file, **Then** the system parses the data and renders a 3D volume representation.
2. **Given** a loaded volume, **When** I click and drag the mouse, **Then** the camera orbits around the volume center.
3. **Given** a loaded volume, **When** I use the scroll wheel, **Then** the camera zooms in and out.
4. **Given** a loaded volume, **When** I right-click and drag (or use a modifier key), **Then** the camera pans.

---

### User Story 2 - Tissue Filtering & Transfer Functions (Priority: P1)

As a user, I want to adjust the visibility of tissues using **one-click presets** (primary) or **advanced transfer function controls** (secondary), so that I can isolate specific structures like bones or soft tissue.

**Why this priority**: CT data is dense; being able to see *through* skin and muscle to bone or organs is essential for clinical utility.

**Independent Test**: Can be tested by loading a CT and applying different presets, verifying that only the expected tissues are visible.

**Acceptance Scenarios**:

1. **Given** a loaded CT scan, **When** I click the "Bone" preset button, **Then** the system applies a pre-defined transfer function (opacity ramp > 400 HU) instantly.
2. **Given** a loaded CT scan, **When** I click the "Fat" preset button, **Then** the system applies a transfer function highlighting -100 to -50 HU.
3. **Given** the "Advanced" view is open, **When** I manually adjust control points on the histogram, **Then** the 3D rendering updates in real-time.

---

### User Story 3 - Segmentation Overlay & Anatomy Toggles (Priority: P2)

As a user, I want to overlay a segmentation file (from TotalSegmentator) and toggle specific anatomical structures, so that I can focus on specific organs or verify automated analysis.

**Why this priority**: Adds advanced analytical capabilities and leverages AI outputs, distinguishing this from a simple viewer.

**Independent Test**: Can be tested by loading a CT and a corresponding segmentation mask, then toggling checkboxes in the UI.

**Acceptance Scenarios**:

1. **Given** a loaded CT scan, **When** I upload a secondary segmentation file (NIfTI), **Then** it is rendered as a semi-transparent colored overlay aligned with the original CT.
2. **Given** a loaded segmentation, **When** the system parses the file, **Then** a sidebar is populated with a list of detected anatomical structures (e.g., "Heart", "Aorta").
3. **Given** the anatomy sidebar, **When** I uncheck "Ribs", **Then** the rib cage segmentation layer becomes invisible in the 3D view.
4. **Given** the anatomy sidebar, **When** I check "Heart", **Then** the heart segmentation becomes visible again.

### Edge Cases

- **Invalid File Format**: System displays a clear error message if the user attempts to upload unsupported file types (e.g., JPG, PDF).
- **Corrupt/Incomplete Data**: If a DICOM series has missing slices or inconsistent spacing, the system should warn the user and attempt to render the available data or fail gracefully.
- **Hardware Limitations**: If the user's device does not support the necessary 3D graphics standards (WebGL 2.0/WebGPU), the system should display a "Hardware Not Supported" message instead of a blank screen.
- **Large Datasets**: If a volume exceeds available GPU memory, the system should either downsample the data automatically or prevent loading with an explanatory message.
- **Mismatched Segmentation**: If an uploaded segmentation file does not match the dimensions or coordinate space of the loaded CT, the system should warn the user and prevent the overlay (or offer to attempt alignment).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST parse DICOM series (multiple .dcm files) and NIfTI (.nii, .nii.gz) formats.
- **FR-002**: System MUST render volumetric data using **VTK.js** (or compatible medical library). It MUST support **Volume Rendering** for the main CT and **LabelMap/Surface Rendering** for segmentation.
- **FR-003**: System MUST provide Orbit, Zoom, and Pan camera controls.
- **FR-004**: System MUST provide a **Transfer Function** engine. The UI MUST prioritize **Presets** (applying pre-defined curves) and offer a secondary **Advanced Editor** (histogram/control points) for manual tuning.
- **FR-005**: System MUST provide built-in presets for Bones (>400 HU), Fat (-100 to -50 HU), and Soft Tissue.
- **FR-006**: System MUST support loading a secondary volumetric file (Segmentation) in **NIfTI format** and rendering it overlaid on the primary volume (using LabelMap or Surface techniques).
- **FR-007**: System MUST parse segmentation labels (integer values in the mask) and map them to anatomical names (using TotalSegmentator standard lookup or embedded metadata).
- **FR-008**: System MUST generate a **Collapsible Sidebar** list of present anatomical structures with visibility toggles.
- **FR-009**: System MUST update the visibility of segmentation parts in real-time when toggles are changed.
- **FR-010**: The anatomy sidebar MUST include a **Search Input** to filter structures by name.
- **FR-011**: The anatomy sidebar MUST support **Grouping/Categorization** (e.g., "Ribs", "Cardiovascular") to organize the list of ~100+ structures.
- **FR-012**: System MUST be architected to allow registration of new segmentation parsers or analysis tools (Plugin/Module pattern).
- **FR-013**: System MUST be built using **React** and **TypeScript**.
- **FR-014**: System MUST use **Zustand** for state management to minimize re-renders during high-frequency 3D updates.
- **FR-013**: System MUST strictly decouple 3D rendering logic (VTK.js) from React UI components (e.g., via custom hooks or a dedicated rendering service class).
- **FR-014**: System MUST use **itk-wasm** running in **Web Workers** for parsing DICOM and NIfTI files to ensure UI responsiveness and high performance.

### Success Criteria

- **Performance**: 3D interaction (rotation/zoom) maintains >30 FPS (ideally 60 FPS) for a standard 512x512x512 CT volume on a mid-range GPU.
- **Responsiveness**: UI remains responsive during data loading (parsing happens in background/worker).
- **Accuracy**: "Bone" preset must reliably show bone structures without significant noise from soft tissue.
- **Usability**: A user can load a scan and isolate the heart (if segmented) within 3 clicks after loading.

### Key Entities

- **VolumeData**: Represents the 3D grid of scalar values (HU) and physical dimensions (spacing, origin).
- **TransferFunction**: A mapping definition (lookup table or set of control points) for converting scalar values to RGBA.
- **SegmentationMask**: A specific type of VolumeData containing categorical labels (integers) instead of continuous physics values.
- **AnatomyLabel**: A mapping between a segmentation integer value and a human-readable name (e.g., 1 = "Spleen").

## Assumptions

- Users have a device with a WebGL 2.0 or WebGPU capable graphics card.
- Segmentation files are pre-aligned (registered) with the CT scan (same coordinate space).
- TotalSegmentator outputs use a standard label map that we can hardcode or load from a config.
