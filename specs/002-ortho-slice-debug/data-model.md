# Data Model: 002-ortho-slice-debug

## Viewer Store State (`useViewerStore`)

| Field | Type | Description |
|Ref|Type|Desc|
|---|---|---|
| `viewportMode` | `'3d' \| 'axial' \| 'sagittal' \| 'coronal'` | Controls the current view mode. Default: `'3d'`. |
| `sliceIndex` | `number` | Current slice index along the active axis (for 2D modes). |
| `windowLevel` | `{ width: number, center: number }` | Current Window/Level settings for 2D mode. |
| `maxSlices` | `{ x: number, y: number, z: number }` | Maximum slice indices for each dimension (derived from image data). |

## Viewer Service Interface (`IViewerService`)

Extensions to the existing service interface.

### Methods
- `setViewportMode(mode: ViewportMode): void`
  - Switches the rendering pipeline between Volume (3D) and Slice (2D).
  - Updates the camera and interactor style.
- `setSliceIndex(index: number): void`
  - Updates the `vtkImageReslice` origin/matrix to show the requested slice.
- `setWindowLevel(width: number, center: number): void`
  - Updates the color window/level on the `vtkImageProperty`.

## Debug Logs Model

Internal state for the Debug Panel.

```typescript
interface LogEntry {
  id: string; // uuid
  timestamp: number;
  level: 'info' | 'warn' | 'error' | 'debug';
  message: string;
  source?: string; // e.g., 'React', 'VTK', 'System'
}
```
