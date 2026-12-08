// Perilaku khusus tema Animasi 3D (selain latar three.js di latar.js):
// teks timbul mengikuti mouse, cincin karya yang mengorbit di hero,
// kartu layanan yang berbalik, coverflow karya, dan foto About yang miring.
// Popup galeri, saring, menu ponsel, dan .muncul ditangani bersama.js.
(function () {
  'use strict';

  var akar = document.documentElement;
  var GERAK = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var BISA_HOVER = window.matchMedia('(hover: hover)').matches;
  var DALAM_BINGKAI = akar.classList.contains('dalam-bingkai');
  try { if (window.self !== window.top) DALAM_BINGKAI = true; } catch (e) { DALAM_BINGKAI = true; }

  function siap(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  function dua(n) { return (n < 10 ? '0' : '') + n; }

  // Hentikan klik (tautan + popup bersama) yang sebenarnya akhir sebuah seretan.
  function tahanKlik(e) {
    e.preventDefault();
    e.stopPropagation();
  }

  siap(function () {
    // ---------- Arah teks timbul mengikuti mouse ----------
    if (BISA_HOVER && GERAK && !DALAM_BINGKAI) {
      window.addEventListener('pointermove', function (e) {
        var x = (e.clientX / window.innerWidth - 0.5) * -2;
        var y = (e.clientY / window.innerHeight - 0.5) * -2;
        akar.style.setProperty('--ex', (x * 1.2).toFixed(2) + 'px');
        akar.style.setProperty('--ey', (y * 1.2 + 0.4).toFixed(2) + 'px');
      }, { passive: true });
    }

    pasangOrbit();
    pasangPita();
    pasangLayanan();
    pasangFoto();
  });

  // ---------- Hero: cincin karya yang mengorbit ----------
  function pasangOrbit() {
    var panggung = document.querySelector('[data-panggung]');
    if (!panggung) return;
    var kartu = Array.prototype.slice.call(panggung.querySelectorAll('.orbit-kartu'));
    if (!kartu.length) return;

    var JEDA = 360 / kartu.length;
    // Di iframe pratinjau dan untuk pengguna yang minta gerak dikurangi,
    // cincin diam (tetap bisa diseret).
    var LAJU_DASAR = GERAK && !DALAM_BINGKAI ? 9 : 0;
    var sudut = 0, laju = 0, jari = 400, seret = null, tampak = true;
    var berjalan = false, waktuLalu = 0, abaikanKlik = false;

    function ukurJari() {
      var l = panggung.clientWidth;
      jari = Math.round(Math.min(Math.max(l * 0.4, 150), 430));
    }
    function tata() {
      for (var i = 0; i < kartu.length; i++) {
        var a = i * JEDA + sudut;
        var hadap = Math.cos(a * Math.PI / 180);
        kartu[i].style.transform = 'rotateY(' + a.toFixed(2) + 'deg) translateZ(' + jari + 'px)';
        kartu[i].style.opacity = (0.28 + 0.72 * (hadap + 1) / 2).toFixed(3);
      }
    }
    function perluJalan() {
      return tampak && !document.hidden && (seret || LAJU_DASAR !== 0 || Math.abs(laju) > 0.4);
    }
    function langkah(kini) {
      var dt = Math.min((kini - waktuLalu) / 1000, 0.05);
      waktuLalu = kini;
      if (!seret) {
        laju += (LAJU_DASAR - laju) * Math.min(dt * 1.6, 1);
        sudut += laju * dt;
      }
      tata();
      if (perluJalan()) window.requestAnimationFrame(langkah);
      else berjalan = false;
    }
    function jalan() {
      if (berjalan || !perluJalan()) return;
      berjalan = true;
      waktuLalu = performance.now();
      window.requestAnimationFrame(langkah);
    }

    ukurJari();
    tata();
    jalan();

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (isi) {
        tampak = isi[0].isIntersecting;
        jalan();
      }).observe(panggung);
    }
    document.addEventListener('visibilitychange', jalan);
    window.addEventListener('resize', function () { ukurJari(); tata(); });

    panggung.addEventListener('pointerdown', function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      seret = { x: e.clientX, x0: e.clientX, t: performance.now(), geser: 0 };
      abaikanKlik = false;
      laju = 0;
      panggung.classList.add('seret');
      jalan();
    });
    window.addEventListener('pointermove', function (e) {
      if (!seret) return;
      var dx = e.clientX - seret.x, kini = performance.now();
      sudut += dx * 0.32;
      laju = dx * 0.32 / Math.max((kini - seret.t) / 1000, 0.008);
      seret.x = e.clientX;
      seret.t = kini;
      seret.geser = Math.max(seret.geser, Math.abs(e.clientX - seret.x0));
      if (!berjalan) tata();
    });
    function lepas() {
      if (!seret) return;
      var s = seret;
      seret = null;
      panggung.classList.remove('seret');
      abaikanKlik = s.geser >= 6;
      laju = Math.max(-260, Math.min(260, laju));
      jalan();
    }
    window.addEventListener('pointerup', lepas);
    window.addEventListener('pointercancel', lepas);
    // Klik setelah menyeret tidak membuka popup.
    panggung.addEventListener('click', function (e) {
      if (abaikanKlik) { abaikanKlik = false; tahanKlik(e); }
    }, true);
    panggung.addEventListener('dragstart', function (e) { e.preventDefault(); });

    // Menggulir halaman ikut memberi dorongan ke cincin.
    var gulirLalu = window.scrollY;
    window.addEventListener('scroll', function () {
      var d = window.scrollY - gulirLalu;
      gulirLalu = window.scrollY;
      if (GERAK && !DALAM_BINGKAI && tampak && !seret) {
        laju += d * 0.9;
        jalan();
      }
    }, { passive: true });
  }

  // ---------- Karya: carousel 3D (coverflow) ----------
  function pasangPita() {
    var pita = document.querySelector('[data-pita]');
    if (!pita) return;
    var semua = Array.prototype.slice.call(pita.querySelectorAll('.karya'));
    if (!semua.length) return;

    var kendali = document.querySelector('[data-kendali]');
    var tMundur = document.querySelector('[data-mundur]');
    var tMaju = document.querySelector('[data-maju]');
    var ketJudul = document.querySelector('[data-ket-judul]');
    var ketInfo = document.querySelector('[data-ket-info]');

    pita.classList.add('pita-3d');
    if (kendali) kendali.hidden = false;

    var tampil = [], aktif = 0;

    function saring(kelas) {
      tampil = semua.filter(function (f) {
        return kelas === '*' || f.getAttribute('data-kelas') === kelas;
      });
      aktif = Math.max(0, Math.floor((tampil.length - 1) / 2));
    }

    function tata() {
      semua.forEach(function (f) {
        if (tampil.indexOf(f) < 0) {
          f.style.transform = '';
          f.style.visibility = '';
          f.classList.remove('tengah');
          f.setAttribute('tabindex', '-1');
        }
      });
      tampil.forEach(function (f, i) {
        var d = i - aktif, a = Math.abs(d), s = d > 0 ? 1 : (d < 0 ? -1 : 0);
        var x = a === 0 ? 0 : s * (62 + (a - 1) * 34);
        f.style.transform = 'translateX(calc(-50% + ' + x + '%)) translateZ(' + (-a * 190) + 'px) rotateY(' + (-s * Math.min(a, 1) * 44) + 'deg)';
        f.style.zIndex = String(50 - a);
        f.style.opacity = a > 3 ? '0' : '1';
        f.style.pointerEvents = a > 3 ? 'none' : '';
        // Kartu yang jauh tidak digambar sama sekali (hemat GPU).
        f.style.visibility = a > 3 ? 'hidden' : '';
        f.classList.toggle('tengah', d === 0);
        f.setAttribute('tabindex', d === 0 ? '0' : '-1');
        f.setAttribute('aria-hidden', a > 3 ? 'true' : 'false');
      });
      var t = tampil[aktif];
      if (ketJudul) ketJudul.textContent = t ? (t.getAttribute('data-judul') || '') : '';
      if (ketInfo) {
        var label = t ? (t.getAttribute('data-label') || '') : '';
        ketInfo.textContent = t ? (label ? label + ' · ' : '') + dua(aktif + 1) + ' / ' + dua(tampil.length) : '';
      }
      if (tMundur) tMundur.disabled = aktif <= 0;
      if (tMaju) tMaju.disabled = aktif >= tampil.length - 1;
    }

    function langkah(n) {
      if (!tampil.length) return;
      aktif = Math.max(0, Math.min(tampil.length - 1, aktif + n));
      tata();
    }

    if (tMundur) tMundur.addEventListener('click', function () { langkah(-1); });
    if (tMaju) tMaju.addEventListener('click', function () { langkah(1); });

    pita.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); langkah(-1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); langkah(1); }
      else if (e.key === 'Enter' && e.target === pita && tampil[aktif]) tampil[aktif].click();
    });

    // Geser untuk berpindah; ketuk kartu samping untuk menengahkannya;
    // ketuk kartu tengah untuk membuka popup galeri bersama.
    var awalGeser = null, abaikanKlik = false;
    pita.addEventListener('pointerdown', function (e) {
      awalGeser = e.clientX;
      abaikanKlik = false;
    });
    pita.addEventListener('pointerup', function (e) {
      if (awalGeser === null) return;
      var dx = e.clientX - awalGeser;
      awalGeser = null;
      if (Math.abs(dx) > 40) {
        abaikanKlik = true;
        langkah(dx < 0 ? 1 : -1);
      }
    });
    pita.addEventListener('pointercancel', function () { awalGeser = null; });
    pita.addEventListener('dragstart', function (e) { e.preventDefault(); });
    pita.addEventListener('click', function (e) {
      if (abaikanKlik) { abaikanKlik = false; tahanKlik(e); return; }
      var f = e.target.closest ? e.target.closest('.karya') : null;
      if (!f) return;
      var i = tampil.indexOf(f);
      if (i < 0) { tahanKlik(e); return; }
      if (i !== aktif) {
        tahanKlik(e);
        aktif = i;
        tata();
      }
      // Kartu tengah: biarkan bersama.js membuka popup.
    }, true);

    // Saringan kategori dari bersama.js.
    document.addEventListener('tema:saring', function (e) {
      saring(e.detail && e.detail.kelas ? e.detail.kelas : '*');
      tata();
    });

    saring('*');
    tata();
  }

  // ---------- Layanan: kartu berputar balik ----------
  function pasangLayanan() {
    var kisi = document.querySelector('[data-kisi-layanan]');
    if (!kisi) return;
    kisi.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.balik') : null;
      if (!b) return;
      b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'));
    });
  }

  // ---------- Tentang: kartu foto miring mengikuti mouse ----------
  function pasangFoto() {
    var ruang = document.querySelector('[data-ruang-foto]');
    var kartu = document.querySelector('[data-kartu-3d]');
    if (!ruang || !kartu || !BISA_HOVER || !GERAK || DALAM_BINGKAI) return;
    ruang.addEventListener('pointermove', function (e) {
      var r = ruang.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5;
      var y = (e.clientY - r.top) / r.height - 0.5;
      kartu.style.setProperty('--ry', (x * 30).toFixed(2) + 'deg');
      kartu.style.setProperty('--rx', (-y * 24).toFixed(2) + 'deg');
    });
    ruang.addEventListener('pointerleave', function () {
      kartu.style.removeProperty('--ry');
      kartu.style.removeProperty('--rx');
    });
  }
})();
