// Tema Aurora: langit malam (kanvas aurora + bintang), kilau kaca yang
// mengikuti kursor, dan pemicu animasi garis Toolbox & Experience.
// Menu, saring, muncul-saat-digulir, dan popup karya ditangani bersama.js.
(function () {
  'use strict';

  var GERAK = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var akar = document.documentElement;

  function siap(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  siap(function () {
    // Pratinjau di iframe panel admin: cukup satu bingkai diam.
    var dalamBingkai = akar.classList.contains('dalam-bingkai');

    // =========================================================
    // Bintang: dua ubin acak (sekali gambar) dengan ukuran tak
    // sebanding, jadi pengulangannya tidak tampak seperti kisi.
    // =========================================================
    (function () {
      var lapis = document.querySelector('.bintang');
      if (!lapis) return;
      var dpr = Math.min(window.devicePixelRatio || 1, 2), benih = 11, sisa = 2, url = [];
      function acak() { benih = (benih * 16807) % 2147483647; return (benih - 1) / 2147483646; }
      [[560, 70, .08], [397, 26, .25]].forEach(function (u, n) {
        var c = document.createElement('canvas');
        c.width = c.height = Math.round(u[0] * dpr);
        var g = c.getContext('2d');
        if (!g) return;
        g.scale(dpr, dpr);
        for (var i = 0; i < u[1]; i++) {
          var besar = acak() < u[2];
          g.globalAlpha = besar ? .7 + acak() * .3 : .18 + acak() * .5;
          g.fillStyle = acak() < .3 ? '#cfe0ff' : '#ffffff';
          g.beginPath();
          g.arc(acak() * u[0], acak() * u[0], besar ? .85 + acak() * .55 : .35 + acak() * .45, 0, 6.2832);
          g.fill();
        }
        if (!c.toBlob) return;
        c.toBlob(function (b) {
          if (b) url[n] = 'url(' + URL.createObjectURL(b) + ')';
          if (--sisa === 0 && url[0] && url[1]) {
            lapis.style.backgroundImage = 'radial-gradient(120% 90% at 50% 0%, transparent 55%, rgba(2, 3, 8, .55)), ' + url[0] + ', ' + url[1];
            lapis.style.backgroundSize = '100% 100%, 560px 560px, 397px 397px';
          }
        });
      });
    })();

    // =========================================================
    // Aurora: satu kanvas kecil (lebar ~64-260 px) yang diregangkan
    // CSS ke layar penuh. Pita digambar sebagai deretan "sinar"
    // vertikal (sprite gradasi 4x128) dengan mode 'lighter'. ~30 fps,
    // berhenti saat tab tersembunyi atau popup karya terbuka.
    // =========================================================
    var kanvas = document.getElementById('aurora');
    var cx = kanvas ? kanvas.getContext('2d', { alpha: false }) : null;
    if (!cx) return;

    function hexRgb(h, cadangan) {
      h = String(h || '').trim();
      if (/^#[0-9a-f]{3}$/i.test(h)) h = '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3];
      if (!/^#[0-9a-f]{6}$/i.test(h)) return cadangan;
      var n = parseInt(h.slice(1), 16);
      return [n >> 16, (n >> 8) & 255, n & 255];
    }
    // Warna pita dibaca dari variabel CSS tema (--aksen, --a2, --a3).
    var gaya = getComputedStyle(akar);
    var warna = [
      hexRgb(gaya.getPropertyValue('--aksen'), [62, 242, 192]),
      hexRgb(gaya.getPropertyValue('--a2'), [56, 200, 255]),
      hexRgb(gaya.getPropertyValue('--a3'), [139, 108, 255])
    ];
    var sprite = warna.map(function (w) {
      var c = document.createElement('canvas');
      c.width = 4; c.height = 128;
      var g = c.getContext('2d');
      var s = w.join(',');
      var putih = w.map(function (v) { return Math.round(v + (255 - v) * .4); }).join(',');
      var gr = g.createLinearGradient(0, 0, 0, 128);
      gr.addColorStop(0, 'rgba(' + s + ',0)');
      gr.addColorStop(.5, 'rgba(' + s + ',.22)');
      gr.addColorStop(.84, 'rgba(' + s + ',.8)');
      gr.addColorStop(.92, 'rgba(' + putih + ',1)');
      gr.addColorStop(1, 'rgba(' + s + ',0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, 4, 128);
      return c;
    });

    // Tiga pita: posisi tepi bawah (y), amplitudo lipatan, kecepatan, panjang sinar
    var PITA = [
      { y: .36, amp: .07, k1: 5.2, k2: 11.5, s1: .11, s2: .07, f: 0, pj: .32, a: .5, w: 0, r1: 41, r2: 17, m: -.06, e: .8 },
      { y: .27, amp: .055, k1: 4.1, k2: 9.3, s1: -.08, s2: .1, f: 2.1, pj: .24, a: .4, w: 1, r1: 53, r2: 23, m: .16, e: 1.08 },
      { y: .18, amp: .05, k1: 3.3, k2: 8.1, s1: .06, s2: -.05, f: 4.2, pj: .2, a: .36, w: 2, r1: 37, r2: 29, m: .34, e: 1.12 }
    ];
    var W = 0, H = 0, lebarTerakhir = 0, tinggiTerakhir = 0, gradLangit = null;
    var naik = 0, naikTuju = 0, waktu = 40;

    function ukur() {
      var vw = window.innerWidth, vh = window.innerHeight;
      // Di ponsel tinggi jendela berubah saat bilah alamat muncul/hilang:
      // abaikan perubahan tinggi yang kecil supaya kanvas tidak digambar ulang.
      if (vw === lebarTerakhir && Math.abs(vh - tinggiTerakhir) < 120) return false;
      lebarTerakhir = vw; tinggiTerakhir = vh;
      W = Math.round(Math.min(260, Math.max(64, vw / 6)));
      H = Math.round(Math.min(420, W * (vh / vw)));
      kanvas.width = W; kanvas.height = H;
      gradLangit = cx.createLinearGradient(0, 0, 0, H);
      gradLangit.addColorStop(0, '#05070f');
      gradLangit.addColorStop(1, '#0a1020');
      return true;
    }

    function lukis(t) {
      cx.globalCompositeOperation = 'source-over';
      cx.globalAlpha = 1;
      cx.fillStyle = gradLangit;
      cx.fillRect(0, 0, W, H);
      cx.globalCompositeOperation = 'lighter';
      for (var n = 0; n < PITA.length; n++) {
        var p = PITA[n], spr = sprite[p.w];
        var awal = p.m + .08 * Math.sin(t * .031 + p.f), akhir = p.e + .08 * Math.sin(t * .027 + p.f * 1.7);
        for (var x = 0; x < W; x++) {
          var u = x / W;
          var e = (u - awal) / (akhir - awal);
          if (e <= 0 || e >= 1) continue;
          e = Math.sin(e * Math.PI);
          var y = (p.y - naik + p.amp * Math.sin(u * p.k1 + t * p.s1 + p.f) + p.amp * .45 * Math.sin(u * p.k2 - t * p.s2 + p.f * 2)) * H;
          var r = .5 + .5 * Math.sin(u * p.r1 + t * .7 + p.f) * Math.sin(u * p.r2 - t * .43);
          var pj = p.pj * H * (.62 + .55 * r);
          cx.globalAlpha = p.a * e * (.3 + .7 * r);
          cx.drawImage(spr, 0, 0, 4, 128, x, y - pj, 1, pj * 1.08);
        }
      }
    }

    var jalan = false, idBingkai = 0, terakhir = 0;
    function putar(kini) {
      idBingkai = requestAnimationFrame(putar);
      var dt = kini - terakhir;
      if (dt < 33) return;              // ~30 fps sudah cukup untuk gerak selambat ini
      terakhir = kini;
      waktu += Math.min(dt, 100) / 1000;
      naik += (naikTuju - naik) * .06;
      lukis(waktu);
    }
    function bolehJalan() {
      return GERAK && !dalamBingkai && !document.hidden && !document.body.classList.contains('lampu-terbuka');
    }
    function mulai() {
      if (jalan || !bolehJalan()) return;
      jalan = true; terakhir = performance.now();
      idBingkai = requestAnimationFrame(putar);
    }
    function henti() { jalan = false; cancelAnimationFrame(idBingkai); }
    function periksa() { if (bolehJalan()) mulai(); else henti(); }

    document.addEventListener('visibilitychange', periksa);
    // Popup karya menutupi langit dengan latar gelap: hentikan untuk hemat baterai.
    if ('MutationObserver' in window) {
      new MutationObserver(periksa).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    }

    var tundaUkur;
    window.addEventListener('resize', function () {
      clearTimeout(tundaUkur);
      tundaUkur = setTimeout(function () {
        if (ukur() && !jalan) { naik = naikTuju; lukis(waktu); }
      }, 150);
    });

    // Aurora sedikit naik dan meredup saat halaman digulir
    var gulirAntre = false;
    function cekLangit() {
      gulirAntre = false;
      var f = Math.min(window.scrollY / window.innerHeight, 1.5);
      naikTuju = f * .05;
      kanvas.style.opacity = (1 - Math.min(f, 1) * .3).toFixed(3);
      if (!jalan && GERAK && !dalamBingkai) { naik = naikTuju; lukis(waktu); }
    }
    window.addEventListener('scroll', function () {
      if (!gulirAntre) { gulirAntre = true; requestAnimationFrame(cekLangit); }
    }, { passive: true });

    ukur();
    cekLangit();
    naik = naikTuju;
    lukis(waktu);
    mulai();
  });

  siap(function () {
    // ---------- Kilau kaca mengikuti kursor (desktop saja) ----------
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      var kacaAktif = null, px = 0, py = 0, kilauAntre = false;
      document.addEventListener('pointermove', function (e) {
        var k = e.target && e.target.closest ? e.target.closest('.kilau') : null;
        if (!k) return;
        kacaAktif = k; px = e.clientX; py = e.clientY;
        if (kilauAntre) return;
        kilauAntre = true;
        requestAnimationFrame(function () {
          kilauAntre = false;
          var r = kacaAktif.getBoundingClientRect();
          kacaAktif.style.setProperty('--gx', (px - r.left).toFixed(0) + 'px');
          kacaAktif.style.setProperty('--gy', (py - r.top).toFixed(0) + 'px');
        });
      }, { passive: true });
    }

    // ---------- Garis Toolbox & garis waktu menyala saat terlihat ----------
    var sasaran = document.querySelectorAll('.ahli-daftar, .jejak-wadah');
    if (!GERAK || !('IntersectionObserver' in window)) {
      sasaran.forEach(function (el) { el.classList.add('tampak'); });
      return;
    }
    var pengamat = new IntersectionObserver(function (isi) {
      isi.forEach(function (x) {
        if (x.isIntersecting) { x.target.classList.add('tampak'); pengamat.unobserve(x.target); }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    sasaran.forEach(function (el) { pengamat.observe(el); });
  });
})();
