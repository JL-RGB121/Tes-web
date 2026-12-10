/**
 * Helper penulisan konten. Tujuannya agar satu pelajaran baru cukup ditulis
 * di satu berkas data tanpa menyentuh komponen UI.
 *
 * - `defineLesson` mengisi otomatis `lessonId`, `phase`, dan daftar ID soal/contoh.
 * - `choice` mengacak urutan pilihan secara deterministik (berdasarkan ID soal),
 *   sehingga posisi kunci tidak selalu sama tetapi tetap stabil antar-muat ulang.
 * - `build` membuat soal susun kata; ubin diacak deterministik.
 */
import type {
  AudioExample,
  AvailabilityStatus,
  ChoiceOption,
  ContentPack,
  DialogueLine,
  Lesson,
  LessonQuestion,
  MergedContent,
} from '../types/curriculum';

export type QuestionDraft = Omit<LessonQuestion, 'lessonId' | 'phase'>;
type Extra = Partial<Omit<QuestionDraft, 'id' | 'mode' | 'promptIndonesian'>>;
type OptionInput = string | { label: string; sub?: string };

export interface LessonDraft {
  id: string;
  levelId: string;
  moduleId: string;
  order: number;
  code: string;
  title: string;
  minutes: number;
  summary: string;
  criteria: string[];
  why: string;
  passThresholdPercent?: number;
  status?: AvailabilityStatus;
  examples: AudioExample[];
  guided: QuestionDraft[];
  final: QuestionDraft[];
}

export function defineLesson(d: LessonDraft): ContentPack {
  const lesson: Lesson = {
    id: d.id,
    levelId: d.levelId,
    moduleId: d.moduleId,
    order: d.order,
    code: d.code,
    title: d.title,
    estimatedMinutes: d.minutes,
    status: d.status ?? 'available',
    objective: {
      summary: d.summary,
      observableCriteria: d.criteria,
      passThresholdPercent: d.passThresholdPercent ?? 75,
      whyItMatters: d.why,
    },
    exampleIds: d.examples.map((e) => e.id),
    guidedQuestionIds: d.guided.map((q) => q.id),
    finalQuestionIds: d.final.map((q) => q.id),
  };
  const questions: LessonQuestion[] = [
    ...d.guided.map((q) => ({ ...q, lessonId: d.id, phase: 'guided' as const })),
    ...d.final.map((q) => ({ ...q, lessonId: d.id, phase: 'final' as const })),
  ];
  return { lessons: [lesson], examples: d.examples, questions };
}

export function mergeContentPacks(packs: ContentPack[]): MergedContent {
  const out: MergedContent = { levels: [], modules: [], lessons: [], examples: [], questions: [] };
  for (const p of packs) {
    out.levels.push(...(p.levels ?? []));
    out.modules.push(...(p.modules ?? []));
    out.lessons.push(...(p.lessons ?? []));
    out.examples.push(...(p.examples ?? []));
    out.questions.push(...(p.questions ?? []));
  }
  return out;
}

// --------------------------------------------------------------------------
// Contoh audio
// --------------------------------------------------------------------------

function toSpeech(text: string): string {
  return text.replace(/・/g, '、').replace(/／/g, '。').replace(/\n+/g, '。');
}

export function ex(
  id: string,
  japanese: string,
  romaji: string,
  indonesian: string,
  pronunciationNote: string,
  opts: Partial<AudioExample> = {}
): AudioExample {
  const category: AudioExample['category'] =
    [...japanese].length === 1
      ? 'kana'
      : /[。？\n]/.test(japanese)
        ? 'phrase'
        : 'word';
  return {
    id,
    japanese,
    kanaReading: japanese,
    romaji,
    indonesian,
    pronunciationNote,
    category,
    speechText: toSpeech(opts.kanaReading ?? japanese),
    normalRate: 0.92,
    slowRate: 0.65,
    ...opts,
  };
}

/** Dialog: setiap baris [pembicara, Jepang, romaji, Indonesia]. */
export function dlg(
  id: string,
  lines: [string, string, string, string][],
  pronunciationNote: string,
  opts: Partial<AudioExample> = {}
): AudioExample {
  const dialogueLines: DialogueLine[] = lines.map(([speaker, japanese, romaji, indonesian]) => ({
    speaker,
    japanese,
    romaji,
    indonesian,
  }));
  return {
    id,
    japanese: dialogueLines.map((l) => l.japanese).join(' ／ '),
    kanaReading: dialogueLines.map((l) => l.japanese).join(' ／ '),
    romaji: dialogueLines.map((l) => l.romaji).join(' / '),
    indonesian: dialogueLines.map((l) => `${l.speaker}: ${l.indonesian}`).join(' / '),
    pronunciationNote,
    category: 'dialogue',
    speechText: dialogueLines.map((l) => l.japanese).join(''),
    normalRate: 0.92,
    slowRate: 0.66,
    dialogueLines,
    ...opts,
  };
}

// --------------------------------------------------------------------------
// Soal
// --------------------------------------------------------------------------

function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Acak deterministik (mulberry32) — hasil selalu sama untuk seed yang sama. */
export function seededShuffle<T>(items: T[], seedText: string): T[] {
  let a = hashString(seedText);
  const rand = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function toOption(input: OptionInput, idx: number): ChoiceOption {
  return typeof input === 'string'
    ? { id: `o${idx + 1}`, label: input }
    : { id: `o${idx + 1}`, label: input.label, subLabel: input.sub };
}

/** Pilihan ganda: `correct` adalah kunci, `wrong` adalah pengecoh. */
export function choice(
  id: string,
  prompt: string,
  correct: OptionInput,
  wrong: OptionInput[],
  explanation: string,
  reviewTopic: string,
  extra: Extra = {}
): QuestionDraft {
  const all = [correct, ...wrong].map(toOption); // o1 selalu kunci sebelum diacak
  const options = seededShuffle(all, id);
  return {
    id,
    mode: 'multiple-choice',
    promptIndonesian: prompt,
    options,
    correctOptionId: 'o1',
    explanation,
    reviewTopic,
    ...extra,
  };
}

/** Kartu huruf: urutan mengikuti tabel kana; kunci dicari dari label huruf. */
export function pickKana(
  id: string,
  prompt: string,
  glyphs: (string | [string, string])[],
  correctGlyph: string,
  explanation: string,
  reviewTopic: string,
  extra: Extra = {}
): QuestionDraft {
  const options: ChoiceOption[] = glyphs.map((g, idx) =>
    typeof g === 'string'
      ? { id: `o${idx + 1}`, label: g }
      : { id: `o${idx + 1}`, label: g[0], subLabel: g[1] }
  );
  const correct = options.find((o) => o.label === correctGlyph);
  return {
    id,
    mode: 'kana-card',
    promptIndonesian: prompt,
    options,
    // Jika huruf kunci tidak ada di pilihan, validator akan melaporkan kunci tidak valid.
    correctOptionId: correct?.id ?? `missing:${correctGlyph}`,
    explanation,
    reviewTopic,
    ...extra,
  };
}

/** Susun kata: `answer` urutan benar, `distractors` potongan pengecoh. */
export function build(
  id: string,
  prompt: string,
  answer: string[],
  distractors: string[],
  explanation: string,
  reviewTopic: string,
  extra: Extra = {}
): QuestionDraft {
  const tiles = [...answer, ...distractors].map((text, idx) => ({ id: `${id}-t${idx + 1}`, text }));
  let shuffled = seededShuffle(tiles, id);
  const startsWithAnswer = answer.every((t, i) => shuffled[i]?.text === t);
  if (startsWithAnswer && shuffled.length > 1) {
    shuffled = [...shuffled.slice(1), shuffled[0]];
  }
  return {
    id,
    mode: 'word-builder',
    promptIndonesian: prompt,
    tiles: shuffled,
    correctTileTexts: answer,
    explanation,
    reviewTopic,
    ...extra,
  };
}
