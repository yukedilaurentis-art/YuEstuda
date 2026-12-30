import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  serverTimestamp,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { AppState, GoalId, ImportedExam, Question, QuestionRecord } from '../types';
import { db, handleFirestoreError, OperationType } from '../firebase/config';
import { mergeStates } from '../services/storage';

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120) || 'id';
}

export async function pullCloudState(uid: string): Promise<Partial<AppState> | null> {
  const userPath = `users/${uid}`;
  try {
    const profileSnap = await getDoc(doc(db, 'users', uid));
    if (!profileSnap.exists()) return null;

    const p = profileSnap.data();
    const recordsSnap = await getDocs(
      collection(db, 'users', uid, 'records')
    );
    const records: Record<string, QuestionRecord> = {};
    recordsSnap.forEach((d) => {
      const r = d.data();
      if (r?.questionId) {
        records[r.questionId] = {
          questionId: String(r.questionId),
          materia: String(r.materia || ''),
          assunto: String(r.assunto || ''),
          nivelRevisao: Number(r.nivelRevisao) || 0,
          tentativas: Number(r.tentativas) || 0,
          acertos: Number(r.acertos) || 0,
          erros: Number(r.erros) || 0,
          ultimaResposta: String(r.ultimaResposta || ''),
          proximaRevisao: String(r.proximaRevisao || ''),
        };
      }
    });

    const examsSnap = await getDocs(collection(db, 'users', uid, 'importedExams'));
    const importedExams: ImportedExam[] = [];
    examsSnap.forEach((d) => {
      const e = d.data();
      importedExams.push({
        examId: String(e.examId || d.id),
        nomeArquivo: String(e.nomeArquivo || ''),
        banca: String(e.banca || ''),
        orgao: String(e.orgao || ''),
        ano: Number(e.ano) || 2024,
        urlOficial: String(e.urlOficial || ''),
        questionCount: Number(e.questionCount) || 0,
        createdAt: e.createdAt?.toDate ? e.createdAt.toDate().toISOString() : new Date().toISOString(),
      });
    });

    const questionsSnap = await getDocs(
      collection(db, 'users', uid, 'importedQuestions')
    );
    const importedQuestions: Question[] = [];
    questionsSnap.forEach((d) => {
      const q = d.data();
      if (q?.questionId && Array.isArray(q.alternativas) && q.alternativas.length >= 2) {
        importedQuestions.push({
          id: String(q.questionId),
          examId: String(q.examId || ''),
          origem: String(q.origem || 'Prova importada'),
          banca: String(q.banca || 'Oficial'),
          ano: Number(q.ano) || 2024,
          cargo: String(q.cargo || ''),
          materia: String(q.materia || 'Geral'),
          assunto: String(q.assunto || 'Geral'),
          tipo: q.tipo === 'certo_errado' ? 'certo_errado' : 'multipla',
          textoApoio: String(q.textoApoio || ''),
          enunciado: String(q.enunciado || ''),
          alternativas: q.alternativas.map((x: unknown) => String(x)),
          respostaCorreta: Number(q.respostaCorreta) || 0,
          explicacao: String(q.explicacao || ''),
          oficial: Boolean(q.oficial),
          fonte: String(q.fonte || ''),
        });
      }
    });

    void limit;

    return {
      profile: {
        name: String(p.name || 'Estudante'),
        goal: (p.goal as GoalId) || 'BNB',
        dailyMinutes: Number(p.dailyMinutes) || 15,
        dailyQuestionsGoal: Number(p.dailyQuestionsGoal) || 10,
        theme: p.theme === 'light' ? 'light' : 'dark',
        notificationsEnabled: Boolean(p.notificationsEnabled),
        onboardingDone: true,
      },
      xp: Number(p.xp) || 0,
      streak: Number(p.streak) || 0,
      longestStreak: Number(p.longestStreak) || 0,
      lastStudyDate: String(p.lastStudyDate || ''),
      todayDate: String(p.todayDate || ''),
      todayAnswered: Number(p.todayAnswered) || 0,
      todayCorrect: Number(p.todayCorrect) || 0,
      reviewsCompletedToday: Number(p.reviewsCompletedToday) || 0,
      totalAnswered: Number(p.totalAnswered) || 0,
      totalCorrect: Number(p.totalCorrect) || 0,
      lessonsCompleted: Number(p.lessonsCompleted) || 0,
      completedNodeIds: Array.isArray(p.completedNodeIds) ? p.completedNodeIds.map(String) : [],
      achievementIds: Array.isArray(p.achievementIds) ? p.achievementIds.map(String) : [],
      records,
      importedExams,
      importedQuestions,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }
}

export async function pushProfileState(uid: string, state: AppState, isNewDoc: boolean): Promise<void> {
  const path = `users/${uid}`;
  try {
    const safeName = (state.profile.name || 'Estudante').trim().slice(0, 80);
    const payload = {
      ownerId: uid,
      name: safeName,
      goal: state.profile.goal.slice(0, 64),
      dailyMinutes: Math.min(360, Math.max(5, Math.round(state.profile.dailyMinutes || 15))),
      dailyQuestionsGoal: Math.min(200, Math.max(5, Math.round(state.profile.dailyQuestionsGoal || 10))),
      theme: state.profile.theme === 'light' ? 'light' : 'dark',
      notificationsEnabled: Boolean(state.profile.notificationsEnabled),
      xp: Math.max(0, Math.min(10000000, Math.round(state.xp || 0))),
      streak: Math.max(0, Math.min(10000, Math.round(state.streak || 0))),
      longestStreak: Math.max(0, Math.min(10000, Math.round(state.longestStreak || 0))),
      lastStudyDate: (state.lastStudyDate || '').slice(0, 32),
      completedNodeIds: state.completedNodeIds.slice(0, 500),
      achievementIds: state.achievementIds.slice(0, 100),
      todayDate: (state.todayDate || '').slice(0, 32),
      todayAnswered: Math.max(0, Math.min(10000, Math.round(state.todayAnswered || 0))),
      todayCorrect: Math.max(0, Math.min(10000, Math.round(state.todayCorrect || 0))),
      totalAnswered: Math.max(0, Math.min(1000000, Math.round(state.totalAnswered || 0))),
      totalCorrect: Math.max(0, Math.min(1000000, Math.round(state.totalCorrect || 0))),
      lessonsCompleted: Math.max(0, Math.min(10000, Math.round(state.lessonsCompleted || 0))),
      reviewsCompletedToday: Math.max(0, Math.min(10000, Math.round(state.reviewsCompletedToday || 0))),
      updatedAt: serverTimestamp(),
    };

    if (isNewDoc) {
      await setDoc(doc(db, 'users', uid), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'users', uid), payload, { merge: true });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function pushQuestionRecord(uid: string, record: QuestionRecord): Promise<void> {
  const docId = sanitizeId(record.questionId);
  const path = `users/${uid}/records/${docId}`;
  try {
    const ref = doc(db, 'users', uid, 'records', docId);
    const existing = await getDoc(ref);
    const base = {
      ownerId: uid,
      questionId: record.questionId.slice(0, 160),
      materia: (record.materia || 'Geral').slice(0, 80),
      assunto: (record.assunto || 'Geral').slice(0, 120),
      nivelRevisao: Math.min(10, Math.max(0, Math.round(record.nivelRevisao))),
      tentativas: Math.min(100000, Math.max(0, Math.round(record.tentativas))),
      acertos: Math.min(100000, Math.max(0, Math.round(record.acertos))),
      erros: Math.min(100000, Math.max(0, Math.round(record.erros))),
      ultimaResposta: record.ultimaResposta.slice(0, 48),
      proximaRevisao: record.proximaRevisao.slice(0, 48),
      updatedAt: serverTimestamp(),
    };
    if (existing.exists()) {
      await setDoc(ref, base, { merge: true });
    } else {
      await setDoc(ref, { ...base, createdAt: serverTimestamp() });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function pushImportedExamBundle(
  uid: string,
  exam: ImportedExam,
  questions: Question[]
): Promise<void> {
  const examDocId = sanitizeId(exam.examId);
  const path = `users/${uid}/importedExams/${examDocId}`;
  try {
    const batch = writeBatch(db);
    const examRef = doc(db, 'users', uid, 'importedExams', examDocId);
    batch.set(examRef, {
      ownerId: uid,
      examId: examDocId,
      nomeArquivo: (exam.nomeArquivo || 'prova.pdf').slice(0, 200),
      banca: (exam.banca || 'Oficial').slice(0, 80),
      orgao: (exam.orgao || '').slice(0, 120),
      ano: Math.min(2100, Math.max(1990, Math.round(exam.ano || 2024))),
      urlOficial: (exam.urlOficial || '').slice(0, 500),
      questionCount: Math.min(500, Math.max(0, questions.length)),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    for (const q of questions.slice(0, 100)) {
      const qDocId = sanitizeId(q.id);
      const qRef = doc(db, 'users', uid, 'importedQuestions', qDocId);
      const alts = q.alternativas.slice(0, 5).map((a) => a.slice(0, 500));
      batch.set(qRef, {
        ownerId: uid,
        questionId: qDocId,
        examId: examDocId,
        origem: (q.origem || 'Prova importada').slice(0, 120),
        banca: (q.banca || 'Oficial').slice(0, 80),
        ano: Math.min(2100, Math.max(1990, Math.round(q.ano || 2024))),
        cargo: (q.cargo || '').slice(0, 120),
        materia: (q.materia || 'Geral').slice(0, 80),
        assunto: (q.assunto || 'Geral').slice(0, 120),
        tipo: q.tipo === 'certo_errado' ? 'certo_errado' : 'multipla',
        textoApoio: (q.textoApoio || '').slice(0, 4000),
        enunciado: (q.enunciado || '').slice(0, 3000),
        alternativas: alts,
        respostaCorreta: Math.min(alts.length - 1, Math.max(0, q.respostaCorreta)),
        explicacao: (q.explicacao || '').slice(0, 1200),
        oficial: Boolean(q.oficial),
        fonte: (q.fonte || '').slice(0, 500),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncLocalWithCloud(uid: string, localState: AppState): Promise<AppState> {
  const cloud = await pullCloudState(uid);
  const merged = cloud ? mergeStates(localState, cloud) : localState;
  await pushProfileState(uid, merged, !cloud);

  // Push any local records missing or newer than cloud (bounded batches)
  const localRecords = Object.values(merged.records);
  for (const r of localRecords.slice(0, 200)) {
    const remoteRec = cloud?.records?.[r.questionId];
    if (!remoteRec || r.tentativas > remoteRec.tentativas) {
      await pushQuestionRecord(uid, r);
    }
  }

  // Push local exams not yet in cloud
  const cloudExamIds = new Set((cloud?.importedExams || []).map((e) => e.examId));
  for (const exam of merged.importedExams) {
    if (!cloudExamIds.has(exam.examId)) {
      const qs = merged.importedQuestions.filter((q) => q.examId === exam.examId);
      await pushImportedExamBundle(uid, exam, qs);
    }
  }

  return merged;
}
