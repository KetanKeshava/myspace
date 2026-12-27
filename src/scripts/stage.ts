import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as shapes from './shapes';
import type { Shape, Tower } from './shapes';

type Palette = [base: string, accent: string, dim: string];
const ORANGE = '#ff5a26';
const palettes: Record<'dark' | 'light', Record<string, Palette>> = {
  dark: {
    signal: ['#c9d1dd', ORANGE, '#5b6577'], lora: ['#c9d1dd', ORANGE, '#7f8aa0'], hypnogram: ['#b9c6f2', ORANGE, '#5268c4'],
    chat: ['#d9ebe2', '#2fb886', '#7aa593'], coverage: ['#ecd9d4', ORANGE, '#7c5a58'], ticket: ['#f4efff', '#7c4dff', '#b49cff'],
    crowd: ['#f4efff', '#8b5cf6', '#b49cff'], certificate: ['#f4efff', '#7c4dff', '#a99bd0'], code: ['#f7f4ff', '#1a0d38', '#f7f4ff'],
    dropout: ['#b9c6f2', ORANGE, '#7f93dc'], confusion: ['#b9c6f2', ORANGE, '#5268c4'], batch: ['#b9c6f2', ORANGE, '#8498e0'],
    branches: ['#f0dcdc', '#f0433a', '#9a6a6c'], clock: ['#e6ebf5', '#f0433a', '#8496b4'], animal: ['#a9b5ab', ORANGE, '#8d9b90'], heatmap: ['#5f9a8c', ORANGE, '#c9e6c0'],
    skyline: ['#c9d1dd', ORANGE, '#8d98ac'], text: ['#14171f', '#ffffff', '#14171f'],
  },
  light: {
    signal: ['#ffffff', ORANGE, '#a9b4c4'], lora: ['#ffffff', ORANGE, '#b9c3d1'], hypnogram: ['#ffffff', ORANGE, '#5a74e6'],
    chat: ['#ffffff', '#12996a', '#a6cdbd'], coverage: ['#ffffff', ORANGE, '#c99f9a'], ticket: ['#ffffff', '#7c4dff', '#b49cff'],
    crowd: ['#ffffff', '#8b5cf6', '#b49cff'], certificate: ['#ffffff', '#7c4dff', '#a99bd0'], code: ['#f7f4ff', '#1a0d38', '#f7f4ff'],
    dropout: ['#ffffff', ORANGE, '#aab8f0'], confusion: ['#ffffff', ORANGE, '#5a74e6'], batch: ['#ffffff', ORANGE, '#aab8f0'],
    branches: ['#ffffff', '#d3281f', '#c78f8f'], clock: ['#ffffff', '#d3281f', '#8fa3c4'], animal: ['#93a096', ORANGE, '#7e8c82'], heatmap: ['#ffffff', ORANGE, '#6fb8a4'],
    skyline: ['#ffffff', ORANGE, '#b9c3d1'], text: ['#14171f', '#ffffff', '#14171f'],
  },
};

export interface StageOptions { canvas: HTMLCanvasElement; sections: HTMLElement[]; towers: Tower[]; reduced: boolean; phrase: string }

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (x: number) => x * x * (3 - 2 * x);

export function createStage({ canvas, sections, towers, reduced, phrase }: StageOptions) {
  const small = matchMedia('(max-width: 860px)').matches;
  const N = small ? 1500 : 2600;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.75 : 2));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 1, 60);
  camera.position.z = 16;
  const sky = new THREE.HemisphereLight('#ffffff', '#8a93a8', 1.5);
  const sun = new THREE.DirectionalLight('#fff4e8', 2.9);
  sun.position.set(-6, 10, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 10, bottom: -10, near: 1, far: 36 });
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 3;
  const rim = new THREE.DirectionalLight('#b8c8ff', 0.7);
  rim.position.set(8, 2, -4);
  scene.add(sky, sun, rim);

  const group = new THREE.Group();
  const mesh = new THREE.InstancedMesh(new RoundedBoxGeometry(1, 1, 1, 1, 0.07), new THREE.MeshStandardMaterial({ roughness: 0.62 }), N);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3);
  group.add(mesh);
  scene.add(group);

  const build: Record<string, () => Shape> = {
    signal: () => shapes.signal(N), lora: () => shapes.lora(N), hypnogram: () => shapes.hypnogram(N), chat: () => shapes.chat(N),
    coverage: () => shapes.coverage(N), ticket: () => shapes.ticket(N), skyline: () => shapes.skyline(N, towers), text: () => shapes.text(N, phrase),
    code: () => shapes.code(N), crowd: () => shapes.crowd(N), certificate: () => shapes.certificate(N),
    dropout: () => shapes.dropout(N), confusion: () => shapes.confusion(N), batch: () => shapes.batch(N), branches: () => shapes.branches(N), clock: () => shapes.clock(N), animal: () => shapes.animal(N), heatmap: () => shapes.heatmap(N),
  };
  const names = sections.map((s) => s.dataset.shape!);
  const list = names.map((n) => build[n]());

  // Each block keeps its own timing and drift so arrangements dissolve rather than slide.
  const delay = new Float32Array(N), drift = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    delay[i] = Math.random();
    const a = Math.random() * Math.PI * 2, r = 0.6 + Math.random() * 2.2;
    drift[i * 3] = Math.cos(a) * r; drift[i * 3 + 1] = Math.sin(a) * r; drift[i * 3 + 2] = (Math.random() - 0.3) * 4;
  }

  let colors: THREE.Color[][] = [];
  const setTheme = (theme: 'dark' | 'light') => {
    colors = names.map((n) => palettes[theme][n].map((c) => new THREE.Color(c)));
    sky.intensity = theme === 'dark' ? 1.15 : 2.1;
    sky.groundColor.set(theme === 'dark' ? '#3a4258' : '#b4bccb');
    sun.intensity = theme === 'dark' ? 2.7 : 2.4;
    wake();
  };

  let halfW = 5, scale = 1, horizon = 0.5, width = 0, height = 0, tops: number[] = [], bottoms: number[] = [];
  const measure = () => {
    const w = innerWidth, h = canvas.clientHeight || innerHeight;
    if (w !== width || h !== height) {
      width = w; height = h;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    halfW = 16 * Math.tan((35 * Math.PI) / 360) * camera.aspect;
    scale = small ? Math.min(0.72, halfW / 4) : Math.min(1.06, halfW / 8.4);
    // The hero field starts just below the introduction, however tall that is.
    const intro = document.querySelector('.intro');
    if (intro) horizon = clamp((intro.getBoundingClientRect().bottom + scrollY) / height + 0.05, 0.45, 0.86);
    tops = sections.map((s) => s.getBoundingClientRect().top + scrollY);
    bottoms = sections.map((s, i) => tops[i] + s.offsetHeight);
    wake();
  };

  let current = -1, last = 0, frame = 0, clock = 0, paused = reduced, active = -1;
  let burst = 0, spin = 0, spinV = 0, dragging = false;
  const mouse = new THREE.Vector2(9, 9), lean = new THREE.Vector2(), hit = new THREE.Vector3(9, 9, 9);
  let press = 0, pressTarget = 0;
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(), normal = new THREE.Vector3(), origin = new THREE.Vector3();
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), axis = new THREE.Vector3(), col = new THREE.Color();

  const position = () => {
    let t = 0;
    for (let i = 1; i < tops.length; i++) t += clamp((scrollY + height * 0.88 - tops[i]) / (height * 0.76));
    return t;
  };
  const visible = () => tops.some((t, i) => scrollY + height > t && scrollY < bottoms[i]);

  /** Rest position of the figure for a section. */
  const layout = (i: number) => names[i] === 'signal'
    ? { x: 0, y: 2.3 - horizon * 10.1, k: small ? 0.8 : Math.max(1, halfW / 8.6) }
    : { x: small ? 0 : halfW * 0.47, y: small ? 2.25 : 0.4, k: scale };

  const draw = (now: number) => {
    frame = 0;
    const dt = Math.min((now - last) / 1000, 0.05);
    pace(now - last);
    last = now;
    if (document.hidden || !visible()) return;
    if (!paused) clock += dt;

    const target = position();
    if (current < 0 || reduced) current = reduced ? Math.round(target) : target;
    // After a long jump, skip the figures in between.
    if (Math.abs(target - current) > 1.05) current = target - Math.sign(target - current);
    current += (target - current) * (reduced ? 0 : 1 - Math.exp(-dt * 7));
    const a = Math.min(Math.floor(current), list.length - 1), b = Math.min(a + 1, list.length - 1), f = current - a;
    const A = list[a], B = list[b], e = ease(f);
    const near = f > 0.5 ? b : a;
    // The ground follows the page itself, not the eased motion, so text always has its contrast.
    const ground = Math.round(target);
    if (ground !== active) { active = ground; document.documentElement.dataset.ground = names[ground]; }

    burst *= Math.exp(-dt * 2.6);
    if (!dragging) { spinV *= Math.exp(-dt * 3); spin += spinV * dt; spin *= Math.exp(-dt * 1.4); }
    lean.x += ((Math.abs(mouse.x) > 1 ? 0 : mouse.x) - lean.x) * (1 - Math.exp(-dt * 4));
    lean.y += ((Math.abs(mouse.y) > 1 ? 0 : mouse.y) - lean.y) * (1 - Math.exp(-dt * 4));
    press += (pressTarget - press) * (1 - Math.exp(-dt * 7));

    const la = layout(a), lb = layout(b), k = la.k + (lb.k - la.k) * e;
    group.position.set(la.x + (lb.x - la.x) * e, la.y + (lb.y - la.y) * e, 0);
    group.scale.setScalar(k);
    const idle = names[near] === 'signal' ? 0 : Math.sin(clock * 0.35) * 0.07;
    group.rotation.set(A.rx + (B.rx - A.rx) * e - lean.y * 0.1, A.ry + (B.ry - A.ry) * e + lean.x * 0.16 + spin + idle, 0);
    group.updateMatrixWorld();

    // Find the pointer on the figure's own plane, so blocks move under the cursor.
    const flat = names[near] === 'signal';
    if (pressTarget) {
      ray.setFromCamera(mouse, camera);
      normal.set(0, flat ? 1 : 0, flat ? 0 : 1).applyQuaternion(group.quaternion);
      plane.setFromNormalAndCoplanarPoint(normal, group.getWorldPosition(origin));
      if (ray.ray.intersectPlane(plane, p)) hit.lerp(group.worldToLocal(p), 1 - Math.exp(-dt * 14));
    }

    const wa = names[a] === 'signal' ? 1 - e : 0, arr = mesh.instanceColor!.array as Float32Array;
    const ca = colors[a], cb = colors[b];
    for (let i = 0; i < N; i++) {
      const j = i * 3, t = ease(clamp(f * 1.6 - delay[i] * 0.6)), mid = Math.sin(t * Math.PI), fly = mid + burst;
      p.set(
        A.pos[j] + (B.pos[j] - A.pos[j]) * t + drift[j] * fly,
        A.pos[j + 1] + (B.pos[j + 1] - A.pos[j + 1]) * t + drift[j + 1] * fly,
        A.pos[j + 2] + (B.pos[j + 2] - A.pos[j + 2]) * t + drift[j + 2] * fly,
      );
      s.set(
        A.size[j] + (B.size[j] - A.size[j]) * t,
        A.size[j + 1] + (B.size[j + 1] - A.size[j + 1]) * t,
        A.size[j + 2] + (B.size[j + 2] - A.size[j + 2]) * t,
      );
      if (wa > 0.001) {
        const x = A.pos[j], z = A.pos[j + 2];
        const h = 0.85 + 0.55 * Math.sin(x * 0.55 + clock * 0.9) * Math.cos(z * 0.6 - clock * 0.5) + 0.35 * Math.sin(x * 1.3 - z * 0.8 + clock * 1.3) + 0.2 * Math.sin(z * 2.1 + clock * 1.7);
        const d = (x - hit.x) ** 2 + (z - hit.z) ** 2;
        const lift = Math.max(0.1, h) + press * 1.9 * Math.exp(-d / 1.8);
        s.y += lift * (1 - t); p.y += (lift / 2) * (1 - t);
      } else if (press > 0.01) {
        const d = (p.x - hit.x) ** 2 + (p.y - hit.y) ** 2;
        p.z += press * 0.75 * Math.exp(-d / 0.55);
      }
      if (fly > 0.01) q.setFromAxisAngle(axis.set(drift[j], drift[j + 1], drift[j + 2]).normalize(), fly * 2.4); else q.identity();
      m.compose(p, q, s).toArray(mesh.instanceMatrix.array, i * 16);
      col.copy(ca[A.color[i]]).lerp(cb[B.color[i]], t).toArray(arr, j);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor!.needsUpdate = true;
    renderer.render(scene, camera);

    const settling = (!reduced && Math.abs(target - current) > 0.001) || burst > 0.004 || dragging || Math.abs(spin) > 0.002 || Math.abs(pressTarget - press) > 0.01;
    if ((!paused || settling) && !(reduced && !settling)) wake();
  };
  // Trade sharpness, then shadows, for smoothness on slower machines.
  let slow = 0, level = 0;
  const pace = (ms: number) => {
    slow = ms > 34 && ms < 400 ? slow + 1 : Math.max(0, slow - 2);
    if (slow < 45 || level > 1) return;
    slow = 0; level++;
    if (level === 1) { renderer.setPixelRatio(1); renderer.setSize(width, height, false); }
    else { sun.castShadow = false; }
  };
  const wake = () => { if (!frame) frame = requestAnimationFrame(draw); };

  addEventListener('resize', measure);
  addEventListener('scroll', wake, { passive: true });
  document.addEventListener('visibilitychange', wake);
  new ResizeObserver(measure).observe(document.body);
  if (!reduced && matchMedia('(hover: hover)').matches) {
    addEventListener('pointermove', (ev) => {
      mouse.set((ev.clientX / width) * 2 - 1, 1 - (ev.clientY / height) * 2);
      pressTarget = 1;
      wake();
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { pressTarget = 0; mouse.set(9, 9); wake(); });
  }

  // Drag a figure to turn it; tap to scatter it.
  document.querySelectorAll<HTMLElement>('[data-grab]').forEach((el) => {
    let x = 0, moved = 0;
    el.addEventListener('pointerdown', (ev) => { dragging = true; x = ev.clientX; moved = 0; el.setPointerCapture(ev.pointerId); });
    el.addEventListener('pointermove', (ev) => {
      if (!dragging) return;
      const dx = ev.clientX - x; x = ev.clientX; moved += Math.abs(dx);
      spin += dx * 0.008; spinV = dx * 0.35; wake();
    });
    const end = (ev: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      if (ev.type === 'pointerup' && moved < 5 && !reduced) burst = 0.9;
      wake();
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  });

  measure();
  return {
    setTheme,
    setPaused(v: boolean) { paused = v; wake(); },
    write(value: string) {
      const i = names.indexOf('text');
      if (i < 0) return;
      list[i] = shapes.text(N, value);
      if (!reduced) burst = 0.75;
      wake();
    },
  };
}
