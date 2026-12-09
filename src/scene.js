import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const asset = name => window.KR_ASSETS?.[name] || `assets/${name}`;
const loader = new THREE.TextureLoader();
async function texture(name, color = true) {
  const t = await loader.loadAsync(asset(name));
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/* студия с цветным светом: из неё берутся отблески на металле и стекле */
function studio(renderer) {
  const s = new THREE.Scene();
  s.background = new THREE.Color(0x0b0b12);
  const lamp = (color, power, w, h, x, y, z) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  lamp('#ffffff', 3.2, 9, 2.2, 0, 6, 3);
  lamp('#ffffff', 1.6, 1.2, 9, -6, 0, 3);
  lamp('#ff2447', 3.0, 4, 6, 7, -1, 0);
  lamp('#7a52ff', 2.6, 5, 5, -5, -3, -4);
  lamp('#35b4ff', 2.2, 6, 2, 2, -6, 2);
  lamp('#ffffff', 1.8, .7, 8, 3.5, 1, 7);
  lamp('#ffffff', .7, 9, .9, -1, -2.2, 8);
  lamp('#8d93ad', .5, 8, 3, 0, 3.5, 8);
  const pm = new THREE.PMREMGenerator(renderer);
  const env = pm.fromScene(s, .035).texture;
  pm.dispose();
  return env;
}

function roundedRect(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
  s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  return s;
}
function face(w, h, r) {
  const g = new THREE.ShapeGeometry(roundedRect(w, h, r), 24);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5);
  return g;
}
function slab(w, h, r, depth, bevel, material) {
  const g = new THREE.ExtrudeGeometry(roundedRect(w - bevel * 2, h - bevel * 2, r - bevel), { depth: depth - bevel * 2, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 5, curveSegments: 24 });
  g.center();
  return new THREE.Mesh(g, material);
}

async function buildCard() {
  const [front, back, bump] = await Promise.all([texture('card-front.webp'), texture('card-back.webp'), texture('card-bump.webp', false)]);
  const card = new THREE.Group();
  const w = 3.37, h = w * 807 / 1280, r = .16, d = .05;
  card.add(slab(w, h, r, d, .008, new THREE.MeshStandardMaterial({ color: 0xcfd2da, metalness: 1, roughness: .25 })));
  const mat = (map, extra) => new THREE.MeshPhysicalMaterial({ map, metalness: .35, roughness: .42, clearcoat: 1, clearcoatRoughness: .12, envMapIntensity: .75, ...extra });
  const f = new THREE.Mesh(face(w - .012, h - .012, r - .006), mat(front, { bumpMap: bump, bumpScale: 3 }));
  f.position.z = d / 2 + .001;
  const b = new THREE.Mesh(face(w - .012, h - .012, r - .006), mat(back));
  b.position.z = -d / 2 - .001; b.rotation.y = Math.PI;
  card.add(f, b);
  return { object: card, size: [3.55, 2.5], rest: [-.12, -.38, .13], tilt: 1 };
}

function markShapes() {
  const g = window.KR_MARK;
  const data = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg">${g}</svg>`);
  return data.paths.flatMap(p => p.toShapes());
}
function inflatedMark(height, material) {
  const pieces = new THREE.Group();
  for (const shape of markShapes()) {
    const pts = shape.getPoints(48);
    const box = new THREE.Box2().setFromPoints(pts);
    const step = .55, x0 = box.min.x - step, y0 = box.min.y - step;
    const nx = Math.ceil((box.max.x - x0) / step) + 2, ny = Math.ceil((box.max.y - y0) / step) + 2;
    const X = new Float32Array(nx * ny), Y = new Float32Array(nx * ny), D = new Float32Array(nx * ny), inside = new Uint8Array(nx * ny);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i, x = x0 + i * step, y = y0 + j * step;
      let best = 1e9, bx = x, by = y, odd = 0;
      for (let a = 0, b = pts.length - 1; a < pts.length; b = a++) {
        const p = pts[a], q = pts[b], dx = q.x - p.x, dy = q.y - p.y;
        const t = Math.max(0, Math.min(1, ((x - p.x) * dx + (y - p.y) * dy) / (dx * dx + dy * dy || 1)));
        const cx = p.x + dx * t, cy = p.y + dy * t, d = (x - cx) ** 2 + (y - cy) ** 2;
        if (d < best) { best = d; bx = cx; by = cy; }
        if ((p.y > y) !== (q.y > y) && x < p.x + (y - p.y) / dy * dx) odd ^= 1;
      }
      inside[k] = odd;
      X[k] = odd ? x : bx; Y[k] = odd ? y : by; D[k] = odd ? Math.sqrt(best) : 0;
    }
    const R = 9.5;
    let H = D.map(d => d ? 7.5 * Math.sqrt(1 - (1 - Math.min(d / R, 1)) ** 2) : 0);
    for (let n = 0; n < 5; n++) {
      const next = H.slice();
      for (let k = nx; k < H.length - nx; k++) if (inside[k] && D[k] > 1.4) next[k] = (H[k] * 4 + H[k - 1] + H[k + 1] + H[k - nx] + H[k + nx]) / 8;
      H = next;
    }
    for (const side of [1, -1]) {
      const pos = new Float32Array(nx * ny * 3), index = [];
      for (let k = 0; k < nx * ny; k++) pos.set([X[k], Y[k], H[k] * side], k * 3);
      for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
        const a = j * nx + i, b = a + 1, c = a + nx + 1, d = a + nx;
        if (!(inside[a] || inside[b] || inside[c] || inside[d])) continue;
        if (side > 0) index.push(a, b, c, a, c, d); else index.push(a, c, b, a, d, c);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setIndex(index);
      g.computeVertexNormals();
      pieces.add(new THREE.Mesh(g, material));
    }
  }
  // из координат SVG (ось Y вниз) в мир, с центром в нуле
  const k = height / 90;
  pieces.children.forEach(m => m.geometry.translate(-52, -50, 0).rotateX(Math.PI).scale(k, k, k));
  return pieces;
}

function coin(symbol, color) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = color; x.fillRect(0, 0, 256, 256);
  x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 8;
  x.beginPath(); x.arc(128, 128, 104, 0, Math.PI * 2); x.stroke();
  x.fillStyle = '#fff'; x.font = '600 128px Onest, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(symbol, 128, 138);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  const g = new THREE.Group();
  g.add(slab(.7, .7, .35, .11, .03, new THREE.MeshStandardMaterial({ color, metalness: .85, roughness: .22 })));
  for (const side of [1, -1]) {
    const f = new THREE.Mesh(new THREE.CircleGeometry(.31, 48), new THREE.MeshPhysicalMaterial({ map, metalness: .35, roughness: .32, clearcoat: 1 }));
    f.position.z = side * .057; if (side < 0) f.rotation.y = Math.PI;
    g.add(f);
  }
  return g;
}

async function buildMark() {
  await document.fonts.load('600 128px Onest', '₽');
  const object = new THREE.Group();
  object.add(inflatedMark(2.5, new THREE.MeshStandardMaterial({ color: 0xe4e7f0, metalness: 1, roughness: .06, envMapIntensity: 1.15, side: THREE.DoubleSide })));
  const orbit = new THREE.Group();
  const coins = [['₽', '#d51c39'], ['₮', '#1c9e79'], ['G', '#2489d0'], ['₿', '#d97d12']].map(([s, c], i) => {
    const m = coin(s, c); orbit.add(m); return m;
  });
  const place = t => coins.forEach((m, i) => {
    const a = t * .35 + i * Math.PI / 2;
    m.position.set(Math.cos(a) * 2.05, Math.sin(a * 2 + i) * .28 + Math.sin(a) * -.55, Math.sin(a) * 1.15);
    m.rotation.set(.15, Math.sin(t * .8 + i) * .7, Math.sin(t * .5 + i) * .25);
  });
  place(0);
  object.add(orbit);
  return { object, size: [4.9, 3.6], rest: [.02, -.3, 0], tilt: .7, update: place };
}

const builders = { card: buildCard, mark: buildMark };

async function mount(el) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene();
  scene.environment = studio(renderer);
  const camera = new THREE.PerspectiveCamera(28, 1, .1, 100);
  const key = new THREE.DirectionalLight(0xffffff, .6); key.position.set(-2, 3, 5); scene.add(key);

  const item = await builders[el.dataset.scene]();
  const pivot = new THREE.Group();
  pivot.add(item.object);
  scene.add(pivot);
  el.append(renderer.domElement);
  renderer.domElement.setAttribute('aria-hidden', 'true');

  const fit = () => {
    const { width, height } = el.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    camera.position.z = Math.max(item.size[1] / 2 / t, item.size[0] / 2 / (t * camera.aspect)) + .5;
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(() => { fit(); renderer.render(scene, camera); }).observe(el);
  fit();

  /* вращение мышью, пальцем и стрелками */
  let rx = 0, ry = 0, vx = 0, vy = 0, down = null, lastTouch = -1e9, px = 0, py = 0;
  el.addEventListener('pointerdown', e => {
    if (e.button) return;
    down = { x: e.clientX, y: e.clientY };
    el.setPointerCapture(e.pointerId);
    el.classList.add('touched');
    vx = vy = 0;
  });
  el.addEventListener('pointermove', e => {
    if (!down) return;
    vy = (e.clientX - down.x) * .009;
    vx = (e.clientY - down.y) * .006;
    ry += vy; rx = THREE.MathUtils.clamp(rx + vx, -.8, .8);
    down = { x: e.clientX, y: e.clientY };
    lastTouch = performance.now();
  });
  for (const type of ['pointerup', 'pointercancel']) el.addEventListener(type, () => { down = null; lastTouch = performance.now(); });
  el.tabIndex = 0;
  el.setAttribute('role', 'group');
  el.setAttribute('aria-label', '3D-модель: вращается стрелками влево и вправо');
  el.addEventListener('keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault(); vy = e.key === 'ArrowLeft' ? -.09 : .09; lastTouch = performance.now();
  });
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    px = e.clientX / innerWidth - .5; py = e.clientY / innerHeight - .5;
  }, { passive: true });

  let visible = false, raf = 0, t = 0, last = 0, sx = 0, sy = 0;
  const frame = now => {
    const dt = Math.min((now - last) / 1000 || .016, .05); last = now; t += dt;
    if (!down) {
      ry += vy; rx = THREE.MathUtils.clamp(rx + vx, -.8, .8);
      vy *= .93; vx *= .88;
      if (now - lastTouch > 2600) {
        const home = Math.round(ry / (Math.PI * 2)) * Math.PI * 2;
        ry += (home - ry) * .025; rx += -rx * .03;
      }
    }
    const box = el.getBoundingClientRect();
    const scroll = THREE.MathUtils.clamp((box.top + box.height / 2) / innerHeight - .5, -1, 1);
    const move = calm ? 0 : 1;
    sx += (py * .22 * move - sx) * .05;
    sy += ((px * .4 + scroll * .5) * item.tilt * move - sy) * .05;
    const [ax, ay, az] = item.rest;
    pivot.rotation.set(ax + rx + sx, ay + ry + sy + Math.sin(t * .55) * .12 * move, az);
    pivot.position.y = Math.sin(t * .9) * .055 * move;
    if (move) item.update?.(t);
    renderer.render(scene, camera);
    raf = visible && !document.hidden ? requestAnimationFrame(frame) : 0;
  };
  const wake = () => { if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake(); }, { rootMargin: '100px' }).observe(el);
  document.addEventListener('visibilitychange', wake);
  renderer.domElement.addEventListener('webglcontextlost', () => el.classList.remove('ready'));
  renderer.render(scene, camera);
  el.classList.add('ready');
}

// сцены создаются по мере приближения к экрану
const near = new IntersectionObserver(entries => entries.forEach(e => {
  if (!e.isIntersecting) return;
  near.unobserve(e.target);
  mount(e.target).catch(err => console.warn('3D недоступно, показана картинка:', err.message));
}), { rootMargin: '500px' });
document.querySelectorAll('[data-scene]').forEach(el => near.observe(el));
