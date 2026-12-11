import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  RotateCcw,
  Target,
} from 'lucide-react';
import { AudioControls } from '../components/AudioControls';
import { KanaSoundBoard } from '../components/KanaSoundBoard';
import { QuestionCard } from '../components/QuestionCard';
import {
  getExampleById,
  getLessonById,
  getLessonExamples,
  getLessonQuestions,
  getModuleById,
  getNextAvailableLesson,
  getQuestionById,
} from '../data/catalog';
import type {
  ExerciseSessionState,
  LearnerProgressState,
  QuestionAttemptRecord,
  StudyStage,
} from '../types/progress';
import { stopAllAudio } from '../utils/audio';
import {
  gradeQuestionAnswer,
  type GradedResult,
  type UserAnswerInput,
} from '../utils/grading';
import {
  applyQuestionOrder,
  applyQuestionShuffle,
  createExerciseSession,
  getExerciseSessionKey,
  isSessionValidForQuestions,
} from '../utils/shuffle';
import { playAnswerEffect } from '../utils/soundEffects';

interface StudyRoomPageProps {
  lessonId: string;
  initialStage?: StudyStage;
  initialSubIndex?: number;
  progress: LearnerProgressState;
  onToggleRomaji: () => void;
  onStageChange: (lessonId: string, stage: StudyStage, subIndex?: number) => void;
  onUpsertExerciseSession: (session: ExerciseSessionState) => void;
  onSubmitFinalTask: (
    lessonId: string,
    records: QuestionAttemptRecord[],
    passThresholdPercent: number,
    isRetryWrongOnly: boolean
  ) => void;
  onBackToCurriculum: () => void;
  onOpenLesson: (lessonId: string, stage?: StudyStage) => void;
}

const STAGES: { id: StudyStage; label: string }[] = [
  { id: 'tujuan', label: 'Tujuan' },
  { id: 'contoh', label: 'Contoh' },
  { id: 'latihan', label: 'Latihan' },
  { id: 'tugas', label: 'Tugas' },
  { id: 'hasil', label: 'Hasil' },
];

function isAnswered(mode: string, ans?: UserAnswerInput): boolean {
  if (!ans) return false;
  if (mode === 'word-builder') {
    return Boolean(ans.selectedTiles && ans.selectedTiles.length > 0);
  }
  return Boolean(ans.selectedOptionId);
}

export function StudyRoomPage({
  lessonId,
  initialStage = 'tujuan',
  initialSubIndex = 0,
  progress,
  onToggleRomaji,
  onStageChange,
  onUpsertExerciseSession,
  onSubmitFinalTask,
  onBackToCurriculum,
  onOpenLesson,
}: StudyRoomPageProps) {
  const lesson = getLessonById(lessonId);
  const mod = lesson ? getModuleById(lesson.moduleId) : undefined;
  const examples = useMemo(
    () => (lesson ? getLessonExamples(lesson) : []),
    [lesson]
  );
  const guidedQuestions = useMemo(
    () => (lesson ? getLessonQuestions(lesson, 'guided') : []),
    [lesson]
  );
  const allFinalQuestions = useMemo(
    () => (lesson ? getLessonQuestions(lesson, 'final') : []),
    [lesson]
  );

  const [stage, setStage] = useState<StudyStage>(initialStage);
  const [exampleIdx, setExampleIdx] = useState(0);
  const [guidedSession, setGuidedSession] = useState<ExerciseSessionState | null>(null);
  const [guidedIdx, setGuidedIdx] = useState(0);
  const [guidedAnswers, setGuidedAnswers] = useState<Record<string, UserAnswerInput>>({});
  const [guidedChecked, setGuidedChecked] = useState<Record<string, GradedResult | null>>({});

  const [finalSession, setFinalSession] = useState<ExerciseSessionState | null>(null);
  const [retryWrongIds, setRetryWrongIds] = useState<string[] | null>(null);
  const [finalIdx, setFinalIdx] = useState(0);
  const [finalAnswers, setFinalAnswers] = useState<Record<string, UserAnswerInput>>({});
  const [openedResultIds, setOpenedResultIds] = useState<Record<string, boolean>>({});

  const guidedSessionKey = getExerciseSessionKey(lessonId, 'guided');
  const finalSessionKey = getExerciseSessionKey(lessonId, 'final');

  // Reset atau pulihkan sesi lokal setiap kali berpindah pelajaran, termasuk urutan soal,
  // urutan pilihan, jawaban yang sudah diisi, dan posisi terakhir setelah refresh.
  useEffect(() => {
    stopAllAudio();
    const savedRecord = progress.lessonProgress[lessonId];
    const resolvedStage =
      initialStage === 'hasil' && !savedRecord?.lastScore
        ? 'tujuan'
        : initialStage;
    const safeSub = Math.max(0, initialSubIndex);

    const savedGuided = progress.activeSessions?.[guidedSessionKey];
    const nextGuidedSession = isSessionValidForQuestions(savedGuided, guidedQuestions)
      ? savedGuided
      : createExerciseSession(lessonId, 'guided', guidedQuestions, {
          previousQuestionOrder: progress.lastQuestionOrders?.[guidedSessionKey],
        });

    const savedFinal = progress.activeSessions?.[finalSessionKey];
    const nextFinalSession = isSessionValidForQuestions(savedFinal, allFinalQuestions)
      ? savedFinal
      : createExerciseSession(lessonId, 'final', allFinalQuestions, {
          previousQuestionOrder: progress.lastQuestionOrders?.[finalSessionKey],
        });

    setStage(resolvedStage);
    setExampleIdx(
      resolvedStage === 'contoh'
        ? Math.min(safeSub, Math.max(0, examples.length - 1))
        : 0
    );

    setGuidedSession(nextGuidedSession);
    const restoredGuidedIdx = isSessionValidForQuestions(savedGuided, guidedQuestions)
      ? savedGuided.currentIndex
      : resolvedStage === 'latihan'
        ? safeSub
        : 0;
    setGuidedIdx(
      Math.min(
        Math.max(0, restoredGuidedIdx),
        Math.max(0, nextGuidedSession.questionOrder.length - 1)
      )
    );
    setGuidedAnswers(nextGuidedSession.answers ?? {});
    setGuidedChecked(nextGuidedSession.checked ?? {});

    setFinalSession(nextFinalSession);
    setRetryWrongIds(nextFinalSession.retryWrongIds ?? null);
    const restoredFinalIdx = isSessionValidForQuestions(savedFinal, allFinalQuestions)
      ? savedFinal.currentIndex
      : resolvedStage === 'tugas'
        ? safeSub
        : 0;
    setFinalIdx(
      Math.min(
        Math.max(0, restoredFinalIdx),
        Math.max(0, nextFinalSession.questionOrder.length - 1)
      )
    );
    setFinalAnswers(nextFinalSession.answers ?? {});

    if (resolvedStage === 'latihan' && !isSessionValidForQuestions(savedGuided, guidedQuestions)) {
      onUpsertExerciseSession(nextGuidedSession);
    }
    if (resolvedStage === 'tugas' && !isSessionValidForQuestions(savedFinal, allFinalQuestions)) {
      onUpsertExerciseSession(nextFinalSession);
    }

    onStageChange(lessonId, resolvedStage, safeSub);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessonId]);

  const orderedGuidedQuestions = useMemo(() => {
    if (!guidedSession) return guidedQuestions;
    return applyQuestionOrder(guidedQuestions, guidedSession.questionOrder).map((q) =>
      applyQuestionShuffle(
        q,
        guidedSession.optionOrders[q.id],
        guidedSession.tileOrders[q.id]
      )
    );
  }, [guidedQuestions, guidedSession]);

  const activeFinalQuestions = useMemo(() => {
    const base =
      retryWrongIds && retryWrongIds.length > 0
        ? allFinalQuestions.filter((q) => new Set(retryWrongIds).has(q.id))
        : allFinalQuestions;
    if (!finalSession) return base;
    return applyQuestionOrder(base, finalSession.questionOrder).map((q) =>
      applyQuestionShuffle(
        q,
        finalSession.optionOrders[q.id],
        finalSession.tileOrders[q.id]
      )
    );
  }, [allFinalQuestions, retryWrongIds, finalSession]);

  const moveStage = (nextStage: StudyStage, subIndex = 0) => {
    stopAllAudio();
    setStage(nextStage);
    onStageChange(lessonId, nextStage, subIndex);
    window.scrollTo({ top: 0 });
  };

  if (!lesson || lesson.status !== 'available') {
    return (
      <div className="book-card">
        <h1 style={{ margin: '0 0 0.5rem', fontSize: '1.3rem' }}>
          Pelajaran belum tersedia
        </h1>
        <p style={{ margin: '0 0 1rem', color: 'var(--ink-secondary)' }}>
          Pelajaran ini masih berstatus rancangan (Segera hadir). Silakan pilih pelajaran aktif dari daftar kurikulum.
        </p>
        <button
          type="button"
          className="btn btn-primary"
          onClick={onBackToCurriculum}
        >
          <ArrowLeft size={18} aria-hidden="true" />
          <span>Kembali ke Kurikulum</span>
        </button>
      </div>
    );
  }

  const currentStageIdx = STAGES.findIndex((s) => s.id === stage);
  const currentExample = examples[exampleIdx];
  const currentGuided = orderedGuidedQuestions[guidedIdx];
  const currentFinal = activeFinalQuestions[finalIdx];

  const savedProgress = progress.lessonProgress[lesson.id];
  const attemptDetails = savedProgress?.lastAttemptDetails ?? [];
  const wrongAttempts = attemptDetails.filter((a) => !a.isCorrect);
  const correctAttempts = attemptDetails.filter((a) => a.isCorrect);
  const nextLesson = getNextAvailableLesson(lesson.id);

  // Sinkronkan sub-indeks aktif ke localStorage agar refresh di tengah tahap memulihkan posisi yang sama.
  useEffect(() => {
    if (!lesson || lesson.status !== 'available') return;
    if (stage === 'contoh') {
      onStageChange(lessonId, 'contoh', exampleIdx);
    } else if (stage === 'latihan') {
      onStageChange(lessonId, 'latihan', guidedIdx);
    } else if (stage === 'tugas') {
      onStageChange(lessonId, 'tugas', finalIdx);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, exampleIdx, guidedIdx, finalIdx]);

  // Simpan sesi latihan terbimbing (urutan soal, urutan pilihan, jawaban, posisi) ke localStorage.
  useEffect(() => {
    if (!lesson || lesson.status !== 'available' || !guidedSession) return;
    if (stage !== 'latihan') return;
    onUpsertExerciseSession({
      ...guidedSession,
      currentIndex: guidedIdx,
      answers: guidedAnswers,
      checked: guidedChecked,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, guidedIdx, guidedAnswers, guidedChecked]);

  // Simpan sesi tugas akhir (urutan soal, urutan pilihan, jawaban, posisi) ke localStorage.
  useEffect(() => {
    if (!lesson || lesson.status !== 'available' || !finalSession) return;
    if (stage !== 'tugas') return;
    onUpsertExerciseSession({
      ...finalSession,
      currentIndex: finalIdx,
      answers: finalAnswers,
      retryWrongIds,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, finalIdx, finalAnswers, retryWrongIds]);
  const handleCheckGuided = () => {
    if (!currentGuided) return;
    const ans = guidedAnswers[currentGuided.id] ?? {};
    if (!isAnswered(currentGuided.mode, ans)) return;
    const res = gradeQuestionAnswer(currentGuided, ans);
    playAnswerEffect(res.isCorrect, progress.soundEffectsEnabled);
    setGuidedChecked((prev) => ({ ...prev, [currentGuided.id]: res }));
  };

  const handleRetryGuided = () => {
    if (!currentGuided) return;
    setGuidedChecked((prev) => ({ ...prev, [currentGuided.id]: null }));
    setGuidedAnswers((prev) => ({ ...prev, [currentGuided.id]: {} }));
  };

  // Penanganan pengumpulan tugas akhir
  const handleSubmitTask = () => {
    const records: QuestionAttemptRecord[] = activeFinalQuestions.map((q) => {
      const res = gradeQuestionAnswer(q, finalAnswers[q.id] ?? {});
      return {
        questionId: q.id,
        userAnswerText: res.userAnswerText,
        correctAnswerText: res.correctAnswerText,
        isCorrect: res.isCorrect,
      };
    });
    stopAllAudio();
    onSubmitFinalTask(
      lesson.id,
      records,
      lesson.objective.passThresholdPercent,
      Boolean(retryWrongIds && retryWrongIds.length > 0)
    );
    setRetryWrongIds(null);
    setOpenedResultIds({});
    setStage('hasil');
    window.scrollTo({ top: 0 });
  };

  const handleStartRetryWrong = () => {
    const wrongIds = wrongAttempts.map((item) => item.questionId);
    if (wrongIds.length === 0) return;
    stopAllAudio();
    const prevOrder =
      finalSession?.questionOrder ?? progress.lastQuestionOrders?.[finalSessionKey];
    const nextSession = createExerciseSession(lesson.id, 'final', allFinalQuestions, {
      previousQuestionOrder: prevOrder,
      retryWrongIds: wrongIds,
    });
    setFinalSession(nextSession);
    setRetryWrongIds(wrongIds);
    setFinalIdx(0);
    setFinalAnswers({});
    onUpsertExerciseSession(nextSession);
    setStage('tugas');
    onStageChange(lesson.id, 'tugas', 0);
    window.scrollTo({ top: 0 });
  };

  const handleStartFreshTask = () => {
    stopAllAudio();
    const prevOrder =
      finalSession?.questionOrder ?? progress.lastQuestionOrders?.[finalSessionKey];
    const nextSession = createExerciseSession(lesson.id, 'final', allFinalQuestions, {
      previousQuestionOrder: prevOrder,
    });
    setFinalSession(nextSession);
    setRetryWrongIds(null);
    setFinalIdx(0);
    setFinalAnswers({});
    onUpsertExerciseSession(nextSession);
    moveStage('tugas', 0);
  };

  const handleRestartGuided = () => {
    stopAllAudio();
    const prevOrder =
      guidedSession?.questionOrder ?? progress.lastQuestionOrders?.[guidedSessionKey];
    const nextSession = createExerciseSession(lesson.id, 'guided', guidedQuestions, {
      previousQuestionOrder: prevOrder,
    });
    setGuidedSession(nextSession);
    setGuidedIdx(0);
    setGuidedAnswers({});
    setGuidedChecked({});
    onUpsertExerciseSession(nextSession);
    onStageChange(lesson.id, 'latihan', 0);
    window.scrollTo({ top: 0 });
  };

  const handleToggleResultItem = (questionId: string, isCorrect: boolean) => {
    setOpenedResultIds((prev) => {
      const nextOpen = !prev[questionId];
      if (nextOpen) {
        playAnswerEffect(isCorrect, progress.soundEffectsEnabled);
      }
      return { ...prev, [questionId]: nextOpen };
    });
  };

  const handleExit = () => {
    stopAllAudio();
    onBackToCurriculum();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {/* Header Ruang Belajar: Tombol Kembali + Indikator Posisi */}
      <header className="book-card" style={{ padding: '1rem 1.15rem' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.6rem',
            flexWrap: 'wrap',
          }}
        >
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleExit}
          >
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Kembali</span>
          </button>

          <span
            style={{
              fontSize: '0.82rem',
              fontWeight: 700,
              color: 'var(--accent-indigo)',
            }}
          >
            {mod?.code} • Pelajaran {lesson.code}
          </span>
        </div>

        <h1
          style={{
            margin: '0.65rem 0 0',
            fontSize: '1.18rem',
            fontWeight: 700,
            lineHeight: 1.3,
          }}
        >
          {lesson.title}
        </h1>

        <div
          className="stage-stepper"
          role="navigation"
          aria-label="Indikator posisi belajar"
        >
          {STAGES.map((item, idx) => {
            const isCurrent = idx === currentStageIdx;
            const isDone = idx < currentStageIdx;
            return (
              <div
                key={item.id}
                className={`stage-step ${isCurrent ? 'is-current' : ''} ${
                  isDone ? 'is-done' : ''
                }`}
                aria-current={isCurrent ? 'step' : undefined}
              >
                <div className="stage-bar" />
                <span className="stage-label">
                  {idx + 1}. {item.label}
                </span>
              </div>
            );
          })}
        </div>
      </header>

      {/* =============================================================== */}
      {/* TAHAP 1: TUJUAN                                                 */}
      {/* =============================================================== */}
      {stage === 'tujuan' && (
        <section className="book-card" aria-labelledby="stage-tujuan-title">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '0.5rem',
              marginBottom: '0.75rem',
            }}
          >
            <span className="status-pill status-available">
              <Target size={14} aria-hidden="true" />
              <span>Tahap 1 dari 5 • Tujuan Pelajaran</span>
            </span>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.3rem',
                fontSize: '0.84rem',
                color: 'var(--ink-muted)',
              }}
            >
              <Clock size={15} aria-hidden="true" />
              <span>~{lesson.estimatedMinutes} menit</span>
            </span>
          </div>

          <h2
            id="stage-tujuan-title"
            style={{ margin: '0 0 0.65rem', fontSize: '1.22rem', lineHeight: 1.35 }}
          >
            {lesson.objective.summary}
          </h2>

          <p
            style={{
              margin: '0 0 1rem',
              fontSize: '0.94rem',
              color: 'var(--ink-secondary)',
            }}
          >
            {lesson.objective.whyItMatters}
          </p>

          <div className="book-note" style={{ marginBottom: '1.25rem' }}>
            <strong
              style={{
                display: 'block',
                marginBottom: '0.45rem',
                fontSize: '0.92rem',
              }}
            >
              Yang akan diuji di tugas akhir (target minimal {lesson.objective.passThresholdPercent}%):
            </strong>
            <ul
              style={{
                margin: 0,
                paddingLeft: '1.2rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.35rem',
                fontSize: '0.9rem',
                color: 'var(--ink-secondary)',
              }}
            >
              {lesson.objective.observableCriteria.map((criterion, idx) => (
                <li key={idx}>{criterion}</li>
              ))}
            </ul>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-full"
            onClick={() => {
              setExampleIdx(0);
              moveStage('contoh');
            }}
          >
            <span>Mulai Contoh Bersuara</span>
            <ArrowRight size={18} aria-hidden="true" />
          </button>
        </section>
      )}

      {/* =============================================================== */}
      {/* TAHAP 2: CONTOH BERSUARA (SATU CONTOH PER LAYAR)                */}
      {/* =============================================================== */}
      {stage === 'contoh' && currentExample && (
        <section className="book-card" aria-labelledby="stage-contoh-title">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '0.6rem',
              marginBottom: '0.9rem',
            }}
          >
            <span className="status-pill status-available" id="stage-contoh-title">
              Contoh {exampleIdx + 1} dari {examples.length}
            </span>

            {/* Sakelar Romaji */}
            <button
              type="button"
              role="switch"
              aria-checked={progress.showRomajiInExamples}
              className="switch-btn"
              onClick={onToggleRomaji}
            >
              <span>Romaji</span>
              <span
                className={`switch-track ${
                  progress.showRomajiInExamples ? 'is-on' : ''
                }`}
                aria-hidden="true"
              >
                <span className="switch-thumb" />
              </span>
              <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                {progress.showRomajiInExamples ? 'Tampil' : 'Sembunyi'}
              </span>
            </button>
          </div>

          {/* Navigasi cepat antar butir contoh */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.4rem',
              marginBottom: '1rem',
            }}
            role="tablist"
            aria-label="Pilih contoh materi"
          >
            {examples.map((ex, idx) => {
              const active = idx === exampleIdx;
              const shortLabel =
                ex.category === 'kana' ? ex.japanese : `${idx + 1}`;
              return (
                <button
                  key={ex.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    stopAllAudio();
                    setExampleIdx(idx);
                  }}
                  className={`btn btn-sm ${active ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ minWidth: 42, paddingInline: '0.7rem' }}
                >
                  <span className={ex.category === 'kana' ? 'jp-text' : ''} lang="ja">
                    {shortLabel}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Papan pelafalan cepat A→あ, I→い, dst. + Putar Semua untuk pelajaran kana */}
          <KanaSoundBoard examples={examples} />

          {/* Tampilan Materi Utama */}
          <div
            style={{
              padding: '1.15rem 1rem',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-warm)',
              backgroundColor: 'var(--bg-paper)',
              display: 'flex',
              flexDirection: 'column',
              alignItems:
                currentExample.category === 'kana' ? 'center' : 'stretch',
              gap: '0.85rem',
              marginBottom: '1rem',
            }}
          >
            {currentExample.category === 'kana' ? (
              <div className="kana-paper-box">
                <span className="kana-paper-glyph" lang="ja">
                  {currentExample.japanese}
                </span>
              </div>
            ) : currentExample.dialogueLines &&
              currentExample.dialogueLines.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
                {currentExample.dialogueLines.map((line, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: '0.75rem 0.9rem',
                      borderRadius: 'var(--radius-sm)',
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border-warm)',
                    }}
                  >
                    <div
                      style={{
                        fontSize: '0.76rem',
                        fontWeight: 700,
                        color: 'var(--accent-indigo)',
                        marginBottom: '0.2rem',
                      }}
                    >
                      {line.speaker}
                    </div>
                    <div
                      className="jp-text"
                      lang="ja"
                      style={{
                        fontSize: '1.35rem',
                        fontWeight: 600,
                        lineHeight: 1.5,
                      }}
                    >
                      {line.japanese}
                    </div>
                    {progress.showRomajiInExamples && (
                      <div
                        style={{
                          fontSize: '0.9rem',
                          color: 'var(--accent-indigo)',
                          fontWeight: 600,
                          marginTop: '0.15rem',
                        }}
                      >
                        {line.romaji}
                      </div>
                    )}
                    <div
                      style={{
                        fontSize: '0.9rem',
                        color: 'var(--ink-secondary)',
                        marginTop: '0.2rem',
                      }}
                    >
                      {line.indonesian}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div
                className="jp-text"
                lang="ja"
                style={{
                  fontSize: 'clamp(1.75rem, 6.5vw, 2.5rem)',
                  fontWeight: 600,
                  lineHeight: 1.45,
                  color: 'var(--ink-primary)',
                }}
              >
                {currentExample.japanese}
              </div>
            )}

            {currentExample.category !== 'dialogue' && (
              <div
                style={{
                  textAlign:
                    currentExample.category === 'kana' ? 'center' : 'left',
                  width: '100%',
                }}
              >
                {progress.showRomajiInExamples && (
                  <div
                    style={{
                      fontSize: '1.15rem',
                      fontWeight: 700,
                      color: 'var(--accent-indigo)',
                      marginBottom: '0.25rem',
                    }}
                  >
                    Romaji: {currentExample.romaji}
                  </div>
                )}
                <div
                  style={{
                    fontSize: '1rem',
                    fontWeight: 600,
                    color: 'var(--ink-primary)',
                  }}
                >
                  Arti: {currentExample.indonesian}
                </div>
              </div>
            )}

            {/* Kontrol Suara: Hanya berputar setelah ditekan */}
            <div style={{ width: '100%', display: 'flex', justifyContent: currentExample.category === 'kana' ? 'center' : 'flex-start' }}>
              <AudioControls example={currentExample} />
            </div>
          </div>

          <div className="book-note" style={{ marginBottom: '1.15rem' }}>
            <strong style={{ display: 'block', fontSize: '0.88rem', marginBottom: '0.2rem' }}>
              Catatan pelafalan
            </strong>
            <p style={{ margin: 0, fontSize: '0.92rem', color: 'var(--ink-secondary)' }}>
              {currentExample.pronunciationNote}
            </p>
          </div>

          {/* Navigasi bawah Contoh */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '0.65rem',
            }}
          >
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                stopAllAudio();
                if (exampleIdx > 0) {
                  setExampleIdx((i) => i - 1);
                } else {
                  moveStage('tujuan');
                }
              }}
            >
              <ArrowLeft size={17} aria-hidden="true" />
              <span>{exampleIdx > 0 ? 'Sebelumnya' : 'Ke Tujuan'}</span>
            </button>

            {exampleIdx < examples.length - 1 ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  stopAllAudio();
                  setExampleIdx((i) => i + 1);
                }}
              >
                <span>Contoh berikutnya</span>
                <ArrowRight size={17} aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  const targetIdx = guidedSession?.currentIndex ?? 0;
                  setGuidedIdx(
                    Math.min(
                      Math.max(0, targetIdx),
                      Math.max(0, orderedGuidedQuestions.length - 1)
                    )
                  );
                  if (guidedSession) {
                    onUpsertExerciseSession(guidedSession);
                  }
                  moveStage('latihan', targetIdx);
                }}
              >
                <span>Latihan terbimbing</span>
                <ArrowRight size={17} aria-hidden="true" />
              </button>
            )}
          </div>
        </section>
      )}

      {/* =============================================================== */}
      {/* TAHAP 3: LATIHAN TERBIMBING                                     */}
      {/* =============================================================== */}
      {stage === 'latihan' && currentGuided && (
        <section className="book-card" aria-label="Latihan terbimbing">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.6rem',
              flexWrap: 'wrap',
              fontSize: '0.84rem',
              fontWeight: 700,
              color: 'var(--ink-muted)',
              marginBottom: '0.65rem',
            }}
          >
            <span>
              Latihan {guidedIdx + 1} dari {orderedGuidedQuestions.length}
            </span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={handleRestartGuided}
              style={{ minHeight: 32, padding: '0.2rem 0.55rem', fontSize: '0.78rem' }}
            >
              <RotateCcw size={14} aria-hidden="true" />
              <span>Ulangi Latihan</span>
            </button>
          </div>

          <QuestionCard
            question={currentGuided}
            modeContext="guided"
            answer={guidedAnswers[currentGuided.id] ?? {}}
            onChangeAnswer={(next) =>
              setGuidedAnswers((prev) => ({
                ...prev,
                [currentGuided.id]: next,
              }))
            }
            checkedResult={guidedChecked[currentGuided.id] ?? null}
            onKeyboardSubmit={() => {
              if (guidedChecked[currentGuided.id]) {
                if (guidedIdx < orderedGuidedQuestions.length - 1) {
                  stopAllAudio();
                  setGuidedIdx((i) => i + 1);
                } else {
                  handleStartFreshTask();
                }
              } else {
                handleCheckGuided();
              }
            }}
          />

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.65rem',
              marginTop: '1.25rem',
            }}
          >
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                stopAllAudio();
                if (guidedIdx > 0) {
                  setGuidedIdx((i) => i - 1);
                } else {
                  moveStage('contoh');
                }
              }}
            >
              <ArrowLeft size={17} aria-hidden="true" />
              <span>{guidedIdx > 0 ? 'Sebelumnya' : 'Ke Contoh'}</span>
            </button>

            {!guidedChecked[currentGuided.id] ? (
              <button
                type="button"
                className="btn btn-primary"
                style={{ flex: 1 }}
                disabled={
                  !isAnswered(
                    currentGuided.mode,
                    guidedAnswers[currentGuided.id]
                  )
                }
                onClick={handleCheckGuided}
              >
                <span>Periksa jawaban</span>
              </button>
            ) : (
              <>
                {!guidedChecked[currentGuided.id]?.isCorrect && (
                  <button
                    type="button"
                    className="btn btn-soft"
                    onClick={handleRetryGuided}
                  >
                    <RotateCcw size={16} aria-hidden="true" />
                    <span>Coba jawab lagi</span>
                  </button>
                )}

                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ flex: 1 }}
                  onClick={() => {
                    stopAllAudio();
                    if (guidedIdx < orderedGuidedQuestions.length - 1) {
                      setGuidedIdx((i) => i + 1);
                    } else {
                      handleStartFreshTask();
                    }
                  }}
                >
                  <span>
                    {guidedIdx < orderedGuidedQuestions.length - 1
                      ? 'Latihan berikutnya'
                      : 'Mulai Tugas Akhir'}
                  </span>
                  <ArrowRight size={17} aria-hidden="true" />
                </button>
              </>
            )}
          </div>
        </section>
      )}

      {/* =============================================================== */}
      {/* TAHAP 4: TUGAS AKHIR (MANDIRI TANPA PETUNJUK)                   */}
      {/* =============================================================== */}
      {stage === 'tugas' && currentFinal && (
        <section className="book-card" aria-label="Tugas akhir pelajaran">
          {retryWrongIds && retryWrongIds.length > 0 && (
            <div
              className="feedback-box is-hint"
              style={{ marginBottom: '0.9rem' }}
              role="status"
            >
              <RotateCcw size={18} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
              <div style={{ fontSize: '0.9rem' }}>
                <strong>Mode Mengulang yang Salah:</strong> Kerjakan kembali{' '}
                {activeFinalQuestions.length} soal yang sebelumnya keliru tanpa petunjuk.
              </div>
            </div>
          )}

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: '0.84rem',
              fontWeight: 700,
              color: 'var(--ink-muted)',
              marginBottom: '0.65rem',
            }}
          >
            <span>
              Soal {finalIdx + 1} dari {activeFinalQuestions.length}
            </span>
            <span>
              Terjawab{' '}
              {
                activeFinalQuestions.filter((q) =>
                  isAnswered(q.mode, finalAnswers[q.id])
                ).length
              }
              /{activeFinalQuestions.length}
            </span>
          </div>

          <QuestionCard
            question={currentFinal}
            modeContext="final"
            answer={finalAnswers[currentFinal.id] ?? {}}
            onChangeAnswer={(next) =>
              setFinalAnswers((prev) => ({
                ...prev,
                [currentFinal.id]: next,
              }))
            }
            onKeyboardSubmit={() => {
              if (!isAnswered(currentFinal.mode, finalAnswers[currentFinal.id])) {
                return;
              }
              if (finalIdx < activeFinalQuestions.length - 1) {
                stopAllAudio();
                setFinalIdx((i) => i + 1);
              } else {
                const allFilled = activeFinalQuestions.every((q) =>
                  isAnswered(q.mode, finalAnswers[q.id])
                );
                if (allFilled) {
                  handleSubmitTask();
                }
              }
            }}
          />

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '0.65rem',
              marginTop: '1.25rem',
            }}
          >
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                stopAllAudio();
                if (finalIdx > 0) {
                  setFinalIdx((i) => i - 1);
                } else if (retryWrongIds) {
                  setRetryWrongIds(null);
                  moveStage('hasil');
                } else {
                  moveStage('latihan');
                }
              }}
            >
              <ArrowLeft size={17} aria-hidden="true" />
              <span>
                {finalIdx > 0
                  ? 'Soal sebelumnya'
                  : retryWrongIds
                    ? 'Ke Hasil'
                    : 'Ke Latihan'}
              </span>
            </button>

            {finalIdx < activeFinalQuestions.length - 1 ? (
              <button
                type="button"
                className="btn btn-primary"
                disabled={
                  !isAnswered(currentFinal.mode, finalAnswers[currentFinal.id])
                }
                onClick={() => {
                  stopAllAudio();
                  setFinalIdx((i) => i + 1);
                }}
              >
                <span>Soal berikutnya</span>
                <ArrowRight size={17} aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-primary"
                disabled={
                  !activeFinalQuestions.every((q) =>
                    isAnswered(q.mode, finalAnswers[q.id])
                  )
                }
                onClick={handleSubmitTask}
              >
                <span>Kumpulkan Tugas</span>
                <CheckCircle2 size={17} aria-hidden="true" />
              </button>
            )}
          </div>
        </section>
      )}

      {/* =============================================================== */}
      {/* TAHAP 5: HASIL                                                  */}
      {/* =============================================================== */}
      {stage === 'hasil' && savedProgress?.lastScore && (
        <section className="book-card" aria-labelledby="hasil-heading">
          <div
            className={`feedback-box ${
              savedProgress.lastScore.passed ? 'is-ok' : 'is-err'
            }`}
            style={{ marginBottom: '1.15rem' }}
          >
            {savedProgress.lastScore.passed ? (
              <CheckCircle2 size={24} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
            ) : (
              <AlertCircle size={24} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
            )}
            <div>
              <div
                style={{
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.03em',
                }}
              >
                {savedProgress.lastScore.passed
                  ? 'Target Tercapai'
                  : 'Perlu Pengulangan Bagian yang Salah'}
              </div>
              <h2
                id="hasil-heading"
                style={{ margin: '0.15rem 0 0.25rem', fontSize: '1.35rem' }}
              >
                Skor Anda: {savedProgress.lastScore.correct} dari{' '}
                {savedProgress.lastScore.total} benar (
                {savedProgress.lastScore.percent}%)
              </h2>
              <p style={{ margin: 0, fontSize: '0.92rem' }}>
                {wrongAttempts.length === 0
                  ? 'Semua soal tugas akhir terjawab tepat. Pelajaran ini sudah tuntas.'
                  : `${wrongAttempts.length} soal yang masih salah telah dicatat ke halaman Ulasan agar mudah diulang.`}
              </p>
            </div>
          </div>

          {/* Penjelasan singkat untuk jawaban salah (buka per soal untuk mendengar efek & pembahasan) */}
          {wrongAttempts.length > 0 && (
            <div style={{ marginBottom: '1.25rem' }}>
              <h3
                style={{
                  margin: '0 0 0.65rem',
                  fontSize: '1.05rem',
                  color: 'var(--ink-primary)',
                }}
              >
                Hasil Jawaban Belum Tepat ({wrongAttempts.length})
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {wrongAttempts.map((item) => {
                  const q = getQuestionById(item.questionId);
                  if (!q) return null;
                  const ex = q.audioExampleId
                    ? getExampleById(q.audioExampleId)
                    : undefined;
                  const isOpen = Boolean(openedResultIds[item.questionId]);
                  return (
                    <div
                      key={item.questionId}
                      style={{
                        padding: '0.85rem 1rem',
                        borderRadius: 'var(--radius-md)',
                        border: '1.5px solid var(--err-border)',
                        backgroundColor: 'var(--err-bg)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.55rem',
                      }}
                    >
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => handleToggleResultItem(item.questionId, false)}
                        style={{
                          width: '100%',
                          background: 'transparent',
                          border: 0,
                          padding: 0,
                          textAlign: 'left',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '0.6rem',
                          color: 'var(--ink-primary)',
                        }}
                      >
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                          <span
                            style={{
                              fontSize: '0.78rem',
                              fontWeight: 700,
                              color: 'var(--err-text)',
                            }}
                          >
                            Belum tepat • {q.reviewTopic}
                          </span>
                          <span style={{ fontWeight: 700 }}>{q.promptIndonesian}</span>
                        </div>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.25rem',
                            fontSize: '0.82rem',
                            fontWeight: 700,
                            color: 'var(--err-text)',
                            flexShrink: 0,
                          }}
                        >
                          <span>{isOpen ? 'Tutup' : 'Buka hasil'}</span>
                          {isOpen ? (
                            <ChevronUp size={16} aria-hidden="true" />
                          ) : (
                            <ChevronDown size={16} aria-hidden="true" />
                          )}
                        </span>
                      </button>

                      {isOpen && (
                        <div
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '0.5rem',
                            paddingTop: '0.5rem',
                            borderTop: '1px solid rgba(184, 58, 42, 0.25)',
                          }}
                        >
                          {ex && (
                            <div
                              style={{
                                padding: '0.6rem 0.75rem',
                                borderRadius: 'var(--radius-sm)',
                                backgroundColor: 'var(--bg-surface)',
                                border: '1px solid var(--border-warm)',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '0.45rem',
                              }}
                            >
                              <div className="jp-text" lang="ja" style={{ fontWeight: 700 }}>
                                {ex.japanese} ({ex.romaji})
                              </div>
                              <div style={{ fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>
                                {ex.indonesian}
                              </div>
                              <AudioControls example={ex} compact />
                            </div>
                          )}

                          <div style={{ fontSize: '0.9rem', color: 'var(--err-text)' }}>
                            <strong>Jawaban Anda:</strong> {item.userAnswerText}
                          </div>
                          <div style={{ fontSize: '0.9rem', color: 'var(--ok-text)' }}>
                            <strong>Jawaban yang benar:</strong>{' '}
                            <span className="jp-text" lang="ja">
                              {item.correctAnswerText}
                            </span>
                          </div>
                          <p
                            style={{
                              margin: 0,
                              fontSize: '0.9rem',
                              color: 'var(--ink-primary)',
                            }}
                          >
                            {q.explanation}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Ringkasan jawaban benar */}
          {correctAttempts.length > 0 && (
            <div style={{ marginBottom: '1.25rem' }}>
              <h3
                style={{
                  margin: '0 0 0.55rem',
                  fontSize: '0.98rem',
                  color: 'var(--ink-secondary)',
                }}
              >
                Hasil Jawaban Benar ({correctAttempts.length})
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                {correctAttempts.map((item) => {
                  const q = getQuestionById(item.questionId);
                  if (!q) return null;
                  const isOpen = Boolean(openedResultIds[item.questionId]);
                  return (
                    <div
                      key={item.questionId}
                      className="book-note"
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.45rem',
                        padding: '0.65rem 0.85rem',
                      }}
                    >
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => handleToggleResultItem(item.questionId, true)}
                        style={{
                          width: '100%',
                          background: 'transparent',
                          border: 0,
                          padding: 0,
                          textAlign: 'left',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '0.6rem',
                          flexWrap: 'wrap',
                        }}
                      >
                        <span style={{ fontSize: '0.9rem', color: 'var(--ink-primary)', fontWeight: 600 }}>
                          {q.reviewTopic}
                        </span>
                        <span className="status-pill status-completed">
                          <CheckCircle2 size={13} aria-hidden="true" />
                          <span className="jp-text" lang="ja">
                            Benar: {item.correctAnswerText}
                          </span>
                          {isOpen ? (
                            <ChevronUp size={14} aria-hidden="true" />
                          ) : (
                            <ChevronDown size={14} aria-hidden="true" />
                          )}
                        </span>
                      </button>

                      {isOpen && (
                        <p
                          style={{
                            margin: 0,
                            paddingTop: '0.4rem',
                            borderTop: '1px solid var(--border-warm)',
                            fontSize: '0.88rem',
                            color: 'var(--ink-secondary)',
                          }}
                        >
                          {q.explanation}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Tombol aksi di Hasil */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {wrongAttempts.length > 0 && (
              <button
                type="button"
                className="btn btn-primary btn-full"
                onClick={handleStartRetryWrong}
              >
                <RotateCcw size={18} aria-hidden="true" />
                <span>Ulangi yang salah ({wrongAttempts.length} soal)</span>
              </button>
            )}

            {nextLesson && nextLesson.status === 'available' ? (
              <button
                type="button"
                className={`btn ${
                  wrongAttempts.length === 0 ? 'btn-primary' : 'btn-secondary'
                } btn-full`}
                onClick={() => onOpenLesson(nextLesson.id, 'tujuan')}
              >
                <span>
                  Lanjut belajar: {nextLesson.code} {nextLesson.title}
                </span>
                <ArrowRight size={18} aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                className={`btn ${
                  wrongAttempts.length === 0 ? 'btn-primary' : 'btn-secondary'
                } btn-full`}
                onClick={handleExit}
              >
                <span>Lanjut belajar (Kembali ke Kurikulum)</span>
                <ArrowRight size={18} aria-hidden="true" />
              </button>
            )}

            {wrongAttempts.length === 0 && (
              <button
                type="button"
                className="btn btn-ghost btn-full"
                onClick={handleStartFreshTask}
              >
                <RotateCcw size={16} aria-hidden="true" />
                <span>Kerjakan ulang seluruh tugas akhir</span>
              </button>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
