// Latar 3D tema Animasi 3D: bentuk-bentuk mengkilap yang melayang,
// bergerak saat digulir dan mengikuti mouse. Modul ini memakai three.js
// lokal (tanpa CDN / importmap).
//
// - Tanpa WebGL: modul berhenti diam-diam; kanvas tetap transparan dan
//   latar gradasi body yang terlihat.
// - prefers-reduced-motion, atau di iframe pratinjau panel admin
//   (html.dalam-bingkai): hanya satu bingkai yang digambar (latar statis),
//   digambar ulang saat ukuran jendela berubah.
// - Saat tab tersembunyi, putaran render berhenti.
import * as THREE from '/assets-publik/tema/vendor/three/three.module.js';
import { RoomEnvironment } from '/assets-publik/tema/vendor/three/RoomEnvironment.js';
import { RoundedBoxGeometry } from '/assets-publik/tema/vendor/three/RoundedBoxGeometry.js';

const kanvas = document.getElementById('ruang');
const akar = document.documentElement;

function dalamBingkai() {
  if (akar.classList.contains('dalam-bingkai')) return true;
  try { return window.self !== window.top; } catch (e) { return true; }
}

function adaWebGL() {
  try {
    const c = document.createElement('canvas');
    const gl = window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'));
    if (!gl) return false;
    // Lepaskan konteks uji supaya tidak memakan jatah konteks WebGL.
    const lepas = gl.getExtension('WEBGL_lose_context');
    if (lepas) lepas.loseContext();
    return true;
  } catch (e) {
    return false;
  }
}

function mulai() {
  const hp = matchMedia('(max-width: 720px)').matches;
  // "hidup" = boleh beranimasi terus. Kalau tidak, cukup gambar satu bingkai.
  const hidup = !matchMedia('(prefers-reduced-motion: reduce)').matches && !dalamBingkai();

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: kanvas, antialias: true, alpha: true, powerPreference: hidup ? 'high-performance' : 'low-power' });
  } catch (e) {
    akar.classList.add('tanpa-webgl');
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, hp ? 1.5 : 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0, 16);
  const TAN = Math.tan(THREE.MathUtils.degToRad(17.5));

  const aksen = getComputedStyle(akar).getPropertyValue('--aksen').trim() || '#7c5cff';
  const bahan = {
    aksen: new THREE.MeshPhysicalMaterial({ color: aksen, metalness: 0.15, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08, iridescence: 0.5 }),
    krom: new THREE.MeshPhysicalMaterial({ color: 0x1c1c28, metalness: 1, roughness: 0.18 }),
    mutiara: new THREE.MeshPhysicalMaterial({ color: 0xe9e6ff, metalness: 0.35, roughness: 0.12, iridescence: 1, iridescenceIOR: 1.6, iridescenceThicknessRange: [250, 900], clearcoat: 1 }),
    putih: new THREE.MeshPhysicalMaterial({ color: 0xf2f1f7, roughness: 0.3, clearcoat: 0.7 }),
  };

  // [geometri, bahan, x (bagian dari setengah lebar layar), y, z, skala]
  const BENTUK = [
    [new THREE.TorusKnotGeometry(0.9, 0.32, 180, 24), 'aksen', 0.78, 1.6, -1, 1],
    [new THREE.IcosahedronGeometry(1.1, 0), 'krom', -0.82, 2.4, -3, 1],
    [new THREE.SphereGeometry(1, 48, 48), 'mutiara', -0.6, -2.2, 1, 1.15],
    [new RoundedBoxGeometry(1.5, 1.5, 1.5, 6, 0.28), 'putih', 0.9, -4.6, -4, 0.9],
    [new THREE.TorusGeometry(0.95, 0.34, 32, 96), 'aksen', -0.88, -7.2, -2, 1],
    [new THREE.OctahedronGeometry(1, 0), 'aksen', 0.7, -9.8, -5, 1.1],
    [new THREE.CapsuleGeometry(0.5, 1.2, 12, 32), 'krom', -0.72, 7.6, -1.5, 1],
    [new THREE.SphereGeometry(1, 48, 48), 'mutiara', 0.82, 5.2, -2.5, 1.4],
    [new THREE.ConeGeometry(0.9, 1.6, 48), 'putih', -0.92, 10.2, -4.5, 1],
    [new THREE.DodecahedronGeometry(0.9, 0), 'aksen', 0.6, 9.4, 0, 0.8],
  ];
  const RENTANG = 24;
  const benda = BENTUK.map(([geo, nama, x, y, z, s], i) => {
    const m = new THREE.Mesh(geo, bahan[nama]);
    m.scale.setScalar(s * (hp ? 0.62 : 1));
    m.userData = {
      x, y, z,
      laju: 0.35 + (z + 5) * 0.09,
      putar: new THREE.Vector3(0.2 + (i % 3) * 0.12, 0.3 + (i % 4) * 0.1, 0.05 * (i % 2)),
      fase: i * 1.7,
    };
    m.rotation.set(i, i * 2, 0);
    scene.add(m);
    return m;
  });

  // Bintik-bintik partikel di kejauhan
  const jumlahTitik = hp ? 260 : 520;
  const posisi = new Float32Array(jumlahTitik * 3);
  for (let i = 0; i < jumlahTitik; i++) {
    posisi[i * 3] = (Math.random() - 0.5) * 40;
    posisi[i * 3 + 1] = (Math.random() - 0.5) * 30;
    posisi[i * 3 + 2] = -8 - Math.random() * 14;
  }
  const geoTitik = new THREE.BufferGeometry();
  geoTitik.setAttribute('position', new THREE.BufferAttribute(posisi, 3));
  const titik = new THREE.Points(geoTitik, new THREE.PointsMaterial({ color: 0xffffff, size: 0.06, transparent: true, opacity: 0.55, sizeAttenuation: true, depthWrite: false }));
  scene.add(titik);

  const lampuAksen = new THREE.PointLight(aksen, 90, 0, 2);
  lampuAksen.position.set(-6, 4, 6);
  const lampuBiru = new THREE.PointLight(0x22d3ee, 60, 0, 2);
  lampuBiru.position.set(7, -4, 5);
  const matahari = new THREE.DirectionalLight(0xffffff, 1.2);
  matahari.position.set(3, 6, 8);
  scene.add(lampuAksen, lampuBiru, matahari);

  let lebarSetengah = 1;
  function ukur() {
    const l = window.innerWidth, t = window.innerHeight;
    renderer.setSize(l, t, false);
    camera.aspect = l / t;
    camera.updateProjectionMatrix();
    lebarSetengah = camera.position.z * TAN * camera.aspect;
  }
  ukur();

  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  if (hidup) {
    window.addEventListener('pointermove', (e) => {
      mouse.tx = e.clientX / window.innerWidth - 0.5;
      mouse.ty = e.clientY / window.innerHeight - 0.5;
    }, { passive: true });
  }

  function bungkus(v) { return ((v % RENTANG) + RENTANG * 1.5) % RENTANG - RENTANG / 2; }

  let waktu = 0, lalu = performance.now();
  function gambar(kini) {
    const dt = Math.min((kini - lalu) / 1000, 0.05);
    lalu = kini;
    if (hidup) waktu += dt;
    // Latar statis tidak ikut bergeser saat digulir.
    const gulir = hidup ? window.scrollY / window.innerHeight * camera.position.z * TAN * 2 : 0;
    mouse.x += (mouse.tx - mouse.x) * 0.05;
    mouse.y += (mouse.ty - mouse.y) * 0.05;
    const putar = hidup ? dt : 0;
    for (const m of benda) {
      const u = m.userData;
      const lebarDiZ = lebarSetengah * (camera.position.z - u.z) / camera.position.z;
      m.position.set(
        u.x * lebarDiZ + mouse.x * (u.z + 6) * 0.25,
        bungkus(u.y + gulir * u.laju) + Math.sin(waktu * 0.8 + u.fase) * 0.25 - mouse.y * (u.z + 6) * 0.15,
        u.z
      );
      m.rotation.x += u.putar.x * putar;
      m.rotation.y += u.putar.y * putar;
      m.rotation.z += u.putar.z * putar;
    }
    titik.rotation.y = waktu * 0.01 + mouse.x * 0.1;
    titik.position.y = gulir * 0.12;
    renderer.render(scene, camera);
    if (!kanvas.classList.contains('siap')) kanvas.classList.add('siap');
  }

  // Satu bingkai saja (latar statis).
  function gambarSekali() {
    requestAnimationFrame((kini) => { lalu = kini; gambar(kini); });
  }

  if (!hidup) {
    gambarSekali();
    window.addEventListener('resize', () => { ukur(); gambarSekali(); });
    return;
  }

  // Putaran render; berhenti saat tab tersembunyi.
  let idPutaran = 0;
  function putaran(kini) {
    gambar(kini);
    idPutaran = requestAnimationFrame(putaran);
  }
  function jalankan() {
    if (idPutaran || document.hidden) return;
    lalu = performance.now();
    idPutaran = requestAnimationFrame(putaran);
  }
  function hentikan() {
    if (idPutaran) cancelAnimationFrame(idPutaran);
    idPutaran = 0;
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hentikan();
    else jalankan();
  });
  window.addEventListener('resize', ukur);

  // Kalau konteks WebGL hilang (mis. GPU sibuk), berhenti dan tampilkan
  // latar statis; lanjutkan lagi saat konteks pulih.
  kanvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    hentikan();
    kanvas.classList.remove('siap');
  });
  kanvas.addEventListener('webglcontextrestored', jalankan);

  jalankan();
}

if (kanvas && adaWebGL()) {
  try {
    mulai();
  } catch (e) {
    // Gagal menyiapkan adegan: biarkan latar statis CSS.
    akar.classList.add('tanpa-webgl');
  }
} else {
  akar.classList.add('tanpa-webgl');
}
