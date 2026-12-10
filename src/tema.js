// Tema situs publik.
//
// Situs publik bisa tampil dengan beberapa rupa. Isinya tetap sama
// persis -- semua dibaca dari database lewat ambilPublik() -- yang
// berbeda hanya susunan dan gayanya. Tema yang sedang dipakai disimpan
// di tabel profil dengan kunci "tema_aktif", dan dipilih dari halaman
// Tema di panel admin.
//
// "klasik" adalah tampilan lama (views/publik/index.ejs). Tema lain
// tinggal di views/publik/tema/<kunci>.ejs, dengan CSS dan JS-nya di
// assets-publik/tema/<kunci>/. Semua berkas itu sengaja berkas luar,
// bukan <script> sebaris: CSP situs ini hanya mengizinkan skrip dari
// alamat sendiri.

import { satu, semua } from './db.js';
import { periksaCsrf } from './csrf.js';
import { alamatGambar, alamatVideo, posterVideo } from './publik.js';

export const KUNCI_TEMA = 'tema_aktif';
export const TEMA_BAWAAN = 'klasik';

// Naikkan setiap kali CSS/JS tema diubah. Berkas di /assets-publik
// disimpan peramban setahun penuh (lihat vercel.json), jadi tanpa
// penanda versi pengunjung lama tetap melihat gaya yang usang.
export const VERSI_ASET_TEMA = '6';

// Urutan di sini adalah urutan kartu di halaman admin.
// warna: tiga warna contoh untuk kartu di panel (latar, aksen, teks).
export const DAFTAR_TEMA = [
  {
    kunci: 'klasik',
    nama: 'Klasik',
    keterangan: 'Tampilan yang dipakai selama ini: terang, biru, dan rapi.',
    warna: ['#ffffff', '#106eea', '#222222'],
  },
  {
    kunci: 'studio-gelap',
    nama: 'Studio Gelap',
    keterangan: 'Latar hitam pekat, huruf besar, aksen menyala. Tegas dan modern.',
    warna: ['#0b0b0f', '#c6ff3d', '#f2f2f2'],
  },
  {
    kunci: 'mosaik-bento',
    nama: 'Mosaik Bento',
    keterangan: 'Semua bagian disusun sebagai petak-petak bento yang padat.',
    warna: ['#0b0b0f', '#c6ff3d', '#f2f2f2'],
  },
  {
    kunci: 'kartu-bertumpuk',
    nama: 'Kartu Bertumpuk',
    keterangan: 'Karya tampil sebagai tumpukan kartu yang bisa digeser.',
    warna: ['#0b0b0f', '#c6ff3d', '#f2f2f2'],
  },
  {
    kunci: 'dinding-karya',
    nama: 'Dinding Karya',
    keterangan: 'Karya memenuhi layar seperti dinding galeri yang bergerak.',
    warna: ['#0b0b0f', '#c6ff3d', '#f2f2f2'],
  },
  {
    kunci: 'ceria',
    nama: 'Ceria',
    keterangan: 'Warna-warni cerah, sudut membulat, dan nuansa ramah.',
    warna: ['#fff8ec', '#ff5c39', '#1d1a2f'],
  },
  {
    kunci: 'gradasi-kaca',
    nama: 'Gradasi Kaca',
    keterangan: 'Latar gradasi lembut dengan panel kaca buram.',
    warna: ['#1a1040', '#8b5cf6', '#ffffff'],
  },
  {
    kunci: 'animasi-3d',
    nama: 'Animasi 3D',
    keterangan: 'Latar 3D bergerak, kartu berputar, dan efek kedalaman.',
    warna: ['#07080f', '#7c5cff', '#eef0ff'],
  },
  {
    kunci: 'scrapbook',
    nama: 'Scrapbook',
    keterangan: 'Kertas, selotip, dan tulisan tangan. Hangat dan personal.',
    warna: ['#f3ecdf', '#e4572e', '#2b2620'],
  },
  {
    kunci: 'y2k-krom',
    nama: 'Y2K Krom',
    keterangan: 'Krom mengilap, huruf piksel, dan warna era 2000-an.',
    warna: ['#eaeff6', '#2563eb', '#8fd8ff'],
  },
  {
    kunci: 'aurora',
    nama: 'Aurora',
    keterangan: 'Langit malam dengan pita aurora yang bergerak pelan dan panel kaca berasap.',
    warna: ['#05070f', '#3ef2c0', '#e9eef8'],
  },
  {
    kunci: 'senja',
    nama: 'Senja',
    keterangan: 'Gradasi senja berbutir yang berubah jadi malam saat digulir, dengan kaca berbentuk kapsul.',
    warna: ['#140812', '#ff7a3d', '#fff4ec'],
  },
  {
    kunci: 'kaca-cair',
    nama: 'Kaca Cair',
    keterangan: 'Kaca tebal yang berkilau di atas bola-bola warna neon, dengan menu dok melayang.',
    warna: ['#07080c', '#4de1ff', '#eef3f9'],
  },
  {
    kunci: 'noir',
    nama: 'Noir',
    keterangan: 'Hitam pekat ala produk teknologi premium; gradasi hanya muncul sebagai cahaya.',
    warna: ['#050506', '#c6ff3d', '#ededef'],
  },
  {
    kunci: 'kamar-gelap',
    nama: 'Kamar Gelap',
    keterangan: 'Ruang cuci foto berlampu merah, jemuran cetakan, dan karya di lembar kontak.',
    warna: ['#0b0707', '#ffd23f', '#f4ede6'],
  },
];

const TERDAFTAR = new Set(DAFTAR_TEMA.map((t) => t.kunci));

export function temaSah(kunci) {
  return TERDAFTAR.has(String(kunci || ''));
}

export function infoTema(kunci) {
  return DAFTAR_TEMA.find((t) => t.kunci === kunci) || DAFTAR_TEMA[0];
}

export async function ambilTemaAktif() {
  const baris = await satu('SELECT nilai FROM profil WHERE kunci = ?', [KUNCI_TEMA]);
  const nilai = baris ? String(baris.nilai || '') : '';
  return temaSah(nilai) ? nilai : TEMA_BAWAAN;
}

// Tema untuk satu permintaan halaman depan. Admin yang sedang login
// boleh melihat tema lain lewat ?pratinjau=<kunci> tanpa mengubah
// tema situs; pengunjung biasa selalu mendapat tema aktif.
export async function temaUntuk(req) {
  const pratinjau = String(req.query.pratinjau || '');
  const login = Boolean(req.session && req.session.penggunaId);
  if (login && temaSah(pratinjau)) return { kunci: pratinjau, pratinjau: true };
  return { kunci: await ambilTemaAktif(), pratinjau: false };
}

// Nama berkas tampilan untuk sebuah tema.
export function tampilanTema(kunci) {
  return kunci === TEMA_BAWAAN ? 'publik/index' : 'publik/tema/' + kunci;
}

// ---------------------------------------------------------------
// Data siap pakai untuk tema baru
// ---------------------------------------------------------------
//
// Tema klasik menghitung banyak hal di dalam EJS-nya sendiri. Supaya
// sembilan tema lain tidak mengulang perhitungan yang sama (dan tidak
// saling berbeda hasilnya), semuanya disiapkan sekali di sini.

function teks(nilai) {
  return String(nilai == null ? '' : nilai).trim();
}

// Buang tanda kurung siku penanda sorotan: "My [Work]" -> "My Work".
export function polos(nilai) {
  return teks(nilai).replace(/\[([^\]]*)\]/g, '$1');
}

// Sisipkan perintah ubah ukuran Cloudinary (sekitar 2x ukuran tampil
// mini 76x56). Alamat selain Cloudinary dikembalikan apa adanya.
function kecilkan(url) {
  const t = String(url || '');
  if (!t.includes('res.cloudinary.com') || !t.includes('/upload/')) return t;
  return t.replace('/upload/', '/upload/c_fill,w_160,h_120/');
}

// Gambar karya lama yang disimpan di assets/img/portfolio/ punya salinan
// kecil di subfolder w1000/ dan w480/ (lebar maksimal 1000 dan 480 px).
// Kalau menambah gambar lama baru di folder itu, buat juga salinannya.
// Dicocokkan tanpa membedakan huruf besar/kecil (data lama ada yang
// menulis "furnitur.jpg" untuk berkas "Furnitur.jpg"; server Linux
// membedakannya).
const GAMBAR_LOKAL_KECIL = new Map([
  'Furnitur.jpg', 'flat1.jpg', 'flat2.jpg', 'flat3.jpg', 'flyer1.jpg', 'flyer2.jpg',
  'flyer2x.jpg', 'flyer3.jpg', 'flyer4.jpg', 'flyer5.jpg', 'flyer6.jpg', 'flyer7.jpg',
  'flyerw2.jpg', 'logo1.jpg', 'typography.jpg', 'ui1.jpg', 'ui2.jpg', 'ui3.jpg', 'ui4.jpg',
  'ui5.jpg', 'ui6.jpg', 'vector1.jpg', 'vector2.jpg', 'vector3.jpg', 'vector31.jpg',
].map((n) => [n.toLowerCase(), n]));
const FOLDER_LOKAL = '/assets/img/portfolio/';

// Batasi lebar gambar sampul (tidak pernah diperbesar). Kartu dan kisi
// karya tampil jauh lebih kecil dari berkas aslinya (ada yang 5000px);
// memuat berkas asli membuat halaman berat, terutama di ponsel.
// lebar: 1000 atau 480. Sampul video sudah berukuran 900px, jadi dari
// Cloudinary hanya alamat /image/upload/ yang diubah.
function batasiLebar(url, lebar) {
  const t = String(url || '');
  if (t.startsWith(FOLDER_LOKAL)) {
    const nama = t.slice(FOLDER_LOKAL.length);
    const asli = GAMBAR_LOKAL_KECIL.get(nama.toLowerCase());
    return asli ? FOLDER_LOKAL + 'w' + lebar + '/' + asli : t;
  }
  if (!t.includes('res.cloudinary.com') || !t.includes('/image/upload/')) return t;
  return t.replace('/image/upload/', '/image/upload/c_limit,w_' + lebar + '/');
}

function urlGambarSitus(g) {
  return g && g.jalur ? alamatGambar(g.jalur) : '';
}

export function bentukSitus(data) {
  const t = data.teks || {};

  // Telepon -> WhatsApp: 08xx menjadi 628xx.
  let digit = teks(t.telepon).replace(/[^0-9]/g, '');
  if (digit.indexOf('0') === 0) digit = '62' + digit.slice(1);
  const urlWa = digit ? 'https://wa.me/' + digit : '';

  // Instagram boleh diisi alamat lengkap atau sekadar nama akun.
  const mentahIg = teks(t.sosial_instagram);
  let urlIg = '';
  let labelIg = '';
  if (mentahIg) {
    if (mentahIg.indexOf('http') === 0) {
      urlIg = mentahIg;
      const bagian = mentahIg.replace(/\/+$/, '').split('/').pop() || '';
      const nama = bagian.split('?')[0].replace(/^@/, '');
      labelIg = nama ? '@' + nama : 'Instagram';
    } else {
      const bersih = mentahIg.replace(/^@/, '');
      urlIg = 'https://instagram.com/' + bersih;
      labelIg = '@' + bersih;
    }
  }

  const sosial = [
    { jenis: 'instagram', nama: 'Instagram', url: urlIg, label: labelIg },
    { jenis: 'linkedin', nama: 'LinkedIn', url: teks(t.sosial_linkedin), label: 'LinkedIn' },
    { jenis: 'facebook', nama: 'Facebook', url: teks(t.sosial_facebook), label: 'Facebook' },
  ].filter((s) => s.url);

  // Butir data diri di bagian About; yang kosong tidak ikut.
  const dataDiri = [
    { jenis: 'tanggal', label: 'Birth Date', nilai: teks(t.tanggal_lahir) },
    { jenis: 'email', label: 'Email', nilai: teks(t.email) },
    { jenis: 'telepon', label: 'Phone Number', nilai: teks(t.telepon) },
    { jenis: 'gender', label: 'Gender', nilai: teks(t.gender) },
  ].filter((b) => b.nilai !== '');

  const karya = (data.karya || []).map((k, i) => {
    const video = alamatVideo(k.video);
    const gambar = alamatGambar(k.gambar);
    return {
      nomor: i + 1,
      judul: teks(k.judul),
      subjudul: teks(k.subjudul),
      kategori: teks(k.kategori_nama),
      kelas: teks(k.kelas_filter),
      video,
      // Gambar yang tampil di kisi. Untuk video: sampul buatan admin,
      // atau bingkai pertama videonya.
      sampul: batasiLebar(video ? posterVideo(k.gambar, k.video) : gambar, 1000),
      // Versi lebih kecil untuk kartu kecil (mis. cincin orbit tema 3D).
      kecil: batasiLebar(video ? posterVideo(k.gambar, k.video) : gambar, 480),
      // Versi kecil untuk deretan mini di kotak lampu. Gambar di
      // Cloudinary diperkecil di sana; berkas lokal dipakai apa adanya.
      mini: kecilkan(video ? posterVideo(k.gambar, k.video) : gambar),
      // Yang dibuka di kotak lampu.
      penuh: video || gambar,
    };
  });

  // Kategori yang benar-benar dipakai karya yang tampil saja, supaya
  // tidak ada tombol saring yang hasilnya kosong.
  const kelasDipakai = new Set(karya.map((k) => k.kelas).filter(Boolean));
  const kategori = (data.kategori || [])
    .filter((k) => kelasDipakai.has(teks(k.kelas_filter)))
    .map((k) => ({ nama: teks(k.nama), kelas: teks(k.kelas_filter) }));

  const pengalaman = (data.pengalaman || []).map((p) => {
    const masihJalan = p.tahun_selesai == null || teks(p.tahun_selesai) === '';
    return {
      posisi: teks(p.posisi),
      perusahaan: teks(p.perusahaan),
      lokasi: teks(p.lokasi),
      deskripsi: teks(p.deskripsi),
      mulai: teks(p.tahun_mulai),
      selesai: masihJalan ? 'Present' : teks(p.tahun_selesai),
      masihJalan,
    };
  });

  const layanan = (data.layanan || []).map((l) => ({
    // Kelas boxicons, misalnya "bx bx-pen". Berkas CSS-nya ada di
    // /assets/vendor/boxicons dan dimuat oleh kepala bersama.
    ikon: teks(l.ikon),
    judul: teks(l.judul),
    deskripsi: teks(l.deskripsi),
  }));

  const logo = (data.logo || []).map((l) => ({ url: alamatGambar(l.gambar), nama: teks(l.nama) }));

  const gs = data.gambarSitus || {};
  const gambar = {
    logo: urlGambarSitus(gs.gambar_logo),
    favicon: urlGambarSitus(gs.gambar_favicon),
    apple: urlGambarSitus(gs.gambar_apple_touch),
    // Latar hero hanya dipakai kalau admin pernah menggantinya; tema
    // baru punya latar sendiri.
    hero: gs.gambar_hero && gs.gambar_hero.kustom ? urlGambarSitus(gs.gambar_hero) : '',
    about: data.gambarAbout && data.gambarAbout.jalur ? alamatGambar(data.gambarAbout.jalur) : '/assets/img/about.jpg',
  };

  // Deskripsi untuk meta tag, sama seperti tema klasik.
  const deskripsi = polos(t.profil_teks || t.hero_subjudul || 'Portofolio Desain & Kreatif Nadhiful')
    .replace(/\s+/g, ' ')
    .slice(0, 160);

  // Nama pemilik, diambil dari judul hero ("Hello! I'm M. Nadhiful
  // Qolby" -> "M. Nadhiful Qolby"). Kalau judul hero berupa slogan,
  // nama dicari di kalimat di bawahnya ("I'm M. Nadhiful Qolby, a
  // graphic designer..." -> "M. Nadhiful Qolby"). Dipakai sebagai label
  // kecil, bukan pengganti judul hero.
  const judulHero = polos(t.hero_judul);
  const cocokNama =
    judulHero.match(/(?:I'm|I’m|I am|Saya)\s+(.+?)[.!]?$/i) ||
    // Nama harus diawali huruf besar ("I'm a designer" bukan nama) dan
    // berhenti di koma, tanda pisah, atau titik akhir kalimat (titik
    // setelah inisial seperti "M." tidak dihitung).
    polos(t.hero_subjudul).match(/(?:I'm|I’m|I am|Saya)\s+([A-Z][^,!?]*?)(?=,|\s[-–—]\s|[!?]|(?<=\w{2})\.(?:\s|$)|$)/);
  const nama = cocokNama ? cocokNama[1].trim() : 'Nadhiful';

  // Kota dari alamat: dua bagian terakhir yang bukan kode pos
  // ("..., Lowokwaru, Malang, East Java, 65142" -> "Malang, East Java").
  const kota = teks(t.alamat)
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s && !/^\d+$/.test(s))
    .slice(-2)
    .join(', ');

  return {
    nama,
    kota,
    email: teks(t.email),
    telepon: teks(t.telepon),
    alamat: teks(t.alamat),
    urlWa,
    urlIg,
    labelIg,
    sosial,
    dataDiri,
    karya,
    kategori,
    pengalaman,
    layanan,
    logo,
    gambar,
    deskripsi,
    // Menu "Home" (tautan "/") diarahkan ke puncak halaman, supaya
    // tidak memuat ulang halaman -- dan tidak keluar dari pratinjau.
    menu: (data.menu || []).map((m) => ({
      label: teks(m.label),
      tautan: teks(m.tautan) === '/' ? '#beranda' : teks(m.tautan),
    })),
    tombolLagi: { teks: teks(t.tombol_more_design_teks), tautan: teks(t.tombol_more_design_tautan) },
  };
}

// Alamat berkas aset tema dengan penanda versi.
// Di luar produksi penandanya berganti tiap permintaan, supaya CSS/JS
// yang baru disunting langsung terlihat tanpa membersihkan cache.
export function asetTema(jalur) {
  const versi = process.env.NODE_ENV === 'production' ? VERSI_ASET_TEMA : String(Date.now());
  return '/assets-publik/tema/' + String(jalur).replace(/^\/+/, '') + '?v=' + versi;
}

// ---------------------------------------------------------------
// Halaman admin
// ---------------------------------------------------------------

export function pasangTema(app, dep) {
  const { halaman, wajibLogin } = dep;

  app.get('/admin/tema', wajibLogin, async (req, res) => {
    const aktif = await ambilTemaAktif();
    return halaman(req, res, 'tema', {
      judulHalaman: 'Tema Situs',
      subJudul: 'Sedang dipakai: ' + infoTema(aktif).nama,
      menuAktif: 'tema',
      daftarTema: DAFTAR_TEMA,
      temaAktif: aktif,
      berhasil:
        req.query.pesan === 'simpan'
          ? 'Tema "' + infoTema(aktif).nama + '" sekarang dipakai di situs.'
          : null,
      kesalahan: req.query.pesan === 'tidak-dikenal' ? 'Tema yang dipilih tidak dikenal.' : null,
    });
  });

  app.post('/admin/tema', wajibLogin, periksaCsrf, async (req, res) => {
    const pilihan = String(req.body.tema || '');
    if (!temaSah(pilihan)) return res.redirect('/admin/tema?pesan=tidak-dikenal');

    // INSERT OR IGNORE lalu UPDATE: aman walau barisnya belum ada di
    // database lama yang dibuat sebelum fitur tema.
    await semua('INSERT OR IGNORE INTO profil (kunci, nilai) VALUES (?, ?)', [KUNCI_TEMA, pilihan]);
    await semua('UPDATE profil SET nilai = ? WHERE kunci = ?', [pilihan, KUNCI_TEMA]);
    return res.redirect('/admin/tema?pesan=simpan');
  });
}
