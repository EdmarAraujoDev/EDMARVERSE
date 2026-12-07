import type { ProjectItem } from '../types/portfolio';

export const projectsData: ProjectItem[] = [
  {
    id: 'strong-performance',
    name: 'Strong Performance',
    category: {
      pt: 'Experiência Web & 3D Automotiva',
      en: 'Automotive Web & 3D Experience',
    },
    description: {
      pt: 'Site para oficina automotiva com experiência visual diferenciada e animação 3D de automóvel sincronizada com a rolagem.',
      en: 'Automotive workshop website featuring a distinctive visual experience and scroll-synchronized 3D vehicle animation.',
    },
    objective: {
      pt: 'Apresentar a marca Strong Performance no ambiente digital com forte impacto visual, navegação fluida e foco em presença profissional.',
      en: 'Present the Strong Performance brand digitally with strong visual impact, smooth navigation, and professional positioning.',
    },
    technologies: ['Web Frontend', 'Animação 3D em Rolagem', 'Design Responsivo'],
    features: [
      {
        pt: 'Animação 3D de automóvel integrada à rolagem da página',
        en: 'Scroll-driven 3D automobile animation',
      },
      {
        pt: 'Identidade visual moderna voltada ao setor automotivo',
        en: 'Modern visual identity tailored to the automotive sector',
      },
      {
        pt: 'Publicação ativa em produção na web',
        en: 'Published and live in production on the web',
      },
    ],
    liveUrl: 'https://strongperformance.com.br',
    repoUrl: 'https://github.com/EdmarAraujoDev/strong-performance-site',
    imageUrl: undefined,
    accentColor: '#f97316',
  },
  {
    id: 'oficina-maralex',
    name: 'Oficina Maralex',
    category: {
      pt: 'Presença Digital Automotiva',
      en: 'Automotive Digital Presence',
    },
    description: {
      pt: 'Projeto de presença digital desenvolvido para oficina automotiva, estruturando serviços, posicionamento e contato online.',
      en: 'Digital presence project built for an automotive workshop, structuring services, brand positioning, and online contact.',
    },
    objective: {
      pt: 'Fortalecer a visibilidade da Oficina Maralex na internet com comunicação clara e acesso rápido aos serviços.',
      en: 'Strengthen Oficina Maralex’s online visibility with clear communication and quick access to services.',
    },
    technologies: ['HTML', 'CSS', 'JavaScript', 'Web Responsiva'],
    features: [
      {
        pt: 'Estrutura digital voltada para apresentação institucional e serviços automotivos',
        en: 'Digital structure focused on institutional presentation and automotive services',
      },
      {
        pt: 'Interface organizada e adaptada para diferentes dispositivos',
        en: 'Organized interface adapted for multiple screen sizes',
      },
      {
        pt: 'Site publicado em domínio próprio',
        en: 'Live website published on custom domain',
      },
    ],
    liveUrl: 'https://oficinamaralex.com.br',
    // Campo preparado para edição caso o repositório seja tornado público
    repoUrl: undefined,
    imageUrl: undefined,
    accentColor: '#38bdf8',
  },
  {
    id: 'onfly-tech-challenge',
    name: 'Desafio Técnico Onfly',
    category: {
      pt: 'Processamento de Dados & Automação em Python',
      en: 'Python Data Processing & Automation',
    },
    description: {
      pt: 'Aplicação desenvolvida em Python para processamento de reservas e geração de relatórios JSON a partir de arquivos CSV.',
      en: 'Python application built to process reservations and generate structured JSON reports from CSV input files.',
    },
    objective: {
      pt: 'Garantir leitura confiável de arquivos CSV, precisão financeira com Decimal, cobertura de testes automatizados e validação via CI.',
      en: 'Ensure reliable CSV parsing, financial precision with Decimal, automated test coverage, and CI validation.',
    },
    technologies: ['Python', 'Pytest', 'CSV', 'JSON', 'Decimal', 'GitHub Actions'],
    features: [
      {
        pt: 'Processamento estruturado de registros de reservas a partir de CSV',
        en: 'Structured processing of reservation records from CSV files',
      },
      {
        pt: 'Cálculos com precisão decimal utilizando o módulo Decimal',
        en: 'Decimal-precision financial calculations using Python Decimal',
      },
      {
        pt: 'Geração de relatórios padronizados em formato JSON',
        en: 'Generation of standardized JSON output reports',
      },
      {
        pt: 'Suíte de testes com Pytest e pipeline automatizado no GitHub Actions',
        en: 'Test suite with Pytest and automated CI pipeline via GitHub Actions',
      },
    ],
    liveUrl: undefined,
    repoUrl: 'https://github.com/EdmarAraujoDev/Onfly-Teste-T-cnico',
    imageUrl: undefined,
    accentColor: '#a855f7',
  },
];
