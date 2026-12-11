import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  RotateCcw,
} from 'lucide-react';
import { QuestionCard } from '../components/QuestionCard';
import {
  FIRST_LESSON_ID,
  getLessonById,
  getQuestionById,
} from '../data/catalog';
import type { LearnerProgressState } from '../types/progress';
import { stopAllAudio } from '../utils/audio';
import {
  gradeQuestionAnswer,
  type GradedResult,
  type UserAnswerInput,
} from '../utils/grading';
import {
  applyQuestionShuffle,
  shuffleDistinctIds,
  shuffleWordTiles,
} from '../utils/shuffle';
import { playAnswerEffect } from '../utils/soundEffects';
import { getActiveReviewItems } from '../utils/storage';

interface ReviewPageProps {
  progress: LearnerProgressState;
  onResolveReview: (
    questionId: string,
    isCorrect: boolean,
    userAnswerText: string
  ) => void;
  onStartLesson: (lessonId: string) => void;
  onNavigateCurriculum: () => void;
}

export function ReviewPage({
  progress,
  onResolveReview,
  onStartLesson,
  onNavigateCurriculum,
}: ReviewPageProps) {
  const activeItems = getActiveReviewItems(progress);
  const [selectedQuestionId, setSelectedQuestionId] = useState<string | null>(
    null
  );
  const [answers, setAnswers] = useState<Record<string, UserAnswerInput>>({});
  const [lastFeedback, setLastFeedback] = useState<{
    questionId: string;
    result: GradedResult;
  } | null>(null);

  const currentItem =
    activeItems.find((item) => item.questionId === selectedQuestionId) ??
    activeItems[0];
  const currentQuestion = currentItem
    ? getQuestionById(currentItem.questionId)
    : undefined;
  const sourceLesson = currentItem
    ? getLessonById(currentItem.lessonId)
    : undefined;

  const [reviewOrders, setReviewOrders] = useState<
    Record<string, { optionOrder?: string[]; tileOrder?: string[] }>
  >({});

  useEffect(() => {
    if (!currentQuestion) return;
    setReviewOrders((prev) => {
      if (prev[currentQuestion.id]) return prev;
      return {
        ...prev,
        [currentQuestion.id]: {
          optionOrder: currentQuestion.options
            ? shuffleDistinctIds(currentQuestion.options.map((o) => o.id))
            : undefined,
          tileOrder: currentQuestion.tiles
            ? shuffleWordTiles(
                currentQuestion.tiles,
                currentQuestion.correctTileTexts
              ).map((t) => t.id)
            : undefined,
        },
      };
    });
  }, [currentQuestion]);

  const shuffledCurrentQuestion = useMemo(() => {
    if (!currentQuestion) return undefined;
    const entry = reviewOrders[currentQuestion.id];
    if (!entry) return currentQuestion;
    return applyQuestionShuffle(
      currentQuestion,
      entry.optionOrder,
      entry.tileOrder
    );
  }, [currentQuestion, reviewOrders]);

  const isCurrentChecked =
    lastFeedback && currentQuestion?.id === lastFeedback.questionId
      ? lastFeedback.result
      : null;

  const currentAnswer = currentQuestion
    ? answers[currentQuestion.id] ?? {}
    : {};

  const canCheck = currentQuestion
    ? currentQuestion.mode === 'word-builder'
      ? Boolean(
          currentAnswer.selectedTiles && currentAnswer.selectedTiles.length > 0
        )
      : Boolean(currentAnswer.selectedOptionId)
    : false;

  const handleCheckReview = () => {
    if (!currentQuestion || !canCheck) return;
    const res = gradeQuestionAnswer(currentQuestion, currentAnswer);
    playAnswerEffect(res.isCorrect, progress.soundEffectsEnabled);
    setLastFeedback({ questionId: currentQuestion.id, result: res });
    if (!res.isCorrect) {
      onResolveReview(currentQuestion.id, false, res.userAnswerText);
    }
  };

  const handleConfirmMastered = () => {
    if (!lastFeedback || !lastFeedback.result.isCorrect) return;
    stopAllAudio();
    const resolvedId = lastFeedback.questionId;
    const answerText = lastFeedback.result.userAnswerText;
    setLastFeedback(null);
    setAnswers((prev) => {
      const next = { ...prev };
      delete next[resolvedId];
      return next;
    });
    setSelectedQuestionId(null);
    onResolveReview(resolvedId, true, answerText);
  };

  const handleRetryWrongReview = () => {
    if (!currentQuestion) return;
    setLastFeedback(null);
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: {} }));
    setReviewOrders((prev) => {
      const prevEntry = prev[currentQuestion.id];
      return {
        ...prev,
        [currentQuestion.id]: {
          optionOrder: currentQuestion.options
            ? shuffleDistinctIds(
                currentQuestion.options.map((o) => o.id),
                prevEntry?.optionOrder
              )
            : undefined,
          tileOrder: currentQuestion.tiles
            ? shuffleWordTiles(
                currentQuestion.tiles,
                currentQuestion.correctTileTexts,
                prevEntry?.tileOrder
              ).map((t) => t.id)
            : undefined,
        },
      };
    });
  };

  // Keadaan kosong: arahkan pengguna ke pelajaran pertama
  if (activeItems.length === 0) {
    const firstLesson = getLessonById(FIRST_LESSON_ID);
    return (
      <section className="book-card" aria-labelledby="review-empty-heading">
        <span className="status-pill status-completed" style={{ marginBottom: '0.75rem' }}>
          <CheckCircle2 size={14} aria-hidden="true" />
          <span>Daftar Ulasan Kosong</span>
        </span>

        <h1
          id="review-empty-heading"
          style={{ margin: '0 0 0.55rem', fontSize: '1.4rem', lineHeight: 1.3 }}
        >
          Belum ada materi yang perlu diulang
        </h1>

        <p style={{ margin: '0 0 1.2rem', color: 'var(--ink-secondary)' }}>
          Setiap jawaban yang masih keliru di Tugas Akhir akan otomatis masuk ke halaman ini supaya bisa Anda latih kembali sampai mantap.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
          <button
            type="button"
            className="btn btn-primary btn-full"
            onClick={() => onStartLesson(FIRST_LESSON_ID)}
          >
            <span>
              Mulai pelajaran pertama ({firstLesson?.code}: {firstLesson?.title})
            </span>
            <ArrowRight size={18} aria-hidden="true" />
          </button>

          <button
            type="button"
            className="btn btn-secondary btn-full"
            onClick={onNavigateCurriculum}
          >
            <BookOpen size={18} aria-hidden="true" />
            <span>Lihat Daftar Kurikulum</span>
          </button>
        </div>
      </section>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
      <header className="book-card">
        <span className="status-pill status-progress" style={{ marginBottom: '0.55rem' }}>
          <RotateCcw size={14} aria-hidden="true" />
          <span>{activeItems.length} materi perlu diulang</span>
        </span>
        <h1 style={{ margin: '0 0 0.35rem', fontSize: '1.4rem' }}>
          Ulasan Materi yang Masih Keliru
        </h1>
        <p style={{ margin: 0, fontSize: '0.94rem', color: 'var(--ink-secondary)' }}>
          Jawab ulang soal berikut dengan benar untuk menandainya selesai dari daftar ulasan.
        </p>
      </header>

      {/* Daftar chip pemilih item ulasan bila lebih dari satu */}
      {activeItems.length > 1 && (
        <div
          style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}
          role="tablist"
          aria-label="Pilih materi ulasan"
        >
          {activeItems.map((item, idx) => {
            const q = getQuestionById(item.questionId);
            const active = item.questionId === currentItem?.questionId;
            return (
              <button
                key={item.questionId}
                type="button"
                role="tab"
                aria-selected={active}
                className={`btn btn-sm ${active ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => {
                  stopAllAudio();
                  setLastFeedback(null);
                  setSelectedQuestionId(item.questionId);
                }}
              >
                <span>
                  {idx + 1}. {q?.reviewTopic ?? 'Materi'}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Kartu latihan ulasan aktif */}
      {currentItem && currentQuestion && (
        <section className="book-card" aria-label="Latihan ulasan aktif">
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
            <span style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--accent-indigo)' }}>
              Dari {sourceLesson?.code} • {sourceLesson?.title}
            </span>
            <span className="status-pill status-coming-soon">
              Keliru {currentItem.wrongCount}× • Jawaban sebelumnya: {currentItem.lastUserAnswer}
            </span>
          </div>

          <QuestionCard
            question={shuffledCurrentQuestion ?? currentQuestion}
            modeContext="review"
            answer={currentAnswer}
            onChangeAnswer={(next) =>
              setAnswers((prev) => ({ ...prev, [currentQuestion.id]: next }))
            }
            checkedResult={isCurrentChecked}
            onKeyboardSubmit={() => {
              if (isCurrentChecked?.isCorrect) {
                handleConfirmMastered();
              } else if (!isCurrentChecked && canCheck) {
                handleCheckReview();
              }
            }}
          />

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.65rem',
              marginTop: '1.2rem',
            }}
          >
            {!isCurrentChecked ? (
              <button
                type="button"
                className="btn btn-primary btn-full"
                disabled={!canCheck}
                onClick={handleCheckReview}
              >
                <span>Periksa jawaban ulasan</span>
              </button>
            ) : isCurrentChecked.isCorrect ? (
              <button
                type="button"
                className="btn btn-primary btn-full"
                onClick={handleConfirmMastered}
              >
                <CheckCircle2 size={18} aria-hidden="true" />
                <span>Tandai selesai & lanjutkan</span>
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-soft btn-full"
                onClick={handleRetryWrongReview}
              >
                <RotateCcw size={17} aria-hidden="true" />
                <span>Coba jawab ulang</span>
              </button>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
