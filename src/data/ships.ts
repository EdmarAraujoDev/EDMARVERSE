import type { Locale } from '../types/portfolio';

export interface ShipConfig {
  id: string;
  name: Record<Locale, string>;
  /** Null uses the built-in default Mini Rocket craft; string points to a lazy-loaded .glb under public/models/ships/ */
  modelUrl: string | null;
  /** X-axis pitch alignment in radians (for upright rockets whose nose faces +Y) */
  rotationOffsetX?: number;
  /** Y-axis yaw alignment in radians so the model's nose faces -Z forward */
  rotationOffsetY: number;
  /** Optional Z-axis roll alignment in radians for off-axis source models */
  rotationOffsetZ?: number;
  /** Default laser / thruster / trail accent hex color for this ship */
  accentColor: string;
}

export const DEFAULT_SHIP_ID = 'mini-rocket';
export const SHIP_STORAGE_KEY = 'edmarverse:selectedShipId';

export const shipsData: ShipConfig[] = [
  {
    id: 'mini-rocket',
    name: { pt: 'Caça', en: 'Caça' },
    modelUrl: null,
    rotationOffsetY: Math.PI / 2,
    accentColor: '#ff7a00',
  },
  {
    id: 'space-ship-2',
    name: { pt: 'Nave', en: 'Nave' },
    modelUrl: '/models/ships/space_ship 2.glb',
    rotationOffsetX: 0,
    rotationOffsetY: -Math.PI / 2,
    accentColor: '#00e5ff',
  },
  {
    id: 'space-ship-3',
    name: { pt: 'Ships', en: 'Ships' },
    modelUrl: '/models/ships/space_ship 3.glb',
    rotationOffsetX: 0,
    rotationOffsetY: Math.PI,
    accentColor: '#38bdf8',
  },
  {
    id: 'rocket-ship-4',
    name: { pt: 'Foguete', en: 'Foguete' },
    modelUrl: '/models/ships/rocket_ship 4.glb',
    rotationOffsetX: -0.912242,
    rotationOffsetY: -1.589127,
    rotationOffsetZ: 0.926821,
    accentColor: '#f59e0b',
  },
];

export const shipsMap = new Map<string, ShipConfig>(shipsData.map((s) => [s.id, s]));

export function readStoredShipId(): string {
  if (typeof window === 'undefined') return DEFAULT_SHIP_ID;
  try {
    const saved = window.localStorage.getItem(SHIP_STORAGE_KEY);
    if (saved && shipsMap.has(saved)) {
      return saved;
    }
  } catch {
    // Ignore storage restriction errors
  }
  return DEFAULT_SHIP_ID;
}

export function persistShipId(shipId: string): void {
  if (typeof window === 'undefined' || !shipsMap.has(shipId)) return;
  try {
    window.localStorage.setItem(SHIP_STORAGE_KEY, shipId);
  } catch {
    // Ignore storage restriction errors
  }
}
