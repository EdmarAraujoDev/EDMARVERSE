import type { ProfileData } from '../types/portfolio';

export const profileData: ProfileData = {
  name: 'Edmar Araújo',
  role: {
    pt: 'Engenheiro de Software',
    en: 'Software Engineer',
  },
  tagline: 'Building. Learning. Evolving.',
  subTagline: {
    pt: 'Cada conhecimento é uma estrela. Cada conquista, um novo horizonte.',
    en: 'Every piece of knowledge is a star. Every achievement, a new horizon.',
  },
  location: 'Contagem, Minas Gerais, Brasil',
  links: {
    github: 'https://github.com/EdmarAraujoDev',
    linkedin: 'https://linkedin.com/in/edmarasajunior',
    // Campos preparados para edição futura pelo titular
    email: undefined,
    website: undefined,
    resumeUrl: undefined,
  },
  about: {
    headline: {
      pt: 'Engenharia de Software, tecnologia aplicada e evolução contínua.',
      en: 'Software Engineering, applied technology, and continuous evolution.',
    },
    summary: {
      pt: 'Graduando em Engenharia de Software, com trajetória construída entre atendimento, gestão comercial, planejamento operacional na construção civil e desenvolvimento de soluções digitais.',
      en: 'Software Engineering undergraduate with a background bridging client relations, commercial management, operational planning in civil construction, and digital solution development.',
    },
    transition: {
      pt: 'A transição para a tecnologia nasce da curiosidade prática por resolver problemas reais com organização, clareza arquitetural e uso consciente de ferramentas modernas.',
      en: 'The transition into technology comes from practical curiosity to solve real problems with organization, architectural clarity, and thoughtful use of modern tools.',
    },
    engineeringFocus: {
      pt: 'Interesse sólido em Engenharia de Software, desenvolvimento web full-stack, qualidade de código, automação de processos e integração de Inteligência Artificial em fluxos de trabalho.',
      en: 'Strong interest in Software Engineering, full-stack web development, code quality, process automation, and integrating Artificial Intelligence into real workflows.',
    },
    careerVision: {
      pt: 'Evoluir continuamente como engenheiro de software, aprofundando fundamentos técnicos e construindo base consistente para atuar em projetos de maior complexidade e Engenharia de IA.',
      en: 'Continuously grow as a software engineer by deepening technical fundamentals and building a solid foundation for complex systems and AI Engineering.',
    },
    highlights: [
      {
        label: { pt: 'Formação Principal', en: 'Core Degree' },
        value: {
          pt: 'Bacharelado em Engenharia de Software (2022–2027)',
          en: 'B.Sc. in Software Engineering (2022–2027)',
        },
      },
      {
        label: { pt: 'Base Operacional', en: 'Operational Background' },
        value: {
          pt: 'Mercado Imobiliário & Construção Civil',
          en: 'Real Estate & Civil Construction',
        },
      },
      {
        label: { pt: 'Direção Técnica', en: 'Technical Direction' },
        value: {
          pt: 'Full-Stack Web, Arquitetura & Agentes de IA',
          en: 'Full-Stack Web, Architecture & AI Agents',
        },
      },
    ],
  },
  education: {
    degree: {
      pt: 'Bacharelado em Engenharia de Software',
      en: 'Bachelor of Software Engineering',
    },
    status: 'in_progress',
    expectedGraduation: '2027',
    // Campo preparado para edição pelo titular
    institution: undefined,
    focusAreas: [
      { pt: 'Fundamentos de Computação e Algoritmos', en: 'Computing Fundamentals & Algorithms' },
      {
        pt: 'Engenharia de Requisitos e Arquitetura de Software',
        en: 'Requirements Engineering & Software Architecture',
      },
      {
        pt: 'Desenvolvimento Web, APIs e Bancos de Dados',
        en: 'Web Development, APIs & Databases',
      },
      {
        pt: 'Qualidade de Software, Testes e Boas Práticas',
        en: 'Software Quality, Testing & Best Practices',
      },
    ],
  },
};
