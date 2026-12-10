// Perilaku khusus tema Kamar Gelap. Yang umum (popup karya, saring,
// menu ponsel, muncul saat digulir) sudah ditangani bersama.js; di sini
// hanya hiasan tema:
//   - judul hero "berkembang" di baki: riak cairan mereda, jam DEV
//     berjalan, lalu kata bersorot dilingkari pensil gemuk;
//   - karya di lembar kontak berkembang dari kertas pucat saat terlihat;
//   - coretan pensil (lingkaran / tanda potong / silang) digambar sesuai
//     ukuran tiap bingkai (tingginya berbeda-beda karena gambar utuh);
//   - saring: bingkai yang keluar dicoret silang dulu, yang masuk
//     berkembang lagi;
//   - kaca pembesar (loupe) mengikuti kursor di desktop;
//   - kenop timer Toolbox berputar saat terlihat;
//   - amplop menutup saat formulir dikirim;
//   - semua animasi dijeda saat tab tersembunyi.
(function () {
  'use strict';

  var akar = document.documentElement;
  var hemat = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var adaIO = 'IntersectionObserver' in window;
  var NS = 'http://www.w3.org/2000/svg';

  function siap(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }
  function semua(sel, akarCari) {
    return Array.prototype.slice.call((akarCari || document).querySelectorAll(sel));
  }

  siap(function () {
    // ---------- Jeda animasi saat tab tersembunyi ----------
    document.addEventListener('visibilitychange', function () {
      akar.classList.toggle('tab-sembunyi', document.hidden);
    });

    cetakanHero();
    lembarKontak();
    kenopTimer();
    amplop();
  });

  // ---------- Hero: cetakan berkembang di baki ----------
  function cetakanHero() {
    var cetakan = document.querySelector('[data-cetakan]');
    if (!cetakan) return;
    var judul = cetakan.querySelector('h1');
    var waktu = document.querySelector('[data-waktu-dev]');
    var catatan = document.querySelector('[data-catatan-dev]');

    // Lingkaran pensil di sekeliling tiap kata bersorot.
    semua('span', judul).forEach(function (s) {
      var svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('viewBox', '0 0 200 60');
      svg.setAttribute('preserveAspectRatio', 'none');
      svg.setAttribute('aria-hidden', 'true');
      svg.setAttribute('focusable', 'false');
      var p = document.createElementNS(NS, 'path');
      p.setAttribute('pathLength', '1');
      p.setAttribute('d', 'M108 6 C160 4 198 14 196 32 C194 52 140 58 96 57 C46 56 4 48 5 30 C6 12 50 4 118 9');
      svg.appendChild(p);
      s.appendChild(svg);
      s.classList.add('lingkari');
    });

    function formatWaktu(d) { return '0' + Math.floor(d / 60) + ':' + ('0' + (d % 60)).slice(-2); }
    function selesai() {
      judul.style.filter = '';
      cetakan.classList.add('selesai');
      if (waktu) waktu.textContent = formatWaktu(90);
      if (catatan) catatan.textContent = 'fixed. ready to hang ✓';
    }
    if (hemat) { selesai(); return; }

    if (catatan) catatan.textContent = 'still developing…';
    if (waktu) waktu.textContent = formatWaktu(0);

    // Riak cairan (filter SVG) hanya di layar lebar dan bukan di kartu
    // pratinjau admin: menggambar ulang filter tiap bingkai cukup berat.
    var dm = document.getElementById('kg-riak-dm');
    var tb = document.getElementById('kg-riak-tb');
    var riak = dm && tb && !akar.classList.contains('dalam-bingkai') &&
      window.matchMedia('(min-width: 641px)').matches;
    if (riak) judul.style.filter = 'url(#kg-riak)';

    var t0 = null, TUNDA = 300, DURASI = 3600;
    function langkah(t) {
      if (t0 === null) t0 = t;
      var k = Math.max(0, Math.min(1, (t - t0 - TUNDA) / DURASI));
      var sisa = 1 - k;
      if (riak) {
        dm.setAttribute('scale', (20 * sisa * sisa).toFixed(2));
        tb.setAttribute('baseFrequency', '0.006 ' + (0.04 + 0.015 * Math.sin((t - t0) / 240)).toFixed(4));
      }
      if (waktu) waktu.textContent = formatWaktu(Math.round(90 * k));
      if (k < 1) requestAnimationFrame(langkah); else selesai();
    }
    requestAnimationFrame(langkah);
  }

  // ---------- Karya: lembar kontak ----------
  function lembarKontak() {
    var lembar = document.querySelector('[data-lembar-kontak]');
    var kisi = document.querySelector('[data-kisi-kontak]');
    if (!lembar || !kisi) return;
    var bingkai = semua('.bingkai', kisi);

    // -- Coretan pensil, digambar sesuai ukuran bingkai saat dibutuhkan --
    // Bentuk dirancang di kotak 0..100 lalu diskalakan ke piksel, supaya
    // tebal garis tetap sama walau bingkai tinggi atau lebar.
    function gambarCoret(b) {
      var svg = b.querySelector('.coret');
      if (!svg) return;
      var r = svg.getBoundingClientRect();
      var w = Math.round(r.width), h = Math.round(r.height);
      if (!w || !h) return;
      var ukuran = w + 'x' + h;
      if (svg.getAttribute('data-ukuran') === ukuran) return;
      svg.setAttribute('data-ukuran', ukuran);
      svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
      var sx = w / 100, sy = h / 100;
      function X(v) { return (v * sx).toFixed(1); }
      function Y(v) { return (v * sy).toFixed(1); }
      var jalur = svg.querySelectorAll('path');
      if (svg.getAttribute('data-bentuk') === 'potong') {
        var a = Math.min(w, h) * 0.24;
        jalur[0].setAttribute('d', 'M' + X(5) + ' ' + (5 * sy + a).toFixed(1) + ' L' + X(4) + ' ' + Y(5) + ' L' + (4 * sx + a).toFixed(1) + ' ' + Y(4));
        jalur[1].setAttribute('d', 'M' + (96 * sx - a).toFixed(1) + ' ' + Y(96) + ' L' + X(96) + ' ' + Y(95) + ' L' + X(95) + ' ' + (95 * sy - a).toFixed(1));
      } else {
        jalur[0].setAttribute('d', 'M' + X(52) + ' ' + Y(4) + ' C' + X(80) + ' ' + Y(3) + ' ' + X(97) + ' ' + Y(20) + ' ' + X(96) + ' ' + Y(50) +
          ' C' + X(95) + ' ' + Y(80) + ' ' + X(76) + ' ' + Y(97) + ' ' + X(48) + ' ' + Y(96) +
          ' C' + X(20) + ' ' + Y(95) + ' ' + X(3) + ' ' + Y(78) + ' ' + X(4) + ' ' + Y(48) +
          ' C' + X(5) + ' ' + Y(22) + ' ' + X(24) + ' ' + Y(5) + ' ' + X(58) + ' ' + Y(8));
        jalur[1].setAttribute('d', '');
      }
      jalur[2].setAttribute('d', 'M' + X(12) + ' ' + Y(12) + ' L' + X(88) + ' ' + Y(88));
      jalur[3].setAttribute('d', 'M' + X(88) + ' ' + Y(12) + ' L' + X(12) + ' ' + Y(88));
    }
    function dariPeristiwa(e) {
      var b = e.target.closest ? e.target.closest('.bingkai') : null;
      if (b) gambarCoret(b);
    }
    kisi.addEventListener('mouseover', dariPeristiwa);
    kisi.addEventListener('focusin', dariPeristiwa);

    // -- Berkembang saat terlihat --
    function jadikan(b, tunda) {
      b.style.setProperty('--tunda', tunda.toFixed(2) + 's');
      b.classList.add('jadi');
    }
    if (hemat || !adaIO) {
      bingkai.forEach(function (b) { b.classList.add('jadi'); });
    } else {
      var pengamat = new IntersectionObserver(function (isi) {
        var n = 0;
        isi.forEach(function (x) {
          if (!x.isIntersecting) return;
          jadikan(x.target, (n++ % 4) * 0.14);
          pengamat.unobserve(x.target);
        });
      }, { threshold: 0.2 });
      bingkai.forEach(function (b) { pengamat.observe(b); });
    }

    // -- Saring: coret silang yang keluar, kembangkan lagi yang masuk --
    // bersama.js sudah memberi .is-tersaring; di sini hanya animasinya.
    var tampil = bingkai.slice();   // yang tampil setelah saringan terakhir
    var tundaSaring = null;
    function bereskan() {
      clearTimeout(tundaSaring);
      bingkai.forEach(function (b) { b.classList.remove('keluar', 'coret-x', 'tunggu'); });
    }
    document.addEventListener('tema:saring', function () {
      bereskan();
      var sebelum = tampil;
      tampil = bingkai.filter(function (b) { return !b.classList.contains('is-tersaring'); });
      if (hemat) return;
      var keluar = sebelum.filter(function (b) { return tampil.indexOf(b) === -1; });
      var masuk = tampil.filter(function (b) { return sebelum.indexOf(b) === -1; });
      // .keluar membuatnya tampil lagi sebentar (lalu ukurannya bisa dibaca).
      keluar.forEach(function (b) { b.classList.add('keluar'); });
      keluar.forEach(gambarCoret);
      if (keluar.length) {
        void kisi.offsetWidth;   // gaya awal garis dulu, baru digambar
        keluar.forEach(function (b) { b.classList.add('coret-x'); });
        masuk.forEach(function (b) { b.classList.add('tunggu'); });
      }
      tundaSaring = setTimeout(function () {
        bereskan();
        masuk.forEach(function (b) { b.classList.remove('jadi'); });
        void kisi.offsetWidth;   // paksa gaya pucat sebelum berkembang lagi
        masuk.forEach(function (b, n) { jadikan(b, Math.min(n, 8) * 0.09); });
      }, keluar.length ? 560 : 0);
    });

    // -- Kaca pembesar mengikuti kursor (hanya mouse di layar lebar) --
    var lup = lembar.querySelector('[data-lup]');
    if (!lup) return;
    var bisaLup = window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 821px)');
    var fotoLup = null, lupX = 0, lupY = 0, antri = false, ZOOM = 2.6;
    function sembunyi() {
      fotoLup = null;
      lup.classList.remove('aktif');
      lembar.classList.remove('ada-lup');
    }
    function gambarLup() {
      antri = false;
      if (!fotoLup) return;
      var img = fotoLup.querySelector('img');
      if (!img) return;
      var r = img.getBoundingClientRect(), rl = lembar.getBoundingClientRect();
      var nw = img.naturalWidth || r.width || 1, nh = img.naturalHeight || r.height || 1;
      // Gambar tampil utuh (contain), jadi skalanya yang terkecil.
      var s = Math.min(r.width / nw, r.height / nh), rw = nw * s, rh = nh * s;
      var ox = (r.width - rw) / 2, oy = (r.height - rh) / 2;
      var x = lupX - r.left, y = lupY - r.top, L = lup.offsetWidth;
      lup.style.backgroundSize = (rw * ZOOM).toFixed(1) + 'px ' + (rh * ZOOM).toFixed(1) + 'px';
      lup.style.backgroundPosition = (L / 2 - (x - ox) * ZOOM).toFixed(1) + 'px ' + (L / 2 - (y - oy) * ZOOM).toFixed(1) + 'px';
      lup.style.transform = 'translate3d(' + (lupX - rl.left - L / 2).toFixed(1) + 'px,' + (lupY - rl.top - L / 2).toFixed(1) + 'px,0)';
    }
    kisi.addEventListener('pointermove', function (e) {
      if (!bisaLup.matches || e.pointerType !== 'mouse') return;
      var foto = e.target.closest ? e.target.closest('.foto') : null;
      if (!foto) { if (fotoLup) sembunyi(); return; }
      if (foto !== fotoLup) {
        fotoLup = foto;
        var besar = foto.getAttribute('data-besar') || '';
        lup.style.backgroundImage = besar ? 'url("' + besar.replace(/["\\]/g, '\\$&') + '")' : 'none';
        lup.classList.add('aktif');
        lembar.classList.add('ada-lup');
      }
      lupX = e.clientX; lupY = e.clientY;
      if (!antri) { antri = true; requestAnimationFrame(gambarLup); }
    });
    kisi.addEventListener('pointerleave', sembunyi);
    window.addEventListener('scroll', function () { if (fotoLup) sembunyi(); }, { passive: true });
  }

  // ---------- Toolbox: kenop timer ----------
  function kenopTimer() {
    var dial = semua('.dial');
    if (!dial.length) return;
    if (hemat || !adaIO) {
      dial.forEach(function (d) { d.classList.add('jalan'); });
      return;
    }
    var pengamat = new IntersectionObserver(function (isi) {
      isi.forEach(function (x) {
        if (!x.isIntersecting) return;
        x.target.classList.add('jalan');
        pengamat.unobserve(x.target);
      });
    }, { threshold: 0.4 });
    dial.forEach(function (d) { pengamat.observe(d); });
  }

  // ---------- Formulir: amplop menutup saat dikirim ----------
  // Pengiriman tetap biasa (POST lalu kembali ke /#contact); amplop hanya
  // menutup selama menunggu jawaban server.
  function amplop() {
    var wadah = document.querySelector('[data-amplop]');
    var form = wadah ? wadah.querySelector('form') : null;
    if (!form) return;
    form.addEventListener('submit', function () {
      wadah.classList.add('terkirim');
    });
    // Kembali lewat tombol Back (bfcache): buka lagi amplopnya.
    window.addEventListener('pageshow', function (e) {
      if (e.persisted) wadah.classList.remove('terkirim');
    });
  }
})();
