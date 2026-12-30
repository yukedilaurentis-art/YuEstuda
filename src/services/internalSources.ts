import { Question } from '../types';
import { buscarAnosEnem, buscarQuestoesEnem, buscarQuestaoEnemUnica } from './enemApi';

export type SourceName =
  | 'ENEM'
  | 'FGV'
  | 'Cebraspe'
  | 'FCC'
  | 'Vunesp'
  | 'Cesgranrio'
  | 'Inéditas';

export const SOURCE_NAMES: SourceName[] = [
  'ENEM',
  'FGV',
  'Cebraspe',
  'FCC',
  'Vunesp',
  'Cesgranrio',
  'Inéditas',
];

function shuffle<T>(arr: T[]): T[] {
  return [...arr].sort(() => Math.random() - 0.5);
}

export function formatOriginTag(q: Question): string {
  if (!q.oficial || q.banca === 'YuEstuda' || q.origem.toLowerCase().includes('inédita')) {
    return '(Inédita)';
  }
  const banca = q.banca === 'INEP' ? 'ENEM' : q.banca || q.origem;
  if (q.ano && !String(banca).includes(String(q.ano))) {
    return `(${banca} ${q.ano})`;
  }
  return `(${banca})`;
}

export function formatEnunciadoWithOrigin(q: Question): string {
  const base = (q.enunciado || '').trim();
  const tag = formatOriginTag(q);
  if (base.startsWith(tag)) return base;
  return `${tag} ${base}`;
}

async function fetchRandomEnemQuestions(
  count: number,
  cachedYears: number[],
  cachedPool: Question[]
): Promise<{ questions: Question[]; years: number[] }> {
  const existingEnem = cachedPool.filter((q) => q.banca === 'INEP' || q.origem.startsWith('ENEM'));
  if (!navigator.onLine) {
    return { questions: shuffle(existingEnem).slice(0, count), years: cachedYears };
  }

  let years = cachedYears.length > 0 ? cachedYears : await buscarAnosEnem();
  if (years.length === 0) {
    return { questions: shuffle(existingEnem).slice(0, count), years: cachedYears };
  }

  const picked: Question[] = [];
  const seen = new Set<string>();
  const target = Math.min(count, 12);

  // Batch fetch from 1–2 random years first (fast, polite to rate limits)
  const shuffledYears = shuffle(years).slice(0, 2);
  for (const year of shuffledYears) {
    if (picked.length >= target) break;
    try {
      const offset = Math.floor(Math.random() * 120);
      const batch = await buscarQuestoesEnem(year, Math.min(10, Math.max(5, target)), offset);
      for (const q of shuffle(batch)) {
        if (!seen.has(q.id)) {
          seen.add(q.id);
          picked.push(q);
        }
        if (picked.length >= target) break;
      }
    } catch {
      // Fallback gracefully to single random attempts or cache
    }
  }

  // Fill remainder with a few random single lookups if needed
  let attempts = 0;
  while (picked.length < target && attempts < 4) {
    attempts++;
    try {
      const year = years[Math.floor(Math.random() * years.length)];
      const idx = 1 + Math.floor(Math.random() * 180);
      const q = await buscarQuestaoEnemUnica(year, idx);
      if (q && !seen.has(q.id)) {
        seen.add(q.id);
        picked.push(q);
      }
    } catch {
      break;
    }
  }

  // Merge with cached ENEM questions to fulfill larger requested sizes (20, 30)
  for (const q of shuffle(existingEnem)) {
    if (picked.length >= count) break;
    if (!seen.has(q.id)) {
      seen.add(q.id);
      picked.push(q);
    }
  }

  return { questions: picked.slice(0, count), years };
}

export async function buscarQuestoesPorFontes(
  fontesEscolhidas: SourceName[],
  quantidade: number,
  allQuestions: Question[],
  cachedYears: number[],
  materiasEscolhidas: string[] = []
): Promise<{ questions: Question[]; newEnemQuestions: Question[]; years: number[]; notice?: string }> {
  const activeSources: SourceName[] = fontesEscolhidas.length > 0 ? fontesEscolhidas : ['ENEM', 'Inéditas'];
  const perSource = Math.max(2, Math.ceil(quantidade / activeSources.length) + 2);
  const subjectSet = new Set(materiasEscolhidas.map((m) => m.trim().toLowerCase()));
  const hasSubjectFilter = subjectSet.size > 0;

  const matchesSubject = (q: Question) => {
    if (!hasSubjectFilter) return true;
    return subjectSet.has((q.materia || '').trim().toLowerCase());
  };

  let newEnemQuestions: Question[] = [];
  let years = cachedYears;
  const collected: Question[] = [];

  for (const fonte of activeSources) {
    if (fonte === 'ENEM') {
      const res = await fetchRandomEnemQuestions(perSource, years, allQuestions);
      years = res.years;
      newEnemQuestions = res.questions;
      const filtered = res.questions.filter(matchesSubject);
      collected.push(...(filtered.length > 0 ? filtered : res.questions));
    } else if (fonte === 'Inéditas') {
      const ineditas = allQuestions.filter((q) => !q.oficial && matchesSubject(q));
      collected.push(...shuffle(ineditas).slice(0, perSource));
    } else {
      const bancaLower = fonte.toLowerCase();
      const fromBank = allQuestions.filter(
        (q) =>
          q.oficial &&
          (q.banca || '').toLowerCase().includes(bancaLower) &&
          matchesSubject(q)
      );
      collected.push(...shuffle(fromBank).slice(0, perSource));
    }
  }

  // Deduplicate and shuffle
  const map = new Map<string, Question>();
  for (const q of collected) {
    if (q && q.id && !map.has(q.id)) map.set(q.id, q);
  }
  const unique = shuffle(Array.from(map.values()));

  let notice: string | undefined;
  if (unique.length === 0) {
    const subjectPool = allQuestions.filter(matchesSubject);
    const fallback = shuffle(subjectPool.length > 0 ? subjectPool : allQuestions).slice(0, quantidade);
    return {
      questions: fallback,
      newEnemQuestions,
      years,
      notice: subjectPool.length === 0 && hasSubjectFilter ? 'Sem questões dessa matéria ainda.' : undefined,
    };
  }

  if (unique.length < quantidade) {
    const extraPool = shuffle(allQuestions.filter(matchesSubject));
    for (const q of extraPool) {
      if (unique.length >= quantidade) break;
      if (!map.has(q.id)) {
        map.set(q.id, q);
        unique.push(q);
      }
    }
  }

  return {
    questions: unique.slice(0, quantidade),
    newEnemQuestions,
    years,
    notice,
  };
}
