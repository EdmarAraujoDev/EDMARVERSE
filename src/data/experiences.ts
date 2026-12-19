import type { ExperienceItem } from '../types/portfolio';

export const experiencesData: ExperienceItem[] = [
  {
    id: 'freelance-tech',
    sector: { pt: 'Autônomo / Freelancer em Tecnologia', en: 'Independent Tech Freelancer' },
    organization: undefined,
    role: {
      pt: 'Desenvolvimento de Sites, Suporte Técnico e Infraestrutura',
      en: 'Web Development, Technical Support & Infrastructure',
    },
    period: {
      pt: 'Desde Fevereiro de 2022',
      en: 'Since February 2022',
    },
    summary: {
      pt: 'Atuação independente desenvolvendo sites e soluções digitais, aliada a serviços práticos de manutenção de computadores, instalação de câmeras de segurança e suporte técnico.',
      en: 'Independent practice building websites and digital solutions alongside computer maintenance, security camera installation, and hands-on technical support.',
    },
    responsibilities: [
      {
        pt: 'Desenvolvimento de sites modernos, responsivos e voltados à presença digital',
        en: 'Development of modern, responsive websites tailored to digital presence',
      },
      {
        pt: 'Aplicação de tecnologias web (HTML, CSS, JS, TS, React) e ferramentas de IA no desenvolvimento',
        en: 'Applying web technologies (HTML, CSS, JS, TS, React) and AI development tools',
      },
      {
        pt: 'Manutenção preventiva e corretiva de computadores e hardware',
        en: 'Preventive and corrective computer and hardware maintenance',
      },
      {
        pt: 'Instalação e configuração de sistemas de câmeras de segurança',
        en: 'Installation and configuration of security camera systems',
      },
      {
        pt: 'Atendimento e suporte técnico direto a clientes',
        en: 'Direct client troubleshooting and technical support',
      },
    ],
    accentColor: '#38bdf8',
  },
  {
    id: 'construction',
    sector: { pt: 'Construção Civil & Eletrotécnica', en: 'Civil Construction & Electrotechnics' },
    organization: undefined,
    role: {
      pt: 'Sócio, Construtor e Técnico em Eletrotécnica',
      en: 'Partner, Builder & Electrotechnical Technician',
    },
    period: undefined,
    summary: {
      pt: 'Atuação como sócio e construtor unindo planejamento de atividades, coordenação de equipes em obra e aplicação técnica como Técnico em Eletrotécnica.',
      en: 'Acting as partner and builder combining project planning, field team coordination, and hands-on Electrotechnical Technician expertise.',
    },
    responsibilities: [
      {
        pt: 'Atuação como sócio e construtor na condução e acompanhamento de obras',
        en: 'Serving as partner and builder overseeing construction execution',
      },
      {
        pt: 'Aplicação técnica em sistemas e infraestrutura elétrica (Técnico em Eletrotécnica)',
        en: 'Technical application in electrical systems and infrastructure (Electrotechnical Technician)',
      },
      {
        pt: 'Planejamento de atividades, cronogramas e etapas de execução',
        en: 'Planning activities, schedules, and execution milestones',
      },
      {
        pt: 'Organização de equipes, otimização de processos e uso de ferramentas para melhorar a execução',
        en: 'Team organization, process optimization, and leveraging tools to improve execution',
      },
    ],
    accentColor: '#fbbf24',
  },
  {
    id: 'real-estate',
    sector: { pt: 'Mercado Imobiliário', en: 'Real Estate Market' },
    organization: 'Escolha Ideal Imóveis',
    role: {
      pt: 'Atuação Comercial, Contratos e Gestão',
      en: 'Commercial Operations, Contracts & Management',
    },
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
];
