import { useEffect, useState } from 'react';
import { BookOpen, GraduationCap, Home, Mic, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { getFirstAvailableLessonId, getLessonById } from './data/catalog';
import { CurriculumPage } from './pages/CurriculumPage';
import { HomePage } from './pages/HomePage';
import { ReviewPage } from './pages/ReviewPage';
import { StudyRoomPage } from './pages/StudyRoomPage';
import { VoiceSettingsPage } from './pages/VoiceSettingsPage';
import type {
  ExerciseSessionState,
  LearnerProgressState,
  QuestionAttemptRecord,
  StudyStage,
} from './types/progress';
import { setClientActiveVoiceId, stopAllAudio } from './utils/audio';
import {
  applyFinalTaskSubmission,
  clearProgressState,
  getActiveReviewItems,
  loadProgressState,
  markLessonStage,
  resolveReviewQuestion,
  saveProgressState,
  upsertExerciseSession,
} from './utils/storage';

type PageTab = 'beranda' | 'kurikulum' | 'belajar' | 'ulasan' | 'pengaturan-suara';

interface RouteState {
  tab: PageTab;
  lessonId: string;
  stage?: StudyStage;
  subIndex?: number;
}

function parseHashRoute(
  fallbackLessonId: string,
  progress?: LearnerProgressState
): RouteState {
  if (typeof window === 'undefined') {
    return { tab: 'beranda', lessonId: fallbackLessonId };
  }
  const hash = window.location.hash.replace(/^#\/?/, '').trim();
  if (!hash || hash === 'beranda') {
    return { tab: 'beranda', lessonId: fallbackLessonId };
  }
  if (hash === 'kurikulum') {
    return { tab: 'kurikulum', lessonId: fallbackLessonId };
  }
  if (hash === 'ulasan') {
    return { tab: 'ulasan', lessonId: fallbackLessonId };
  }
  if (hash === 'pengaturan-suara') {
    return { tab: 'pengaturan-suara', lessonId: fallbackLessonId };
  }
  if (hash.startsWith('belajar')) {
    const parts = hash.split('/');
    const candidateId = parts[1];
    const lesson = candidateId ? getLessonById(candidateId) : undefined;
    const targetId =
      lesson && lesson.status === 'available' ? lesson.id : fallbackLessonId;
    const isLast = progress && progress.lastLessonId === targetId;
    return {
      tab: 'belajar',
      lessonId: targetId,
      stage: isLast ? progress.lastStage : 'tujuan',
      subIndex: isLast ? (progress.lastSubIndex ?? 0) : 0,
    };
  }
  return { tab: 'beranda', lessonId: fallbackLessonId };
}

function formatHash(route: RouteState): string {
  if (route.tab === 'belajar') {
    return `#/belajar/${route.lessonId}`;
  }
  return `#/${route.tab}`;
}

export function App() {
  const [progress, setProgress] = useState<LearnerProgressState>(() =>
    loadProgressState()
  );

  const firstLessonId = getFirstAvailableLessonId();
  const fallbackLessonId =
    progress.lastLessonId && getLessonById(progress.lastLessonId)
      ? progress.lastLessonId
      : firstLessonId;

  const [route, setRoute] = useState<RouteState>(() =>
    parseHashRoute(fallbackLessonId, progress)
  );

  useEffect(() => {
    saveProgressState(progress);
  }, [progress]);

  useEffect(() => {
    let cancelled = false;
    void fetch('/api/tts/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { activeVoiceId?: string | null; activeVoiceName?: string | null } | null) => {
        if (cancelled || !data?.activeVoiceId) return;
        setClientActiveVoiceId(data.activeVoiceId);
        setProgress((prev) => {
          if (
            prev.selectedVoiceId === data.activeVoiceId &&
            prev.selectedVoiceName === (data.activeVoiceName ?? prev.selectedVoiceName)
          ) {
            return prev;
          }
          return {
            ...prev,
            selectedVoiceId: data.activeVoiceId,
            selectedVoiceName: data.activeVoiceName ?? prev.selectedVoiceName ?? null,
          };
        });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      stopAllAudio();
      const nextFallback =
        progress.lastLessonId && getLessonById(progress.lastLessonId)
          ? progress.lastLessonId
          : firstLessonId;
      setRoute(parseHashRoute(nextFallback, progress));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [progress.lastLessonId]);

  const navigate = (nextRoute: RouteState) => {
    stopAllAudio();
    setRoute(nextRoute);
    const nextHash = formatHash(nextRoute);
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
    window.scrollTo({ top: 0 });
  };

  const openLesson = (
    lessonId: string,
    stage: StudyStage = 'tujuan',
    subIndex?: number
  ) => {
    const resolvedSub =
      subIndex !== undefined
        ? subIndex
        : progress.lastLessonId === lessonId && progress.lastStage === stage
          ? (progress.lastSubIndex ?? 0)
          : 0;
    navigate({ tab: 'belajar', lessonId, stage, subIndex: resolvedSub });
  };

  const activeReviewCount = getActiveReviewItems(progress).length;
  const inStudyRoom = route.tab === 'belajar';

  const handleNavClick = (tab: PageTab) => {
    if (tab === 'belajar') {
      const targetId =
        progress.lastLessonId && getLessonById(progress.lastLessonId)
          ? progress.lastLessonId
          : firstLessonId;
      const targetStage =
        progress.lastLessonId === targetId ? progress.lastStage : 'tujuan';
      openLesson(targetId, targetStage);
      return;
    }
    navigate({ tab, lessonId: fallbackLessonId });
  };

  const handleToggleRomaji = () => {
    setProgress((prev) => ({
      ...prev,
      showRomajiInExamples: !prev.showRomajiInExamples,
    }));
  };

  const handleToggleSoundEffects = () => {
    setProgress((prev) => ({
      ...prev,
      soundEffectsEnabled: !prev.soundEffectsEnabled,
    }));
  };

  const handleVoiceApplied = (voiceId: string, voiceName: string) => {
    setClientActiveVoiceId(voiceId);
    setProgress((prev) => ({
      ...prev,
      selectedVoiceId: voiceId,
      selectedVoiceName: voiceName,
    }));
  };

  const handleStageChange = (
    lessonId: string,
    stage: StudyStage,
    subIndex = 0
  ) => {
    setProgress((prev) => markLessonStage(prev, lessonId, stage, subIndex));
  };

  const handleUpsertExerciseSession = (session: ExerciseSessionState) => {
    setProgress((prev) => upsertExerciseSession(prev, session));
  };

  const handleSubmitFinalTask = (
    lessonId: string,
    records: QuestionAttemptRecord[],
    passThresholdPercent: number,
    isRetryWrongOnly: boolean
  ) => {
    setProgress((prev) =>
      applyFinalTaskSubmission(
        prev,
        lessonId,
        records,
        passThresholdPercent,
        isRetryWrongOnly
      )
    );
  };

  const handleResolveReview = (
    questionId: string,
    isCorrect: boolean,
    userAnswerText: string
  ) => {
    setProgress((prev) =>
      resolveReviewQuestion(prev, questionId, isCorrect, userAnswerText)
    );
  };

  const handleResetProgress = () => {
    stopAllAudio();
    const fresh = clearProgressState();
    setProgress(fresh);
    navigate({ tab: 'beranda', lessonId: firstLessonId });
  };

  return (
    <div className="app-shell">
      <header className="top-header">
        <div className="top-header-inner">
          <button
            type="button"
            className="brand-button"
            onClick={() => handleNavClick('beranda')}
          >
            <span className="brand-mark jp-text" lang="ja" aria-hidden="true">
              あ
            </span>
            <span>
              <span className="brand-title">Kotoba Note</span>
              <span className="brand-sub">Bahasa Jepang N5 dari Nol</span>
            </span>
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <button
              type="button"
              role="switch"
              aria-checked={progress.soundEffectsEnabled}
              aria-label="Sakelar suara efek jawaban"
              className="switch-btn"
              style={{ minHeight: 36, padding: '0.25rem 0.6rem', fontSize: '0.78rem' }}
              onClick={handleToggleSoundEffects}
            >
              {progress.soundEffectsEnabled ? (
                <Volume2 size={15} aria-hidden="true" />
              ) : (
                <VolumeX size={15} aria-hidden="true" />
              )}
              <span>Suara efek</span>
              <span
                className={`switch-track ${progress.soundEffectsEnabled ? 'is-on' : ''}`}
                aria-hidden="true"
              >
                <span className="switch-thumb" />
              </span>
            </button>

            <button
              type="button"
              className={`btn btn-sm ${
                route.tab === 'pengaturan-suara' ? 'btn-primary' : 'btn-secondary'
              }`}
              style={{ minHeight: 36, padding: '0.25rem 0.65rem', fontSize: '0.78rem' }}
              onClick={() => handleNavClick('pengaturan-suara')}
              aria-current={route.tab === 'pengaturan-suara' ? 'page' : undefined}
            >
              <Mic size={14} aria-hidden="true" />
              <span>Pilih Suara</span>
            </button>

            <nav className="desktop-nav" aria-label="Navigasi utama">
            <button
              type="button"
              className={`nav-pill ${route.tab === 'beranda' ? 'is-active' : ''}`}
              onClick={() => handleNavClick('beranda')}
              aria-current={route.tab === 'beranda' ? 'page' : undefined}
            >
              <Home size={16} aria-hidden="true" />
              <span>Beranda</span>
            </button>

            <button
              type="button"
              className={`nav-pill ${route.tab === 'kurikulum' ? 'is-active' : ''}`}
              onClick={() => handleNavClick('kurikulum')}
              aria-current={route.tab === 'kurikulum' ? 'page' : undefined}
            >
              <BookOpen size={16} aria-hidden="true" />
              <span>Kurikulum</span>
            </button>

            <button
              type="button"
              className={`nav-pill ${route.tab === 'belajar' ? 'is-active' : ''}`}
              onClick={() => handleNavClick('belajar')}
              aria-current={route.tab === 'belajar' ? 'page' : undefined}
            >
              <GraduationCap size={16} aria-hidden="true" />
              <span>Ruang belajar</span>
            </button>

            <button
              type="button"
              className={`nav-pill ${route.tab === 'ulasan' ? 'is-active' : ''}`}
              onClick={() => handleNavClick('ulasan')}
              aria-current={route.tab === 'ulasan' ? 'page' : undefined}
            >
              <RotateCcw size={16} aria-hidden="true" />
              <span>Ulasan</span>
              {activeReviewCount > 0 && (
                <span className="nav-badge" aria-label={`${activeReviewCount} materi perlu diulang`}>
                  {activeReviewCount}
                </span>
              )}
            </button>
          </nav>
          </div>
        </div>
      </header>

      <main className={`main-container ${inStudyRoom ? 'in-study-room' : ''}`}>
        {route.tab === 'beranda' && (
          <HomePage
            progress={progress}
            onStartLesson={openLesson}
            onNavigateTab={(tab) => handleNavClick(tab)}
            onResetProgress={handleResetProgress}
          />
        )}

        {route.tab === 'kurikulum' && (
          <CurriculumPage
            progress={progress}
            onOpenLesson={(lessonId) => openLesson(lessonId, 'tujuan')}
          />
        )}

        {route.tab === 'belajar' && (
          <StudyRoomPage
            lessonId={route.lessonId}
            initialStage={route.stage}
            initialSubIndex={route.subIndex}
            progress={progress}
            onToggleRomaji={handleToggleRomaji}
            onStageChange={handleStageChange}
            onUpsertExerciseSession={handleUpsertExerciseSession}
            onSubmitFinalTask={handleSubmitFinalTask}
            onBackToCurriculum={() => handleNavClick('kurikulum')}
            onOpenLesson={openLesson}
          />
        )}

        {route.tab === 'ulasan' && (
          <ReviewPage
            progress={progress}
            onResolveReview={handleResolveReview}
            onStartLesson={(lessonId) => openLesson(lessonId, 'tujuan')}
            onNavigateCurriculum={() => handleNavClick('kurikulum')}
          />
        )}

        {route.tab === 'pengaturan-suara' && (
          <VoiceSettingsPage
            selectedVoiceId={progress.selectedVoiceId ?? null}
            selectedVoiceName={progress.selectedVoiceName ?? null}
            onVoiceApplied={handleVoiceApplied}
          />
        )}
      </main>

      {/* Navigasi bawah di HP saat tidak di dalam Ruang belajar agar tombol latihan tetap lega */}
      {!inStudyRoom && (
        <nav className="mobile-bottom-nav" aria-label="Navigasi seluler">
          <button
            type="button"
            className={`mobile-nav-btn ${route.tab === 'beranda' ? 'is-active' : ''}`}
            onClick={() => handleNavClick('beranda')}
            aria-current={route.tab === 'beranda' ? 'page' : undefined}
          >
            <Home size={20} aria-hidden="true" />
            <span>Beranda</span>
          </button>

          <button
            type="button"
            className={`mobile-nav-btn ${route.tab === 'kurikulum' ? 'is-active' : ''}`}
            onClick={() => handleNavClick('kurikulum')}
            aria-current={route.tab === 'kurikulum' ? 'page' : undefined}
          >
            <BookOpen size={20} aria-hidden="true" />
            <span>Kurikulum</span>
          </button>

          <button
            type="button"
            className={`mobile-nav-btn ${route.tab === 'belajar' ? 'is-active' : ''}`}
            onClick={() => handleNavClick('belajar')}
            aria-current={route.tab === 'belajar' ? 'page' : undefined}
          >
            <GraduationCap size={20} aria-hidden="true" />
            <span>Belajar</span>
          </button>

          <button
            type="button"
            className={`mobile-nav-btn ${route.tab === 'ulasan' ? 'is-active' : ''}`}
            onClick={() => handleNavClick('ulasan')}
            aria-current={route.tab === 'ulasan' ? 'page' : undefined}
          >
            <RotateCcw size={20} aria-hidden="true" />
            <span>Ulasan</span>
            {activeReviewCount > 0 && (
              <span className="mobile-nav-badge">{activeReviewCount}</span>
            )}
          </button>
        </nav>
      )}
    </div>
  );
}

export default App;
