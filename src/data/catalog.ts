import { mergeContentPacks } from './authoring';
import { CONTENT_PACKS } from './registry';
import { validateContent } from './validate';
import type {
  AudioExample,
  AvailabilityStatus,
  CourseLevel,
  CurriculumModule,
  Lesson,
  LessonQuestion,
  MergedContent,
} from '../types/curriculum';

const MERGED: MergedContent = mergeContentPacks(CONTENT_PACKS);

const LEVEL_MAP = new Map<string, CourseLevel>(
  MERGED.levels.map((lvl) => [lvl.id, lvl])
);
const MODULE_MAP = new Map<string, CurriculumModule>(
  MERGED.modules.map((mod) => [mod.id, mod])
);
const LESSON_MAP = new Map<string, Lesson>(
  MERGED.lessons.map((lesson) => [lesson.id, lesson])
);
const EXAMPLE_MAP = new Map<string, AudioExample>(
  MERGED.examples.map((ex) => [ex.id, ex])
);
const QUESTION_MAP = new Map<string, LessonQuestion>(
  MERGED.questions.map((q) => [q.id, q])
);

export const FIRST_LESSON_ID = 'n5-1-1-hiragana-vokal';

export function getMergedContent(): MergedContent {
  return MERGED;
}

export function getValidationIssues(): string[] {
  return validateContent(MERGED);
}

export function getAllLevels(): CourseLevel[] {
  return [...MERGED.levels].sort((a, b) => a.order - b.order);
}

export function getLevelById(levelId: string): CourseLevel | undefined {
  return LEVEL_MAP.get(levelId);
}

export function getModulesForLevel(levelId: string): CurriculumModule[] {
  return MERGED.modules
    .filter((mod) => mod.levelId === levelId)
    .sort((a, b) => a.order - b.order);
}

export function getModuleById(moduleId: string): CurriculumModule | undefined {
  return MODULE_MAP.get(moduleId);
}

export function getLessonsForModule(moduleId: string): Lesson[] {
  return MERGED.lessons
    .filter((lesson) => lesson.moduleId === moduleId)
    .sort((a, b) => a.order - b.order);
}

export function getModuleStatus(moduleId: string): AvailabilityStatus {
  const lessons = getLessonsForModule(moduleId);
  return lessons.some((l) => l.status === 'available')
    ? 'available'
    : 'coming_soon';
}

export function getLevelStatus(levelId: string): AvailabilityStatus {
  const modules = getModulesForLevel(levelId);
  return modules.some((m) => getModuleStatus(m.id) === 'available')
    ? 'available'
    : 'coming_soon';
}

export function getOrderedAvailableLessons(levelId?: string): Lesson[] {
  const levels = levelId
    ? getAllLevels().filter((l) => l.id === levelId)
    : getAllLevels();

  const ordered: Lesson[] = [];
  for (const lvl of levels) {
    const modules = getModulesForLevel(lvl.id);
    for (const mod of modules) {
      const lessons = getLessonsForModule(mod.id);
      for (const lesson of lessons) {
        if (lesson.status === 'available') {
          ordered.push(lesson);
        }
      }
    }
  }
  return ordered;
}

export function getAvailableLessons(): Lesson[] {
  return getOrderedAvailableLessons();
}

export function getNextAvailableLesson(currentLessonId: string): Lesson | undefined {
  const current = getLessonById(currentLessonId);
  if (!current) return undefined;
  const ordered = getOrderedAvailableLessons(current.levelId);
  const idx = ordered.findIndex((l) => l.id === currentLessonId);
  if (idx >= 0 && idx + 1 < ordered.length) {
    return ordered[idx + 1];
  }
  return undefined;
}

export function getFirstAvailableLessonId(): string {
  const first = getLessonById(FIRST_LESSON_ID);
  if (first && first.status === 'available') return first.id;
  return getOrderedAvailableLessons()[0]?.id ?? FIRST_LESSON_ID;
}

export function getLessonById(lessonId: string): Lesson | undefined {
  return LESSON_MAP.get(lessonId);
}

export function getExampleById(exampleId: string): AudioExample | undefined {
  return EXAMPLE_MAP.get(exampleId);
}

export function getQuestionById(questionId: string): LessonQuestion | undefined {
  return QUESTION_MAP.get(questionId);
}

export function getLessonExamples(lesson: Lesson): AudioExample[] {
  return lesson.exampleIds
    .map((id) => EXAMPLE_MAP.get(id))
    .filter((item): item is AudioExample => Boolean(item));
}

export function getLessonQuestions(
  lesson: Lesson,
  phase: 'guided' | 'final'
): LessonQuestion[] {
  const ids =
    phase === 'guided' ? lesson.guidedQuestionIds : lesson.finalQuestionIds;
  return ids
    .map((id) => QUESTION_MAP.get(id))
    .filter((item): item is LessonQuestion => Boolean(item));
}
