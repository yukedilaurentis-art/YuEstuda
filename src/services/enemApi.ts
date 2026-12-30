import { Question } from '../types';
import { normalizeSubjectLabel } from '../data/constants';

export const ENEM_API = 'https://api.enem.dev/v1';

interface RawEnemAlternative {
  letter?: string;
  text?: string | null;
  file?: string | null;
  isCorrect?: boolean;
}

interface RawEnemQuestion {
  title?: string;
  index?: number;
  year?: number;
  language?: string | null;
  discipline?: string | null;
  context?: string | null;
  files?: string[];
  correctAlternative?: string | null;
  alternativesIntroduction?: string | null;
  alternatives?: RawEnemAlternative[];
}

export function normalizarQuestaoEnem(q: RawEnemQuestion): Question | null {
  if (!q || !Array.isArray(q.alternatives) || q.alternatives.length < 2 || !q.correctAlternative) {
    return null;
  }
  // Ignore annulled or incomplete alternatives
  const hasBlankAll = q.alternatives.every((a) => !(a.text && a.text.trim()) && !a.file);
  if (hasBlankAll) return null;

  const correta = q.alternatives.findIndex((a) => a.letter === q.correctAlternative);
  if (correta < 0) return null;

  const alternativas = q.alternatives.map((a) => {
    const t = (a.text || '').trim();
    if (t) return t;
    if (a.file && !String(a.file).includes('broken-image')) return `Alternativa ${a.letter || ''}`.trim();
    return '';
  });

  // Ignore if any alternative is completely empty
  if (alternativas.some((alt) => alt.length === 0)) return null;

  const enunciado = (q.alternativesIntroduction || q.title || 'Responda à questão').trim();
  const context = (q.context || '').trim();
  const imagens = (q.files || [])
    .map((u) => String(u))
    .filter((url) => url.startsWith('http') && !url.includes('broken-image'));

  const disciplineRaw = q.discipline || 'ENEM';
  const materia = normalizeSubjectLabel(disciplineRaw);

  return {
    id: `enem-${q.year}-${q.index}-${q.language || 'geral'}`,
    origem: `ENEM ${q.year}`,
    banca: 'INEP',
    ano: Number(q.year) || 2023,
    materia,
    assunto: materia,
    objetivos: ['ENEM'],
    tipo: 'multipla',
    textoApoio: context,
    enunciado,
    alternativas,
    imagens,
    respostaCorreta: correta,
    explicacao: '',
    oficial: true,
    fonte: 'https://api.enem.dev/v1',
    language: q.language || undefined,
  };
}

let lastFetchTime = 0;
async function politeDelay() {
  const now = Date.now();
  const delta = now - lastFetchTime;
  if (delta < 350) {
    await new Promise((r) => setTimeout(r, 350 - delta));
  }
  lastFetchTime = Date.now();
}

export async function buscarAnosEnem(): Promise<number[]> {
  try {
    await politeDelay();
    const res = await fetch(`${ENEM_API}/exams`, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error('Falha ao listar anos do ENEM');
    const data = await res.json();
    const list = Array.isArray(data) ? data : data?.exams || [];
    const years = list
      .map((item: { year?: number }) => Number(item?.year))
      .filter((y: number) => Number.isFinite(y) && y >= 2009)
      .sort((a: number, b: number) => b - a);
    return years.length > 0 ? years : [2023, 2022, 2021, 2020];
  } catch {
    return [];
  }
}

export async function buscarQuestoesEnem(
  ano: number,
  limite = 10,
  inicio = 0,
  disciplina = ''
): Promise<Question[]> {
  await politeDelay();
  const parametros = new URLSearchParams({
    limit: String(limite),
    offset: String(inicio),
  });
  if (disciplina) parametros.set('discipline', disciplina);
  const resposta = await fetch(`${ENEM_API}/exams/${ano}/questions?${parametros}`, {
    signal: AbortSignal.timeout(10000),
  });
  if (!resposta.ok) {
    throw new Error('Não foi possível buscar questões do ENEM agora');
  }
  const dados = await resposta.json();
  return (dados.questions || []).map(normalizarQuestaoEnem).filter(Boolean) as Question[];
}

export async function buscarQuestaoEnemUnica(ano: number, indice: number): Promise<Question | null> {
  await politeDelay();
  const resposta = await fetch(`${ENEM_API}/exams/${ano}/questions/${indice}`, {
    signal: AbortSignal.timeout(10000),
  });
  if (!resposta.ok) {
    throw new Error('Não foi possível buscar esta questão do ENEM agora');
  }
  const dados = await resposta.json();
  return normalizarQuestaoEnem(dados);
}
