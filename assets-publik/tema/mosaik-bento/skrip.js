// Perilaku khusus tema Mosaik Bento:
//   1. Petak "Featured work" di hero berganti gambar tiap beberapa detik.
//   2. Ukuran petak mosaik karya (besar/tinggi/lebar) disusun ulang
//      menurut karya yang sedang tampil (setelah disaring) dan jumlah
//      kolom saat ini, lalu ujung kisi ditambal supaya tidak berlubang.
// Saring, popup galeri, menu, dan efek muncul ditangani bersama.js.
(function () {
  'use strict';

  var hematGerak = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function siap(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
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
    var mosaik = document.querySelector('[data-mosaik]');
    if (!mosaik) return;

    var POLA = ['tinggi', 'besar', '', '', 'lebar', '', 'besar', '', 'tinggi', '', '', '', ''];
    var UKURAN = { '': [1, 1], tinggi: [1, 2], lebar: [2, 1], besar: [2, 2] };
    var PILIHAN = ['', 'lebar', 'tinggi', 'besar'];
    var semua = Array.prototype.slice.call(mosaik.querySelectorAll('.karya'));

    function jumlahKolom() {
      var kol = getComputedStyle(mosaik).gridTemplateColumns.split(' ').filter(Boolean).length;
      return kol || 4;
    }

    // Tiru penempatan "grid-auto-flow: dense": tiap petak masuk ke celah
    // pertama yang muat, dihitung dari kiri atas. Hasilnya jumlah sel
    // kosong di dalam kisi (termasuk baris terakhir).
    function hitungLubang(daftar, kol) {
      var isi = [];
      var tinggiKisi = 0;
      function bebas(r, c, w, h) {
        for (var y = r; y < r + h; y++) {
          for (var x = c; x < c + w; x++) {
            if (x >= kol || (isi[y] && isi[y][x])) return false;
          }
        }
        return true;
      }
      daftar.forEach(function (u) {
        var w = Math.min(UKURAN[u][0], kol);
        var h = UKURAN[u][1];
        for (var r = 0; ; r++) {
          for (var c = 0; c <= kol - w; c++) {
            if (bebas(r, c, w, h)) {
              for (var y = r; y < r + h; y++) {
                isi[y] = isi[y] || [];
                for (var x = c; x < c + w; x++) isi[y][x] = true;
              }
              tinggiKisi = Math.max(tinggiKisi, r + h);
              return;
            }
          }
        }
      });
      var kosong = 0;
      for (var y = 0; y < tinggiKisi; y++) {
        for (var x = 0; x < kol; x++) if (!(isi[y] && isi[y][x])) kosong++;
      }
      return kosong;
    }

    // Ubah ukuran beberapa petak terakhir sampai kisi rata.
    function rapikan(daftar, kol) {
      var terbaik = hitungLubang(daftar, kol);
      for (var ulang = 0; ulang < 2 && terbaik > 0; ulang++) {
        for (var i = daftar.length - 1; i >= Math.max(0, daftar.length - 8) && terbaik > 0; i--) {
          var asal = daftar[i];
          for (var p = 0; p < PILIHAN.length; p++) {
            if (PILIHAN[p] === asal) continue;
            daftar[i] = PILIHAN[p];
            var l = hitungLubang(daftar, kol);
            if (l < terbaik) { terbaik = l; break; }
            daftar[i] = asal;
          }
        }
      }
      return daftar;
    }

    var kolomTerakhir = 0;
    function susun() {
      var kol = jumlahKolom();
      kolomTerakhir = kol;
      var tampil = semua.filter(function (el) { return !el.classList.contains('is-tersaring'); });
      var ukuran = tampil.map(function (el, i) { return POLA[i % POLA.length]; });
      rapikan(ukuran, kol);
      tampil.forEach(function (el, i) {
        el.classList.remove('besar', 'tinggi', 'lebar');
        if (ukuran[i]) el.classList.add(ukuran[i]);
      });
    }

    susun();
    document.addEventListener('tema:saring', susun);

    var tunda = null;
    window.addEventListener('resize', function () {
      clearTimeout(tunda);
      tunda = setTimeout(function () {
        if (jumlahKolom() !== kolomTerakhir) susun();
      }, 150);
    });
  });
})();
