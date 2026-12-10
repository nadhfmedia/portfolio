// Tema Noir: sorotan kursor global (lensa yang menyingkap kisi), kilau
// di dalam kartu karya yang mengikuti kursor, penanda gambar karya yang
// sudah termuat (penahan tinggi masonry), dan jeda animasi saat tab
// tersembunyi. Saring, popup karya, menu ponsel, dan .muncul sudah
// ditangani bersama.js.
(function () {
  'use strict';

  var akar = document.documentElement;

  function siap(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  // Tab tersembunyi: semua putaran CSS berhenti (lihat .jeda di gaya.css).
  document.addEventListener('visibilitychange', function () {
    akar.classList.toggle('jeda', document.hidden);
  });

  siap(function () {
    var semuaKarya = Array.prototype.slice.call(document.querySelectorAll('.galeri .karya'));

    // ---------- Gambar karya termuat ----------
    // Sebelum termuat, .karya-media diberi tinggi minimum supaya kolom
    // masonry tidak melompat-lompat; setelahnya tinggi mengikuti gambar.
    semuaKarya.forEach(function (kartu) {
      var img = kartu.querySelector('.karya-media img');
      if (!img) { kartu.classList.add('termuat'); return; }
      function beres() { kartu.classList.add('termuat'); }
      function gagal() { kartu.classList.add('termuat', 'gagal'); }
      if (img.complete) {
        if (img.naturalWidth) beres(); else gagal();
      } else {
        img.addEventListener('load', beres, { once: true });
        img.addEventListener('error', gagal, { once: true });
      }
    });

    // ---------- Setelah disaring ----------
    // Karya yang baru tampil langsung dianggap "tampak" supaya tidak
    // tertinggal transparan (pengamat .muncul tidak melihat unsur yang
    // tadinya display:none).
    document.addEventListener('tema:saring', function () {
      semuaKarya.forEach(function (kartu) {
        if (!kartu.classList.contains('is-tersaring')) kartu.classList.add('tampak');
      });
    });

    // ---------- Sorotan: kursor global + kilau dalam kartu ----------
    // Hanya untuk mouse (pointer halus), dan tidak di kartu pratinjau
    // panel admin. Posisi digambar sekali per frame (rAF) dengan
    // transform saja.
    var halus = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    var sorot = document.querySelector('[data-sorot]');
    var kisi = document.querySelector('[data-sorot-kisi]');
    if (!halus || !sorot || !kisi || akar.classList.contains('dalam-bingkai')) return;

    var R = 320;            // jari-jari lensa (setengah dari 640px)
    var RK = 210;           // jari-jari kilau kartu (setengah dari 420px)
    var px = 0, py = 0, antre = false;
    var kilau = null, kx = 0, ky = 0;

    function gambar() {
      antre = false;
      sorot.style.transform = 'translate3d(' + (px - R) + 'px,' + (py - R) + 'px,0)';
      kisi.style.transform = 'translate3d(' + (R - px) + 'px,' + (R - py) + 'px,0)';
      if (kilau) kilau.style.transform = 'translate3d(' + (kx - RK) + 'px,' + (ky - RK) + 'px,0)';
    }

    window.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      px = e.clientX;
      py = e.clientY;
      var kartu = e.target && e.target.closest ? e.target.closest('.galeri .karya') : null;
      if (kartu) {
        var r = kartu.getBoundingClientRect();
        kilau = kartu.querySelector('.kilau');
        kx = px - r.left;
        ky = py - r.top;
      } else {
        kilau = null;
      }
      if (!sorot.classList.contains('nyala')) sorot.classList.add('nyala');
      if (!antre) { antre = true; window.requestAnimationFrame(gambar); }
    }, { passive: true });

    document.documentElement.addEventListener('pointerleave', function () {
      sorot.classList.remove('nyala');
    });
    window.addEventListener('blur', function () {
      sorot.classList.remove('nyala');
    });
  });
})();
