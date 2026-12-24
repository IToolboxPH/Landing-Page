import * as T from '../pasko/three.module.min.js';
import { glowTexture, sky, land, kubo, palm, makeParol } from '../pasko/scene.js';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const V = (x, y, z) => new T.Vector3(x, y, z);
const ease = k => k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
const TABLE_Y = 1.12, KWITIS = V(-1.35, 0, 4.2), HORN = V(1.15, TABLE_Y + 0.1, 2.5), SIGN = V(0, 7.6, -7);
const COLORS = ['#ff5a6e', '#ffd05a', '#6be39a', '#6cc4ff', '#ff8fdc', '#fff1c0'];

const VIEWS = { // camera position and target
  kwitis: [V(0.1, 2.5, 12.2), V(0.1, 2.35, 0)],
  sky: [V(0, 2.6, 11), V(0, 6.6, -7)],
  torotot: [V(0.5, 2.5, 8.6), V(0.55, 1.65, 2)],
  greeting: [V(0, 3.2, 21), V(0, 7.4, -3)],
};

function dots(ground, dot) { // polka dots, for luck
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = ground; g.fillRect(0, 0, 128, 128);
  g.fillStyle = dot;
  for (const [x, y] of [[32, 32], [96, 96]]) { g.beginPath(); g.arc(x, y, 19, 0, 7); g.fill(); }
  const t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.colorSpace = T.SRGBColorSpace;
  return t;
}

function stripes(a, b, n, slant) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d'), w = 256 / n;
  g.fillStyle = a; g.fillRect(0, 0, 256, 256);
  g.fillStyle = b;
  for (let i = -n; i < n * 2; i++) { const x = i * w; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + w / 2, 0); g.lineTo(x + w / 2 + slant * w, 256); g.lineTo(x + slant * w, 256); g.fill(); }
  const t = new T.CanvasTexture(c);
  t.wrapS = T.RepeatWrapping;
  t.colorSpace = T.SRGBColorSpace;
  return t;
}

// Media Noche table: twelve kinds of round fruit in a bilao, on a polka-dot cloth.
function mediaNoche(scene) {
  const table = new T.Group();
  const cloth = dots('#d81f3c', '#fff4d6'), side = cloth.clone();
  cloth.repeat.set(7, 3.4); side.repeat.set(7, 1.3);
  const top = new T.Mesh(new T.BoxGeometry(3.9, 0.08, 1.9), new T.MeshLambertMaterial({ map: cloth }));
  top.position.y = TABLE_Y;
  table.add(top);
  const drape = new T.MeshLambertMaterial({ map: side, side: T.DoubleSide });
  for (const [x, z, w, turn] of [[0, 0.95, 3.9, 0], [-1.95, 0, 1.9, Math.PI / 2], [1.95, 0, 1.9, Math.PI / 2]]) {
    const d = new T.Mesh(new T.PlaneGeometry(w, 0.72), drape);
    d.position.set(x, TABLE_Y - 0.33, z); d.rotation.y = turn;
    table.add(d);
  }
  const wood = new T.MeshLambertMaterial({ color: '#7a4a2a' });
  for (const x of [-1.75, 1.75]) for (const z of [-0.75, 0.75]) {
    const leg = new T.Mesh(new T.CylinderGeometry(0.07, 0.07, TABLE_Y, 8), wood);
    leg.position.set(x, TABLE_Y / 2, z);
    table.add(leg);
  }
  const bilao = new T.Mesh(new T.CylinderGeometry(1.12, 1, 0.13, 36), new T.MeshLambertMaterial({ color: '#c99a55' }));
  bilao.position.set(-0.55, TABLE_Y + 0.1, 0);
  table.add(bilao);

  const ball = new T.SphereGeometry(1, 24, 18), leafy = new T.MeshLambertMaterial({ color: '#3f8f45' });
  const fruit = (r, x, y, z, color, map) => {
    const m = new T.Mesh(ball, new T.MeshPhongMaterial({ color: map ? '#fff' : color, map, shininess: 45, specular: '#665544' }));
    m.scale.setScalar(r);
    m.position.set(-0.55 + x, TABLE_Y + 0.16 + y + r, z);
    const stem = new T.Mesh(new T.CylinderGeometry(0.02, 0.03, 0.09, 5), leafy);
    stem.position.set(m.position.x, m.position.y + r, z);
    table.add(m, stem);
  };
  fruit(0.44, -0.48, 0, -0.3, '', stripes('#2f7d3b', '#143f22', 9, 0)); // pakwan
  fruit(0.38, 0.38, 0, -0.42, '#b9cf5a');  // suha
  fruit(0.33, -0.02, 0.38, -0.5, '#e8c67a'); // melon
  fruit(0.24, -0.72, 0, 0.36, '#ff8a1f');  // dalandan
  fruit(0.23, -0.26, 0, 0.5, '#d5202f');   // mansanas
  fruit(0.23, 0.22, 0, 0.42, '#ffa31f');   // ponkan
  fruit(0.21, 0.66, 0, 0.22, '#5c1f52');   // mangosteen
  fruit(0.2, 0.0, 0.3, 0.14, '#8fc74a');   // bayabas
  fruit(0.2, -0.42, 0.42, 0.2, '#f2d34a'); // peras
  fruit(0.19, 0.4, 0.36, 0.08, '#b05a2e'); // chico
  for (let i = 0; i < 26; i++) { // ubas
    const a = i * 2.4, r = 0.2 * Math.sqrt((i % 13) / 13);
    fruit(0.075, 0.82 + Math.cos(a) * r, i < 13 ? 0 : 0.1, 0.52 + Math.sin(a) * r * 0.8, '#6d2a86');
  }
  for (const [x, z] of [[-0.02, 0.8], [0.18, 0.76], [-0.95, 0.05]]) fruit(0.11, x, 0, z, '#c9363f'); // lansones, lychee

  const canvas = document.createElement('canvas');
  canvas.width = 640; canvas.height = 256;
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const tag = new T.Mesh(new T.PlaneGeometry(1.75, 0.7), new T.MeshBasicMaterial({ map, transparent: true }));
  tag.position.set(0, TABLE_Y - 0.36, 0.99);
  table.add(tag);
  table.position.set(0.55, 0, 2);
  scene.add(table);

  return name => {
    const g = canvas.getContext('2d');
    g.clearRect(0, 0, 640, 256);
    g.fillStyle = '#fff4d6'; g.beginPath(); g.roundRect(4, 4, 632, 248, 34); g.fill();
    g.lineWidth = 7; g.strokeStyle = '#e0a32e'; g.beginPath(); g.roundRect(18, 18, 604, 220, 24); g.stroke();
    g.fillStyle = '#7c1027'; g.textAlign = 'center';
    g.font = '600 40px Inter, sans-serif'; g.fillText(name ? 'Mula kay' : 'Manigong', 320, 80);
    let size = 116;
    do g.font = `700 ${size -= 4}px "Oleo Script", Georgia, serif`; while (g.measureText(name || 'Bagong Taon').width > 550 && size > 24);
    g.fillText(name || 'Bagong Taon', 320, 144 + size * 0.36);
    map.needsUpdate = true;
  };
}

function torotot(scene) {
  const g = new T.Group(), foil = stripes('#f5bd42', '#c2307e', 7, 1.5);
  const cone = new T.Mesh(new T.CylinderGeometry(0.4, 0.05, 1.5, 28, 1, true), new T.MeshPhongMaterial({ map: foil, shininess: 90, specular: '#fff0c0', side: T.DoubleSide }));
  cone.position.y = 0.85;
  const lip = new T.Mesh(new T.CylinderGeometry(0.06, 0.075, 0.22, 12), new T.MeshPhongMaterial({ color: '#fff4d6' }));
  const rim = new T.Mesh(new T.TorusGeometry(0.4, 0.035, 8, 32), new T.MeshPhongMaterial({ color: '#ffe08a', shininess: 90 }));
  rim.rotation.x = Math.PI / 2; rim.position.y = 1.6;
  g.add(cone, lip, rim);
  g.position.copy(HORN);
  g.rotation.set(0.12, 0, -0.3);
  scene.add(g);
  return g;
}

function kwitis(scene) {
  const bottle = new T.Mesh(new T.LatheGeometry([[0, 0], [0.22, 0], [0.24, 0.1], [0.24, 0.55], [0.1, 0.8], [0.09, 1.02], [0.11, 1.05]].map(p => new T.Vector2(...p)), 20), new T.MeshPhongMaterial({ color: '#3f9a6a', transparent: true, opacity: 0.75, shininess: 100, specular: '#d8ffe8' }));
  bottle.position.copy(KWITIS);
  scene.add(bottle);
  const g = new T.Group();
  const stick = new T.Mesh(new T.CylinderGeometry(0.025, 0.025, 1.9, 6), new T.MeshLambertMaterial({ color: '#d8b27a' }));
  stick.position.y = 0.95;
  const tube = new T.Mesh(new T.CylinderGeometry(0.17, 0.17, 0.75, 18), new T.MeshLambertMaterial({ map: stripes('#e2314a', '#fff1c0', 4, 1) }));
  tube.position.set(0, 1.95, 0.05);
  const tip = new T.Mesh(new T.ConeGeometry(0.23, 0.42, 18), new T.MeshPhongMaterial({ color: '#f5bd42', shininess: 60 }));
  tip.position.set(0, 2.53, 0.05);
  g.add(stick, tube, tip);
  scene.add(g);
  return g;
}

function bulbTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.beginPath(); g.arc(16, 16, 15, 0, 7); g.fill();
  return new T.CanvasTexture(c);
}

// Points that spell the year.
function yearPoints(text) {
  const c = document.createElement('canvas');
  c.width = 220; c.height = 90;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.font = '900 88px Arial, Roboto, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 110, 48);
  const d = g.getImageData(0, 0, 220, 90).data, pts = [];
  for (let y = 0; y < 90; y += 4) for (let x = 0; x < 220; x += 4) if (d[(y * 220 + x) * 4 + 3] > 120) pts.push([(x - 110) * 0.036, (45 - y) * 0.036]);
  return pts;
}

export function createScene(canvas, tapButton, words) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(50, 1, 0.1, 220), glow = glowTexture();
  scene.fog = new T.Fog('#3a3a78', 18, 75);
  scene.add(new T.HemisphereLight('#a9b6ff', '#5a4a58', 1.8));
  const moonlight = new T.DirectionalLight('#dfe4ff', 1.7);
  moonlight.position.set(-4, 9, 9);
  const flash = new T.PointLight('#ffc070', 14, 26, 1.3);
  flash.position.set(-0.5, 4, 5.5);
  scene.add(moonlight, flash);

  sky(scene, glow);
  land(scene);
  kubo(scene, glow);
  const hut = scene.children.at(-1);
  hut.position.set(-0.6, 0, -5.5);
  hut.rotation.y = 0.18;
  const palmA = palm(scene, 5, -5, 7, -0.6), palmB = palm(scene, -5.4, -6, 7.6, 0.5);
  palm(scene, 9, -9, 9, 0.8);
  const draw = mediaNoche(scene), horn = torotot(scene), rocket = kwitis(scene);

  const line = new T.QuadraticBezierCurve3(palmB.clone().add(V(0, -1.6, 0)), V(-0.4, 3.9, -2.6), palmA.clone().add(V(0, -1.4, 0)));
  scene.add(new T.Line(new T.BufferGeometry().setFromPoints(line.getPoints(30)), new T.LineBasicMaterial({ color: '#d9c6a0' })));
  const minis = [['#2fbf86', '#ffe08a'], ['#ff5c8d', '#ffd0e0'], ['#ffb02e', '#ff5c3c'], ['#4aa8ff', '#d8f0ff'], ['#b86bff', '#ffd76b'], ['#ff4d5e', '#ffd76b']].map(([a, b], i) => {
    const m = makeParol(glow, a, b, b, 0.3);
    m.position.copy(line.getPoint(0.1 + i * 0.16)).y -= 0.4;
    m.children.at(-1).material.opacity = 0.35;
    scene.add(m);
    return m;
  });

  const cloud = (n, size, color, vertexColors = false) => {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(n * 3), 3));
    if (vertexColors) g.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(n * 3), 3));
    const p = new T.Points(g, new T.PointsMaterial({ map: glow, size, color, vertexColors, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false }));
    p.frustumCulled = false;
    p.visible = false;
    scene.add(p);
    return p;
  };

  // Firework shells, reused in turn.
  const RAYS = 90, TRAIL = 3;
  const shells = Array.from({ length: 6 }, () => ({ pts: cloud(RAYS * TRAIL, 0.75, '#fff'), age: 9, at: V(), size: 1, dirs: Array.from({ length: RAYS }, (_, i) => {
    const y = 1 - 2 * (i + 0.5) / RAYS, r = Math.sqrt(1 - y * y), a = i * 2.39996, s = 0.85 + Math.random() * 0.2;
    return [Math.cos(a) * r * s, y * s, Math.sin(a) * r * s];
  }) }));
  let nextShell = 0;
  function explode(x, y, z, size, color) {
    const s = shells[nextShell++ % shells.length];
    s.age = 0; s.size = size;
    s.at.set(x, y, z);
    s.pts.material.color.set(color);
  }
  function updateShells(dt) {
    for (const s of shells) {
      s.age += dt;
      s.pts.visible = s.age < 2.2;
      if (!s.pts.visible) continue;
      const p = s.pts.geometry.attributes.position;
      for (let j = 0; j < TRAIL; j++) {
        const a = Math.max(0, s.age - j * 0.07), r = s.size * (1 - Math.exp(-2.6 * a)), drop = 0.55 * a * a;
        s.dirs.forEach(([x, y, z], i) => p.setXYZ(i * TRAIL + j, s.at.x + x * r, s.at.y + y * r - drop, s.at.z + z * r));
      }
      p.needsUpdate = true;
      s.pts.material.opacity = Math.min(1, 2.2 - s.age);
    }
  }

  const spots = yearPoints('2027'), year = cloud(spots.length, 0.32, '#ffd865');
  year.material.map = bulbTexture();
  year.material.blending = T.NormalBlending;
  const yearGlow = new T.Sprite(new T.SpriteMaterial({ map: glow, color: '#ff9a3c', blending: T.AdditiveBlending, transparent: true, depthWrite: false, fog: false }));
  yearGlow.scale.set(13, 6, 1);
  yearGlow.position.copy(SIGN).z -= 0.5;
  scene.add(yearGlow);
  const spark = cloud(40, 0.5, '#ffc45a');
  const CONFETTI = 170, bits = new T.InstancedMesh(new T.PlaneGeometry(0.11, 0.07), new T.MeshBasicMaterial({ side: T.DoubleSide }), CONFETTI), o = new T.Object3D();
  const paper = Array.from({ length: CONFETTI }, (_, i) => {
    bits.setColorAt(i, new T.Color(COLORS[i % COLORS.length]));
    return [(Math.random() - 0.3) * 3.6, 4 + Math.random() * 4.5, (Math.random() - 0.4) * 3, Math.random() * 6];
  });
  bits.frustumCulled = false;
  scene.add(bits);

  const eye = V(), look = V(), tmp = V();
  let t = 0, panel = 0, panelNow = 0, anchor = 'kwitis', run = 0, tweens = [], currentName = '';
  let flight = 0, written = 0, blown = 0, show = 0, onBoom = null;

  function tween(seconds, fn) {
    return new Promise(done => {
      if (still) { fn(1); return done(); }
      tweens.push({ age: 0, seconds, fn, done });
    });
  }
  const cam = (to, seconds) => {
    const e0 = eye.clone(), l0 = look.clone(), [e1, l1] = VIEWS[to];
    return tween(seconds, k => { eye.lerpVectors(e0, e1, ease(k)); look.lerpVectors(l0, l1, ease(k)); });
  };
  function placeRocket(k) {
    flight = k;
    const up = k * k;
    rocket.position.set(T.MathUtils.lerp(KWITIS.x, SIGN.x, up), 0.12 + up * (SIGN.y - 1.5), T.MathUtils.lerp(KWITIS.z, SIGN.z, up));
    rocket.rotation.z = -0.12 * k;
    rocket.visible = k < 1;
  }
  function writeYear(k) {
    written = k;
    year.visible = k > 0;
    const p = year.geometry.attributes.position, r = 1 - (1 - k) ** 3;
    spots.forEach(([x, y], i) => p.setXYZ(i, SIGN.x + x * r, SIGN.y + y * r, SIGN.z + Math.sin(i * 7) * 1.5 * (1 - r)));
    p.needsUpdate = true;
  }

  function reset() {
    run++;
    for (const w of tweens) w.done();
    tweens = [];
    blown = show = 0;
    anchor = 'kwitis';
    eye.copy(VIEWS.kwitis[0]); look.copy(VIEWS.kwitis[1]);
    placeRocket(0); writeYear(0);
    for (const s of shells) s.age = 9;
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
    camera.position.copy(eye).x += still ? 0 : Math.sin(t * 0.4) * 0.18;
    camera.lookAt(look);
    camera.updateMatrixWorld();

    if (!still) {
      minis.forEach((m, i) => { m.rotation.z = Math.sin(t * 1.3 + i) * 0.12; });
      const puff = blown > 0 && blown < 1.3 ? 1 + Math.sin(blown * 34) * 0.06 : 1;
      horn.scale.set(puff, 1 + (puff - 1) * 0.5, puff);
    }

    spark.visible = flight > 0 && flight < 1;
    if (spark.visible) {
      const p = spark.geometry.attributes.position;
      for (let i = 0; i < 40; i++) p.setXYZ(i, rocket.position.x + (Math.random() - 0.5) * 0.3, rocket.position.y + 1.5 - (i / 40) ** 1.4 * (0.4 + flight * 4), rocket.position.z + (Math.random() - 0.5) * 0.3);
      p.needsUpdate = true;
    }
    // On short screens the greeting text needs the space where the year hangs.
    const crowded = document.body.dataset.step === 'greeting' && innerHeight - panelNow < 450;
    year.material.opacity = crowded ? 0 : still ? 1 : 0.88 + Math.sin(t * 5) * 0.12;
    yearGlow.material.opacity = crowded ? 0 : written * 0.4;

    if (show && !still) { // keep the sky busy, but only a few shells at a time
      show -= dt;
      if (show <= 0) {
        show = 0.75 + Math.random() * 0.8;
        const side = nextShell % 2 ? 1 : -1;
        explode(side * (2.6 + Math.random() * 3), 7 + Math.random() * 7, -12 - Math.random() * 5, 2.2 + Math.random() * 1.6, COLORS[nextShell % COLORS.length]);
        onBoom?.(0.14);
      }
    }
    updateShells(dt);
    flash.intensity = 14 + 60 * Math.max(0, 1 - Math.min(...shells.map(s => s.age)) * 2);

    bits.visible = blown > 0 && blown < 4;
    if (blown) blown += dt;
    if (bits.visible) {
      paper.forEach(([x, y, z, q], i) => {
        const slow = 1 - Math.exp(-1.6 * blown);
        o.position.set(HORN.x + 0.5 + x * slow, HORN.y + 1.6 + y * slow * 0.7 - 1.3 * blown * blown * 0.45, HORN.z + z * slow);
        o.rotation.set(q + blown * 5, q * 2 + blown * 3, 0);
        o.scale.setScalar(Math.min(1, 4 - blown));
        o.updateMatrix();
        bits.setMatrixAt(i, o.matrix);
      });
      bits.instanceMatrix.needsUpdate = true;
    }

    if (!tapButton.hidden) { // keep the button just above the thing to tap
      if (anchor === 'torotot') tmp.set(HORN.x + 0.4, HORN.y + 1.95, HORN.z);
      else tmp.set(KWITIS.x, 3.1, KWITIS.z);
      tmp.project(camera);
      const y = Math.max((1 - tmp.y) / 2 * innerHeight - 48, words.hidden ? 12 : words.getBoundingClientRect().bottom + 6);
      const w = tapButton.offsetWidth, x = T.MathUtils.clamp((tmp.x + 1) / 2 * innerWidth - w / 2, 12, innerWidth - w - (y < 60 ? 64 : 12)); // clear of the sound button
      tapButton.style.transform = `translate(${x}px, ${y}px)`;
    }
    renderer.render(scene, camera);
  }

  reset();
  resize();
  addEventListener('resize', resize);
  document.fonts?.load('700 60px "Oleo Script"').then(() => draw(currentName), () => {});
  let last = performance.now();
  renderer.setAnimationLoop(now => { const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now; frame(dt); });

  return {
    setName(name) { currentName = name; draw(name); },
    setPanel(px) { panel = px; },
    reset,
    async launch(boom) {
      const id = run;
      onBoom = boom;
      cam('sky', 2);
      await tween(1.8, placeRocket);
      if (id !== run) return;
      if (!still) explode(SIGN.x, SIGN.y, SIGN.z - 1, 4.2, '#ff8fdc');
      boom(0.8);
      await tween(1.3, writeYear);
      if (id !== run) return;
      await tween(1.1, () => {});
      if (id !== run) return;
      anchor = 'torotot';
      await cam('torotot', 1.9);
    },
    async blow(boom) {
      const id = run;
      onBoom = boom;
      blown = 0.001;
      await tween(1.3, () => {});
      if (id !== run) return;
      show = 0.3;
      await cam('greeting', 2.3);
    },
    finish() { // the page went ahead while the scene was still loading
      const greeting = document.body.dataset.step === 'greeting';
      placeRocket(1); writeYear(1);
      anchor = 'torotot';
      const [e, l] = VIEWS[greeting ? 'greeting' : 'torotot'];
      eye.copy(e); look.copy(l);
      if (greeting) show = 0.3;
    },
  };
}
