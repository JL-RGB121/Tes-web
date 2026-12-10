import type { LessonQuestion, WordTile } from '../types/curriculum';
import type { LessonScoreSummary, QuestionAttemptRecord } from '../types/progress';

export interface UserAnswerInput {
  selectedOptionId?: string;
  selectedTiles?: WordTile[];
}

export interface GradedResult {
  isCorrect: boolean;
  userAnswerText: string;
  correctAnswerText: string;
}

export function getCorrectAnswerText(question: LessonQuestion): string {
  if (question.mode === 'word-builder') {
    return (question.correctTileTexts ?? []).join('');
  }
  const correctOption = question.options?.find((opt) => opt.id === question.correctOptionId);
  if (!correctOption) return '';
  return correctOption.subLabel ? `${correctOption.label} (${correctOption.subLabel})` : correctOption.label;
}

export function gradeQuestionAnswer(
  question: LessonQuestion,
  answer: UserAnswerInput
): GradedResult {
  if (question.mode === 'word-builder') {
    const selected = answer.selectedTiles ?? [];
    const expected = question.correctTileTexts ?? [];
    const userJoined = selected.map((tile) => tile.text).join('');
    const expectedJoined = expected.join('');
    const isCorrect =
      selected.length > 0 &&
      expected.length > 0 &&
      userJoined === expectedJoined;

    return {
      isCorrect,
      userAnswerText: userJoined || 'Belum diisi',
      correctAnswerText: expectedJoined,
    };
  }

  const chosen = question.options?.find((opt) => opt.id === answer.selectedOptionId);
  const correctAnswerText = getCorrectAnswerText(question);
  const userAnswerText = chosen
    ? chosen.subLabel
      ? `${chosen.label} (${chosen.subLabel})`
      : chosen.label
    : 'Belum dipilih';

  return {
    isCorrect: Boolean(chosen && chosen.id === question.correctOptionId),
    userAnswerText,
    correctAnswerText,
  };
}

export function buildScoreSummary(
  records: QuestionAttemptRecord[],
  passThresholdPercent: number,
  completedAt = new Date().toISOString()
): LessonScoreSummary {
  const total = records.length;
  const correct = records.filter((item) => item.isCorrect).length;
  const percent = total > 0 ? Math.round((correct / total) * 100) : 0;
  return {
    correct,
    total,
    percent,
    passed: percent >= passThresholdPercent,
    completedAt,
  };
}
