import * as THREE from 'three';
import { STEP, createClock, advance } from '@skyprism/sim';

/* Day 1: an empty scene on a flat platform. No movement, no input, no score yet.
   The fixed step is real: the loop below runs the simulation at 60 Hz and the
   renderer at the display rate. The shard spin is driven by the step count, so a
   stopped step is visible at once. */

const canvas = document.querySelector<HTMLCanvasElement>('#scene');
const fallback = document.querySelector<HTMLParagraphElement>('#fallback');
const stats = document.querySelector<HTMLPreElement>('#stats');

if (!canvas || !fallback || !stats) {
  throw new Error('page parts missing');
}
const canvasEl = canvas;
const fallbackEl = fallback;
const statsEl = stats;

function supportsWebGL2(): boolean {
  try {
    const probe = document.createElement('canvas');
    return probe.getContext('webgl2') !== null;
  } catch {
    return false;
  }
}

if (!supportsWebGL2()) {
  canvasEl.hidden = true;
  fallbackEl.hidden = false;
} else {
  start(canvasEl, statsEl);
}

function start(target: HTMLCanvasElement, statsOut: HTMLPreElement): void {
  // Palette from docs/UI-UX.md §2. Flat materials, one light, no shadows on day 1.
  const COLOR = {
    bg: 0x0d1117,
    surface: 0x161c24,
    surfaceTwo: 0x1f2731,
    line: 0x2b3542,
    accent: 0x62d6c4,
    accentTwo: 0x8ab4ff,
  } as const;

  const renderer = new THREE.WebGLRenderer({
    canvas: target,
    antialias: window.devicePixelRatio < 2,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.setClearColor(COLOR.bg, 1);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(COLOR.bg);
  scene.fog = new THREE.Fog(COLOR.bg, 26, 82);

  const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 140);
  camera.position.set(0, 3.3, 7.2);
  camera.lookAt(0, 1.0, -4);

  scene.add(new THREE.HemisphereLight(COLOR.accentTwo, COLOR.surface, 1.1));
  scene.add(new THREE.AmbientLight(0xffffff, 0.25));

  const sun = new THREE.DirectionalLight(0xdfe8f2, 2.0);
  sun.position.set(6, 10, 5);
  scene.add(sun);

  const flat = (color: number): THREE.MeshLambertMaterial =>
    new THREE.MeshLambertMaterial({ color, flatShading: true });

  const stone = flat(0x38424f);
  const trim = flat(COLOR.line);
  const playerSkin = flat(COLOR.accent);
  const shardSkin = flat(COLOR.accentTwo);

  function slab(
    width: number,
    height: number,
    depth: number,
    x: number,
    y: number,
    z: number,
    material: THREE.Material,
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
    mesh.position.set(x, y, z);
    scene.add(mesh);
    return mesh;
  }

  // The path sits with its top face at y = 0. GROUND_Y in the sim agrees.
  slab(4, 0.6, 34, 0, -0.3, -10, stone);
  slab(4.2, 0.08, 34, 0, 0.02, -10, trim);

  // Broken ruins either side, so the eye has depth and the camera has a frame.
  slab(1.6, 2.4, 1.6, -3.4, 1.2, -3, stone);
  slab(1.2, 4.0, 1.2, -3.9, 2.0, -11, stone);
  slab(2.2, 1.2, 2.2, 3.6, 0.6, -7, stone);
  slab(1.0, 3.0, 1.0, 4.1, 1.5, -15, stone);

  const player = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.7, 4, 10), playerSkin);
  player.position.set(0, 0.68, 0);
  scene.add(player);

  const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), shardSkin);
  shard.position.set(1.1, 1.1, -2.4);
  scene.add(shard);

  // Fixed step. The accumulator, the clamp and the alpha live in packages/sim.
  const clock = createClock();
  let last = performance.now();
  let stepTotal = 0;
  let stepsThisWindow = 0;
  let framesThisWindow = 0;
  let windowStart = last;
  let alpha = 0;

  function tick(): void {
    // Day 1 has nothing to simulate. Day 2 puts the player body here.
    stepTotal += 1;
  }

  function frame(now: number): void {
    const delta = (now - last) / 1000;
    last = now;

    const stepped = advance(clock, delta);
    for (let i = 0; i < stepped.steps; i += 1) {
      tick();
    }
    stepsThisWindow += stepped.steps;
    framesThisWindow += 1;
    alpha = stepped.alpha;

    // Cosmetic only, and driven by the step count: if the step stops, the spin stops.
    shard.rotation.y = stepTotal * STEP * 0.9;
    shard.position.y = 1.1 + Math.sin(stepTotal * STEP * 1.4) * 0.08;

    renderer.render(scene, camera);

    if (now - windowStart >= 500) {
      const seconds = (now - windowStart) / 1000;
      statsOut.textContent = [
        `steps  ${(stepsThisWindow / seconds).toFixed(1)} /s  target 60`,
        `frames ${(framesThisWindow / seconds).toFixed(1)} /s`,
        `alpha  ${alpha.toFixed(2)}`,
        `step   ${(STEP * 1000).toFixed(2)} ms`,
      ].join('\n');
      stepsThisWindow = 0;
      framesThisWindow = 0;
      windowStart = now;
    }

    requestAnimationFrame(frame);
  }

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
  });

  statsOut.hidden = !new URLSearchParams(window.location.search).has('debug');
  requestAnimationFrame(frame);
}
