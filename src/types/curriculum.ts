export type AvailabilityStatus = 'available' | 'coming_soon';

/**
 * Level kursus (N5, N4, ...). Daftar modul TIDAK ditulis di sini:
 * modul ditemukan otomatis lewat `CurriculumModule.levelId` dan diurutkan dengan `order`.
 * Level tanpa pelajaran berstatus `available` otomatis tampil "Segera hadir".
 */
export interface CourseLevel {
  id: string;
  code: string;
  order: number;
  title: string;
  subtitle: string;
  description: string;
}

/**
 * Modul di dalam level. Pelajaran ditemukan otomatis lewat `Lesson.moduleId` + `order`.
 */
export interface CurriculumModule {
  id: string;
  levelId: string;
  order: number;
  code: string;
  title: string;
  shortGoal: string;
  description: string;
}

export interface DialogueLine {
  speaker: string;
  japanese: string;
  romaji: string;
  indonesian: string;
}

export interface AudioExample {
  id: string;
  japanese: string;
  kanaReading: string;
  romaji: string;
  indonesian: string;
  pronunciationNote: string;
  category: 'kana' | 'word' | 'phrase' | 'dialogue';
  speechText: string;
  /** Berkas audio opsional (mis. `/audio/ex-1-1-a.mp3`). Diutamakan sebelum suara browser ja-JP. */
  audioSrc?: string;
  normalRate?: number;
  slowRate?: number;
  highlightTokens?: string[];
  dialogueLines?: DialogueLine[];
}

export type QuestionMode = 'kana-card' | 'multiple-choice' | 'word-builder';

export type QuestionPhase = 'guided' | 'final';

export interface ChoiceOption {
  id: string;
  label: string;
  subLabel?: string;
  spokenText?: string;
}

export interface WordTile {
  id: string;
  text: string;
  romaji?: string;
}

export interface VisualCue {
  label: string;
  value: string;
  subtext?: string;
}

export interface LessonQuestion {
  id: string;
  lessonId: string;
  phase: QuestionPhase;
  mode: QuestionMode;
  promptIndonesian: string;
  visualCue?: VisualCue;
  audioExampleId?: string;
  /** Sembunyikan romaji/transkrip audio sampai soal dijawab (soal menyimak). */
  hideTranscriptDuringAttempt?: boolean;
  /** Wajib untuk fase `guided`, dilarang untuk fase `final`. */
  hint?: string;
  options?: ChoiceOption[];
  correctOptionId?: string;
  tiles?: WordTile[];
  correctTileTexts?: string[];
  reviewTopic: string;
  explanation: string;
}

export interface LessonObjective {
  summary: string;
  observableCriteria: string[];
  passThresholdPercent: number;
  whyItMatters: string;
}

export interface Lesson {
  id: string;
  levelId: string;
  moduleId: string;
  order: number;
  code: string;
  title: string;
  estimatedMinutes: number;
  status: AvailabilityStatus;
  objective: LessonObjective;
  exampleIds: string[];
  guidedQuestionIds: string[];
  finalQuestionIds: string[];
}

/** Satu paket konten. Semua paket digabung di `src/data/registry.ts`. */
export interface ContentPack {
  levels?: CourseLevel[];
  modules?: CurriculumModule[];
  lessons?: Lesson[];
  examples?: AudioExample[];
  questions?: LessonQuestion[];
}

export type MergedContent = Required<ContentPack>;
