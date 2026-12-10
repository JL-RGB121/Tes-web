import type { CurriculumModule } from '../types/curriculum';

/**
 * Daftar modul per level. Pelajaran tidak didaftarkan di sini;
 * cukup isi `moduleId` pada pelajaran.
 */
export const CURRICULUM_MODULES: CurriculumModule[] = [
  {
    id: 'n5-mod-01-hiragana-dasar',
    levelId: 'jlpt-n5',
    order: 1,
    code: 'Modul 1',
    title: 'Hiragana Dasar: Dari Vokal hingga Kata Pertama',
    shortGoal: 'Mengenali, melafalkan, dan membaca 20 huruf hiragana awal (あ〜と).',
    description:
      'Mulai dari lima bunyi vokal lalu melangkah ke baris K, S, dan T untuk langsung membaca kata nyata.',
  },
  {
    id: 'n5-mod-02-hiragana-lanjutan',
    levelId: 'jlpt-n5',
    order: 2,
    code: 'Modul 2',
    title: 'Hiragana Lanjutan & Kombinasi Bunyi',
    shortGoal: 'Menuntaskan 46 huruf dasar, bunyi bersuara (゛/゜), vokal panjang, dan konsonan rangkap.',
    description:
      'Melengkapi baris N hingga W, huruf ん, dakuten/handakuten, serta bunyi gabungan seperti きょ dan jeda っ.',
  },
  {
    id: 'n5-mod-03-katakana',
    levelId: 'jlpt-n5',
    order: 3,
    code: 'Modul 3',
    title: 'Katakana & Kata Serapan Sehari-hari',
    shortGoal: 'Membaca katakana untuk menu, nama benda, dan kata serapan modern.',
    description:
      'Belajar katakana bertahap, membedakan huruf mirip (シ・ツ・ソ・ン), dan memahami tanda panjang ー.',
  },
  {
    id: 'n5-mod-04-salam-angka-jam-harga',
    levelId: 'jlpt-n5',
    order: 4,
    code: 'Modul 4',
    title: 'Salam, Perkenalan, Angka, Jam, Hari, dan Harga',
    shortGoal: 'Mengucapkan salam sopan, angka 1–100, jam, hari, dan memahami harga di toko.',
    description:
      'Materi praktis harian dengan sakelar romaji sambil terus melatih hiragana.',
  },
  {
    id: 'n5-mod-05-pola-dasar-partikel',
    levelId: 'jlpt-n5',
    order: 5,
    code: 'Modul 5',
    title: 'Pola Kalimat です, Pertanyaan か, & Partikel Dasar',
    shortGoal: 'Menyusun kalimat pernyataan, penyangkalan, pertanyaan か, dan partikel は・の・も.',
    description:
      'Kerangka kalimat inti bahasa Jepang dalam konteks perkenalan, kepemilikan, dan menunjuk benda.',
  },
  {
    id: 'n5-mod-06-kegiatan-kata-kerja-sifat',
    levelId: 'jlpt-n5',
    order: 6,
    code: 'Modul 6',
    title: 'Kegiatan Harian, Kata Kerja Sopan, & Kata Sifat',
    shortGoal: 'Menceritakan rutinitas dengan 〜ます, bentuk negatif, lampau, dan kata sifat い/な.',
    description:
      'Mengungkapkan aktivitas sehari-hari secara sopan beserta waktu, tempat, dan sifat benda.',
  },
  {
    id: 'n5-mod-07-lokasi-belanja-percakapan',
    levelId: 'jlpt-n5',
    order: 7,
    code: 'Modul 7',
    title: 'Lokasi, Keberadaan Benda & Orang, & Belanja',
    shortGoal: 'Menjelaskan posisi, memakai あります/います, dan bercakap singkat di toko.',
    description:
      'Kata posisi, perbedaan keberadaan benda mati dan makhluk hidup, serta simulasi transaksi.',
  },
  {
    id: 'n5-mod-08-bacaan-menyimak-kanji',
    levelId: 'jlpt-n5',
    order: 8,
    code: 'Modul 8',
    title: 'Bacaan Pendek, Menyimak Terpadu, & Kanji Bertahap',
    shortGoal: 'Mengenali kanji dasar dari kosakata yang sudah dikuasai lewat bacaan dan audio.',
    description:
      'Menggabungkan membaca dan menyimak dalam situasi nyata sekaligus memperkenalkan kanji angka, waktu, dan uang.',
  },
];
