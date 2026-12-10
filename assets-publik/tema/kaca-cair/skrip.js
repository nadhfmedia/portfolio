// Perilaku khusus tema Kaca Cair. Menu ponsel, penanda menu aktif,
// saring, popup karya, dan "muncul saat digulir" sudah ditangani
// bersama.js; di sini hanya:
//   - lensa pembesar yang melayang di gelembung potret hero,
//   - ubin karya yang miring ke arah kursor (dengan kilau ikut bergerak),
//   - pantulan warna karya di tepi kaca ubin (layar lebar saja),
//   - sakelar kaca di kartu layanan yang menyala saat masuk layar,
//   - menu dok ponsel tertutup saat mengetuk di luar dok,
//   - semua animasi dijeda saat tab tersembunyi.
(function () {
  'use strict';

  var akar = document.documentElement;
  var hematGerak = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var dalamBingkai = akar.classList.contains('dalam-bingkai');
  var GERAK = !hematGerak && !dalamBingkai;
  var PENUNJUK = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  function siap(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  siap(function () {
    // ---------- Lensa pembesar pada gelembung potret ----------
    var lensa = null;
    var foto = document.querySelector('[data-gelembung-foto]');
    var lup = document.querySelector('[data-lup]');
    if (foto && lup) {
      var lupImg = lup.querySelector('img');
      var PERBESAR = 1.6;
      var P = 0, D = 0;
      lensa = { x: 0, y: 0, tx: 0, ty: 0, ikut: false, jalan: false, tampak: true };

      var batasi = function (x, y) {
        // Lensa tetap di dalam lingkaran foto.
        var r = P / 2 - D / 2 - 4, cx = x + D / 2 - P / 2, cy = y + D / 2 - P / 2;
        var d = Math.sqrt(cx * cx + cy * cy);
        if (d > r && d > 0) { cx *= r / d; cy *= r / d; }
        return [cx + P / 2 - D / 2, cy + P / 2 - D / 2];
      };
      var taruhLensa = function () {
        var b = batasi(lensa.x, lensa.y), lx = b[0], ly = b[1];
        lup.style.transform = 'translate3d(' + lx.toFixed(2) + 'px,' + ly.toFixed(2) + 'px,0)';
        var c = D / 2, px = lx + c, py = ly + c;
        lupImg.style.transform = 'translate3d(' + (c - PERBESAR * px).toFixed(2) + 'px,' +
          (c - PERBESAR * py).toFixed(2) + 'px,0) scale(' + PERBESAR + ')';
      };
      var ukurLensa = function () {
        P = foto.clientWidth;
        D = lup.offsetWidth;
        if (!P || !D) return;
        lupImg.style.width = P + 'px';
        lupImg.style.height = P + 'px';
        // Titik awal: sekitar wajah, 57% / 47% dari potongan foto.
        lensa.tx = P * .57 - D / 2;
        lensa.ty = P * .47 - D / 2;
        if (!lensa.jalan) { lensa.x = lensa.tx; lensa.y = lensa.ty; taruhLensa(); }
      };
      var langkahLensa = function (waktu) {
        if (!lensa.jalan) return;
        if (!lensa.ikut) {
          // Melayang pelan mengitari wajah.
          var t = waktu / 1000;
          lensa.tx = P * .57 - D / 2 + Math.cos(t * .5) * P * .07;
          lensa.ty = P * .5 - D / 2 + Math.sin(t * .7) * P * .06;
        }
        lensa.x += (lensa.tx - lensa.x) * .09;
        lensa.y += (lensa.ty - lensa.y) * .09;
        taruhLensa();
        requestAnimationFrame(langkahLensa);
      };
      lensa.mulai = function () {
        if (!GERAK || lensa.jalan || !lensa.tampak || document.hidden) return;
        lensa.jalan = true;
        requestAnimationFrame(langkahLensa);
      };
      lensa.henti = function () { lensa.jalan = false; };

      ukurLensa();
      akar.classList.add('lensa-siap');
      if ('ResizeObserver' in window) new ResizeObserver(ukurLensa).observe(foto);
      else window.addEventListener('resize', ukurLensa);
      // Foto belum termuat saat skrip jalan: ukur ulang setelahnya.
      var fotoImg = foto.querySelector('img');
      if (fotoImg && !fotoImg.complete) fotoImg.addEventListener('load', ukurLensa);

      if (PENUNJUK) {
        var gelembung = document.querySelector('[data-gelembung]') || foto;
        gelembung.addEventListener('pointermove', function (e) {
          var r = foto.getBoundingClientRect();
          lensa.ikut = true;
          lensa.tx = e.clientX - r.left - D / 2;
          lensa.ty = e.clientY - r.top - D / 2;
          if (!lensa.jalan) { lensa.x = lensa.tx; lensa.y = lensa.ty; taruhLensa(); }
        });
        gelembung.addEventListener('pointerleave', function () { lensa.ikut = false; });
      }
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (isi) {
          lensa.tampak = isi[0].isIntersecting;
          if (lensa.tampak) lensa.mulai(); else lensa.henti();
        }).observe(foto);
      } else {
        lensa.mulai();
      }
    }

    // ---------- Ubin karya ----------
    var galeri = document.querySelector('[data-galeri]');

    // Pantulan warna karya di tepi kaca (hanya layar lebar; di ponsel
    // tidak dibuat sama sekali supaya hemat).
    if (galeri && window.matchMedia('(min-width: 761px)').matches) {
      galeri.querySelectorAll('.ubin').forEach(function (ubin) {
        var asli = ubin.querySelector('.ubin-jendela img');
        if (!asli) return;
        var pantul = document.createElement('span');
        pantul.className = 'ubin-pantul';
        pantul.setAttribute('aria-hidden', 'true');
        var g = document.createElement('img');
        g.src = asli.getAttribute('src');
        g.alt = '';
        g.loading = 'lazy';
        g.decoding = 'async';
        pantul.appendChild(g);
        ubin.insertBefore(pantul, ubin.firstChild);
      });
    }

    // Ubin miring ke arah kursor (desktop saja), kilau ikut bergerak.
    if (galeri && PENUNJUK && GERAK) {
      var aktif = null;
      var miring = { rx: 0, ry: 0, trx: 0, try_: 0, kx: 0, ky: 0 };
      var jalanMiring = false;
      var lepasUbin = function (el) { el.style.transform = ''; el.style.willChange = ''; };
      var langkahMiring = function () {
        if (!aktif) { jalanMiring = false; return; }
        miring.rx += (miring.trx - miring.rx) * .14;
        miring.ry += (miring.try_ - miring.ry) * .14;
        aktif.el.style.transform = 'rotateX(' + miring.rx.toFixed(2) + 'deg) rotateY(' + miring.ry.toFixed(2) + 'deg) translateZ(0)';
        if (aktif.kilap) aktif.kilap.style.transform = 'translate3d(' + miring.kx.toFixed(1) + 'px,' + miring.ky.toFixed(1) + 'px,0)';
        if (aktif.lepas && Math.abs(miring.rx) < .05 && Math.abs(miring.ry) < .05) {
          lepasUbin(aktif.el);
          aktif = null;
          jalanMiring = false;
          return;
        }
        requestAnimationFrame(langkahMiring);
      };
      galeri.addEventListener('pointermove', function (e) {
        var t = e.target.closest('.ubin');
        if (!t) return;
        if (!aktif || aktif.el !== t) {
          if (aktif) lepasUbin(aktif.el);
          aktif = { el: t, kilap: t.querySelector('.kilap'), lepas: false };
          miring.rx = 0;
          miring.ry = 0;
          t.style.willChange = 'transform';
        }
        aktif.lepas = false;
        var r = t.getBoundingClientRect();
        var nx = (e.clientX - r.left) / r.width - .5;
        var ny = (e.clientY - r.top) / r.height - .5;
        // Ubin tinggi dimiringkan lebih sedikit supaya tidak berlebihan.
        var skala = Math.min(1, 420 / Math.max(r.height, 1));
        miring.trx = -ny * 9 * skala;
        miring.try_ = nx * 11;
        miring.kx = e.clientX - r.left;
        miring.ky = e.clientY - r.top;
        if (!jalanMiring) { jalanMiring = true; requestAnimationFrame(langkahMiring); }
      });
      galeri.addEventListener('pointerout', function (e) {
        var t = e.target.closest('.ubin');
        if (!t || !aktif || aktif.el !== t || t.contains(e.relatedTarget)) return;
        aktif.lepas = true;
        miring.trx = 0;
        miring.try_ = 0;
      });
      // Popup karya terbuka: kembalikan ubin ke posisi datar.
      galeri.addEventListener('click', function () {
        if (aktif) { aktif.lepas = true; miring.trx = 0; miring.try_ = 0; }
      });
    }

    // ---------- Sakelar layanan menyala saat masuk layar ----------
    var layanan = document.querySelectorAll('.layanan');
    if (layanan.length && 'IntersectionObserver' in window) {
      akar.classList.add('sakelar-siap');
      var pengamat = new IntersectionObserver(function (isi) {
        isi.forEach(function (x) {
          if (!x.isIntersecting) return;
          var el = x.target;
          var i = parseFloat(getComputedStyle(el).getPropertyValue('--i')) || 0;
          setTimeout(function () { el.classList.add('nyala'); }, GERAK ? 450 + i * 160 : 0);
          pengamat.unobserve(el);
        });
      }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
      layanan.forEach(function (el) { pengamat.observe(el); });
    }

    // ---------- Menu dok ponsel: ketuk di luar dok untuk menutup ----------
    var dok = document.querySelector('.dok');
    var tombolMenu = document.querySelector('[data-menu-tombol]');
    if (dok && tombolMenu) {
      document.addEventListener('click', function (e) {
        var badan = document.body;
        if (!badan.classList.contains('menu-terbuka') || badan.classList.contains('menu-menutup')) return;
        if (dok.contains(e.target)) return;
        tombolMenu.click();
      });
    }

    // ---------- Jeda saat tab tersembunyi ----------
    document.addEventListener('visibilitychange', function () {
      akar.classList.toggle('jeda', document.hidden);
      if (!lensa) return;
      if (document.hidden) lensa.henti(); else lensa.mulai();
    });
  });
})();
