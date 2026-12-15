export type Locale = 'pt' | 'en';

export type PlanetId = 'about' | 'experience' | 'objectives' | 'courses';

export type NavSection =
  'home' | 'journey' | 'projects' | 'technologies' | 'education' | 'about' | 'contact';

export type CourseStatus = 'completed' | 'in_progress' | 'planned';

export type KnowledgeLevel = 'used' | 'fundamentals' | 'learning';

export type TechnologyCategoryId = 'languages' | 'frontend' | 'backend' | 'tools' | 'ai' | 'swe';

export type TimelineStatus = 'completed' | 'current' | 'future';

export interface LocalizedText {
  pt: string;
  en: string;
}

export interface ProfileData {
  name: string;
  role: LocalizedText;
  tagline: string;
  subTagline: LocalizedText;
  location: string;
  links: {
    github: string;
    linkedin: string;
    /** Campo preparado para edição futura — não preenchido automaticamente */
    email?: string;
    /** Campo preparado para edição futura */
    website?: string;
    /** Caminho opcional para currículo em PDF em public/ */
    resumeUrl?: string;
  };
  about: {
    headline: LocalizedText;
    summary: LocalizedText;
    transition: LocalizedText;
    engineeringFocus: LocalizedText;
    careerVision: LocalizedText;
    highlights: Array<{
      label: LocalizedText;
      value: LocalizedText;
    }>;
  };
  education: {
    degree: LocalizedText;
    status: CourseStatus;
    expectedGraduation: string;
    /** Campo preparado para edição pelo titular */
    institution?: string;
    focusAreas: LocalizedText[];
  };
}

export interface PlanetConfig {
  id: PlanetId;
  name: LocalizedText;
  /** Rótulo curto exibido na cena 3D para evitar poluição visual */
  shortName: LocalizedText;
  subtitle: LocalizedText;
  description: LocalizedText;
  orbitRadius: number;
  eccentricity: number;
  orbitSpeed: number;
  orbitInclination: number;
  initialAngle: number;
  radius: number;
  rotationSpeed: number;
  primaryColor: string;
  secondaryColor: string;
  atmosphereColor: string;
  hasRings?: boolean;
  ringColor?: string;
  moonCount?: number;
  textureVariant: 'terrestrial' | 'volcanic' | 'nebula' | 'cryo';
}

export interface ExperienceItem {
  id: string;
  sector: LocalizedText;
  organization?: string;
  role: LocalizedText;
  period?: string;
  summary: LocalizedText;
  responsibilities: LocalizedText[];
  accentColor: string;
}

export interface ObjectiveItem {
  id: string;
  title: LocalizedText;
  category: 'academic' | 'engineering' | 'ai' | 'leadership';
  horizon: LocalizedText;
}

export interface CourseItem {
  id: string;
  platform: string;
  title: LocalizedText;
  status: CourseStatus;
  topics: string[];
  /** Campos preparados para edição futura — não inventar datas ou certificados */
  period?: string;
  certificateUrl?: string;
  notes?: LocalizedText;
}

export interface TechnologyNode {
  id: string;
  name: string;
  category: TechnologyCategoryId;
  level: KnowledgeLevel;
  color: string;
  iconKey: string;
  starSize?: number;
  intensity?: number;
  description: LocalizedText;
  /** Coordenadas relativas dentro da constelação 3D */
  offset: [number, number, number];
}

export interface ConstellationCategory {
  id: TechnologyCategoryId;
  name: LocalizedText;
  color: string;
  anchor: [number, number, number];
  connections: Array<[string, string]>;
}

export interface ProjectItem {
  id: string;
  name: string;
  category: LocalizedText;
  description: LocalizedText;
  objective: LocalizedText;
  technologies: string[];
  features: LocalizedText[];
  liveUrl?: string;
  repoUrl?: string;
  /** Caminho opcional para captura real em public/images/projects/... */
  imageUrl?: string;
  accentColor: string;
}

export interface TimelineMilestone {
  id: string;
  year: string;
  title: LocalizedText;
  shortLabel: LocalizedText;
  description: LocalizedText;
  details: LocalizedText[];
  status: TimelineStatus;
  targetLink?:
    | { kind: 'planet'; planetId: PlanetId; label: LocalizedText }
    | { kind: 'projects'; label: LocalizedText };
}
