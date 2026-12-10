// Tema studio-gelap: kisi karya bergaya masonry (gambar karya tampil utuh, tidak
// terpotong). Saring, popup karya, menu ponsel, dan .muncul ditangani bersama.js.
(function () {
  'use strict';

  // Masonry urut baris untuk kisi karya: kisi berupa grid dengan baris 4px
  // (.masonri di gaya.css), tiap butir diberi grid-row-end: span N sesuai
  // tingginya, jadi gambar karya tampil utuh dengan tinggi aslinya.
  // ResizeObserver menghitung ulang saat gambar selesai dimuat, lebar
  // layar berubah, atau butir muncul lagi setelah saringan.
  // Jarak tegak = column-gap kisi. Tanpa ResizeObserver: grid biasa.
  function masonri(kisi, pilih) {
    if (!kisi || !('ResizeObserver' in window)) return function () {};
    var SATUAN = 4;
    var butir = Array.prototype.slice.call(kisi.querySelectorAll(pilih));
    kisi.classList.add('masonri');
    var atur = function (el) {
      if (el.classList.contains('is-tersaring')) return;
      var jarak = parseFloat(getComputedStyle(kisi).columnGap) || 0;
      var g = getComputedStyle(el);
      var tinggi = el.offsetHeight + (parseFloat(g.marginTop) || 0) + (parseFloat(g.marginBottom) || 0);
      el.style.gridRowEnd = 'span ' + Math.max(1, Math.ceil((tinggi + jarak) / SATUAN));
    };
    var semua = function () { butir.forEach(atur); };
    var ro = new ResizeObserver(function (entri) {
      entri.forEach(function (e) { atur(e.target); });
    });
    butir.forEach(function (el) { ro.observe(el); });
    document.addEventListener('tema:saring', semua);
    return semua;
  }

  function siap(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  siap(function () {
    masonri(document.querySelector('#portfolio .kisi'), '.karya');
  });
})();
