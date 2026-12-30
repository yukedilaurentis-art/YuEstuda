import { INTERVALOS_REVISAO } from '../data/constants';
import { Question, QuestionRecord } from '../types';

export function agendarRevisao(
  registro: Partial<QuestionRecord> | undefined,
  acertou: boolean,
  question: Pick<Question, 'id' | 'materia' | 'assunto'>
): QuestionRecord {
  const isFirstTry = !registro || (registro.tentativas || 0) === 0;
  let novoNivel: number;

  if (!acertou) {
    // Error returns to same-day short review (interval 0 days)
    novoNivel = 0;
  } else if (isFirstTry) {
    // First-time correct jumps to 7-day confirmation (index 3 -> 7 days)
    novoNivel = 3;
  } else {
    const nivelAtual = registro?.nivelRevisao || 0;
    novoNivel = Math.min(nivelAtual + 1, INTERVALOS_REVISAO.length - 1);
  }

  const dias = INTERVALOS_REVISAO[novoNivel];
  const proxima = new Date();
  proxima.setDate(proxima.getDate() + dias);
  // If wrong (0 days), make it immediately due in the review queue
  if (dias === 0) {
    proxima.setMinutes(proxima.getMinutes() - 1);
  }

  return {
    questionId: question.id,
    materia: question.materia,
    assunto: question.assunto,
    nivelRevisao: novoNivel,
    tentativas: (registro?.tentativas || 0) + 1,
    acertos: (registro?.acertos || 0) + (acertou ? 1 : 0),
    erros: (registro?.erros || 0) + (acertou ? 0 : 1),
    ultimaResposta: new Date().toISOString(),
    proximaRevisao: proxima.toISOString(),
    acertouUltima: acertou,
  };
}

export function montarLicao(
  questoes: Question[],
  registros: Record<string, QuestionRecord>,
  quantidade = 8
): Question[] {
  const agora = Date.now();
  const vencidas = questoes.filter((q) => {
    const r = registros[q.id];
    return r && new Date(r.proximaRevisao).getTime() <= agora;
  });
  const novas = questoes.filter((q) => !registros[q.id]);
  const restantes = questoes.filter((q) => !vencidas.includes(q) && !novas.includes(q));
  const embaralhar = (lista: Question[]) => [...lista].sort(() => Math.random() - 0.5);
  return [...embaralhar(vencidas), ...embaralhar(novas), ...embaralhar(restantes)].slice(0, quantidade);
}

export function getDueReviews(
  allQuestions: Question[],
  records: Record<string, QuestionRecord>
): { question: Question; record: QuestionRecord; isDue: boolean }[] {
  const qMap = new Map<string, Question>();
  for (const q of allQuestions) qMap.set(q.id, q);

  const now = Date.now();
  const list: { question: Question; record: QuestionRecord; isDue: boolean }[] = [];

  for (const record of Object.values(records)) {
    const question = qMap.get(record.questionId);
    if (!question) continue;
    const isDue = new Date(record.proximaRevisao).getTime() <= now;
    if (isDue || record.erros > 0) {
      list.push({ question, record, isDue });
    }
  }

  // Sort: due first, then highest error count, then oldest review date
  list.sort((a, b) => {
    if (a.isDue !== b.isDue) return a.isDue ? -1 : 1;
    if (a.record.erros !== b.record.erros) return b.record.erros - a.record.erros;
    return new Date(a.record.proximaRevisao).getTime() - new Date(b.record.proximaRevisao).getTime();
  });

  return list;
}

export function getExplanationText(question: Question): string {
  if (question.explicacao && question.explicacao.trim().length > 0) {
    return question.explicacao.trim();
  }
  const letters = ['A', 'B', 'C', 'D', 'E'];
  const letter = question.alternativas.length === 2
    ? question.alternativas[question.respostaCorreta]
    : letters[question.respostaCorreta] || '';
  return `Gabarito confirmado: ${letter}. Revise o tópico "${question.assunto}" (${question.materia}) para consolidar o conceito.`;
}

export function getNextIntervalLabel(nivelRevisao: number): string {
  const days = INTERVALOS_REVISAO[Math.min(Math.max(0, nivelRevisao), INTERVALOS_REVISAO.length - 1)];
  if (days === 0) return 'Hoje';
  if (days === 1) return 'Em 1 dia';
  return `Em ${days} dias`;
}
