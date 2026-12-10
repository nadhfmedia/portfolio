// Tema Senja: langit senja -> malam saat digulir, pita cakrawala yang
// berhenti di luar layar, dan pita karya horizontal (seret, roda
// tetikus, tombol geser, bilah kemajuan) di layar lebar.
// Saring, popup karya, menu ponsel, dan .muncul sudah ditangani
// bersama.js; skrip ini tidak menulis ulang itu.
(function () {
  'use strict';

  var akar = document.documentElement;
  var GERAK = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function siap(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  siap(function () {
    // ---------- Langit: senja -> malam saat digulir ----------
    var lapisSenja = document.querySelector('[data-lapis-senja]');
    var lapisMalam = document.querySelector('[data-lapis-malam]');
    var matahari = document.querySelector('[data-matahari]');
    var g1 = document.querySelector('[data-g1]');
    var jarakGulir = 1;
    var tinggiLayar = window.innerHeight;
    var antreLangit = false;

    function gambarLangit() {
      antreLangit = false;
      if (!lapisSenja || !lapisMalam) return;
      var p = Math.min(1, Math.max(0, window.scrollY / jarakGulir));
      var malam = Math.min(1, p * 1.25);
      lapisMalam.style.opacity = malam.toFixed(3);
      lapisSenja.style.opacity = (1 - malam * 0.72).toFixed(3);
      if (GERAK) {
        // Matahari turun dan mengecil; gumpal oranye ikut bergeser.
        if (matahari) {
          matahari.style.transform = 'translate3d(' + (-p * 18).toFixed(2) + 'vw,' +
            (p * tinggiLayar * 0.9).toFixed(1) + 'px,0) scale(' + (1 - p * 0.35).toFixed(3) + ')';
        }
        if (g1) g1.style.transform = 'translate3d(0,' + (p * tinggiLayar * 0.35).toFixed(1) + 'px,0)';
      }
    }
    function ukurLangit() {
      tinggiLayar = window.innerHeight;
      jarakGulir = Math.max(1, akar.scrollHeight - tinggiLayar);
      gambarLangit();
    }
    window.addEventListener('scroll', function () {
      if (!antreLangit) { antreLangit = true; window.requestAnimationFrame(gambarLangit); }
    }, { passive: true });
    window.addEventListener('resize', ukurLangit);
    window.addEventListener('load', ukurLangit);
    ukurLangit();

    // Tab disembunyikan: semua gerak latar dihentikan.
    document.addEventListener('visibilitychange', function () {
      akar.classList.toggle('diam', document.hidden);
    });

    // ---------- Pita cakrawala berhenti saat di luar layar ----------
    var cakrawala = document.querySelector('[data-cakrawala]');
    if (cakrawala && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (isi) {
        cakrawala.classList.toggle('henti', !isi[0].isIntersecting);
      }).observe(cakrawala);
    }

    // ---------- Pita karya ----------
    var strip = document.querySelector('[data-strip]');
    if (!strip) return;
    var semua = Array.prototype.slice.call(strip.querySelectorAll('.karya'));
    var geser = document.querySelector('[data-geser]');
    var jempol = geser ? geser.querySelector('[data-jempol]') : null;
    var kiri = geser ? geser.querySelector('[data-geser-arah="-1"]') : null;
    var kanan = geser ? geser.querySelector('[data-geser-arah="1"]') : null;
    var modePita = window.matchMedia('(min-width: 761px)');
    var cara = GERAK ? 'smooth' : 'auto';

    function tampil(el) { return !el.classList.contains('is-tersaring'); }

    // Ritme naik-turun seperti gelombang, hanya untuk kartu yang tampil.
    function aturRitme() {
      var n = 0;
      semua.forEach(function (el) {
        if (!tampil(el)) return;
        el.classList.toggle('turun', n % 2 === 1);
        el.style.setProperty('--i', String(n % 4));
        n++;
      });
    }

    var antreJempol = false;
    function gambarJempol() {
      antreJempol = false;
      if (!geser || !modePita.matches) return;
      var maks = strip.scrollWidth - strip.clientWidth;
      var p = maks > 0 ? strip.scrollLeft / maks : 0;
      if (jempol) {
        var ruang = jempol.parentNode.clientWidth - jempol.offsetWidth;
        jempol.style.transform = 'translate3d(' + (p * ruang).toFixed(1) + 'px,0,0)';
      }
      if (kiri) kiri.disabled = strip.scrollLeft <= 2;
      if (kanan) kanan.disabled = strip.scrollLeft >= maks - 2;
    }
    // Bilah & tombol geser hanya tampil di mode pita dan kalau memang
    // ada yang bisa digeser.
    function ukurJempol() {
      if (!geser) return;
      var maks = strip.scrollWidth - strip.clientWidth;
      geser.hidden = !(modePita.matches && maks > 4);
      if (geser.hidden) return;
      if (jempol) {
        var rasio = Math.min(1, strip.clientWidth / Math.max(1, strip.scrollWidth));
        jempol.style.width = (rasio * 100).toFixed(2) + '%';
      }
      gambarJempol();
    }
    var antreUkur = null;
    function ukurNanti() {
      if (antreUkur) return;
      antreUkur = window.requestAnimationFrame(function () { antreUkur = null; ukurJempol(); ukurLangit(); });
    }

    strip.addEventListener('scroll', function () {
      if (!antreJempol && modePita.matches) { antreJempol = true; window.requestAnimationFrame(gambarJempol); }
    }, { passive: true });
    window.addEventListener('resize', ukurNanti);
    window.addEventListener('load', ukurNanti);
    if (modePita.addEventListener) modePita.addEventListener('change', ukurNanti);
    else if (modePita.addListener) modePita.addListener(ukurNanti);
    // Lebar kartu baru diketahui setelah gambarnya dimuat.
    strip.addEventListener('load', ukurNanti, true);

    function langkah() {
      var k = null;
      for (var n = 0; n < semua.length; n++) { if (tampil(semua[n])) { k = semua[n]; break; } }
      var lebar = k ? (k.offsetWidth + 22) * 2 : 600;
      return Math.min(lebar, strip.clientWidth * 0.8);
    }
    if (kiri) kiri.addEventListener('click', function () { strip.scrollBy({ left: -langkah(), behavior: cara }); });
    if (kanan) kanan.addEventListener('click', function () { strip.scrollBy({ left: langkah(), behavior: cara }); });

    // Roda tetikus vertikal -> gulir horizontal, selama pita masih bisa
    // bergeser ke arah itu (di ujung, halaman bergulir seperti biasa).
    strip.addEventListener('wheel', function (e) {
      if (!modePita.matches || e.ctrlKey) return;
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      var maks = strip.scrollWidth - strip.clientWidth;
      var d = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY;
      if ((d > 0 && strip.scrollLeft < maks - 1) || (d < 0 && strip.scrollLeft > 1)) {
        e.preventDefault();
        strip.scrollLeft += d;
      }
    }, { passive: false });

    // Seret dengan tetikus.
    var seret = null;
    var baruDiseret = false;
    strip.addEventListener('pointerdown', function (e) {
      if (!modePita.matches || e.pointerType !== 'mouse' || e.button !== 0) return;
      seret = { x: e.clientX, awal: strip.scrollLeft, id: e.pointerId, gerak: false };
    });
    strip.addEventListener('pointermove', function (e) {
      if (!seret) return;
      var dx = e.clientX - seret.x;
      if (!seret.gerak && Math.abs(dx) > 6) {
        seret.gerak = true;
        strip.classList.add('seret');
        try { strip.setPointerCapture(seret.id); } catch (err) { /* abaikan */ }
      }
      if (seret.gerak) strip.scrollLeft = seret.awal - dx;
    });
    function lepas() {
      if (!seret) return;
      baruDiseret = seret.gerak;
      strip.classList.remove('seret');
      seret = null;
      setTimeout(function () { baruDiseret = false; }, 0);
    }
    strip.addEventListener('pointerup', lepas);
    strip.addEventListener('pointercancel', lepas);
    strip.addEventListener('lostpointercapture', lepas);
    // Klik yang mengakhiri seretan tidak membuka popup karya (bersama.js
    // mendengarkan klik di document, jadi dihentikan di sini).
    strip.addEventListener('click', function (e) {
      if (!baruDiseret) return;
      e.preventDefault();
      e.stopPropagation();
    }, true);
    // Jangan biarkan peramban menyeret tautan/gambar sebagai berkas.
    strip.addEventListener('dragstart', function (e) { e.preventDefault(); });

    // Setelah disaring: susun ulang gelombang, kembali ke awal pita.
    document.addEventListener('tema:saring', function () {
      aturRitme();
      strip.scrollLeft = 0;
      ukurNanti();
    });

    aturRitme();
    ukurJempol();
  });
})();
