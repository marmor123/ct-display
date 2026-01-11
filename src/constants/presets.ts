export interface ControlPoint {
  x: number; // HU value
  r: number;
  g: number;
  b: number;
  a: number; // Opacity
}

export interface Preset {
  id: string;
  name: string;
  points: ControlPoint[];
  gradientOpacity?: boolean;
}

export const PRESETS: Preset[] = [
  {
    id: 'ct-bone',
    name: 'CT Bone',
    points: [
      { x: -1000, r: 0, g: 0, b: 0, a: 0 },
      { x: 200,   r: 0.8, g: 0.5, b: 0.3, a: 0 },
      { x: 300,   r: 0.9, g: 0.8, b: 0.7, a: 0.2 },
      { x: 1000,  r: 1, g: 1, b: 0.9, a: 0.8 },
      { x: 3000,  r: 1, g: 1, b: 1, a: 0.9 },
    ]
  },
  {
    id: 'ct-chest-vessels',
    name: 'CT Chest/Vessels',
    points: [
      { x: -1000, r: 0, g: 0, b: 0, a: 0 },
      { x: -100,  r: 0.6, g: 0.1, b: 0.1, a: 0 },
      { x: 100,   r: 0.8, g: 0.2, b: 0.2, a: 0.2 },
      { x: 300,   r: 1, g: 0.5, b: 0.5, a: 0.6 },
      { x: 500,   r: 1, g: 1, b: 1, a: 0.1 }, // Fade bone for vessels
    ]
  },
  {
    id: 'ct-soft-tissue',
    name: 'CT Soft Tissue',
    points: [
      { x: -1000, r: 0, g: 0, b: 0, a: 0 },
      { x: -100,  r: 0.2, g: 0.1, b: 0.1, a: 0 },
      { x: 20,    r: 0.6, g: 0.3, b: 0.3, a: 0.1 },
      { x: 60,    r: 0.8, g: 0.5, b: 0.5, a: 0.3 },
      { x: 150,   r: 0.8, g: 0.5, b: 0.5, a: 0.5 },
      { x: 400,   r: 1, g: 1, b: 1, a: 0 }, // Hide bone
    ]
  },
  {
    id: 'ct-lung',
    name: 'CT Lung',
    points: [
      { x: -1000, r: 0, g: 0, b: 0, a: 0 },
      { x: -900,  r: 0.1, g: 0.1, b: 0.8, a: 0.2 },
      { x: -700,  r: 0.5, g: 0.5, b: 0.9, a: 0.4 },
      { x: -400,  r: 1, g: 1, b: 1, a: 0 },
    ]
  },
  {
    id: 'ct-fat',
    name: 'CT Fat',
    points: [
      { x: -1000, r: 0, g: 0, b: 0, a: 0 },
      { x: -150,  r: 0.8, g: 0.6, b: 0.1, a: 0 },
      { x: -100,  r: 0.9, g: 0.8, b: 0.2, a: 0.4 },
      { x: -50,   r: 0.9, g: 0.8, b: 0.2, a: 0.4 },
      { x: -20,   r: 1, g: 1, b: 1, a: 0 },
    ]
  }
];
