# Quickstart: Tabbed Interface Workflows

## Adding a New Tab

To satisfy FR-007 (Easy Extensibility), follow these steps to add a new tab (e.g., "Segmentation"):

1. **Update Types**: Add `'view-segmentation'` to `TabId` in `data-model.md` / `types.ts`.
2. **Create Layout**: Create `src/app/tabs/SegmentationTab.tsx`.
   - Use `<IsolatedViewport tabId="view-segmentation" />` to get an isolated VTK renderer.
3. **Register Tab**: Add the tab trigger and content to `src/app/layouts/MainLayout.tsx`.
4. **Init State**: Ensure `initTabState('view-segmentation')` is called (or handled by the store default).

## Debugging

- **Global Registry**: Access specific renderers via console:
  `window.viewerRegistry['view-3d']`
  `window.viewerRegistry['view-slice']`
- **Isolation**: If you see a bug in 3D view, verify if it persists when Slice View is active. Since renderers are separate, artifacts should not cross-contaminate.

## Performance Note

- Inactive tabs are kept in the DOM (`display: none`) to preserve state, but their VTK render loops are Paused.
- If the app becomes sluggish, check if `viewerManager.pauseRendering()` is being called correctly when `activeTab` changes.
