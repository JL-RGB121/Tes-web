import { ArrowRight, CheckCircle2, Clock, Lock } from 'lucide-react';
import {
  getAllLevels,
  getLessonsForModule,
  getLevelStatus,
  getModuleStatus,
  getModulesForLevel,
} from '../data/catalog';
import type { LearnerProgressState } from '../types/progress';

interface CurriculumPageProps {
  progress: LearnerProgressState;
  onOpenLesson: (lessonId: string) => void;
}

export function CurriculumPage({
  progress,
  onOpenLesson,
}: CurriculumPageProps) {
  const levels = getAllLevels();
  const activeLevels = levels.filter((lvl) => getLevelStatus(lvl.id) === 'available');
  const upcomingLevels = levels.filter((lvl) => getLevelStatus(lvl.id) === 'coming_soon');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {activeLevels.map((level) => {
        const modules = getModulesForLevel(level.id);
        return (
          <div
            key={level.id}
            style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}
          >
            <header className="book-card">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '0.5rem',
                  marginBottom: '0.5rem',
                }}
              >
                <span className="status-pill status-available">
                  Level {level.code} • Kurikulum Terstruktur
                </span>
              </div>
              <h1
                style={{
                  margin: '0 0 0.45rem',
                  fontSize: 'clamp(1.35rem, 4.5vw, 1.75rem)',
                  lineHeight: 1.25,
                }}
              >
                {level.title}
              </h1>
              <p style={{ margin: 0, color: 'var(--ink-secondary)', fontSize: '0.95rem' }}>
                {level.description}
              </p>
            </header>

            {modules.map((mod) => {
              const lessons = getLessonsForModule(mod.id);
              const isModuleAvailable = getModuleStatus(mod.id) === 'available';

              return (
                <section
                  key={mod.id}
                  className="book-card"
                  aria-labelledby={`mod-title-${mod.id}`}
                  style={{ opacity: isModuleAvailable ? 1 : 0.88 }}
                >
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.5rem',
                      marginBottom: '0.45rem',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.04em',
                        color: isModuleAvailable ? 'var(--accent-indigo)' : 'var(--ink-muted)',
                      }}
                    >
                      {mod.code}
                    </span>

                    <span
                      className={`status-pill ${
                        isModuleAvailable ? 'status-available' : 'status-coming-soon'
                      }`}
                    >
                      {isModuleAvailable ? 'Tersedia' : 'Segera hadir'}
                    </span>
                  </div>

                  <h2
                    id={`mod-title-${mod.id}`}
                    style={{
                      margin: '0 0 0.35rem',
                      fontSize: '1.16rem',
                      fontWeight: 700,
                      color: 'var(--ink-primary)',
                    }}
                  >
                    {mod.title}
                  </h2>

                  <p
                    style={{
                      margin: '0 0 1rem',
                      fontSize: '0.92rem',
                      color: 'var(--ink-secondary)',
                    }}
                  >
                    <strong>Tujuan modul:</strong> {mod.shortGoal}
                  </p>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                    {lessons.map((lesson) => {
                      const record = progress.lessonProgress[lesson.id];
                      const isLessonReady =
                        isModuleAvailable && lesson.status === 'available';

                      let statusLabel = 'Belum mulai';
                      let statusClass = 'status-available';

                      if (!isLessonReady) {
                        statusLabel = 'Segera hadir';
                        statusClass = 'status-coming-soon';
                      } else if (record?.status === 'completed') {
                        const scorePct = record.lastScore?.percent ?? record.bestScorePercent;
                        statusLabel =
                          scorePct !== undefined ? `Selesai • ${scorePct}%` : 'Selesai';
                        statusClass = 'status-completed';
                      } else if (record?.status === 'in_progress') {
                        statusLabel = 'Sedang dipelajari';
                        statusClass = 'status-progress';
                      }

                      if (!isLessonReady) {
                        return (
                          <div
                            key={lesson.id}
                            className="book-note"
                            style={{
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '0.3rem',
                            }}
                          >
                            <div
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: '0.5rem',
                                flexWrap: 'wrap',
                              }}
                            >
                              <div style={{ fontWeight: 700, color: 'var(--ink-secondary)' }}>
                                {lesson.code} • {lesson.title}
                              </div>
                              <span className={`status-pill ${statusClass}`}>
                                <Lock size={13} aria-hidden="true" />
                                <span>{statusLabel}</span>
                              </span>
                            </div>
                            <p
                              style={{
                                margin: 0,
                                fontSize: '0.86rem',
                                color: 'var(--ink-muted)',
                              }}
                            >
                              {lesson.objective.summary}
                            </p>
                            <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                              Perkiraan durasi: ~{lesson.estimatedMinutes} menit
                            </span>
                          </div>
                        );
                      }

                      return (
                        <button
                          key={lesson.id}
                          type="button"
                          onClick={() => onOpenLesson(lesson.id)}
                          style={{
                            width: '100%',
                            textAlign: 'left',
                            padding: '0.95rem 1rem',
                            borderRadius: 'var(--radius-md)',
                            border: '1.5px solid var(--border-strong)',
                            backgroundColor: 'var(--bg-paper)',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '0.4rem',
                            color: 'var(--ink-primary)',
                          }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              gap: '0.5rem',
                              flexWrap: 'wrap',
                              width: '100%',
                            }}
                          >
                            <span style={{ fontWeight: 700, fontSize: '1rem' }}>
                              {lesson.code} • {lesson.title}
                            </span>

                            <span className={`status-pill ${statusClass}`}>
                              {record?.status === 'completed' && (
                                <CheckCircle2 size={14} aria-hidden="true" />
                              )}
                              <span>{statusLabel}</span>
                            </span>
                          </div>

                          <p
                            style={{
                              margin: 0,
                              fontSize: '0.88rem',
                              color: 'var(--ink-secondary)',
                            }}
                          >
                            {lesson.objective.summary}
                          </p>

                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              width: '100%',
                              marginTop: '0.15rem',
                              fontSize: '0.82rem',
                              color: 'var(--accent-indigo)',
                              fontWeight: 600,
                            }}
                          >
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.3rem',
                                color: 'var(--ink-muted)',
                                fontWeight: 500,
                              }}
                            >
                              <Clock size={14} aria-hidden="true" />
                              <span>~{lesson.estimatedMinutes} menit</span>
                            </span>

                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.3rem',
                              }}
                            >
                              <span>
                                {record?.status === 'completed'
                                  ? 'Buka kembali'
                                  : record?.status === 'in_progress'
                                    ? 'Lanjutkan'
                                    : 'Mulai pelajaran'}
                              </span>
                              <ArrowRight size={15} aria-hidden="true" />
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        );
      })}

      {/* Level lanjutan yang belum memiliki pelajaran aktif */}
      {upcomingLevels.map((lvl) => (
        <section key={lvl.id} className="book-card">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.5rem',
              marginBottom: '0.35rem',
            }}
          >
            <span style={{ fontWeight: 700, color: 'var(--ink-secondary)' }}>
              Level {lvl.code}
            </span>
            <span className="status-pill status-coming-soon">
              <Lock size={13} aria-hidden="true" />
              <span>Segera hadir</span>
            </span>
          </div>
          <h2 style={{ margin: '0 0 0.25rem', fontSize: '1.08rem' }}>{lvl.title}</h2>
          <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--ink-muted)' }}>
            {lvl.description}
          </p>
        </section>
      ))}
    </div>
  );
}
