import type { LessonQuestion, WordTile } from '../types/curriculum';
import type { ExercisePhase, ExerciseSessionState } from '../types/progress';

export type RandomSource = () => number;

/**
 * Menghasilkan angka acak seragam di [0, 1) menggunakan Web Crypto API
 * agar setiap profil/sesi independen, dengan fallback ke Math.random.
 */
export function cryptoRandomUnit(): number {
  if (
    typeof globalThis !== 'undefined' &&
    globalThis.crypto &&
    typeof globalThis.crypto.getRandomValues === 'function'
  ) {
    const buf = new Uint32Array(1);
    globalThis.crypto.getRandomValues(buf);
    return buf[0] / 4294967296;
  }
  return Math.random();
}

export function shuffleArray<T>(
  items: readonly T[],
  rng: RandomSource = cryptoRandomUnit
): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = result[i];
    result[i] = result[j];
    result[j] = tmp;
  }
  return result;
}

export function stringArraysEqual(
  a: readonly string[],
  b: readonly string[]
): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

/**
 * Mengacak daftar ID. Bila jumlah item > 1 dan `previousIds` diberikan,
 * memastikan susunan baru berbeda dari `previousIds`.
 */
export function shuffleDistinctIds(
  ids: readonly string[],
  previousIds?: readonly string[],
  rng: RandomSource = cryptoRandomUnit
): string[] {
  if (ids.length <= 1) return [...ids];

  let next = shuffleArray(ids, rng);
  if (previousIds && previousIds.length === ids.length) {
    let attempts = 0;
    while (stringArraysEqual(next, previousIds) && attempts < 12) {
      next = shuffleArray(ids, rng);
      attempts += 1;
    }
    if (stringArraysEqual(next, previousIds)) {
      // Penukaran paksa bila pengacakan kebetulan menghasilkan urutan sama terus-menerus.
      const swapped = [...next];
      const first = swapped[0];
      swapped[0] = swapped[1];
      swapped[1] = first;
      return swapped;
    }
  }
  return next;
}

/**
 * Memastikan setiap kepingan memiliki ID unik (termasuk jika ada huruf berulang),
 * lalu mengacak posisinya. Menghindari susunan awal yang langsung sama dengan kunci
 * jika terdapat permutasi lain yang berbeda.
 */
export function shuffleWordTiles(
  tiles: readonly WordTile[],
  correctTileTexts?: readonly string[],
  previousTileIds?: readonly string[],
  rng: RandomSource = cryptoRandomUnit
): WordTile[] {
  if (tiles.length <= 1) return [...tiles];

  const seenIds = new Set<string>();
  const normalizedTiles = tiles.map((tile, idx) => {
    if (!seenIds.has(tile.id)) {
      seenIds.add(tile.id);
      return tile;
    }
    let uniqueId = `${tile.id}__${idx}`;
    while (seenIds.has(uniqueId)) {
      uniqueId = `${uniqueId}_x`;
    }
    seenIds.add(uniqueId);
    return { ...tile, id: uniqueId };
  });

  const hasDistinctTexts =
    new Set(normalizedTiles.map((t) => t.text)).size > 1;
  const expectedJoined =
    correctTileTexts && correctTileTexts.length === normalizedTiles.length
      ? correctTileTexts.join('\u0000')
      : null;

  let shuffled = shuffleArray(normalizedTiles, rng);
  let attempts = 0;
  while (attempts < 12) {
    const sameAsPrev =
      previousTileIds &&
      previousTileIds.length === shuffled.length &&
      stringArraysEqual(
        shuffled.map((t) => t.id),
        previousTileIds
      );
    const alreadySolved =
      hasDistinctTexts &&
      expectedJoined !== null &&
      shuffled.map((t) => t.text).join('\u0000') === expectedJoined;

    if (!sameAsPrev && !alreadySolved) break;
    shuffled = shuffleArray(normalizedTiles, rng);
    attempts += 1;
  }

  return shuffled;
}

export function getExerciseSessionKey(
  lessonId: string,
  phase: ExercisePhase
): string {
  return `${lessonId}::${phase}`;
}

function createSessionId(rng: RandomSource): string {
  if (
    typeof globalThis !== 'undefined' &&
    globalThis.crypto &&
    typeof globalThis.crypto.randomUUID === 'function'
  ) {
    return globalThis.crypto.randomUUID();
  }
  return `sess-${Date.now()}-${Math.floor(rng() * 1_000_000)}`;
}

export interface CreateExerciseSessionOptions {
  previousQuestionOrder?: readonly string[];
  retryWrongIds?: string[] | null;
  rng?: RandomSource;
}

export function createExerciseSession(
  lessonId: string,
  phase: ExercisePhase,
  questions: readonly LessonQuestion[],
  options: CreateExerciseSessionOptions = {}
): ExerciseSessionState {
  const rng = options.rng ?? cryptoRandomUnit;
  const retrySet =
    options.retryWrongIds && options.retryWrongIds.length > 0
      ? new Set(options.retryWrongIds)
      : null;

  const targetQuestions = retrySet
    ? questions.filter((q) => retrySet.has(q.id))
    : [...questions];

  const questionOrder = shuffleDistinctIds(
    targetQuestions.map((q) => q.id),
    options.previousQuestionOrder,
    rng
  );

  const optionOrders: Record<string, string[]> = {};
  const tileOrders: Record<string, string[]> = {};

  for (const q of targetQuestions) {
    if (q.mode === 'word-builder' && q.tiles) {
      const shuffledTiles = shuffleWordTiles(
        q.tiles,
        q.correctTileTexts,
        undefined,
        rng
      );
      tileOrders[q.id] = shuffledTiles.map((t) => t.id);
    } else if (q.options) {
      optionOrders[q.id] = shuffleDistinctIds(
        q.options.map((o) => o.id),
        undefined,
        rng
      );
    }
  }

  return {
    sessionId: createSessionId(rng),
    lessonId,
    phase,
    questionOrder,
    optionOrders,
    tileOrders,
    answers: {},
    checked: {},
    currentIndex: 0,
    retryWrongIds:
      options.retryWrongIds && options.retryWrongIds.length > 0
        ? [...options.retryWrongIds]
        : null,
  };
}

export function isSessionValidForQuestions(
  session: ExerciseSessionState | undefined,
  questions: readonly LessonQuestion[]
): session is ExerciseSessionState {
  if (!session || !Array.isArray(session.questionOrder)) return false;
  if (session.questionOrder.length === 0) return false;
  const availableIds = new Set(questions.map((q) => q.id));
  return session.questionOrder.every((id) => availableIds.has(id));
}

export function applyQuestionOrder(
  questions: readonly LessonQuestion[],
  questionOrder?: readonly string[]
): LessonQuestion[] {
  if (!questionOrder || questionOrder.length === 0) return [...questions];
  const byId = new Map(questions.map((q) => [q.id, q]));
  const ordered: LessonQuestion[] = [];
  const used = new Set<string>();

  for (const id of questionOrder) {
    const found = byId.get(id);
    if (found && !used.has(id)) {
      ordered.push(found);
      used.add(id);
    }
  }

  for (const q of questions) {
    if (!used.has(q.id)) {
      ordered.push(q);
    }
  }

  return ordered;
}

/**
 * Mengembalikan salinan soal dengan urutan pilihan atau kepingan yang sesuai
 * dengan sesi aktif. Pilihan/kepingan dipindahkan sebagai satu kesatuan.
 */
export function applyQuestionShuffle(
  question: LessonQuestion,
  optionOrder?: readonly string[],
  tileOrder?: readonly string[]
): LessonQuestion {
  if (question.mode === 'word-builder' && question.tiles) {
    const byId = new Map(question.tiles.map((t) => [t.id, t]));
    const ordered: WordTile[] = [];
    const used = new Set<string>();

    if (tileOrder) {
      for (const id of tileOrder) {
        const tile = byId.get(id);
        if (tile && !used.has(id)) {
          ordered.push(tile);
          used.add(id);
        }
      }
    }
    for (const tile of question.tiles) {
      if (!used.has(tile.id)) {
        ordered.push(tile);
      }
    }
    return { ...question, tiles: ordered };
  }

  if (question.options) {
    const byId = new Map(question.options.map((o) => [o.id, o]));
    const ordered = [];
    const used = new Set<string>();

    if (optionOrder) {
      for (const id of optionOrder) {
        const opt = byId.get(id);
        if (opt && !used.has(id)) {
          ordered.push(opt);
          used.add(id);
        }
      }
    }
    for (const opt of question.options) {
      if (!used.has(opt.id)) {
        ordered.push(opt);
      }
    }
    return { ...question, options: ordered };
  }

  return question;
}
