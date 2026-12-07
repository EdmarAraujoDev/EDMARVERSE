# Edmar Araújo — Digital Universe

> **EDMAR ARAÚJO — SOFTWARE ENGINEER**  
> *"Building. Learning. Evolving."*  
> *"Cada conhecimento é uma estrela. Cada conquista, um novo horizonte."*

Portfólio profissional 3D interativo construído com o conceito de **Sistema Solar Digital**, desenvolvido em **React, TypeScript, Vite, Tailwind CSS, Framer Motion, Three.js e React Three Fiber**.

---

## Visão Geral da Experiência

- **Sol Central (Identidade):** Esfera 3D com shader GLSL de plasma animado, coroa luminosa, partículas solares e iluminação dinâmica sobre os planetas.
- **4 Planetas Orbitais Interativos:**
  - **Sobre Mim:** Trajetória, transição para a tecnologia, visão de carreira e formação principal.
  - **Experiência:** Mercado imobiliário (*Escolha Ideal Imóveis*), construção civil e desenvolvimento web/digital.
  - **Objetivos:** Graduação em Engenharia de Software, aprofundamento em IA, Machine Learning, LLMs, RAG, agentes de IA, inglês avançado e pós-graduação.
  - **Cursos Extras:** Coddy Tech, Coddy, curso.dev (Filipe Deschamps), Mimo e Rocketseat — com filtro por status editável (`Concluído`, `Em andamento`, `Planejado`).
- **Constelações de Tecnologias:** Estrelas interligadas em 5 categorias (*Linguagens*, *Desenvolvimento*, *Banco de Dados*, *Ferramentas* e *Inteligência Artificial*) com classificação realista de familiaridade (*Conhecimentos utilizados*, *Fundamentos estudados* e *Tecnologias em aprendizado*).
- **Linha do Tempo Integrada (2019 → 2030+):** Barra horizontal no rodapé (com adaptação vertical para mobile) distinguindo etapas concluídas (verde), momento atual (azul) e objetivos futuros (roxo).
- **Projetos Profissionais:** Strong Performance, Oficina Maralex e Desafio Técnico Onfly, com links reais e objetivos técnicos.
- **Acessibilidade e Resiliência:** Suporte a `prefers-reduced-motion`, pausa automática de animações quando a aba fica oculta, controle manual de pausa das órbitas, navegação por teclado (`ESC` retorna à visão geral) e **fallback 2D interativo** quando WebGL não estiver disponível.
- **Idioma:** Alternância instantânea entre **PT / EN**.

---

## Stack Tecnológica

- **Frontend:** React 18, TypeScript (modo estrito), Vite 6, Tailwind CSS, Framer Motion, Lucide React
- **3D / WebGL:** Three.js, React Three Fiber (`@react-three/fiber`), `@react-three/drei`
- **Qualidade & Testes:** ESLint, Prettier, Vitest, Testing Library

---

## Estrutura de Pastas

```text
src/
  components/
    constellations/   # Constelações 3D interativas de tecnologias
    navigation/       # Barra de navegação superior e alternador PT/EN
    panels/           # Painéis contextuais (Planetas, Tecnologias, Jornada, Contato, Sol)
    planets/          # Planetas 3D procedurais, atmosfera Fresnel, anéis e órbitas elípticas
    projects/         # Painel de projetos profissionais
    solar-system/     # Canvas WebGL, Sol procedural, ambiente espacial, câmera e fallback 2D
    timeline/         # Linha do tempo horizontal/vertical (2019–2030+)
  data/               # Conteúdo estruturado e editável (profile, planets, experiences, etc.)
  hooks/              # Hooks de performance, responsividade e visibilidade
  lib/                # Cálculos orbitais, texturas procedurais e detecção WebGL
  styles/             # Estilos globais Tailwind e efeitos glassmorphism
  test/               # Configuração e testes automatizados (Vitest)
  types/              # Tipagens TypeScript rigorosas
```

---

## Como Editar os Dados do Portfólio

Todo o conteúdo do portfólio está desacoplado da interface na pasta `src/data/`:

- `src/data/profile.ts`: Nome, apresentação, instituição da graduação e links (`email` e `website` estão preparados como `undefined` para edição segura).
- `src/data/experiences.ts`: Experiências profissionais e períodos opcionais.
- `src/data/objectives.ts`: Objetivos acadêmicos, de engenharia e Inteligência Artificial.
- `src/data/courses.ts`: Cursos complementares, status (`completed`, `in_progress`, `planned`), períodos e URLs de certificado opcionais.
- `src/data/technologies.ts`: Estrelas, categorias, conexões das constelações e níveis de familiaridade (`used`, `fundamentals`, `learning`).
- `src/data/projects.ts`: Projetos, descrições, links e campo opcional `imageUrl`.
- `src/data/timeline.ts`: Marcos da linha do tempo (`completed`, `current`, `future`).

---

## Instalação e Execução Local

Pré-requisitos: **Node.js 20+** e **npm**.

```bash
# 1. Instalar dependências
npm install

# 2. Iniciar servidor de desenvolvimento
npm run dev

# 3. Verificar tipos TypeScript
npm run typecheck

# 4. Executar lint
npm run lint

# 5. Executar testes automatizados
npm run test

# 6. Gerar build de produção
npm run build

# 7. Pré-visualizar build de produção localmente
npm run preview
```

---

## Publicação na Vercel

O projeto utiliza arquitetura **100% frontend estática com Vite**, sem dependência de arquivos locais ou backend obrigatório:

- **Framework Preset:** `Vite`
- **Node.js Version:** `20.x` (ou superior)
- **Install Command:** `npm install`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Variáveis de ambiente:** Nenhuma variável obrigatória (veja `.env.example` para referência opcional).

---

## Publicação no GitHub

1. Inicialize o repositório Git (`git init`), adicione os arquivos (`git add .`) e crie commits descritivos.
2. O arquivo `.gitignore` já exclui `node_modules/`, `dist/`, `.env*` e caches temporários.
3. Conecte ao seu repositório remoto no GitHub e faça o push apenas após revisar suas alterações.
