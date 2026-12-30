import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { Question } from '../types';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

export interface ParsedExamDraft {
  id: string;
  numero: number;
  enunciado: string;
  alternativas: string[];
  respostaCorreta: number;
  materia: string;
  assunto: string;
  tipo: 'multipla' | 'certo_errado';
  needsAnswer: boolean;
}

export async function extractTextFromPdfBuffer(buffer: ArrayBuffer): Promise<string> {
  const loadingTask = pdfjsLib.getDocument({ data: buffer });
  const pdf = await loadingTask.promise;
  let fullText = '';

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    let lastY: number | null = null;
    const lines: string[] = [];
    let currentLine = '';

    for (const item of content.items) {
      if (!('str' in item)) continue;
      const str = item.str;
      const y = Array.isArray(item.transform) ? item.transform[5] : null;
      if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
        if (currentLine.trim()) lines.push(currentLine.trim());
        currentLine = str;
      } else {
        currentLine += (currentLine && !currentLine.endsWith(' ') && !str.startsWith(' ') ? ' ' : '') + str;
      }
      lastY = y;
    }
    if (currentLine.trim()) lines.push(currentLine.trim());
    fullText += lines.join('\n') + '\n';
  }

  return fullText.trim();
}

export async function extractTextFromPdfFile(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  return extractTextFromPdfBuffer(buffer);
}

export function parseAnswerKeyText(text: string): Record<number, string> {
  const answers: Record<number, string> = {};
  if (!text || text.trim().length === 0) return answers;

  const cleaned = text.replace(/\s+/g, ' ');
  // Patterns like: "1 A", "01 - B", "1. C", "12) D", "15 C", "15 E", "1 Certo", "2 Errado"
  const regex = /(?:^|[\s,;|])(\d{1,3})\s*(?:[-–.):\s]+)\s*([A-E]|CERTO|ERRADO|C|E|X|ANULADA)(?=$|[\s,;|])/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(cleaned)) !== null) {
    const num = Number(match[1]);
    const val = match[2].toUpperCase();
    if (num >= 1 && num <= 250 && !answers[num]) {
      if (val === 'CERTO') answers[num] = 'C';
      else if (val === 'ERRADO') answers[num] = 'E';
      else answers[num] = val;
    }
  }
  return answers;
}

export function parseExamQuestions(
  examText: string,
  answerKey: Record<number, string>,
  defaultMateria = 'Língua Portuguesa',
  defaultAssunto = 'Geral'
): ParsedExamDraft[] {
  const drafts: ParsedExamDraft[] = [];
  const normalized = examText.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  // Split by question headers: "QUESTÃO 1", "Questão 01", "1.", "01)", etc.
  const qHeaderRegex = /(?:^|\n)\s*(?:QUEST[ÃA]O\s+|ITEM\s+)?(\d{1,3})\s*[.):\-–]\s*/gi;
  const markers: { index: number; end: number; num: number }[] = [];
  let m: RegExpExecArray | null;

  while ((m = qHeaderRegex.exec(normalized)) !== null) {
    const num = Number(m[1]);
    if (num >= 1 && num <= 200) {
      markers.push({ index: m.index, end: m.index + m[0].length, num });
    }
  }

  // Fallback for Cebraspe-style "QUESTÃO 1" without punctuation
  if (markers.length === 0) {
    const altHeader = /(?:^|\n)\s*QUEST[ÃA]O\s+(\d{1,3})\s*\n/gi;
    while ((m = altHeader.exec(normalized)) !== null) {
      markers.push({ index: m.index, end: m.index + m[0].length, num: Number(m[1]) });
    }
  }

  const seenNums = new Set<number>();

  for (let i = 0; i < markers.length; i++) {
    const cur = markers[i];
    if (seenNums.has(cur.num)) continue;
    const nextStart = i + 1 < markers.length ? markers[i + 1].index : normalized.length;
    const block = normalized.slice(cur.end, nextStart).trim();
    if (block.length < 20) continue;

    // Try extracting A-E (or A-D) alternatives
    const altRegex = /(?:^|\n|\s)\(?([A-E])\)?[.)\-–]\s+([\s\S]*?)(?=(?:\n|\s)\(?[A-E]\)?[.)\-–]\s+|$)/g;
    const altsMap: Record<string, string> = {};
    let firstAltIdx = -1;
    let am: RegExpExecArray | null;

    while ((am = altRegex.exec(block)) !== null) {
      const letter = am[1].toUpperCase();
      if (!altsMap[letter]) {
        if (firstAltIdx < 0) firstAltIdx = am.index;
        altsMap[letter] = am[2].replace(/\s+/g, ' ').trim();
      }
    }

    const letters = ['A', 'B', 'C', 'D', 'E'].filter((l) => altsMap[l]);
    const keyVal = answerKey[cur.num];

    if (letters.length >= 4 && altsMap['A'] && altsMap['B'] && altsMap['C'] && altsMap['D']) {
      const enunciado = block.slice(0, firstAltIdx).replace(/\s+/g, ' ').trim();
      if (enunciado.length < 10) continue;
      if (keyVal === 'ANULADA' || keyVal === 'X') continue;

      const alternativas = letters.map((l) => altsMap[l]);
      const answerIdx = keyVal ? letters.indexOf(keyVal) : -1;

      seenNums.add(cur.num);
      drafts.push({
        id: `imp-${Date.now()}-${cur.num}-${i}`,
        numero: cur.num,
        enunciado,
        alternativas,
        respostaCorreta: answerIdx >= 0 ? answerIdx : 0,
        materia: defaultMateria,
        assunto: defaultAssunto,
        tipo: 'multipla',
        needsAnswer: answerIdx < 0,
      });
    } else if (
      block.length >= 25 &&
      (keyVal === 'C' || keyVal === 'E' || /certo\s+ou\s+errado/i.test(examText))
    ) {
      if (keyVal === 'ANULADA' || keyVal === 'X') continue;
      seenNums.add(cur.num);
      drafts.push({
        id: `imp-${Date.now()}-${cur.num}-${i}`,
        numero: cur.num,
        enunciado: block.replace(/\s+/g, ' ').trim(),
        alternativas: ['Certo', 'Errado'],
        respostaCorreta: keyVal === 'E' ? 1 : 0,
        materia: defaultMateria,
        assunto: defaultAssunto,
        tipo: 'certo_errado',
        needsAnswer: keyVal !== 'C' && keyVal !== 'E',
      });
    }
  }

  return drafts;
}

export function draftsToQuestions(
  drafts: ParsedExamDraft[],
  meta: {
    examId: string;
    banca: string;
    orgao: string;
    ano: number;
    urlOficial: string;
    nomeArquivo: string;
  }
): Question[] {
  const origemLabel = [meta.banca, meta.orgao, meta.ano].filter(Boolean).join(' ').trim() || 'Prova importada';
  return drafts
    .filter((d) => d.enunciado.trim().length > 0 && d.alternativas.length >= 2)
    .map((d, idx) => ({
      id: `${meta.examId}-q${d.numero || idx + 1}`,
      examId: meta.examId,
      origem: origemLabel,
      banca: meta.banca || 'Oficial',
      orgao: meta.orgao || '',
      ano: meta.ano || new Date().getFullYear(),
      materia: d.materia || 'Geral',
      assunto: d.assunto || 'Geral',
      tipo: d.tipo,
      textoApoio: '',
      enunciado: d.enunciado.trim(),
      alternativas: d.alternativas.map((a) => a.trim()),
      respostaCorreta: Math.min(d.alternativas.length - 1, Math.max(0, d.respostaCorreta)),
      explicacao: '',
      oficial: true,
      fonte: meta.urlOficial || meta.nomeArquivo,
    }));
}
