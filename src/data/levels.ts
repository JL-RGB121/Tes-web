import type { CourseLevel } from '../types/curriculum';

/**
 * Daftar level. Status "Segera hadir" dihitung otomatis:
 * level tanpa satu pun pelajaran `available` ditampilkan sebagai rancangan.
 */
export const COURSE_LEVELS: CourseLevel[] = [
  {
    id: 'jlpt-n5',
    code: 'N5',
    order: 1,
    title: 'Bahasa Jepang N5 — Pemula dari Nol',
    subtitle: 'Fondasi membaca, menyimak, dan percakapan dasar sehari-hari',
    description:
      'Disusun khusus untuk pelajar Indonesia yang memulai dari nol. Setiap topik dipecah menjadi pelajaran ringkas berdurasi 5–10 menit.',
  },
  {
    id: 'jlpt-n4',
    code: 'N4',
    order: 2,
    title: 'Bahasa Jepang N4 — Percakapan Lanjutan',
    subtitle: 'Bentuk biasa, keigo dasar, dan wacana kehidupan di Jepang',
    description:
      'Level lanjutan memakai format modul dan tugas yang sama setelah fondasi N5 dikuasai.',
  },
];
