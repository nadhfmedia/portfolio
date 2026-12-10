// Perilaku khusus tema Mosaik Bento:
//   1. Petak "Featured work" di hero berganti gambar tiap beberapa detik.
//   2. Kisi karya masonry: gambar utuh dengan tinggi asli; karya
//      landscape selebar dua kolom. Ikut saringan (tema:saring).
// Saring, popup galeri, menu, dan efek muncul ditangani bersama.js.
(function () {
  'use strict';

  var hematGerak = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function siap(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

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

  siap(function () {
    // ---------- Karya unggulan berganti ----------
    var unggulan = document.querySelector('[data-unggulan]');
    if (unggulan) {
      var gambar = Array.prototype.slice.call(unggulan.querySelectorAll('a[data-lampu]'));
      var ke = 0;
      var aturAktif = function (n) {
        gambar.forEach(function (a, i) {
          var aktif = i === n;
          a.classList.toggle('aktif', aktif);
          if (aktif) { a.removeAttribute('tabindex'); a.removeAttribute('aria-hidden'); }
          else { a.setAttribute('tabindex', '-1'); a.setAttribute('aria-hidden', 'true'); }
        });
      };
      var jeda = false;
      unggulan.addEventListener('mouseenter', function () { jeda = true; });
      unggulan.addEventListener('mouseleave', function () { jeda = false; });
      unggulan.addEventListener('focusin', function () { jeda = true; });
      unggulan.addEventListener('focusout', function () { jeda = false; });
      if (gambar.length > 1 && !hematGerak) {
        setInterval(function () {
          if (jeda || document.hidden) return;
          ke = (ke + 1) % gambar.length;
          aturAktif(ke);
        }, 3200);
      }
    }

    // ---------- Mosaik karya ----------
    // Gambar karya tampil utuh (tinggi asli) dalam kisi masonry. Supaya
    // tetap terasa 'bento', karya berformat lebar (landscape) dibuat
    // selebar dua kolom setelah gambarnya dimuat.
    var mosaik = document.querySelector('[data-mosaik]');
    if (!mosaik) return;

    var RASIO_LEBAR = 1.25;
    Array.prototype.slice.call(mosaik.querySelectorAll('.karya')).forEach(function (el) {
      var img = el.querySelector('img');
      if (!img) return;
      var cek = function () {
        if (img.naturalWidth && img.naturalHeight) {
          el.classList.toggle('lebar', img.naturalWidth / img.naturalHeight >= RASIO_LEBAR);
        }
      };
      if (img.complete) cek();
      img.addEventListener('load', cek);
    });

    masonri(mosaik, '.karya');
  });
})();
