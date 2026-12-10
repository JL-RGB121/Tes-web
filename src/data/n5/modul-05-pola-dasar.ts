import { build, choice, defineLesson, dlg, ex, mergeContentPacks } from '../authoring';

const base = { levelId: 'jlpt-n5', moduleId: 'n5-mod-05-pola-dasar-partikel' };
const HIDE = { hideTranscriptDuringAttempt: true };

const lesson51 = defineLesson({
  ...base,
  id: 'n5-5-1-pola-kalimat-desu',
  order: 1,
  code: '5.1',
  title: 'Kalimat Positif です & Negatif じゃありません',
  minutes: 8,
  summary: 'Menyusun kalimat identitas A は B です dan bentuk negatifnya A は B じゃありません.',
  criteria: [
    'Mengubah kalimat です menjadi bentuk negatif sopan じゃありません.',
    'Menyusun kalimat perkenalan pekerjaan dan kebangsaan.',
    'Memilih partikel は untuk menandai topik kalimat.',
  ],
  why: 'Pola A は B です adalah kerangka kalimat paling dasar untuk memperkenalkan diri dan orang lain.',
  examples: [
    ex('ex-5-1-gakusei', 'わたしは がくせいです。', 'Watashi wa gakusei desu.', 'Saya pelajar/mahasiswa.', 'Pola A は B です berarti "A adalah B". Partikel は dibaca "wa".'),
    ex('ex-5-1-kaishain', 'アリさんは かいしゃいんです。', 'Ari-san wa kaishain desu.', 'Ari adalah karyawan perusahaan.', 'さん ditambahkan setelah nama orang lain sebagai sapaan hormat, tetapi tidak dipakai untuk nama sendiri.'),
    ex('ex-5-1-sensei-janai', 'わたしは せんせいじゃありません。', 'Watashi wa sensei ja arimasen.', 'Saya bukan guru.', 'じゃありません adalah bentuk negatif sopan dari です. Dalam tulisan formal juga muncul ではありません.'),
    ex('ex-5-1-indonesiajin', 'わたしは インドネシアじんです。', 'Watashi wa Indoneshiajin desu.', 'Saya orang Indonesia.', '〜じん setelah nama negara menyatakan kebangsaan.'),
  ],
  guided: [
    choice('q-5-1-g1', 'Pilih bentuk negatif sopan dari がくせいです.', 'がくせいじゃありません', ['がくせいですか', 'がくせいでした'],
      'Bentuk negatif sopan dari です adalah じゃありません.', 'Negatif じゃありません',
      { hint: 'Ganti です dengan bentuk "bukan" yang sopan.' }),
    build('q-5-1-g2', 'Susun kalimat: "Saya pelajar."', ['わたし', 'は', 'がくせい', 'です'], ['か'],
      'わたしは がくせいです = Saya pelajar.', 'Pola わたしは 〜です',
      { visualCue: { label: 'Terjemahan', value: 'Saya pelajar.' }, hint: 'Pola: わたし + は + [pekerjaan] + です.' }),
  ],
  final: [
    build('q-5-1-f1', 'Susun kalimat: "Saya bukan guru."', ['わたし', 'は', 'せんせい', 'じゃありません'], ['です', 'か'],
      'わたしは せんせいじゃありません. です tidak dipakai karena sudah diganti じゃありません.', 'Menyusun kalimat negatif',
      { visualCue: { label: 'Terjemahan', value: 'Saya bukan guru.' } }),
    choice('q-5-1-f2', 'Putar suara, lalu pilih arti kalimatnya.', 'Ari adalah karyawan perusahaan.', ['Ari adalah guru.', 'Ari bukan pelajar.', 'Saya karyawan perusahaan.'],
      'Kalimatnya: アリさんは かいしゃいんです (Ari adalah karyawan perusahaan).', 'Menyimak kalimat です', { audioExampleId: 'ex-5-1-kaishain', ...HIDE }),
    choice('q-5-1-f3', 'Apa arti kalimat berikut?', 'Saya orang Indonesia.', ['Saya pergi ke Indonesia.', 'Ini bahasa Indonesia.', 'Saya bukan orang Indonesia.'],
      '〜じん berarti orang dari negara tersebut; です menyatakan kalimat positif.', 'Kebangsaan 〜じん',
      { visualCue: { label: 'Kalimat', value: 'わたしは インドネシアじんです。' } }),
    choice('q-5-1-f4', 'Lengkapi kalimat: アリさん（　）がくせいです。', { label: 'は', sub: 'wa' }, [{ label: 'を', sub: 'o' }, { label: 'で', sub: 'de' }],
      'は menandai topik: "Mengenai Ari, (ia) pelajar." を menandai objek dan で menandai tempat kegiatan.', 'Partikel topik は'),
  ],
});

const lesson52 = defineLesson({
  ...base,
  id: 'n5-5-2-kalimat-tanya-ka',
  order: 2,
  code: '5.2',
  title: 'Pertanyaan Sopan dengan か & Kata Tanya',
  minutes: 8,
  summary: 'Membentuk pertanyaan dengan か, menjawab はい/いいえ, serta menanyakan benda (なん) dan orang (だれ).',
  criteria: [
    'Mengubah kalimat です menjadi pertanyaan dengan か.',
    'Memilih jawaban いいえ + じゃありません yang tepat.',
    'Memakai なん untuk benda dan だれ untuk orang.',
  ],
  why: 'Dalam ragam sopan, か di akhir kalimat berfungsi seperti tanda tanya.',
  examples: [
    dlg('ex-5-2-gakuseidesuka', [
      ['A', 'アリさんは がくせいですか。', 'Ari-san wa gakusei desu ka.', 'Apakah Ari pelajar?'],
      ['B', 'はい、がくせいです。', 'Hai, gakusei desu.', 'Ya, saya pelajar.'],
    ], 'Tambahkan か di akhir kalimat sopan untuk bertanya. Intonasi naik di akhir.'),
    dlg('ex-5-2-iie', [
      ['A', 'せんせいですか。', 'Sensei desu ka.', 'Apakah Anda guru?'],
      ['B', 'いいえ、せんせいじゃありません。', 'Iie, sensei ja arimasen.', 'Bukan, saya bukan guru.'],
    ], 'いいえ (tidak) diikuti bentuk negatif じゃありません.'),
    dlg('ex-5-2-nandesuka', [
      ['A', 'これは なんですか。', 'Kore wa nan desu ka.', 'Ini apa?'],
      ['B', 'ほんです。', 'Hon desu.', 'Buku.'],
    ], 'なん menanyakan benda. Jawaban singkat cukup [benda] です.'),
    dlg('ex-5-2-dare', [
      ['A', 'あのひとは だれですか。', 'Ano hito wa dare desu ka.', 'Orang itu siapa?'],
      ['B', 'たなかさんです。', 'Tanaka-san desu.', 'Itu Tanaka.'],
    ], 'だれ menanyakan orang. あのひと = orang itu (jauh dari kedua pembicara).'),
  ],
  guided: [
    choice('q-5-2-g1', 'Bagaimana mengubah せんせいです menjadi pertanyaan sopan?', 'せんせいですか', ['かせんせいです', 'せんせいじゃありません'],
      'Cukup tambahkan か di akhir: せんせいですか。', 'Pertanyaan dengan か',
      { hint: 'Tambahkan satu huruf di akhir kalimat.' }),
    build('q-5-2-g2', 'Susun pertanyaan: "Ini apa?"', ['これ', 'は', 'なん', 'ですか'], ['だれ'],
      'これは なんですか = Ini apa?', 'Kata tanya なん',
      { visualCue: { label: 'Terjemahan', value: 'Ini apa?' }, hint: 'Gunakan なん untuk benda, bukan だれ.' }),
  ],
  final: [
    choice('q-5-2-f1', 'Putar percakapan, lalu pilih isi yang tepat.', 'Menanyakan siapa orang itu; jawabannya Tanaka.',
      ['Menanyakan benda apa itu; jawabannya buku.', 'Menanyakan apakah Tanaka guru; jawabannya bukan.', 'Menanyakan jam; jawabannya pukul sembilan.'],
      'A bertanya あのひとは だれですか (orang itu siapa?), B menjawab たなかさんです.', 'Menyimak pertanyaan だれ', { audioExampleId: 'ex-5-2-dare', ...HIDE }),
    choice('q-5-2-f2', 'Ditanya がくせいですか。 Anda bukan pelajar. Jawaban yang tepat adalah…', 'いいえ、がくせいじゃありません。',
      ['はい、がくせいじゃありません。', 'いいえ、がくせいです。'],
      'Jawaban "tidak" memakai いいえ diikuti bentuk negatif じゃありません.', 'Menjawab いいえ'),
    build('q-5-2-f3', 'Susun pertanyaan: "Orang itu siapa?"', ['あのひと', 'は', 'だれ', 'ですか'], ['なん', 'を'],
      'あのひとは だれですか = Orang itu siapa?', 'Kata tanya だれ', { visualCue: { label: 'Terjemahan', value: 'Orang itu siapa?' } }),
    choice('q-5-2-f4', 'Kata tanya apa yang dipakai untuk menanyakan benda?', 'なん', ['だれ', 'いくら'],
      'なん = apa (benda). だれ = siapa, いくら = berapa harganya.', 'Memilih kata tanya'),
  ],
});

const lesson53 = defineLesson({
  ...base,
  id: 'n5-5-3-partikel-wa-no-mo',
  order: 3,
  code: '5.3',
  title: 'Partikel は, の, も & Kata Tunjuk これ・それ・あれ',
  minutes: 9,
  summary: 'Memakai の untuk kepemilikan, も untuk "juga", dan memilih これ/それ/あれ sesuai jarak benda.',
  criteria: [
    'Memilih これ, それ, atau あれ sesuai posisi benda.',
    'Menyusun frasa kepemilikan [pemilik] の [benda].',
    'Mengganti は dengan も untuk menyatakan "juga".',
  ],
  why: 'Pola ini dipakai setiap kali menanyakan atau menjelaskan barang milik siapa.',
  examples: [
    ex('ex-5-3-watashinohon', 'これは わたしの ほんです。', 'Kore wa watashi no hon desu.', 'Ini buku saya.', 'の menghubungkan pemilik dan benda: わたしの ほん = buku saya. Urutannya kebalikan bahasa Indonesia.'),
    ex('ex-5-3-sore', 'それは アリさんの かさです。', 'Sore wa Ari-san no kasa desu.', 'Itu payung Ari.', 'それ = benda yang dekat dengan lawan bicara.'),
    ex('ex-5-3-are', 'あれは がっこうです。', 'Are wa gakkou desu.', 'Itu (yang di sana) sekolah.', 'あれ = benda yang jauh dari pembicara maupun lawan bicara.'),
    ex('ex-5-3-mo', 'わたしも がくせいです。', 'Watashi mo gakusei desu.', 'Saya juga pelajar.', 'も (juga) menggantikan は jika informasinya sama dengan kalimat sebelumnya.'),
  ],
  guided: [
    choice('q-5-3-g1', 'Anda memegang buku di tangan sendiri. Kata tunjuk yang tepat adalah…', 'これ', ['それ', 'あれ'],
      'これ dipakai untuk benda yang dekat dengan pembicara.', 'Kata tunjuk これ',
      { hint: 'Benda dekat pembicara memakai awalan こ-.' }),
    build('q-5-3-g2', 'Susun kalimat: "Ini buku saya."', ['これ', 'は', 'わたし', 'の', 'ほん', 'です'], ['も'],
      'これは わたしの ほんです = Ini buku saya.', 'Kepemilikan dengan の',
      { visualCue: { label: 'Terjemahan', value: 'Ini buku saya.' }, hint: 'Pemilik + の + benda: わたし の ほん.' }),
  ],
  final: [
    choice('q-5-3-f1', 'Lawan bicara memegang payung. Anda menanyakan payung itu dengan kata…', 'それ', ['これ', 'あれ'],
      'それ dipakai untuk benda yang dekat dengan lawan bicara.', 'Kata tunjuk それ'),
    build('q-5-3-f2', 'Susun kalimat: "Saya juga pelajar."', ['わたし', 'も', 'がくせい', 'です'], ['は', 'の'],
      'も menggantikan は untuk makna "juga": わたしも がくせいです.', 'Partikel も (juga)', { visualCue: { label: 'Terjemahan', value: 'Saya juga pelajar.' } }),
    choice('q-5-3-f3', 'Putar suara, lalu pilih arti kalimatnya.', 'Ini buku saya.', ['Itu buku Ari.', 'Saya juga punya buku.', 'Buku itu bukan milik saya.'],
      'Kalimatnya: これは わたしの ほんです (Ini buku saya).', 'Menyimak kalimat kepemilikan', { audioExampleId: 'ex-5-3-watashinohon', ...HIDE }),
    choice('q-5-3-f4', 'Lengkapi frasa "payung Ari": アリさん（　）かさ', { label: 'の', sub: 'no' }, [{ label: 'は', sub: 'wa' }, { label: 'も', sub: 'mo' }],
      'Kepemilikan memakai の: アリさんの かさ.', 'Partikel kepemilikan の'),
  ],
});

export const MODUL_05_PACK = mergeContentPacks([lesson51, lesson52, lesson53]);
