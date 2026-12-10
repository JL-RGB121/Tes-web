import { build, choice, defineLesson, ex, mergeContentPacks } from '../authoring';

const base = { levelId: 'jlpt-n5', moduleId: 'n5-mod-06-kegiatan-kata-kerja-sifat' };
const HIDE = { hideTranscriptDuringAttempt: true };

const lesson61 = defineLesson({
  ...base,
  id: 'n5-6-1-kata-kerja-masu',
  order: 1,
  code: '6.1',
  title: 'Kegiatan Harian Bentuk Sopan 〜ます & Partikel を・に・で',
  minutes: 9,
  summary: 'Menyebutkan kegiatan harian dengan 〜ます dan memilih partikel を (objek), に (tujuan/waktu), で (tempat kegiatan).',
  criteria: [
    'Memilih を untuk objek, に untuk tujuan atau jam, dan で untuk tempat kegiatan.',
    'Memahami kalimat kegiatan sederhana dari audio.',
    'Menyusun kalimat rutinitas seperti "bangun pukul tujuh".',
  ],
  why: 'Dengan tiga partikel ini Anda bisa menceritakan sebagian besar kegiatan sehari-hari.',
  examples: [
    ex('ex-6-1-tabemasu', 'ごはんを たべます。', 'Gohan o tabemasu.', 'Saya makan nasi.', 'を (dibaca "o") menandai objek. Kata kerja sopan berakhiran 〜ます.'),
    ex('ex-6-1-nomimasu', 'コーヒーを のみます。', 'Koohii o nomimasu.', 'Saya minum kopi.', 'のみます = minum.'),
    ex('ex-6-1-ikimasu', 'がっこうに いきます。', 'Gakkou ni ikimasu.', 'Saya pergi ke sekolah.', 'に menandai tujuan perpindahan (pergi ke …).'),
    ex('ex-6-1-benkyou', 'としょかんで べんきょうします。', 'Toshokan de benkyou shimasu.', 'Saya belajar di perpustakaan.', 'で menandai tempat kegiatan berlangsung.'),
    ex('ex-6-1-okimasu', 'しちじに おきます。', 'Shichiji ni okimasu.', 'Saya bangun pukul tujuh.', 'に juga menandai waktu yang memakai angka, seperti jam.'),
  ],
  guided: [
    choice('q-6-1-g1', 'Lengkapi: ごはん（　）たべます。', 'を', ['に', 'で'],
      'Nasi adalah objek yang dimakan, jadi memakai を.', 'Partikel objek を', { hint: 'Nasi adalah benda yang dimakan (objek).' }),
    build('q-6-1-g2', 'Susun kalimat: "Saya pergi ke sekolah."', ['がっこう', 'に', 'いきます'], ['を'],
      'がっこうに いきます: に menandai tujuan.', 'Partikel tujuan に',
      { visualCue: { label: 'Terjemahan', value: 'Saya pergi ke sekolah.' }, hint: 'Tempat tujuan + に + いきます.' }),
  ],
  final: [
    choice('q-6-1-f1', 'Lengkapi: としょかん（　）べんきょうします。', 'で', ['を', 'に'],
      'Belajar adalah kegiatan yang berlangsung di perpustakaan, jadi memakai で.', 'Partikel tempat kegiatan で'),
    choice('q-6-1-f2', 'Putar suara, lalu pilih arti kalimatnya.', 'Saya minum kopi.', ['Saya makan nasi.', 'Saya membeli kopi.', 'Saya pergi ke kafe.'],
      'Kalimatnya: コーヒーを のみます (Saya minum kopi).', 'Menyimak kalimat 〜ます', { audioExampleId: 'ex-6-1-nomimasu', ...HIDE }),
    build('q-6-1-f3', 'Susun kalimat: "Saya bangun pukul tujuh."', ['しちじ', 'に', 'おきます'], ['で', 'ななじ'],
      'しちじに おきます. Pukul tujuh dibaca しちじ, dan jam memakai に.', 'Waktu dengan に', { visualCue: { label: 'Terjemahan', value: 'Saya bangun pukul tujuh.' } }),
    choice('q-6-1-f4', 'Apa arti いきます?', 'pergi', ['makan', 'minum', 'bangun'],
      'いきます = pergi. たべます = makan, のみます = minum, おきます = bangun.', 'Kosakata いきます'),
  ],
});

const lesson62 = defineLesson({
  ...base,
  id: 'n5-6-2-negatif-dan-lampau',
  order: 2,
  code: '6.2',
  title: 'Bentuk Negatif 〜ません & Lampau 〜ました',
  minutes: 8,
  summary: 'Mengubah kata kerja sopan ke bentuk negatif 〜ません, lampau 〜ました, dan lampau negatif 〜ませんでした.',
  criteria: [
    'Memilih 〜ました atau 〜ませんでした sesuai keterangan きのう (kemarin).',
    'Memahami kalimat lampau dari audio.',
    'Menyusun kalimat negatif untuk rencana besok.',
  ],
  why: 'Bahasa Jepang menandai waktu lampau dan negatif langsung pada akhiran kata kerja.',
  examples: [
    ex('ex-6-2-tabemasen', 'あさごはんを たべません。', 'Asagohan o tabemasen.', 'Saya tidak makan sarapan.', 'Negatif sopan: ganti 〜ます menjadi 〜ません.'),
    ex('ex-6-2-mimashita', 'きのう テレビを みました。', 'Kinou terebi o mimashita.', 'Kemarin saya menonton TV.', 'Lampau sopan: 〜ます → 〜ました. きのう = kemarin.'),
    ex('ex-6-2-ikimasendeshita', 'きのう がっこうに いきませんでした。', 'Kinou gakkou ni ikimasen deshita.', 'Kemarin saya tidak pergi ke sekolah.', 'Lampau negatif: 〜ません + でした.'),
    ex('ex-6-2-ashita', 'あした としょかんに いきます。', 'Ashita toshokan ni ikimasu.', 'Besok saya pergi ke perpustakaan.', 'Bentuk 〜ます juga dipakai untuk kegiatan yang akan datang.'),
  ],
  guided: [
    choice('q-6-2-g1', 'Bentuk lampau sopan dari たべます adalah…', 'たべました', ['たべません', 'たべませんでした'],
      'Lampau sopan: ganti 〜ます menjadi 〜ました.', 'Bentuk lampau 〜ました', { hint: 'Ganti 〜ます menjadi 〜ました.' }),
    build('q-6-2-g2', 'Susun kalimat: "Kemarin saya menonton TV."', ['きのう', 'テレビ', 'を', 'みました'], ['みます'],
      'きのう (kemarin) memakai bentuk lampau みました.', 'Kalimat lampau',
      { visualCue: { label: 'Terjemahan', value: 'Kemarin saya menonton TV.' }, hint: 'Kemarin → bentuk lampau 〜ました.' }),
  ],
  final: [
    choice('q-6-2-f1', 'Pilih kalimat untuk: "Kemarin saya tidak minum kopi."', 'きのう コーヒーを のみませんでした。',
      ['きのう コーヒーを のみました。', 'きのう コーヒーを のみません。'],
      'Lampau negatif memakai 〜ませんでした.', 'Lampau negatif 〜ませんでした'),
    choice('q-6-2-f2', 'Putar suara, lalu pilih arti kalimatnya.', 'Kemarin saya menonton TV.', ['Besok saya menonton TV.', 'Kemarin saya tidak menonton TV.', 'Sekarang saya menonton TV.'],
      'Kalimatnya: きのう テレビを みました (lampau positif).', 'Menyimak kalimat lampau', { audioExampleId: 'ex-6-2-mimashita', ...HIDE }),
    build('q-6-2-f3', 'Susun kalimat: "Besok saya tidak pergi ke sekolah."', ['あした', 'がっこう', 'に', 'いきません'], ['いきました', 'を'],
      'Untuk besok, gunakan bentuk non-lampau: いきません.', 'Negatif 〜ません', { visualCue: { label: 'Terjemahan', value: 'Besok saya tidak pergi ke sekolah.' } }),
    choice('q-6-2-f4', 'Kalimat dengan きのう (kemarin) memakai akhiran…', '〜ました / 〜ませんでした', ['〜ます / 〜ません', '〜です / 〜じゃありません'],
      'Kejadian kemarin sudah lewat, jadi memakai bentuk lampau.', 'Memilih bentuk lampau'),
  ],
});

const lesson63 = defineLesson({
  ...base,
  id: 'n5-6-3-kata-sifat-i-na',
  order: 3,
  code: '6.3',
  title: 'Kata Sifat い dan な untuk Mendeskripsikan Benda',
  minutes: 9,
  summary: 'Membedakan cara menyambung kata sifat い dan な di depan kata benda dan sebelum です.',
  criteria: [
    'Menambahkan な hanya pada kata sifat な di depan kata benda.',
    'Mengenali きれい sebagai kata sifat な walau berakhiran "i".',
    'Memahami deskripsi barang dari audio.',
  ],
  why: 'Kata sifat dipakai untuk memberi komentar dan memilih barang saat berbelanja.',
  examples: [
    ex('ex-6-3-takai', 'この かばんは たかいです。', 'Kono kaban wa takai desu.', 'Tas ini mahal.', 'Kata sifat い (seperti たかい) langsung diikuti です.'),
    ex('ex-6-3-oishii', 'おいしい ラーメンです。', 'Oishii raamen desu.', 'Ini ramen yang enak.', 'Kata sifat い langsung diletakkan di depan kata benda.'),
    ex('ex-6-3-shizuka', 'しずかな まちです。', 'Shizuka na machi desu.', 'Ini kota yang tenang.', 'Kata sifat な memerlukan な di depan kata benda.'),
    ex('ex-6-3-kirei', 'この へやは きれいです。', 'Kono heya wa kirei desu.', 'Kamar ini bersih/indah.', 'Perhatian: きれい berakhiran "i" tetapi termasuk kata sifat な (きれいな へや).'),
  ],
  guided: [
    choice('q-6-3-g1', 'Gabungkan しずか (tenang) dengan まち (kota).', 'しずかな まち', ['しずか まち', 'しずかい まち'],
      'しずか adalah kata sifat な, jadi perlu な sebelum kata benda.', 'Kata sifat な + kata benda', { hint: 'しずか adalah kata sifat な.' }),
    build('q-6-3-g2', 'Susun kalimat: "Ini ramen yang enak."', ['おいしい', 'ラーメン', 'です'], ['な'],
      'おいしい adalah kata sifat い, langsung di depan kata benda tanpa な.', 'Kata sifat い + kata benda',
      { visualCue: { label: 'Terjemahan', value: 'Ini ramen yang enak.' }, hint: 'Kata sifat い langsung di depan kata benda.' }),
  ],
  final: [
    choice('q-6-3-f1', 'Gabungkan きれい dengan へや (kamar).', 'きれいな へや', ['きれい へや', 'きれいい へや'],
      'きれい adalah kata sifat な walau berakhiran "i", jadi: きれいな へや.', 'Kata sifat な: きれい'),
    choice('q-6-3-f2', 'Gabungkan おおきい (besar) dengan いぬ (anjing).', 'おおきい いぬ', ['おおきいな いぬ', 'おおきの いぬ'],
      'おおきい adalah kata sifat い, langsung di depan kata benda.', 'Kata sifat い: おおきい'),
    choice('q-6-3-f3', 'Putar suara, lalu pilih arti kalimatnya.', 'Tas ini mahal.', ['Tas ini murah.', 'Tas ini besar.', 'Kamar ini bersih.'],
      'Kalimatnya: この かばんは たかいです (tas ini mahal).', 'Menyimak kalimat kata sifat', { audioExampleId: 'ex-6-3-takai', ...HIDE }),
    build('q-6-3-f4', 'Susun kalimat: "Ini kota yang tenang."', ['しずか', 'な', 'まち', 'です'], ['い', 'の'],
      'しずかな まちです. しずか memerlukan な.', 'Menyusun kalimat kata sifat な', { visualCue: { label: 'Terjemahan', value: 'Ini kota yang tenang.' } }),
  ],
});

export const MODUL_06_PACK = mergeContentPacks([lesson61, lesson62, lesson63]);
