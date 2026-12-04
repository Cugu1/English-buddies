// English Buddies – 3D Leo ve Mia (three.js ile basit şekillerden yapılmış özgün karakterler)
// Ana sayfa şu komutları kullanır: Avatar.setChar("leo"|"mia"), Avatar.setState("idle"|"speaking"|"thinking"|"listening"), Avatar.pulse()
// Karakter seçimi sırası: 1) VRoid modeli (modeller/mia.vrm, modeller/leo.vrm) — ağız ve göz hareketli
//                         2) başka bir GLB modeli (modeller/mia.glb, modeller/leo.glb)
//                         3) yoksa basit şekillerden yapılmış karakterler
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { VRMLoaderPlugin, VRMUtils } from "@pixiv/three-vrm";

const canvas = document.getElementById("avatar");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
camera.position.set(0, -0.1, 6.6);
camera.lookAt(0, -0.45, 0);
scene.add(new THREE.HemisphereLight(0xffffff, 0x9aa3b5, 1.7));
const keyLight = new THREE.DirectionalLight(0xffffff, 1.5);
keyLight.position.set(2.5, 3, 4);
scene.add(keyLight);
const rim = new THREE.DirectionalLight(0xffffff, 0.6);
rim.position.set(-3, 1, -2);
scene.add(rim);

const mat = (c, rough = 0.7) => new THREE.MeshStandardMaterial({ color: c, roughness: rough });
const ball = (r, c, rough) => new THREE.Mesh(new THREE.SphereGeometry(r, 32, 24), mat(c, rough));

// ---------- Ev arka planları (Leo: oturma odası, Mia: sonbahar manzaralı çalışma odası) ----------
const box = (w, h, d, c, x, y, z, rough = 0.85) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c, rough)); m.position.set(x, y, z); return m;
};
function viewTexture(autumn) { // pencereden görünen manzara
  const cv = document.createElement("canvas"); cv.width = cv.height = 256;
  const g = cv.getContext("2d");
  const sky = g.createLinearGradient(0, 0, 0, 256);
  sky.addColorStop(0, autumn ? "#f4c095" : "#8ec9f2"); sky.addColorStop(1, autumn ? "#fbe6cf" : "#e3f3fb");
  g.fillStyle = sky; g.fillRect(0, 0, 256, 256);
  g.fillStyle = autumn ? "#b88c5f" : "#8cc47a"; g.fillRect(0, 205, 256, 51);
  const cols = autumn ? ["#d9531e", "#e8902a", "#c23b22", "#f0b43c"] : ["#4f9a4a", "#6bb55e", "#3f8a45"];
  for (let i = 0; i < 9; i++) {
    const x = 14 + i * 29 + (i % 2) * 8, y = 150 + (i % 3) * 14, r = 26 + (i % 3) * 8;
    g.fillStyle = "#6b4a33"; g.fillRect(x - 3, y, 6, 60);
    g.fillStyle = cols[i % cols.length]; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  if (autumn) for (let i = 0; i < 30; i++) { g.fillStyle = cols[i % 4]; g.fillRect((i * 53) % 256, (i * 97) % 190, 4, 3); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const ROOMS = {
  leo: { wall: 0xe6dac4, panel: 0xc9b38f, frame: 0xf7f4ee, curtain: 0x6f8fb0, wood: 0x9b6b43,
         books: [0x2f5d8a, 0xb5523b, 0xe2b84b, 0x4f8a5b, 0x7a4f8c], autumn: false },
  mia: { wall: 0xf1dfd2, panel: 0xd3b29b, frame: 0x8a5a3c, curtain: 0xb0483c, wood: 0x7a4b2f,
         books: [0x8c2f2a, 0xd9a441, 0x3e5c76, 0xc9774a, 0x5a7d5a], autumn: true },
};
function buildRoom(r) {
  const g = new THREE.Group(), Z = -3;
  g.add(box(40, 20, 0.1, r.wall, 0, 0, Z - 0.05, 0.95));      // duvar
  g.add(box(40, 1.6, 0.12, r.panel, 0, -3.1, Z));             // alt lambri
  // pencere + perdeler + saksı
  const win = new THREE.Group(); win.position.set(-3.4, 0.1, Z + 0.05);
  win.add(new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.6), new THREE.MeshBasicMaterial({ map: viewTexture(r.autumn) })));
  const f = r.frame;
  win.add(box(2.6, 0.12, 0.12, f, 0, 1.36, 0.04), box(2.6, 0.12, 0.12, f, 0, -1.36, 0.04),
          box(0.12, 2.84, 0.12, f, -1.26, 0, 0.04), box(0.12, 2.84, 0.12, f, 1.26, 0, 0.04),
          box(0.06, 2.6, 0.08, f, 0, 0, 0.04), box(2.4, 0.06, 0.08, f, 0, 0.3, 0.04),
          box(2.9, 0.12, 0.4, f, 0, -1.45, 0.18));
  win.add(box(0.55, 3.3, 0.08, r.curtain, -1.6, -0.1, 0.14), box(0.55, 3.3, 0.08, r.curtain, 1.6, -0.1, 0.14));
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.3, 20), mat(0xb5654a));
  pot.position.set(0.7, -1.24, 0.2); win.add(pot);
  for (let i = 0; i < 5; i++) { const l = ball(0.15, 0x4f8a4a); l.position.set(0.7 + Math.sin(i * 1.3) * 0.13, -0.95 + i * 0.07, 0.2 + Math.cos(i * 1.3) * 0.1); win.add(l); }
  g.add(win);
  // kitap rafı
  const shelf = new THREE.Group(); shelf.position.set(3.5, 0, Z + 0.22);
  shelf.add(box(0.08, 3.6, 0.42, r.wood, -1.04, -0.3, 0), box(0.08, 3.6, 0.42, r.wood, 1.04, -0.3, 0));
  [-1.6, -0.45, 0.7].forEach((y, s) => {
    shelf.add(box(2.1, 0.08, 0.42, r.wood, 0, y, 0));
    let x = -0.95, i = s * 3;
    while (x < 0.55) {
      const w = 0.11 + ((i * 37) % 5) * 0.025, h = 0.5 + ((i * 53) % 4) * 0.08;
      shelf.add(box(w, h, 0.3, r.books[i % r.books.length], x + w / 2, y + 0.04 + h / 2, 0, 0.7));
      x += w + 0.015; i++;
    }
  });
  // raf üstünde lamba
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 0.35, 20),
    new THREE.MeshStandardMaterial({ color: 0xfff1d0, emissive: 0xffd58a, emissiveIntensity: 0.8 }));
  lamp.position.set(0.6, 1.62, 0); shelf.add(lamp, box(0.05, 0.5, 0.05, 0x555555, 0.6, 1.2, 0), box(1.3, 0.08, 0.42, r.wood, 0, 0.95, 0));
  g.add(shelf);
  // duvarda tablo
  const pic = new THREE.Group(); pic.position.set(-1.1, 1.6, Z + 0.04);
  pic.add(box(0.9, 0.7, 0.05, r.frame, 0, 0, 0), box(0.76, 0.56, 0.06, r.autumn ? 0xe8a66a : 0x9cc3d5, 0, 0, 0.01, 0.6));
  g.add(pic);
  return g;
}
const rooms = {};
function setRoom(c) {
  for (const k in rooms) rooms[k].visible = k === c;
  if (!rooms[c] && ROOMS[c]) { rooms[c] = buildRoom(ROOMS[c]); scene.add(rooms[c]); }
}

// ---------- Saç modelleri ----------
function hairLeo(head, m) {
  const top = new THREE.Mesh(new THREE.SphereGeometry(1.06, 40, 24, 0, Math.PI * 2, 0, Math.PI * 0.33), m);
  top.scale.set(0.97, 1, 0.95); head.add(top);
  const back = new THREE.Mesh(new THREE.SphereGeometry(1.05, 40, 24, Math.PI, Math.PI, 0, Math.PI * 0.62), m);
  back.scale.set(0.97, 1, 0.95); head.add(back);
  // perçem
  [[-0.35, 0.62, 0.66, 0.3], [0, 0.68, 0.66, -0.1], [0.32, 0.64, 0.66, -0.4]].forEach(([x, y, z, r]) => {
    const f = ball(0.26, m.color.getHex(), 0.8); f.position.set(x, y, z); f.scale.set(1.3, 0.55, 0.7); f.rotation.z = r; head.add(f);
  });
}
function hairMia(head, m) {
  const top = new THREE.Mesh(new THREE.SphereGeometry(1.07, 40, 24, 0, Math.PI * 2, 0, Math.PI * 0.34), m);
  top.scale.set(0.98, 1, 0.96); head.add(top);
  const back = new THREE.Mesh(new THREE.SphereGeometry(1.06, 40, 24, Math.PI, Math.PI, 0, Math.PI * 0.75), m);
  back.scale.set(0.98, 1, 0.96); head.add(back);
  // uzun arka saç
  const long = new THREE.Mesh(new THREE.CapsuleGeometry(0.9, 1.3, 8, 24), m);
  long.position.set(0, -0.95, -0.42); long.scale.set(1, 1, 0.45); head.add(long);
  // yanlardaki tutamlar
  for (const s of [-1, 1]) {
    const strand = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 1.1, 6, 12), m);
    strand.position.set(0.9 * s, -0.55, 0.12); strand.rotation.z = -0.08 * s; head.add(strand);
  }
  // yan kakül
  const bang = ball(0.5, m.color.getHex(), 0.8);
  bang.position.set(0.3, 0.62, 0.6); bang.scale.set(1.3, 0.45, 0.6); bang.rotation.z = -0.35; head.add(bang);
  // toka
  const clip = ball(0.11, 0xffd34d, 0.4); clip.position.set(-0.62, 0.62, 0.62); head.add(clip);
}

const CFG = {
  leo: { skin: 0xf0c4a1, hair: 0x4a2f1f, shirt: 0x2f6fde, eye: 0x5a3a22, hairFn: hairLeo, blush: false },
  mia: { skin: 0xf7d6c1, hair: 0x9a3f2c, shirt: 0xd6457a, eye: 0x2f7d8f, hairFn: hairMia, blush: true },
};

// ---------- Karakteri kur ----------
function buildChar(cfg) {
  const root = new THREE.Group();

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.78, 0.7, 8, 24), mat(cfg.shirt));
  body.position.y = -1.75; root.add(body);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.45, 16), mat(cfg.skin));
  neck.position.y = -0.95; root.add(neck);

  const arms = [];
  for (const s of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(0.8 * s, -1.2, 0);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.7, 6, 12), mat(cfg.shirt));
    arm.position.y = -0.45; pivot.add(arm);
    const hand = ball(0.18, cfg.skin); hand.position.y = -0.95; pivot.add(hand);
    root.add(pivot); arms.push(pivot);
  }

  const head = new THREE.Group(); head.position.y = 0.05; root.add(head);
  const skull = ball(1, cfg.skin, 0.6); skull.scale.set(0.95, 1, 0.92); head.add(skull);
  for (const s of [-1, 1]) {
    const ear = ball(0.2, cfg.skin); ear.position.set(0.92 * s, -0.02, 0); ear.scale.set(0.5, 1, 0.8); head.add(ear);
  }

  // gözler (her biri kendi grubunda, göz kırpmak için)
  const eyes = [], irises = [];
  for (const s of [-1, 1]) {
    const eye = new THREE.Group(); eye.position.set(0.34 * s, 0.06, 0.8); head.add(eye);
    const white = ball(0.2, 0xffffff, 0.3); white.scale.set(1, 1.15, 0.5); eye.add(white);
    const iris = ball(0.12, cfg.eye, 0.3); iris.position.z = 0.08; iris.scale.set(1, 1.1, 0.5); eye.add(iris);
    const pupil = ball(0.06, 0x111111, 0.2); pupil.position.z = 0.035; iris.add(pupil);
    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    shine.position.set(0.045, 0.05, 0.14); eye.add(shine);
    eyes.push(eye); irises.push(iris);
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.22, 4, 8), mat(cfg.hair));
    brow.rotation.z = Math.PI / 2 - 0.12 * s; brow.position.set(0.34 * s, 0.36, 0.83); head.add(brow);
  }

  const nose = ball(0.075, cfg.skin); nose.position.set(0, -0.13, 0.9); head.add(nose);
  const mouth = ball(0.15, 0x7a2e3a, 0.5); mouth.position.set(0, -0.4, 0.82); mouth.scale.set(1.1, 0.18, 0.4); head.add(mouth);
  if (cfg.blush) for (const s of [-1, 1]) {
    const c = new THREE.Mesh(new THREE.CircleGeometry(0.13, 24), new THREE.MeshBasicMaterial({ color: 0xff8fa8, transparent: true, opacity: 0.5 }));
    c.position.set(0.55 * s, -0.2, 0.775); c.rotation.y = 0.6 * s; head.add(c);
  }
  cfg.hairFn(head, mat(cfg.hair, 0.8));

  return { root, body, head, eyes, irises, mouth, arms };
}

// ---------- Model dosyası yükleme ----------
const loader = new GLTFLoader();
loader.register(parser => new VRMLoaderPlugin(parser));
const findBone = (root, re) => { let b = null; root.traverse(o => { if (!b && o.isBone && re.test(o.name)) b = o; }); return b; };

// modeli boyutlandır: başın tepesi sahnenin üstüne gelsin, üst gövde görünsün
function fit(model) {
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3()), center = box.getCenter(new THREE.Vector3());
  const s = 7 / size.y;
  model.scale.setScalar(s);
  model.position.set(-center.x * s, 1.2 - box.max.y * s, -center.z * s);
}

// VRoid (VRM) modeli: yüz ifadeleri (ağız, göz kırpma) ve insan iskeleti hazır gelir
async function loadVrm(url) {
  const gltf = await loader.loadAsync(url);
  const vrm = gltf.userData.vrm;
  if (!vrm) throw new Error("VRM değil");
  VRMUtils.removeUnnecessaryVertices(gltf.scene);
  VRMUtils.combineSkeletons(gltf.scene);
  VRMUtils.rotateVRM0(vrm); // eski VRM'leri kameraya çevir
  vrm.scene.traverse(o => { o.frustumCulled = false; });
  const bone = n => vrm.humanoid.getNormalizedBoneNode(n);
  // kolları T-duruşundan aşağı indir
  const lu = bone("leftUpperArm"), ru = bone("rightUpperArm");
  const v0 = vrm.meta?.metaVersion === "0", sg = v0 ? -1 : 1;
  if (lu) lu.rotation.z = -1.2 * sg;
  if (ru) ru.rotation.z = 1.2 * sg;
  vrm.update(0);
  const root = new THREE.Group(); root.add(vrm.scene);
  fit(vrm.scene);
  return { vrm: true, v0, root, model: vrm, head: bone("head"), neck: bone("neck"), chest: bone("chest") || bone("spine"),
           lu, ru, ll: bone("leftLowerArm"), rl: bone("rightLowerArm") };
}

async function loadGlb(c) {
  const gltf = await loader.loadAsync(`modeller/${c}.glb`);
  const model = gltf.scene;
  fit(model);
  model.traverse(o => { if (o.isMesh) { o.frustumCulled = false; if (o.material) o.material.side = THREE.FrontSide; } });
  const root = new THREE.Group(); root.add(model);
  const bones = {
    head: findBone(model, /head(?!.*end)/i),
    neck: findBone(model, /neck/i),
    spine: findBone(model, /spine0?2|chest|spine1|spine/i),
  };
  const rest = {};
  for (const k in bones) if (bones[k]) rest[k] = bones[k].quaternion.clone();
  return { glb: true, root, bones, rest };
}

// ---------- Durum ve animasyon ----------
// modeller/ klasöründe dosya yoksa kullanılan hazır, kullanımı serbest VRoid modelleri
// Mia: pixiv örnek modeli (lisans: yeniden dağıtım ve ticari kullanım serbest, isim belirtmek gerekmez)
const HAZIR_VRM = {
  mia: "https://cdn.jsdelivr.net/gh/pixiv/three-vrm@6282b176be7b1b7219c6567474dcac420915ecf8/packages/three-vrm/examples/models/VRM1_Constraint_Twist_Sample.vrm",
};
const chars = {}, glbTried = {};
let cur = null, curName = null, state = "idle", pulseAmt = 0, waveUntil = 0, nextBlink = 1.5, blinkUntil = 0;
const clock = new THREE.Clock();

function show(obj) {
  if (cur) scene.remove(cur.root);
  cur = obj; scene.add(cur.root);
  waveUntil = clock.getElapsedTime() + 1.8; // selam ver
}
async function setChar(c) {
  if (!CFG[c]) return;
  curName = c;
  setRoom(c);
  if (!glbTried[c]) {
    glbTried[c] = true;
    // test için adres çubuğuna ?mia_vrm=<adres> yazılarak başka bir model denenebilir
    const testUrl = new URLSearchParams(location.search).get(c + "_vrm");
    const urls = [testUrl, `modeller/${c}.vrm`, HAZIR_VRM[c]].filter(Boolean);
    for (const u of urls) { try { chars[c] = await loadVrm(u); break; } catch { /* sıradakini dene */ } }
    if (!chars[c]) { try { chars[c] = await loadGlb(c); } catch { /* dosya yok: basit karakter */ } }
  }
  if (curName !== c) return; // bu arada başka karaktere geçildi
  show(chars[c] || (chars[c] = buildChar(CFG[c])));
}

// Meshy modeli için hareketler (kemikleri hafifçe döndürerek)
const tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler();
function turnBone(b, restQ, x, y, z) {
  if (!b) return;
  tmpE.set(x, y, z); tmpQ.setFromEuler(tmpE);
  b.quaternion.copy(restQ).multiply(tmpQ);
}
// VRoid modeli için hareketler: baş, nefes, kollar, göz kırpma ve konuşurken ağız
let lastT = 0;
function animateVrm(t) {
  const c = cur, dt = Math.min(0.05, t - lastT); lastT = t;
  const k = 0.12, s = c.v0 ? -1 : 1; // eski VRM (0.x) modellerinde x ve z yönleri ters
  let rx = 0.04 * Math.sin(t * 0.7), ry = 0.12 * Math.sin(t * 0.45), rz = 0.03 * Math.sin(t * 0.6);
  if (state === "speaking") { rx += 0.06 * Math.sin(t * 5.5) + 0.04 * pulseAmt; ry += 0.07 * Math.sin(t * 1.4); }
  if (state === "thinking") { rz = 0.14; ry = 0.2; rx = -0.08; }
  if (state === "listening") { rz = -0.1; rx = 0.08; }
  if (c.head) { c.head.rotation.x = lerp(c.head.rotation.x, s * rx, k); c.head.rotation.y = lerp(c.head.rotation.y, ry, k); c.head.rotation.z = lerp(c.head.rotation.z, s * rz, k); }
  if (c.chest) c.chest.rotation.x = s * 0.03 * Math.sin(t * 2); // nefes
  // kollar: boşta hafif sallanma, seçilince sağ el sallama, konuşurken el hareketi
  const g = state === "speaking" ? 0.25 : 0;
  if (c.lu) { c.lu.rotation.z = lerp(c.lu.rotation.z, s * (-1.2 + 0.03 * Math.sin(t * 2)), k); c.lu.rotation.x = lerp(c.lu.rotation.x, -s * g * (0.6 + 0.4 * Math.sin(t * 2.1)), k); }
  if (c.ru) {
    if (t < waveUntil) { // kol yana kalkar, ön kol yukarıda sallanır
      c.ru.rotation.z = lerp(c.ru.rotation.z, -s * 0.15, 0.2);
      if (c.rl) c.rl.rotation.z = lerp(c.rl.rotation.z, s * (-1.3 + 0.35 * Math.sin(t * 10)), 0.3);
    } else {
      c.ru.rotation.z = lerp(c.ru.rotation.z, s * (1.2 - 0.03 * Math.sin(t * 2)), k);
      c.ru.rotation.x = lerp(c.ru.rotation.x, -s * g * (0.6 + 0.4 * Math.sin(t * 1.7 + 1)), k);
      if (c.rl) c.rl.rotation.z = lerp(c.rl.rotation.z, 0, k);
    }
  }
  // yüz ifadeleri
  const em = c.model.expressionManager;
  if (em) {
    if (t > nextBlink) { blinkUntil = t + 0.13; nextBlink = t + 2 + Math.random() * 3; }
    em.setValue("blink", t < blinkUntil ? 1 : 0);
    pulseAmt *= 0.88;
    const open = state === "speaking" ? 0.2 + 0.6 * Math.abs(Math.sin(t * 13)) * (0.6 + 0.4 * Math.sin(t * 3.3)) + 0.2 * pulseAmt : 0;
    em.setValue("aa", Math.min(1, open));
    em.setValue("ou", state === "speaking" ? 0.25 * Math.abs(Math.sin(t * 7)) : 0);
    em.setValue("happy", state === "idle" || state === "speaking" ? 0.25 : 0);
  }
  c.model.update(dt);
}

function animateGlb(t) {
  let rx = 0.04 * Math.sin(t * 0.7), ry = 0.12 * Math.sin(t * 0.45), rz = 0.03 * Math.sin(t * 0.6);
  if (state === "speaking") { rx += 0.06 * Math.sin(t * 5.5) + 0.05 * pulseAmt; ry += 0.07 * Math.sin(t * 1.4); }
  if (state === "thinking") { rz = 0.14; ry = 0.2; rx = -0.06; }
  if (state === "listening") { rz = -0.1; rx = 0.08; }
  if (t < waveUntil) { rx += 0.12 * Math.sin((waveUntil - t) * 6); } // selamlarken başla selam
  const b = cur.bones, r = cur.rest;
  turnBone(b.head, r.head, rx, ry, rz);
  turnBone(b.neck, r.neck, rx * 0.4, ry * 0.4, rz * 0.4);
  turnBone(b.spine, r.spine, 0.02 * Math.sin(t * 2), 0, 0); // nefes
  cur.root.position.y = 0.02 * Math.sin(t * 2);
  pulseAmt *= 0.88;
}
function setState(s) { state = s; }
function pulse() { pulseAmt = 1; }

const lerp = (a, b, k) => a + (b - a) * k;

function animate() {
  requestAnimationFrame(animate);
  if (!cur) return;
  const t = clock.getElapsedTime();
  const k = 0.12;
  if (cur.vrm) { animateVrm(t); renderer.render(scene, camera); return; }
  if (cur.glb) { animateGlb(t); renderer.render(scene, camera); return; }

  // nefes alma
  cur.body.scale.set(1 + 0.015 * Math.sin(t * 2), 1 + 0.025 * Math.sin(t * 2), 1);
  cur.root.position.y = 0.03 * Math.sin(t * 2);

  // baş hareketi
  let rx = 0.04 * Math.sin(t * 0.7), ry = 0.15 * Math.sin(t * 0.45), rz = 0.03 * Math.sin(t * 0.6);
  let lookY = 0;
  if (state === "speaking") { rx += 0.07 * Math.sin(t * 5.5); ry += 0.08 * Math.sin(t * 1.4); }
  if (state === "thinking") { rz = 0.16; ry = 0.25 + 0.05 * Math.sin(t); lookY = 0.05; }
  if (state === "listening") { rz = -0.12; rx = 0.1; ry *= 0.3; }
  const h = cur.head.rotation;
  h.x = lerp(h.x, rx, k); h.y = lerp(h.y, ry, k); h.z = lerp(h.z, rz, k);
  cur.irises.forEach(i => { i.position.y = lerp(i.position.y, lookY, k); });

  // göz kırpma
  if (t > nextBlink) { blinkUntil = t + 0.13; nextBlink = t + 2 + Math.random() * 3; }
  const ey = t < blinkUntil ? 0.08 : 1;
  cur.eyes.forEach(e => { e.scale.y = lerp(e.scale.y, ey, 0.6); });

  // ağız (konuşurken açılıp kapanır)
  pulseAmt *= 0.88;
  const open = state === "speaking"
    ? 0.25 + 0.75 * Math.abs(Math.sin(t * 13)) * (0.6 + 0.4 * Math.sin(t * 3.3)) + 0.3 * pulseAmt
    : 0;
  cur.mouth.scale.y = lerp(cur.mouth.scale.y, 0.18 + open * 0.6, 0.45);
  cur.mouth.scale.x = lerp(cur.mouth.scale.x, 1.1 - open * 0.25, 0.45);

  // kollar: boşta sallanır, konuşurken el kol hareketi, seçilince el sallar
  const [L, R] = cur.arms;
  L.rotation.z = lerp(L.rotation.z, -0.12 - 0.03 * Math.sin(t * 2), k);
  if (t < waveUntil) {
    R.rotation.z = lerp(R.rotation.z, 2.5 + 0.35 * Math.sin(t * 11), 0.25);
  } else {
    R.rotation.z = lerp(R.rotation.z, 0.12 + 0.03 * Math.sin(t * 2), k);
  }
  const gesture = state === "speaking" ? 0.25 : 0;
  L.rotation.x = lerp(L.rotation.x, -gesture * (0.6 + 0.4 * Math.sin(t * 2.1)), k);
  if (t >= waveUntil) R.rotation.x = lerp(R.rotation.x, -gesture * (0.6 + 0.4 * Math.sin(t * 1.7 + 1)), k);

  renderer.render(scene, camera);
}

// tuvali kutusuna göre boyutlandır
function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(canvas);
resize();

window.Avatar = { setChar, setState, pulse };
setChar(JSON.parse(localStorage.getItem("char") || '"leo"'));
animate();
