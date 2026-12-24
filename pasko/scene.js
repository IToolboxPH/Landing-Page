import * as T from './three.module.min.js';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const V = (x, y, z) => new T.Vector3(x, y, z);
const ease = k => k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
const TREE_H = 6.2, TOP = V(0, TREE_H + 0.55, 0), PAROL_START = V(-0.65, 1.05, 4.1), GIFT = V(1.5, 0, 2.5);

// Same picture on every visit.
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

const VIEWS = { // camera position and target
  parol: [V(0.22, 2.2, 12.2), V(0.22, 2.5, 0)],
  top: [V(1.2, 5.6, 9.5), V(0, 5.2, 0)],
  gift: [V(1.2, 1.9, 8.4), V(1.3, 1.25, 2)],
  greeting: [V(0, 4.2, 25), V(0, 7.9, 0)],
};

export function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, '#fff'); r.addColorStop(0.18, 'rgba(255,255,255,.75)'); r.addColorStop(0.45, 'rgba(255,255,255,.18)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return new T.CanvasTexture(c);
}

// A five-point capiz-style lantern star: raised centre, two-tone facets.
function starGeometry(a, b) {
  const pos = [], col = [], A = new T.Color(a), B = new T.Color(b), W = new T.Color('#fff3c4');
  const at = i => { const r = i % 2 ? 0.42 : 1, q = Math.PI / 2 + i * Math.PI / 5; return [Math.cos(q) * r, Math.sin(q) * r, 0]; };
  for (const z of [0.3, -0.3]) for (let i = 0; i < 10; i++) {
    const p = z > 0 ? [at(i), at(i + 1)] : [at(i + 1), at(i)], c = i % 2 ? A : B;
    pos.push(0, 0, z, ...p[0], ...p[1]);
    for (const k of [W, c, c]) col.push(k.r, k.g, k.b);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  return g;
}

export function makeParol(glow, a, b, ringColor, size) {
  const g = new T.Group();
  g.add(new T.Mesh(starGeometry(a, b), new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })));
  g.add(new T.Mesh(new T.TorusGeometry(0.8, 0.045, 6, 40), new T.MeshBasicMaterial({ color: ringColor })));
  const strip = new T.PlaneGeometry(0.035, 0.6), paper = new T.MeshBasicMaterial({ color: ringColor, side: T.DoubleSide });
  for (const side of [-1, 1]) for (let i = 0; i < 7; i++) {
    const s = new T.Mesh(strip, paper);
    s.position.set(side * 0.6 + (i - 3) * 0.045, -1.12, 0);
    s.rotation.z = (i - 3) * 0.07;
    g.add(s);
  }
  const halo = new T.Sprite(new T.SpriteMaterial({ map: glow, color: '#ffb347', blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.75 }));
  halo.scale.setScalar(4.4);
  halo.position.z = -0.35;
  g.add(halo);
  g.scale.setScalar(size);
  return g;
}

export function sky(scene, glow) {
  const g = new T.SphereGeometry(90, 24, 32), p = g.attributes.position, col = [], c = new T.Color();
  const stops = [[-1, '#10183a'], [0, '#c0607a'], [0.07, '#7a4a92'], [0.24, '#2b3585'], [0.6, '#0b1142'], [1, '#080c30']].map(([y, h]) => [y, new T.Color(h)]);
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) / 90;
    let k = 1;
    while (k < stops.length - 1 && stops[k][0] < y) k++;
    c.lerpColors(stops[k - 1][1], stops[k][1], T.MathUtils.clamp((y - stops[k - 1][0]) / (stops[k][0] - stops[k - 1][0]), 0, 1));
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  scene.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false })));

  const stars = [];
  for (let i = 0; i < 420; i++) {
    const a = rnd() * Math.PI * 2, h = 0.14 + rnd() * 0.8, r = Math.sqrt(1 - h * h);
    stars.push(Math.cos(a) * r * 85, h * 85, Math.sin(a) * r * 85);
  }
  const sg = new T.BufferGeometry();
  sg.setAttribute('position', new T.Float32BufferAttribute(stars, 3));
  scene.add(new T.Points(sg, new T.PointsMaterial({ map: glow, size: 1.1, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })));

  const moon = new T.Mesh(new T.CircleGeometry(3.1, 40), new T.MeshBasicMaterial({ color: '#fff6da', fog: false }));
  moon.position.set(-15, 17, -62);
  moon.lookAt(0, 3, 12);
  const halo = new T.Sprite(new T.SpriteMaterial({ map: glow, color: '#ffe9b8', blending: T.AdditiveBlending, transparent: true, opacity: 0.55, depthWrite: false, fog: false }));
  halo.scale.setScalar(26);
  halo.position.copy(moon.position).multiplyScalar(1.06);
  scene.add(moon, halo);
}

// Mayon-like volcano and low hills on the horizon.
export function land(scene) {
  const pts = [];
  for (let i = 0; i <= 12; i++) { const k = i / 12; pts.push(new T.Vector2(1.3 + 27 * k ** 2.1, 15 * (1 - k))); }
  const volcano = new T.Mesh(new T.LatheGeometry(pts, 40), new T.MeshBasicMaterial({ color: '#3b2f6e', fog: false }));
  volcano.position.set(13, -0.5, -58);
  scene.add(volcano);
  const hill = new T.MeshBasicMaterial({ color: '#232a5c', fog: false });
  for (const [x, z, w, h] of [[-26, -48, 20, 4], [-6, -50, 16, 2.6], [30, -46, 18, 3.6]]) {
    const m = new T.Mesh(new T.SphereGeometry(1, 24, 12), hill);
    m.scale.set(w, h, 6);
    m.position.set(x, 0, z);
    scene.add(m);
  }
  const ground = new T.Mesh(new T.CircleGeometry(70, 48), new T.MeshLambertMaterial({ color: '#3d6b48' }));
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  const blades = new T.InstancedMesh(new T.ConeGeometry(0.035, 0.34, 3), new T.MeshLambertMaterial({ color: '#5a9a58' }), 1500), o = new T.Object3D();
  for (let i = 0; i < 1500; i++) {
    const a = rnd() * 6.283, r = 2 + rnd() * 9;
    o.position.set(Math.cos(a) * r, 0.12, Math.sin(a) * r);
    o.rotation.set((rnd() - 0.5) * 0.7, 0, (rnd() - 0.5) * 0.7);
    o.scale.setScalar(0.5 + rnd() * 0.8);
    o.updateMatrix();
    blades.setMatrixAt(i, o.matrix);
  }
  scene.add(blades);
}

export function kubo(scene, glow) {
  const g = new T.Group(), wood = new T.MeshLambertMaterial({ color: '#7a4a2a' }), wall = new T.MeshLambertMaterial({ color: '#b98a4e' }), straw = new T.MeshLambertMaterial({ color: '#a57a3c', flatShading: true }), lit = new T.MeshBasicMaterial({ color: '#ffcf6a' });
  const box = (w, h, d, m, x, y, z) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); return b; };
  for (const x of [-1.5, 0, 1.5]) for (const z of [-1, 1]) box(0.16, 1.1, 0.16, wood, x, 0.55, z);
  box(3.7, 0.14, 2.6, wood, 0, 1.12, 0);
  box(3.3, 1.5, 2.2, wall, 0, 1.92, 0);
  for (let i = 0; i < 12; i++) box(0.03, 1.5, 0.03, wood, -1.6 + i * 0.29, 1.92, 1.11);
  for (const x of [-0.95, 0.95]) { box(0.86, 0.78, 0.05, wood, x, 2, 1.12); box(0.72, 0.64, 0.06, lit, x, 2, 1.13); box(0.04, 0.64, 0.08, wood, x, 2, 1.14); box(0.95, 0.05, 0.5, wood, x, 2.48, 1.32).rotation.x = 0.5; }
  box(0.62, 1.15, 0.05, lit, 0, 1.76, 1.12);
  for (let i = 0; i < 4; i++) box(0.8, 0.07, 0.24, wood, 0, 0.98 - i * 0.27, 1.45 + i * 0.22);
  for (let i = 0; i < 4; i++) { // layered nipa roof
    const r = new T.Mesh(new T.ConeGeometry(3.05 - i * 0.62, 0.95, 4), straw);
    r.position.y = 2.98 + i * 0.42; r.rotation.y = Math.PI / 4; r.scale.z = 0.8;
    g.add(r);
  }
  const s = new T.Sprite(new T.SpriteMaterial({ map: glow, color: '#ff9d3c', blending: T.AdditiveBlending, transparent: true, opacity: 0.4, depthWrite: false }));
  s.scale.set(7, 4, 1); s.position.set(0, 1.8, 1.6);
  g.add(s);
  g.position.set(-5.6, 0, -5.5);
  g.rotation.y = 0.45;
  scene.add(g);
}

export function palm(scene, x, z, h, lean) {
  const g = new T.Group();
  const curve = new T.QuadraticBezierCurve3(V(0, 0, 0), V(lean * 0.2, h * 0.55, 0), V(lean, h, 0));
  g.add(new T.Mesh(new T.TubeGeometry(curve, 14, 0.13, 6), new T.MeshLambertMaterial({ color: '#5b4238' })));
  const mat = new T.MeshLambertMaterial({ color: '#2f7a54', side: T.DoubleSide });
  const leaf = new T.BufferGeometry(), pos = [];
  const spine = k => [k * 2.7, 0.75 * Math.sin(k * 2) - 1.7 * k * k, 0];
  for (let i = 0; i < 16; i++) for (const s of [-1, 1]) {
    const k = i / 16, a = spine(k), b = spine(k + 0.05), len = 0.62 * Math.sin(Math.PI * (0.12 + k * 0.85));
    pos.push(...a, ...b, b[0] + 0.28, b[1] - len * 0.55, s * len);
  }
  leaf.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  leaf.computeVertexNormals();
  for (let i = 0; i < 11; i++) {
    const m = new T.Mesh(leaf, mat);
    m.position.set(lean, h, 0);
    m.rotation.set(0, i * 0.571 + x, (i % 3) * 0.17 - 0.1);
    g.add(m);
  }
  g.position.set(x, 0, z);
  scene.add(g);
  return V(x + lean, h, z);
}

function tree(scene, glow) {
  const radius = y => 2.25 * (1 - y / TREE_H) ** 0.9 + 0.05;
  scene.add(Object.assign(new T.Mesh(new T.ConeGeometry(1.75, TREE_H - 0.5, 20), new T.MeshLambertMaterial({ color: '#0b3a26' })), {}).translateY(TREE_H / 2 + 0.15));
  scene.add(new T.Mesh(new T.CylinderGeometry(0.25, 0.32, 1, 8), new T.MeshLambertMaterial({ color: '#4a2f22' })));

  const N = 3000, needles = new T.InstancedMesh(new T.ConeGeometry(0.085, 0.75, 4), new T.MeshLambertMaterial(), N), o = new T.Object3D(), up = V(0, 1, 0), c = new T.Color();
  for (let i = 0; i < N; i++) {
    const y = TREE_H * (1 - Math.sqrt(1 - rnd() * 0.985)) + 0.35, a = i * 2.39996, tier = (y * 1.55) % 1;
    const r = radius(Math.min(y, TREE_H - 0.05)) * (1.02 - tier * 0.3) * (0.86 + rnd() * 0.16);
    const dir = V(Math.cos(a), -0.42 + rnd() * 0.4 + y * 0.03, Math.sin(a)).normalize();
    o.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
    o.quaternion.setFromUnitVectors(up, dir);
    o.scale.setScalar(0.65 + rnd() * 0.45 - y * 0.05);
    o.updateMatrix();
    needles.setMatrixAt(i, o.matrix);
    needles.setColorAt(i, c.setHSL(0.39 + rnd() * 0.05, 0.66, 0.13 + rnd() * 0.15));
  }
  scene.add(needles);

  const balls = new T.InstancedMesh(new T.SphereGeometry(0.15, 18, 14), new T.MeshPhongMaterial({ shininess: 90, specular: '#ffe6c0' }), 64);
  const hues = ['#e0243f', '#f3b23a', '#c2307e', '#2a8fd0', '#e0243f'];
  for (let i = 0; i < 64; i++) {
    const y = 0.55 + (TREE_H - 1.4) * (i / 64), a = i * 2.39996 + 0.6, r = radius(y) + 0.2;
    o.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
    o.rotation.set(0, 0, 0);
    o.scale.setScalar(1.15 - y * 0.09);
    o.updateMatrix();
    balls.setMatrixAt(i, o.matrix);
    balls.setColorAt(i, c.set(hues[i % 5]));
  }
  scene.add(balls);

  // Christmas lights wound around the tree; they come on from the parol downward.
  const L = 260, pos = [], base = [], glowColors = ['#ffd27a', '#ff6b7e', '#7ee0a2', '#7cc8ff', '#ff9ede'];
  for (let i = 0; i < L; i++) {
    const k = i / L, y = 0.45 + (TREE_H - 0.6) * k, a = 52 * Math.sqrt(k + 0.02), r = radius(y) + 0.3;
    pos.push(Math.cos(a) * r, y - 0.05, Math.sin(a) * r);
    c.set(glowColors[i % 5]);
    base.push(c.r, c.g, c.b);
  }
  const g = new T.BufferGeometry(), colors = new T.Float32BufferAttribute(new Float32Array(L * 3), 3);
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', colors);
  scene.add(new T.Points(g, new T.PointsMaterial({ map: glow, size: 0.62, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending })));
  return (lit, t) => {
    for (let i = 0; i < L; i++) {
      const on = T.MathUtils.clamp((lit * 1.15 - (1 - i / L)) * 8, 0, 1) * (still ? 1 : 0.72 + 0.28 * Math.sin(t * 2.4 + i * 1.7));
      for (let j = 0; j < 3; j++) colors.array[i * 3 + j] = base[i * 3 + j] * on;
    }
    colors.needsUpdate = true;
  };
}

function ribbonBox(w, h, d, color, ribbon) {
  const g = new T.Group(), m = new T.MeshPhongMaterial({ color, shininess: 30 }), r = new T.MeshPhongMaterial({ color: ribbon, shininess: 80, specular: '#fff0b0' });
  const add = (a, b, c, mat, y) => { const x = new T.Mesh(new T.BoxGeometry(a, b, c), mat); x.position.y = y; g.add(x); };
  add(w, h, d, m, h / 2);
  add(w * 0.16, h + 0.01, d + 0.02, r, h / 2);
  add(w + 0.02, h + 0.01, d * 0.16, r, h / 2);
  return g;
}

function bow(size) {
  const g = new T.Group(), m = new T.MeshPhongMaterial({ color: '#f5bd42', shininess: 90, specular: '#fff3c0' });
  for (const s of [-1, 1]) {
    const l = new T.Mesh(new T.TorusGeometry(0.24, 0.07, 8, 24), m);
    l.position.set(s * 0.25, 0.17, 0); l.rotation.z = s * 0.45; l.scale.set(1.15, 0.8, 1.6);
    g.add(l);
  }
  g.add(new T.Mesh(new T.SphereGeometry(0.12, 12, 10), m));
  g.scale.setScalar(size);
  return g;
}

function gifts(scene) {
  for (const [x, z, w, h, col, rib, turn] of [[-2.1, 2, 1, 0.75, '#1f6fb5', '#f7e3b0', 0.4], [0.35, 2.55, 0.85, 0.6, '#1f8a5c', '#f5bd42', -0.3], [-1.05, 2.9, 0.7, 0.5, '#f2c14e', '#d81f3c', 0.7], [2.95, 1.2, 0.95, 1.2, '#7b2f8e', '#f7e3b0', -0.5]]) {
    const b = ribbonBox(w, h, w, col, rib), k = bow(0.8);
    k.position.y = h + 0.03;
    b.add(k);
    b.position.set(x, 0, z); b.rotation.y = turn;
    scene.add(b);
  }
  const gift = new T.Group(), lid = ribbonBox(1.52, 0.3, 1.52, '#e2314a', '#f5bd42'), top = bow(1.35);
  gift.add(ribbonBox(1.36, 1.05, 1.36, '#d81f3c', '#f5bd42'));
  top.position.y = 0.32;
  lid.add(top);
  gift.add(lid);

  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 288;
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const tag = new T.Mesh(new T.PlaneGeometry(1.08, 0.61), new T.MeshBasicMaterial({ map, transparent: true }));
  tag.position.set(0, 0.52, 0.71);
  gift.add(tag);
  gift.position.copy(GIFT);
  gift.rotation.y = -0.12;
  scene.add(gift);

  const draw = name => {
    const g = canvas.getContext('2d');
    g.clearRect(0, 0, 512, 288);
    g.fillStyle = '#fff4d6'; g.beginPath(); g.roundRect(6, 6, 500, 276, 34); g.fill();
    g.lineWidth = 7; g.strokeStyle = '#e0a32e'; g.beginPath(); g.roundRect(20, 20, 472, 248, 24); g.stroke();
    g.fillStyle = '#7c1027'; g.textAlign = 'center';
    g.font = '600 42px Inter, sans-serif'; g.fillText(name ? 'Mula kay' : 'Maligayang', 256, 92);
    let size = 124;
    do g.font = `700 ${size -= 4}px "Oleo Script", Georgia, serif`; while (g.measureText(name || 'Pasko').width > 430 && size > 24);
    g.fillText(name || 'Pasko', 256, 158 + size * 0.36);
    map.needsUpdate = true;
  };
  return { gift, lid, draw };
}

export function createScene(canvas, tapButton, words) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(50, 1, 0.1, 220), glow = glowTexture();
  scene.fog = new T.Fog('#3a3a78', 16, 70);
  scene.add(new T.HemisphereLight('#a9b6ff', '#5a4a58', 1.7));
  const moonlight = new T.DirectionalLight('#cfdcff', 1.5);
  moonlight.position.set(-6, 10, 8);
  const warm = new T.PointLight('#ffb050', 26, 14, 1.6);
  scene.add(moonlight, warm);

  sky(scene, glow);
  land(scene);
  kubo(scene, glow);
  const palmA = palm(scene, 5.4, -3.5, 7.2, -0.9);
  palm(scene, 7.8, -7, 9, 0.8);
  palm(scene, -9.5, -9, 8.6, 1.2);
  const setLights = tree(scene, glow);
  const { gift, lid, draw } = gifts(scene);

  const parol = makeParol(glow, '#ff3d5a', '#ffc23d', '#ff8fc0', 0.72);
  scene.add(parol);

  // A line of small parols from the hut to the coconut palm.
  const line = new T.QuadraticBezierCurve3(V(-4.4, 4.4, -4.6), V(0.5, 2.6, -4.5), palmA.clone().add(V(0, -1.2, 0)));
  scene.add(new T.Line(new T.BufferGeometry().setFromPoints(line.getPoints(30)), new T.LineBasicMaterial({ color: '#d9c6a0' })));
  const minis = [['#2fbf86', '#ffe08a'], ['#ff5c8d', '#ffd0e0'], ['#ffb02e', '#ff5c3c'], ['#4aa8ff', '#d8f0ff'], ['#b86bff', '#ffd76b'], ['#2fbf86', '#ffe08a'], ['#ff4d5e', '#ffd76b']].map(([a, b], i) => {
    const m = makeParol(glow, a, b, b, 0.3);
    m.position.copy(line.getPoint(0.08 + i * 0.14)).y -= 0.4;
    m.children.at(-1).material.opacity = 0.35;
    scene.add(m);
    return m;
  });

  // Fireflies, and the gold burst from the gift.
  const flies = new T.BufferGeometry(), flyHome = Array.from({ length: 46 }, () => [(rnd() - 0.5) * 13, 0.4 + rnd() * 3.6, -2 + rnd() * 8, rnd() * 6.283]);
  flies.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(46 * 3), 3));
  const flyCloud = new T.Points(flies, new T.PointsMaterial({ map: glow, size: 0.2, color: '#e9ff9a', transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
  flyCloud.frustumCulled = false;
  scene.add(flyCloud);
  const sparks = new T.BufferGeometry(), sparkDir = Array.from({ length: 240 }, () => { const a = rnd() * 6.283, s = 0.4 + rnd() * 2.2; return [Math.cos(a) * s, 4 + rnd() * 5, Math.sin(a) * s]; });
  sparks.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(240 * 3), 3));
  const burst = new T.Points(sparks, new T.PointsMaterial({ map: glow, size: 0.36, color: '#ffd36b', transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
  burst.frustumCulled = false;
  scene.add(burst);

  const eye = V(), look = V(), tmp = V();
  let t = 0, lit = 0, opened = 0, parolAt = 0, panel = 0, panelNow = 0, anchor = 'parol', run = 0, tweens = [];

  function tween(seconds, fn) {
    const id = run;
    return new Promise(done => {
      if (still) { fn(1); return done(); }
      tweens.push({ id, age: 0, seconds, fn, done });
    });
  }
  const cam = (to, seconds) => {
    const e0 = eye.clone(), l0 = look.clone(), [e1, l1] = VIEWS[to];
    return tween(seconds, k => { eye.lerpVectors(e0, e1, ease(k)); look.lerpVectors(l0, l1, ease(k)); });
  };
  function placeParol(k) { // spirals up around the tree
    const a = 1.7 + k * Math.PI * 2, r = 4.1 * (1 - k) ** 0.8;
    tmp.set(Math.cos(a) * r, T.MathUtils.lerp(PAROL_START.y, TOP.y, ease(k)), Math.sin(a) * r);
    parol.position.lerpVectors(PAROL_START, tmp, Math.min(1, k * 5));
    parol.rotation.y = k * Math.PI * 4;
  }
  function placeLid(k) {
    lid.position.set(k * 1.5, 1.05 + Math.sin(k * 2.2) * 1.7 - k * k * 1.75, -k * 0.5);
    lid.rotation.set(0, 0, -k * 1.15);
  }

  function reset() {
    run++;
    for (const w of tweens) w.done();
    tweens = [];
    lit = opened = parolAt = 0;
    anchor = 'parol';
    eye.copy(VIEWS.parol[0]); look.copy(VIEWS.parol[1]);
    placeParol(0); placeLid(0);
  }

  function resize() {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
  }

  function frame(dt) {
    t += dt;
    for (const w of [...tweens]) {
      w.age += dt;
      const k = Math.min(1, w.age / w.seconds);
      w.fn(k);
      if (k === 1) { tweens.splice(tweens.indexOf(w), 1); w.done(); }
    }
    panelNow += (panel - panelNow) * (still ? 1 : Math.min(1, dt * 6));
    camera.setViewOffset(innerWidth, innerHeight, 0, panelNow / 2, innerWidth, innerHeight);
    const sway = still ? 0 : Math.sin(t * 0.4) * 0.18;
    camera.position.copy(eye).x += sway;
    camera.lookAt(look);
    camera.updateMatrixWorld();

    if (!still) {
      parol.rotation.z = Math.sin(t * 1.6) * 0.07;
      if (parolAt === 0) { parol.position.y = PAROL_START.y + Math.sin(t * 2) * 0.07; parol.rotation.y = Math.sin(t * 0.9) * 0.3; }
      minis.forEach((m, i) => { m.rotation.z = Math.sin(t * 1.3 + i) * 0.12; });
    }
    parol.children.at(-1).material.opacity = 0.62 + (still ? 0 : Math.sin(t * 3) * 0.12);
    warm.position.copy(parol.position).z += 1.2;
    warm.intensity = 26 + lit * 30;
    setLights(lit, t);

    const f = flies.attributes.position;
    flyHome.forEach(([x, y, z, q], i) => f.setXYZ(i, x + Math.sin(t * 0.5 + q) * 0.7, y + Math.sin(t * 0.8 + q * 2) * 0.35, z + Math.cos(t * 0.4 + q) * 0.6));
    f.needsUpdate = true;
    burst.visible = opened > 0 && opened < 3;
    if (burst.visible) {
      const s = sparks.attributes.position;
      sparkDir.forEach(([x, y, z], i) => s.setXYZ(i, GIFT.x + x * opened, 1 + y * opened - 2.6 * opened * opened, GIFT.z + z * opened));
      s.needsUpdate = true;
      burst.material.opacity = 1 - opened / 3;
      opened += dt;
    }

    if (!tapButton.hidden) { // keep the button just above the thing to tap
      tmp.copy(anchor === 'gift' ? GIFT : parol.position).y += anchor === 'gift' ? 2.05 : 1.05;
      tmp.project(camera);
      const w = tapButton.offsetWidth, x = T.MathUtils.clamp((tmp.x + 1) / 2 * innerWidth - w / 2, 12, innerWidth - w - 12);
      const y = Math.max((1 - tmp.y) / 2 * innerHeight - 48, words.hidden ? 12 : words.getBoundingClientRect().bottom + 6);
      tapButton.style.transform = `translate(${x}px, ${y}px)`;
    }
    renderer.render(scene, camera);
  }

  reset();
  resize();
  addEventListener('resize', resize);
  document.fonts?.load('700 60px "Oleo Script"').then(() => draw(currentName), () => {});
  let last = performance.now(), currentName = '';
  renderer.setAnimationLoop(now => { const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now; frame(dt); });

  return {
    setName(name) { currentName = name; draw(name); },
    setPanel(px) { panel = px; },
    reset,
    async lightTree() {
      const id = run;
      cam('top', 2.6);
      await tween(2.8, k => { parolAt = k; placeParol(k); });
      if (id !== run) return;
      await tween(1.7, k => { lit = k; });
      if (id !== run) return;
      anchor = 'gift';
      await cam('gift', 2);
    },
    async openGift() {
      const id = run;
      opened = 0.001;
      await tween(0.9, placeLid);
      if (id !== run) return;
      await cam('greeting', 2.4);
    },
    finish() { // the page went ahead while the scene was still loading
      parolAt = 1; placeParol(1); lit = 1; placeLid(1); anchor = 'gift';
      const [e, l] = VIEWS[document.body.dataset.step === 'gift' ? 'gift' : 'greeting'];
      eye.copy(e); look.copy(l);
    },
  };
}
