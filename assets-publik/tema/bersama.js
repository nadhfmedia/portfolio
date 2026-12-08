// Perilaku bersama semua tema baru (bukan tema klasik).
//
// Kontrak dengan tampilan tema:
//   - Tautan karya:   <a href="..." data-lampu="<indeks>" data-kelas="<kelas>">
//                     indeks = urutan karya di #data-karya (mulai 0).
//   - Tombol saring:  <button data-saring="*"> / <button data-saring="<kelas>">
//                     Unsur [data-kelas] yang tidak cocok diberi kelas
//                     .is-tersaring, lalu peristiwa "tema:saring" dikirim
//                     ke document (detail.kelas) untuk tata letak khusus.
//   - Muncul saat digulir: kelas .muncul -> ditambah .tampak.
//   - Menu ponsel:    [data-menu-tombol] membuka/menutup; <body> diberi
//                     .menu-terbuka. Klik tautan di [data-menu] menutupnya.
//   - <html> diberi .js saat skrip ini jalan, .tergulir setelah turun
//     sedikit, dan .dalam-bingkai kalau dibuka di dalam iframe (kartu
//     pratinjau panel admin).
(function () {
  'use strict';

  var akar = document.documentElement;
  akar.classList.add('js');
  try {
    if (window.self !== window.top) akar.classList.add('dalam-bingkai');
  } catch (e) {
    akar.classList.add('dalam-bingkai');
  }

  var hematGerak = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function siap(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  siap(function () {
    // ---------- Header saat digulir ----------
    function cekGulir() {
      akar.classList.toggle('tergulir', window.scrollY > 24);
    }
    cekGulir();
    window.addEventListener('scroll', cekGulir, { passive: true });

    // ---------- Menu ponsel ----------
    // Saat dibuka, menu turun pelan dan tautannya muncul satu per satu
    // (CSS memakai --urut). Saat ditutup, menu memudar dulu (kelas
    // .menu-menutup) sebelum benar-benar disembunyikan.
    var tombolMenu = document.querySelector('[data-menu-tombol]');
    var ikonMenu = tombolMenu ? tombolMenu.querySelector('use') : null;
    var tundaTutupMenu = null;
    var LAMA_TUTUP_MENU = 280;
    var navMenu = document.querySelector('[data-menu]');
    // Kotak yang membungkus menu (biasanya header). Saat menu dibuka di
    // ponsel kotak ini memanjang; tingginya dianimasikan supaya tidak
    // "meloncat". Kalau menu tampil melayang di luar kotak (tinggi kotak
    // tidak berubah), tidak ada yang dianimasikan.
    var kotakMenu = navMenu ? navMenu.parentElement : null;
    var animasiKotak = null;

    function ukurKotak() {
      var r = kotakMenu.getBoundingClientRect();
      var sudut = parseFloat(getComputedStyle(kotakMenu).borderTopLeftRadius) || 0;
      return { tinggi: r.height, sudut: Math.min(sudut, r.height / 2) };
    }

    // ubah(): mengganti kelas body dari keadaan awal ke keadaan akhir.
    function animasikanKotak(ubah, lama) {
      if (animasiKotak) { animasiKotak.cancel(); animasiKotak = null; }
      if (!kotakMenu || hematGerak || typeof kotakMenu.animate !== 'function') { ubah(); return null; }
      var awal = ukurKotak();
      ubah();
      var akhir = ukurKotak();
      if (Math.abs(akhir.tinggi - awal.tinggi) < 2) return null;
      kotakMenu.style.overflow = 'hidden';
      var a = kotakMenu.animate([
        { height: awal.tinggi + 'px', borderRadius: awal.sudut + 'px' },
        { height: akhir.tinggi + 'px', borderRadius: akhir.sudut + 'px' },
      ], { duration: lama, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' });
      animasiKotak = a;
      var beres = function () {
        if (animasiKotak === a) animasiKotak = null;
        a.cancel();
        kotakMenu.style.overflow = '';
      };
      a.onfinish = beres;
      a.oncancel = function () { kotakMenu.style.overflow = ''; };
      return a;
    }

    function gantiIkonMenu(buka) {
      if (!ikonMenu) return;
      ikonMenu.setAttribute('href', buka ? '#i-tutup' : '#i-menu');
      var svg = ikonMenu.parentNode;
      svg.classList.remove('ikon-ganti');
      void svg.getBoundingClientRect();
      svg.classList.add('ikon-ganti');
    }

    function aturMenu(buka) {
      var badan = document.body;
      var terbuka = badan.classList.contains('menu-terbuka') && !badan.classList.contains('menu-menutup');
      if (buka === terbuka) return;
      clearTimeout(tundaTutupMenu);
      if (tombolMenu) {
        tombolMenu.setAttribute('aria-expanded', String(buka));
        tombolMenu.setAttribute('aria-label', buka ? 'Close menu' : 'Open menu');
      }
      gantiIkonMenu(buka);
      if (buka) {
        animasikanKotak(function () {
          badan.classList.remove('menu-menutup');
          badan.classList.add('menu-terbuka');
        }, 380);
        return;
      }
      if (hematGerak) {
        badan.classList.remove('menu-terbuka', 'menu-menutup');
        return;
      }
      // Ukur tinggi kotak tertutup dulu (sementara melepas kelas, belum
      // tergambar), lalu kecilkan kotak sambil menu memudar.
      if (animasiKotak) { animasiKotak.cancel(); animasiKotak = null; }
      var awal = kotakMenu && typeof kotakMenu.animate === 'function' ? ukurKotak() : null;
      var akhir = null;
      if (awal) {
        badan.classList.remove('menu-terbuka');
        akhir = ukurKotak();
        badan.classList.add('menu-terbuka');
      }
      badan.classList.add('menu-menutup');
      if (awal && Math.abs(akhir.tinggi - awal.tinggi) >= 2) {
        kotakMenu.style.overflow = 'hidden';
        animasiKotak = kotakMenu.animate([
          { height: awal.tinggi + 'px', borderRadius: awal.sudut + 'px' },
          { height: akhir.tinggi + 'px', borderRadius: akhir.sudut + 'px' },
        ], { duration: LAMA_TUTUP_MENU, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
      }
      tundaTutupMenu = setTimeout(function () {
        badan.classList.remove('menu-terbuka', 'menu-menutup');
        if (animasiKotak) { animasiKotak.cancel(); animasiKotak = null; }
        if (kotakMenu) kotakMenu.style.overflow = '';
      }, LAMA_TUTUP_MENU);
    }
    if (tombolMenu) {
      tombolMenu.setAttribute('aria-expanded', 'false');
      tombolMenu.addEventListener('click', function () {
        var terbuka = document.body.classList.contains('menu-terbuka') &&
          !document.body.classList.contains('menu-menutup');
        aturMenu(!terbuka);
      });
    }
    document.querySelectorAll('[data-menu] a').forEach(function (a, n) {
      a.style.setProperty('--urut', String(n));
      a.addEventListener('click', function () { aturMenu(false); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') aturMenu(false);
    });

    // ---------- Penanda menu aktif ----------
    // Tautan menu untuk bagian yang sedang dibaca diberi
    // aria-current="true"; tiap tema menatanya seperti saat disorot.
    var tautanMenu = Array.prototype.slice.call(document.querySelectorAll('[data-menu] a[href^="#"]'));
    var bagianMenu = tautanMenu.map(function (a) {
      var id = a.getAttribute('href').slice(1);
      return id ? document.getElementById(id) : null;
    });
    if (tautanMenu.length && 'IntersectionObserver' in window) {
      var tandai = function (bagian) {
        tautanMenu.forEach(function (a, n) {
          if (bagianMenu[n] === bagian) a.setAttribute('aria-current', 'true');
          else a.removeAttribute('aria-current');
        });
      };
      var pengamatMenu = new IntersectionObserver(function (isi) {
        isi.forEach(function (x) {
          if (x.isIntersecting) tandai(x.target);
        });
      }, { rootMargin: '-45% 0px -50% 0px' });
      bagianMenu.forEach(function (b) { if (b) pengamatMenu.observe(b); });
    }

    // ---------- Muncul saat digulir ----------
    // Unsur yang masuk layar bersamaan muncul bergiliran (jeda kecil),
    // kecuali yang jedanya sudah diatur sendiri oleh tema.
    var muncul = document.querySelectorAll('.muncul');
    function tanpaJeda(el) {
      if (el.style.transitionDelay) return false;
      return getComputedStyle(el).transitionDelay.split(',').every(function (d) {
        return parseFloat(d) === 0;
      });
    }
    if (hematGerak || !('IntersectionObserver' in window)) {
      muncul.forEach(function (el) { el.classList.add('tampak'); });
    } else {
      var pengamat = new IntersectionObserver(function (isi) {
        var giliran = 0;
        isi.forEach(function (x) {
          if (!x.isIntersecting) return;
          var el = x.target;
          if (tanpaJeda(el)) {
            var jeda = Math.min(giliran++, 6) * 90;
            if (jeda) {
              el.style.transitionDelay = jeda + 'ms';
              setTimeout(function () { el.style.transitionDelay = ''; }, jeda + 1400);
            }
          }
          el.classList.add('tampak');
          pengamat.unobserve(el);
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
      muncul.forEach(function (el) { pengamat.observe(el); });
    }

    // ---------- Jeda animasi di luar layar ----------
    // Animasi yang berulang terus (pita berjalan, gumpal, kilau) di
    // bagian yang sedang tidak terlihat dihentikan sementara supaya
    // ponsel tidak bekerja untuk sesuatu yang tidak tampak.
    if ('IntersectionObserver' in window) {
      var pengamatJeda = new IntersectionObserver(function (isi) {
        isi.forEach(function (x) {
          x.target.classList.toggle('jeda-animasi', !x.isIntersecting);
        });
      }, { rootMargin: '200px 0px' });
      document.querySelectorAll('section, footer').forEach(function (el) {
        if (el.parentElement && el.parentElement.closest('section, footer')) return;
        pengamatJeda.observe(el);
      });
    }

    // ---------- Saring karya ----------
    var saringAktif = '*';
    var tombolSaring = document.querySelectorAll('[data-saring]');
    tombolSaring.forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-saring') === '*'));
      b.addEventListener('click', function () {
        saringAktif = b.getAttribute('data-saring') || '*';
        tombolSaring.forEach(function (x) {
          x.setAttribute('aria-pressed', String(x.getAttribute('data-saring') === saringAktif));
        });
        // Karya yang tetap/baru tampil masuk bergiliran (kelas
        // .saring-masuk), kecuali di wadah [data-saring-sendiri] yang
        // punya animasi saring sendiri.
        var masuk = [];
        document.querySelectorAll('[data-kelas]').forEach(function (el) {
          var cocok = saringAktif === '*' || el.getAttribute('data-kelas') === saringAktif;
          el.classList.toggle('is-tersaring', !cocok);
          el.classList.remove('saring-masuk');
          if (cocok && !hematGerak && !el.closest('[data-saring-sendiri]')) masuk.push(el);
        });
        if (masuk.length) {
          void document.body.offsetWidth;   // mulai ulang animasinya
          masuk.forEach(function (el, n) {
            el.style.setProperty('--urut-saring', String(Math.min(n, 14)));
            el.classList.add('saring-masuk');
          });
        }
        document.dispatchEvent(new CustomEvent('tema:saring', { detail: { kelas: saringAktif } }));
      });
    });
    document.addEventListener('animationend', function (e) {
      if (e.animationName === 'saring-masuk') e.target.classList.remove('saring-masuk');
    });

    // ---------- Kotak lampu (popup karya) ----------
    var dataEl = document.getElementById('data-karya');
    var lampu = document.getElementById('lampu');
    if (!dataEl || !lampu || typeof lampu.showModal !== 'function') return;

    var karya = [];
    try { karya = JSON.parse(dataEl.textContent || '[]'); } catch (e) { karya = []; }
    if (!karya.length) return;

    var media = lampu.querySelector('[data-lampu-media]');
    var panggung = lampu.querySelector('[data-lampu-panggung]');
    var hitung = lampu.querySelector('[data-lampu-hitung]');
    var judul = lampu.querySelector('[data-lampu-judul]');
    var sub = lampu.querySelector('[data-lampu-sub]');
    var jajaran = lampu.querySelector('[data-lampu-jajaran]');
    var sebelum = lampu.querySelector('[data-lampu-sebelum]');
    var sesudah = lampu.querySelector('[data-lampu-sesudah]');

    var daftar = [];   // indeks karya yang sedang bisa dijelajahi
    var posisi = 0;    // posisi di dalam daftar
    var gambarSiap = {};

    function muatAwal(i) {
      var k = karya[i];
      if (!k || k.video || gambarSiap[i]) return;
      var g = new Image();
      g.decoding = 'async';
      g.src = k.penuh;
      gambarSiap[i] = g;
    }

    function susunJajaran() {
      jajaran.innerHTML = '';
      daftar.forEach(function (i, p) {
        var k = karya[i];
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'lampu-mini' + (k.video ? ' lampu-mini-video' : '');
        b.setAttribute('role', 'listitem');
        b.setAttribute('aria-label', k.judul || 'Work ' + (i + 1));
        b.style.setProperty('--urut', String(Math.min(p, 12)));
        var g = document.createElement('img');
        g.src = k.mini || k.sampul;
        g.alt = '';
        g.loading = 'lazy';
        g.decoding = 'async';
        b.appendChild(g);
        b.addEventListener('click', function () { tampilkan(p); });
        jajaran.appendChild(b);
      });
    }

    // arah: 'kanan' (berikutnya), 'kiri' (sebelumnya) atau 'buka'.
    // Menentukan dari mana gambar baru masuk.
    function tampilkan(p, arah) {
      if (!daftar.length) return;
      if (!arah) arah = p > posisi ? 'kanan' : 'kiri';
      posisi = (p + daftar.length) % daftar.length;
      var i = daftar[posisi];
      var k = karya[i];

      // Media lama dibuang (video ikut berhenti). Ukuran panggung tetap
      // sama, jadi tata letak tidak bergeser apa pun ukuran gambarnya.
      media.innerHTML = '';
      panggung.classList.add('memuat');
      var el;
      if (k.video) {
        el = document.createElement('video');
        el.src = k.video;
        el.poster = k.sampul;
        el.controls = true;
        el.playsInline = true;
        el.autoplay = true;
        el.preload = 'metadata';
        el.addEventListener('loadeddata', function () { panggung.classList.remove('memuat'); });
      } else {
        el = document.createElement('img');
        el.alt = k.judul || '';
        el.decoding = 'async';
        el.addEventListener('load', function () { panggung.classList.remove('memuat'); });
        el.addEventListener('error', function () { panggung.classList.remove('memuat'); });
        el.src = k.penuh;
        if (el.complete) panggung.classList.remove('memuat');
      }
      if (!hematGerak) el.className = 'lampu-masuk-' + arah;
      media.appendChild(el);

      hitung.textContent = (posisi + 1) + ' / ' + daftar.length;
      judul.textContent = k.judul || '';
      sub.textContent = [k.kategori, k.subjudul].filter(Boolean).join(' · ');
      var ket = judul.parentNode;
      ket.classList.remove('ganti');
      if (!hematGerak) {
        void ket.offsetWidth;
        ket.classList.add('ganti');
      }
      var banyak = daftar.length > 1;
      sebelum.hidden = !banyak;
      sesudah.hidden = !banyak;

      var mini = jajaran.children;
      for (var n = 0; n < mini.length; n++) {
        var aktif = n === posisi;
        mini[n].classList.toggle('aktif', aktif);
        if (aktif) mini[n].setAttribute('aria-current', 'true');
        else mini[n].removeAttribute('aria-current');
      }
      // Gulirkan deretan mini supaya yang aktif berada di tengah, tanpa
      // ikut menggulir halaman.
      var m = mini[posisi];
      if (m) {
        var tujuan = m.offsetLeft - (jajaran.clientWidth - m.offsetWidth) / 2;
        jajaran.scrollTo({ left: Math.max(0, tujuan), behavior: hematGerak ? 'auto' : 'smooth' });
      }

      muatAwal(daftar[(posisi + 1) % daftar.length]);
      muatAwal(daftar[(posisi - 1 + daftar.length) % daftar.length]);
    }

    function buka(i) {
      // Kalau sedang disaring, galeri hanya berisi karya yang tampil.
      daftar = [];
      karya.forEach(function (k, n) {
        if (saringAktif === '*' || k.kelas === saringAktif) daftar.push(n);
      });
      if (daftar.indexOf(i) === -1) daftar = karya.map(function (k, n) { return n; });
      susunJajaran();
      clearTimeout(tundaTutup);
      lampu.classList.remove('menutup');
      if (!lampu.open) lampu.showModal();
      document.body.classList.add('lampu-terbuka');
      tampilkan(daftar.indexOf(i), 'buka');
    }

    // Popup memudar dulu sebelum ditutup.
    var tundaTutup = null;
    function tutup() {
      if (!lampu.open || lampu.classList.contains('menutup')) return;
      if (hematGerak) { lampu.close(); return; }
      lampu.classList.add('menutup');
      tundaTutup = setTimeout(function () {
        lampu.classList.remove('menutup');
        lampu.close();
      }, 200);
    }
    // Tombol Escape juga lewat animasi tutup.
    lampu.addEventListener('cancel', function (e) {
      e.preventDefault();
      tutup();
    });

    lampu.addEventListener('close', function () {
      media.innerHTML = '';
      document.body.classList.remove('lampu-terbuka');
    });

    document.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('[data-lampu]') : null;
      if (!a) return;
      var i = parseInt(a.getAttribute('data-lampu'), 10);
      if (isNaN(i) || !karya[i]) return;
      e.preventDefault();
      buka(i);
    });

    sebelum.addEventListener('click', function () { tampilkan(posisi - 1, 'kiri'); });
    sesudah.addEventListener('click', function () { tampilkan(posisi + 1, 'kanan'); });
    lampu.querySelector('[data-lampu-tutup]').addEventListener('click', tutup);

    // Klik di latar gelap (di luar panggung, keterangan, dan deretan
    // mini) menutup popup.
    lampu.addEventListener('click', function (e) {
      if (e.target === lampu || e.target === panggung) tutup();
    });

    lampu.addEventListener('keydown', function (e) {
      if (e.target && e.target.tagName === 'VIDEO' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); tampilkan(posisi - 1, 'kiri'); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); tampilkan(posisi + 1, 'kanan'); }
    });

    // Geser di layar sentuh.
    var awalX = null;
    var awalY = null;
    panggung.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) return;
      awalX = e.touches[0].clientX;
      awalY = e.touches[0].clientY;
    }, { passive: true });
    panggung.addEventListener('touchend', function (e) {
      if (awalX === null) return;
      var dx = e.changedTouches[0].clientX - awalX;
      var dy = e.changedTouches[0].clientY - awalY;
      awalX = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) {
        tampilkan(posisi + (dx < 0 ? 1 : -1), dx < 0 ? 'kanan' : 'kiri');
      }
    }, { passive: true });
  });
})();
