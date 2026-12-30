import { Question } from '../../types';

interface BankFile {
  schemaVersion?: string;
  banco?: string;
  nota?: string;
  questions?: Question[];
}

// Automatically loads every JSON question bank file placed inside src/data/bank/
const bankModules = import.meta.glob<BankFile>('./*.json', { eager: true, import: 'default' });

export function loadProjectQuestionBank(): Question[] {
  const map = new Map<string, Question>();
  for (const file of Object.values(bankModules)) {
    const list = Array.isArray(file?.questions) ? file.questions : Array.isArray(file) ? file : [];
    for (const q of list) {
      if (
        !q ||
        typeof q.id !== 'string' ||
        !q.enunciado ||
        !Array.isArray(q.alternativas) ||
        q.alternativas.length < 2 ||
        typeof q.respostaCorreta !== 'number' ||
        q.respostaCorreta < 0 ||
        q.respostaCorreta >= q.alternativas.length
      ) {
        continue;
      }
      if (!map.has(q.id)) {
        map.set(q.id, {
          ...q,
          tipo: q.tipo || (q.alternativas.length === 2 ? 'certo_errado' : 'multipla'),
          oficial: Boolean(q.oficial),
        });
      }
    }
  }
  return Array.from(map.values());
}

export function mergeAndDedupeQuestions(...groups: Question[][]): Question[] {
  const map = new Map<string, Question>();
  for (const group of groups) {
    for (const q of group) {
      if (!q || !q.id) continue;
      if (!map.has(q.id)) {
        map.set(q.id, q);
      }
    }
  }
  return Array.from(map.values());
}
