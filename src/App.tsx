import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User as FirebaseUser } from 'firebase/auth';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Onboarding } from './components/Onboarding';
import { LoginView } from './components/LoginView';
import { HomeView } from './components/HomeView';
import { TrailView } from './components/TrailView';
import { QuestionsView } from './components/QuestionsView';
import { ReviewView } from './components/ReviewView';
import { ProfileView } from './components/ProfileView';
import { SettingsView } from './components/SettingsView';
import { BottomNav } from './components/BottomNav';
import { StudySession } from './components/StudySession';
import { SessionSummaryView } from './components/SessionSummaryView';
import { NodeStatusInfo } from './components/TrailPath';
import {
  ACHIEVEMENTS,
  createInitialState,
  getTodayISO,
  getYesterdayISO,
  normalizeSubjectLabel,
  TRAILS_BY_GOAL,
} from './data/constants';
import { loadProjectQuestionBank, mergeAndDedupeQuestions } from './data/bank';
import { buscarAnosEnem, buscarQuestoesEnem } from './services/enemApi';
import { buscarQuestoesPorFontes, SourceName } from './services/internalSources';
import { applyAccentColor } from './services/preferences';
import { agendarRevisao, getDueReviews, montarLicao } from './services/spacedRepetition';
import { loadLocalState, saveLocalState } from './services/storage';
import { useOnlineStatus } from './hooks/usePWA';
import { auth, googleProvider, testFirestoreConnection } from './firebase/config';
import {
  pushProfileState,
  pushQuestionRecord,
  syncLocalWithCloud,
} from './firebase/sync';
import {
  ActiveSession,
  ActiveTab,
  AppState,
  Question,
  SessionSummary,
  TrailNode,
} from './types';

function matchNodeQuestions(node: TrailNode, allQuestions: Question[]): {
  official: Question[];
  ineditas: Question[];
} {
  const targetMat = node.materia.toLowerCase();
  const targetAssunto = node.assunto.toLowerCase();

  const matches = allQuestions.filter((q) => {
    const qMat = normalizeSubjectLabel(q.materia).toLowerCase();
    const qAssunto = (q.assunto || '').toLowerCase();
    if (node.goalId === 'ENEM') {
      if (q.banca !== 'INEP' && !q.objetivos?.includes('ENEM')) return false;
      if (node.disciplineFilter) {
        return qMat === normalizeSubjectLabel(node.disciplineFilter).toLowerCase() || qMat === targetMat;
      }
    }
    if (qMat === targetMat) return true;
    if (qAssunto && targetAssunto && (qAssunto.includes(targetAssunto) || targetAssunto.includes(qAssunto))) {
      return true;
    }
    return false;
  });

  matches.sort((a, b) => {
    const aExact = (a.assunto || '').toLowerCase().includes(targetAssunto) ? 0 : 1;
    const bExact = (b.assunto || '').toLowerCase().includes(targetAssunto) ? 0 : 1;
    return aExact - bExact;
  });

  return {
    official: matches.filter((q) => q.oficial),
    ineditas: matches.filter((q) => !q.oficial),
  };
}

function MainApp() {
  const [state, setState] = useState<AppState>(() => loadLocalState());
  const [activeTab, setActiveTab] = useState<ActiveTab>('inicio');
  const [showSettings, setShowSettings] = useState(false);
  const [activeSession, setActiveSession] = useState<ActiveSession | null>(null);
  const [summary, setSummary] = useState<SessionSummary | null>(null);

  const [isStartingSession, setIsStartingSession] = useState(false);
  const [questionsNotice, setQuestionsNotice] = useState('');
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState('');
  const didSilentPrefetch = useRef(false);

  const isOnline = useOnlineStatus();
  const projectBank = useMemo(() => loadProjectQuestionBank(), []);

  const allQuestions = useMemo(
    () => mergeAndDedupeQuestions(state.importedQuestions, state.enemCache, projectBank),
    [state.importedQuestions, state.enemCache, projectBank]
  );

  const availableSubjects = useMemo(() => {
    const set = new Set<string>();
    for (const q of allQuestions) {
      if (q.materia) set.add(normalizeSubjectLabel(q.materia));
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [allQuestions]);

  useEffect(() => {
    saveLocalState(state);
  }, [state]);

  // Apply light/dark theme class and accent color palette
  useEffect(() => {
    const root = document.documentElement;
    const isDark = state.profile.theme === 'dark';
    root.classList.toggle('dark', isDark);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', isDark ? '#050507' : '#F6F6FA');
  }, [state.profile.theme]);

  useEffect(() => {
    applyAccentColor(state.profile.accentColor || 'violet');
  }, [state.profile.accentColor]);

  // Optional Firebase Auth sync listener
  useEffect(() => {
    testFirestoreConnection();
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setUser(fbUser);
      if (fbUser && fbUser.emailVerified) {
        setIsSyncing(true);
        setSyncStatus('Sincronizando...');
        try {
          const merged = await syncLocalWithCloud(fbUser.uid, loadLocalState());
          setState(merged);
          setSyncStatus('Sincronizado');
        } catch {
          setSyncStatus('Offline');
        } finally {
          setIsSyncing(false);
        }
      }
    });
    return () => unsub();
  }, []);

  // Silent internal background load for real ENEM questions cache
  useEffect(() => {
    if (!isOnline || didSilentPrefetch.current) return;
    didSilentPrefetch.current = true;
    (async () => {
      try {
        const years = state.enemYears.length > 0 ? state.enemYears : await buscarAnosEnem();
        if (years.length > 0) {
          setState((prev) => ({ ...prev, enemYears: years }));
          if (state.enemCache.length < 8) {
            const batch = await buscarQuestoesEnem(years[0], 10, 0);
            if (batch.length > 0) {
              setState((prev) => ({
                ...prev,
                enemCache: mergeAndDedupeQuestions(batch, prev.enemCache).slice(0, 200),
              }));
            }
          }
        }
      } catch {
        // Silently keep cached/internal questions
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOnline]);

  const dueReviews = useMemo(
    () => getDueReviews(allQuestions, state.records),
    [allQuestions, state.records]
  );
  const dueReviewsCount = dueReviews.filter((r) => r.isDue).length;

  const trailNodes = useMemo<NodeStatusInfo[]>(() => {
    const rawNodes = TRAILS_BY_GOAL[state.profile.goal] || TRAILS_BY_GOAL.BNB;
    const completedSet = new Set(state.completedNodeIds);
    let currentAssigned = false;

    return rawNodes.map((node, idx) => {
      const { official, ineditas } = matchNodeQuestions(node, allQuestions);
      const isCompleted = completedSet.has(node.id);
      const prevCompleted = idx === 0 || completedSet.has(rawNodes[idx - 1].id);
      const combined = [...official, ...ineditas];

      let status: NodeStatusInfo['status'];
      if (isCompleted) {
        status = 'completed';
      } else if (official.length === 0 && ineditas.length === 0) {
        status = prevCompleted ? 'waiting' : 'locked';
      } else if (!currentAssigned && prevCompleted) {
        status = 'current';
        currentAssigned = true;
      } else if (prevCompleted) {
        status = 'available';
      } else {
        status = 'locked';
      }

      return {
        node,
        status,
        officialCount: official.length,
        ineditaCount: ineditas.length,
        questions: combined,
      };
    });
  }, [state.profile.goal, state.completedNodeIds, allQuestions]);

  const handleRecordAnswer = useCallback(
    (question: Question, isCorrect: boolean, isReviewMode: boolean) => {
      const today = getTodayISO();
      const yesterday = getYesterdayISO();

      setState((prev) => {
        const nextRec = agendarRevisao(prev.records[question.id], isCorrect, question);
        const nextRecords = { ...prev.records, [question.id]: nextRec };

        const nextBaseline = { ...prev.subjectBaseline };
        if (typeof nextBaseline[question.materia] !== 'number') {
          const subjectRecs = Object.values(nextRecords).filter((r) => r.materia === question.materia);
          const t = subjectRecs.reduce((a, b) => a + b.tentativas, 0);
          const c = subjectRecs.reduce((a, b) => a + b.acertos, 0);
          if (t >= 3) {
            nextBaseline[question.materia] = Math.round((c / t) * 100);
          }
        }

        let nextStreak = prev.streak;
        if (prev.lastStudyDate !== today) {
          nextStreak = prev.lastStudyDate === yesterday ? prev.streak + 1 : 1;
        }
        const nextLongest = Math.max(prev.longestStreak, nextStreak);
        const isSameDay = prev.todayDate === today;

        const nextState: AppState = {
          ...prev,
          xp: prev.xp + (isCorrect ? 15 : 5),
          streak: nextStreak,
          longestStreak: nextLongest,
          lastStudyDate: today,
          todayDate: today,
          todayAnswered: (isSameDay ? prev.todayAnswered : 0) + 1,
          todayCorrect: (isSameDay ? prev.todayCorrect : 0) + (isCorrect ? 1 : 0),
          reviewsCompletedToday: (isSameDay ? prev.reviewsCompletedToday : 0) + (isReviewMode ? 1 : 0),
          totalAnswered: prev.totalAnswered + 1,
          totalCorrect: prev.totalCorrect + (isCorrect ? 1 : 0),
          records: nextRecords,
          subjectBaseline: nextBaseline,
        };

        const unlockedIds = new Set(nextState.achievementIds);
        for (const ach of ACHIEVEMENTS) {
          if (!unlockedIds.has(ach.id) && ach.check(nextState)) {
            unlockedIds.add(ach.id);
          }
        }
        nextState.achievementIds = Array.from(unlockedIds);

        if (user && user.emailVerified && navigator.onLine) {
          pushQuestionRecord(user.uid, nextRec).catch(() => {});
          pushProfileState(user.uid, nextState, false).catch(() => {});
        }

        return nextState;
      });
    },
    [user]
  );

  const startLessonFromNode = (info: NodeStatusInfo) => {
    const pool = info.questions.length > 0 ? info.questions : allQuestions.slice(0, 8);
    const chosen = montarLicao(pool, state.records, Math.min(8, Math.max(5, pool.length)));
    if (chosen.length === 0) return;

    setSummary(null);
    setActiveSession({
      mode: 'lesson',
      title: info.node.shortTitle,
      subtitle: info.node.materia,
      nodeId: info.node.id,
      questions: chosen,
      showFeedbackImmediately: true,
    });
  };

  const handleContinueStudy = () => {
    const target =
      trailNodes.find((n) => n.status === 'current') ||
      trailNodes.find((n) => n.status === 'available' && n.questions.length > 0) ||
      trailNodes[0];
    if (!target) return;
    startLessonFromNode(target);
  };

  const handleLaunchFromSources = async (
    mode: 'treino' | 'simulado',
    sources: SourceName[],
    count: number,
    minutes?: number,
    subjects: string[] = []
  ) => {
    setIsStartingSession(true);
    setQuestionsNotice('');
    try {
      const res = await buscarQuestoesPorFontes(
        sources,
        count,
        allQuestions,
        state.enemYears,
        subjects
      );
      if (res.newEnemQuestions.length > 0 || res.years.length !== state.enemYears.length) {
        setState((prev) => ({
          ...prev,
          enemYears: res.years,
          enemCache: mergeAndDedupeQuestions(res.newEnemQuestions, prev.enemCache).slice(0, 200),
        }));
      }
      if (res.questions.length === 0) {
        setQuestionsNotice('Não há questões disponíveis no momento.');
        return;
      }
      if (res.notice) setQuestionsNotice(res.notice);
      setSummary(null);
      setActiveSession({
        mode: mode === 'simulado' ? 'mock' : 'practice',
        title: mode === 'simulado' ? 'Simulado' : 'Treino rápido',
        questions: res.questions,
        timeLimitSeconds: mode === 'simulado' ? (minutes || 30) * 60 : undefined,
        showFeedbackImmediately: mode !== 'simulado',
      });
    } catch {
      setQuestionsNotice('Não foi possível montar as questões agora.');
    } finally {
      setIsStartingSession(false);
    }
  };

  const handleStartReview = (questions: Question[], title: string) => {
    setSummary(null);
    setActiveSession({
      mode: 'review',
      title,
      questions,
      showFeedbackImmediately: true,
    });
  };

  const handleFinishSession = (rawSummary: SessionSummary) => {
    let unlockedNext = false;
    setState((prev) => {
      const nextCompleted = new Set(prev.completedNodeIds);
      if (rawSummary.mode === 'lesson' && rawSummary.nodeId) {
        if (!nextCompleted.has(rawSummary.nodeId)) {
          nextCompleted.add(rawSummary.nodeId);
          unlockedNext = true;
        }
      }
      const nextState: AppState = {
        ...prev,
        xp: prev.xp + (rawSummary.mode === 'lesson' ? 25 : 10),
        lessonsCompleted: prev.lessonsCompleted + (rawSummary.mode === 'lesson' ? 1 : 0),
        completedNodeIds: Array.from(nextCompleted),
      };
      const achIds = new Set(nextState.achievementIds);
      for (const a of ACHIEVEMENTS) {
        if (!achIds.has(a.id) && a.check(nextState)) achIds.add(a.id);
      }
      nextState.achievementIds = Array.from(achIds);

      if (user && user.emailVerified && navigator.onLine) {
        pushProfileState(user.uid, nextState, false).catch(() => {});
      }
      return nextState;
    });

    setActiveSession(null);
    setSummary({ ...rawSummary, unlockedNext });
  };

  const handleUpdateProfile = (patch: Partial<AppState['profile']>) => {
    setState((prev) => {
      const nextState = { ...prev, profile: { ...prev.profile, ...patch } };
      // Only push Firestore-schema fields when online & authenticated
      if (
        user &&
        user.emailVerified &&
        navigator.onLine &&
        (patch.name !== undefined ||
          patch.goal !== undefined ||
          patch.dailyMinutes !== undefined ||
          patch.dailyQuestionsGoal !== undefined ||
          patch.theme !== undefined ||
          patch.notificationsEnabled !== undefined)
      ) {
        pushProfileState(user.uid, nextState, false).catch(() => {});
      }
      return nextState;
    });
  };

  const handleSignIn = async (): Promise<boolean> => {
    try {
      setSyncStatus('Conectando...');
      await signInWithPopup(auth, googleProvider);
      setState((prev) => ({
        ...prev,
        profile: { ...prev.profile, authChoiceDone: true },
      }));
      return true;
    } catch {
      setSyncStatus('Cancelado');
      return false;
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setSyncStatus('');
      setShowSettings(false);
      setState((prev) => ({
        ...prev,
        profile: { ...prev.profile, authChoiceDone: false },
      }));
    } catch {
      // ignore
    }
  };

  const handleSyncNow = async () => {
    if (!user) return;
    setIsSyncing(true);
    setSyncStatus('Sincronizando...');
    try {
      const merged = await syncLocalWithCloud(user.uid, state);
      setState(merged);
      setSyncStatus('Sincronizado');
    } catch {
      setSyncStatus('Erro');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleClearCache = () => {
    setState((prev) => ({ ...prev, enemCache: [] }));
  };

  const handleResetProgress = () => {
    const fresh = createInitialState();
    setState((prev) => ({
      ...fresh,
      profile: {
        ...prev.profile,
        onboardingDone: true,
      },
      enemCache: prev.enemCache,
      enemYears: prev.enemYears,
    }));
  };

  if (!state.profile.onboardingDone) {
    return (
      <Onboarding
        onComplete={(data) => {
          setState((prev) => ({
            ...prev,
            profile: {
              ...prev.profile,
              ...data,
              onboardingDone: true,
              authChoiceDone: user ? true : false,
            },
          }));
        }}
      />
    );
  }

  if (!state.profile.authChoiceDone && !user) {
    return (
      <LoginView
        onGoogleLogin={handleSignIn}
        onContinueWithoutLogin={() => {
          setState((prev) => ({
            ...prev,
            profile: {
              ...prev.profile,
              authChoiceDone: true,
            },
          }));
        }}
      />
    );
  }

  if (activeSession) {
    return (
      <StudySession
        session={activeSession}
        soundEnabled={state.profile.soundEnabled !== false}
        vibrationEnabled={state.profile.vibrationEnabled !== false}
        onRecordAnswer={handleRecordAnswer}
        onFinish={handleFinishSession}
        onExit={() => setActiveSession(null)}
      />
    );
  }

  if (summary) {
    return (
      <SessionSummaryView
        summary={summary}
        onBackToTrail={() => {
          setSummary(null);
          setActiveTab('trilha');
        }}
        onReviewErrorsNow={(wrongQs) => {
          handleStartReview(wrongQs, 'Revisão de erros');
        }}
      />
    );
  }

  if (showSettings) {
    return (
      <SettingsView
        state={state}
        user={user}
        isSyncing={isSyncing}
        syncStatus={syncStatus}
        onBack={() => setShowSettings(false)}
        onUpdateProfile={handleUpdateProfile}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        onSyncNow={handleSyncNow}
        onClearCache={handleClearCache}
        onResetProgress={handleResetProgress}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F6F6FA] dark:bg-[#050507] text-zinc-900 dark:text-[#F5F5F7] transition-colors">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-2">
        {activeTab === 'inicio' && (
          <HomeView
            state={state}
            trailNodes={trailNodes}
            dueReviewsCount={dueReviewsCount}
            isOnline={isOnline}
            onContinueStudy={handleContinueStudy}
            onSelectNode={startLessonFromNode}
            onOpenTrail={() => setActiveTab('trilha')}
            onOpenReview={() => setActiveTab('revisao')}
            onOpenQuestions={() => setActiveTab('questoes')}
          />
        )}

        {activeTab === 'trilha' && (
          <TrailView
            currentGoal={state.profile.goal}
            nodes={trailNodes}
            onChangeGoal={(goal) => handleUpdateProfile({ goal })}
            onSelectNode={startLessonFromNode}
            onStartNodePractice={(info) => {
              const fallback = allQuestions.filter((q) => !q.oficial).slice(0, 8);
              setActiveSession({
                mode: 'practice',
                title: info.node.assunto,
                questions: fallback.length > 0 ? fallback : allQuestions.slice(0, 8),
                showFeedbackImmediately: true,
              });
            }}
          />
        )}

        {activeTab === 'questoes' && (
          <QuestionsView
            availableSubjects={availableSubjects}
            isStarting={isStartingSession}
            notice={questionsNotice}
            onStartQuickPractice={(sources, count, subjects) =>
              handleLaunchFromSources('treino', sources, count, undefined, subjects)
            }
            onStartMock={(sources, count, minutes, subjects) =>
              handleLaunchFromSources('simulado', sources, count, minutes, subjects)
            }
          />
        )}

        {activeTab === 'revisao' && (
          <ReviewView
            state={state}
            allQuestions={allQuestions}
            onStartReview={handleStartReview}
          />
        )}

        {activeTab === 'perfil' && (
          <ProfileView
            state={state}
            onOpenSettings={() => setShowSettings(true)}
          />
        )}
      </div>

      <BottomNav
        activeTab={activeTab}
        onChange={setActiveTab}
        dueCount={dueReviewsCount}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainApp />
    </ErrorBoundary>
  );
}
