// Tema Gradasi Kaca: rel karya yang digeser ke samping.
// Saring, popup karya, menu ponsel, dan .muncul sudah ditangani
// bersama.js; skrip ini hanya mengurus tombol geser kiri/kanan.
(function () {
  'use strict';

  function siap(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  siap(function () {
    var rel = document.querySelector('[data-rel]');
    if (!rel) return;
    var tombol = document.querySelectorAll('[data-rel-geser]');
    var hematGerak = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var cara = hematGerak ? 'auto' : 'smooth';

    // Tombol dimatikan di ujung rel, dan disembunyikan bila semua karya
    // sudah muat tanpa perlu digeser.
    function perbarui() {
      var maks = rel.scrollWidth - rel.clientWidth;
      var perluGeser = maks > 4;
      tombol.forEach(function (b) {
        var arah = parseInt(b.getAttribute('data-rel-geser'), 10);
        b.hidden = !perluGeser;
        b.disabled = arah < 0 ? rel.scrollLeft <= 2 : rel.scrollLeft >= maks - 2;
      });
    }

    tombol.forEach(function (b) {
      b.addEventListener('click', function () {
        var arah = parseInt(b.getAttribute('data-rel-geser'), 10) || 1;
        rel.scrollBy({ left: arah * Math.min(rel.clientWidth * 0.8, 720), behavior: cara });
      });
    });

    // Panah kiri/kanan saat rel difokus.
    rel.addEventListener('keydown', function (e) {
      if (e.target !== rel) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        rel.scrollBy({ left: (e.key === 'ArrowRight' ? 1 : -1) * Math.min(rel.clientWidth * 0.8, 720), behavior: cara });
      }
    });

    var antre = null;
    rel.addEventListener('scroll', function () {
      if (antre) return;
      antre = window.requestAnimationFrame(function () { antre = null; perbarui(); });
    }, { passive: true });
    window.addEventListener('resize', perbarui);
    window.addEventListener('load', perbarui);

    // Setelah disaring, kembali ke awal rel.
    document.addEventListener('tema:saring', function () {
      rel.scrollTo({ left: 0, behavior: cara });
      perbarui();
    });

    perbarui();
  });
})();
