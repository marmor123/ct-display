/**
 * Anatomy Categories - TotalSegmentator Structure Definitions
 * Feature: 005-totalsegmentator-integration
 * 
 * Contains all 117 TotalSegmentator anatomical structures organized by category.
 * Colors are assigned per category with variation for visual differentiation.
 */

import type { StructureDefinition, Category } from '@/types/segmentation';

// ============================================================================
// Category Definitions
// ============================================================================

export const CATEGORIES: Category[] = [
  { id: 'organs', name: 'Organs', expanded: true, structureIds: [], baseColor: [0, 70, 50] },
  { id: 'skeletal', name: 'Skeletal System', expanded: false, structureIds: [], baseColor: [45, 70, 50] },
  { id: 'cardiovascular', name: 'Cardiovascular', expanded: false, structureIds: [], baseColor: [0, 85, 45] },
  { id: 'heart_chambers', name: 'Heart Chambers', expanded: false, structureIds: [], baseColor: [350, 80, 50] },
  { id: 'muscles', name: 'Muscles', expanded: false, structureIds: [], baseColor: [320, 60, 50] },
  { id: 'respiratory', name: 'Respiratory', expanded: false, structureIds: [], baseColor: [180, 60, 50] },
  { id: 'digestive', name: 'Digestive', expanded: false, structureIds: [], baseColor: [30, 70, 55] },
  { id: 'nervous', name: 'Nervous System', expanded: false, structureIds: [], baseColor: [270, 60, 60] },
  { id: 'other', name: 'Other', expanded: false, structureIds: [], baseColor: [200, 50, 50] },
];

// ============================================================================
// Helper: Generate distinct colors within a category
// ============================================================================

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  s /= 100;
  l /= 100;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    return l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
  };
  return [f(0), f(8), f(4)];
}

function getCategoryColor(categoryId: string, index: number, total: number): [number, number, number] {
  const category = CATEGORIES.find(c => c.id === categoryId);
  if (!category) return [0.5, 0.5, 0.5];
  
  const [baseH, baseS, baseL] = category.baseColor;
  // Vary hue slightly within category for differentiation
  const hueVariation = total > 1 ? (index / (total - 1)) * 30 - 15 : 0;
  const h = (baseH + hueVariation + 360) % 360;
  const s = baseS + (index % 2 === 0 ? 5 : -5);
  const l = baseL + (index % 3 - 1) * 10;
  
  return hslToRgb(h, Math.max(30, Math.min(100, s)), Math.max(30, Math.min(70, l)));
}

// ============================================================================
// Structure Definitions
// ============================================================================

const ORGAN_STRUCTURES: Omit<StructureDefinition, 'defaultColor'>[] = [
  { id: 'liver', name: 'Liver', categoryId: 'organs' },
  { id: 'spleen', name: 'Spleen', categoryId: 'organs' },
  { id: 'kidney_left', name: 'Left Kidney', categoryId: 'organs' },
  { id: 'kidney_right', name: 'Right Kidney', categoryId: 'organs' },
  { id: 'kidney_cyst_left', name: 'Left Kidney Cyst', categoryId: 'organs' },
  { id: 'kidney_cyst_right', name: 'Right Kidney Cyst', categoryId: 'organs' },
  { id: 'gallbladder', name: 'Gallbladder', categoryId: 'organs' },
  { id: 'pancreas', name: 'Pancreas', categoryId: 'organs' },
  { id: 'adrenal_gland_left', name: 'Left Adrenal Gland', categoryId: 'organs' },
  { id: 'adrenal_gland_right', name: 'Right Adrenal Gland', categoryId: 'organs' },
  { id: 'urinary_bladder', name: 'Urinary Bladder', categoryId: 'organs' },
  { id: 'prostate', name: 'Prostate', categoryId: 'organs' },
  { id: 'thyroid_gland', name: 'Thyroid Gland', categoryId: 'organs' },
];

const SKELETAL_STRUCTURES: Omit<StructureDefinition, 'defaultColor'>[] = [
  { id: 'skull', name: 'Skull', categoryId: 'skeletal' },
  { id: 'clavicula_left', name: 'Left Clavicle', categoryId: 'skeletal' },
  { id: 'clavicula_right', name: 'Right Clavicle', categoryId: 'skeletal' },
  { id: 'scapula_left', name: 'Left Scapula', categoryId: 'skeletal' },
  { id: 'scapula_right', name: 'Right Scapula', categoryId: 'skeletal' },
  { id: 'humerus_left', name: 'Left Humerus', categoryId: 'skeletal' },
  { id: 'humerus_right', name: 'Right Humerus', categoryId: 'skeletal' },
  { id: 'sternum', name: 'Sternum', categoryId: 'skeletal' },
  { id: 'costal_cartilages', name: 'Costal Cartilages', categoryId: 'skeletal' },
  // Ribs
  ...Array.from({ length: 12 }, (_, i) => ({ id: `rib_left_${i + 1}`, name: `Left Rib ${i + 1}`, categoryId: 'skeletal' })),
  ...Array.from({ length: 12 }, (_, i) => ({ id: `rib_right_${i + 1}`, name: `Right Rib ${i + 1}`, categoryId: 'skeletal' })),
  // Vertebrae
  ...Array.from({ length: 7 }, (_, i) => ({ id: `vertebrae_C${i + 1}`, name: `Cervical Vertebra C${i + 1}`, categoryId: 'skeletal' })),
  ...Array.from({ length: 12 }, (_, i) => ({ id: `vertebrae_T${i + 1}`, name: `Thoracic Vertebra T${i + 1}`, categoryId: 'skeletal' })),
  ...Array.from({ length: 5 }, (_, i) => ({ id: `vertebrae_L${i + 1}`, name: `Lumbar Vertebra L${i + 1}`, categoryId: 'skeletal' })),
  { id: 'vertebrae_S1', name: 'Sacral Vertebra S1', categoryId: 'skeletal' },
  { id: 'sacrum', name: 'Sacrum', categoryId: 'skeletal' },
  { id: 'hip_left', name: 'Left Hip', categoryId: 'skeletal' },
  { id: 'hip_right', name: 'Right Hip', categoryId: 'skeletal' },
  { id: 'femur_left', name: 'Left Femur', categoryId: 'skeletal' },
  { id: 'femur_right', name: 'Right Femur', categoryId: 'skeletal' },
];

const CARDIOVASCULAR_STRUCTURES: Omit<StructureDefinition, 'defaultColor'>[] = [
  { id: 'heart', name: 'Heart', categoryId: 'cardiovascular' },
  { id: 'aorta', name: 'Aorta', categoryId: 'cardiovascular' },
  { id: 'inferior_vena_cava', name: 'Inferior Vena Cava', categoryId: 'cardiovascular' },
  { id: 'superior_vena_cava', name: 'Superior Vena Cava', categoryId: 'cardiovascular' },
  { id: 'portal_vein_and_splenic_vein', name: 'Portal & Splenic Vein', categoryId: 'cardiovascular' },
  { id: 'pulmonary_vein', name: 'Pulmonary Vein', categoryId: 'cardiovascular' },
  { id: 'brachiocephalic_trunk', name: 'Brachiocephalic Trunk', categoryId: 'cardiovascular' },
  { id: 'brachiocephalic_vein_left', name: 'Left Brachiocephalic Vein', categoryId: 'cardiovascular' },
  { id: 'brachiocephalic_vein_right', name: 'Right Brachiocephalic Vein', categoryId: 'cardiovascular' },
  { id: 'common_carotid_artery_left', name: 'Left Common Carotid Artery', categoryId: 'cardiovascular' },
  { id: 'common_carotid_artery_right', name: 'Right Common Carotid Artery', categoryId: 'cardiovascular' },
  { id: 'subclavian_artery_left', name: 'Left Subclavian Artery', categoryId: 'cardiovascular' },
  { id: 'subclavian_artery_right', name: 'Right Subclavian Artery', categoryId: 'cardiovascular' },
  { id: 'iliac_artery_left', name: 'Left Iliac Artery', categoryId: 'cardiovascular' },
  { id: 'iliac_artery_right', name: 'Right Iliac Artery', categoryId: 'cardiovascular' },
  { id: 'iliac_vena_left', name: 'Left Iliac Vein', categoryId: 'cardiovascular' },
  { id: 'iliac_vena_right', name: 'Right Iliac Vein', categoryId: 'cardiovascular' },
  { id: 'atrial_appendage_left', name: 'Left Atrial Appendage', categoryId: 'cardiovascular' },
];

const MUSCLE_STRUCTURES: Omit<StructureDefinition, 'defaultColor'>[] = [
  { id: 'autochthon_left', name: 'Left Autochthon', categoryId: 'muscles' },
  { id: 'autochthon_right', name: 'Right Autochthon', categoryId: 'muscles' },
  { id: 'iliopsoas_left', name: 'Left Iliopsoas', categoryId: 'muscles' },
  { id: 'iliopsoas_right', name: 'Right Iliopsoas', categoryId: 'muscles' },
  { id: 'gluteus_maximus_left', name: 'Left Gluteus Maximus', categoryId: 'muscles' },
  { id: 'gluteus_maximus_right', name: 'Right Gluteus Maximus', categoryId: 'muscles' },
  { id: 'gluteus_medius_left', name: 'Left Gluteus Medius', categoryId: 'muscles' },
  { id: 'gluteus_medius_right', name: 'Right Gluteus Medius', categoryId: 'muscles' },
  { id: 'gluteus_minimus_left', name: 'Left Gluteus Minimus', categoryId: 'muscles' },
  { id: 'gluteus_minimus_right', name: 'Right Gluteus Minimus', categoryId: 'muscles' },
];

const RESPIRATORY_STRUCTURES: Omit<StructureDefinition, 'defaultColor'>[] = [
  { id: 'trachea', name: 'Trachea', categoryId: 'respiratory' },
  { id: 'lung_upper_lobe_left', name: 'Left Upper Lung Lobe', categoryId: 'respiratory' },
  { id: 'lung_lower_lobe_left', name: 'Left Lower Lung Lobe', categoryId: 'respiratory' },
  { id: 'lung_upper_lobe_right', name: 'Right Upper Lung Lobe', categoryId: 'respiratory' },
  { id: 'lung_middle_lobe_right', name: 'Right Middle Lung Lobe', categoryId: 'respiratory' },
  { id: 'lung_lower_lobe_right', name: 'Right Lower Lung Lobe', categoryId: 'respiratory' },
];

const DIGESTIVE_STRUCTURES: Omit<StructureDefinition, 'defaultColor'>[] = [
  { id: 'esophagus', name: 'Esophagus', categoryId: 'digestive' },
  { id: 'stomach', name: 'Stomach', categoryId: 'digestive' },
  { id: 'duodenum', name: 'Duodenum', categoryId: 'digestive' },
  { id: 'small_bowel', name: 'Small Bowel', categoryId: 'digestive' },
  { id: 'colon', name: 'Colon', categoryId: 'digestive' },
];

const NERVOUS_STRUCTURES: Omit<StructureDefinition, 'defaultColor'>[] = [
  { id: 'brain', name: 'Brain', categoryId: 'nervous' },
  { id: 'spinal_cord', name: 'Spinal Cord', categoryId: 'nervous' },
];

// ============================================================================
// Heart Chamber Structures (TotalSegmentator heartchambers_highres)
// Feature: 006-epicardial-fat-display
// ============================================================================

const HEART_CHAMBER_STRUCTURES: Omit<StructureDefinition, 'defaultColor'>[] = [
  { id: 'myocardium', name: 'Myocardium', categoryId: 'heart_chambers' },
  { id: 'atrium_left', name: 'Left Atrium', categoryId: 'heart_chambers' },
  { id: 'ventricle_left', name: 'Left Ventricle', categoryId: 'heart_chambers' },
  { id: 'atrium_right', name: 'Right Atrium', categoryId: 'heart_chambers' },
  { id: 'ventricle_right', name: 'Right Ventricle', categoryId: 'heart_chambers' },
  // Note: aorta and pulmonary_artery already exist in CARDIOVASCULAR_STRUCTURES
  // but are included here for heartchambers_highres compatibility
];

// ============================================================================
// Combine and Assign Colors
// ============================================================================

function assignColors(structures: Omit<StructureDefinition, 'defaultColor'>[]): StructureDefinition[] {
  // Group by category
  const byCategory = new Map<string, Omit<StructureDefinition, 'defaultColor'>[]>();
  structures.forEach(s => {
    const list = byCategory.get(s.categoryId) || [];
    list.push(s);
    byCategory.set(s.categoryId, list);
  });
  
  // Assign colors per category
  const result: StructureDefinition[] = [];
  byCategory.forEach((categoryStructures, categoryId) => {
    categoryStructures.forEach((s, index) => {
      result.push({
        ...s,
        defaultColor: getCategoryColor(categoryId, index, categoryStructures.length),
      });
    });
  });
  
  return result;
}

const ALL_STRUCTURES_RAW = [
  ...ORGAN_STRUCTURES,
  ...SKELETAL_STRUCTURES,
  ...CARDIOVASCULAR_STRUCTURES,
  ...HEART_CHAMBER_STRUCTURES,
  ...MUSCLE_STRUCTURES,
  ...RESPIRATORY_STRUCTURES,
  ...DIGESTIVE_STRUCTURES,
  ...NERVOUS_STRUCTURES,
];

export const STRUCTURE_CATALOG: StructureDefinition[] = assignColors(ALL_STRUCTURES_RAW);

// ============================================================================
// Lookup Maps
// ============================================================================

export const STRUCTURE_BY_ID = new Map<string, StructureDefinition>(
  STRUCTURE_CATALOG.map(s => [s.id, s])
);

export const STRUCTURES_BY_CATEGORY = new Map<string, StructureDefinition[]>();
STRUCTURE_CATALOG.forEach(s => {
  const list = STRUCTURES_BY_CATEGORY.get(s.categoryId) || [];
  list.push(s);
  STRUCTURES_BY_CATEGORY.set(s.categoryId, list);
});

// Update category structureIds
CATEGORIES.forEach(cat => {
  const structures = STRUCTURES_BY_CATEGORY.get(cat.id) || [];
  cat.structureIds = structures.map(s => s.id);
});

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Get structure definition by ID
 */
export function getStructureDefinition(id: string): StructureDefinition | undefined {
  return STRUCTURE_BY_ID.get(id);
}

/**
 * Get all structures in a category
 */
export function getStructuresInCategory(categoryId: string): StructureDefinition[] {
  return STRUCTURES_BY_CATEGORY.get(categoryId) || [];
}

/**
 * Get category by structure ID
 */
export function getCategoryForStructure(structureId: string): Category | undefined {
  const structure = STRUCTURE_BY_ID.get(structureId);
  if (!structure) return undefined;
  return CATEGORIES.find(c => c.id === structure.categoryId);
}

/**
 * Convert filename to structure ID
 * @example "liver.nii.gz" → "liver"
 */
export function filenameToStructureId(filename: string): string {
  return filename.replace(/\.nii\.gz$/i, '').replace(/\.nii$/i, '');
}

/**
 * Get display name for a structure ID
 */
export function getStructureDisplayName(id: string): string {
  const def = STRUCTURE_BY_ID.get(id);
  if (def) return def.name;
  // Fallback: convert snake_case to Title Case
  return id.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}
