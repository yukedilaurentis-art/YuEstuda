import { AppState, Question, QuestionRecord } from '../types';
import { createInitialState, getTodayISO, getYesterdayISO } from '../data/constants';

const STORAGE_KEY = 'yuestuda_state_v1';

export function loadLocalState(): AppState {
  const initial = createInitialState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return initial;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const today = getTodayISO();
    const yesterday = getYesterdayISO();

    const isSameDay = parsed.todayDate === today;
    let streak = typeof parsed.streak === 'number' ? parsed.streak : 0;
    if (parsed.lastStudyDate && parsed.lastStudyDate !== today && parsed.lastStudyDate !== yesterday) {
      streak = 0;
    }

    return {
      ...initial,
      ...parsed,
      profile: {
        ...initial.profile,
        ...(parsed.profile || {}),
        authChoiceDone:
          typeof parsed.profile?.authChoiceDone === 'boolean'
            ? parsed.profile.authChoiceDone
            : Boolean(parsed.profile?.onboardingDone),
      },
      todayDate: today,
      todayAnswered: isSameDay ? parsed.todayAnswered || 0 : 0,
      todayCorrect: isSameDay ? parsed.todayCorrect || 0 : 0,
      reviewsCompletedToday: isSameDay ? parsed.reviewsCompletedToday || 0 : 0,
      streak,
      records: parsed.records && typeof parsed.records === 'object' ? parsed.records : {},
      completedNodeIds: Array.isArray(parsed.completedNodeIds) ? parsed.completedNodeIds : [],
      achievementIds: Array.isArray(parsed.achievementIds) ? parsed.achievementIds : [],
      importedExams: Array.isArray(parsed.importedExams) ? parsed.importedExams : [],
      importedQuestions: Array.isArray(parsed.importedQuestions) ? parsed.importedQuestions : [],
      mockHistory: Array.isArray(parsed.mockHistory) ? parsed.mockHistory : [],
      enemCache: Array.isArray(parsed.enemCache) ? parsed.enemCache : [],
      enemYears: Array.isArray(parsed.enemYears) ? parsed.enemYears : [],
      subjectBaseline:
        parsed.subjectBaseline && typeof parsed.subjectBaseline === 'object' ? parsed.subjectBaseline : {},
      studyHistory: Array.isArray(parsed.studyHistory) ? parsed.studyHistory : [],
    };
  } catch {
    return initial;
  }
}

export function saveLocalState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Handle storage quota gracefully by trimming old ENEM cache if needed
    try {
      const trimmed: AppState = {
        ...state,
        enemCache: state.enemCache.slice(-60),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
    } catch {
      // Ignore silent failure in restricted private browsing
    }
  }
}

export function mergeStates(local: AppState, cloud: Partial<AppState>): AppState {
  const mergedRecords: Record<string, QuestionRecord> = { ...(local.records || {}) };
  if (cloud.records) {
    for (const [id, remoteRec] of Object.entries(cloud.records)) {
      const localRec = mergedRecords[id];
      if (!localRec) {
        mergedRecords[id] = remoteRec;
      } else {
        // Pick the record with more attempts, or most recent response (prevents duplicate counting!)
        const localTime = new Date(localRec.ultimaResposta || 0).getTime();
        const remoteTime = new Date(remoteRec.ultimaResposta || 0).getTime();
        if (remoteRec.tentativas > localRec.tentativas || (remoteRec.tentativas === localRec.tentativas && remoteTime > localTime)) {
          mergedRecords[id] = remoteRec;
        }
      }
    }
  }

  const allRecords = Object.values(mergedRecords);
  const derivedTotalAnswered = allRecords.reduce((acc, r) => acc + (r.tentativas || 0), 0);
  const derivedTotalCorrect = allRecords.reduce((acc, r) => acc + (r.acertos || 0), 0);

  const examMap = new Map<string, AppState['importedExams'][number]>();
  for (const e of [...(local.importedExams || []), ...(cloud.importedExams || [])]) {
    if (e && e.examId) examMap.set(e.examId, e);
  }

  const qMap = new Map<string, Question>();
  for (const q of [...(local.importedQuestions || []), ...(cloud.importedQuestions || [])]) {
    if (q && q.id) qMap.set(q.id, q);
  }

  const completedSet = new Set([...(local.completedNodeIds || []), ...(cloud.completedNodeIds || [])]);
  const achSet = new Set([...(local.achievementIds || []), ...(cloud.achievementIds || [])]);

  const useCloudProfile = !local.profile.onboardingDone && Boolean(cloud.profile?.name);
  const today = getTodayISO();
  const cloudIsToday = cloud.todayDate === today;

  return {
    ...local,
    profile: useCloudProfile
      ? { ...local.profile, ...cloud.profile, onboardingDone: true }
      : {
          ...local.profile,
          name: local.profile.name || cloud.profile?.name || '',
          goal: local.profile.onboardingDone ? local.profile.goal : cloud.profile?.goal || local.profile.goal,
        },
    xp: Math.max(local.xp, cloud.xp || 0),
    streak: Math.max(local.streak, cloud.streak || 0),
    longestStreak: Math.max(local.longestStreak, cloud.longestStreak || 0),
    lastStudyDate:
      (cloud.lastStudyDate || '') > (local.lastStudyDate || '') ? cloud.lastStudyDate || '' : local.lastStudyDate,
    todayDate: today,
    todayAnswered: Math.max(local.todayAnswered, cloudIsToday ? cloud.todayAnswered || 0 : 0),
    todayCorrect: Math.max(local.todayCorrect, cloudIsToday ? cloud.todayCorrect || 0 : 0),
    reviewsCompletedToday: Math.max(
      local.reviewsCompletedToday,
      cloudIsToday ? cloud.reviewsCompletedToday || 0 : 0
    ),
    totalAnswered: Math.max(derivedTotalAnswered, local.totalAnswered, cloud.totalAnswered || 0),
    totalCorrect: Math.max(derivedTotalCorrect, local.totalCorrect, cloud.totalCorrect || 0),
    lessonsCompleted: Math.max(local.lessonsCompleted, cloud.lessonsCompleted || 0),
    completedNodeIds: Array.from(completedSet),
    achievementIds: Array.from(achSet),
    records: mergedRecords,
    importedExams: Array.from(examMap.values()),
    importedQuestions: Array.from(qMap.values()),
  };
}
