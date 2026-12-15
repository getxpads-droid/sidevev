import * as THREE from './vendor/three.module.min.js';

const MAIN = ['luxury','nettbutikk','restaurant','portfolio','agency','saas','tech','fashion','frisor','kafe','rorlegger','tannlege'];
const ALL = MAIN.concat(['elektriker','bilverksted','trening','regnskap','snekker','blomster','hudpleie','renhold','maler']);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isMobile = matchMedia('(max-width: 720px), (pointer: coarse)').matches;
const canvas = document.getElementById('scene');
const CAPTURE = new URLSearchParams(location.search).has('capture');

/* ---------- DOM: form + reveals (work even without WebGL) ---------- */
const dlg = document.getElementById('intake');
const form = document.getElementById('intake-form');
document.querySelectorAll('[data-open-form]').forEach(b => b.addEventListener('click', () => {
  form.querySelector('.form-body').hidden = false; form.querySelector('.thanks').hidden = true;
  form.elements.package.value = b.dataset.package || '';
  if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
}));
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
form.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => dlg.close()));
form.addEventListener('submit', e => {
  e.preventDefault();
  const err = document.getElementById('form-error');
  const data = Object.fromEntries(new FormData(form).entries());
  const ok = Object.entries(data).every(([k, v]) => k === 'package' || String(v).trim()) && /.+@.+\..+/.test(data.email);
  if (!ok) { err.hidden = false; return; }
  err.hidden = true;
  try { const list = JSON.parse(localStorage.getItem('sidevev-intake') || '[]'); list.push({ ...data, at: new Date().toISOString() }); localStorage.setItem('sidevev-intake', JSON.stringify(list)); } catch (_) {}
  form.reset();
  form.querySelector('.form-body').hidden = true; form.querySelector('.thanks').hidden = false;
});

/* With more content sections, map page progress so the final composition completes exactly when
   the final section fills the viewport (camera journey 0 -> 0.86 before it, 0.86 -> 1 across it). */
let finalStart = 0.8;
function measureFinal() {
  const f = document.getElementById('final'), max = document.documentElement.scrollHeight - innerHeight;
  finalStart = max > 0 ? Math.min(0.98, Math.max(0.05, (f.offsetTop - innerHeight * 0.6) / max)) : 1;
  return finalStart;
}
function storyProgress(p) {
  const fs = finalStart;
  if (p <= fs) return 0.86 * (p / fs);
  return 0.86 + 0.14 * Math.min(1, (p - fs) / Math.max(1e-6, 1 - fs));
}
measureFinal();
addEventListener('resize', measureFinal); addEventListener('load', measureFinal);
window.__story = () => ({ finalStart, target });
const gsap = window.gsap, ST = window.ScrollTrigger;
let target = 0, vel = 0;
if (gsap && ST) {
  gsap.registerPlugin(ST);
  ST.create({ trigger: document.documentElement, start: 'top top', end: 'bottom bottom',
    onUpdate: s => { target = storyProgress(s.progress); vel = s.getVelocity(); } });
  if (!reduce) {
    gsap.utils.toArray('.reveal').forEach(el => gsap.to(el, { opacity: 1, y: 0, ease: 'power2.out',
      scrollTrigger: { trigger: el, start: 'top 85%', end: 'top 45%', scrub: 0.6 } }));
    gsap.from('.final-inner > *', { opacity: 0, y: 40, scale: .96, stagger: .12, ease: 'power3.out',
      scrollTrigger: { trigger: '#final', start: 'top 60%', end: 'top 5%', scrub: 0.8 } });
    gsap.to('.hero > *', { opacity: 0, y: -60, stagger: .04, ease: 'none',
      scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom 30%', scrub: true } });
  }
} else {
  addEventListener('scroll', () => { const m = document.documentElement.scrollHeight - innerHeight; target = storyProgress(m > 0 ? scrollY / m : 0); }, { passive: true });
  document.querySelectorAll('.reveal').forEach(el => { el.style.opacity = 1; el.style.transform = 'none'; });
}

/* ---------- WebGL ---------- */
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: !isMobile, alpha: true, powerPreference: 'high-performance' }); }
catch (e) { renderer = null; }
if (!renderer) {
  document.body.classList.add('no-webgl');
  const fb = document.getElementById('fallback');
  ALL.slice(0, 12).forEach(k => { const i = new Image(); i.src = 'assets/mockups/' + k + '.jpg'; i.alt = ''; fb.appendChild(i); });
} else {
  start();
}

function smooth(e0, e1, x) { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); }
const lerp = (a, b, t) => a + (b - a) * t;

function glowTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 192; const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 256, 192); grad.addColorStop(0, '#3b82ff'); grad.addColorStop(.6, '#8b5cf6'); grad.addColorStop(1, '#e8c27a');
  g.shadowColor = '#7c6cff'; g.shadowBlur = 28; g.strokeStyle = grad; g.lineWidth = 6;
  g.beginPath(); g.roundRect(34, 34, 188, 124, 10); g.stroke(); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function fadeTexture() {
  const c = document.createElement('canvas'); c.width = 4; c.height = 128; const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 128); grad.addColorStop(0, '#000'); grad.addColorStop(.55, '#000'); grad.addColorStop(1, '#5a5a5a');
  g.fillStyle = grad; g.fillRect(0, 0, 4, 128); return new THREE.CanvasTexture(c);
}
function dotTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.3, 'rgba(255,255,255,.6)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
}
function loadImg(src) { return new Promise((res, rej) => { const i = new Image(); i.decoding = 'async'; i.onload = () => res(i); i.onerror = rej; i.src = src; }); }

async function start() {
  const maxDpr = isMobile ? 1.5 : 1.75;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, maxDpr));
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x05040f, 0.028);
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);

  const CW = 2.4, CH = CW * 880 / 1280;
  const imgs = await Promise.all(ALL.map(k => loadImg('assets/mockups/' + k + '.jpg')));
  const texW = isMobile ? 640 : 1024;
  const tex = {};
  ALL.forEach((k, i) => {
    let src = imgs[i];
    if (src.naturalWidth > texW) { const c = document.createElement('canvas'); c.width = texW; c.height = Math.round(texW * src.naturalHeight / src.naturalWidth); c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); src = c; }
    const t = src instanceof HTMLCanvasElement ? new THREE.CanvasTexture(src) : new THREE.Texture(src);
    t.needsUpdate = true; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy()); tex[k] = t;
  });

  /* main orbit cards */
  const plane = new THREE.PlaneGeometry(CW, CH);
  const glowGeo = new THREE.PlaneGeometry(CW * 1.36, CH * 1.55);
  const glowTex = glowTexture(), fadeTex = fadeTexture();
  const cards = MAIN.map((k, i) => {
    const g = new THREE.Group();
    const face = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ map: tex[k], side: THREE.DoubleSide, fog: true }));
    const glow = new THREE.Mesh(glowGeo, new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, opacity: .38, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    glow.position.z = -0.02;
    const refl = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ map: tex[k], alphaMap: fadeTex, transparent: true, opacity: .22, depthWrite: false, side: THREE.DoubleSide }));
    refl.scale.y = -1; refl.position.y = -CH - 0.06;
    g.add(glow, face, refl);
    scene.add(g);
    return { g, glow, face, refl, phase: i / MAIN.length * Math.PI * 2, wob: Math.random() * 6 };
  });

  /* distant field of many small websites (one draw call) */
  const atlasCols = 5, atlasRows = Math.ceil(ALL.length / atlasCols);
  const ac = document.createElement('canvas'); const cw = 256, ch = 176; ac.width = cw * atlasCols; ac.height = ch * atlasRows;
  const ag = ac.getContext('2d'); imgs.forEach((im, i) => ag.drawImage(im, (i % atlasCols) * cw, Math.floor(i / atlasCols) * ch, cw, ch));
  const atlas = new THREE.CanvasTexture(ac); atlas.colorSpace = THREE.SRGBColorSpace;
  const FIELD = isMobile ? 110 : 190;
  const fieldGeo = new THREE.PlaneGeometry(1.2, 0.825);
  const offs = new Float32Array(FIELD * 2);
  for (let i = 0; i < FIELD; i++) { const a = i % ALL.length; offs[i * 2] = (a % atlasCols) / atlasCols; offs[i * 2 + 1] = 1 - (Math.floor(a / atlasCols) + 1) / atlasRows; }
  fieldGeo.setAttribute('aOff', new THREE.InstancedBufferAttribute(offs, 2));
  const fieldMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { map: { value: atlas }, scale: { value: new THREE.Vector2(1 / atlasCols, 1 / atlasRows) } },
    vertexShader: 'attribute vec2 aOff; uniform vec2 scale; varying vec2 vUv; varying float vD; void main(){ vUv = aOff + uv*scale; vec4 mv = modelViewMatrix * instanceMatrix * vec4(position,1.0); vD = -mv.z; gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform sampler2D map; varying vec2 vUv; varying float vD; void main(){ vec3 c = texture2D(map, vUv).rgb; float a = clamp(1.0 - (vD-10.0)/34.0, 0.12, 0.6); vec3 tint = mix(c, vec3(0.35,0.45,1.0), 0.35); gl_FragColor = vec4(tint, a); }'
  });
  const field = new THREE.InstancedMesh(fieldGeo, fieldMat, FIELD);
  const dm = new THREE.Object3D();
  for (let i = 0; i < FIELD; i++) {
    const r = 14 + Math.random() * 20, th = Math.random() * Math.PI * 2, y = (Math.random() - .5) * 26;
    dm.position.set(Math.cos(th) * r, y, Math.sin(th) * r); dm.lookAt(0, y * .5, 0);
    dm.scale.setScalar(.7 + Math.random() * 1.1); dm.updateMatrix(); field.setMatrixAt(i, dm.matrix);
  }
  scene.add(field);

  /* particles: blue / violet / gold */
  const PN = isMobile ? 550 : 1100;
  const pp = new Float32Array(PN * 3), pc = new Float32Array(PN * 3);
  const palette = [new THREE.Color('#3b82ff'), new THREE.Color('#8b5cf6'), new THREE.Color('#e8c27a'), new THREE.Color('#9fb6ff')];
  for (let i = 0; i < PN; i++) {
    const r = 4 + Math.random() * 34, th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
    pp.set([r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph) * .7, r * Math.sin(ph) * Math.sin(th)], i * 3);
    const c = palette[Math.random() < .12 ? 2 : Math.floor(Math.random() * 4) === 2 ? 3 : Math.floor(Math.random() * 2)]; pc.set([c.r, c.g, c.b], i * 3);
  }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('color', new THREE.BufferAttribute(pc, 3));
  const points = new THREE.Points(pg, new THREE.PointsMaterial({ size: .09, map: dotTexture(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(points);

  /* camera path keyed by scroll progress */
  const K = [
    { p: 0.00, pos: [0, 3.0, 12.5], look: [0, 1.9, 0] },
    { p: 0.22, pos: [5.5, 0.9, 8.0], look: [0, -.2, 0] },
    { p: 0.46, pos: [0.6, 1.5, 3.6], look: [-0.4, 0.2, -5] },
    { p: 0.68, pos: [-4.5, 3.2, 6.5], look: [0, -.4, 0] },
    { p: 0.86, pos: [0, 0.6, 8.4], look: [0, 0, 0] },
    { p: 1.00, pos: [0, 0.3, 10.2], look: [0, 0, 0] }
  ];
  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();
  function camAt(p) {
    let i = 0; while (i < K.length - 2 && p > K[i + 1].p) i++;
    const a = K[i], b = K[i + 1], t = smooth(a.p, b.p, p);
    camPos.set(lerp(a.pos[0], b.pos[0], t), lerp(a.pos[1], b.pos[1], t), lerp(a.pos[2], b.pos[2], t));
    camLook.set(lerp(a.look[0], b.look[0], t), lerp(a.look[1], b.look[1], t), lerp(a.look[2], b.look[2], t));
  }

  const tilt = new THREE.Euler(), qOut = new THREE.Quaternion(), qCam = new THREE.Quaternion(), helper = new THREE.Object3D();
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  addEventListener('pointermove', e => { pointer.x = e.clientX / innerWidth - .5; pointer.y = e.clientY / innerHeight - .5; }, { passive: true });

  let aspect = 1, mobileScale = 1;
  function resize() {
    const w = innerWidth, h = innerHeight; aspect = w / h;
    renderer.setSize(w, h, false); camera.aspect = aspect;
    camera.fov = aspect < 0.8 ? 62 : 45; mobileScale = aspect < 0.8 ? 1.25 : 1;
    camera.updateProjectionMatrix();
  }
  resize(); addEventListener('resize', resize);

  /* SYSTEM 1: permanent orbital rotation (never paused, never reset)
     SYSTEM 2: scroll layer — damped progress + velocity boost, applied on top */
  let orbit = 0, sp = 0, boost = 0, last = performance.now(), elapsed = 0;
  const BASE_SPEED = reduce ? 0 : 0.16;
  const state = window.__sidevev = { get orbit() { return orbit; }, get progress() { return sp; }, frames: 0 };

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; elapsed += dt;
    if (reduce) { sp = 0.86; } else {
      sp += (target - sp) * (1 - Math.exp(-dt * 4.5));
      const vb = Math.min(Math.abs(vel) / 900, 3.2); vel *= Math.exp(-dt * 6);
      boost += (vb - boost) * (1 - Math.exp(-dt * 3));
    }
    orbit += dt * BASE_SPEED * (1 + boost * 1.6 + smooth(0.25, 0.6, sp) * 0.8);

    const fin = smooth(0.72, 0.97, sp);
    const mid = smooth(0.30, 0.50, sp) * (1 - smooth(0.62, 0.80, sp));
    const R = lerp(lerp(5.2, 6.4, smooth(0.0, 0.3, sp)), 4.6, smooth(0.55, 0.8, sp)) * mobileScale;
    tilt.set(lerp(0.16, 0.42, smooth(0.15, 0.45, sp)) * (1 - fin) + Math.sin(elapsed * .21) * .03, 0, lerp(-0.06, 0.12, smooth(0.5, 0.75, sp)) * (1 - fin));
    camAt(sp);
    pointer.sx += (pointer.x - pointer.sx) * .05; pointer.sy += (pointer.y - pointer.sy) * .05;
    camPos.x += pointer.sx * 0.8; camPos.y -= pointer.sy * 0.5;
    if (aspect < 0.8) { camPos.multiplyScalar(lerp(1.15, 1.1, fin)); }
    camera.position.copy(camPos); camera.lookAt(camLook);

    const N = cards.length;
    for (let i = 0; i < N; i++) {
      const c = cards[i], a = orbit + c.phase;
      const inner = (i % 2) ? 1 - 0.34 * mid : 1 + 0.12 * mid;
      const wave = Math.sin(a * 2 + c.wob + elapsed * .5) * lerp(0.35, 0.9, mid) + ((i % 3) - 1) * 0.9 * mid;
      tmpA.set(Math.cos(a) * R * inner, wave, Math.sin(a) * R * inner).applyEuler(tilt);
      const hr = (aspect < 0.8 ? 2.3 : 4.4), a2 = a * 0.5 + c.phase;
      let oy = Math.sin(a2) * hr * (aspect < 0.8 ? 2.1 : 0.82);
      if (aspect >= 0.8) { if (oy < -1.9) oy = -4.6 - (oy + 1.9) * 0.45; else if (oy < 0) oy = -1.9 + oy * 0.2; }
      else { if (oy > -1.2 && oy < 2.0) oy = oy < 0.4 ? -1.7 - (oy + 1.2) * 0.3 : 2.4 + (oy - 0.4) * 0.3; }
      tmpB.set(Math.cos(a2) * hr * (aspect < 0.8 ? 1 : 1.45), oy, -3.2 - (i % 3) * 0.9);
      c.g.position.lerpVectors(tmpA, tmpB, fin);
      helper.position.copy(c.g.position); helper.lookAt(tmpA.x * 2, tmpA.y * 2, tmpA.z * 2); qOut.copy(helper.quaternion);
      helper.lookAt(camera.position); qCam.copy(helper.quaternion);
      c.g.quaternion.copy(qOut).slerp(qCam, lerp(0.45, 1, fin));
      const s = lerp(1, aspect < 0.8 ? 0.62 : 0.78, fin) * (1 + 0.1 * Math.sin(elapsed * .7 + c.wob));
      c.g.scale.setScalar(s);
      c.face.material.color.setScalar(lerp(1, 0.5, fin)); c.refl.material.opacity = 0.22 * (1 - fin);
      c.glow.material.opacity = 0.28 + 0.16 * fin + 0.06 * Math.sin(elapsed * 1.3 + c.wob);
    }
    field.rotation.y = orbit * 0.18 + sp * 1.2;
    field.position.y = lerp(4, -4, sp);
    points.rotation.y = -orbit * 0.06; points.rotation.x = sp * 0.3;
    renderer.render(scene, camera);
    state.frames++;
    if (!CAPTURE) requestAnimationFrame(frame);
  }
  if (CAPTURE) { let vt = performance.now(); last = vt; window.__step = () => { vt += 1000 / 30; frame(vt); }; frame(vt); } else requestAnimationFrame(frame);
}
