import type { LocalizedText } from '../types/portfolio';

export type AchievementGeometryKind =
  | 'octahedron'
  | 'icosahedron'
  | 'torus'
  | 'tetrahedron'
  | 'dodecahedron';

export interface AchievementDefinition {
  id: 'first_project' | 'meteors_5' | 'survived_sun' | 'full_stack' | 'all_projects';
  geometryKind: AchievementGeometryKind;
  unlockedColor: '#facc15' | '#38bdf8';
  title: LocalizedText;
  description: LocalizedText;
  unlockHint: LocalizedText;
  position: readonly [number, number, number];
}

export type AchievementId = AchievementDefinition['id'];

export const ACHIEVEMENTS_STORAGE_KEY = 'edmarverse:unlockedAchievements';
export const LOCKED_ACHIEVEMENT_COLOR = '#64748b';
export const LOCKED_ACHIEVEMENT_OPACITY = 0.35;

/**
 * Spatial trophies positioned in an elevated front-midground arc above the
 * solar orbital plane (y >= 5.6, z in [-5.8, -4.0], x in [-6.4, 6.4]),
 * completely clear of all 10 celestial bodies, Tech Constellations (|x| > 23),
 * and the outer Community Constellation (z < -10).
 */
export const achievementsData: readonly AchievementDefinition[] = [
  {
    id: 'first_project',
    geometryKind: 'octahedron',
    unlockedColor: '#facc15',
    title: {
      pt: 'Primeiro Projeto Explorado',
      en: 'First Project Explored',
    },
    description: {
      pt: 'Primeiro projeto real explorado dentro do universo digital.',
      en: 'First real project explored inside the digital universe.',
    },
    unlockHint: {
      pt: 'Explore ou acesse qualquer projeto no painel de Projetos ou Resumo/CV.',
      en: 'Explore or open any project in the Projects panel or Summary/CV.',
    },
    position: [-6.4, 5.6, -4.0],
  },
  {
    id: 'meteors_5',
    geometryKind: 'icosahedron',
    unlockedColor: '#38bdf8',
    title: {
      pt: '5 Meteoros Destruídos',
      en: '5 Meteors Destroyed',
    },
    description: {
      pt: 'Eliminou 5 meteoros espaciais pilotando a nave com o laser.',
      en: 'Destroyed 5 space meteors while piloting the ship with the laser.',
    },
    unlockHint: {
      pt: 'Destrua 5 meteoros no Modo Foguete usando os disparos de laser.',
      en: 'Destroy 5 meteors in Flight Mode using laser shots.',
    },
    position: [-3.2, 6.2, -5.0],
  },
  {
    id: 'survived_sun',
    geometryKind: 'torus',
    unlockedColor: '#facc15',
    title: {
      pt: 'Sobreviveu ao Sol',
      en: 'Survived the Sun',
    },
    description: {
      pt: 'Enfrentou a zona térmica crítica próxima ao Sol e escapou intacto.',
      en: 'Braved the critical thermal zone near the Sun and escaped intact.',
    },
    unlockHint: {
      pt: 'Voe bem próximo ao Sol no Modo Foguete e afaste-se sem colidir.',
      en: 'Fly close to the Sun in Flight Mode and pull away without crashing.',
    },
    position: [0, 6.5, -5.6],
  },
  {
    id: 'full_stack',
    geometryKind: 'tetrahedron',
    unlockedColor: '#38bdf8',
    title: {
      pt: 'Stack Completa 12/12',
      en: 'Full Stack 12/12',
    },
    description: {
      pt: 'Coletou todos os 12 núcleos de tecnologia espalhados pela galáxia.',
      en: 'Collected all 12 technology cores scattered across the galaxy.',
    },
    unlockHint: {
      pt: 'Colete todas as 12 esferas de tecnologias voando no Modo Foguete.',
      en: 'Collect all 12 technology spheres while flying in Flight Mode.',
    },
    position: [3.2, 6.2, -5.0],
  },
  {
    id: 'all_projects',
    geometryKind: 'dodecahedron',
    unlockedColor: '#facc15',
    title: {
      pt: 'Universo Completo 6/6',
      en: 'Complete Universe 6/6',
    },
    description: {
      pt: 'Explorou todos os 6 projetos reais do Digital Universe 2.0!',
      en: 'Explored all 6 real projects in Digital Universe 2.0!',
    },
    unlockHint: {
      pt: 'Explore todos os 6 projetos listados no painel de Projetos ou Resumo/CV.',
      en: 'Explore all 6 projects listed in the Projects panel or Summary/CV.',
    },
    position: [6.4, 5.6, -4.0],
  },
];

export const achievementsMap = new Map<string, AchievementDefinition>(
  achievementsData.map((item) => [item.id, item]),
);

const validAchievementIds = new Set<string>(achievementsData.map((item) => item.id));

/**
 * Reads persisted unlocked achievement IDs from localStorage, ignoring invalid entries.
 */
export function readStoredAchievementIds(): string[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(ACHIEVEMENTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const unique: string[] = [];
    for (const entry of parsed) {
      if (typeof entry === 'string' && validAchievementIds.has(entry) && !unique.includes(entry)) {
        unique.push(entry);
      }
    }
    return unique;
  } catch {
    return [];
  }
}

/**
 * Persists unlocked achievement IDs to localStorage without throwing if storage is unavailable.
 */
export function persistAchievementIds(ids: readonly string[]): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const sanitized = Array.from(new Set(ids.filter((id) => validAchievementIds.has(id))));
    window.localStorage.setItem(ACHIEVEMENTS_STORAGE_KEY, JSON.stringify(sanitized));
  } catch {
    // Ignore storage quota or restricted context errors
  }
}
