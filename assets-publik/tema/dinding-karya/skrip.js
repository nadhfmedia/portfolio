// Tema Dinding Karya: hentikan gerak dinding karya di hero selama hero
// tidak terlihat (sudah digulir lewat) atau tab sedang tidak dibuka,
// supaya peramban tidak terus menganimasikan puluhan gambar di latar.
// Klik karya di dinding (popup galeri) dan saringan ditangani bersama.js;
// dinding sengaja tidak punya data-kelas, jadi tidak ikut tersaring.
(function () {
  'use strict';

  function siap(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  siap(function () {
    var dinding = document.querySelector('[data-dinding]');
    if (!dinding) return;

    var terlihat = true;
    function perbarui() {
      dinding.classList.toggle('berhenti', !terlihat || document.hidden);
    }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (isi) {
        terlihat = isi[0].isIntersecting;
        perbarui();
      }).observe(dinding.parentNode);
    }
    document.addEventListener('visibilitychange', perbarui);
    perbarui();
  });
})();
