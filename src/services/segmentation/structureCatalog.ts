/**
 * Structure Catalog Service
 * Feature: 005-totalsegmentator-integration
 * 
 * Provides lookup and management for TotalSegmentator anatomical structures.
 */

import { 
  CATEGORIES, 
  getStructureDefinition,
} from '@/constants/anatomyCategories';
import type { Structure, Category } from '@/types/segmentation';
import type { SegmentationLoadResult } from './segmentationLoader';
import type { MeshGenerationResult } from './meshGenerator';

/**
 * Create a Structure object from loaded segmentation and mesh data
 */
export function createStructure(
  loadResult: SegmentationLoadResult,
  meshResult: MeshGenerationResult
): Structure {
  const definition = getStructureDefinition(loadResult.structureId);
  
  // Use definition color or mesh generation color
  const color = definition?.defaultColor ?? meshResult.color;
  
  return {
    id: loadResult.structureId,
    name: loadResult.displayName,
    categoryId: definition?.categoryId ?? 'other',
    color,
    visible: true, // Default to visible when loaded
    loaded: true,
    mesh: meshResult.meshData
  };
}

/**
 * Group structures by their category
 */
export function groupStructuresByCategory(
  structures: Map<string, Structure>
): Map<string, Structure[]> {
  const groups = new Map<string, Structure[]>();
  
  // Initialize all category groups
  for (const cat of CATEGORIES) {
    groups.set(cat.id, []);
  }
  
  // Group structures
  for (const structure of structures.values()) {
    const categoryId = structure.categoryId;
    const group = groups.get(categoryId);
    if (group) {
      group.push(structure);
    } else {
      // Fallback to 'other' if category not found
      groups.get('other')?.push(structure);
    }
  }
  
  // Remove empty groups
  for (const [key, value] of groups.entries()) {
    if (value.length === 0) {
      groups.delete(key);
    }
  }
  
  return groups;
}

/**
 * Get category metadata
 */
export function getCategoryInfo(categoryId: string): Category | undefined {
  const categoryData = CATEGORIES.find(c => c.id === categoryId);
  if (!categoryData) return undefined;
  
  return {
    id: categoryId,
    name: categoryData.name,
    expanded: categoryData.expanded,
    structureIds: categoryData.structureIds,
    baseColor: categoryData.baseColor
  };
}

/**
 * Get all categories that have loaded structures
 */
export function getActiveCategories(
  structures: Map<string, Structure>
): Category[] {
  const groups = groupStructuresByCategory(structures);
  const categories: Category[] = [];
  
  for (const categoryId of groups.keys()) {
    const info = getCategoryInfo(categoryId);
    if (info) {
      categories.push(info);
    }
  }
  
  // Sort by category name
  categories.sort((a, b) => a.name.localeCompare(b.name));
  
  return categories;
}

/**
 * Filter structures by visibility
 */
export function getVisibleStructures(
  structures: Map<string, Structure>
): Structure[] {
  return Array.from(structures.values()).filter(s => s.visible);
}

/**
 * Toggle visibility for all structures in a category
 */
export function toggleCategoryVisibility(
  structures: Map<string, Structure>,
  categoryId: string,
  visible: boolean
): Map<string, Structure> {
  const updated = new Map(structures);
  
  for (const [id, structure] of updated.entries()) {
    if (structure.categoryId === categoryId) {
      updated.set(id, { ...structure, visible });
    }
  }
  
  return updated;
}

/**
 * Check if all structures in a category are visible
 */
export function isCategoryFullyVisible(
  structures: Map<string, Structure>,
  categoryId: string
): boolean {
  for (const structure of structures.values()) {
    if (structure.categoryId === categoryId && !structure.visible) {
      return false;
    }
  }
  return true;
}

/**
 * Check if any structures in a category are visible
 */
export function isCategoryPartiallyVisible(
  structures: Map<string, Structure>,
  categoryId: string
): boolean {
  let hasVisible = false;
  let hasInvisible = false;
  
  for (const structure of structures.values()) {
    if (structure.categoryId === categoryId) {
      if (structure.visible) hasVisible = true;
      else hasInvisible = true;
    }
  }
  
  return hasVisible && hasInvisible;
}
