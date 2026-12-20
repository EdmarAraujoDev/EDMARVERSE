import type { ProjectItem } from '../types/portfolio';

export const projectsData: ProjectItem[] = [
  {
    id: 'edmarverse',
    name: 'EDMARVERSE (Digital Universe 2.0)',
    category: {
      pt: 'Portfólio 3D Interativo & WebGL',
      en: 'Interactive 3D Portfolio & WebGL',
    },
    description: {
      pt: 'Portfólio 3D interativo com sistema solar navegável e simulador de voo espacial com controle de nave em tempo real.',
      en: 'Interactive 3D portfolio featuring a navigable solar system and a real-time spacecraft flight simulator.',
    },
    technologies: ['TypeScript', 'React', 'Three.js', 'WebGL'],
    liveUrl: 'https://edmar-araujo-digital-universe.vercel.app/',
    repoUrl: 'https://github.com/EdmarAraujoDev/EDMARVERSE',
    imageUrl: undefined,
    accentColor: '#ff7a00',
  },
  {
    id: 'medisim-br',
    name: 'MEDISIM BR',
    category: {
      pt: 'Simulador Clínico 3D Full Stack',
      en: 'Full Stack 3D Clinical Simulator',
    },
    description: {
      pt: 'Simulador clínico 3D interativo para cenários médicos em ambiente web, com interações de exames, equipamentos e fluxo de atendimento.',
      en: 'Interactive 3D clinical simulator for web-based medical scenarios featuring exam interactions, equipment, and care workflows.',
    },
    technologies: [
      'TypeScript',
      'React',
      'Three.js',
      'React Three Fiber',
      'NestJS',
      'PostgreSQL',
      'Prisma',
    ],
    liveUrl: undefined,
    repoUrl: 'https://github.com/EdmarAraujoDev/medisim-br',
    imageUrl: undefined,
    accentColor: '#22d3ee',
  },
  {
    id: 'clone-tabnews',
    name: 'Clone do TabNews',
    category: {
      pt: 'Aplicação Web Full Stack & APIs',
      en: 'Full Stack Web App & APIs',
    },
    description: {
      pt: 'Aplicação web full stack inspirada no TabNews, desenvolvida com foco em boas práticas de desenvolvimento web, APIs e banco de dados.',
      en: 'Full stack web application inspired by TabNews, built with a focus on web engineering best practices, APIs, and databases.',
    },
    technologies: ['JavaScript', 'Node.js', 'SQL', 'APIs REST'],
    liveUrl: undefined,
    repoUrl: 'https://github.com/EdmarAraujoDev/clone-tabnews',
    imageUrl: undefined,
    accentColor: '#4ade80',
  },
  {
    id: 'strong-performance',
    name: 'Strong Performance',
    category: {
      pt: 'Experiência Web & 3D Automotiva',
      en: 'Automotive Web & 3D Experience',
    },
    description: {
      pt: 'Site institucional com experiência 3D interativa.',
      en: 'Institutional website featuring an interactive 3D experience.',
    },
    technologies: ['HTML5', 'CSS3', 'JavaScript', 'Three.js', 'GSAP'],
    liveUrl: 'https://www.strongperformance.com.br/',
    repoUrl: undefined,
    imageUrl: undefined,
    accentColor: '#f97316',
  },
  {
    id: 'oficina-maralex',
    name: 'Oficina Maralex',
    category: {
      pt: 'Presença Digital Responsiva',
      en: 'Responsive Digital Presence',
    },
    description: {
      pt: 'Site responsivo com integração ao WhatsApp e Google Maps.',
      en: 'Responsive website with WhatsApp and Google Maps integration.',
    },
    technologies: ['HTML5', 'CSS3', 'JavaScript'],
    liveUrl: 'https://www.oficinamaralex.com.br/',
    repoUrl: undefined,
    imageUrl: undefined,
    accentColor: '#38bdf8',
  },
  {
    id: 'e-commerce',
    name: 'E-commerce',
    category: {
      pt: 'Sistema Comercial & Banco de Dados',
      en: 'Commercial System & Database',
    },
    description: {
      pt: 'Sistema comercial com catálogo de produtos, checkout e integração com banco de dados.',
      en: 'Commercial system with product catalog, checkout, and database integration.',
    },
    technologies: ['HTML5', 'CSS3', 'JavaScript', 'MySQL', 'SQL'],
    liveUrl: undefined,
    repoUrl: undefined,
    imageUrl: undefined,
    accentColor: '#a855f7',
  },
];
