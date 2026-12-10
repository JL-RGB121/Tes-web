import { describe, expect, it } from 'vitest';
import { LESSON_QUESTIONS } from '../data/questions';
import { gradeQuestionAnswer } from './grading';
import {
  applyFinalTaskSubmission,
  createInitialProgressState,
  getActiveReviewItems,
  markLessonStage,
  resolveReviewQuestion,
} from './storage';

describe('Penilaian soal dan antrean ulasan', () => {
  it('menilai soal pilihan huruf dan susun kata dengan tepat', () => {
    const qVowel = LESSON_QUESTIONS['q-1-1-f1'];
    expect(gradeQuestionAnswer(qVowel, { selectedOptionId: 'e' }).isCorrect).toBe(true);
    expect(gradeQuestionAnswer(qVowel, { selectedOptionId: 'a' }).isCorrect).toBe(false);

    const qClock = LESSON_QUESTIONS['q-4-3-f1'];
    const correctClock = gradeQuestionAnswer(qClock, {
      selectedTiles: [
        { id: 't-shichi', text: 'しち' },
        { id: 't-ji', text: 'じ' },
        { id: 't-desu', text: 'です' },
      ],
    });
    expect(correctClock.isCorrect).toBe(true);
    expect(correctClock.correctAnswerText).toBe('しちじです');

    const wrongClock = gradeQuestionAnswer(qClock, {
      selectedTiles: [
        { id: 't-nana', text: 'なな' },
        { id: 't-ji', text: 'じ' },
        { id: 't-desu', text: 'です' },
      ],
    });
    expect(wrongClock.isCorrect).toBe(false);
  });

  it('mencatat jawaban salah ke Ulasan lalu membersihkannya saat Ulangi yang salah berhasil', () => {
    const initial = createInitialProgressState();
    const afterFirstTry = applyFinalTaskSubmission(
      initial,
      'n5-1-1-hiragana-vokal',
      [
        { questionId: 'q-1-1-f1', userAnswerText: 'え', correctAnswerText: 'え', isCorrect: true },
        { questionId: 'q-1-1-f2', userAnswerText: 'あ', correctAnswerText: 'う', isCorrect: false },
        { questionId: 'q-1-1-f3', userAnswerText: 'お', correctAnswerText: 'お', isCorrect: true },
        { questionId: 'q-1-1-f4', userAnswerText: 'あお', correctAnswerText: 'あお', isCorrect: true },
      ],
      75,
      false,
      '2026-12-10T01:00:00Z'
    );

    expect(afterFirstTry.lessonProgress['n5-1-1-hiragana-vokal'].lastScore?.correct).toBe(3);
    expect(getActiveReviewItems(afterFirstTry).map((r) => r.questionId)).toEqual(['q-1-1-f2']);

    const afterRetryWrong = applyFinalTaskSubmission(
      afterFirstTry,
      'n5-1-1-hiragana-vokal',
      [
        { questionId: 'q-1-1-f2', userAnswerText: 'う', correctAnswerText: 'う', isCorrect: true },
      ],
      75,
      true,
      '2026-12-10T01:05:00Z'
    );

    expect(afterRetryWrong.lessonProgress['n5-1-1-hiragana-vokal'].lastScore?.correct).toBe(4);
    expect(afterRetryWrong.lessonProgress['n5-1-1-hiragana-vokal'].lastScore?.percent).toBe(100);
    expect(getActiveReviewItems(afterRetryWrong)).toEqual([]);
  });

  it('menyelesaikan item ulasan dari halaman Ulasan saat dijawab benar', () => {
    const initial = createInitialProgressState();
    const withWrong = applyFinalTaskSubmission(
      initial,
      'n5-4-5-harga-di-toko',
      [
        {
          questionId: 'q-4-5-f1',
          userAnswerText: '¥600 (roppyaku en)',
          correctAnswerText: '¥300 (sanbyaku en)',
          isCorrect: false,
        },
      ],
      75,
      false,
      '2026-12-10T02:00:00Z'
    );

    expect(getActiveReviewItems(withWrong)).toHaveLength(1);
    const resolved = resolveReviewQuestion(
      withWrong,
      'q-4-5-f1',
      true,
      '¥300 (sanbyaku en)',
      '2026-12-10T02:05:00Z'
    );
    expect(getActiveReviewItems(resolved)).toHaveLength(0);
  });

  it('menandai pelajaran selesai setelah tugas dikumpulkan dan menyimpan posisi sub-indeks', () => {
    const initial = createInitialProgressState();
    const atExample3 = markLessonStage(initial, 'n5-1-1-hiragana-vokal', 'contoh', 2);
    expect(atExample3.lastStage).toBe('contoh');
    expect(atExample3.lastSubIndex).toBe(2);

    const submitted = applyFinalTaskSubmission(
      atExample3,
      'n5-1-1-hiragana-vokal',
      [
        { questionId: 'q-1-1-f1', userAnswerText: 'あ', correctAnswerText: 'え', isCorrect: false },
        { questionId: 'q-1-1-f2', userAnswerText: 'い', correctAnswerText: 'う', isCorrect: false },
      ],
      75,
      false,
      '2026-12-10T03:00:00Z'
    );
    expect(submitted.lessonProgress['n5-1-1-hiragana-vokal'].status).toBe('completed');
    expect(submitted.lessonProgress['n5-1-1-hiragana-vokal'].lastScore?.passed).toBe(false);
    expect(submitted.soundEffectsEnabled).toBe(true);
  });
});
