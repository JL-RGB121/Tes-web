import { build, choice, defineLesson, dlg, ex, mergeContentPacks } from '../authoring';

const base = { levelId: 'jlpt-n5', moduleId: 'n5-mod-08-bacaan-menyimak-kanji' };
const HIDE = { hideTranscriptDuringAttempt: true };

const lesson81 = defineLesson({
  ...base,
  id: 'n5-8-1-kanji-kosakata-dasar',
  order: 1,
  code: '8.1',
  title: 'Kanji Bertahap lewat Kosakata: 一〜五・時・円・曜日',
  minutes: 9,
  summary: 'Membaca kanji angka, jam (時), yen (円), dan singkatan hari di kalender melalui kosakata yang sudah dikenal.',
  criteria: [
    'Membaca 七時 dan 九時 dengan bacaan khusus jam.',
    'Membaca label harga seperti 三百円.',
    'Mengenali singkatan hari 月・火・水・木・金・土・日 pada kalender.',
  ],
  why: 'Kanji lebih mudah diingat bila dipelajari lewat kata yang sudah Anda kuasai bunyinya.',
  examples: [
    ex('ex-8-1-numbers', '一・二・三・四・五', 'ichi, ni, san, yon, go', '1, 2, 3, 4, 5', 'Kanji 一, 二, 三 mudah diingat dari jumlah garisnya. Bacaannya sama dengan angka di pelajaran 4.2.', { kanaReading: 'いち・に・さん・よん・ご' }),
    ex('ex-8-1-shichiji', '七時', 'shichiji', 'pukul tujuh', '時 berarti jam/waktu. Bacaan khusus tetap berlaku: 四時 (よじ), 七時 (しちじ), 九時 (くじ).', { kanaReading: 'しちじ' }),
    ex('ex-8-1-sanbyakuen', '三百円', 'sanbyaku en', '300 yen', '百 = ratus, 円 = yen. Perubahan bunyi さんびゃく tetap terjadi saat ditulis dengan kanji.', { kanaReading: 'さんびゃくえん' }),
    ex('ex-8-1-youbi', '月・火・水・木・金・土・日', 'getsu, ka, sui, moku, kin, do, nichi', 'Senin, Selasa, Rabu, Kamis, Jumat, Sabtu, Minggu', 'Kalender dan jadwal sering hanya menulis satu kanji per hari, misalnya 金 untuk きんようび (Jumat).', { kanaReading: 'げつ・か・すい・もく・きん・ど・にち' }),
  ],
  guided: [
    choice('q-8-1-g1', 'Bagaimana cara membaca 七時?', 'しちじ', ['ななじ', 'なのじ'],
      '七時 dibaca しちじ, sama seperti pelajaran 4.3.', 'Membaca 七時', { hint: 'Pukul 7 memakai bacaan khusus yang sudah dipelajari di 4.3.' }),
    choice('q-8-1-g2', 'Apa arti kanji 円 pada label harga?', 'yen (mata uang)', ['jam', 'hari', 'ratus'],
      '円 = yen. 三百円 = 300 yen.', 'Arti kanji 円', { hint: 'Lihat contoh 三百円 = 300 yen.' }),
  ],
  final: [
    choice('q-8-1-f1', 'Bagaimana cara membaca 三百円?', 'さんびゃくえん', ['さんひゃくえん', 'みっつひゃくえん'],
      '300 dibaca さんびゃく (perubahan bunyi), lalu 円 = えん.', 'Membaca 三百円', { visualCue: { label: 'Label harga', value: '三百円' } }),
    choice('q-8-1-f2', 'Bagaimana cara membaca 九時?', 'くじ', ['きゅうじ', 'くうじ'],
      'Pukul sembilan dibaca くじ.', 'Membaca 九時', { visualCue: { label: 'Jam', value: '九時' } }),
    build('q-8-1-f3', 'Susun tulisan kanji untuk "pukul empat".', ['四', '時'], ['円', '日'],
      'Pukul empat ditulis 四時 dan dibaca よじ.', 'Menulis 四時', { visualCue: { label: 'Arti', value: 'Pukul empat' } }),
    choice('q-8-1-f4', 'Di kalender tertulis 金. Hari apakah itu?', 'Jumat', ['Senin', 'Kamis', 'Minggu'],
      '金 = きんようび (Jumat). 月 = Senin, 木 = Kamis, 日 = Minggu.', 'Singkatan hari 金', { visualCue: { label: 'Kalender', value: '金' } }),
  ],
});

const MEMO = 'ディナさんへ\nあした くじに としょかんに いきます。\nとしょかんは えきの となりに あります。\nアリ';
const SCHEDULE = 'げつようび：にほんごの クラス（しちじ）\nすいようび：テニス\nきんようび：アルバイト';
const DIARY = 'きのう デパートに いきました。\nくろい かばんを かいました。\nさんぜんえんでした。';

const lesson82 = defineLesson({
  ...base,
  id: 'n5-8-2-bacaan-pendek-harian',
  order: 2,
  code: '8.2',
  title: 'Bacaan Pendek: Memo, Jadwal, & Catatan Harian',
  minutes: 9,
  summary: 'Menemukan informasi inti (kapan, di mana, apa, berapa) dari bacaan 3–4 baris.',
  criteria: [
    'Menemukan jam dan tempat dari memo pendek.',
    'Membaca jadwal mingguan dan menemukan hari kegiatan.',
    'Menjawab pertanyaan isi catatan harian tanpa terjemahan kata per kata.',
  ],
  why: 'Bagian membaca JLPT N5 berisi memo, jadwal, dan catatan pendek seperti ini.',
  examples: [
    ex('ex-8-2-memo', MEMO, 'Dina-san e. Ashita kuji ni toshokan ni ikimasu. Toshokan wa eki no tonari ni arimasu. Ari',
      'Untuk Dina: Besok (saya) pergi ke perpustakaan pukul sembilan. Perpustakaan ada di sebelah stasiun. — Ari',
      'Cari tiga informasi inti: kapan (くじ), ke mana (としょかん), dan letaknya (えきの となり).'),
    ex('ex-8-2-schedule', SCHEDULE, 'Getsuyoubi: nihongo no kurasu (shichiji) / Suiyoubi: tenisu / Kin\'youbi: arubaito',
      'Senin: kelas bahasa Jepang (pukul 7) / Rabu: tenis / Jumat: kerja paruh waktu',
      'Titik dua (：) memisahkan hari dan kegiatan. アルバイト = kerja paruh waktu.'),
    ex('ex-8-2-diary', DIARY, 'Kinou depaato ni ikimashita. Kuroi kaban o kaimashita. Sanzen en deshita.',
      'Kemarin saya pergi ke department store. Saya membeli tas hitam. Harganya 3.000 yen.',
      'デパート = department store, くろい = hitam, かいました = membeli (lampau), でした = lampau dari です.'),
  ],
  guided: [
    choice('q-8-2-g1', 'Baca memo dari Ari. Pukul berapa Ari pergi ke perpustakaan besok?', '09.00', ['07.00', '04.00', '10.00'],
      'Memo menulis くじに (pukul sembilan).', 'Mencari jam di memo',
      { visualCue: { label: 'Memo', value: MEMO }, hint: 'Cari kata yang diakhiri じ (jam).' }),
    choice('q-8-2-g2', 'Baca jadwal. Hari apa kelas bahasa Jepang?', 'Senin', ['Rabu', 'Jumat', 'Minggu'],
      'にほんごの クラス ada di baris げつようび (Senin).', 'Membaca jadwal',
      { visualCue: { label: 'Jadwal', value: SCHEDULE }, hint: 'Cari にほんごの クラス, lalu lihat hari di sebelah kirinya.' }),
  ],
  final: [
    choice('q-8-2-f1', 'Baca catatan harian. Ke mana penulis pergi?', 'Ke department store', ['Ke perpustakaan', 'Ke stasiun', 'Ke sekolah'],
      'デパートに いきました = pergi ke department store.', 'Membaca tempat tujuan', { visualCue: { label: 'Catatan harian', value: DIARY } }),
    choice('q-8-2-f2', 'Apa yang dibeli penulis?', 'Tas hitam', ['Tas merah', 'Sepatu hitam', 'Payung hitam'],
      'くろい かばんを かいました = membeli tas hitam.', 'Membaca barang yang dibeli', { visualCue: { label: 'Catatan harian', value: DIARY } }),
    choice('q-8-2-f3', 'Berapa harga barang itu?', '¥3.000', ['¥300', '¥600', '¥30.000'],
      'さんぜんえんでした = harganya 3.000 yen.', 'Membaca harga', { visualCue: { label: 'Catatan harian', value: DIARY } }),
    choice('q-8-2-f4', 'Kapan penulis pergi berbelanja?', 'Kemarin', ['Hari ini', 'Besok', 'Minggu depan'],
      'きのう = kemarin; kata kerjanya juga berbentuk lampau (〜ました).', 'Membaca keterangan waktu', { visualCue: { label: 'Catatan harian', value: DIARY } }),
  ],
});

const lesson83 = defineLesson({
  ...base,
  id: 'n5-8-3-menyimak-terpadu-n5',
  order: 3,
  code: '8.3',
  title: 'Latihan Menyimak Terpadu Situasi Sehari-hari',
  minutes: 10,
  summary: 'Menangkap detail jam, harga, hari, dan lokasi dari percakapan pendek tanpa transkrip.',
  criteria: [
    'Menangkap harga dan pesanan dari percakapan di kafe.',
    'Menangkap nama hari dan lokasi dari percakapan pendek.',
    'Menjawab soal menyimak tanpa melihat transkrip.',
  ],
  why: 'Latihan ini menguji kesiapan telinga dan kosakata N5 secara menyeluruh.',
  examples: [
    dlg('ex-8-3-station', [
      ['Penumpang', 'すみません、つぎの でんしゃは なんじですか。', 'Sumimasen, tsugi no densha wa nanji desu ka.', 'Permisi, kereta berikutnya jam berapa?'],
      ['Petugas', 'くじです。', 'Kuji desu.', 'Pukul sembilan.'],
    ], 'つぎの でんしゃ = kereta berikutnya.'),
    dlg('ex-8-3-cafe', [
      ['Staf', 'いらっしゃいませ。', 'Irasshaimase.', 'Selamat datang.'],
      ['Pembeli', 'コーヒーを ひとつ ください。', 'Koohii o hitotsu kudasai.', 'Tolong kopinya satu.'],
      ['Staf', 'よんひゃくえんです。', 'Yonhyaku en desu.', '400 yen.'],
    ], '400 dibaca よんひゃく, tanpa perubahan bunyi.'),
    dlg('ex-8-3-class', [
      ['Guru', 'きょうは なんようびですか。', 'Kyou wa nan\'youbi desu ka.', 'Hari ini hari apa?'],
      ['Murid', 'すいようびです。', 'Suiyoubi desu.', 'Hari Rabu.'],
    ], 'Jawaban singkat cukup [hari] です.'),
    dlg('ex-8-3-toilet', [
      ['Tamu', 'すみません、トイレは どこですか。', 'Sumimasen, toire wa doko desu ka.', 'Permisi, toilet di mana?'],
      ['Staf', 'エレベーターの となりです。', 'Erebeetaa no tonari desu.', 'Di sebelah lift.'],
    ], 'どこ menanyakan tempat. エレベーター = lift.'),
    dlg('ex-8-3-shirt', [
      ['Pembeli', 'この Tシャツは いくらですか。', 'Kono T-shatsu wa ikura desu ka.', 'Kaus ini berapa?'],
      ['Kasir', 'にせんえんです。', 'Nisen en desu.', '2.000 yen.'],
    ], 'にせん = 2.000 (tanpa perubahan bunyi).'),
  ],
  guided: [
    choice('q-8-3-g1', 'Putar percakapan di stasiun. Pukul berapa kereta berikutnya?', '09.00', ['07.00', '04.00', '10.00'],
      'Petugas menjawab くじです (pukul sembilan).', 'Menyimak jam di stasiun',
      { audioExampleId: 'ex-8-3-station', hint: 'Dengarkan kata yang berakhiran じ pada jawaban petugas.' }),
    choice('q-8-3-g2', 'Putar percakapan di kafe. Apa yang dipesan pembeli?', 'Satu kopi', ['Dua kopi', 'Satu teh', 'Satu roti'],
      'Pembeli berkata コーヒーを ひとつ ください.', 'Menyimak pesanan',
      { audioExampleId: 'ex-8-3-cafe', hint: 'Cari kata sebelum を, lalu jumlah sebelum ください.' }),
  ],
  final: [
    choice('q-8-3-f1', 'Putar percakapan di kafe. Berapa harga yang disebut staf?', '¥400', ['¥300', '¥600', '¥4.000'],
      'Staf berkata よんひゃくえんです (400 yen).', 'Menyimak harga ¥400', { audioExampleId: 'ex-8-3-cafe', ...HIDE }),
    choice('q-8-3-f2', 'Putar percakapan di kelas. Hari apa sekarang?', 'Rabu', ['Senin', 'Selasa', 'Jumat'],
      'Murid menjawab すいようびです (hari Rabu).', 'Menyimak nama hari', { audioExampleId: 'ex-8-3-class', ...HIDE }),
    choice('q-8-3-f3', 'Putar percakapan. Di mana toiletnya?', 'Di sebelah lift', ['Di depan lift', 'Di belakang stasiun', 'Di dalam kelas'],
      'Staf menjawab エレベーターの となりです (di sebelah lift).', 'Menyimak lokasi', { audioExampleId: 'ex-8-3-toilet', ...HIDE }),
    choice('q-8-3-f4', 'Putar percakapan di toko. Berapa harga kaus itu?', '¥2.000', ['¥200', '¥1.000', '¥3.000'],
      'Kasir menjawab にせんえんです (2.000 yen).', 'Menyimak harga ¥2.000', { audioExampleId: 'ex-8-3-shirt', ...HIDE }),
  ],
});

export const MODUL_08_PACK = mergeContentPacks([lesson81, lesson82, lesson83]);
