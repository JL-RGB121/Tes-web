import { build, choice, defineLesson, ex, mergeContentPacks, pickKana } from '../authoring';

const base = { levelId: 'jlpt-n5', moduleId: 'n5-mod-03-katakana' };
const HIDE = { hideTranscriptDuringAttempt: true };

const lesson31 = defineLesson({
  ...base,
  id: 'n5-3-1-katakana-vokal-k-s',
  order: 1,
  code: '3.1',
  title: 'Katakana Vokal, Baris K & S (ア〜ソ)',
  minutes: 8,
  summary: 'Mengenali 15 katakana awal (ア〜ソ) dan membedakan シ (shi) dari ソ (so).',
  criteria: [
    'Memilih katakana ア〜ソ dari bunyinya tanpa romaji.',
    'Membedakan シ dan ソ dari arah goresan panjangnya.',
    'Membaca kata serapan seperti アイス dan ココア.',
  ],
  why: 'Menu kafe, nama produk, dan kata serapan di Jepang hampir selalu ditulis dengan katakana.',
  examples: [
    ex('ex-3-1-a-row', 'ア・イ・ウ・エ・オ', 'a, i, u, e, o', 'Vokal katakana', 'Bunyinya sama dengan hiragana, tetapi bentuknya lebih bersudut.'),
    ex('ex-3-1-ka-row', 'カ・キ・ク・ケ・コ', 'ka, ki, ku, ke, ko', 'Baris K katakana', 'カ mirip か tanpa goresan kecil di kanan; コ seperti kotak tanpa sisi kiri.'),
    ex('ex-3-1-sa-row', 'サ・シ・ス・セ・ソ', 'sa, shi, su, se, so', 'Baris S katakana', 'シ: dua goresan pendek bertumpuk di kiri dan goresan panjang naik dari kiri bawah. ソ: dua goresan berdampingan di atas dan goresan panjang turun dari kanan atas.'),
    ex('ex-3-1-shi', 'シ', 'shi', 'Katakana "shi"', 'Goresan panjangnya naik dari kiri bawah ke kanan atas.'),
    ex('ex-3-1-so', 'ソ', 'so', 'Katakana "so"', 'Goresan panjangnya turun dari kanan atas ke kiri bawah.'),
    ex('ex-3-1-aisu', 'アイス', 'aisu', 'es krim (dari "ice")', 'Kata serapan Jepang menambahkan vokal: "ice" menjadi a-i-su.'),
    ex('ex-3-1-kokoa', 'ココア', 'kokoa', 'cokelat panas (dari "cocoa")', 'Tiga ketukan: ko-ko-a.'),
  ],
  guided: [
    pickKana('q-3-1-g1', 'Pilih katakana yang dibaca "shi".', [['シ', 'shi'], ['ソ', 'so'], ['ス', 'su'], ['サ', 'sa']], 'シ',
      'シ dibaca "shi"; goresan panjangnya naik dari kiri bawah.', 'Membedakan シ dan ソ',
      { audioExampleId: 'ex-3-1-shi', hint: 'Perhatikan arah goresan panjang: pada シ ia naik dari kiri bawah.' }),
    build('q-3-1-g2', 'Susun kata アイス (es krim).', ['ア', 'イ', 'ス'], ['ソ', 'オ'],
      'アイス = ア (a) + イ (i) + ス (su).', 'Menyusun kata アイス',
      { visualCue: { label: 'Arti kata', value: 'Es krim (a-i-su)' }, audioExampleId: 'ex-3-1-aisu', hint: 'Urutannya ア (a) + イ (i) + ス (su).' }),
  ],
  final: [
    pickKana('q-3-1-f1', 'Putar suara, lalu pilih katakana yang Anda dengar.', ['サ', 'シ', 'ス', 'セ', 'ソ'], 'ソ',
      'Bunyi yang diputar adalah "so", yaitu ソ.', 'Menyimak katakana ソ (so)', { audioExampleId: 'ex-3-1-so', ...HIDE }),
    choice('q-3-1-f2', 'Bagaimana cara membaca dan apa arti kata berikut?', 'aisu — es krim', ['aiso — es batu', 'asu — besok', 'isu — kursi'],
      'アイス dibaca "aisu" dan berarti es krim.', 'Membaca kata アイス', { visualCue: { label: 'Baca kata', value: 'アイス' } }),
    build('q-3-1-f3', 'Susun kata katakana untuk "cokelat panas" (cocoa).', ['コ', 'コ', 'ア'], ['オ', 'カ'],
      'Cocoa ditulis ココア (ko-ko-a).', 'Menyusun kata ココア', { visualCue: { label: 'Arti kata', value: 'Cokelat panas' } }),
    pickKana('q-3-1-f4', 'Pilih katakana yang dibaca "ke".', ['カ', 'キ', 'ク', 'ケ', 'コ'], 'ケ',
      'ケ dibaca "ke".', 'Mengenali katakana ケ (ke)'),
  ],
});

const lesson32 = defineLesson({
  ...base,
  id: 'n5-3-2-katakana-t-n-h',
  order: 2,
  code: '3.2',
  title: 'Katakana Baris T, N & H (タ〜ホ)',
  minutes: 8,
  summary: 'Menguasai katakana タ〜ホ dan membedakan huruf mirip ツ (tsu) dan シ (shi).',
  criteria: [
    'Membedakan ツ dari シ dan ソ tanpa romaji.',
    'Memilih katakana baris T dari bunyinya.',
    'Membaca dan menyusun kata serapan seperti テニス dan テキスト.',
  ],
  why: 'ツ dan シ adalah pasangan huruf yang paling sering tertukar oleh pelajar pemula.',
  examples: [
    ex('ex-3-2-ta-row', 'タ・チ・ツ・テ・ト', 'ta, chi, tsu, te, to', 'Baris T katakana', 'ツ: dua goresan pendek berdampingan di atas dan goresan panjang turun dari kanan atas. Bandingkan dengan シ.'),
    ex('ex-3-2-na-row', 'ナ・ニ・ヌ・ネ・ノ', 'na, ni, nu, ne, no', 'Baris N katakana', 'ノ hanya satu goresan miring. ニ sama bentuknya dengan kanji 二 (dua).'),
    ex('ex-3-2-ha-row', 'ハ・ヒ・フ・ヘ・ホ', 'ha, hi, fu, he, ho', 'Baris H katakana', 'ヘ hampir sama dengan hiragana へ.'),
    ex('ex-3-2-chi', 'チ', 'chi', 'Katakana "chi"', 'Satu goresan pendek di atas, lalu garis mendatar dan goresan turun seperti huruf "t".'),
    ex('ex-3-2-tenisu', 'テニス', 'tenisu', 'tenis', 'Tiga ketukan: te-ni-su.'),
    ex('ex-3-2-naifu', 'ナイフ', 'naifu', 'pisau (dari "knife")', 'フ dibaca dengan embusan lembut seperti hiragana ふ.'),
    ex('ex-3-2-tekisuto', 'テキスト', 'tekisuto', 'buku teks (dari "text")', 'Kata serapan menambahkan vokal setelah konsonan: "text" → te-ki-su-to.'),
  ],
  guided: [
    pickKana('q-3-2-g1', 'Pilih katakana yang dibaca "tsu".', [['ツ', 'tsu'], ['シ', 'shi'], ['ソ', 'so'], ['チ', 'chi']], 'ツ',
      'ツ dibaca "tsu": dua goresan pendek di atas, goresan panjang turun dari kanan atas.', 'Membedakan ツ dan シ',
      { hint: 'Cari dua goresan pendek yang berdampingan di bagian atas.' }),
    build('q-3-2-g2', 'Susun kata テニス (tenis).', ['テ', 'ニ', 'ス'], ['ネ', 'ヌ'],
      'テニス = テ (te) + ニ (ni) + ス (su).', 'Menyusun kata テニス',
      { visualCue: { label: 'Arti kata', value: 'Tenis (te-ni-su)' }, audioExampleId: 'ex-3-2-tenisu', hint: 'テ (te) + ニ (ni) + ス (su).' }),
  ],
  final: [
    choice('q-3-2-f1', 'Putar suara, lalu pilih tulisan yang tepat.', 'ナイフ', ['ナイス', 'ノイフ', 'ナキフ'],
      'Kata yang diputar adalah ナイフ (naifu), artinya pisau.', 'Menyimak kata ナイフ', { audioExampleId: 'ex-3-2-naifu', ...HIDE }),
    pickKana('q-3-2-f2', 'Putar suara, lalu pilih katakana yang Anda dengar.', ['タ', 'チ', 'ツ', 'テ', 'ト'], 'チ',
      'Bunyi yang diputar adalah "chi", yaitu チ.', 'Menyimak katakana チ (chi)', { audioExampleId: 'ex-3-2-chi', ...HIDE }),
    build('q-3-2-f3', 'Susun kata katakana untuk "buku teks" (text).', ['テ', 'キ', 'ス', 'ト'], ['ツ', 'シ'],
      '"Text" ditulis テキスト (te-ki-su-to).', 'Menyusun kata テキスト', { visualCue: { label: 'Arti kata', value: 'Buku teks' } }),
    pickKana('q-3-2-f4', 'Pilih katakana yang dibaca "tsu".', ['シ', 'ノ', 'ツ', 'ソ'], 'ツ',
      'ツ dibaca "tsu". シ = shi, ソ = so, ノ = no.', 'Mengenali katakana ツ (tsu)'),
  ],
});

const lesson33 = defineLesson({
  ...base,
  id: 'n5-3-3-katakana-m-w-panjang',
  order: 3,
  code: '3.3',
  title: 'Katakana Baris M–W & Tanda Bunyi Panjang (ー)',
  minutes: 9,
  summary: 'Menuntaskan katakana dasar dan membaca kata serapan dengan tanda panjang ー.',
  criteria: [
    'Menjelaskan bahwa ー memanjangkan vokal satu ketukan.',
    'Membedakan コーヒー dari tulisan yang keliru saat mendengar.',
    'Membaca menu seperti カレー dan ラーメン serta membedakan ン dari ソ.',
  ],
  why: 'Dengan pelajaran ini Anda sudah bisa membaca menu restoran Jepang yang ditulis katakana.',
  examples: [
    ex('ex-3-3-ma-ya', 'マ・ミ・ム・メ・モ／ヤ・ユ・ヨ', 'ma, mi, mu, me, mo / ya, yu, yo', 'Baris M dan Y katakana', 'ミ terdiri atas tiga goresan miring sejajar.'),
    ex('ex-3-3-ra-wa', 'ラ・リ・ル・レ・ロ／ワ・ヲ・ン', 'ra, ri, ru, re, ro / wa, o, n', 'Baris R, W, dan ン', 'ン (n) mirip ソ (so): goresan panjang ン naik dari kiri bawah, sedangkan ソ turun dari atas.'),
    ex('ex-3-3-chouon', 'コーヒー', 'koohii', 'kopi (dari "coffee")', 'Garis ー memanjangkan vokal sebelumnya satu ketukan: ko-o-hi-i.'),
    ex('ex-3-3-kare', 'カレー', 'karee', 'kari (curry)', 'レー dibaca "ree" dua ketukan.'),
    ex('ex-3-3-ramen', 'ラーメン', 'raamen', 'ramen (mi kuah)', 'Empat ketukan: ra-a-me-n.'),
    ex('ex-3-3-resutoran', 'レストラン', 'resutoran', 'restoran', 'Lima ketukan: re-su-to-ra-n.'),
  ],
  guided: [
    choice('q-3-3-g1', 'Apa fungsi garis ー dalam kata コーヒー?', 'Memanjangkan vokal sebelumnya satu ketukan',
      ['Menandai jeda sebelum konsonan', 'Mengubah bunyi menjadi bersuara', 'Dibaca sebagai huruf "i"'],
      'ー memanjangkan vokal: コー = koo, ヒー = hii.', 'Fungsi tanda panjang ー',
      { audioExampleId: 'ex-3-3-chouon', hint: 'Dengarkan コーヒー: bunyi "ko" dan "hi" terdengar lebih panjang.' }),
    build('q-3-3-g2', 'Susun kata カレー (kari).', ['カ', 'レ', 'ー'], ['ル', 'ロ'],
      'カレー = カ + レ + ー (panjang).', 'Menyusun kata カレー',
      { visualCue: { label: 'Arti kata', value: 'Kari (ka-re-e)' }, audioExampleId: 'ex-3-3-kare', hint: 'Akhiri dengan garis panjang ー setelah レ.' }),
  ],
  final: [
    choice('q-3-3-f1', 'Putar suara, lalu pilih tulisan yang tepat.', 'コーヒー', ['コヒー', 'コーヒ', 'コオヒイ'],
      'Kopi ditulis コーヒー: kedua vokal panjang ditandai ー.', 'Menyimak kata コーヒー', { audioExampleId: 'ex-3-3-chouon', ...HIDE }),
    choice('q-3-3-f2', 'Apa arti kata berikut?', 'ramen (mi kuah)', ['restoran', 'kari', 'kopi'],
      'ラーメン (raamen) adalah ramen.', 'Membaca kata ラーメン', { visualCue: { label: 'Baca kata', value: 'ラーメン' } }),
    build('q-3-3-f3', 'Susun kata katakana untuk "restoran".', ['レ', 'ス', 'ト', 'ラ', 'ン'], ['ソ', 'ル'],
      'Restoran ditulis レストラン (re-su-to-ra-n).', 'Menyusun kata レストラン', { visualCue: { label: 'Arti kata', value: 'Restoran' } }),
    pickKana('q-3-3-f4', 'Pilih katakana yang dibaca "n".', ['ソ', 'ン', 'シ', 'ツ'], 'ン',
      'ン dibaca "n"; goresan panjangnya naik dari kiri bawah. ソ dibaca "so".', 'Membedakan ン dan ソ'),
  ],
});

export const MODUL_03_PACK = mergeContentPacks([lesson31, lesson32, lesson33]);
