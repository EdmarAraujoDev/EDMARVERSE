import type { CourseItem } from '../types/portfolio';

/**
 * Formação complementar editável.
 * IMPORTANTE: O status ('completed' | 'in_progress' | 'planned') e os campos
 * opcionais `period` e `certificateUrl` são preparados para atualização direta
 * pelo titular, sem inventar datas ou certificados não comprovados.
 */
export const coursesData: CourseItem[] = [
  {
    id: 'coddy-swe',
    platform: 'Coddy Tech',
    title: {
      pt: 'Engenharia de Software',
      en: 'Software Engineering',
    },
    status: 'in_progress',
    topics: [
      'Python',
      'Linux',
      'Git',
      'SQL',
      'Estruturas de dados',
      'Algoritmos',
      'Código legível',
    ],
    period: undefined,
    certificateUrl: undefined,
    notes: {
      pt: 'Base prática em lógica, estruturas de dados, versionamento e boas práticas de escrita de código.',
      en: 'Practical foundation in logic, data structures, version control, and clean code practices.',
    },
  },
  {
    id: 'coddy-fullstack',
    platform: 'Coddy',
    title: {
      pt: 'Desenvolvimento Full Stack',
      en: 'Full Stack Development',
    },
    status: 'in_progress',
    topics: ['JavaScript', 'React', 'Next.js', 'SQL'],
    period: undefined,
    certificateUrl: undefined,
    notes: {
      pt: 'Integração entre interfaces modernas em React/Next.js e persistência relacional com SQL.',
      en: 'Integrating modern React/Next.js interfaces with relational SQL persistence.',
    },
  },
  {
    id: 'cursodev-deschamps',
    platform: 'curso.dev — Filipe Deschamps',
    title: {
      pt: 'Formação em Engenharia e Desenvolvimento Web',
      en: 'Web Engineering & Modern Stack',
    },
    status: 'in_progress',
    topics: [
      'Git e GitHub',
      'Organização de código',
      'JavaScript',
      'Node.js',
      'React',
      'Next.js',
      'PostgreSQL',
      'Docker',
      'Testes automatizados',
      'CI/CD',
      'Agentes de IA',
    ],
    period: undefined,
    certificateUrl: undefined,
    notes: {
      pt: 'Foco em arquitetura sustentável, automação de testes, infraestrutura com containers e fluxo profissional.',
      en: 'Focused on sustainable architecture, automated testing, containerized infrastructure, and professional workflows.',
    },
  },
  {
    id: 'mimo-fundamentals',
    platform: 'Mimo',
    title: {
      pt: 'Fundamentos Web e Agentes de IA',
      en: 'Web Fundamentals & AI Agents',
    },
    status: 'in_progress',
    topics: [
      'Lógica de programação',
      'Fundamentos de JavaScript',
      'HTML e CSS',
      'Agentes de Inteligência Artificial',
    ],
    period: undefined,
    certificateUrl: undefined,
    notes: {
      pt: 'Consolidação contínua de fundamentos de programação web e conceitos de agentes inteligentes.',
      en: 'Continuous reinforcement of web programming fundamentals and intelligent agent concepts.',
    },
  },
  {
    id: 'rocketseat-fullstack',
    platform: 'Rocketseat',
    title: {
      pt: 'Formação Full-Stack',
      en: 'Full-Stack Formation',
    },
    status: 'planned',
    topics: ['Formação Full-Stack'],
    period: undefined,
    certificateUrl: undefined,
    notes: {
      pt: 'Trilha mapeada no plano de estudos e atualização técnica contínua.',
      en: 'Track mapped in the ongoing study and technical growth roadmap.',
    },
  },
];
