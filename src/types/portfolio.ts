export type Locale = 'pt' | 'en';

export type CelestialBodyId =
  | 'sun'
  | 'mercury'
  | 'venus'
  | 'earth'
  | 'mars'
  | 'jupiter'
  | 'saturn'
  | 'uranus'
  | 'neptune'
  | 'moon';

export type OrbitingBodyId = Exclude<CelestialBodyId, 'sun'>;

/** Mantido como alias para compatibilidade progressiva com painéis e timeline */
export type PlanetId = OrbitingBodyId;

export type CelestialBodyKind = 'star' | 'planet' | 'moon';

export type CelestialContentSection =
  | 'identity'
  | 'about'
  | 'values'
  | 'experience'
  | 'projects'
  | 'education'
  | 'technical-skills'
  | 'tech-ai'
  | 'courses'
  | 'objectives';

export type CameraInteractionState = 'overview' | 'hovered' | 'transitioning' | 'selected';

export type NavSection =
  | 'home'
  | 'journey'
  | 'projects'
  | 'technologies'
  | 'education'
  | 'about'
  | 'contact'
  | 'technical';

export type CourseStatus = 'completed' | 'in_progress' | 'planned';

export type KnowledgeLevel = 'used' | 'fundamentals' | 'learning';

export type TechnologyCategoryId = 'languages' | 'frontend' | 'backend' | 'tools' | 'ai' | 'swe';

export type TimelineStatus = 'completed' | 'current' | 'future';

export interface LocalizedText {
  pt: string;
  en: string;
}

export interface AcademicCredential {
  id: string;
  title: LocalizedText;
  institution: string;
  status: CourseStatus;
  period: LocalizedText;
  details: LocalizedText;
}

export interface ProfileValueItem {
  id: string;
  title: LocalizedText;
  description: LocalizedText;
  accentColor: string;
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
    instagram?: string;
    whatsapp?: string;
    /** E-mail profissional verificado */
    email?: string;
    /** Campo preparado para edição futura */
    website?: string;
    /** Caminho para currículo em PDF em public/ */
    resumeUrl?: string;
  };
  hero: {
    greeting: LocalizedText;
    headlineRole: LocalizedText;
    subtitle: LocalizedText;
    portraitUrl: string;
    credentials: Array<{
      title: LocalizedText;
      description: LocalizedText;
    }>;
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
  values: ProfileValueItem[];
  education: {
    degree: LocalizedText;
    status: CourseStatus;
    startDate: LocalizedText;
    expectedGraduation: LocalizedText;
    institution: string;
    focusAreas: LocalizedText[];
    credentials: AcademicCredential[];
  };
}

export interface CelestialBodyConfig {
  id: CelestialBodyId;
  kind: CelestialBodyKind;
  gltfNodeName: string;
  gltfExtraNodeName?: string;
  parentBodyId?: CelestialBodyId;
  contentSection: CelestialContentSection;
  name: LocalizedText;
  /** Nome curto do corpo celeste exibido em cena */
  shortName: LocalizedText;
  /** Tema do portfólio associado a este astro */
  sectionTitle: LocalizedText;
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
  visible: boolean;
}

export interface OrbitingBodyConfig extends CelestialBodyConfig {
  id: OrbitingBodyId;
}

/** Alias de compatibilidade para componentes de astros orbitais */
export type PlanetConfig = OrbitingBodyConfig;

export interface ExperienceItem {
  id: string;
  sector: LocalizedText;
  organization?: string;
  role: LocalizedText;
  period?: LocalizedText;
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
  period?: LocalizedText;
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
  /** IDs de tecnologias diretamente conectadas (Knowledge Constellation) */
  relatedIds?: string[];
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
  objective?: LocalizedText;
  technologies: string[];
  features?: LocalizedText[];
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
    | { kind: 'body'; bodyId: CelestialBodyId; label: LocalizedText }
    | { kind: 'projects'; label: LocalizedText }
    | { kind: 'technologies'; label: LocalizedText };
}

export interface RuntimeTelemetrySnapshot {
  fps: number;
  calls: number;
  triangles: number;
  textures: number;
  dpr: number;
  webglVersion: 'WebGL2' | 'WebGL' | '2D';
}
