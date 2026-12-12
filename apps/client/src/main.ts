import * as THREE from 'three';
import {
  STEP,
  createClock,
  advance,
  createPlayer,
  stepPlayer,
  isSliding,
  courseSolids,
  TEST_COURSE,
  COURSE_START_Z,
  COURSE_SPAWN_Z,
  type MoveInput,
  type Player,
  type Solid,
} from '@skyprism/sim';

/* Day 2: the body runs forward by itself. The player strafes, jumps and slides.
   Forward is -z. Movement lives in packages/sim and runs at a fixed 60 Hz. */

const canvas = document.querySelector<HTMLCanvasElement>('#scene');
const fallback = document.querySelector<HTMLParagraphElement>('#fallback');
const stats = document.querySelector<HTMLPreElement>('#stats');
const notice = document.querySelector<HTMLParagraphElement>('#notice');

if (!canvas || !fallback || !stats || !notice) {
  throw new Error('page parts missing');
}
const canvasEl = canvas;
const fallbackEl = fallback;
const statsEl = stats;
const noticeEl = notice;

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
  start(canvasEl, statsEl, noticeEl);
}

function start(target: HTMLCanvasElement, statsOut: HTMLPreElement, noticeOut: HTMLParagraphElement): void {
  const COLOR = {
    bg: 0x0d1117,
    surface: 0x161c24,
    line: 0x2b3542,
    stone: 0x46525f,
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
  scene.fog = new THREE.Fog(COLOR.bg, 32, 92);

  const camera = new THREE.PerspectiveCamera(
    window.innerHeight > window.innerWidth ? 78 : 70,
    window.innerWidth / window.innerHeight,
    0.1,
    160,
  );

  scene.add(new THREE.HemisphereLight(COLOR.accentTwo, COLOR.surface, 1.5));
  scene.add(new THREE.AmbientLight(0xffffff, 0.4));

  const sun = new THREE.DirectionalLight(0xdfe8f2, 2.0);
  sun.position.set(6, 10, 5);
  scene.add(sun);

  const flat = (color: number): THREE.MeshLambertMaterial =>
    new THREE.MeshLambertMaterial({ color, flatShading: true });

  const stone = flat(COLOR.stone);
  const trim = flat(COLOR.line);
  const playerSkin = flat(COLOR.accent);
  const shardSkin = flat(COLOR.accentTwo);

  const solids: Solid[] = courseSolids();

  // Course: one slab per piece, top face at the piece height.
  let front = COURSE_START_Z;
  for (const piece of TEST_COURSE) {
    front -= piece.gap;
    const back = front - piece.length;
    const top = -piece.drop;
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(piece.width, 0.6, piece.length),
      stone,
    );
    slab.position.set(0, top - 0.3, (front + back) / 2);
    scene.add(slab);

    const lip = new THREE.Mesh(new THREE.BoxGeometry(piece.width + 0.12, 0.1, piece.length + 0.12), trim);
    lip.position.set(0, top - 0.34, (front + back) / 2);
    scene.add(lip);
    front = back;
  }

  // Ruins either side, so the eye has depth and the camera has a frame.
  const ruin = (w: number, h: number, d: number, x: number, z: number): void => {
    const block = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), stone);
    block.position.set(x, h / 2 - 0.2, z);
    scene.add(block);
  };
  ruin(1.6, 2.4, 1.6, -3.9, -4);
  ruin(1.2, 4.0, 1.2, -4.4, -12);
  ruin(2.2, 1.2, 2.2, 4.1, -9);
  ruin(1.0, 3.0, 1.0, 4.6, -20);
  ruin(1.4, 5.0, 1.4, -5.0, -34);

  // Player: capsule radius 0.35, total height 1.8, feet on the origin.
  const playerMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 1.1, 4, 12), playerSkin);
  scene.add(playerMesh);

  // One test shard, cosmetic only. Pickups are day 5 work.
  const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), shardSkin);
  shard.position.set(1.1, 1.1, -6);
  scene.add(shard);

  const player: Player = createPlayer(0, COURSE_SPAWN_Z);
  playerMesh.position.set(player.x, player.y + 0.9, player.z);

  const keys = new Set<string>();
  const input: MoveInput = { strafe: 0, jumpHeld: false, jumpQueued: false, slideQueued: false };
  let restartAt = 0;

  function reset(): void {
    player.x = 0;
    player.y = 0;
    player.z = COURSE_SPAWN_Z;
    player.vx = 0;
    player.vy = 0;
    player.distance = 0;
    player.grounded = true;
    player.coyote = 0;
    player.buffer = 0;
    player.slide = 0;
    player.recovery = 0;
    player.cut = false;
    player.dead = false;
    restartAt = 0;
    noticeOut.hidden = true;
    snapCamera();
  }

  function readInput(): MoveInput {
    const left = keys.has('KeyA') || keys.has('ArrowLeft');
    const right = keys.has('KeyD') || keys.has('ArrowRight');
    input.strafe = (right ? 1 : 0) - (left ? 1 : 0);
    input.jumpHeld = keys.has('Space');
    return input;
  }

  window.addEventListener('keydown', (event) => {
    const code = event.code;
    if (
      code === 'Space' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown'
    ) {
      event.preventDefault();
    }
    if (event.repeat) return;
    if (code === 'Space') input.jumpQueued = true;
    if (code === 'ControlLeft' || code === 'ControlRight' || code === 'KeyS' || code === 'ShiftLeft') {
      input.slideQueued = true;
    }
    if (code === 'KeyR') reset();
    keys.add(code);
  });

  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
  });

  window.addEventListener('blur', () => {
    keys.clear();
    input.jumpHeld = false;
  });

  const clock = createClock();
  let last = performance.now();
  let stepTotal = 0;
  let stepsThisWindow = 0;
  let framesThisWindow = 0;
  let windowStart = last;
  let alpha = 0;

  function tick(): void {
    const events = stepPlayer(player, input, solids);
    input.jumpQueued = false;
    input.slideQueued = false;
    stepTotal += 1;
    if (events.died) {
      restartAt = performance.now() + 1600;
      noticeOut.textContent = `You fell at ${Math.floor(player.distance)} m. Restarting.`;
      noticeOut.hidden = false;
    }
  }

  const cameraTarget = new THREE.Vector3();
  const desiredTarget = new THREE.Vector3();

  function snapCamera(): void {
    camera.position.set(player.x, player.y + 2.0, player.z + 4.5);
    cameraTarget.set(player.x, player.y + 0.15, player.z - 6);
    camera.lookAt(cameraTarget);
  }

  function followCamera(delta: number): void {
    // 4.5 m behind, 2.0 m above the feet, looking 6 m ahead and slightly down.
    camera.position.lerp(
      desiredTarget.set(player.x, player.y + 2.0, player.z + 4.5),
      1 - Math.exp(-8 * delta),
    );
    cameraTarget.lerp(
      desiredTarget.set(player.x, player.y + 0.15, player.z - 6),
      1 - Math.exp(-6 * delta),
    );
    camera.lookAt(cameraTarget);
  }

  snapCamera();

  function frame(now: number): void {
    const delta = Math.min((now - last) / 1000, 0.25);
    last = now;

    readInput();
    const stepped = advance(clock, delta);
    for (let i = 0; i < stepped.steps; i += 1) {
      tick();
    }
    stepsThisWindow += stepped.steps;
    framesThisWindow += 1;
    alpha = stepped.alpha;

    if (player.dead && restartAt > 0 && now >= restartAt) reset();

    // The draw reads the last fixed state. Interpolation arrives with the course work.
    playerMesh.position.set(player.x, player.y + (isSliding(player) ? 0.45 : 0.9), player.z);
    playerMesh.scale.y = isSliding(player) ? 0.5 : 1;

    shard.rotation.y = stepTotal * STEP * 0.9;
    shard.position.y = 1.1 + Math.sin(stepTotal * STEP * 1.4) * 0.08;

    followCamera(delta);
    renderer.render(scene, camera);

    if (now - windowStart >= 500) {
      const seconds = (now - windowStart) / 1000;
      statsOut.textContent = [
        `steps  ${(stepsThisWindow / seconds).toFixed(1)} /s  target 60`,
        `frames ${(framesThisWindow / seconds).toFixed(1)} /s`,
        `alpha  ${alpha.toFixed(2)}`,
        `distance ${player.distance.toFixed(1)} m`,
        `feet   ${player.y.toFixed(2)} m`,
        `state  ${player.dead ? 'dead' : isSliding(player) ? 'slide' : player.grounded ? 'ground' : 'air'}`,
      ].join('\n');
      stepsThisWindow = 0;
      framesThisWindow = 0;
      windowStart = now;
    }

    requestAnimationFrame(frame);
  }

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.fov = window.innerHeight > window.innerWidth ? 78 : 70;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
  });

  const debug = new URLSearchParams(window.location.search).has('debug');
  statsOut.hidden = !debug;
  if (debug) {
    (window as unknown as { skyprism: unknown }).skyprism = { player, solids, input };
  }
  requestAnimationFrame(frame);
}
