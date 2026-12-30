export type GoalId =
  | 'BNB'
  | 'CAIXA'
  | 'BB'
  | 'INSS'
  | 'PRF_ADM'
  | 'MPSP'
  | 'TJSP'
  | 'ENEM'
  | 'OUTRO';

export type QuestionType = 'multipla' | 'certo_errado';

export interface Question {
  id: string;
  origem: string;
  banca: string;
  ano: number;
  cargo?: string;
  orgao?: string;
  materia: string;
  assunto: string;
  objetivos?: GoalId[];
  tipo?: QuestionType;
  textoApoio?: string;
  enunciado: string;
  alternativas: string[];
  imagens?: string[];
  respostaCorreta: number;
  explicacao?: string;
  oficial: boolean;
  fonte?: string;
  language?: string;
  examId?: string;
}

export interface QuestionRecord {
  questionId: string;
  materia: string;
  assunto: string;
  nivelRevisao: number;
  tentativas: number;
  acertos: number;
  erros: number;
  ultimaResposta: string;
  proximaRevisao: string;
  acertouUltima?: boolean;
}

export interface ImportedExam {
  examId: string;
  nomeArquivo: string;
  banca: string;
  orgao: string;
  ano: number;
  urlOficial: string;
  questionCount: number;
  createdAt: string;
}

export interface MockExamResult {
  id: string;
  goal: GoalId;
  total: number;
  correct: number;
  durationSeconds: number;
  bySubject: Record<string, { total: number; correct: number }>;
  createdAt: string;
}

export interface AchievementDef {
  id: string;
  title: string;
  metric: string;
  icon: 'flame' | 'target' | 'book' | 'refresh' | 'trending' | 'award';
  check: (state: AppState) => boolean;
}

export interface TrailNode {
  id: string;
  goalId: GoalId;
  materia: string;
  assunto: string;
  shortTitle: string;
  iconKey: string;
  disciplineFilter?: string;
  order: number;
}

export type AccentColor = 'violet' | 'blue' | 'emerald' | 'rose' | 'amber';

export interface UserProfileData {
  name: string;
  goal: GoalId;
  dailyMinutes: number;
  dailyQuestionsGoal: number;
  theme: 'dark' | 'light';
  notificationsEnabled: boolean;
  onboardingDone: boolean;
  authChoiceDone?: boolean;
  photoDataUrl?: string;
  accentColor?: AccentColor;
  soundEnabled?: boolean;
  vibrationEnabled?: boolean;
}

export interface AppState {
  profile: UserProfileData;
  xp: number;
  streak: number;
  longestStreak: number;
  lastStudyDate: string;
  todayDate: string;
  todayAnswered: number;
  todayCorrect: number;
  reviewsCompletedToday: number;
  totalAnswered: number;
  totalCorrect: number;
  lessonsCompleted: number;
  completedNodeIds: string[];
  achievementIds: string[];
  records: Record<string, QuestionRecord>;
  importedExams: ImportedExam[];
  importedQuestions: Question[];
  mockHistory: MockExamResult[];
  enemCache: Question[];
  enemYears: number[];
  subjectBaseline: Record<string, number>;
  studyHistory: { date: string; answered: number; correct: number }[];
}

export type ActiveTab = 'inicio' | 'trilha' | 'questoes' | 'revisao' | 'perfil';

export type SessionMode = 'lesson' | 'practice' | 'review' | 'mock';

export interface ActiveSession {
  mode: SessionMode;
  title: string;
  subtitle?: string;
  nodeId?: string;
  questions: Question[];
  timeLimitSeconds?: number;
  goal?: GoalId;
  showFeedbackImmediately: boolean;
}

export interface SessionSummary {
  mode: SessionMode;
  title: string;
  nodeId?: string;
  total: number;
  correct: number;
  wrong: number;
  skipped: number;
  durationSeconds: number;
  xpEarned: number;
  wrongQuestions: Question[];
  weakSubjects: { materia: string; wrong: number; total: number }[];
  unlockedNext?: boolean;
  bySubject: Record<string, { total: number; correct: number }>;
  answers: Record<string, number>;
  questions: Question[];
}
