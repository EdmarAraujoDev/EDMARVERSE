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
    instagram: undefined,
    whatsapp: 'https://wa.me/5531993824991',
    email: 'edmar.junioraraujo@gmail.com',
    website: undefined,
    resumeUrl: '/cv/curriculo-edmar-araujo.pdf',
  },
  hero: {
    greeting: {
      pt: 'Olá, eu sou',
      en: 'Hi, I am',
    },
    headlineRole: {
      pt: 'Engenheiro de Software',
      en: 'Software Engineer',
    },
    subtitle: {
      pt: 'Desenvolvedor de Software em formação, com foco em desenvolvimento Full Stack, arquitetura de software, APIs, bancos de dados, integração de sistemas e Inteligência Artificial, criando soluções digitais eficientes, escaláveis e inovadoras.',
      en: 'Software Developer in training focused on Full Stack development, software architecture, APIs, databases, systems integration, and Artificial Intelligence, building efficient, scalable, and innovative digital solutions.',
    },
    portraitUrl: '/assets/edmar-hero-cutout.png',
    credentials: [
      {
        title: { pt: 'Bacharel', en: 'Bachelor’s' },
        description: {
          pt: 'Engenharia de Software (Faculdade Pitágoras)',
          en: 'Software Engineering (Faculdade Pitágoras)',
        },
      },
      {
        title: { pt: 'Técnico', en: 'Technician' },
        description: {
          pt: 'Eletrotécnica (SENAI)',
          en: 'Electrotechnics (SENAI)',
        },
      },
      {
        title: { pt: 'Full Stack', en: 'Full Stack' },
        description: {
          pt: 'Aplicações, APIs & IA',
          en: 'Applications, APIs & AI',
        },
      },
    ],
  },
  about: {
    headline: {
      pt: 'Engenharia de Software, base técnica multidisciplinar e evolução contínua.',
      en: 'Software Engineering, multidisciplinary technical foundation, and continuous evolution.',
    },
    summary: {
      pt: 'Graduando em Engenharia de Software pela Faculdade Pitágoras, Técnico em Eletrotécnica pelo SENAI e Técnico em Computação Júnior II pela Visual.com, com atuação prática entre mercado imobiliário, construção civil, tecnologia autônoma e desenvolvimento de soluções digitais.',
      en: 'Software Engineering undergraduate at Faculdade Pitágoras, Electrotechnical Technician (SENAI), and Computing Technician Junior II (Visual.com), with hands-on experience across real estate, civil construction, independent tech services, and digital solution development.',
    },
    transition: {
      pt: 'A transição e consolidação na tecnologia nasce da vivência prática desde os estudos em hardware e computação até a aplicação de arquitetura web, automação, APIs e ferramentas modernas de Inteligência Artificial.',
      en: 'Growth in technology stems from hands-on roots in hardware and computing through web architecture, automation, APIs, and modern Artificial Intelligence workflows.',
    },
    engineeringFocus: {
      pt: 'Foco em Engenharia de Software, desenvolvimento web full-stack, código legível, resolução estruturada de problemas, APIs, bancos de dados e agentes de IA.',
      en: 'Focused on Software Engineering, full-stack web development, clean readable code, structured problem-solving, APIs, databases, and AI agents.',
    },
    careerVision: {
      pt: 'Concluir a graduação em Engenharia de Software em julho de 2027, consolidar experiência em projetos de maior complexidade e evoluir em Engenharia de Inteligência Artificial e inglês avançado.',
      en: 'Complete the Software Engineering Bachelor’s degree in July 2027, contribute to higher-complexity software projects, and advance into AI Engineering and advanced English.',
    },
    highlights: [
      {
        label: { pt: 'Graduação', en: 'Bachelor’s Degree' },
        value: {
          pt: 'Engenharia de Software — Faculdade Pitágoras (2022–2027)',
          en: 'Software Engineering — Faculdade Pitágoras (2022–2027)',
        },
      },
      {
        label: { pt: 'Formações Técnicas', en: 'Technical Degrees' },
        value: {
          pt: 'Eletrotécnica (SENAI) & Computação Jr. II (Visual.com)',
          en: 'Electrotechnics (SENAI) & Computing Jr. II (Visual.com)',
        },
      },
      {
        label: { pt: 'Atuação Atual', en: 'Current Practice' },
        value: {
          pt: 'Autônomo/Freelancer Web & Tech (desde Fev/2022)',
          en: 'Independent Web & Tech Freelancer (since Feb/2022)',
        },
      },
    ],
  },
  values: [
    {
      id: 'responsibility',
      title: { pt: 'Responsabilidade e Compromisso', en: 'Responsibility & Ownership' },
      description: {
        pt: 'Cumprimento de prazos, acompanhamento ponta a ponta e postura de dono em negociações, obras, suporte técnico e entregas de software.',
        en: 'Respecting commitments, end-to-end follow-through, and ownership across negotiations, engineering works, support, and software delivery.',
      },
      accentColor: '#fbbf24',
    },
    {
      id: 'ethics',
      title: { pt: 'Ética e Transparência', en: 'Ethics & Transparency' },
      description: {
        pt: 'Comunicação clara com clientes e equipes, clareza contratual, precisão técnica e honestidade sobre o que está dominado e o que está em evolução.',
        en: 'Clear communication with clients and teams, contractual rigor, technical honesty, and transparency regarding mastery and ongoing learning.',
      },
      accentColor: '#f59e0b',
    },
    {
      id: 'organization',
      title: { pt: 'Organização e Método', en: 'Organization & Method' },
      description: {
        pt: 'Planejamento estruturado de etapas — tanto na coordenação de equipes e processos quanto na arquitetura modular de código e versionamento.',
        en: 'Structured stage planning — from coordinating teams and field operations to modular code architecture and version control.',
      },
      accentColor: '#38bdf8',
    },
    {
      id: 'analysis',
      title: { pt: 'Análise e Resolução de Problemas', en: 'Analysis & Problem Solving' },
      description: {
        pt: 'Diagnóstico lógico de causa raiz adquirido entre hardware, eletrotécnica, operações reais e depuração de sistemas digitais.',
        en: 'Logical root-cause diagnostics built across hardware, electrotechnics, real-world operations, and software debugging.',
      },
      accentColor: '#c084fc',
    },
  ],
  education: {
    degree: {
      pt: 'Bacharelado em Engenharia de Software',
      en: 'Bachelor of Software Engineering',
    },
    status: 'in_progress',
    startDate: {
      pt: 'Fevereiro de 2022',
      en: 'February 2022',
    },
    expectedGraduation: {
      pt: 'Previsão: Julho de 2027',
      en: 'Expected: July 2027',
    },
    institution: 'Faculdade Pitágoras',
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
    credentials: [
      {
        id: 'pitagoras-swe',
        title: {
          pt: 'Bacharelado em Engenharia de Software',
          en: 'Bachelor of Software Engineering',
        },
        institution: 'Faculdade Pitágoras',
        status: 'in_progress',
        period: {
          pt: 'Início: Fevereiro de 2022 — Previsão: Julho de 2027',
          en: 'Started: February 2022 — Expected: July 2027',
        },
        details: {
          pt: 'Formação superior focada em engenharia de requisitos, estruturas de dados, arquitetura de software, desenvolvimento web, bancos de dados e qualidade.',
          en: 'Undergraduate degree focused on requirements engineering, data structures, software architecture, web development, databases, and quality.',
        },
      },
      {
        id: 'senai-electrotechnics',
        title: {
          pt: 'Técnico em Eletrotécnica',
          en: 'Electrotechnical Technician',
        },
        institution: 'SENAI',
        status: 'completed',
        period: {
          pt: 'Concluído em Fevereiro de 2018',
          en: 'Completed in February 2018',
        },
        details: {
          pt: 'Formação técnica voltada a sistemas elétricos, leitura de projetos, segurança, diagnóstico e aplicação prática na construção civil.',
          en: 'Technical qualification focused on electrical systems, blueprint reading, safety, diagnostics, and field execution in construction.',
        },
      },
      {
        id: 'visualcom-computing',
        title: {
          pt: 'Técnico em Computação Júnior II',
          en: 'Computing Technician Junior II',
        },
        institution: 'Visual.com',
        status: 'completed',
        period: {
          pt: 'Concluído em Abril de 2014',
          en: 'Completed in April 2014',
        },
        details: {
          pt: 'Base técnica inicial em informática, manutenção, arquitetura de computadores e sistemas operacionais.',
          en: 'Early technical foundation in computing, hardware maintenance, computer assembly, and operating systems.',
        },
      },
    ],
  },
};
