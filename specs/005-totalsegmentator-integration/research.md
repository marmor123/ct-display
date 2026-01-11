# VTK.js Marching Cubes Mesh Generation Research

## Overview

This document covers best practices for using VTK.js to convert NIfTI binary segmentation masks into 3D surface meshes using the Marching Cubes algorithm, with support for multiple simultaneous meshes and configurable quality settings.

---

## 1. VTK.js Marching Cubes API

### Primary Class: `vtkImageMarchingCubes`

**Import:**
```typescript
import vtkImageMarchingCubes from '@kitware/vtk.js/Filters/General/ImageMarchingCubes';
`

**Factory Method:**
```typescript
const marchingCubes = vtkImageMarchingCubes.newInstance({
  contourValue: 0.5,      // Isocontour threshold value
  computeNormals: true,   // Enable smooth shading (recommended)
  mergePoints: true,      // Create watertight surfaces (recommended)
});
`

### Key API Methods

| Method | Description |
|--------|-------------|
| `setContourValue(value: number)` | Set the isocontour threshold (use 0.5 for binary masks) |
| `setComputeNormals(enable: boolean)` | Enable/disable normal computation for smooth shading |
| `setMergePoints(enable: boolean)` | Enable/disable point merging for watertight surfaces |
| `setInputData(imageData)` | Set input vtkImageData directly |
| `setInputConnection(port)` | Connect to pipeline output port |
| `getOutputPort()` | Get output port for pipeline connection |
| `getOutputData()` | Get the resulting vtkPolyData mesh |

### Output Format
- Returns `vtkPolyData` containing:
  - Points (Float32Array)
  - Polys (triangle indices as Uint32Array)
  - Normals (if `computeNormals: true`)

---

## 2. Input Requirements

### Required Input: `vtkImageData`

The marching cubes filter requires a `vtkImageData` object with scalar values.

**Creating vtkImageData from NIfTI data:**

```typescript
import vtkImageData from '@kitware/vtk.js/Common/DataModel/ImageData';
import vtkDataArray from '@kitware/vtk.js/Common/Core/DataArray';

// Create vtkImageData from segmentation mask
function createImageDataFromSegmentation(
  data: Uint8Array | Int8Array,
  dimensions: [number, number, number],
  spacing: [number, number, number],
  origin: [number, number, number]
): vtkImageData {
  const imageData = vtkImageData.newInstance();
  
  // Set geometry
  imageData.setOrigin(origin[0], origin[1], origin[2]);
  imageData.setSpacing(spacing[0], spacing[1], spacing[2]);
  imageData.setExtent(
    0, dimensions[0] - 1,
    0, dimensions[1] - 1,
    0, dimensions[2] - 1
  );
  
  // Create scalar array
  const scalars = vtkDataArray.newInstance({
    name: 'Scalars',
    values: data,
    numberOfComponents: 1,
  });
  
  imageData.getPointData().setScalars(scalars);
  
  return imageData;
}
`

### Important Notes

1. **Array Length**: Must match `dimensions[0] * dimensions[1] * dimensions[2]`
2. **Data Order**: VTK expects data in column-major (Fortran) order: X varies fastest, then Y, then Z
3. **Binary Masks**: For segmentation masks (0/1 values), use `contourValue: 0.5`
4. **Multi-label Masks**: Extract each label separately before processing

### Converting ITK Images to VTK

```typescript
import { vtkITKHelper } from '@kitware/vtk.js/Common/DataModel/ITKHelper';

// Convert ITK image to VTK ImageData
const vtkImage = vtkITKHelper.convertItkToVtkImage(itkImage);
`

---

## 3. Polygon Reduction / Mesh Decimation

### Available VTK.js Filters

VTK.js provides limited decimation compared to VTK C++. The main option is:

#### `vtkWindowedSincPolyDataFilter` (Mesh Smoothing)

**Import:**
```typescript
import vtkWindowedSincPolyDataFilter from '@kitware/vtk.js/Filters/General/WindowedSincPolyDataFilter';
`

**Usage:**
```typescript
const smoother = vtkWindowedSincPolyDataFilter.newInstance({
  numberOfIterations: 15,     // More iterations = smoother
  passBand: 0.001,           // Lower = more smoothing
  nonManifoldSmoothing: false,
  featureEdgeSmoothing: false,
  boundarySmoothing: false,
  normalizeCoordinates: true, // Recommended for numerical stability
});

smoother.setInputConnection(marchingCubes.getOutputPort());
mapper.setInputConnection(smoother.getOutputPort());
`

### Alternative Strategies for Polygon Count Control

Since VTK.js lacks native decimation filters like `vtkQuadricDecimation`, use these approaches:

#### Strategy 1: Input Resolution Downsampling

```typescript
function downsampleSegmentation(
  data: Uint8Array,
  dims: [number, number, number],
  factor: number
): { data: Uint8Array; dims: [number, number, number] } {
  const newDims: [number, number, number] = [
    Math.ceil(dims[0] / factor),
    Math.ceil(dims[1] / factor),
    Math.ceil(dims[2] / factor),
  ];
  
  const newData = new Uint8Array(newDims[0] * newDims[1] * newDims[2]);
  
  for (let z = 0; z < newDims[2]; z++) {
    for (let y = 0; y < newDims[1]; y++) {
      for (let x = 0; x < newDims[0]; x++) {
        const srcX = Math.min(x * factor, dims[0] - 1);
        const srcY = Math.min(y * factor, dims[1] - 1);
        const srcZ = Math.min(z * factor, dims[2] - 1);
        const srcIdx = srcZ * dims[0] * dims[1] + srcY * dims[0] + srcX;
        const dstIdx = z * newDims[0] * newDims[1] + y * newDims[0] + x;
        newData[dstIdx] = data[srcIdx];
      }
    }
  }
  
  return { data: newData, dims: newDims };
}
`

#### Strategy 2: Quality Presets via Downsampling

```typescript
interface QualityPreset {
  name: string;
  downsampleFactor: number;
  targetPolygons: string;
  smoothingIterations: number;
}

const QUALITY_PRESETS: Record<string, QualityPreset> = {
  low: {
    name: 'Low',
    downsampleFactor: 4,
    targetPolygons: '~10k',
    smoothingIterations: 20,
  },
  medium: {
    name: 'Medium',
    downsampleFactor: 2,
    targetPolygons: '~50k',
    smoothingIterations: 10,
  },
  high: {
    name: 'High',
    downsampleFactor: 1,
    targetPolygons: '~200k',
    smoothingIterations: 5,
  },
};
`

#### Strategy 3: Server-Side Decimation (Recommended for Production)

For precise polygon count control, consider:
- Pre-processing with Python VTK (`vtkQuadricDecimation`)
- Pre-computing mesh files at different quality levels
- Using ITK-Wasm for WebAssembly-based processing

---

## 4. Performance Considerations

### Web Worker Usage

**Challenge**: VTK.js rendering requires WebGL context (main thread only).

**Solution**: Offload mesh generation to Web Worker, transfer back for rendering.

```typescript
// meshWorker.ts
import vtkImageData from '@kitware/vtk.js/Common/DataModel/ImageData';
import vtkDataArray from '@kitware/vtk.js/Common/Core/DataArray';
import vtkImageMarchingCubes from '@kitware/vtk.js/Filters/General/ImageMarchingCubes';

self.onmessage = (event) => {
  const { segmentationData, dimensions, spacing, origin, contourValue } = event.data;
  
  // Create image data
  const imageData = vtkImageData.newInstance();
  imageData.setOrigin(...origin);
  imageData.setSpacing(...spacing);
  imageData.setExtent(0, dimensions[0]-1, 0, dimensions[1]-1, 0, dimensions[2]-1);
  
  const scalars = vtkDataArray.newInstance({
    name: 'Scalars',
    values: new Uint8Array(segmentationData),
  });
  imageData.getPointData().setScalars(scalars);
  
  // Generate mesh
  const marchingCubes = vtkImageMarchingCubes.newInstance({
    contourValue,
    computeNormals: true,
    mergePoints: true,
  });
  marchingCubes.setInputData(imageData);
  
  const polyData = marchingCubes.getOutputData();
  
  // Extract transferable arrays
  const points = polyData.getPoints().getData();
  const polys = polyData.getPolys().getData();
  const normals = polyData.getPointData().getNormals()?.getData();
  
  self.postMessage({
    points: points.buffer,
    polys: polys.buffer,
    normals: normals?.buffer,
  }, [points.buffer, polys.buffer, normals?.buffer].filter(Boolean));
};
`

### Memory Management

```typescript
// Dispose of VTK objects when no longer needed
function disposeMesh(actor: vtkActor, mapper: vtkMapper, polyData: vtkPolyData) {
  actor.delete();
  mapper.delete();
  polyData.delete();
}

// Clear large arrays
function clearSegmentationData(imageData: vtkImageData) {
  const scalars = imageData.getPointData().getScalars();
  scalars?.setData(new Uint8Array(0));
  imageData.delete();
}
`

### Performance Tips

1. **Batch Processing**: Generate meshes for all segments before rendering
2. **LOD (Level of Detail)**: Use lower quality for distant/small segments
3. **Frustum Culling**: Hide segments outside camera view
4. **Instancing**: For repeated structures, use instanced rendering
5. **Progressive Loading**: Load low-quality first, upgrade in background

---

## 5. Complete Code Pattern

### Full Workflow Example

```typescript
import '@kitware/vtk.js/Rendering/Profiles/Geometry';

import vtkActor from '@kitware/vtk.js/Rendering/Core/Actor';
import vtkMapper from '@kitware/vtk.js/Rendering/Core/Mapper';
import vtkImageData from '@kitware/vtk.js/Common/DataModel/ImageData';
import vtkDataArray from '@kitware/vtk.js/Common/Core/DataArray';
import vtkImageMarchingCubes from '@kitware/vtk.js/Filters/General/ImageMarchingCubes';
import vtkWindowedSincPolyDataFilter from '@kitware/vtk.js/Filters/General/WindowedSincPolyDataFilter';

interface SegmentationMesh {
  actor: vtkActor;
  mapper: vtkMapper;
  polyData: vtkPolyData;
  visible: boolean;
  color: [number, number, number];
  opacity: number;
}

interface GenerateMeshOptions {
  contourValue?: number;
  computeNormals?: boolean;
  mergePoints?: boolean;
  smoothingIterations?: number;
  color?: [number, number, number];
  opacity?: number;
}

/**
 * Generate a 3D mesh from a binary segmentation mask
 */
function generateMeshFromSegmentation(
  segmentationData: Uint8Array,
  dimensions: [number, number, number],
  spacing: [number, number, number],
  origin: [number, number, number],
  options: GenerateMeshOptions = {}
): SegmentationMesh {
  const {
    contourValue = 0.5,
    computeNormals = true,
    mergePoints = true,
    smoothingIterations = 10,
    color = [1, 0, 0],
    opacity = 1.0,
  } = options;

  // 1. Create vtkImageData
  const imageData = vtkImageData.newInstance();
  imageData.setOrigin(...origin);
  imageData.setSpacing(...spacing);
  imageData.setExtent(
    0, dimensions[0] - 1,
    0, dimensions[1] - 1,
    0, dimensions[2] - 1
  );

  const scalars = vtkDataArray.newInstance({
    name: 'Scalars',
    values: segmentationData,
    numberOfComponents: 1,
  });
  imageData.getPointData().setScalars(scalars);

  // 2. Apply Marching Cubes
  const marchingCubes = vtkImageMarchingCubes.newInstance({
    contourValue,
    computeNormals,
    mergePoints,
  });
  marchingCubes.setInputData(imageData);

  // 3. Apply smoothing (optional)
  let outputPort = marchingCubes.getOutputPort();
  
  if (smoothingIterations > 0) {
    const smoother = vtkWindowedSincPolyDataFilter.newInstance({
      numberOfIterations: smoothingIterations,
      passBand: 0.1,
      normalizeCoordinates: true,
    });
    smoother.setInputConnection(marchingCubes.getOutputPort());
    outputPort = smoother.getOutputPort();
  }

  // 4. Create rendering pipeline
  const mapper = vtkMapper.newInstance();
  mapper.setInputConnection(outputPort);

  const actor = vtkActor.newInstance();
  actor.setMapper(mapper);
  actor.getProperty().setColor(...color);
  actor.getProperty().setOpacity(opacity);

  // Get the final polyData
  const polyData = outputPort.getData ? outputPort : marchingCubes.getOutputData();

  return {
    actor,
    mapper,
    polyData,
    visible: true,
    color,
    opacity,
  };
}

/**
 * Manage multiple segmentation meshes
 */
class SegmentationMeshManager {
  private meshes: Map<string, SegmentationMesh> = new Map();
  private renderer: vtkRenderer;

  constructor(renderer: vtkRenderer) {
    this.renderer = renderer;
  }

  addMesh(id: string, mesh: SegmentationMesh): void {
    this.meshes.set(id, mesh);
    this.renderer.addActor(mesh.actor);
  }

  removeMesh(id: string): void {
    const mesh = this.meshes.get(id);
    if (mesh) {
      this.renderer.removeActor(mesh.actor);
      mesh.actor.delete();
      mesh.mapper.delete();
      this.meshes.delete(id);
    }
  }

  setVisibility(id: string, visible: boolean): void {
    const mesh = this.meshes.get(id);
    if (mesh) {
      mesh.actor.setVisibility(visible);
      mesh.visible = visible;
    }
  }

  setColor(id: string, color: [number, number, number]): void {
    const mesh = this.meshes.get(id);
    if (mesh) {
      mesh.actor.getProperty().setColor(...color);
      mesh.color = color;
    }
  }

  setOpacity(id: string, opacity: number): void {
    const mesh = this.meshes.get(id);
    if (mesh) {
      mesh.actor.getProperty().setOpacity(opacity);
      mesh.opacity = opacity;
    }
  }

  getMesh(id: string): SegmentationMesh | undefined {
    return this.meshes.get(id);
  }

  getAllMeshes(): Map<string, SegmentationMesh> {
    return this.meshes;
  }

  dispose(): void {
    for (const [id] of this.meshes) {
      this.removeMesh(id);
    }
  }
}

// Example usage
async function loadAndRenderSegmentations(
  renderer: vtkRenderer,
  renderWindow: vtkRenderWindow
) {
  const meshManager = new SegmentationMeshManager(renderer);

  // Example: Load liver segmentation
  const liverData = await loadNiftiSegmentation('liver.nii.gz');
  const liverMesh = generateMeshFromSegmentation(
    liverData.data,
    liverData.dimensions,
    liverData.spacing,
    liverData.origin,
    {
      color: [0.8, 0.2, 0.2], // Red
      opacity: 0.8,
      smoothingIterations: 15,
    }
  );
  meshManager.addMesh('liver', liverMesh);

  // Example: Load kidney segmentation
  const kidneyData = await loadNiftiSegmentation('kidney.nii.gz');
  const kidneyMesh = generateMeshFromSegmentation(
    kidneyData.data,
    kidneyData.dimensions,
    kidneyData.spacing,
    kidneyData.origin,
    {
      color: [0.2, 0.6, 0.8], // Blue
      opacity: 0.8,
      smoothingIterations: 15,
    }
  );
  meshManager.addMesh('kidney', kidneyMesh);

  // Render
  renderer.resetCamera();
  renderWindow.render();

  // Toggle visibility example
  meshManager.setVisibility('liver', false);
  renderWindow.render();

  return meshManager;
}
`

---

## 6. Related VTK.js Classes

| Class | Purpose |
|-------|---------|
| `vtkImageData` | Container for volumetric data |
| `vtkDataArray` | Typed array wrapper for VTK |
| `vtkPolyData` | Surface mesh container |
| `vtkActor` | Renderable object |
| `vtkMapper` | Maps data to graphics |
| `vtkProperty` | Surface appearance (color, opacity) |
| `vtkWindowedSincPolyDataFilter` | Mesh smoothing |
| `vtkAppendPolyData` | Merge multiple meshes |
| `vtkOutlineFilter` | Create bounding box outline |

---

## 7. References

- [VTK.js ImageMarchingCubes API](https://kitware.github.io/vtk-js/api/Filters_General_ImageMarchingCubes.html)
- [VTK.js Examples - VolumeContour](https://kitware.github.io/vtk-js/examples/VolumeContour.html)
- [VTK.js WindowedSincPolyDataFilter](https://kitware.github.io/vtk-js/api/Filters_General_WindowedSincPolyDataFilter.html)
- [VTK.js GitHub Repository](https://github.com/Kitware/vtk-js)
- [ITK-Wasm for NIfTI loading](https://wasm.itk.org/)

---

## 8. Implementation Recommendations

### For Your CT Viewer Project

1. **Use ITK-Wasm** for NIfTI loading (you already have this)
2. **Extract individual labels** from multi-label segmentation masks
3. **Implement quality presets** via downsampling (not VTK decimation)
4. **Consider Web Workers** for mesh generation of large volumes
5. **Cache generated meshes** to avoid regeneration
6. **Use vtkAppendPolyData** if you need to combine meshes

### Quality Settings Implementation

```typescript
type QualityLevel = 'low' | 'medium' | 'high';

function getMeshQualitySettings(quality: QualityLevel) {
  const settings = {
    low: { downsample: 4, smoothing: 20, normals: false },
    medium: { downsample: 2, smoothing: 10, normals: true },
    high: { downsample: 1, smoothing: 5, normals: true },
  };
  return settings[quality];
}
`

---

## 8. TotalSegmentator.com Web Integration Research

### Overview

This section documents how to programmatically interact with [totalsegmentator.com](https://totalsegmentator.com) to upload CT data and download segmentation results. **Important: There is NO official API** - any integration must mimic the website's form submission behavior.

### 8.1 Website Architecture

The TotalSegmentator website is built with **Streamlit**, a Python web framework. Key findings:

| Component | Details |
|-----------|---------|
| **Frontend** | Streamlit-generated React application |
| **Backend** | `backend.totalsegmentator.com` (Streamlit server) |
| **Upload Mechanism** | Streamlit's `st.file_uploader` component |
| **Communication** | WebSocket + HTTP POST |

### 8.2 Upload Constraints

| Constraint | Value |
|------------|-------|
| Maximum file size | 400 MB |
| Accepted formats | `.nii.gz` (NIfTI), `.zip` (DICOM folder) |
| Single upload | Only one CT/MR dataset per submission |
| Anonymization | User must ensure data is anonymized |

### 8.3 Available Segmentation Tasks

Based on the website interface and GitHub documentation:

**Open Tasks (freely available):**
| Task ID | Description | Classes |
|---------|-------------|---------|
| `total` | Default comprehensive segmentation | 117 anatomical structures |
| `lung_vessels` | Lung vasculature | lung_vessels, lung_trachea_bronchia |
| `body` | Body regions | body, body_trunc, body_extremities, skin |
| `cerebral_bleed` | Intracerebral hemorrhage | intracerebral_hemorrhage |
| `hip_implant` | Hip implant detection | hip_implant |
| `coronary_arteries` | Coronary arteries | coronary_arteries |
| `pleural_pericard_effusion` | Fluid detection | pleural_effusion, pericardial_effusion |

**Licensed Tasks (require academic license):**
| Task ID | Description |
|---------|-------------|
| `heartchambers_highres` | High-resolution heart chambers |
| `appendicular_bones` | Detailed bone segmentation |
| `tissue_types` | Subcutaneous fat, muscle, torso fat |
| `face` | Face region |

**Website Options:**
- Enable fast processing (uses `--fast` flag, lower resolution)
- Calculate statistics (volume and intensity)

### 8.4 Streamlit Upload Protocol

Streamlit uses a specific protocol for file uploads:

**Endpoint Pattern:**
```
POST /_stcore/upload_file
```

**For TotalSegmentator specifically:**
```
POST https://totalsegmentator.com/_stcore/upload_file
```

**Request Format:**
- Content-Type: `multipart/form-data`
- Includes session-specific tokens managed by Streamlit
- WebSocket connection maintains state

**Streamlit Internal Headers (likely required):**
```typescript
// These are session-specific and change per connection
interface StreamlitUploadHeaders {
  'X-Streamlit-User': string;        // Session identifier
  'X-XSRF-Token': string;            // CSRF protection token
  'Cookie': string;                   // Session cookies
}
```

### 8.5 Response Handling

Based on Streamlit architecture:

1. **Upload Phase**: File uploaded via POST, server stores temporarily
2. **Processing Phase**: Server runs TotalSegmentator Python API
3. **Result Phase**: Download link provided in UI

**Expected response pattern:**
```typescript
interface UploadResponse {
  fileId: string;           // Temporary file identifier
  status: 'uploaded' | 'processing' | 'complete' | 'error';
}
```

The actual result retrieval likely involves:
- WebSocket message when processing completes
- Download URL generated server-side
- Direct file download (NIfTI segmentation mask)

### 8.6 CORS Considerations

**CRITICAL: Browser fetch() will NOT work directly**

| Issue | Details |
|-------|---------|
| **CORS Policy** | `totalsegmentator.com` does not expose CORS headers for cross-origin requests |
| **XSRF Protection** | Streamlit requires XSRF tokens from same-origin context |
| **WebSocket State** | Session state managed via WebSocket, not accessible cross-origin |

**Required Solution: Proxy Server**

```typescript
// Browser cannot do this directly:
// fetch('https://totalsegmentator.com/_stcore/upload_file', ...)

// Must use a backend proxy:
// fetch('/api/proxy/totalsegmentator', ...)
```

### 8.7 Reverse Engineering Requirements

To implement browser-based integration, you need to capture:

**From Browser DevTools (Network tab):**

1. **Initial Page Load**
   - WebSocket URL: `wss://totalsegmentator.com/_stcore/stream`
   - Session initialization message format
   - XSRF token cookie

2. **File Upload Request**
   - Exact form field names
   - Widget ID parameter
   - Session ID parameter

3. **Processing Trigger**
   - Button click WebSocket message format
   - State update messages

4. **Result Download**
   - Download URL pattern
   - Authentication requirements

**Example DevTools Capture Session:**
```typescript
// Open DevTools > Network > Filter: Fetch/XHR
// 1. Load totalsegmentator.com
// 2. Select a file
// 3. Click "Process data"
// 4. Wait for completion
// 5. Export HAR file for analysis
```

### 8.8 Proxy Server Architecture

**Recommended approach for web integration:**

```
+------------------+     +-------------------+     +----------------------+
|  Browser App     |---->|  Proxy Server     |---->| totalsegmentator.com |
|  (Your App)      |<----|  (Your Backend)   |<----| (Streamlit)          |
+------------------+     +-------------------+     +----------------------+
```

**Proxy Server Responsibilities:**
1. Establish WebSocket connection to Streamlit
2. Manage session state and tokens
3. Forward file uploads with proper headers
4. Poll/wait for processing completion
5. Download and forward results

### 8.9 TypeScript Implementation Pattern

**This code is a conceptual pattern - actual implementation requires reverse-engineering the exact Streamlit protocol.**

```typescript
// =============================================================================
// IMPORTANT: This is a CONCEPTUAL pattern for a PROXY SERVER (Node.js/Deno)
// This will NOT work in a browser due to CORS restrictions
// Actual field names and protocols must be captured from browser DevTools
// =============================================================================

interface TotalSegmentatorOptions {
  task?: 'total' | 'lung_vessels' | 'body' | 'cerebral_bleed';
  fast?: boolean;
  calculateStats?: boolean;
}

interface SegmentationResult {
  success: boolean;
  segmentationUrl?: string;
  statsUrl?: string;
  error?: string;
}

/**
 * Proxy server implementation for TotalSegmentator integration
 * This must run on a server, not in the browser
 */
class TotalSegmentatorProxy {
  private baseUrl = 'https://totalsegmentator.com';
  private sessionId: string | null = null;
  private xsrfToken: string | null = null;
  
  /**
   * Initialize session by loading the main page
   * Must capture session cookies and XSRF token
   */
  async initSession(): Promise<void> {
    // Step 1: Load main page to get session cookies
    const response = await fetch(this.baseUrl, {
      method: 'GET',
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; research-tool)',
      },
    });
    
    // Extract cookies from response
    const cookies = response.headers.get('set-cookie');
    // Parse and store session ID, XSRF token
    // Actual parsing depends on Streamlit version
    
    console.log('Session initialized');
  }
  
  /**
   * Upload file to TotalSegmentator
   * @param file - NIfTI or DICOM zip file buffer
   * @param filename - Original filename
   * @param options - Segmentation options
   */
  async uploadAndProcess(
    file: ArrayBuffer,
    filename: string,
    options: TotalSegmentatorOptions = {}
  ): Promise<SegmentationResult> {
    // Ensure session is initialized
    if (!this.sessionId) {
      await this.initSession();
    }
    
    // Step 1: Upload file
    // The actual endpoint and form fields must be captured from DevTools
    const formData = new FormData();
    
    // These field names are HYPOTHETICAL - must be verified:
    formData.append('file', new Blob([file]), filename);
    // Streamlit likely requires widget ID and session parameters
    // formData.append('widget_id', 'file_uploader_xxx');
    // formData.append('session_id', this.sessionId);
    
    const uploadResponse = await fetch(this.baseUrl + '/_stcore/upload_file', {
      method: 'POST',
      body: formData,
      headers: {
        // 'X-XSRF-Token': this.xsrfToken,
        // 'Cookie': 'session=' + this.sessionId,
      },
    });
    
    if (!uploadResponse.ok) {
      return {
        success: false,
        error: 'Upload failed: ' + uploadResponse.status,
      };
    }
    
    // Step 2: Trigger processing
    // This likely happens via WebSocket message, not HTTP
    // Would need to send a message like:
    // { type: 'buttonClick', widgetId: 'process_button' }
    
    // Step 3: Poll for completion
    // Monitor WebSocket for completion message or poll status endpoint
    
    // Step 4: Get download URL
    // Extract from completion message
    
    // Placeholder return
    return {
      success: false,
      error: 'Implementation requires reverse-engineering Streamlit protocol',
    };
  }
}

// =============================================================================
// Browser-side code (calls your proxy server)
// =============================================================================

interface ProxyUploadRequest {
  file: File;
  options?: TotalSegmentatorOptions;
}

/**
 * Browser-side function to upload via your proxy server
 */
async function uploadToTotalSegmentator(
  proxyEndpoint: string,
  request: ProxyUploadRequest
): Promise<SegmentationResult> {
  const formData = new FormData();
  formData.append('file', request.file);
  formData.append('options', JSON.stringify(request.options ?? {}));
  
  const response = await fetch(proxyEndpoint, {
    method: 'POST',
    body: formData,
  });
  
  if (!response.ok) {
    throw new Error('Proxy request failed: ' + response.status);
  }
  
  return response.json();
}

// Usage in your React app:
// const result = await uploadToTotalSegmentator('/api/totalsegmentator', { file: niftiFile });
```

### 8.10 Rate Limiting and Ethical Considerations

| Consideration | Recommendation |
|---------------|----------------|
| **Rate Limiting** | Unknown official limits; assume conservative (1 req/min) |
| **Terms of Service** | Data may be used to improve models; may be included in public training data releases |
| **Attribution** | Must cite Radiology AI paper for research use |
| **Commercial Use** | Some model outputs (appendicular_bones, tissue_types, heartchambers_highres, face) may NOT be used commercially |
| **Load** | Service is provided freely; excessive use may impact availability for others |

**Citation (required for research):**
```bibtex
@article{wasserthal2023totalsegmentator,
  title={TotalSegmentator: Robust Segmentation of 104 Anatomic Structures in CT Images},
  author={Wasserthal, Jakob and Breit, Hanns-Christian and Meyer, Manfred T and others},
  journal={Radiology: Artificial Intelligence},
  year={2023},
  doi={10.1148/ryai.230024}
}
```

### 8.11 Alternative Approaches

Given the complexity of reverse-engineering Streamlit, consider these alternatives:

#### Option A: Local TotalSegmentator (Recommended)

```bash
pip install TotalSegmentator
TotalSegmentator -i ct.nii.gz -o segmentations/
```

**Pros:**
- Full control, no network dependency
- Faster for batch processing
- No CORS issues

**Cons:**
- Requires GPU for reasonable speed
- ~2GB+ model download
- Python environment required

#### Option B: Docker Container

```bash
docker run --gpus 'device=0' -v /data:/tmp wasserth/totalsegmentator:2.11.0 \
  TotalSegmentator -i /tmp/ct.nii.gz -o /tmp/segmentations
```

#### Option C: Headless Browser Automation

Use Puppeteer/Playwright to automate the actual website:

```typescript
import { chromium } from 'playwright';

async function processViaHeadlessBrowser(filePath: string) {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  
  await page.goto('https://totalsegmentator.com');
  
  // Upload file
  await page.setInputFiles('input[type="file"]', filePath);
  
  // Click process button
  await page.click('button:has-text("Process data")');
  
  // Wait for download link
  await page.waitForSelector('a[download]', { timeout: 300000 });
  
  // Get download URL
  const downloadUrl = await page.$eval('a[download]', el => el.href);

  await browser.close();
  return downloadUrl;
}
```

**Pros:**
- Works with actual website
- No reverse-engineering needed

**Cons:**
- Slow, resource-intensive
- Fragile (UI changes break automation)
- Requires browser installation

### 8.12 Summary and Recommendations

**For this project (ct-display), the recommended approach is:**

1. **Phase 1 (MVP)**: Pre-compute segmentations offline using TotalSegmentator CLI
2. **Phase 2**: If online integration is needed, implement a backend proxy server
3. **Phase 3**: Consider self-hosting TotalSegmentator for full control

**What would need to be reverse-engineered (if proceeding with web integration):**

| Component | How to Capture |
|-----------|----------------|
| WebSocket protocol | DevTools > Network > WS filter |
| Upload form fields | DevTools > Network > inspect upload request |
| XSRF token handling | DevTools > Application > Cookies |
| Processing trigger message | DevTools > Network > WS messages |
| Download URL pattern | DevTools > Network > after processing completes |

**Estimated effort for full browser integration: 2-3 days of reverse-engineering + testing**


