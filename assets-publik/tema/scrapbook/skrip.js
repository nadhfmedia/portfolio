// Tema Scrapbook: potongan papan gabus yang bisa digeser, dan animasi
// "jatuh lalu ditempel kembali" saat karya disaring.
// Saring, popup karya, menu ponsel, dan .muncul sudah ditangani
// bersama.js; skrip ini hanya menambah perilaku khusus tema.
(function () {
  'use strict';

  var hematGerak = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var layarHp = window.matchMedia('(max-width: 720px)');

  function siap(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  // Sudut "acak" yang tetap: dihitung dari indeks, bukan Math.random,
  // supaya gerakannya sama setiap kali.
  function sudut(i, maks) {
    var rentang = maks * 2 + 1;
    return (((i * 37 + 11) % rentang) - maks) + 'deg';
  }

  // ---------- Papan gabus: potongan bisa digeser (layar lebar saja) ----------
  function pasangPapan() {
    var papan = document.querySelector('[data-papan]');
    if (!papan) return;
    var zAtas = 10;
    var seret = null;
    var barusDiseret = false;

    papan.addEventListener('pointerdown', function (e) {
      var el = e.target.closest ? e.target.closest('.potongan') : null;
      if (!el || layarHp.matches || e.button > 0) return;
      seret = { el: el, id: e.pointerId, x0: e.clientX, y0: e.clientY, l0: el.offsetLeft, t0: el.offsetTop, gerak: false };
      el.style.zIndex = String(++zAtas);
    });

    papan.addEventListener('pointermove', function (e) {
      if (!seret || e.pointerId !== seret.id) return;
      var dx = e.clientX - seret.x0;
      var dy = e.clientY - seret.y0;
      var el = seret.el;
      if (!seret.gerak) {
        if (Math.abs(dx) + Math.abs(dy) < 6) return;
        seret.gerak = true;
        el.classList.add('diseret');
        try { el.setPointerCapture(e.pointerId); } catch (_) { /* abaikan */ }
      }
      e.preventDefault();
      // Dibatasi di dalam papan; disimpan dalam persen agar ikut lebar papan.
      var L = papan.clientWidth;
      var T = papan.clientHeight;
      var kiri = Math.max(0, Math.min(L - el.offsetWidth, seret.l0 + dx));
      var atas = Math.max(0, Math.min(T - el.offsetHeight, seret.t0 + dy));
      el.style.left = (kiri / L * 100).toFixed(2) + '%';
      el.style.top = (atas / T * 100).toFixed(2) + '%';
    });

    function lepas() {
      if (!seret) return;
      if (seret.gerak) {
        seret.el.classList.remove('diseret');
        barusDiseret = true;
        setTimeout(function () { barusDiseret = false; }, 0);
      }
      seret = null;
    }
    papan.addEventListener('pointerup', lepas);
    papan.addEventListener('pointercancel', lepas);
    window.addEventListener('pointerup', lepas);

    // Klik yang mengakhiri seretan tidak boleh membuka popup karya
    // (popup dibuka bersama.js lewat klik di document).
    papan.addEventListener('click', function (e) {
      if (!barusDiseret) return;
      e.preventDefault();
      e.stopPropagation();
    }, true);

    // Seret bawaan peramban untuk tautan/gambar dimatikan.
    papan.addEventListener('dragstart', function (e) { e.preventDefault(); });
  }

  // ---------- Saring: cetakan jatuh, lalu yang cocok ditempel kembali ----------
  function pasangSaring() {
    var kisi = document.querySelector('[data-kisi-karya]');
    if (!kisi) return;
    var cetak = Array.prototype.slice.call(kisi.querySelectorAll('.cetak'));
    function tampak() {
      return cetak.filter(function (c) { return !c.classList.contains('is-tersaring'); });
    }
    function sama(a, b) {
      if (a.length !== b.length) return false;
      for (var n = 0; n < a.length; n++) if (a[n] !== b[n]) return false;
      return true;
    }
    function bersihkan() {
      cetak.forEach(function (c) { c.classList.remove('jatuh', 'kembali', 'tunggu'); });
    }

    var tampakLama = tampak();
    var penghitung = null;

    kisi.addEventListener('animationend', function (e) {
      if (e.animationName === 'kembali' && e.target.classList) e.target.classList.remove('kembali');
    });

    document.addEventListener('tema:saring', function () {
      window.clearTimeout(penghitung);
      var sekarang = tampak();
      if (hematGerak || sama(sekarang, tampakLama)) {
        bersihkan();
        tampakLama = sekarang;
        return;
      }
      bersihkan();

      // 1) Semua cetakan yang tadinya tampak "jatuh" dari halaman.
      var lama = tampakLama;
      lama.forEach(function (c, n) {
        c.style.setProperty('--jr', sudut(cetak.indexOf(c), 28));
        c.style.setProperty('--tunda-j', (Math.min(n, 20) * 0.03).toFixed(2) + 's');
        c.classList.add('jatuh');
      });
      // Cetakan yang baru akan tampil ditahan dulu sampai yang lama jatuh.
      sekarang.forEach(function (c) {
        if (lama.indexOf(c) === -1) c.classList.add('tunggu');
      });
      tampakLama = sekarang;

      // 2) Yang cocok ditempel kembali satu per satu.
      penghitung = window.setTimeout(function () {
        var n = 0;
        cetak.forEach(function (c) {
          c.classList.remove('jatuh', 'tunggu');
          if (c.classList.contains('is-tersaring')) return;
          c.style.setProperty('--jr', sudut(cetak.indexOf(c) + 5, 14));
          c.style.setProperty('--tunda-j', (Math.min(n++, 20) * 0.06).toFixed(2) + 's');
          void c.offsetWidth;
          c.classList.add('kembali');
        });
      }, 480 + Math.min(lama.length, 20) * 30);
    });
  }

  siap(function () {
    pasangPapan();
    pasangSaring();
  });
})();
