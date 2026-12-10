// Perilaku khusus tema Y2K Krom (dipindahkan dari skrip sebaris
// redesain/opsi-13-y2k-krom.html). Menu ponsel, saring, muncul saat
// digulir, dan popup karya sudah ditangani bersama.js.
(function () {
  'use strict';

  var akar = document.documentElement;
  var GERAK = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var BISA_HOVER = window.matchMedia('(hover: hover)').matches;
  // Di layar sentuh, kilau holo bergerak sendiri pelan-pelan.
  if (!BISA_HOVER) akar.classList.add('otomatis');

  function siap(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  function dua(n) { return (n < 10 ? '0' : '') + n; }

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
    var dalamBingkai = akar.classList.contains('dalam-bingkai');

    // ---------- Posisi pointer untuk latar dan teks krom ----------
    if (BISA_HOVER && GERAK && !dalamBingkai) {
      var px = 0.5, py = 0.5, antre = false;
      window.addEventListener('pointermove', function (e) {
        px = e.clientX / window.innerWidth;
        py = e.clientY / window.innerHeight;
        if (antre) return;
        antre = true;
        window.requestAnimationFrame(function () {
          akar.style.setProperty('--mx', px.toFixed(3));
          akar.style.setProperty('--my', py.toFixed(3));
          antre = false;
        });
      }, { passive: true });
    }

    // ---------- Hero: pemutar karya unggulan ----------
    var pemutar = document.querySelector('[data-pemutar]');
    if (pemutar) {
      var layar = pemutar.querySelector('[data-layar]');
      var gambar = Array.prototype.slice.call(layar.querySelectorAll('img'));
      var lcd = pemutar.querySelector('[data-lcd]');
      var lcdNo = pemutar.querySelector('[data-lcd-no]');
      var lcdJudul = pemutar.querySelector('[data-lcd-judul]');
      var tombolPutar = pemutar.querySelector('[data-p-putar]');
      var tombolMundur = pemutar.querySelector('[data-p-mundur]');
      var tombolMaju = pemutar.querySelector('[data-p-maju]');
      var jumlah = gambar.length;
      var iSorot = 0;
      var jalan = GERAK && !dalamBingkai && jumlah > 1;
      var pewaktu = null;

      // Gambar selain yang pertama baru dimuat saat dibutuhkan.
      function muat(i) {
        var g = gambar[(i + jumlah) % jumlah];
        if (g && !g.getAttribute('src') && g.getAttribute('data-src')) {
          g.src = g.getAttribute('data-src');
        }
        return g;
      }

      function tulisLcd() {
        lcdNo.textContent = (jalan ? '▶ ' : '❚❚ ') + dua(iSorot + 1) + '/' + dua(jumlah);
      }

      function tampilSorot(n) {
        iSorot = (n + jumlah) % jumlah;
        var baru = muat(iSorot);
        muat(iSorot + 1);
        function tukar() {
          gambar.forEach(function (g) {
            var aktif = g === baru;
            g.classList.toggle('aktif', aktif);
            g.alt = aktif ? (g.getAttribute('data-judul') || '') : '';
          });
        }
        if (baru.complete) tukar();
        else {
          baru.addEventListener('load', tukar, { once: true });
          baru.addEventListener('error', tukar, { once: true });
        }

        var judul = baru.getAttribute('data-judul') || '';
        // Klik layar membuka popup galeri bersama di karya yang tampil.
        layar.setAttribute('data-lampu', baru.getAttribute('data-indeks'));
        layar.setAttribute('href', baru.getAttribute('data-penuh') || layar.getAttribute('href'));
        layar.setAttribute('aria-label', 'Open featured work: ' + judul);
        lcdJudul.textContent = judul;
        tulisLcd();
      }

      function aturPutar() {
        window.clearInterval(pewaktu);
        if (jalan) pewaktu = window.setInterval(function () { tampilSorot(iSorot + 1); }, 3400);
        if (tombolPutar) {
          tombolPutar.setAttribute('aria-label', jalan ? 'Pause slideshow' : 'Play slideshow');
          tombolPutar.querySelector('use').setAttribute('href', jalan ? '#x-jeda' : '#i-main');
        }
        lcd.setAttribute('aria-live', jalan ? 'off' : 'polite');
        tulisLcd();
      }

      if (jumlah > 1) {
        muat(1);
        tombolMundur.addEventListener('click', function () { tampilSorot(iSorot - 1); aturPutar(); });
        tombolMaju.addEventListener('click', function () { tampilSorot(iSorot + 1); aturPutar(); });
        tombolPutar.addEventListener('click', function () { jalan = !jalan; aturPutar(); });
        // Jeda selagi tab tidak terlihat supaya tidak boros.
        document.addEventListener('visibilitychange', function () {
          if (document.hidden) window.clearInterval(pewaktu);
          else aturPutar();
        });
      }
      aturPutar();
    }

    // ---------- Karya: kilau foil dan kemiringan mengikuti pointer ----------
    var kisiKarya = document.querySelector('[data-kisi-karya]');
    // Kisi karya masonry: gambar utuh dengan tinggi asli.
    masonri(kisiKarya, '.kartu-holo');
    if (kisiKarya && BISA_HOVER) {
      kisiKarya.addEventListener('pointermove', function (e) {
        var b = e.target.closest('.kartu-holo');
        if (!b) return;
        var k = b.firstElementChild;
        var r = k.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width;
        var y = (e.clientY - r.top) / r.height;
        k.style.setProperty('--px', (x * 100).toFixed(1) + '%');
        k.style.setProperty('--py', (y * 100).toFixed(1) + '%');
        if (GERAK) {
          k.style.setProperty('--rx', ((0.5 - y) * 14).toFixed(2) + 'deg');
          k.style.setProperty('--ry', ((x - 0.5) * 16).toFixed(2) + 'deg');
        }
      });
      kisiKarya.addEventListener('pointerout', function (e) {
        var b = e.target.closest('.kartu-holo');
        if (!b || b.contains(e.relatedTarget)) return;
        var k = b.firstElementChild;
        ['--px', '--py', '--rx', '--ry'].forEach(function (v) { k.style.removeProperty(v); });
      });
    }

    // ---------- Saring: kartu yang lolos "dikocok" masuk ----------
    // bersama.js sudah menyembunyikan kartu yang tidak cocok
    // (.is-tersaring); di sini hanya animasi masuknya.
    document.addEventListener('tema:saring', function () {
      if (!kisiKarya) return;
      kisiKarya.querySelectorAll('.kartu-holo').forEach(function (k) {
        k.classList.remove('kocok');
        if (k.classList.contains('is-tersaring')) return;
        // Kartu yang baru tampil tidak perlu menunggu pengamat gulir.
        k.classList.add('tampak');
        k.style.transitionDelay = '0s';
        if (GERAK) {
          void k.offsetWidth;
          k.classList.add('kocok');
        }
      });
    });

    // ---------- Tentang: kartu anggota miring mengikuti mouse ----------
    var idWadah = document.querySelector('[data-id-wadah]');
    var kartuId = document.querySelector('[data-kartu-id]');
    if (idWadah && kartuId && BISA_HOVER) {
      idWadah.addEventListener('pointermove', function (e) {
        var r = idWadah.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width;
        var y = (e.clientY - r.top) / r.height;
        kartuId.style.setProperty('--px', (x * 100).toFixed(1) + '%');
        kartuId.style.setProperty('--py', (y * 100).toFixed(1) + '%');
        if (GERAK) {
          kartuId.style.setProperty('--ry', ((x - 0.5) * 22).toFixed(2) + 'deg');
          kartuId.style.setProperty('--rx', ((0.5 - y) * 16).toFixed(2) + 'deg');
        }
      });
      idWadah.addEventListener('pointerleave', function () {
        ['--px', '--py', '--rx', '--ry'].forEach(function (v) { kartuId.style.removeProperty(v); });
      });
    }
  });
})();
