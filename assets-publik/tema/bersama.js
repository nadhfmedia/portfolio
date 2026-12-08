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
    var tombolMenu = document.querySelector('[data-menu-tombol]');
    function aturMenu(buka) {
      document.body.classList.toggle('menu-terbuka', buka);
      if (tombolMenu) tombolMenu.setAttribute('aria-expanded', String(buka));
    }
    if (tombolMenu) {
      tombolMenu.setAttribute('aria-expanded', 'false');
      tombolMenu.addEventListener('click', function () {
        aturMenu(!document.body.classList.contains('menu-terbuka'));
      });
    }
    document.querySelectorAll('[data-menu] a').forEach(function (a) {
      a.addEventListener('click', function () { aturMenu(false); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') aturMenu(false);
    });

    // ---------- Muncul saat digulir ----------
    var muncul = document.querySelectorAll('.muncul');
    if (hematGerak || !('IntersectionObserver' in window)) {
      muncul.forEach(function (el) { el.classList.add('tampak'); });
    } else {
      var pengamat = new IntersectionObserver(function (isi) {
        isi.forEach(function (x) {
          if (x.isIntersecting) {
            x.target.classList.add('tampak');
            pengamat.unobserve(x.target);
          }
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
      muncul.forEach(function (el) { pengamat.observe(el); });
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
        document.querySelectorAll('[data-kelas]').forEach(function (el) {
          var cocok = saringAktif === '*' || el.getAttribute('data-kelas') === saringAktif;
          el.classList.toggle('is-tersaring', !cocok);
        });
        document.dispatchEvent(new CustomEvent('tema:saring', { detail: { kelas: saringAktif } }));
      });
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

    function tampilkan(p) {
      if (!daftar.length) return;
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
      media.appendChild(el);

      hitung.textContent = (posisi + 1) + ' / ' + daftar.length;
      judul.textContent = k.judul || '';
      sub.textContent = [k.kategori, k.subjudul].filter(Boolean).join(' · ');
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
      if (!lampu.open) lampu.showModal();
      document.body.classList.add('lampu-terbuka');
      tampilkan(daftar.indexOf(i));
    }

    function tutup() {
      if (lampu.open) lampu.close();
    }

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

    sebelum.addEventListener('click', function () { tampilkan(posisi - 1); });
    sesudah.addEventListener('click', function () { tampilkan(posisi + 1); });
    lampu.querySelector('[data-lampu-tutup]').addEventListener('click', tutup);

    // Klik di latar gelap (di luar panggung, keterangan, dan deretan
    // mini) menutup popup.
    lampu.addEventListener('click', function (e) {
      if (e.target === lampu || e.target === panggung) tutup();
    });

    lampu.addEventListener('keydown', function (e) {
      if (e.target && e.target.tagName === 'VIDEO' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); tampilkan(posisi - 1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); tampilkan(posisi + 1); }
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
        tampilkan(posisi + (dx < 0 ? 1 : -1));
      }
    }, { passive: true });
  });
})();
