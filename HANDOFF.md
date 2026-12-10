# HANDOFF — Kotoba Note (Website Belajar Bahasa Jepang N5 dari Nol)

Ringkasan teknis cara menjalankan proyek, arsitektur data/komponen, serta panduan menambah pelajaran N5 atau level N4 tanpa mengubah komponen UI atau mereset progres lama.

---

## 1. Cara Menjalankan Proyek

Prasyarat: **Node.js 22 LTS** dan npm (pada perangkat ini terpasang di `C:\Users\USERNAME\AppData\Local\Programs\nodejs`).

> **Catatan PowerShell Windows:** Jika PowerShell memblokir `npm.ps1` karena `ExecutionPolicy`, gunakan `npm.cmd` dan `npx.cmd`.

```powershell
cd C:\Users\USERNAME\.gemini\antigravity\scratch\nihongo-n5-belajar
npm.cmd install
npm.cmd run dev
```

Perintah verifikasi:
```powershell
npm.cmd test      # Vitest: validasi seluruh ID/kunci/tugas + penilaian + progres
npm.cmd run build # Pemeriksaan TypeScript (tsc -b) + build produksi Vite
```

---

## 2. Arsitektur Data, Validator, & Komponen UI

### Data & Validasi (`src/data/` & `src/types/curriculum.ts`)
- `src/types/curriculum.ts` — Kontrak tipe (`CourseLevel`, `CurriculumModule`, `Lesson`, `AudioExample`, `LessonQuestion`, `ContentPack`). Level dan modul **tidak** menyimpan daftar ID anak; relasi dibangun otomatis dari `levelId`, `moduleId`, dan `order`.
- `src/data/levels.ts` — Daftar level (`jlpt-n5`, `jlpt-n4`). Status level (`available` / `coming_soon`) dihitung otomatis dari ada/tidaknya pelajaran aktif.
- `src/data/modules.ts` — Daftar 8 modul N5 dalam urutan belajar.
- `src/data/lessons.ts`, `src/data/examples.ts`, `src/data/questions.ts` — Materi Modul 1 (5 pelajaran) dan Modul 4 (5 pelajaran).
- `src/data/n5/modul-02-hiragana-lanjutan.ts` s.d. `modul-08-bacaan-menyimak.ts` — Materi lengkap Modul 2, 3, 5, 6, 7, dan 8 (total seluruh kurikulum N5: 8 modul, 29 pelajaran aktif).
- `src/data/authoring.ts` — Helper `defineLesson`, `mergeContentPacks`, `ex`, `dlg`, `choice`, `pickKana`, `build`.
- `src/data/validate.ts` — Fungsi `validateContent` yang mendeteksi ID ganda, urutan ganda, kunci jawaban tidak valid, soal tanpa pembahasan/petunjuk (pada `guided`), dan pelajaran aktif tanpa materi atau tugas akhir 3–5 soal.
- `src/data/registry.ts` — Satu-satunya titik penggabungan `CONTENT_PACKS`.
- `src/data/catalog.ts` — Selektor berbasis data (`getAllLevels`, `getModulesForLevel`, `getLessonsForModule`, `getModuleStatus`, `getLevelStatus`, `getNextAvailableLesson`, `getValidationIssues`).

### Audio, Penilaian, & Progres (`src/utils/` & `src/types/progress.ts`)
- `src/utils/audio.ts` — Memutar audio normal dan pelan. Mengutamakan `audioSrc` jika diisi, lalu suara browser `ja-JP`; mencegah suara bertumpuk dengan token pemutaran aktif + `stopAllAudio()` saat pindah tahap/halaman.
- `src/utils/storage.ts` — Penyimpanan progres di `localStorage` (`kotoba_note_n5_progress_v1`), mencatat `lastLessonId`, `lastStage`, `lastSubIndex`, status `completed` setelah tugas dikumpulkan, serta antrean `reviewQueue` untuk halaman Ulasan.
- `src/utils/grading.ts` — Penilai jawaban `kana-card`, `multiple-choice`, dan `word-builder`.

### Halaman & Komponen UI (`src/pages/` & `src/components/`)
- `src/App.tsx` — Router hash 4 halaman (`#/beranda`, `#/kurikulum`, `#/belajar/:lessonId`, `#/ulasan`), memulihkan tahap & posisi sub-indeks saat reload.
- `src/pages/HomePage.tsx` — **Beranda**: `"Mulai dari あ"` untuk pengguna baru, `"Lanjutkan belajar"` + judul pelajaran terakhir untuk pengguna lama.
- `src/pages/CurriculumPage.tsx` — **Kurikulum**: membaca seluruh level, modul, dan pelajaran langsung dari `catalog.ts`.
- `src/pages/StudyRoomPage.tsx` — **Ruang belajar**: `Tujuan → Contoh bersuara → Latihan terbimbing → Tugas akhir → Hasil`, tombol kembali, indikator posisi, sakelar romaji, dan `"Ulangi yang salah"`.
- `src/pages/ReviewPage.tsx` — **Ulasan**: latihan ulang soal yang salah hingga selesai; mengarahkan ke pelajaran pertama saat daftar kosong.
- `src/components/AudioControls.tsx` — Tombol `Dengarkan`, `Putar pelan`, dan `Ulangi`, serta petunjuk bila suara `ja-JP` tidak tersedia.
- `src/components/QuestionCard.tsx` — Kartu soal terpadu dengan latihan baca pengganti otomatis (atau manual) saat audio tidak tersedia.

---

## 3. Cara Menambah Pelajaran N5 atau Level N4 Tanpa Mengubah UI atau Mereset Progres Lama

**Prinsip menjaga progres lama di `localStorage` (`kotoba_note_n5_progress_v1`):**
- Jangan mengubah `id` level, modul, pelajaran, maupun soal yang sudah ada. Progres di `localStorage` diindeks menggunakan ID stabil; entri baru akan otomatis terbaca sebagai `Belum mulai` tanpa memengaruhi data pelajaran yang sudah selesai.

### A. Menambah Satu Pelajaran Baru ke Modul N5 yang Sudah Ada
1. Buka berkas modul terkait di `src/data/n5/` (misalnya `src/data/n5/modul-05-pola-dasar.ts`).
2. Tambahkan satu `defineLesson({ id: 'n5-5-4-...', levelId: 'jlpt-n5', moduleId: 'n5-mod-05-pola-dasar', order: 4, code: '5.4', ... })` dengan:
   - `examples` (minimal 1 contoh dengan `ex(...)` atau `dlg(...)`),
   - `guided` (minimal 1 soal dengan `hint`),
   - `final` (3–5 soal tanpa `hint`).
3. Masukkan konstanta pelajaran baru ke `mergeContentPacks([...])` di berkas modul tersebut.
4. Jalankan `npm.cmd test` untuk memastikan tidak ada ID ganda atau kunci tidak valid. **Tidak ada komponen UI yang perlu diubah.**

### B. Mengaktifkan Level Baru (Misalnya Level N4)
1. Entri `jlpt-n4` sudah tersedia di `src/data/levels.ts` (status awalnya otomatis `coming_soon` karena belum ada pelajaran aktif).
2. Tambahkan modul N4 di `src/data/modules.ts` dengan `levelId: 'jlpt-n4'`, misalnya `n4-mod-01-bentuk-kamus`.
3. Buat berkas paket konten baru, misalnya `src/data/n4/modul-01.ts`, berisi `defineLesson(...)` dan `export const N4_MODUL_01_PACK = mergeContentPacks([...])`.
4. Daftarkan `N4_MODUL_01_PACK` ke array `CONTENT_PACKS` di `src/data/registry.ts`.
5. Begitu minimal 1 pelajaran di N4 berstatus `'available'`, `getLevelStatus('jlpt-n4')` otomatis berubah menjadi `'available'` dan **Kurikulum** serta **Beranda** langsung menampilkan Level N4 beserta modul dan pelajarannya tanpa mengubah komponen UI maupun menghapus progres N5 di `localStorage`.

---

## 4. Integrasi ElevenLabs Professional Voice Cloning (Backend TTS)

Website memanggil endpoint backend `/api/tts` (terpasang di Vite dev middleware saat `npm.cmd run dev` maupun server mandiri `npm.cmd run server`).

1. Salin `.env.example` menjadi `.env.local` (atau atur di environment server):
   - `ELEVENLABS_API_KEY` — API key ElevenLabs (hanya dibaca di server, tidak pernah dikirim ke browser).
   - `ELEVENLABS_VOICE_ID` — ID suara clone yang sudah terverifikasi dan dapat diakses akun.
   - `ELEVENLABS_MODEL_ID` — default `eleven_multilingual_v2` (mendukung bahasa Jepang `ja` dan kompatibel dengan PVC).
2. Jika ingin mengecek akses `voice_id` atau menjalankan alur pembuatan PVC resmi:
   ```powershell
   npm.cmd run pvc:setup
   ```
3. Hasil sintesis disimpan di cache server (`server/.cache/elevenlabs/<hash>.mp3`) dan cache Blob klien berdasarkan teks Jepang asli, `voice_id`, `model_id`, dan `voice_settings`, sehingga tombol **Ulangi** tidak membuat permintaan API baru.
4. Bila `ELEVENLABS_API_KEY` / `ELEVENLABS_VOICE_ID` belum diisi, server mengembalikan `503` dan pemutar otomatis memakai file audio lokal (jika ada) atau suara browser `ja-JP`.
