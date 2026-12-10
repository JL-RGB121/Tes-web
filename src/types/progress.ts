export type StudyStage = 'tujuan' | 'contoh' | 'latihan' | 'tugas' | 'hasil';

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
}
