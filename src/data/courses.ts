import type { CourseItem } from '../types/portfolio';

/**
 * Formação complementar com dados confirmados.
 * IMPORTANTE: Campos opcionais `period` e `certificateUrl` permanecem editáveis
 * apenas com datas/certificados reais comprovados.
 */
export const coursesData: CourseItem[] = [
  {
    id: 'backend-dev',
    platform: 'Formação Back-end',
    title: {
      pt: 'Desenvolvedor Backend',
      en: 'Backend Developer',
    },
    status: 'completed',
    topics: ['Python', 'SQL', 'Git', 'Linux', 'Docker'],
    period: undefined,
    certificateUrl: undefined,
    notes: {
      pt: 'Fundamentos práticos de desenvolvimento back-end com Python, bancos relacionais em SQL, controle de versão com Git, ambiente Linux e conteinerização com Docker.',
      en: 'Practical backend development foundations with Python, relational SQL databases, Git version control, Linux environments, and Docker containers.',
    },
  },
  {
    id: 'coddy-swe',
    platform: 'Coddy.Tech',
    title: {
      pt: 'Engenharia de Software & JavaScript / TypeScript / Node.js',
      en: 'Software Engineering & JavaScript / TypeScript / Node.js',
    },
    status: 'completed',
    topics: [
      'JavaScript',
      'TypeScript',
      'Node.js',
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
      pt: 'Trilhas em Engenharia de Software e JavaScript/TypeScript/Node.js com foco em lógica, algoritmos, código legível e resolução prática.',
      en: 'Tracks in Software Engineering and JavaScript/TypeScript/Node.js focusing on logic, algorithms, clean code, and practical problem solving.',
    },
  },
  {
    id: 'coddy-fullstack',
    platform: 'Coddy.Tech',
    title: {
      pt: 'Desenvolvimento Full Stack',
      en: 'Full Stack Development',
    },
    status: 'completed',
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
      pt: 'Desenvolvimento Web, LLMs, Agentes de IA e MCPs',
      en: 'Web Development, LLMs, AI Agents & MCPs',
    },
    status: 'in_progress',
    topics: [
      'Desenvolvimento web',
      'Projetos práticos',
      'Git e GitHub',
      'JavaScript',
      'Node.js',
      'React',
      'Next.js',
      'PostgreSQL',
      'Docker',
      'Testes automatizados',
      'CI/CD',
      'Fundamentos de LLMs',
      'Agentes de IA',
      'MCPs',
    ],
    period: undefined,
    certificateUrl: undefined,
    notes: {
      pt: 'Formação prática em engenharia web de ponta a ponta, projetos reais, testes automatizados, fundamentos de LLMs, agentes de IA e Model Context Protocol (MCP).',
      en: 'Hands-on web engineering training covering real projects, automated testing, LLM fundamentals, AI agents, and Model Context Protocol (MCP).',
    },
  },
  {
    id: 'rocketseat-java-fullstack',
    platform: 'Rocketseat',
    title: {
      pt: 'Full Stack Java Developer & Formação Full-Stack',
      en: 'Full Stack Java Developer & Full-Stack Formation',
    },
    status: 'completed',
    topics: ['Java', 'Desenvolvimento Back-end', 'Formação Full-Stack'],
    period: undefined,
    certificateUrl: undefined,
    notes: {
      pt: 'Capacitação no ecossistema Full Stack Java e fundamentos completos de aplicações web modernas.',
      en: 'Training across the Full Stack Java ecosystem and modern web application fundamentals.',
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
    id: 'visualcom-hardware',
    platform: 'Visual.com',
    title: {
      pt: 'Informática, Hardware e Montagem de Computadores',
      en: 'Computing, Hardware & PC Assembly',
    },
    status: 'completed',
    topics: [
      'Informática',
      'Hardware',
      'Montagem de Computadores',
      'Manutenção',
      'Sistemas Operacionais',
    ],
    period: {
      pt: 'Formação concluída até Abril de 2014',
      en: 'Completed by April 2014',
    },
    certificateUrl: undefined,
    notes: {
      pt: 'Base prática em arquitetura física de computadores, diagnóstico de componentes, montagem e manutenção.',
      en: 'Practical foundation in computer hardware architecture, component diagnostics, PC assembly, and maintenance.',
    },
  },
];
