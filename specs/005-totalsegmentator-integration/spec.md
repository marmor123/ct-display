# Feature Specification: TotalSegmentator Integration

**Feature Branch**: `005-totalsegmentator-integration`  
**Created**: January 7, 2026  
**Status**: Draft  
**Input**: User description: "add in a new tab an integration with the TotalSegmentator model, for now I added a sample output in the segmentations folder and the could get the model output as an input but maybe we can use their public model in the address https://totalsegmentator.com/ (maybe use it as an unofficial api). in the tab we should be able to check the labels we want to see and it will be displayed as a 3d model in the tab (multiple labels can be shown together)"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Load Local Segmentation Files (Priority: P1)

A medical professional has TotalSegmentator output files (NIfTI format) saved locally from a previous segmentation run. They want to load these files into the viewer to visualize specific anatomical structures as 3D models overlaid with the CT volume.

**Why this priority**: This is the core functionality that enables visualization without external dependencies. Sample data already exists in the segmentations folder, making it immediately testable and providing offline capability.

**Independent Test**: Can be fully tested by loading local .nii.gz segmentation files and verifying 3D mesh rendering. Delivers immediate value for users who already have TotalSegmentator output.

**Acceptance Scenarios**:

1. **Given** a CT volume is loaded, **When** user navigates to the Segmentation tab, **Then** the system displays a list of available anatomical structure categories (organs, bones, vessels, etc.)
2. **Given** the Segmentation tab is open, **When** user clicks "Load Segmentations" and selects a folder containing .nii.gz files, **Then** the system parses all segmentation files and populates the structure list
3. **Given** segmentations are loaded, **When** user checks a structure checkbox (e.g., "Liver"), **Then** a 3D surface mesh of that structure appears in the viewport
4. **Given** multiple structures are checked, **When** viewing the 3D viewport, **Then** all selected structures are displayed simultaneously with distinct colors

---

### User Story 2 - Toggle Structure Visibility (Priority: P1)

A radiologist wants to selectively show and hide different anatomical structures to focus on specific regions of interest without losing the context of surrounding anatomy.

**Why this priority**: Essential for usability - users need granular control over what's visible to perform meaningful analysis. Without this, the feature has limited practical value.

**Independent Test**: Can be tested by toggling checkboxes and verifying structures appear/disappear from the 3D viewport in real-time.

**Acceptance Scenarios**:

1. **Given** multiple structures are visible, **When** user unchecks a structure, **Then** that structure immediately disappears from the viewport
2. **Given** a structure is hidden, **When** user checks it again, **Then** the structure reappears in the same position and color
3. **Given** the structure list, **When** user clicks "Select All" for a category, **Then** all structures in that category become visible
4. **Given** structures are selected, **When** user clicks "Clear All", **Then** all structures are hidden from the viewport

---

### User Story 3 - Categorized Structure Organization (Priority: P2)

A user wants to quickly find specific anatomical structures without scrolling through 117+ individual items. The structures should be organized into logical anatomical categories.

**Why this priority**: Improves usability significantly but the feature works without it. Users can still manually search through a flat list.

**Independent Test**: Can be tested by verifying category headers exist, expand/collapse correctly, and contain appropriate structures.

**Acceptance Scenarios**:

1. **Given** the Segmentation tab is open, **When** segmentations are loaded, **Then** structures are organized into categories: Organs, Skeletal System, Cardiovascular, Muscles, Other
2. **Given** a category is displayed, **When** user clicks the category header, **Then** the category expands/collapses to show/hide its contents
3. **Given** a category header, **When** user checks the category checkbox, **Then** all structures within that category are toggled on/off together

---

### User Story 4 - Cloud Segmentation via TotalSegmentator API (Priority: P3)

A user without local TotalSegmentator installation wants to segment their CT scan using the public TotalSegmentator web service and view the results directly in the application.

**Why this priority**: Adds significant value for users without local setup, but depends on external service availability. The feature provides value without this through local file loading. Also involves data privacy considerations.

**Independent Test**: Can be tested by uploading a CT scan to the service and verifying segmentation results are downloaded and displayed.

**Acceptance Scenarios**:

1. **Given** a CT volume is loaded and no segmentations exist, **When** user clicks "Run TotalSegmentator", **Then** the system uploads the CT to totalsegmentator.com
2. **Given** upload is in progress, **When** waiting for results, **Then** a progress indicator shows upload/processing status
3. **Given** processing completes, **When** results are ready, **Then** the system automatically downloads and loads all segmentation files
4. **Given** an error occurs during upload/processing, **When** the error is detected, **Then** a user-friendly error message is displayed with retry option

---

### Edge Cases

- What happens when a segmentation file is corrupted or in an unsupported format?
  - System displays an error message for that specific file and continues loading others
- What happens when segmentation dimensions don't match the loaded CT volume?
  - System warns user of dimension mismatch but attempts to display with spatial alignment based on NIfTI headers
- What happens when user tries to load segmentations without a CT volume loaded?
  - System prompts user to load a CT volume first, or allows standalone segmentation viewing
- What happens when the TotalSegmentator API is unavailable or times out?
  - System shows appropriate error message and suggests using local files instead
- What happens when the user's CT file exceeds the 400MB API limit?
  - System informs user of size limit and suggests local TotalSegmentator installation

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST provide a "Segmentation" tab as the 4th tab in main navigation (after 3D View, Slice Analysis, HU Filtering)
- **FR-002**: System MUST support loading NIfTI (.nii.gz) segmentation files via drag-and-drop (matching existing CT loading pattern)
- **FR-002a**: System SHOULD auto-detect and prompt when a `segmentations/` folder exists alongside the loaded CT file
- **FR-003**: System MUST display segmentation masks as 3D surface meshes using marching cubes or similar algorithm
- **FR-004**: System MUST allow users to toggle visibility of individual anatomical structures
- **FR-005**: System MUST assign distinct colors to different structures for visual differentiation
- **FR-006**: System MUST support rendering multiple structures simultaneously in the same viewport
- **FR-007**: System MUST organize structures into logical anatomical categories (Organs, Skeletal System, Cardiovascular, Muscles, Other)
- **FR-008**: System MUST provide category-level visibility controls (select all/clear all)
- **FR-009**: System MUST preserve structure colors and visibility state during the session
- **FR-010**: System MUST support the standard TotalSegmentator output format (individual .nii.gz files per structure)
- **FR-011**: System MUST provide a mesh quality setting with options: Low (~10k polygons), Medium/Balanced (~50k polygons, default), High (~200k polygons)
- **FR-012**: System SHOULD support uploading CT data to totalsegmentator.com API for cloud-based segmentation
- **FR-013**: System SHOULD display progress feedback during cloud segmentation processing
- **FR-014**: System MUST handle API errors gracefully with user-friendly messages

### Key Entities

- **Segmentation**: A binary mask representing an anatomical structure, stored as NIfTI file with spatial metadata
- **Structure**: A named anatomical entity (e.g., "liver", "heart") with associated segmentation data, color, and visibility state
- **Category**: A logical grouping of related structures (e.g., "Organs" contains liver, spleen, kidneys)
- **Mesh**: A 3D surface representation generated from segmentation volume using isosurface extraction

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Users can load a folder of 100+ segmentation files in under 10 seconds
- **SC-002**: 3D mesh generation for a single structure completes in under 2 seconds
- **SC-003**: Users can toggle structure visibility with immediate visual feedback (under 100ms)
- **SC-004**: All 117 TotalSegmentator output classes are supported and categorized
- **SC-005**: Multiple structures (up to 20 simultaneously) can be rendered without significant performance degradation
- **SC-006**: 90% of users can successfully load and visualize segmentations on first attempt without documentation

## Assumptions

- CT volumes are loaded via drag-and-drop of NIfTI files (existing app pattern)
- Segmentation input comes from either: (a) user-provided TotalSegmentator output, or (b) cloud API fetch
- TotalSegmentator output files follow the standard naming convention (structure_name.nii.gz)
- Segmentation files share the same coordinate system as the corresponding CT volume
- The totalsegmentator.com API accepts anonymous requests without authentication
- Users have sufficient GPU memory to render multiple 3D meshes simultaneously
- Web API upload limit of 400MB is acceptable for most clinical CT scans

## Clarifications

### Session 2026-01-07

- Q: What mesh quality level should the system target for 3D surface rendering? → A: Balanced (~50k polygons) by default, with user-configurable quality setting (Low/Medium/High)
- Q: Should the Segmentation tab replace HU Filtering or be added as a 4th tab? → A: Add as 4th separate tab
- Q: How should segmentation files be loaded? → A: Auto-detect when possible; CT is loaded via drag-and-drop, so segmentations should either be drag-dropped (user provides TotalSegmentator output) or fetched from the public API
- Note: totalsegmentator.com has no formal API - web integration requires programmatic HTTP/WebSocket requests to the Streamlit website (not browser-based due to CORS). P3 priority; local file loading is P1.
