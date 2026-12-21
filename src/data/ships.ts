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
  /** Default laser / thruster / trail accent hex color for this ship */
  accentColor: string;
}

export const DEFAULT_SHIP_ID = 'mini-rocket';
export const SHIP_STORAGE_KEY = 'edmarverse:selectedShipId';

export const shipsData: ShipConfig[] = [
  {
    id: 'mini-rocket',
    name: { pt: 'Nave Padrão', en: 'Standard Ship' },
    modelUrl: null,
    rotationOffsetY: Math.PI / 2,
    accentColor: '#ff7a00',
  },
  {
    id: 'space-ship-2',
    name: { pt: 'Caça 02', en: 'Fighter 02' },
    modelUrl: '/models/ships/space_ship 2.glb',
    rotationOffsetX: 0,
    rotationOffsetY: -Math.PI / 2,
    accentColor: '#00e5ff',
  },
  {
    id: 'space-ship-3',
    name: { pt: 'Nave 03', en: 'Starship 03' },
    modelUrl: '/models/ships/space_ship 3.glb',
    rotationOffsetX: 0,
    rotationOffsetY: Math.PI,
    accentColor: '#38bdf8',
  },
  {
    id: 'rocket-ship-4',
    name: { pt: 'Foguete 04', en: 'Rocket 04' },
    modelUrl: '/models/ships/rocket_ship 4.glb',
    rotationOffsetX: -Math.PI / 2,
    rotationOffsetY: 0,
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
