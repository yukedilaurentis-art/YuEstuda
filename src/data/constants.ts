import { AchievementDef, AppState, GoalId, TrailNode } from '../types';

export const GOALS: { id: GoalId; label: string; short: string; bancas: string[] }[] = [
  { id: 'BNB', label: 'Banco do Nordeste', short: 'BNB', bancas: ['Cesgranrio', 'FGV', 'Cebraspe'] },
  { id: 'CAIXA', label: 'Caixa', short: 'Caixa', bancas: ['Cesgranrio', 'Cebraspe'] },
  { id: 'BB', label: 'Banco do Brasil', short: 'BB', bancas: ['Cesgranrio', 'FCC'] },
  { id: 'INSS', label: 'INSS', short: 'INSS', bancas: ['Cebraspe', 'FCC'] },
  { id: 'PRF_ADM', label: 'PRF Administrativo', short: 'PRF Adm', bancas: ['Cebraspe', 'FGV'] },
  { id: 'MPSP', label: 'MPSP', short: 'MPSP', bancas: ['Vunesp', 'FGV'] },
  { id: 'TJSP', label: 'TJ-SP', short: 'TJ-SP', bancas: ['Vunesp'] },
  { id: 'ENEM', label: 'ENEM', short: 'ENEM', bancas: ['INEP'] },
  { id: 'OUTRO', label: 'Outro concurso', short: 'Outro', bancas: ['FGV', 'Cebraspe', 'FCC', 'Vunesp', 'Cesgranrio'] },
];

export const FONTES_OFICIAIS = [
  {
    nome: 'INEP, provas e gabaritos do ENEM',
    sigla: 'INEP',
    url: 'https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enem/provas-e-gabaritos',
  },
  {
    nome: 'API pública do ENEM',
    sigla: 'ENEM API',
    url: 'https://api.enem.dev/v1/exams',
  },
  {
    nome: 'FGV Conhecimento, concursos',
    sigla: 'FGV',
    url: 'https://conhecimento.fgv.br/concursos',
  },
  {
    nome: 'Cebraspe, concursos',
    sigla: 'Cebraspe',
    url: 'https://www.cebraspe.org.br/concursos/',
  },
  {
    nome: 'FCC, concursos',
    sigla: 'FCC',
    url: 'https://www.concursosfcc.com.br/',
  },
  {
    nome: 'Vunesp, concursos',
    sigla: 'Vunesp',
    url: 'https://www.vunesp.com.br/',
  },
  {
    nome: 'Cesgranrio, concursos',
    sigla: 'Cesgranrio',
    url: 'https://www.cesgranrio.org.br/concursos',
  },
  {
    nome: 'Concurso Nacional Unificado',
    sigla: 'CNU',
    url: 'https://www.gov.br/concursonacional',
  },
];

export const INTERVALOS_REVISAO = [0, 1, 3, 7, 15, 30];

export const DISCIPLINE_LABELS: Record<string, string> = {
  linguagens: 'Linguagens',
  'ciencias-humanas': 'Ciências Humanas',
  'ciencias-natureza': 'Ciências da Natureza',
  matematica: 'Matemática',
};

export function normalizeSubjectLabel(materia: string): string {
  const key = materia.trim().toLowerCase();
  if (DISCIPLINE_LABELS[key]) return DISCIPLINE_LABELS[key];
  return materia.trim() || 'Geral';
}

export const SUBJECT_LIST = [
  'Língua Portuguesa',
  'Raciocínio Lógico',
  'Matemática',
  'Informática',
  'Conhecimentos Bancários',
  'Atualidades',
  'Direito Constitucional',
  'Direito Administrativo',
  'Direito Previdenciário',
  'Legislação de Trânsito',
  'Direito Penal e Processual',
  'Normas da Corregedoria',
  'Linguagens',
  'Ciências Humanas',
  'Ciências da Natureza',
];

export const DAILY_MINUTES_OPTIONS = [10, 15, 20, 30, 45, 60];

export function minutesToDailyQuestions(minutes: number): number {
  if (minutes <= 10) return 5;
  if (minutes <= 15) return 10;
  if (minutes <= 20) return 15;
  if (minutes <= 30) return 20;
  if (minutes <= 45) return 30;
  return 40;
}

const COMMON_CONCURSO_SUBJECTS: {
  materia: string;
  assuntos: string[];
  iconKey: string;
}[] = [
  {
    materia: 'Língua Portuguesa',
    assuntos: ['Interpretação de Texto', 'Sintaxe e Pontuação', 'Verbos e Concordância'],
    iconKey: 'book',
  },
  {
    materia: 'Raciocínio Lógico',
    assuntos: ['Proposições e Conectivos', 'Tabela-Verdade', 'Porcentagem e Proporção'],
    iconKey: 'sigma',
  },
  {
    materia: 'Informática',
    assuntos: ['Segurança da Informação', 'Redes e Navegadores', 'Editores e Planilhas'],
    iconKey: 'cpu',
  },
  {
    materia: 'Atualidades',
    assuntos: ['Economia e Sociedade', 'Sustentabilidade e Tecnologia'],
    iconKey: 'globe',
  },
];

function buildConcursoTrail(
  goalId: GoalId,
  extras: { materia: string; assuntos: string[]; iconKey: string }[]
): TrailNode[] {
  const nodes: TrailNode[] = [];
  let order = 0;

  // Put Português and Raciocínio Lógico first, then specific extras, then Informática & Atualidades
  const ordered = [
    COMMON_CONCURSO_SUBJECTS[0],
    COMMON_CONCURSO_SUBJECTS[1],
    ...extras,
    COMMON_CONCURSO_SUBJECTS[2],
    COMMON_CONCURSO_SUBJECTS[3],
  ];

  for (const group of ordered) {
    for (const assunto of group.assuntos) {
      nodes.push({
        id: `${goalId.toLowerCase()}-${order}-${assunto
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')}`,
        goalId,
        materia: group.materia,
        assunto,
        shortTitle: assunto,
        iconKey: group.iconKey,
        order,
      });
      order++;
    }
  }
  return nodes;
}

export const TRAILS_BY_GOAL: Record<GoalId, TrailNode[]> = {
  BNB: buildConcursoTrail('BNB', [
    {
      materia: 'Conhecimentos Bancários',
      assuntos: ['Sistema Financeiro Nacional', 'Produtos e Serviços Bancários', 'Política Monetária e Crédito'],
      iconKey: 'landmark',
    },
    {
      materia: 'Matemática',
      assuntos: ['Juros Simples e Compostos', 'Análise Combinatória'],
      iconKey: 'calculator',
    },
  ]),
  CAIXA: buildConcursoTrail('CAIXA', [
    {
      materia: 'Conhecimentos Bancários',
      assuntos: ['Sistema Financeiro Nacional', 'Produtos e Serviços Bancários', 'Atendimento e Ética Bancária'],
      iconKey: 'landmark',
    },
    {
      materia: 'Matemática',
      assuntos: ['Juros Simples e Compostos', 'Estatística Básica'],
      iconKey: 'calculator',
    },
  ]),
  BB: buildConcursoTrail('BB', [
    {
      materia: 'Conhecimentos Bancários',
      assuntos: ['Sistema Financeiro Nacional', 'Mercado Financeiro e Câmbio', 'Produtos e Serviços Bancários'],
      iconKey: 'landmark',
    },
    {
      materia: 'Matemática',
      assuntos: ['Juros Simples e Compostos', 'Funções e Sequências'],
      iconKey: 'calculator',
    },
  ]),
  INSS: buildConcursoTrail('INSS', [
    {
      materia: 'Direito Previdenciário',
      assuntos: ['Seguridade Social', 'Segurados e Beneficiários', 'Benefícios Previdenciários'],
      iconKey: 'shield',
    },
    {
      materia: 'Direito Constitucional',
      assuntos: ['Direitos Fundamentais', 'Administração Pública'],
      iconKey: 'scale',
    },
    {
      materia: 'Direito Administrativo',
      assuntos: ['Princípios Administrativos', 'Atos Administrativos'],
      iconKey: 'briefcase',
    },
  ]),
  PRF_ADM: buildConcursoTrail('PRF_ADM', [
    {
      materia: 'Direito Administrativo',
      assuntos: ['Princípios Administrativos', 'Atos Administrativos', 'Licitações e Contratos'],
      iconKey: 'briefcase',
    },
    {
      materia: 'Direito Constitucional',
      assuntos: ['Direitos Fundamentais', 'Segurança Pública'],
      iconKey: 'scale',
    },
    {
      materia: 'Legislação de Trânsito',
      assuntos: ['Código de Trânsito Brasileiro', 'Infrações e Penalidades'],
      iconKey: 'shield',
    },
  ]),
  MPSP: buildConcursoTrail('MPSP', [
    {
      materia: 'Direito Constitucional',
      assuntos: ['Direitos Fundamentais', 'Ministério Público'],
      iconKey: 'scale',
    },
    {
      materia: 'Direito Administrativo',
      assuntos: ['Princípios Administrativos', 'Servidores Públicos'],
      iconKey: 'briefcase',
    },
    {
      materia: 'Direito Penal e Processual',
      assuntos: ['Crimes contra a Administração', 'Princípios do Processo Penal'],
      iconKey: 'shield',
    },
  ]),
  TJSP: buildConcursoTrail('TJSP', [
    {
      materia: 'Direito Constitucional',
      assuntos: ['Direitos Fundamentais', 'Poder Judiciário'],
      iconKey: 'scale',
    },
    {
      materia: 'Direito Administrativo',
      assuntos: ['Princípios Administrativos', 'Improbidade Administrativa'],
      iconKey: 'briefcase',
    },
    {
      materia: 'Normas da Corregedoria',
      assuntos: ['Atos de Ofício e Processos', 'Prazos e Expediente'],
      iconKey: 'book',
    },
  ]),
  ENEM: [
    {
      id: 'enem-0-linguagens-interpreta',
      goalId: 'ENEM',
      materia: 'Linguagens',
      assunto: 'Interpretação e Gêneros Textuais',
      shortTitle: 'Interpretação e Gêneros',
      iconKey: 'book',
      disciplineFilter: 'linguagens',
      order: 0,
    },
    {
      id: 'enem-1-linguagens-literatura',
      goalId: 'ENEM',
      materia: 'Linguagens',
      assunto: 'Literatura e Norma Culta',
      shortTitle: 'Literatura e Norma',
      iconKey: 'book',
      disciplineFilter: 'linguagens',
      order: 1,
    },
    {
      id: 'enem-2-humanas-historia',
      goalId: 'ENEM',
      materia: 'Ciências Humanas',
      assunto: 'História e Cidadania',
      shortTitle: 'História e Cidadania',
      iconKey: 'globe',
      disciplineFilter: 'ciencias-humanas',
      order: 2,
    },
    {
      id: 'enem-3-humanas-geografia',
      goalId: 'ENEM',
      materia: 'Ciências Humanas',
      assunto: 'Geografia e Atualidades',
      shortTitle: 'Geografia e Atualidades',
      iconKey: 'globe',
      disciplineFilter: 'ciencias-humanas',
      order: 3,
    },
    {
      id: 'enem-4-natureza-biologia',
      goalId: 'ENEM',
      materia: 'Ciências da Natureza',
      assunto: 'Ecologia e Biologia',
      shortTitle: 'Ecologia e Biologia',
      iconKey: 'flask',
      disciplineFilter: 'ciencias-natureza',
      order: 4,
    },
    {
      id: 'enem-5-natureza-fisica-quimica',
      goalId: 'ENEM',
      materia: 'Ciências da Natureza',
      assunto: 'Física e Química',
      shortTitle: 'Física e Química',
      iconKey: 'flask',
      disciplineFilter: 'ciencias-natureza',
      order: 5,
    },
    {
      id: 'enem-6-matematica-razoes',
      goalId: 'ENEM',
      materia: 'Matemática',
      assunto: 'Porcentagem, Funções e Gráficos',
      shortTitle: 'Funções e Gráficos',
      iconKey: 'sigma',
      disciplineFilter: 'matematica',
      order: 6,
    },
    {
      id: 'enem-7-matematica-geometria',
      goalId: 'ENEM',
      materia: 'Matemática',
      assunto: 'Geometria e Probabilidade',
      shortTitle: 'Geometria e Probabilidade',
      iconKey: 'calculator',
      disciplineFilter: 'matematica',
      order: 7,
    },
  ],
  OUTRO: buildConcursoTrail('OUTRO', [
    {
      materia: 'Direito Constitucional',
      assuntos: ['Direitos Fundamentais', 'Administração Pública'],
      iconKey: 'scale',
    },
    {
      materia: 'Direito Administrativo',
      assuntos: ['Princípios Administrativos', 'Atos Administrativos'],
      iconKey: 'briefcase',
    },
  ]),
};

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'streak-3',
    title: 'Ritmo inicial',
    metric: '3 dias seguidos',
    icon: 'flame',
    check: (s) => s.longestStreak >= 3,
  },
  {
    id: 'streak-7',
    title: 'Semana firme',
    metric: '7 dias seguidos',
    icon: 'flame',
    check: (s) => s.longestStreak >= 7,
  },
  {
    id: 'questions-10',
    title: 'Primeiros passos',
    metric: '10 questões respondidas',
    icon: 'target',
    check: (s) => s.totalAnswered >= 10,
  },
  {
    id: 'questions-50',
    title: 'Constância',
    metric: '50 questões respondidas',
    icon: 'target',
    check: (s) => s.totalAnswered >= 50,
  },
  {
    id: 'questions-100',
    title: 'Centena',
    metric: '100 questões respondidas',
    icon: 'award',
    check: (s) => s.totalAnswered >= 100,
  },
  {
    id: 'lessons-3',
    title: 'Trilha em movimento',
    metric: '3 lições concluídas',
    icon: 'book',
    check: (s) => s.lessonsCompleted >= 3,
  },
  {
    id: 'lessons-10',
    title: 'Foco total',
    metric: '10 lições concluídas',
    icon: 'book',
    check: (s) => s.lessonsCompleted >= 10,
  },
  {
    id: 'reviews-clean',
    title: 'Revisões em dia',
    metric: 'Revisões vencidas zeradas',
    icon: 'refresh',
    check: (s) => {
      const vals = Object.values(s.records);
      if (vals.length === 0) return false;
      const now = Date.now();
      return vals.every((r) => new Date(r.proximaRevisao).getTime() > now);
    },
  },
  {
    id: 'subject-improved',
    title: 'Evolução na matéria',
    metric: 'Subiu +10% em uma matéria',
    icon: 'trending',
    check: (s) => {
      const stats: Record<string, { acertos: number; tentativas: number }> = {};
      for (const r of Object.values(s.records)) {
        if (!stats[r.materia]) stats[r.materia] = { acertos: 0, tentativas: 0 };
        stats[r.materia].acertos += r.acertos;
        stats[r.materia].tentativas += r.tentativas;
      }
      return Object.entries(stats).some(([mat, st]) => {
        if (st.tentativas < 5) return false;
        const pct = Math.round((st.acertos / st.tentativas) * 100);
        const base = s.subjectBaseline[mat];
        return typeof base === 'number' && pct >= base + 10;
      });
    },
  },
];

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayISO(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function createInitialState(): AppState {
  return {
    profile: {
      name: '',
      goal: 'BNB',
      dailyMinutes: 15,
      dailyQuestionsGoal: 10,
      theme: 'dark',
      notificationsEnabled: false,
      onboardingDone: false,
    },
    xp: 0,
    streak: 0,
    longestStreak: 0,
    lastStudyDate: '',
    todayDate: getTodayISO(),
    todayAnswered: 0,
    todayCorrect: 0,
    reviewsCompletedToday: 0,
    totalAnswered: 0,
    totalCorrect: 0,
    lessonsCompleted: 0,
    completedNodeIds: [],
    achievementIds: [],
    records: {},
    importedExams: [],
    importedQuestions: [],
    mockHistory: [],
    enemCache: [],
    enemYears: [],
    subjectBaseline: {},
    studyHistory: [],
  };
}
