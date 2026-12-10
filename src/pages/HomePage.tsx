import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ListChecks,
  RotateCcw,
} from 'lucide-react';
import {
  getAllLevels,
  getAvailableLessons,
  getFirstAvailableLessonId,
  getLessonById,
  getLessonsForModule,
  getLevelStatus,
  getModuleStatus,
  getModulesForLevel,
} from '../data/catalog';
import type { LearnerProgressState, StudyStage } from '../types/progress';
import { getActiveReviewItems } from '../utils/storage';

interface HomePageProps {
  progress: LearnerProgressState;
  onStartLesson: (lessonId: string, stage?: StudyStage) => void;
  onNavigateTab: (tab: 'kurikulum' | 'ulasan') => void;
  onResetProgress: () => void;
}

const STAGE_LABEL_ID: Record<StudyStage, string> = {
  tujuan: 'Tujuan pelajaran',
  contoh: 'Contoh bersuara',
  latihan: 'Latihan terbimbing',
  tugas: 'Tugas akhir',
  hasil: 'Hasil tugas',
};

export function HomePage({
  progress,
  onStartLesson,
  onNavigateTab,
  onResetProgress,
}: HomePageProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  const availableLessons = getAvailableLessons();
  const completedCount = availableLessons.filter(
    (lesson) => progress.lessonProgress[lesson.id]?.status === 'completed'
  ).length;

  const lastLesson = progress.lastLessonId
    ? getLessonById(progress.lastLessonId)
    : undefined;
  const hasStarted =
    Boolean(lastLesson) || Object.keys(progress.lessonProgress).length > 0;

  const activeReviews = getActiveReviewItems(progress);
  const availableModules = getAllLevels()
    .filter((lvl) => getLevelStatus(lvl.id) === 'available')
    .flatMap((lvl) => getModulesForLevel(lvl.id))
    .filter((mod) => getModuleStatus(mod.id) === 'available');
  const firstLessonId = getFirstAvailableLessonId();

  const continueLesson = lastLesson ?? availableLessons[0];
  const continueStage = lastLesson ? progress.lastStage : 'tujuan';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Kartu Utama Beranda */}
      <section className="book-card" aria-labelledby="home-hero-title">
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.45rem',
            padding: '0.25rem 0.65rem',
            borderRadius: '999px',
            backgroundColor: 'var(--bg-indigo-tint)',
            color: 'var(--accent-indigo)',
            fontSize: '0.8rem',
            fontWeight: 700,
            marginBottom: '0.85rem',
          }}
        >
          <span>JLPT N5 • Pemula dari Nol</span>
        </div>

        {!hasStarted ? (
          <>
            <h1
              id="home-hero-title"
              style={{
                margin: '0 0 0.65rem',
                fontSize: 'clamp(1.45rem, 4.8vw, 1.95rem)',
                lineHeight: 1.25,
                letterSpacing: '-0.015em',
                color: 'var(--ink-primary)',
              }}
            >
              Belajar Bahasa Jepang N5 dari Nol, Selangkah demi Selangkah
            </h1>

            <p
              style={{
                margin: '0 0 1.2rem',
                color: 'var(--ink-secondary)',
                fontSize: '0.98rem',
              }}
            >
              Setiap pelajaran berdurasi singkat sekitar 5–10 menit dengan alur jelas:{' '}
              <strong>Tujuan → Contoh bersuara → Latihan terbimbing → Tugas akhir → Hasil</strong>.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              <button
                type="button"
                className="btn btn-primary btn-full"
                onClick={() => onStartLesson(firstLessonId, 'tujuan')}
              >
                <span className="jp-text" lang="ja" style={{ fontSize: '1.1rem' }}>
                  あ
                </span>
                <span>Mulai dari あ</span>
                <ArrowRight size={18} aria-hidden="true" />
              </button>

              <button
                type="button"
                className="btn btn-secondary btn-full"
                onClick={() => onNavigateTab('kurikulum')}
              >
                <BookOpen size={18} aria-hidden="true" />
                <span>Lihat Peta Kurikulum</span>
              </button>
            </div>
          </>
        ) : (
          <>
            <h1
              id="home-hero-title"
              style={{
                margin: '0 0 0.5rem',
                fontSize: 'clamp(1.35rem, 4.5vw, 1.8rem)',
                lineHeight: 1.28,
                color: 'var(--ink-primary)',
              }}
            >
              Selamat datang kembali di buku belajar N5
            </h1>

            <p
              style={{
                margin: '0 0 1rem',
                color: 'var(--ink-secondary)',
                fontSize: '0.95rem',
              }}
            >
              Progres tercatat: <strong>{completedCount}</strong> dari{' '}
              <strong>{availableLessons.length}</strong> pelajaran tersedia selesai.
            </p>

            {continueLesson && (
              <div
                className="book-note"
                style={{
                  marginBottom: '1rem',
                  backgroundColor: 'var(--bg-indigo-tint)',
                  borderColor: 'rgba(39, 64, 119, 0.25)',
                }}
              >
                <div
                  style={{
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.04em',
                    color: 'var(--accent-indigo)',
                    marginBottom: '0.2rem',
                  }}
                >
                  Pelajaran terakhir
                </div>
                <div
                  style={{
                    fontSize: '1.05rem',
                    fontWeight: 700,
                    color: 'var(--ink-primary)',
                  }}
                >
                  {continueLesson.code} • {continueLesson.title}
                </div>
                <div
                  style={{
                    fontSize: '0.86rem',
                    color: 'var(--ink-secondary)',
                    marginTop: '0.18rem',
                  }}
                >
                  Tahap: {STAGE_LABEL_ID[continueStage]}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {continueLesson && (
                <button
                  type="button"
                  className="btn btn-primary btn-full"
                  onClick={() => onStartLesson(continueLesson.id, continueStage)}
                >
                  <span>Lanjutkan belajar: {continueLesson.title}</span>
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
              )}

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns:
                    activeReviews.length > 0 ? 'repeat(auto-fit, minmax(170px, 1fr))' : '1fr',
                  gap: '0.6rem',
                }}
              >
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => onNavigateTab('kurikulum')}
                >
                  <BookOpen size={17} aria-hidden="true" />
                  <span>Buka Kurikulum</span>
                </button>

                {activeReviews.length > 0 && (
                  <button
                    type="button"
                    className="btn btn-soft"
                    onClick={() => onNavigateTab('ulasan')}
                  >
                    <RotateCcw size={17} aria-hidden="true" />
                    <span>Ulangi {activeReviews.length} materi salah</span>
                  </button>
                )}
              </div>
            </div>
          </>
        )}
      </section>

      {/* Cara Belajar di Buku Ini */}
      <section className="book-card" aria-labelledby="how-it-works-heading">
        <h2
          id="how-it-works-heading"
          style={{
            margin: '0 0 0.75rem',
            fontSize: '1.08rem',
            fontWeight: 700,
            color: 'var(--ink-primary)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
          }}
        >
          <ListChecks size={19} style={{ color: 'var(--accent-indigo)' }} aria-hidden="true" />
          <span>Alur Setiap Pelajaran (5–10 Menit)</span>
        </h2>

        <ol
          style={{
            margin: 0,
            paddingLeft: '1.25rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.5rem',
            fontSize: '0.93rem',
            color: 'var(--ink-secondary)',
          }}
        >
          <li>
            <strong style={{ color: 'var(--ink-primary)' }}>Tujuan:</strong> Target belajar yang bisa langsung diuji di akhir sesi.
          </li>
          <li>
            <strong style={{ color: 'var(--ink-primary)' }}>Contoh bersuara:</strong> Dengarkan ucapan normal maupun pelan, lengkapi dengan sakelar romaji dan arti Indonesia.
          </li>
          <li>
            <strong style={{ color: 'var(--ink-primary)' }}>Latihan terbimbing:</strong> Mencoba kartu huruf dan susun kata dengan bantuan petunjuk.
          </li>
          <li>
            <strong style={{ color: 'var(--ink-primary)' }}>Tugas akhir:</strong> 4 soal mandiri tanpa petunjuk untuk memastikan pemahaman.
          </li>
          <li>
            <strong style={{ color: 'var(--ink-primary)' }}>Hasil & Ulasan:</strong> Soal yang masih keliru otomatis masuk ke halaman Ulasan untuk diulang.
          </li>
        </ol>
      </section>

      {/* Ringkasan Modul Aktif */}
      <section className="book-card" aria-labelledby="available-modules-heading">
        <h2
          id="available-modules-heading"
          style={{
            margin: '0 0 0.75rem',
            fontSize: '1.08rem',
            fontWeight: 700,
            color: 'var(--ink-primary)',
          }}
        >
          Modul yang Sudah Bisa Dicoba
        </h2>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
          {availableModules.map((mod) => {
            const modLessons = getLessonsForModule(mod.id).filter(
              (l) => l.status === 'available'
            );
            const modDone = modLessons.filter(
              (l) => progress.lessonProgress[l.id]?.status === 'completed'
            ).length;
            return (
              <div
                key={mod.id}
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
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.5rem',
                    flexWrap: 'wrap',
                  }}
                >
                  <span style={{ fontWeight: 700, color: 'var(--ink-primary)' }}>
                    {mod.code}: {mod.title}
                  </span>
                  <span className="status-pill status-available">
                    <CheckCircle2 size={14} aria-hidden="true" />
                    <span>
                      {modDone}/{modLessons.length} selesai
                    </span>
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>
                  {mod.shortGoal}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Opsi atur ulang progres hanya tampil bila sudah ada progres */}
      {hasStarted && (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            gap: '0.5rem',
            padding: '0.25rem 0.2rem',
          }}
        >
          {!confirmReset ? (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setConfirmReset(true)}
            >
              <RotateCcw size={15} aria-hidden="true" />
              <span>Atur ulang progres belajar</span>
            </button>
          ) : (
            <div className="book-note" style={{ width: '100%' }}>
              <p style={{ margin: '0 0 0.6rem', fontSize: '0.9rem' }}>
                Hapus catatan pelajaran selesai dan daftar Ulasan agar kembali seperti pengguna baru?
              </p>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    setConfirmReset(false);
                    onResetProgress();
                  }}
                >
                  Ya, mulai dari nol
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setConfirmReset(false)}
                >
                  Batal
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
