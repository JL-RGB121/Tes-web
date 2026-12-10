import type { MergedContent } from '../types/curriculum';

export const MIN_FINAL_QUESTIONS = 3;
export const MAX_FINAL_QUESTIONS = 5;

function findDuplicates(ids: string[]): string[] {
  const seen = new Set<string>();
  const dup = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) dup.add(id);
    seen.add(id);
  }
  return [...dup];
}

/**
 * Memeriksa seluruh konten kurikulum. Mengembalikan daftar masalah dalam
 * bahasa Indonesia; daftar kosong berarti data valid.
 */
export function validateContent(c: MergedContent): string[] {
  const issues: string[] = [];
  const add = (msg: string) => issues.push(msg);

  // 1. ID ganda
  const collections: [string, { id: string }[]][] = [
    ['level', c.levels],
    ['modul', c.modules],
    ['pelajaran', c.lessons],
    ['contoh audio', c.examples],
    ['soal', c.questions],
  ];
  for (const [label, list] of collections) {
    for (const id of findDuplicates(list.map((x) => x.id))) {
      add(`ID ${label} ganda: "${id}"`);
    }
  }

  const levelIds = new Set(c.levels.map((l) => l.id));
  const moduleById = new Map(c.modules.map((m) => [m.id, m]));
  const exampleIds = new Set(c.examples.map((e) => e.id));
  const questionById = new Map(c.questions.map((q) => [q.id, q]));

  // 2. Relasi level → modul → pelajaran
  for (const m of c.modules) {
    if (!levelIds.has(m.levelId)) add(`Modul "${m.id}" merujuk level tidak dikenal "${m.levelId}"`);
  }
  for (const m of c.modules) {
    const orders = c.modules.filter((x) => x.levelId === m.levelId && x.order === m.order);
    if (orders.length > 1 && orders[0].id === m.id) {
      add(`Urutan modul ganda (order ${m.order}) di level "${m.levelId}": ${orders.map((x) => x.id).join(', ')}`);
    }
  }

  const usedQuestion = new Map<string, string>();
  for (const lesson of c.lessons) {
    const mod = moduleById.get(lesson.moduleId);
    if (!mod) add(`Pelajaran "${lesson.id}" merujuk modul tidak dikenal "${lesson.moduleId}"`);
    else if (mod.levelId !== lesson.levelId) {
      add(`Pelajaran "${lesson.id}" memakai levelId "${lesson.levelId}" tetapi modulnya di "${mod.levelId}"`);
    }
    const sameOrder = c.lessons.filter((l) => l.moduleId === lesson.moduleId && l.order === lesson.order);
    if (sameOrder.length > 1 && sameOrder[0].id === lesson.id) {
      add(`Urutan pelajaran ganda (order ${lesson.order}) di modul "${lesson.moduleId}": ${sameOrder.map((l) => l.id).join(', ')}`);
    }

    if (lesson.status === 'available') {
      if (lesson.exampleIds.length === 0) add(`Pelajaran "${lesson.id}" tidak memiliki materi/contoh`);
      if (lesson.guidedQuestionIds.length === 0) add(`Pelajaran "${lesson.id}" tidak memiliki latihan terbimbing`);
      if (lesson.finalQuestionIds.length === 0) add(`Pelajaran "${lesson.id}" tidak memiliki tugas akhir`);
      else if (
        lesson.finalQuestionIds.length < MIN_FINAL_QUESTIONS ||
        lesson.finalQuestionIds.length > MAX_FINAL_QUESTIONS
      ) {
        add(`Pelajaran "${lesson.id}" memiliki ${lesson.finalQuestionIds.length} soal tugas akhir (harus ${MIN_FINAL_QUESTIONS}–${MAX_FINAL_QUESTIONS})`);
      }
    }
    for (const exId of lesson.exampleIds) {
      if (!exampleIds.has(exId)) add(`Pelajaran "${lesson.id}" merujuk contoh tidak dikenal "${exId}"`);
    }
    const phases: ['guided' | 'final', string[]][] = [
      ['guided', lesson.guidedQuestionIds],
      ['final', lesson.finalQuestionIds],
    ];
    for (const [phase, ids] of phases) {
      for (const qId of ids) {
        const q = questionById.get(qId);
        if (!q) {
          add(`Pelajaran "${lesson.id}" merujuk soal tidak dikenal "${qId}"`);
          continue;
        }
        if (usedQuestion.has(qId)) add(`Soal "${qId}" dipakai lebih dari sekali (${usedQuestion.get(qId)} dan ${lesson.id})`);
        usedQuestion.set(qId, lesson.id);
        if (q.lessonId !== lesson.id) add(`Soal "${qId}" punya lessonId "${q.lessonId}" tetapi dipakai di "${lesson.id}"`);
        if (q.phase !== phase) add(`Soal "${qId}" berfase "${q.phase}" tetapi didaftarkan sebagai "${phase}"`);
      }
    }
  }

  // 3. Isi setiap soal dan kuncinya
  for (const q of c.questions) {
    const where = `Soal "${q.id}"`;
    if (!q.promptIndonesian?.trim()) add(`${where} tidak memiliki instruksi`);
    if (!q.explanation?.trim()) add(`${where} tidak memiliki pembahasan`);
    if (!q.reviewTopic?.trim()) add(`${where} tidak memiliki topik ulasan`);
    if (q.phase === 'guided' && !q.hint?.trim()) add(`${where} (latihan terbimbing) tidak memiliki petunjuk`);
    if (q.phase === 'final' && q.hint) add(`${where} (tugas akhir) tidak boleh memiliki petunjuk`);
    if (q.audioExampleId && !exampleIds.has(q.audioExampleId)) {
      add(`${where} merujuk audio tidak dikenal "${q.audioExampleId}"`);
    }
    if (q.hideTranscriptDuringAttempt && !q.audioExampleId) {
      add(`${where} menyembunyikan transkrip tetapi tidak memiliki audio`);
    }
    if (!usedQuestion.has(q.id)) add(`${where} tidak dipakai oleh pelajaran mana pun`);

    if (q.mode === 'word-builder') {
      const tiles = q.tiles ?? [];
      const answer = q.correctTileTexts ?? [];
      if (tiles.length < 2) add(`${where} harus memiliki minimal 2 potongan`);
      for (const id of findDuplicates(tiles.map((t) => t.id))) add(`${where} memiliki ID potongan ganda "${id}"`);
      if (answer.length === 0) add(`${where} tidak memiliki kunci susunan`);
      const pool = tiles.map((t) => t.text);
      for (const text of answer) {
        const idx = pool.indexOf(text);
        if (idx === -1) add(`${where} memiliki kunci tidak valid: potongan "${text}" tidak tersedia`);
        else pool.splice(idx, 1);
      }
    } else {
      const options = q.options ?? [];
      if (options.length < 2) add(`${where} harus memiliki minimal 2 pilihan`);
      for (const id of findDuplicates(options.map((o) => o.id))) add(`${where} memiliki ID pilihan ganda "${id}"`);
      for (const label of findDuplicates(options.map((o) => o.label))) add(`${where} memiliki pilihan kembar "${label}"`);
      if (!q.correctOptionId || !options.some((o) => o.id === q.correctOptionId)) {
        add(`${where} memiliki kunci tidak valid "${q.correctOptionId ?? '(kosong)'}"`);
      }
    }
  }

  // 4. Contoh audio
  for (const e of c.examples) {
    if (!e.japanese.trim() || !e.speechText.trim()) add(`Contoh "${e.id}" tidak memiliki teks Jepang/teks suara`);
    if (!e.indonesian.trim()) add(`Contoh "${e.id}" tidak memiliki arti Indonesia`);
  }

  return issues;
}
