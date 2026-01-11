# Research: Epicardial Fat Display

**Feature**: 006-epicardial-fat-display  
**Date**: January 9, 2026

## Research Tasks

### 1. Heart Chamber Segmentation Loading

**Question**: How to detect and load TotalSegmentator heartchambers_highres structures?

**Finding**: The heartchambers_highres task outputs 7 individual NIfTI files:
- `myocardium.nii.gz`
- `atrium_left.nii.gz`
- `ventricle_left.nii.gz`
- `atrium_right.nii.gz`
- `ventricle_right.nii.gz`
- `aorta.nii.gz`
- `pulmonary_artery.nii.gz`

**Decision**: Extend `anatomyCategories.ts` with a "Heart Chambers" category containing these structures. The existing `segmentationLoader.ts` already handles NIfTI loading; filter for heart-specific files when detected.

**Rationale**: Reuses existing infrastructure; heart structures map 1:1 with TotalSegmentator naming convention.

---

### 2. Binary Mask Union for Heart Region

**Question**: How to combine multiple heart chamber segmentation masks into a single union mask?

**Finding**: VTK.js does not have built-in binary operations like mask union. Options:
1. **JavaScript loop**: Iterate voxels, set output[i] = 1 if any input mask[i] > 0
2. **itk-wasm**: Could use ITK's binary operations, but adds WASM payload
3. **GPU shader**: Possible but complex for this use case

**Decision**: Use JavaScript typed array operations in a Web Worker. Simple and efficient for one-time computation per segmentation load.

**Rationale**: Avoids additional dependencies; Web Worker maintains UI responsiveness; union operation is O(n) linear scan.

---

### 3. Morphological Dilation for Margin Buffer

**Question**: How to dilate the heart region mask by configurable margin (mm)?

**Finding**: VTK/C++ has `vtkImageDilateErode3D` but this is not available in VTK.js. Options:
1. **Custom 3D dilation kernel**: Implement spherical kernel dilation in JavaScript
2. **itk-wasm morphology**: ITK has `BinaryDilateImageFilter` but requires additional WASM module
3. **Distance field**: Compute distance from mask boundary, threshold at margin

**Decision**: Implement custom 3D spherical dilation in Web Worker. Convert margin (mm) to voxels using image spacing.

**Rationale**: 
- No additional dependencies
- Spherical kernel matches clinical interpretation of "15mm margin"
- Runs in background thread
- Can be optimized with separable 1D passes if needed

**Implementation Notes**:
```typescript
// Convert margin mm to voxel radius per axis
const radiusVoxels = [
  Math.ceil(marginMm / spacing[0]),
  Math.ceil(marginMm / spacing[1]),
  Math.ceil(marginMm / spacing[2])
];
// Iterate output voxels, check if any input voxel within radius is set
```

---

### 4. Fat Volume Rendering with HU Thresholding

**Question**: How to render fat tissue as semi-transparent volume with adjustable HU range?

**Finding**: VTK.js volume rendering uses transfer functions. Current architecture:
- `vtkColorTransferFunction` for color mapping
- `vtkPiecewiseFunction` for opacity mapping
- Presets defined in `src/constants/presets.ts`

**Decision**: Create a dynamic "fat isolation" transfer function that:
1. Sets opacity=0 for all HU values outside threshold range
2. Uses yellow-orange gradient for fat HU range
3. Updates transfer function in real-time when sliders change

**Rationale**: Leverages existing VTK.js volume rendering pipeline; transfer function updates are GPU-efficient.

**Implementation Notes**:
```typescript
const fatColorTF = vtkColorTransferFunction.newInstance();
fatColorTF.addRGBPoint(lowerHU - 1, 0, 0, 0);     // Below range: black (invisible)
fatColorTF.addRGBPoint(lowerHU, 0.9, 0.7, 0.2);   // Fat: yellow-orange
fatColorTF.addRGBPoint(upperHU, 0.95, 0.8, 0.3);  // Fat: slightly brighter
fatColorTF.addRGBPoint(upperHU + 1, 0, 0, 0);     // Above range: black

const fatOpacityTF = vtkPiecewiseFunction.newInstance();
fatOpacityTF.addPoint(lowerHU - 1, 0.0);
fatOpacityTF.addPoint(lowerHU, opacity);          // User-controlled
fatOpacityTF.addPoint(upperHU, opacity);
fatOpacityTF.addPoint(upperHU + 1, 0.0);
```

---

### 5. Constrained Fat Display (Masking Volume)

**Question**: How to limit fat rendering to only the heart region?

**Finding**: Options:
1. **Crop vtkImageData**: Create subset volume containing only heart region bbox
2. **Masked volume**: Create new volume where voxels outside mask are set to air HU
3. **Multi-volume rendering**: Render fat volume with mask as clip plane
4. **Shader modification**: Custom fragment shader with mask texture

**Decision**: Create masked vtkImageData for fat display - copy CT volume, set voxels outside dilated heart mask to -1000 (air HU). This integrates cleanly with existing transfer function approach.

**Rationale**:
- No shader modifications needed
- Works with existing volume rendering pipeline
- Mask computation happens once per load/margin change
- Memory overhead acceptable (one additional volume copy)

---

### 6. GPU Resource Detection for Adaptive Quality

**Question**: How to detect available GPU resources and adapt rendering quality?

**Finding**: WebGL provides limited GPU info. Available APIs:
- `WEBGL_debug_renderer_info`: Returns vendor/renderer strings
- `gl.getParameter(gl.MAX_TEXTURE_SIZE)`: Texture limits
- No direct memory query in WebGL

**Decision**: Use heuristics based on:
1. `MAX_TEXTURE_SIZE` as proxy for GPU capability
2. Frame rate monitoring during rendering
3. User's device memory via `navigator.deviceMemory` (where available)

Start with medium quality; auto-downgrade if frame rate drops below 30fps.

**Rationale**: WebGL limitations require indirect measurement; frame rate feedback is reliable indicator of actual performance.

---

### 7. Boundary Outline Rendering

**Question**: How to render wireframe boundary around heart region constraint?

**Finding**: VTK.js supports:
- `vtkActor` with `actor.getProperty().setRepresentation(1)` for wireframe
- Marching cubes on dilated mask generates boundary surface
- Can set actor color and opacity independently

**Decision**: Generate low-poly mesh from dilated mask using marching cubes with aggressive downsampling, render as wireframe.

**Rationale**: Reuses existing mesh generation; wireframe is GPU-efficient; clear visual indicator of constraint boundary.

---

### 8. Fat Surface Mesh Mode

**Question**: How to render fat as opaque surface (alternative to volume render)?

**Finding**: Same as segmentation workflow - apply marching cubes to thresholded volume.

**Decision**: 
1. Create binary mask from HU-thresholded + heart-constrained volume
2. Run marching cubes (existing `meshGenerator.ts`)
3. Display as opaque actor

**Rationale**: Consistent with existing segmentation surface rendering; user can switch modes.

---

### 9. NIfTI Export for Fat Mask

**Question**: How to export detected fat region as NIfTI file?

**Finding**: Current project uses `@itk-wasm/image-io` for reading NIfTI. The `writeImage` function can write NIfTI format.

**Decision**: Use `writeImage` from itk-wasm to export binary mask with same spatial metadata as original CT.

**Rationale**: Already have itk-wasm dependency; consistent file format with inputs.

---

## Technology Decisions Summary

| Component | Technology | Justification |
|-----------|------------|---------------|
| Tab Component | React + IsolatedViewport pattern | Consistent with existing architecture |
| State Management | Zustand store extension | Single source of truth |
| Fat Volume Rendering | VTK.js vtkVolumeMapper + transfer functions | GPU accelerated, existing pattern |
| Mask Union | JavaScript typed arrays in Web Worker | No new dependencies, non-blocking |
| Dilation | Custom spherical kernel in Web Worker | No new dependencies, controllable |
| Boundary Wireframe | VTK.js marching cubes + wireframe actor | Reuses existing mesh code |
| Export | itk-wasm writeImage | Existing dependency |
| GPU Adaptation | Frame rate monitoring + heuristics | WebGL limitations |

## Alternatives Considered

| Decision | Alternative | Rejected Because |
|----------|------------|------------------|
| Mask dilation | itk-wasm morphology filters | Adds ~2MB WASM payload for single operation |
| Fat constraint | Shader-based clipping | More complex, harder to debug |
| Union operation | GPU compute shader | WebGL 2 compute not widely supported |
| Adaptive quality | User-only selection | Poor UX on varied hardware |
