# Quickstart: TotalSegmentator Integration

**Feature**: 005-totalsegmentator-integration

## How to Add a New Anatomical Structure

### 1. Add Structure Definition

Edit `src/constants/anatomyCategories.ts`:

```typescript
export const STRUCTURE_CATALOG: StructureDefinition[] = [
  // ... existing structures ...
  
  // Add your new structure:
  {
    id: 'my_new_structure',           // Must match filename without .nii.gz
    name: 'My New Structure',         // Display name in UI
    categoryId: 'organs',             // One of: organs, skeletal, cardiovascular, muscles, other
    defaultColor: [0.8, 0.2, 0.3],    // RGB, 0-1 range
  },
];
```

### 2. Add to Category (if new category)

```typescript
export const CATEGORIES: Category[] = [
  // ... existing categories ...
  
  {
    id: 'my_category',
    name: 'My Category',
    expanded: false,
    structureIds: ['my_new_structure'],
    baseColor: [180, 60, 50], // HSL
  },
];
```

### 3. Test Loading

1. Place `my_new_structure.nii.gz` in the segmentations folder
2. Start app: `npm run dev`
3. Drag CT volume to load
4. Navigate to Segmentation tab
5. Drag segmentation files or click "Load Segmentations"
6. Check structure appears in correct category with assigned color

---

## How to Add a New Tab (Pattern Reference)

### 1. Create Tab Component

Create `src/app/tabs/MyNewTab.tsx`:

```typescript
import { IsolatedViewport } from '@/components/viewer/IsolatedViewport';
import { useViewerStore } from '@/store/viewerStore';

export function MyNewTab() {
  const isActive = useViewerStore(s => s.activeTab === 'view-mynewtab');
  
  if (!isActive) return null;
  
  return (
    <div className="absolute inset-0">
      <IsolatedViewport tabId="view-mynewtab" />
      {/* Add tab-specific controls here */}
    </div>
  );
}
```

### 2. Register Tab ID

Update `src/store/viewerStore.ts`:

```typescript
export type TabId = 'view-3d' | 'view-slice' | 'view-hu' | 'view-segmentation' | 'view-mynewtab';

viewStates: {
  // ... existing states ...
  'view-mynewtab': createDefaultTabState('3d'),
},
```

### 3. Add to Navigation

Update `src/app/layouts/MainLayout.tsx`:

```typescript
const TABS: {id: TabId, label: string}[] = [
  { id: 'view-3d', label: '3D View' },
  { id: 'view-slice', label: 'Slice Analysis' },
  { id: 'view-hu', label: 'HU Filtering' },
  { id: 'view-segmentation', label: 'Segmentation' },  // <-- This feature
  { id: 'view-mynewtab', label: 'My New Tab' },        // <-- Your new tab
];
```

### 4. Render in App.tsx

```typescript
<IsolatedViewport tabId="view-mynewtab" />
```

---

## How to Generate a Mesh Programmatically

```typescript
import { generateMesh } from '@/services/segmentation/meshGenerator';
import { loadSingleFile } from '@/services/segmentation/segmentationLoader';

// Load a segmentation file
const file = files[0]; // File object from drag-drop
const { id, vtkImage } = await loadSingleFile(file);

// Generate mesh with medium quality
const meshData = await generateMesh(vtkImage, 'medium');

// Add to renderer
renderer.addActor(meshData.actor);
renderer.render();

// Toggle visibility
meshData.actor.setVisibility(false);
renderer.render();

// Cleanup when done
meshData.actor.delete();
meshData.mapper.delete();
meshData.polyData.delete();
```

---

## Common Tasks

| Task | File(s) to Edit |
|------|-----------------|
| Change default mesh quality | `src/store/viewerStore.ts` → `meshQuality` default |
| Add new category | `src/constants/anatomyCategories.ts` → `CATEGORIES` |
| Change structure color | `src/constants/anatomyCategories.ts` → `STRUCTURE_CATALOG` |
| Modify marching cubes params | `src/services/segmentation/meshGenerator.ts` |
| Add new segmentation task option | `specs/.../contracts/segmentation-service.ts` → `SegmentationOptions` |

---

## File Naming Convention

Segmentation files must match TotalSegmentator output format:

```
{structure_id}.nii.gz
```

Examples:
- `liver.nii.gz` → Structure ID: `liver`
- `kidney_left.nii.gz` → Structure ID: `kidney_left`
- `vertebrae_L1.nii.gz` → Structure ID: `vertebrae_L1`

The structure ID is extracted by removing the `.nii.gz` extension.
