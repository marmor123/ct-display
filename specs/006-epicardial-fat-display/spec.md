# Feature Specification: Epicardial Fat Display

**Feature Branch**: `006-epicardial-fat-display`  
**Created**: January 9, 2026  
**Status**: Draft  
**Input**: User description: "Display epicardial fat with heart segmentation using TotalSegmentator heartchambers_highres output and HU filtering. The end goal is to segment epicardial fat of the heart and if possible segment the fat by heart chambers."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Display Heart Chambers with Epicardial Fat Overlay (Priority: P1)

A cardiologist has a CT scan and TotalSegmentator heartchambers_highres output (myocardium, atrium_left, ventricle_left, atrium_right, ventricle_right, aorta, pulmonary_artery). They want to visualize the heart anatomy alongside the epicardial fat (adipose tissue surrounding the heart) to assess fat distribution patterns that may indicate cardiovascular risk.

**Why this priority**: This is the core visualization capability that enables the primary clinical use case. Without seeing both the heart structure and fat together, no analysis is possible.

**Independent Test**: Can be fully tested by loading a CT scan with heart chamber segmentations and verifying both the 3D heart mesh and fat volume render are visible in the same viewport.

**Acceptance Scenarios**:

1. **Given** a CT volume is loaded with heartchambers_highres segmentations, **When** user enables epicardial fat display, **Then** fat tissue (HU range -190 to -30) is rendered as a semi-transparent volume alongside the heart chamber meshes
2. **Given** heart chambers and fat are displayed, **When** user rotates/zooms the viewport, **Then** both the segmentation meshes and fat volume move together maintaining spatial alignment
3. **Given** the combined view is active, **When** user toggles individual heart chamber visibility, **Then** the chambers appear/disappear while the fat display remains unaffected
4. **Given** the combined view is active, **When** user adjusts the fat HU threshold range, **Then** the fat volume updates in real-time to show more or less adipose tissue

---

### User Story 2 - Adjust Fat Detection Parameters (Priority: P1)

A researcher needs to fine-tune the HU thresholds for fat detection because different CT scanners and protocols may produce slightly different HU values for adipose tissue. They want interactive controls to optimize the fat visualization for their specific dataset.

**Why this priority**: Fat HU values can vary slightly by scanner, patient, and protocol. Without adjustable thresholds, the visualization may miss or incorrectly include tissue, making it clinically unreliable.

**Independent Test**: Can be tested by adjusting HU sliders and observing the fat volume change in real-time. Delivers immediate value for calibrating the display to specific datasets.

**Acceptance Scenarios**:

1. **Given** fat display is active, **When** user adjusts the lower HU threshold, **Then** the fat volume updates to exclude voxels below the new threshold
2. **Given** fat display is active, **When** user adjusts the upper HU threshold, **Then** the fat volume updates to exclude voxels above the new threshold
3. **Given** default HU range (-190 to -30), **When** user clicks "Reset to Default", **Then** thresholds return to standard fat detection values
4. **Given** the HU range controls, **When** user enters values, **Then** the system validates that lower < upper and displays warning for invalid ranges

---

### User Story 3 - Constrain Fat Display to Heart Region (Priority: P2)

A clinician wants to see only the epicardial fat (fat directly surrounding the heart) rather than all adipose tissue in the thoracic cavity. They need the fat visualization to be spatially constrained to the pericardial region.

**Why this priority**: Distinguishing epicardial fat from other thoracic fat (subcutaneous, mediastinal) is essential for clinical relevance. Without spatial constraints, the visualization includes irrelevant adipose tissue.

**Independent Test**: Can be tested by enabling heart region constraint and verifying only fat near the heart boundary is displayed, not fat in other chest areas.

**Acceptance Scenarios**:

1. **Given** heart segmentation is loaded, **When** user enables "Heart Region Only" constraint, **Then** fat display is limited to a region surrounding the heart boundary
2. **Given** heart region constraint is active, **When** user adjusts the margin/buffer distance (e.g., 10mm, 20mm), **Then** the fat display region expands or contracts around the heart
3. **Given** heart region constraint is active, **When** user disables the constraint, **Then** all fat tissue in the scan becomes visible again
4. **Given** no heart segmentation is loaded, **When** user tries to enable heart region constraint, **Then** the system displays a message indicating segmentation is required

---

### User Story 4 - Toggle Between Display Modes (Priority: P2)

A medical professional wants different visualization options: sometimes they need to see fat as a solid surface, other times as a transparent cloud, and sometimes they want to see only the fat outline around the heart.

**Why this priority**: Different clinical contexts benefit from different visualization styles. Solid shows volume accurately; transparent shows internal structure; outline emphasizes boundaries.

**Independent Test**: Can be tested by switching between display modes and observing the visual rendering change while showing the same underlying data.

**Acceptance Scenarios**:

1. **Given** fat display is active, **When** user selects "Volume Render" mode, **Then** fat appears as semi-transparent volumetric cloud with depth
2. **Given** fat display is active, **When** user selects "Surface Mesh" mode, **Then** fat appears as opaque 3D surface generated from the thresholded region
3. **Given** fat display is active, **When** user adjusts opacity slider, **Then** fat transparency changes from fully opaque to fully transparent
4. **Given** any display mode, **When** user selects a yellow-orange color for fat, **Then** the fat rendering uses the selected color (matching clinical convention)

---

### User Story 5 - Export Fat Region for Analysis (Priority: P3)

A researcher wants to export the detected epicardial fat region as a separate file for quantitative analysis, such as calculating fat volume or using it in other analysis software.

**Why this priority**: While display is the immediate goal, export enables downstream analysis and integration with other tools. The feature provides value without this capability.

**Independent Test**: Can be tested by exporting the fat mask and verifying the output file can be loaded in other NIfTI viewers.

**Acceptance Scenarios**:

1. **Given** fat display with current thresholds is active, **When** user clicks "Export Fat Mask", **Then** a binary NIfTI file is generated with 1s for fat voxels and 0s elsewhere
2. **Given** heart region constraint is active, **When** user exports fat mask, **Then** the exported mask only includes fat within the constrained region
3. **Given** export is initiated, **When** export completes, **Then** user can download the file with naming convention indicating source CT and parameters

---

### Edge Cases

- What happens when fat HU range overlaps with other tissue types (e.g., lung)?
  - System relies on heart region constraint to exclude lung tissue; warns user if constraint is disabled
- What happens when heart segmentation doesn't fully encompass the pericardium?
  - System uses configurable margin around segmentation boundary to capture peripheral fat
- What happens when only some heart chamber segmentation files are available?
  - System allows partial loading with a warning message indicating which structures are missing; uses available segmentations for the union boundary
- What happens when no fat tissue is detected within the HU range?
  - System displays informational message and suggests adjusting thresholds
- What happens when user loads a non-cardiac CT scan (e.g., abdomen)?
  - System allows fat display but warns that heart segmentation may be incomplete or absent
- What happens when the CT scan has significant noise or artifacts affecting HU accuracy?
  - System provides visual feedback of selected HU range on histogram; user can manually adjust

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST provide a new "Cardiac Fat Analysis" tab (5th tab after Segmentation) for combined visualization of heart chamber meshes and fat volume
- **FR-002**: System MUST detect and display adipose tissue using HU thresholding with default range -190 to -30 HU
- **FR-003**: System MUST provide interactive controls for adjusting fat HU threshold range (lower and upper bounds)
- **FR-004**: System MUST support real-time updates when HU thresholds are adjusted
- **FR-005**: System MUST maintain spatial alignment between heart segmentation meshes and fat volume rendering
- **FR-006**: System MUST support the TotalSegmentator heartchambers_highres output structures: myocardium, atrium_left, ventricle_left, atrium_right, ventricle_right, aorta, pulmonary_artery (each structure is optional; system uses whatever is available)
- **FR-007**: System MUST provide a toggle to constrain fat display to the heart region (pericardial constraint) using the union of all heart chamber segmentations as the boundary
- **FR-008**: System MUST provide adjustable margin/buffer for heart region constraint (default: 15mm), applied as dilation to the union boundary
- **FR-009**: System MUST provide display mode options: Volume Render (default), Surface Mesh
- **FR-010**: System MUST provide opacity control for fat visualization (0-100%)
- **FR-011**: System MUST use clinically conventional fat coloring (yellow-orange) by default
- **FR-012**: System MUST allow independent visibility control of fat display and heart chamber segmentations
- **FR-013**: System SHOULD provide export functionality to save fat mask as NIfTI file
- **FR-014**: System MUST validate HU threshold inputs (lower must be less than upper)
- **FR-015**: System MUST display appropriate messages when no fat is detected or segmentation is missing
- **FR-016**: System MUST detect available GPU resources at runtime and adaptively adjust rendering quality (mesh detail, volume resolution) to maximize visual quality within hardware limits
- **FR-017**: System MUST gracefully degrade rendering quality if GPU memory is insufficient, with user notification of reduced quality mode
- **FR-018**: System MUST display a boundary outline (wireframe) around the heart region when the constraint is enabled, showing the spatial extent of the pericardial mask
- **FR-019**: System MUST provide an optional toggle to show excluded fat (outside constraint) in gray color, allowing users to visualize what fat is being filtered out

### Key Entities

- **Epicardial Fat Region**: The adipose tissue volume identified by HU thresholding, optionally constrained to the pericardial region around the heart
- **Heart Chamber Segmentation**: 3D mesh representations of heart structures from TotalSegmentator heartchambers_highres task (myocardium, left/right atria, left/right ventricles, aorta, pulmonary artery)
- **HU Threshold Range**: User-configurable bounds for fat detection, with validated lower and upper limits
- **Display Mode**: Rendering style for fat visualization (volume render or surface mesh)
- **Heart Region Constraint**: Spatial mask derived from the union of all heart chamber segmentations (myocardium, atria, ventricles, aorta, pulmonary artery) plus configurable margin dilation, used to limit fat display to pericardial area

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Users can visualize heart chambers and epicardial fat together in under 5 seconds after enabling fat display
- **SC-002**: HU threshold adjustments update the fat visualization in under 500ms (real-time feedback)
- **SC-003**: Users can identify epicardial fat distribution relative to heart chambers within 30 seconds of loading data
- **SC-004**: Heart region constraint reduces visible fat to clinically relevant pericardial area (excludes >90% of non-cardiac thoracic fat)
- **SC-005**: Fat visualization maintains spatial accuracy with <1mm registration error relative to heart segmentation
- **SC-006**: 90% of users can successfully display heart with fat overlay on first attempt without documentation
- **SC-007**: Exported fat masks are valid NIfTI files that load correctly in standard medical imaging viewers

## Assumptions

- Users have pre-generated TotalSegmentator heartchambers_highres output (the system does not run the model itself)
- CT scans are acquired with standard cardiac protocols where fat HU values fall within -190 to -30 range
- The existing Segmentation tab infrastructure from feature 005 is available and functional
- Heart chamber segmentation files follow TotalSegmentator naming conventions (e.g., `myocardium.nii.gz`, `atrium_left.nii.gz`)
- Segmentation and CT volume share the same coordinate system (as per existing architecture)
- System can query GPU capabilities via WebGL APIs to determine available resources
- Fat tissue appears as negative HU values distinct from muscle, blood, and bone
- The pericardium approximately follows the outer boundary of the myocardium segmentation

## Future Considerations (Out of Scope)

The following are documented for future features but are NOT part of this specification:

- **Chamber-specific fat segmentation**: Segmenting epicardial fat by individual heart chamber (left atrium, right ventricle, etc.) using projection algorithms
- **Advanced fat differentiation**: Algorithms to distinguish epicardial fat from paracardial and mediastinal adipose tissue
- **Quantitative measurements**: Automatic calculation of fat volume, thickness, or density metrics
- **Fat-to-muscle ratio analysis**: Comparative analysis between fat and myocardial tissue
- **Longitudinal tracking**: Comparing fat distribution across multiple scans over time

## Clarifications

### Session 2026-01-09

- Q: How should the heart region constraint boundary be defined when creating the spatial mask for epicardial fat? → A: Use the union (combined volume) of all heart chamber segmentations as the boundary, then dilate by the margin
- Q: What should happen if only some (not all) heart chamber segmentation files are available? → A: Allow partial loading with warning; use available segmentations for the union boundary
- Q: Should the fat display feature be integrated into the existing Segmentation tab, or should it have its own dedicated tab? → A: Create a new 5th tab specifically for "Cardiac Fat Analysis"
- Q: What is the maximum acceptable GPU memory budget for the combined heart + fat visualization? → A: Adaptive - detect available GPU resources at runtime; maximize quality within detected limits with graceful degradation
- Q: Should the system provide a visual indicator showing which regions are "epicardial" versus "other" fat when constraint is toggled? → A: Both - show boundary outline around heart region, plus optional toggle to show excluded fat in gray
