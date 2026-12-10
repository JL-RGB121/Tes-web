import { describe, expect, it } from 'vitest';
import { extractKanaSoundItems } from '../components/KanaSoundBoard';
import { choice, defineLesson, ex, mergeContentPacks } from './authoring';
import {
  FIRST_LESSON_ID,
  getAllLevels,
  getAvailableLessons,
  getLessonById,
  getLevelStatus,
  getMergedContent,
  getModuleStatus,
  getModulesForLevel,
  getNextAvailableLesson,
  getQuestionById,
  getValidationIssues,
} from './catalog';
import { validateContent } from './validate';

describe('Validasi dan integritas data kurikulum N5', () => {
  it('lolos seluruh aturan validator tanpa ID ganda, kunci tidak valid, atau pelajaran tanpa tugas', () => {
    const issues = getValidationIssues();
    expect(issues).toEqual([]);
  });

  it('melengkapi seluruh 8 modul N5 dengan status aktif dan total 28 pelajaran', () => {
    const n5Modules = getModulesForLevel('jlpt-n5');
    expect(n5Modules).toHaveLength(8);
    for (const mod of n5Modules) {
      expect(getModuleStatus(mod.id)).toBe('available');
    }

    const available = getAvailableLessons();
    expect(available).toHaveLength(29);
    expect(getLessonById(FIRST_LESSON_ID)?.status).toBe('available');

    // Urutan lintas modul terhubung otomatis tanpa nextLessonId manual
    const after15 = getNextAvailableLesson('n5-1-5-gabungan-kata-pertama');
    expect(after15?.id).toBe('n5-2-1-hiragana-baris-n-h');
  });

  it('menghitung status level N4 otomatis sebagai coming_soon', () => {
    const levels = getAllLevels();
    expect(levels.map((l) => l.code)).toEqual(['N5', 'N4']);
    expect(getLevelStatus('jlpt-n5')).toBe('available');
    expect(getLevelStatus('jlpt-n4')).toBe('coming_soon');
  });

  it('memastikan soal menyimak vokal, jam, dan dialog harga sesuai kriteria', () => {
    const vowelListen = getQuestionById('q-1-1-f1');
    expect(vowelListen?.hideTranscriptDuringAttempt).toBe(true);
    expect(vowelListen?.correctOptionId).toBe('e');

    const timeBuilder = getQuestionById('q-4-3-f1');
    expect(timeBuilder?.mode).toBe('word-builder');
    expect(timeBuilder?.visualCue?.value).toBe('07.00');
    expect(timeBuilder?.correctTileTexts?.join('')).toBe('しちじです');

    const priceListen = getQuestionById('q-4-5-f1');
    expect(priceListen?.hideTranscriptDuringAttempt).toBe(true);
    expect(priceListen?.audioExampleId).toBe('ex-4-5-dialog-roti');
  });

  it('mendeteksi ID ganda, kunci tidak valid, dan pelajaran tanpa tugas lewat validateContent', () => {
    const base = getMergedContent();

    const dupContent = {
      ...base,
      lessons: [...base.lessons, base.lessons[0]],
    };
    expect(validateContent(dupContent).some((m) => m.includes('ID pelajaran ganda'))).toBe(true);

    const badKeyContent = {
      ...base,
      questions: base.questions.map((q) =>
        q.id === 'q-1-1-f1' ? { ...q, correctOptionId: 'tidak-ada' } : q
      ),
    };
    expect(validateContent(badKeyContent).some((m) => m.includes('kunci tidak valid'))).toBe(true);

    const noTaskContent = {
      ...base,
      lessons: base.lessons.map((l) =>
        l.id === FIRST_LESSON_ID ? { ...l, finalQuestionIds: [] } : l
      ),
    };
    expect(validateContent(noTaskContent).some((m) => m.includes('tidak memiliki tugas akhir'))).toBe(true);
  });

  it('mendukung penambahan satu pelajaran contoh N5 baru melalui data tanpa mengubah UI', () => {
    const samplePack = defineLesson({
      id: 'n5-5-4-contoh-tambahan',
      levelId: 'jlpt-n5',
      moduleId: 'n5-mod-05-pola-dasar-partikel',
      order: 4,
      code: '5.4',
      title: 'Kata Tanya Doko (Di Mana)',
      minutes: 6,
      summary: 'Menanyakan lokasi tempat umum dengan pola [tempat] は どこですか.',
      criteria: ['Menyusun pertanyaan menanyakan lokasi toilet atau stasiun.'],
      why: 'Berguna saat mencari tempat di stasiun atau gedung.',
      examples: [
        ex('ex-5-4-doko', 'えきは どこですか。', 'Eki wa doko desu ka.', 'Stasiun di mana?', 'どこ menanyakan tempat.'),
      ],
      guided: [
        choice(
          'q-5-4-g1',
          'Kata tanya untuk menanyakan tempat adalah…',
          'どこ',
          ['だれ', 'なん'],
          'どこ = di mana.',
          'Kata tanya どこ',
          { hint: 'Ingat contoh えきは どこですか.' }
        ),
      ],
      final: [
        choice('q-5-4-f1', 'Apa arti どこ?', 'di mana', ['siapa', 'apa'], 'どこ = di mana.', 'Arti どこ'),
        choice('q-5-4-f2', 'Pilih kalimat: "Stasiun di mana?"', 'えきは どこですか。', ['えきは だれですか。', 'えきは なんですか。'], 'Tempat memakai どこ.', 'Kalimat どこ'),
        choice('q-5-4-f3', 'Putar suara, lalu pilih artinya.', 'Stasiun di mana?', ['Stasiun jam berapa?', 'Ini stasiun.'], 'Audio menyebut えきは どこですか.', 'Menyimak どこ', { audioExampleId: 'ex-5-4-doko', hideTranscriptDuringAttempt: true }),
      ],
    });

    const combined = mergeContentPacks([getMergedContent(), samplePack]);
    expect(validateContent(combined)).toEqual([]);
    expect(combined.lessons.some((l) => l.id === 'n5-5-4-contoh-tambahan')).toBe(true);
  });

  it('memetakan tombol pelafalan A-I-U-E-O dan baris kana lainnya dengan benar', () => {
    const lesson11 = getLessonById('n5-1-1-hiragana-vokal')!;
    const merged = getMergedContent();
    const examples11 = lesson11.exampleIds
      .map((id) => merged.examples.find((e) => e.id === id)!)
      .filter(Boolean);
    const items11 = extractKanaSoundItems(examples11);
    expect(items11.map((i) => `${i.romaji}->${i.kana}`)).toEqual([
      'A->あ',
      'I->い',
      'U->う',
      'E->え',
      'O->お',
    ]);
  });
});
