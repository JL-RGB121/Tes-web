export type StudyStage = 'tujuan' | 'contoh' | 'latihan' | 'tugas' | 'hasil';

export type ExercisePhase = 'guided' | 'final';

export interface SelectedWordTileSnapshot {
  id: string;
  text: string;
  romaji?: string;
}

export interface SessionAnswerSnapshot {
  selectedOptionId?: string;
  selectedTiles?: SelectedWordTileSnapshot[];
}

export interface SessionCheckedSnapshot {
  isCorrect: boolean;
  userAnswerText: string;
  correctAnswerText: string;
}

export interface ExerciseSessionState {
  sessionId: string;
  lessonId: string;
  phase: ExercisePhase;
  questionOrder: string[];
  optionOrders: Record<string, string[]>;
  tileOrders: Record<string, string[]>;
  answers: Record<string, SessionAnswerSnapshot>;
  checked: Record<string, SessionCheckedSnapshot | null>;
  currentIndex: number;
  retryWrongIds: string[] | null;
}

export interface LessonScoreSummary {
  correct: number;
  total: number;
  percent: number;
  passed: boolean;
  completedAt: string;
}

export interface QuestionAttemptRecord {
  questionId: string;
  userAnswerText: string;
  correctAnswerText: string;
  isCorrect: boolean;
}

export interface LessonProgressRecord {
  lessonId: string;
  status: 'not_started' | 'in_progress' | 'completed';
  currentStage: StudyStage;
  lastScore?: LessonScoreSummary;
  bestScorePercent?: number;
  attemptsCount: number;
  lastAttemptDetails?: QuestionAttemptRecord[];
  updatedAt: string;
}

export interface ReviewItem {
  questionId: string;
  lessonId: string;
  wrongCount: number;
  lastUserAnswer: string;
  addedAt: string;
  resolvedAt?: string;
}

export interface LearnerProgressState {
  version: number;
  lastLessonId: string | null;
  lastStage: StudyStage;
  lastSubIndex?: number;
  showRomajiInExamples: boolean;
  soundEffectsEnabled: boolean;
  selectedVoiceId?: string | null;
  selectedVoiceName?: string | null;
  lessonProgress: Record<string, LessonProgressRecord>;
  reviewQueue: Record<string, ReviewItem>;
  activeSessions?: Record<string, ExerciseSessionState>;
  lastQuestionOrders?: Record<string, string[]>;
}
