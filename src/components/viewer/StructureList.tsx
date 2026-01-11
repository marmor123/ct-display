/**
 * Structure List Component
 * Feature: 005-totalsegmentator-integration
 * 
 * Displays loaded structures grouped by anatomical category with visibility toggles.
 */

import { useViewerStore } from '@/store/viewerStore';
import { groupStructuresByCategory } from '@/services/segmentation/structureCatalog';
import { CATEGORIES } from '@/constants/anatomyCategories';
import type { Structure } from '@/types/segmentation';

export function StructureList() {
  const structures = useViewerStore(s => s.segmentation.structures);
  const setStructureVisibility = useViewerStore(s => s.setStructureVisibility);
  
  const groupedStructures = groupStructuresByCategory(structures);
  
  if (structures.size === 0) {
    return null;
  }
  
  const allVisible = Array.from(structures.values()).every(s => s.visible);
  const someVisible = Array.from(structures.values()).some(s => s.visible);
  
  const handleShowAll = () => {
    structures.forEach((_, id) => setStructureVisibility(id, true));
  };
  
  const handleHideAll = () => {
    structures.forEach((_, id) => setStructureVisibility(id, false));
  };
  
  return (
    <div className="bg-background/90 backdrop-blur rounded-lg shadow-lg border overflow-hidden">
      <div className="p-3 border-b flex items-center justify-between">
        <h3 className="font-medium text-sm">Structures ({structures.size})</h3>
        <div className="flex gap-1">
          <button
            onClick={handleShowAll}
            disabled={allVisible}
            className="px-2 py-1 text-xs rounded hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed"
            title="Show all structures"
          >
            Show All
          </button>
          <button
            onClick={handleHideAll}
            disabled={!someVisible}
            className="px-2 py-1 text-xs rounded hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed"
            title="Hide all structures"
          >
            Hide All
          </button>
        </div>
      </div>
      
      <div className="max-h-[400px] overflow-y-auto">
        {Array.from(groupedStructures.entries()).map(([categoryId, categoryStructures]) => (
          <CategoryGroup 
            key={categoryId}
            categoryId={categoryId}
            structures={categoryStructures}
          />
        ))}
      </div>
    </div>
  );
}

interface CategoryGroupProps {
  categoryId: string;
  structures: Structure[];
}

function CategoryGroup({ categoryId, structures }: CategoryGroupProps) {
  const categoryData = CATEGORIES.find(c => c.id === categoryId);
  const categoryState = useViewerStore(s => 
    s.segmentation.categories.find(c => c.id === categoryId)
  );
  const setCategoryExpanded = useViewerStore(s => s.setCategoryExpanded);
  const setStructureVisibility = useViewerStore(s => s.setStructureVisibility);
  
  if (!categoryData) return null;
  
  const isExpanded = categoryState?.expanded ?? true;
  const allVisible = structures.every(s => s.visible);
  const someVisible = structures.some(s => s.visible);
  
  const handleCategoryToggle = () => {
    // Toggle all structures in category
    const newVisibility = !allVisible;
    structures.forEach(s => {
      setStructureVisibility(s.id, newVisibility);
    });
  };
  
  const handleExpandToggle = () => {
    setCategoryExpanded(categoryId, !isExpanded);
  };
  
  // Convert HSL baseColor to RGB for display
  const [h, s, l] = categoryData.baseColor;
  const color = hslToRgbString(h, s, l);
  
  return (
    <div className="border-b last:border-b-0">
      {/* Category header */}
      <div className="flex items-center gap-2 px-3 py-2 bg-muted/50 hover:bg-muted/70 transition-colors">
        <button
          onClick={handleExpandToggle}
          className="text-muted-foreground hover:text-foreground transition-colors"
        >
          <svg 
            className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-90' : ''}`}
            fill="none" 
            stroke="currentColor" 
            viewBox="0 0 24 24"
          >
            <path 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              strokeWidth={2}
              d="M9 5l7 7-7 7"
            />
          </svg>
        </button>
        
        <button
          onClick={handleCategoryToggle}
          className="flex items-center gap-2 flex-1 text-left"
        >
          <VisibilityCheckbox 
            checked={allVisible} 
            indeterminate={someVisible && !allVisible}
          />
          <span 
            className="w-3 h-3 rounded-full flex-shrink-0"
            style={{ backgroundColor: color }}
          />
          <span className="text-sm font-medium truncate">
            {categoryData.name}
          </span>
          <span className="text-xs text-muted-foreground ml-auto">
            {structures.length}
          </span>
        </button>
      </div>
      
      {/* Structure items */}
      {isExpanded && (
        <div className="bg-background">
          {structures.map(structure => (
            <StructureItem key={structure.id} structure={structure} />
          ))}
        </div>
      )}
    </div>
  );
}

interface StructureItemProps {
  structure: Structure;
}

function StructureItem({ structure }: StructureItemProps) {
  const setStructureVisibility = useViewerStore(s => s.setStructureVisibility);
  
  const handleToggle = () => {
    setStructureVisibility(structure.id, !structure.visible);
  };
  
  // Convert color (0-1 RGB) to CSS
  const [r, g, b] = structure.color;
  const colorStr = `rgb(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)})`;
  
  return (
    <button
      onClick={handleToggle}
      className="flex items-center gap-2 w-full px-3 py-1.5 pl-9 hover:bg-muted/30 transition-colors text-left"
    >
      <VisibilityCheckbox checked={structure.visible} />
      <span 
        className="w-2.5 h-2.5 rounded-full flex-shrink-0"
        style={{ backgroundColor: colorStr }}
      />
      <span className="text-xs truncate">{structure.name}</span>
    </button>
  );
}

interface VisibilityCheckboxProps {
  checked: boolean;
  indeterminate?: boolean;
}

function VisibilityCheckbox({ checked, indeterminate }: VisibilityCheckboxProps) {
  return (
    <div 
      className={`w-4 h-4 rounded border flex items-center justify-center flex-shrink-0 transition-colors ${
        checked 
          ? 'bg-primary border-primary' 
          : indeterminate 
            ? 'bg-primary/50 border-primary' 
            : 'border-muted-foreground/50'
      }`}
    >
      {checked && (
        <svg className="w-3 h-3 text-primary-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
        </svg>
      )}
      {indeterminate && !checked && (
        <div className="w-2 h-0.5 bg-primary-foreground rounded" />
      )}
    </div>
  );
}

/**
 * Convert HSL to RGB string for CSS
 */
function hslToRgbString(h: number, s: number, l: number): string {
  s /= 100;
  l /= 100;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    return l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
  };
  const r = Math.round(f(0) * 255);
  const g = Math.round(f(8) * 255);
  const b = Math.round(f(4) * 255);
  return `rgb(${r}, ${g}, ${b})`;
}
