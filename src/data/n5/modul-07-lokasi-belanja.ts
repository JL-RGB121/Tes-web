import { build, choice, defineLesson, dlg, ex, mergeContentPacks } from '../authoring';

const base = { levelId: 'jlpt-n5', moduleId: 'n5-mod-07-lokasi-belanja-percakapan' };
const HIDE = { hideTranscriptDuringAttempt: true };

const lesson71 = defineLesson({
  ...base,
  id: 'n5-7-1-lokasi-dan-posisi',
  order: 1,
  code: '7.1',
  title: 'Kosakata Lokasi & Posisi (うえ・した・なか・まえ)',
  minutes: 7,
  summary: 'Menyatakan posisi dengan pola [benda] の [posisi]: atas, bawah, dalam, depan, belakang, sebelah.',
  criteria: [
    'Mengartikan うえ, した, なか, まえ, うしろ, dan となり.',
    'Menyusun frasa posisi dengan urutan [benda] の [posisi].',
    'Menangkap posisi benda dari audio.',
  ],
  why: 'Kata posisi dipakai saat mencari barang atau menanyakan arah.',
  examples: [
    ex('ex-7-1-ue', 'つくえの うえ', 'tsukue no ue', 'di atas meja', 'Pola [benda] の [posisi]. Urutannya kebalikan bahasa Indonesia.'),
    ex('ex-7-1-shita', 'いすの した', 'isu no shita', 'di bawah kursi', 'した = bawah.'),
    ex('ex-7-1-naka', 'かばんの なか', 'kaban no naka', 'di dalam tas', 'なか = dalam.'),
    ex('ex-7-1-mae-ushiro', 'えきの まえ・えきの うしろ', 'eki no mae, eki no ushiro', 'di depan stasiun, di belakang stasiun', 'まえ = depan, うしろ = belakang.'),
    ex('ex-7-1-tonari', 'ぎんこうの となり', 'ginkou no tonari', 'di sebelah bank', 'となり = bersebelahan langsung.'),
  ],
  guided: [
    choice('q-7-1-g1', 'Apa arti うえ?', 'atas', ['bawah', 'dalam', 'sebelah'],
      'うえ = atas. つくえの うえ = di atas meja.', 'Kata posisi うえ', { hint: 'Ingat contoh つくえの うえ.' }),
    build('q-7-1-g2', 'Susun frasa: "di atas meja"', ['つくえ', 'の', 'うえ'], ['した'],
      'つくえの うえ = di atas meja.', 'Pola [benda] の [posisi]',
      { visualCue: { label: 'Terjemahan', value: 'di atas meja' }, hint: '[benda] + の + [posisi].' }),
  ],
  final: [
    choice('q-7-1-f1', 'Putar suara, lalu pilih artinya.', 'di dalam tas', ['di bawah tas', 'di atas tas', 'di sebelah tas'],
      'Frasa yang diputar: かばんの なか (di dalam tas).', 'Menyimak posisi なか', { audioExampleId: 'ex-7-1-naka', ...HIDE }),
    choice('q-7-1-f2', 'Pilih frasa untuk "di depan stasiun".', 'えきの まえ', ['えきの うしろ', 'まえの えき'],
      'Benda dulu, lalu posisi: えきの まえ.', 'Posisi まえ'),
    build('q-7-1-f3', 'Susun frasa: "di bawah kursi"', ['いす', 'の', 'した'], ['うえ', 'に'],
      'いすの した = di bawah kursi.', 'Menyusun frasa posisi', { visualCue: { label: 'Terjemahan', value: 'di bawah kursi' } }),
    choice('q-7-1-f4', 'Apa arti ぎんこうの となり?', 'di sebelah bank', ['di depan bank', 'di dalam bank'],
      'となり = sebelah. ぎんこう = bank.', 'Posisi となり', { visualCue: { label: 'Frasa', value: 'ぎんこうの となり' } }),
  ],
});

const lesson72 = defineLesson({
  ...base,
  id: 'n5-7-2-arimasu-dan-imasu',
  order: 2,
  code: '7.2',
  title: 'Keberadaan Benda (あります) dan Orang (います)',
  minutes: 8,
  summary: 'Memilih あります (benda mati/tumbuhan) atau います (orang/hewan) dalam pola [tempat] に [benda] が あります.',
  criteria: [
    'Memilih あります untuk benda dan tumbuhan, います untuk orang dan hewan.',
    'Menyusun kalimat keberadaan lengkap dengan に dan が.',
    'Memahami kalimat keberadaan dari audio.',
  ],
  why: 'Bahasa Jepang memakai kata kerja berbeda untuk keberadaan benda mati dan makhluk hidup.',
  examples: [
    ex('ex-7-2-hon', 'つくえの うえに ほんが あります。', 'Tsukue no ue ni hon ga arimasu.', 'Ada buku di atas meja.', 'あります untuk benda mati dan tumbuhan. Pola: [tempat] に [benda] が あります.'),
    ex('ex-7-2-neko', 'いすの したに ねこが います。', 'Isu no shita ni neko ga imasu.', 'Ada kucing di bawah kursi.', 'います untuk makhluk hidup yang bergerak: orang dan hewan.'),
    ex('ex-7-2-sensei', 'きょうしつに せんせいが います。', 'Kyoushitsu ni sensei ga imasu.', 'Ada guru di ruang kelas.', 'きょうしつ = ruang kelas.'),
    ex('ex-7-2-ki', 'こうえんに きが あります。', 'Kouen ni ki ga arimasu.', 'Ada pohon di taman.', 'Pohon termasuk tumbuhan, jadi memakai あります.'),
  ],
  guided: [
    choice('q-7-2-g1', 'Lengkapi: いすの したに ねこが（　）。', 'います', ['あります'],
      'Kucing adalah makhluk hidup yang bergerak, jadi memakai います.', 'います untuk hewan', { hint: 'Kucing adalah makhluk hidup yang bergerak.' }),
    build('q-7-2-g2', 'Susun kalimat: "Ada buku di atas meja."', ['つくえ', 'の', 'うえ', 'に', 'ほん', 'が', 'あります'], ['います'],
      'つくえの うえに ほんが あります. Buku adalah benda mati.', 'Pola [tempat] に [benda] が あります',
      { visualCue: { label: 'Terjemahan', value: 'Ada buku di atas meja.' }, hint: '[tempat] に [benda] が あります.' }),
  ],
  final: [
    choice('q-7-2-f1', 'Lengkapi: かばんの なかに さいふが（　）。 (さいふ = dompet)', 'あります', ['います'],
      'Dompet adalah benda mati, jadi memakai あります.', 'あります untuk benda'),
    choice('q-7-2-f2', 'Lengkapi: きょうしつに がくせいが（　）。', 'います', ['あります'],
      'Pelajar adalah orang, jadi memakai います.', 'います untuk orang'),
    choice('q-7-2-f3', 'Putar suara, lalu pilih arti kalimatnya.', 'Ada kucing di bawah kursi.', ['Ada kucing di atas kursi.', 'Ada anjing di bawah meja.', 'Ada kursi di dalam kamar.'],
      'Kalimatnya: いすの したに ねこが います.', 'Menyimak kalimat keberadaan', { audioExampleId: 'ex-7-2-neko', ...HIDE }),
    build('q-7-2-f4', 'Susun kalimat: "Ada anjing di kamar."', ['へや', 'に', 'いぬ', 'が', 'います'], ['あります', 'を'],
      'へやに いぬが います. Anjing adalah hewan, jadi います.', 'Menyusun kalimat います', { visualCue: { label: 'Terjemahan', value: 'Ada anjing di kamar.' } }),
  ],
});

const lesson73 = defineLesson({
  ...base,
  id: 'n5-7-3-percakapan-belanja',
  order: 3,
  code: '7.3',
  title: 'Percakapan Pendek Memesan & Membeli di Toko',
  minutes: 9,
  summary: 'Memakai bilangan ひとつ〜いつつ dan pola [barang] を [jumlah] ください, serta memahami dialog kasir.',
  criteria: [
    'Mengartikan bilangan ひとつ sampai いつつ.',
    'Menangkap jumlah barang dan total harga dari dialog toko.',
    'Menyusun permintaan sopan dengan ください.',
  ],
  why: 'Pelajaran ini menggabungkan angka, harga, dan tata krama belanja dalam satu percakapan utuh.',
  examples: [
    ex('ex-7-3-counters', 'ひとつ・ふたつ・みっつ・よっつ・いつつ', 'hitotsu, futatsu, mittsu, yottsu, itsutsu', '1 buah, 2 buah, 3 buah, 4 buah, 5 buah', 'Bilangan umum 〜つ dipakai untuk barang tanpa satuan khusus, misalnya buah atau roti.'),
    ex('ex-7-3-kudasai', 'この りんごを ふたつ ください。', 'Kono ringo o futatsu kudasai.', 'Tolong beri saya dua apel ini.', '[barang] を [jumlah] ください = meminta barang dengan sopan.'),
    dlg('ex-7-3-dialog', [
      ['Kasir', 'いらっしゃいませ。', 'Irasshaimase.', 'Selamat datang.'],
      ['Pembeli', 'りんごを みっつ ください。', 'Ringo o mittsu kudasai.', 'Tolong apelnya tiga.'],
      ['Kasir', 'はい、さんびゃくえんです。', 'Hai, sanbyaku en desu.', 'Baik, 300 yen.'],
    ], 'いらっしゃいませ diucapkan staf toko saat pembeli datang; pembeli tidak perlu membalas dengan kalimat yang sama.'),
    ex('ex-7-3-arigatou', 'ありがとうございます。', 'Arigatou gozaimasu.', 'Terima kasih (sopan).', 'Diucapkan pembeli maupun kasir di akhir transaksi.'),
  ],
  guided: [
    choice('q-7-3-g1', 'Apa arti ふたつ?', '2 buah', ['1 buah', '3 buah', '4 buah'],
      'ふたつ = 2 buah.', 'Bilangan ふたつ', { hint: 'Urutan: ひとつ, ふたつ, みっつ.' }),
    build('q-7-3-g2', 'Susun kalimat: "Tolong beri saya dua apel."', ['りんご', 'を', 'ふたつ', 'ください'], ['みっつ'],
      'りんごを ふたつ ください.', 'Pola 〜を ください',
      { visualCue: { label: 'Terjemahan', value: 'Tolong beri saya dua apel.' }, hint: '[barang] を [jumlah] ください.' }),
  ],
  final: [
    choice('q-7-3-f1', 'Putar percakapan. Berapa apel yang dibeli pembeli?', '3 buah', ['1 buah', '2 buah', '5 buah'],
      'Pembeli berkata りんごを みっつ ください (tiga apel).', 'Menyimak jumlah みっつ', { audioExampleId: 'ex-7-3-dialog', ...HIDE }),
    choice('q-7-3-f2', 'Putar percakapan yang sama. Berapa total harga yang disebut kasir?', '¥300', ['¥100', '¥600', '¥3.000'],
      'Kasir berkata さんびゃくえんです (300 yen).', 'Menyimak harga dalam dialog', { audioExampleId: 'ex-7-3-dialog', ...HIDE }),
    choice('q-7-3-f3', 'Staf toko berkata いらっしゃいませ。 Artinya…', 'Selamat datang.', ['Terima kasih.', 'Permisi, berapa harganya?', 'Sampai jumpa.'],
      'いらっしゃいませ adalah sapaan staf toko kepada pembeli yang datang.', 'Ungkapan いらっしゃいませ'),
    build('q-7-3-f4', 'Susun kalimat: "Tolong beri saya satu jeruk." (みかん = jeruk)', ['みかん', 'を', 'ひとつ', 'ください'], ['が', 'ふたつ'],
      'みかんを ひとつ ください.', 'Menyusun permintaan ください', { visualCue: { label: 'Terjemahan', value: 'Tolong beri saya satu jeruk.' } }),
  ],
});

export const MODUL_07_PACK = mergeContentPacks([lesson71, lesson72, lesson73]);
