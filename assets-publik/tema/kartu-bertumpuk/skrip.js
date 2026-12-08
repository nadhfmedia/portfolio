// Perilaku khusus tema Kartu Bertumpuk:
//   1. Tumpukan kartu karya di hero: kartu teratas bisa digeser (seret
//      ke kiri/kanan) atau dikocok dengan tombol / panah keyboard.
//      Klik biasa pada kartu teratas membuka popup galeri (bersama.js,
//      lewat data-lampu). Tumpukan ikut saringan kategori.
//   2. Kisi karya: efek miring 3D saat kursor bergerak, dan kartu kolom
//      kanan diturunkan (.geser) menurut karya yang sedang tampil.
(function () {
  'use strict';

  var hematGerak = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var LAMA_TERBANG = 450;   // ms, samakan dengan transisi .kartu di gaya.css
  var BATAS_SERET = 90;     // px geser minimal untuk membuang kartu

  function siap(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  function tidakTersaring(el) {
    return !el.classList.contains('is-tersaring');
  }

  siap(function () {
    // ---------- Tumpukan kartu ----------
    var dek = document.querySelector('[data-dek]');
    if (dek) {
      var urutan = Array.prototype.slice.call(dek.querySelectorAll('.kartu'));
      var petunjuk = document.querySelector('[data-petunjuk]');
      var sibuk = false;

      var tampil = function () { return urutan.filter(tidakTersaring); };

      // Beri tiap kartu posisinya di tumpukan (0 = teratas). Hanya tiga
      // teratas yang terlihat; yang keempat siap muncul (transparan),
      // sisanya display:none supaya gambarnya belum dimuat.
      var atur = function () {
        urutan.forEach(function (k) {
          if (!tidakTersaring(k)) k.removeAttribute('data-i');
        });
        var t = tampil();
        t.forEach(function (k, i) {
          k.setAttribute('data-i', String(i));
          k.style.setProperty('--i', String(Math.min(i, 4)));
          k.classList.toggle('belakang', i >= 3);
          k.classList.toggle('jauh', i >= 4);
          if (i === 0) {
            k.removeAttribute('tabindex');
            k.removeAttribute('aria-hidden');
          } else {
            k.setAttribute('tabindex', '-1');
            k.setAttribute('aria-hidden', 'true');
          }
        });
        if (petunjuk) petunjuk.hidden = t.length < 2;
      };

      // Buang kartu teratas ke kiri (arah < 0) atau kanan, lalu pindahkan
      // ke dasar tumpukan.
      var kocok = function (arah) {
        var t = tampil();
        if (sibuk || t.length < 2) return;
        sibuk = true;
        var atas = t[0];
        var fokusDiDek = dek.contains(document.activeElement);
        atas.classList.add(arah > 0 ? 'terbang-kanan' : 'terbang');
        setTimeout(function () {
          urutan.splice(urutan.indexOf(atas), 1);
          urutan.push(atas);
          atas.classList.remove('terbang', 'terbang-kanan');
          atur();
          var baru = tampil()[0];
          if (fokusDiDek && baru) baru.focus({ preventScroll: true });
          sibuk = false;
        }, hematGerak ? 0 : LAMA_TERBANG);
      };

      atur();

      var tombolKocok = document.querySelector('[data-kocok]');
      if (tombolKocok) tombolKocok.addEventListener('click', function () { kocok(-1); });

      dek.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowLeft') { e.preventDefault(); kocok(-1); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); kocok(1); }
      });

      // Seret kartu teratas. touch-action: pan-y di .dek membuat geser
      // tegak tetap menggulir halaman.
      var seret = null;
      var abaikanKlik = false;

      dek.addEventListener('pointerdown', function (e) {
        if (sibuk || (e.pointerType === 'mouse' && e.button !== 0)) return;
        var atas = tampil()[0];
        if (!atas || !atas.contains(e.target)) return;
        seret = { kartu: atas, id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, jalan: false };
      });

      dek.addEventListener('pointermove', function (e) {
        if (!seret || e.pointerId !== seret.id) return;
        var dx = e.clientX - seret.x;
        var dy = e.clientY - seret.y;
        if (!seret.jalan) {
          if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return;
          seret.jalan = true;
          seret.kartu.classList.add('seret');
          try { dek.setPointerCapture(e.pointerId); } catch (galat) { /* abaikan */ }
        }
        seret.dx = dx;
        seret.kartu.style.transform = 'translate(' + dx + 'px, ' + (dy * 0.2) + 'px) rotate(' + (dx * 0.06) + 'deg)';
      });

      var selesai = function (e) {
        if (!seret || e.pointerId !== seret.id) return;
        var s = seret;
        seret = null;
        if (!s.jalan) return;
        abaikanKlik = true;
        setTimeout(function () { abaikanKlik = false; }, 0);
        s.kartu.classList.remove('seret');
        s.kartu.style.transform = '';
        if (e.type === 'pointerup' && Math.abs(s.dx) > BATAS_SERET) kocok(s.dx > 0 ? 1 : -1);
      };
      dek.addEventListener('pointerup', selesai);
      dek.addEventListener('pointercancel', selesai);

      // Klik yang mengakhiri seretan jangan sampai membuka popup.
      dek.addEventListener('click', function (e) {
        if (!abaikanKlik) return;
        abaikanKlik = false;
        e.preventDefault();
        e.stopPropagation();
      }, true);

      document.addEventListener('tema:saring', atur);
    }

    // ---------- Kisi karya ----------
    var kisi = document.querySelector('[data-kisi]');
    if (!kisi) return;
    var karya = Array.prototype.slice.call(kisi.querySelectorAll('.karya'));

    var aturGeser = function () {
      karya.filter(tidakTersaring).forEach(function (k, i) {
        k.classList.toggle('geser', i % 2 === 1);
      });
    };
    aturGeser();
    document.addEventListener('tema:saring', aturGeser);

    if (!hematGerak && window.matchMedia('(hover: hover)').matches) {
      karya.forEach(function (k) {
        k.addEventListener('mousemove', function (e) {
          var r = k.getBoundingClientRect();
          var x = (e.clientX - r.left) / r.width;
          var y = (e.clientY - r.top) / r.height;
          k.style.transform = 'rotateY(' + ((x - 0.5) * 10) + 'deg) rotateX(' + ((0.5 - y) * 8) + 'deg)';
          k.style.setProperty('--mx', (x * 100) + '%');
          k.style.setProperty('--my', (y * 100) + '%');
        });
        k.addEventListener('mouseleave', function () { k.style.transform = ''; });
      });
    }
  });
})();
