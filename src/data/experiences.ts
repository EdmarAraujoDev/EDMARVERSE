import type { ExperienceItem } from '../types/portfolio';

export const experiencesData: ExperienceItem[] = [
  {
    id: 'real-estate',
    sector: { pt: 'Mercado Imobiliário', en: 'Real Estate Market' },
    organization: 'Escolha Ideal Imóveis',
    role: {
      pt: 'Atuação Comercial, Contratos e Gestão',
      en: 'Commercial Operations, Contracts & Management',
    },
    // Campo preparado para edição futura caso deseje detalhar datas exatas
    period: undefined,
    summary: {
      pt: 'Experiência direta com relacionamento consultivo, condução de negociações, gestão documental e tomada de decisões comerciais.',
      en: 'Direct experience in consultative client service, negotiation leadership, contract management, and commercial decision-making.',
    },
    responsibilities: [
      {
        pt: 'Atendimento ao cliente e entendimento de necessidades',
        en: 'Client service and requirements discovery',
      },
      { pt: 'Condução de negociações imobiliárias', en: 'Leading real estate negotiations' },
      { pt: 'Elaboração e acompanhamento de contratos', en: 'Drafting and monitoring contracts' },
      {
        pt: 'Cadastro e divulgação estratégica de imóveis',
        en: 'Property listing and marketing operations',
      },
      { pt: 'Acompanhamento de pós-venda', en: 'Post-sales follow-up and support' },
      {
        pt: 'Gestão e apoio a decisões comerciais',
        en: 'Commercial management and decision-making',
      },
    ],
    accentColor: '#f97316',
  },
  {
    id: 'construction',
    sector: { pt: 'Construção Civil', en: 'Civil Construction' },
    organization: undefined,
    role: {
      pt: 'Planejamento, Execução e Otimização de Obras',
      en: 'Planning, Field Execution & Process Optimization',
    },
    period: undefined,
    summary: {
      pt: 'Vivência prática em organização operacional, coordenação de frentes de trabalho e aplicação de ferramentas digitais para ganhar previsibilidade.',
      en: 'Hands-on experience in operational organization, team coordination, and applying digital tools to improve execution predictability.',
    },
    responsibilities: [
      {
        pt: 'Planejamento de atividades e etapas de execução',
        en: 'Activity planning and execution milestones',
      },
      { pt: 'Acompanhamento de obras no dia a dia', en: 'Daily construction site monitoring' },
      { pt: 'Organização e alinhamento de equipes', en: 'Team organization and alignment' },
      { pt: 'Otimização de processos operacionais', en: 'Operational process optimization' },
      {
        pt: 'Utilização de tecnologias e ferramentas para melhorar a execução',
        en: 'Using technology and tools to improve field execution',
      },
    ],
    accentColor: '#fbbf24',
  },
  {
    id: 'development',
    sector: { pt: 'Desenvolvimento e Tecnologia', en: 'Software & Web Development' },
    organization: undefined,
    role: {
      pt: 'Desenvolvimento Web e Soluções Digitais',
      en: 'Web Development & Digital Solutions',
    },
    period: undefined,
    summary: {
      pt: 'Aplicação prática de tecnologias web modernas e ferramentas de Inteligência Artificial para criação de sites e soluções digitais.',
      en: 'Practical application of modern web technologies and Artificial Intelligence tools to build websites and digital solutions.',
    },
    responsibilities: [
      { pt: 'Criação de sites modernos e responsivos', en: 'Building modern, responsive websites' },
      {
        pt: 'Desenvolvimento de soluções digitais orientadas ao negócio',
        en: 'Developing business-oriented digital solutions',
      },
      {
        pt: 'Aplicação prática de tecnologias web (HTML, CSS, JS, TS, React)',
        en: 'Hands-on application of web technologies (HTML, CSS, JS, TS, React)',
      },
      {
        pt: 'Utilização de ferramentas de Inteligência Artificial no fluxo de desenvolvimento',
        en: 'Leveraging AI-assisted development tools in engineering workflows',
      },
    ],
    accentColor: '#38bdf8',
  },
];
