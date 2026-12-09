// Semua yang dibaca Google dan aplikasi pembagi tautan (WhatsApp,
// Facebook, LinkedIn): judul, deskripsi, alamat kanonik, gambar
// pratinjau, data terstruktur schema.org, robots.txt, dan sitemap.xml.
//
// Tiga teks bisa diubah dari Admin -> Teks Situs, kelompok "Google &
// SEO". Kalau dikosongkan, situs membuat sendiri nilai yang wajar:
//   seo_judul              -- judul di tab dan teks biru di hasil Google
//   seo_deskripsi          -- cuplikan abu-abu di bawah judul
//   seo_google_verifikasi  -- kode dari Google Search Console
//
// Alamat situs diambil dari variabel lingkungan SITUS_URL kalau ada
// (misalnya "https://nadhiful-portfolio.vercel.app"), kalau tidak dari
// alamat yang sedang dibuka.

export const KUNCI_SEO = ['seo_judul', 'seo_deskripsi', 'seo_google_verifikasi'];

const PANJANG_DESKRIPSI = 155;

function teks(nilai) {
  return String(nilai == null ? '' : nilai)
    .replace(/[[\]]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// Potong di batas kata, bukan di tengah kata ("…Before tha").
export function potongRapi(isi, maks) {
  const t = teks(isi);
  if (t.length <= maks) return t;
  const potong = t.slice(0, maks - 1);
  const spasi = potong.lastIndexOf(' ');
  return (spasi > maks * 0.6 ? potong.slice(0, spasi) : potong).replace(/[\s,.;:–—-]+$/, '') + '…';
}

// Search Console memberi satu baris HTML utuh. Pemilik boleh menempel
// baris itu atau isinya saja; yang disimpan ke halaman hanya isinya.
export function kodeVerifikasi(nilai) {
  const t = String(nilai == null ? '' : nilai).trim();
  const dariTag = t.match(/content\s*=\s*["']([^"']+)["']/i);
  const kode = dariTag ? dariTag[1] : t;
  return /^[A-Za-z0-9_-]{10,100}$/.test(kode) ? kode : '';
}

export function alamatSitus(req) {
  const dariEnv = String(process.env.SITUS_URL || '').trim().replace(/\/+$/, '');
  if (/^https?:\/\/[^/\s]+$/.test(dariEnv)) return dariEnv;
  return `${req.protocol}://${req.get('host')}`;
}

function mutlak(dasar, alamat) {
  const a = String(alamat || '').trim();
  if (!a) return '';
  if (/^https?:\/\//i.test(a)) return a;
  return dasar + (a.startsWith('/') ? a : '/' + a);
}

/**
 * Susun data SEO untuk satu halaman beranda.
 * @param {object} t      objek teks (baris profil)
 * @param {object} situs  hasil bentukSitus() -- nama, kota, sosial, gambar
 * @param {string} dasar  alamat situs tanpa garis miring di akhir
 */
export function bentukSeo(t, situs, dasar) {
  const nama = situs.nama || 'Nadhiful';
  const judul = teks(t.seo_judul) || `${nama} — Portfolio`;
  const deskripsi = potongRapi(
    teks(t.seo_deskripsi) || teks(t.hero_subjudul) || teks(t.profil_teks) || judul,
    PANJANG_DESKRIPSI
  );
  const kanonik = dasar + '/';
  const gambar = mutlak(dasar, situs.gambar && situs.gambar.about);

  const orang = {
    '@type': 'Person',
    '@id': kanonik + '#orang',
    name: nama,
    url: kanonik,
    description: deskripsi,
  };
  if (gambar) orang.image = gambar;
  if (situs.kota) {
    const bagian = situs.kota.split(',').map((s) => s.trim()).filter(Boolean);
    // "Malang, East Java" -> "Malang"; "Sukomanunggal, Surabaya" -> "Surabaya".
    const provinsi = /java|jawa|prov|indonesia|^dki|^diy|bali|sumatera|sumatra|kalimantan|sulawesi|papua|maluku|nusa tenggara|banten|aceh|riau|jambi|bengkulu|lampung|gorontalo/i;
    const kota = bagian.length > 1 && provinsi.test(bagian[bagian.length - 1]) ? bagian[bagian.length - 2] : bagian[bagian.length - 1];
    orang.address = {
      '@type': 'PostalAddress',
      addressLocality: kota,
      addressCountry: 'ID',
    };
  }
  const sameAs = (situs.sosial || []).map((s) => s.url).filter((u) => /^https?:\/\//i.test(u));
  if (sameAs.length) orang.sameAs = sameAs;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': kanonik + '#situs',
        url: kanonik,
        name: judul,
        inLanguage: 'en',
        publisher: { '@id': kanonik + '#orang' },
      },
      orang,
    ],
  };

  return {
    judul,
    deskripsi,
    kanonik,
    gambar,
    namaSitus: `${nama} — Portfolio`,
    verifikasi: kodeVerifikasi(t.seo_google_verifikasi),
    // "<" di-escape supaya isi teks tidak bisa menutup tag <script>.
    jsonLd: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
  };
}

export function pasangSeo(app) {
  app.get('/robots.txt', (req, res) => {
    const dasar = alamatSitus(req);
    res.type('text/plain').set('Cache-Control', 'public, max-age=3600').send(
      ['User-agent: *', 'Allow: /', 'Disallow: /admin', '', `Sitemap: ${dasar}/sitemap.xml`, ''].join('\n')
    );
  });

  app.get('/sitemap.xml', (req, res) => {
    const dasar = alamatSitus(req).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    res.type('application/xml').set('Cache-Control', 'public, max-age=3600').send(
      '<?xml version="1.0" encoding="UTF-8"?>\n' +
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
        `  <url><loc>${dasar}/</loc></url>\n` +
        '</urlset>\n'
    );
  });

  // Panel admin tidak boleh muncul di hasil pencarian.
  app.use('/admin', (req, res, next) => {
    res.set('X-Robots-Tag', 'noindex, nofollow');
    next();
  });
}
