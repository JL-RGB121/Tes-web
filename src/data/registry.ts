/**
 * REGISTRY KONTEN — satu-satunya tempat paket konten didaftarkan.
 *
 * Menambah pelajaran ke modul yang sudah ada: cukup tambahkan `defineLesson(...)`
 * di berkas modulnya (src/data/n5/...). Tidak perlu mengubah berkas ini.
 *
 * Menambah modul/level baru: tambahkan entri di levels.ts / modules.ts, buat berkas
 * paket baru, lalu daftarkan paketnya di array CONTENT_PACKS di bawah.
 */
import type { ContentPack } from '../types/curriculum';
import { AUDIO_EXAMPLES } from './examples';
import { COURSE_LEVELS } from './levels';
import { LESSONS } from './lessons';
import { CURRICULUM_MODULES } from './modules';
import { LESSON_QUESTIONS } from './questions';
import { MODUL_02_PACK } from './n5/modul-02-hiragana-lanjutan';
import { MODUL_03_PACK } from './n5/modul-03-katakana';
import { MODUL_05_PACK } from './n5/modul-05-pola-dasar';
import { MODUL_06_PACK } from './n5/modul-06-kegiatan';
import { MODUL_07_PACK } from './n5/modul-07-lokasi-belanja';
import { MODUL_08_PACK } from './n5/modul-08-bacaan-menyimak';

/** Modul 1 & 4 memakai format awal (lessons.ts, examples.ts, questions.ts). */
const N5_CORE_PACK: ContentPack = {
  lessons: LESSONS,
  examples: Object.values(AUDIO_EXAMPLES),
  questions: Object.values(LESSON_QUESTIONS),
};

export const CONTENT_PACKS: ContentPack[] = [
  { levels: COURSE_LEVELS, modules: CURRICULUM_MODULES },
  N5_CORE_PACK,
  MODUL_02_PACK,
  MODUL_03_PACK,
  MODUL_05_PACK,
  MODUL_06_PACK,
  MODUL_07_PACK,
  MODUL_08_PACK,
];
