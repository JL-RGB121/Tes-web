import { describe, expect, it } from 'vitest';
import type { LessonQuestion } from '../types/curriculum';
import { gradeQuestionAnswer } from './grading';
import {
  applyQuestionOrder,
  applyQuestionShuffle,
  createExerciseSession,
  isSessionValidForQuestions,
  shuffleDistinctIds,
  shuffleWordTiles,
} from './shuffle';
import {
  applyFinalTaskSubmission,
  createInitialProgressState,
  upsertExerciseSession,
} from './storage';

const SAMPLE_QUESTIONS: LessonQuestion[] = [
  {
    id: 'q-ki',
    lessonId: 'n5-test',
    phase: 'final',
    mode: 'multiple-choice',
    promptIndonesian: 'Pilih bunyi romaji yang tepat untuk き.',
    options: [
      { id: 'ka', label: 'ka' },
      { id: 'ki', label: 'ki' },
      { id: 'ku', label: 'ku' },
      { id: 'ke', label: 'ke' },
    ],
    correctOptionId: 'ki',
    reviewTopic: 'Kana き',
    explanation: 'き dibaca "ki".',
  },
  {
    id: 'q-kyo',
    lessonId: 'n5-test',
    phase: 'final',
    mode: 'multiple-choice',
    promptIndonesian: 'Pilih romaji utuh untuk きょ dan し.',
    options: [
      { id: 'shi', label: 'shi' },
      { id: 'kyo', label: 'kyo' },
      { id: 'kya', label: 'kya' },
      { id: 'shu', label: 'shu' },
    ],
    correctOptionId: 'kyo',
    reviewTopic: 'Bunyi gabungan きょ',
    explanation: 'きょ dibaca utuh sebagai "kyo".',
  },
  {
    id: 'q-shi-tiles',
    lessonId: 'n5-test',
    phase: 'final',
    mode: 'word-builder',
    promptIndonesian: 'Susun romaji untuk し dari kepingan berikut.',
    tiles: [
      { id: 't-s', text: 's' },
      { id: 't-h', text: 'h' },
      { id: 't-i', text: 'i' },
    ],
    correctTileTexts: ['s', 'h', 'i'],
    reviewTopic: 'Susun huruf shi',
    explanation: 'し ditulis "shi" dalam romaji.',
  },
];

describe('Pengacakan sesi latihan, pilihan, dan kepingan kata', () => {
  it('membuat urutan baru yang berbeda dari sesi sebelumnya bila soal > 1', () => {
    const ids = ['q1', 'q2', 'q3', 'q4'];
    // RNG konstan 0.99 selalu menghasilkan urutan asli pada Fisher-Yates
    const constantRng = () => 0.99;
    const nextOrder = shuffleDistinctIds(ids, ids, constantRng);

    expect(nextOrder).toHaveLength(4);
    expect(new Set(nextOrder)).toEqual(new Set(ids));
    expect(nextOrder).not.toEqual(ids);
  });

  it('menangani materi dengan hanya satu soal tanpa error', () => {
    const singleQuestion = [SAMPLE_QUESTIONS[0]];
    const session1 = createExerciseSession('n5-single', 'final', singleQuestion);
    const session2 = createExerciseSession('n5-single', 'final', singleQuestion, {
      previousQuestionOrder: session1.questionOrder,
    });

    expect(session1.questionOrder).toEqual(['q-ki']);
    expect(session2.questionOrder).toEqual(['q-ki']);
    expect(isSessionValidForQuestions(session1, singleQuestion)).toBe(true);
  });

  it('memindahkan pilihan multi-huruf ("shi", "kyo") secara utuh dan menjaga penilaian berbasis ID', () => {
    const session = createExerciseSession('n5-test', 'final', SAMPLE_QUESTIONS);
    const ordered = applyQuestionOrder(SAMPLE_QUESTIONS, session.questionOrder);

    const qKyo = ordered.find((q) => q.id === 'q-kyo');
    expect(qKyo).toBeDefined();

    const shuffledKyo = applyQuestionShuffle(
      qKyo!,
      session.optionOrders['q-kyo'],
      session.tileOrders['q-kyo']
    );

    const labels = shuffledKyo.options?.map((o) => o.label) ?? [];
    expect(new Set(labels)).toEqual(new Set(['shi', 'kyo', 'kya', 'shu']));
    expect(gradeQuestionAnswer(shuffledKyo, { selectedOptionId: 'kyo' }).isCorrect).toBe(true);
    expect(gradeQuestionAnswer(shuffledKyo, { selectedOptionId: 'shi' }).isCorrect).toBe(false);
  });

  it('mengacak kepingan huruf termasuk huruf berulang dengan ID unik dan menilai urutan pilihan', () => {
    const repeatedTiles = [
      { id: 't-1', text: 'k' },
      { id: 't-2', text: 'o' },
      { id: 't-3', text: 'k' },
      { id: 't-4', text: 'o' },
    ];
    const shuffled = shuffleWordTiles(repeatedTiles, ['k', 'o', 'k', 'o']);

    expect(shuffled).toHaveLength(4);
    expect(new Set(shuffled.map((t) => t.id)).size).toBe(4);
    expect(shuffled.map((t) => t.text)).not.toEqual(['k', 'o', 'k', 'o']);

    const qShi = applyQuestionShuffle(
      SAMPLE_QUESTIONS[2],
      undefined,
      ['t-i', 't-s', 't-h']
    );
    expect(qShi.tiles?.map((t) => t.text)).toEqual(['i', 's', 'h']);

    const tileByText = new Map((qShi.tiles ?? []).map((t) => [t.text, t]));
    const result = gradeQuestionAnswer(qShi, {
      selectedTiles: [
        tileByText.get('s')!,
        tileByText.get('h')!,
        tileByText.get('i')!,
      ],
    });
    expect(result.isCorrect).toBe(true);
    expect(result.userAnswerText).toBe('shi');
  });

  it('menyimpan sesi aktif dan mengosongkannya setelah tugas dikumpulkan sambil menyimpan urutan terakhir', () => {
    const initial = createInitialProgressState();
    const session = createExerciseSession('n5-test', 'final', SAMPLE_QUESTIONS);
    const withAnswer = {
      ...session,
      currentIndex: 1,
      answers: {
        [session.questionOrder[0]]: { selectedOptionId: 'ki' },
      },
    };

    const saved = upsertExerciseSession(initial, withAnswer);
    expect(saved.activeSessions?.['n5-test::final']?.currentIndex).toBe(1);
    expect(saved.activeSessions?.['n5-test::final']?.questionOrder).toEqual(
      session.questionOrder
    );

    const submitted = applyFinalTaskSubmission(
      saved,
      'n5-test',
      [
        {
          questionId: 'q-ki',
          userAnswerText: 'ki',
          correctAnswerText: 'ki',
          isCorrect: true,
        },
      ],
      75,
      false,
      '2026-12-11T03:50:00Z'
    );

    expect(submitted.activeSessions?.['n5-test::final']).toBeUndefined();
    expect(submitted.lastQuestionOrders?.['n5-test::final']).toEqual(
      session.questionOrder
    );
  });
});
