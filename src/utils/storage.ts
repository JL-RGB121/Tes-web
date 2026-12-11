import type {
  ExercisePhase,
  ExerciseSessionState,
  LearnerProgressState,
  LessonProgressRecord,
  QuestionAttemptRecord,
  StudyStage,
} from '../types/progress';
import { buildScoreSummary } from './grading';
import { getExerciseSessionKey } from './shuffle';

const STORAGE_KEY = 'kotoba_note_n5_progress_v1';

export function createInitialProgressState(): LearnerProgressState {
  return {
    version: 1,
    lastLessonId: null,
    lastStage: 'tujuan',
    lastSubIndex: 0,
    showRomajiInExamples: true,
    soundEffectsEnabled: true,
    selectedVoiceId: null,
    selectedVoiceName: null,
    lessonProgress: {},
    reviewQueue: {},
    activeSessions: {},
    lastQuestionOrders: {},
  };
}

export function loadProgressState(): LearnerProgressState {
  if (typeof window === 'undefined') {
    return createInitialProgressState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialProgressState();
    const parsed = JSON.parse(raw) as Partial<LearnerProgressState>;
    if (!parsed || typeof parsed !== 'object') {
      return createInitialProgressState();
    }
    return {
      version: 1,
      lastLessonId: typeof parsed.lastLessonId === 'string' ? parsed.lastLessonId : null,
      lastStage: parsed.lastStage ?? 'tujuan',
      lastSubIndex: typeof parsed.lastSubIndex === 'number' ? parsed.lastSubIndex : 0,
      showRomajiInExamples:
        typeof parsed.showRomajiInExamples === 'boolean' ? parsed.showRomajiInExamples : true,
      soundEffectsEnabled:
        typeof parsed.soundEffectsEnabled === 'boolean' ? parsed.soundEffectsEnabled : true,
      selectedVoiceId:
        typeof parsed.selectedVoiceId === 'string' ? parsed.selectedVoiceId : null,
      selectedVoiceName:
        typeof parsed.selectedVoiceName === 'string' ? parsed.selectedVoiceName : null,
      lessonProgress: parsed.lessonProgress ?? {},
      reviewQueue: parsed.reviewQueue ?? {},
      activeSessions: parsed.activeSessions ?? {},
      lastQuestionOrders: parsed.lastQuestionOrders ?? {},
    };
  } catch {
    return createInitialProgressState();
  }
}

export function saveProgressState(state: LearnerProgressState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Abaikan kegagalan penyimpanan lokal (mis. mode privat penuh).
  }
}

export function clearProgressState(): LearnerProgressState {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Abaikan error penyimpanan.
    }
  }
  return createInitialProgressState();
}

export function markLessonStage(
  state: LearnerProgressState,
  lessonId: string,
  stage: StudyStage,
  subIndex = 0,
  now = new Date().toISOString()
): LearnerProgressState {
  const existing = state.lessonProgress[lessonId];
  const nextStatus =
    existing?.status === 'completed' ? 'completed' : 'in_progress';

  const updatedRecord: LessonProgressRecord = {
    lessonId,
    status: nextStatus,
    currentStage: stage,
    lastScore: existing?.lastScore,
    bestScorePercent: existing?.bestScorePercent,
    attemptsCount: existing?.attemptsCount ?? 0,
    lastAttemptDetails: existing?.lastAttemptDetails,
    updatedAt: now,
  };

  return {
    ...state,
    lastLessonId: lessonId,
    lastStage: stage,
    lastSubIndex: subIndex,
    lessonProgress: {
      ...state.lessonProgress,
      [lessonId]: updatedRecord,
    },
  };
}

export function applyFinalTaskSubmission(
  state: LearnerProgressState,
  lessonId: string,
  submittedRecords: QuestionAttemptRecord[],
  passThresholdPercent: number,
  isRetryWrongOnly: boolean,
  now = new Date().toISOString()
): LearnerProgressState {
  const existing = state.lessonProgress[lessonId];
  let mergedDetails: QuestionAttemptRecord[] = submittedRecords;

  if (isRetryWrongOnly && existing?.lastAttemptDetails?.length) {
    const retryMap = new Map(submittedRecords.map((item) => [item.questionId, item]));
    mergedDetails = existing.lastAttemptDetails.map(
      (prev) => retryMap.get(prev.questionId) ?? prev
    );
    for (const item of submittedRecords) {
      if (!mergedDetails.some((entry) => entry.questionId === item.questionId)) {
        mergedDetails.push(item);
      }
    }
  }

  const summary = buildScoreSummary(mergedDetails, passThresholdPercent, now);
  const prevBest = existing?.bestScorePercent ?? 0;
  const bestScorePercent = Math.max(prevBest, summary.percent);
  const nextReviewQueue = { ...state.reviewQueue };

  for (const record of submittedRecords) {
    if (!record.isCorrect) {
      const prevReview = nextReviewQueue[record.questionId];
      nextReviewQueue[record.questionId] = {
        questionId: record.questionId,
        lessonId,
        wrongCount: (prevReview?.wrongCount ?? 0) + 1,
        lastUserAnswer: record.userAnswerText,
        addedAt: prevReview?.addedAt ?? now,
        resolvedAt: undefined,
      };
    } else if (nextReviewQueue[record.questionId]) {
      nextReviewQueue[record.questionId] = {
        ...nextReviewQueue[record.questionId],
        resolvedAt: now,
      };
    }
  }

  const updatedRecord: LessonProgressRecord = {
    lessonId,
    status: 'completed',
    currentStage: 'hasil',
    lastScore: summary,
    bestScorePercent,
    attemptsCount: (existing?.attemptsCount ?? 0) + 1,
    lastAttemptDetails: mergedDetails,
    updatedAt: now,
  };

  const finalKey = getExerciseSessionKey(lessonId, 'final');
  const nextActiveSessions = { ...(state.activeSessions ?? {}) };
  const completedSession = nextActiveSessions[finalKey];
  const nextLastOrders = { ...(state.lastQuestionOrders ?? {}) };
  if (completedSession && !isRetryWrongOnly && completedSession.questionOrder.length > 0) {
    nextLastOrders[finalKey] = completedSession.questionOrder;
  }
  delete nextActiveSessions[finalKey];

  return {
    ...state,
    lastLessonId: lessonId,
    lastStage: 'hasil',
    lastSubIndex: 0,
    lessonProgress: {
      ...state.lessonProgress,
      [lessonId]: updatedRecord,
    },
    reviewQueue: nextReviewQueue,
    activeSessions: nextActiveSessions,
    lastQuestionOrders: nextLastOrders,
  };
}

export function upsertExerciseSession(
  state: LearnerProgressState,
  session: ExerciseSessionState
): LearnerProgressState {
  const key = getExerciseSessionKey(session.lessonId, session.phase);
  return {
    ...state,
    activeSessions: {
      ...(state.activeSessions ?? {}),
      [key]: session,
    },
    lastQuestionOrders:
      !session.retryWrongIds && session.questionOrder.length > 0
        ? {
            ...(state.lastQuestionOrders ?? {}),
            [key]: session.questionOrder,
          }
        : state.lastQuestionOrders ?? {},
  };
}

export function clearExerciseSession(
  state: LearnerProgressState,
  lessonId: string,
  phase: ExercisePhase
): LearnerProgressState {
  const key = getExerciseSessionKey(lessonId, phase);
  if (!state.activeSessions?.[key]) return state;
  const nextActiveSessions = { ...state.activeSessions };
  delete nextActiveSessions[key];
  return {
    ...state,
    activeSessions: nextActiveSessions,
  };
}

export function resolveReviewQuestion(
  state: LearnerProgressState,
  questionId: string,
  isCorrect: boolean,
  userAnswerText: string,
  now = new Date().toISOString()
): LearnerProgressState {
  const existing = state.reviewQueue[questionId];
  if (!existing) return state;

  return {
    ...state,
    reviewQueue: {
      ...state.reviewQueue,
      [questionId]: isCorrect
        ? {
            ...existing,
            resolvedAt: now,
          }
        : {
            ...existing,
            wrongCount: existing.wrongCount + 1,
            lastUserAnswer: userAnswerText,
            resolvedAt: undefined,
          },
    },
  };
}

export function getActiveReviewItems(state: LearnerProgressState) {
  return Object.values(state.reviewQueue)
    .filter((item) => !item.resolvedAt)
    .sort((a, b) => b.wrongCount - a.wrongCount || a.addedAt.localeCompare(b.addedAt));
}
