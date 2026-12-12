import * as THREE from 'three';
import {
  BALANCE,
  STEP,
  createClock,
  advance,
  createPlayer,
  stepPlayer,
  isSliding,
  EndlessCourse,
  COURSE_START_Z,
  COURSE_SPAWN_Z,
  type CourseSegment,
  type MoveInput,
  type Player,
} from '@skyprism/sim';

/* Day 3: endless course, dash, long jump and the screen flow.
   Forward is -z. Movement lives in packages/sim and runs at a fixed 60 Hz. */

const canvas = document.querySelector<HTMLCanvasElement>('#scene');
const fallback = document.querySelector<HTMLParagraphElement>('#fallback');

if (!canvas || !fallback) {
  throw new Error('page parts missing');
}

function supportsWebGL2(): boolean {
  try {
    const probe = document.createElement('canvas');
    return probe.getContext('webgl2') !== null;
  } catch {
    return false;
  }
}

if (!supportsWebGL2()) {
  canvas.hidden = true;
  fallback.hidden = false;
  const overlay = document.querySelector<HTMLDivElement>('#overlay');
  if (overlay) overlay.hidden = true;
} else {
  start(canvas);
}

function start(target: HTMLCanvasElement): void {
  const statsOut = document.querySelector<HTMLPreElement>('#stats');
  const overlay = document.querySelector<HTMLDivElement>('#overlay');
  const distanceOut = document.querySelector<HTMLSpanElement>('#distance');
  const bestOut = document.querySelector<HTMLSpanElement>('#best');
  const dashFill = document.querySelector<HTMLSpanElement>('#dash-fill');
  const pauseBtn = document.querySelector<HTMLButtonElement>('#pause-btn');
  const deadDistance = document.querySelector<HTMLElement>('#dead-distance');
  const deadCopy = document.querySelector<HTMLElement>('#dead-copy');
  const motionInput = document.querySelector<HTMLInputElement>('#set-motion');
  const statsInput = document.querySelector<HTMLInputElement>('#set-stats');

  if (
    !statsOut ||
    !overlay ||
    !distanceOut ||
    !bestOut ||
    !dashFill ||
    !pauseBtn ||
    !deadDistance ||
    !deadCopy ||
    !motionInput ||
    !statsInput
  ) {
    throw new Error('page parts missing');
  }

  const statsEl = statsOut;
  const overlayEl = overlay;
  const distanceEl = distanceOut;
  const bestEl = bestOut;
  const dashEl = dashFill;
  const pauseEl = pauseBtn;
  const deadDistanceEl = deadDistance;
  const deadCopyEl = deadCopy;
  const motionEl = motionInput;
  const statsToggle = statsInput;

  const debug = new URLSearchParams(window.location.search).has('debug');

  const COLOR = {
    bg: 0x060a12,
    fog: 0x0d1f2a,
    rock: 0x2b3947,
    rockDark: 0x22303c,
    path: 0x8d7f6a,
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
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(COLOR.bg);
  scene.fog = new THREE.Fog(COLOR.fog, 45, 165);

  const camera = new THREE.PerspectiveCamera(
    window.innerHeight > window.innerWidth ? 78 : 70,
    window.innerWidth / window.innerHeight,
    0.1,
    500,
  );

  scene.add(new THREE.HemisphereLight(0x9fc6ff, 0x0a141c, 1.05));
  scene.add(new THREE.AmbientLight(0xffffff, 0.22));

  const sun = new THREE.DirectionalLight(0xffe6c4, 2.8);
  sun.position.set(8, 14, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -16;
  sun.shadow.camera.right = 16;
  sun.shadow.camera.top = 16;
  sun.shadow.camera.bottom = -16;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 48;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  scene.add(sun);
  scene.add(sun.target);

  function makeGlowTexture(): THREE.CanvasTexture {
    const glowCanvas = document.createElement('canvas');
    glowCanvas.width = 128;
    glowCanvas.height = 128;
    const ctx = glowCanvas.getContext('2d');
    if (ctx) {
      const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      grad.addColorStop(0, 'rgba(220, 245, 255, 0.9)');
      grad.addColorStop(0.3, 'rgba(140, 220, 230, 0.35)');
      grad.addColorStop(1, 'rgba(100, 200, 220, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 128, 128);
    }
    return new THREE.CanvasTexture(glowCanvas);
  }
  const glowTexture = makeGlowTexture();

  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(300, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        top: { value: new THREE.Color(0x04060d) },
        mid: { value: new THREE.Color(0x0d2230) },
        low: { value: new THREE.Color(0x2a5f66) },
      },
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vDir;
        uniform vec3 top;
        uniform vec3 mid;
        uniform vec3 low;
        void main() {
          vec3 dir = normalize(vDir);
          float h = dir.y;
          vec3 c = mix(low, mid, smoothstep(-0.06, 0.30, h));
          c = mix(c, top, smoothstep(0.26, 0.95, h));
          float band = smoothstep(0.02, 0.10, h) * smoothstep(0.32, 0.12, h);
          float wave = 0.55 + 0.45 * sin(atan(dir.z, dir.x) * 2.0 + h * 9.0);
          c += vec3(0.03, 0.17, 0.15) * band * wave;
          gl_FragColor = vec4(c, 1.0);
        }
      `,
    }),
  );
  scene.add(sky);

  {
    const count = 460;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 0.85 + 0.12);
      const r = 270;
      positions[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
      positions[i * 3 + 1] = Math.cos(phi) * r;
      positions[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const stars = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        color: 0xcfe4ff,
        size: 1.8,
        sizeAttenuation: false,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        fog: false,
      }),
    );
    scene.add(stars);
  }

  let prismCrystal: THREE.Mesh | null = null;
  {
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTexture,
        transparent: true,
        depthWrite: false,
        fog: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    halo.position.set(-64, 78, -220);
    halo.scale.set(74, 74, 1);
    scene.add(halo);

    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(7, 32),
      new THREE.MeshBasicMaterial({ color: 0xe8f2ff, fog: false }),
    );
    disc.position.copy(halo.position);
    disc.lookAt(0, 0, 0);
    scene.add(disc);

    const prism = new THREE.Mesh(
      new THREE.OctahedronGeometry(20, 0),
      new THREE.MeshStandardMaterial({
        color: 0x2f7d86,
        emissive: 0x2a8a93,
        emissiveIntensity: 0.75,
        roughness: 0.4,
        metalness: 0.2,
        flatShading: true,
        fog: false,
      }),
    );
    prism.position.set(78, 64, -220);
    prism.rotation.set(0.4, 0.7, 0.2);
    scene.add(prism);

    const prismHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTexture,
        color: 0x8ef0e0,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        fog: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    prismHalo.position.copy(prism.position);
    prismHalo.scale.set(110, 110, 1);
    scene.add(prismHalo);
    prismCrystal = prism;
  }

  {
    const cloudCanvas = document.createElement('canvas');
    cloudCanvas.width = 256;
    cloudCanvas.height = 256;
    const ctx = cloudCanvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#0b1a22';
      ctx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 44; i += 1) {
        const x = Math.random() * 256;
        const y = Math.random() * 256;
        const r = 18 + Math.random() * 52;
        const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
        grad.addColorStop(0, 'rgba(96, 158, 168, 0.32)');
        grad.addColorStop(1, 'rgba(96, 158, 168, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const cloudTexture = new THREE.CanvasTexture(cloudCanvas);
    cloudTexture.wrapS = THREE.RepeatWrapping;
    cloudTexture.wrapT = THREE.RepeatWrapping;
    cloudTexture.repeat.set(6, 6);
    const sea = new THREE.Mesh(
      new THREE.PlaneGeometry(700, 700),
      new THREE.MeshBasicMaterial({
        map: cloudTexture,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      }),
    );
    sea.rotation.x = -Math.PI / 2;
    sea.position.y = -26;
    scene.add(sea);
  }

  const DUST_COUNT = 160;
  const dustPositions = new Float32Array(DUST_COUNT * 3);
  for (let i = 0; i < DUST_COUNT; i += 1) {
    dustPositions[i * 3] = (Math.random() - 0.5) * 18;
    dustPositions[i * 3 + 1] = 0.3 + Math.random() * 8;
    dustPositions[i * 3 + 2] = -150 + Math.random() * 165;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  const dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({ color: 0xa8d8ff, size: 0.06, transparent: true, opacity: 0.6, depthWrite: false }),
  );
  scene.add(dust);

  const rock = new THREE.MeshStandardMaterial({ color: COLOR.rock, roughness: 0.95, metalness: 0.02, flatShading: true });
  const rockDark = new THREE.MeshStandardMaterial({ color: COLOR.rockDark, roughness: 1, metalness: 0, flatShading: true });
  const pathMat = new THREE.MeshStandardMaterial({ color: COLOR.path, roughness: 0.8, metalness: 0.05, flatShading: true });
  const glowMat = new THREE.MeshBasicMaterial({ color: 0x7ff0dd, transparent: true, opacity: 0.85, depthWrite: false });
  const dashMat = new THREE.MeshBasicMaterial({ color: 0xf0e6d2, transparent: true, opacity: 0.18, depthWrite: false });
  const suit = new THREE.MeshStandardMaterial({ color: 0x2a3d4c, roughness: 0.6, metalness: 0.25, flatShading: true });
  const skin = new THREE.MeshStandardMaterial({
    color: 0x9ff5e6,
    roughness: 0.5,
    metalness: 0.1,
    emissive: 0x0e3a36,
    emissiveIntensity: 0.8,
    flatShading: true,
  });
  const shardSkin = new THREE.MeshStandardMaterial({
    color: COLOR.accentTwo,
    roughness: 0.2,
    metalness: 0.4,
    emissive: 0x3f6fd0,
    emissiveIntensity: 1.2,
    flatShading: true,
  });
  const lampPost = new THREE.MeshStandardMaterial({ color: 0x1d2731, roughness: 0.8, metalness: 0.2, flatShading: true });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xbdf3ea });

  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const unitCyl = new THREE.CylinderGeometry(1, 0.35, 1, 6);

  const courseViews = new Map<number, THREE.Group>();

  function buildSegment(segment: CourseSegment): THREE.Group {
    const group = new THREE.Group();
    const midZ = (segment.front + segment.back) / 2;
    const top = segment.top;

    const baseCount = Math.max(1, Math.round(segment.length / 14));
    const spacing = segment.length / baseCount;
    for (let i = 0; i < baseCount; i += 1) {
      const base = new THREE.Mesh(unitCyl, rockDark);
      base.scale.set(segment.width * 0.44, 5.2, segment.width * 0.44);
      base.position.set(0, top - 3.0, segment.back + spacing * (i + 0.5));
      base.rotation.y = Math.PI / 6;
      base.castShadow = true;
      base.receiveShadow = true;
      group.add(base);
    }

    const slab = new THREE.Mesh(unitBox, rock);
    slab.scale.set(segment.width, 0.7, segment.length);
    slab.position.set(0, top - 0.35, midZ);
    slab.castShadow = true;
    slab.receiveShadow = true;
    group.add(slab);

    const walkway = new THREE.Mesh(unitBox, pathMat);
    walkway.scale.set(segment.width - 0.2, 0.06, segment.length - 0.24);
    walkway.position.set(0, top - 0.018, midZ);
    walkway.receiveShadow = true;
    group.add(walkway);

    for (const side of [-1, 1]) {
      const rim = new THREE.Mesh(unitBox, glowMat);
      rim.scale.set(0.08, 0.03, segment.length - 0.24);
      rim.position.set(side * (segment.width / 2 - 0.09), top + 0.02, midZ);
      group.add(rim);
    }

    const dashCount = Math.floor((segment.length - 2) / 3);
    for (let i = 0; i < dashCount; i += 1) {
      const mark = new THREE.Mesh(unitBox, dashMat);
      mark.scale.set(0.16, 0.014, 1.1);
      mark.position.set(0, top + 0.02, segment.front - 1.8 - i * 3);
      group.add(mark);
    }

    if (segment.index > 0 && segment.index % 3 === 0) {
      const x = (segment.index % 2 === 0 ? 1 : -1) * (segment.width / 2 - 0.35);
      const z = segment.back + segment.length / 2;
      const post = new THREE.Mesh(unitBox, lampPost);
      post.scale.set(0.1, 1.5, 0.1);
      post.position.set(x, top + 0.75, z);
      group.add(post);
      const bulb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.11, 0), bulbMat);
      bulb.position.set(x, top + 1.55, z);
      group.add(bulb);
      const glow = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTexture,
          color: 0x9ff5e6,
          transparent: true,
          opacity: 0.7,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      );
      glow.position.set(x, top + 1.55, z);
      glow.scale.set(1.6, 1.6, 1);
      group.add(glow);
    }

    if (segment.index > 0 && segment.index % 4 === 0) {
      const side = segment.index % 8 === 0 ? -1 : 1;
      const x = side * (8 + Math.random() * 6);
      const y = -2 - Math.random() * 4;
      const z = segment.back - 8;
      const s = 1 + Math.random() * 0.8;
      const islandBase = new THREE.Mesh(unitCyl, rockDark);
      islandBase.scale.set(2.4 * s, 3.4 * s, 2.4 * s);
      islandBase.position.set(x, y - 1.7 * s, z);
      islandBase.rotation.y = Math.random() * Math.PI;
      group.add(islandBase);
      const cap = new THREE.Mesh(unitCyl, rock);
      cap.scale.set(2.5 * s, 0.28 * s, 2.5 * s);
      cap.position.set(x, y, z);
      group.add(cap);
      const h = 1.6 + Math.random() * 2.4;
      const ruin = new THREE.Mesh(unitBox, rock);
      ruin.scale.set(0.7 * s, h, 0.7 * s);
      ruin.position.set(x + 0.7 * s, y + h / 2, z);
      group.add(ruin);
      const capGlow = new THREE.Mesh(unitBox, glowMat);
      capGlow.scale.set(0.8 * s, 0.06, 0.8 * s);
      capGlow.position.set(x + 0.7 * s, y + h, z);
      group.add(capGlow);
    }

    return group;
  }

  function addSegmentView(segment: CourseSegment): void {
    const group = buildSegment(segment);
    scene.add(group);
    courseViews.set(segment.index, group);
  }

  function removeSegmentView(segment: CourseSegment): void {
    const group = courseViews.get(segment.index);
    if (group) {
      scene.remove(group);
      courseViews.delete(segment.index);
    }
  }

  // A ruined gate at the first gap. It is a landmark, not part of the stream.
  {
    const gateZ = COURSE_START_Z - 24;
    for (const side of [-1, 1]) {
      const post = new THREE.Mesh(unitBox, rock);
      post.scale.set(0.55, 4.6, 0.55);
      post.position.set(side * 2.85, 2.1, gateZ);
      post.castShadow = true;
      post.receiveShadow = true;
      scene.add(post);
    }
    const beam = new THREE.Mesh(unitBox, rock);
    beam.scale.set(6.3, 0.5, 0.6);
    beam.position.set(0, 4.4, gateZ);
    beam.castShadow = true;
    scene.add(beam);
    const strip = new THREE.Mesh(unitBox, glowMat);
    strip.scale.set(6.0, 0.06, 0.2);
    strip.position.set(0, 4.12, gateZ);
    scene.add(strip);
  }

  // Ruins near the start, so the first view has depth.
  const ruin = (w: number, h: number, d: number, x: number, z: number): void => {
    const block = new THREE.Mesh(unitBox, rock);
    block.scale.set(w, h, d);
    block.position.set(x, h / 2 - 0.2, z);
    block.rotation.y = (x < 0 ? -1 : 1) * 0.18;
    block.castShadow = true;
    block.receiveShadow = true;
    scene.add(block);
    const cap = new THREE.Mesh(unitBox, glowMat);
    cap.scale.set(w + 0.1, 0.08, d + 0.1);
    cap.position.set(x, h - 0.16, z);
    cap.rotation.y = block.rotation.y;
    scene.add(cap);
  };
  ruin(1.6, 2.4, 1.6, -3.9, -4);
  ruin(1.2, 4.0, 1.2, -4.4, -12);
  ruin(2.2, 1.2, 2.2, 4.1, -9);
  ruin(1.0, 3.0, 1.0, 4.6, -20);
  ruin(1.4, 5.0, 1.4, -5.0, -34);
  ruin(1.8, 2.0, 1.8, 5.2, -46);
  ruin(1.1, 3.6, 1.1, -5.4, -58);

  // Player: a low-poly runner, feet on the group origin.
  const playerGroup = new THREE.Group();
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.42, 4, 10), skin);
  torso.position.y = 1.12;
  torso.castShadow = true;
  playerGroup.add(torso);

  const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 1), skin);
  head.position.y = 1.62;
  head.castShadow = true;
  playerGroup.add(head);

  const visor = new THREE.Mesh(unitBox, suit);
  visor.scale.set(0.28, 0.09, 0.1);
  visor.position.set(0, 1.64, -0.16);
  playerGroup.add(visor);

  const pack = new THREE.Mesh(unitBox, suit);
  pack.scale.set(0.26, 0.3, 0.12);
  pack.position.set(0, 1.16, 0.24);
  playerGroup.add(pack);

  const flameMat = new THREE.MeshBasicMaterial({ color: 0x8ff0e0 });
  for (const side of [-0.08, 0.08]) {
    const thruster = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 0.14, 6), suit);
    thruster.position.set(side, 0.96, 0.26);
    playerGroup.add(thruster);
    const flame = new THREE.Mesh(new THREE.CircleGeometry(0.035, 8), flameMat);
    flame.rotation.x = Math.PI / 2;
    flame.position.set(side, 0.88, 0.26);
    playerGroup.add(flame);
  }

  const armL = new THREE.Group();
  armL.position.set(-0.3, 1.36, 0);
  const armMeshL = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.34, 3, 8), suit);
  armMeshL.position.y = -0.24;
  armMeshL.castShadow = true;
  armL.add(armMeshL);
  playerGroup.add(armL);

  const armR = new THREE.Group();
  armR.position.set(0.3, 1.36, 0);
  const armMeshR = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.34, 3, 8), suit);
  armMeshR.position.y = -0.24;
  armMeshR.castShadow = true;
  armR.add(armMeshR);
  playerGroup.add(armR);

  const legL = new THREE.Group();
  legL.position.set(-0.12, 0.72, 0);
  const legMeshL = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.54, 3, 8), suit);
  legMeshL.position.y = -0.36;
  legMeshL.castShadow = true;
  legL.add(legMeshL);
  playerGroup.add(legL);

  const legR = new THREE.Group();
  legR.position.set(0.12, 0.72, 0);
  const legMeshR = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.54, 3, 8), suit);
  legMeshR.position.y = -0.36;
  legMeshR.castShadow = true;
  legR.add(legMeshR);
  playerGroup.add(legR);

  scene.add(playerGroup);

  const blob = new THREE.Mesh(
    new THREE.CircleGeometry(0.5, 24),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3, depthWrite: false }),
  );
  blob.rotation.x = -Math.PI / 2;
  scene.add(blob);

  const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), shardSkin);
  shard.position.set(1.2, 1.2, -8);
  scene.add(shard);
  const shardGlow = new THREE.PointLight(COLOR.accentTwo, 6, 4, 2);
  shard.add(shardGlow);

  const debris: THREE.Mesh[] = [];
  const debrisGeo = new THREE.OctahedronGeometry(1, 0);
  for (let i = 0; i < 12; i += 1) {
    const piece = new THREE.Mesh(debrisGeo, shardSkin);
    const side = i % 2 === 0 ? -1 : 1;
    const size = 0.1 + Math.random() * 0.22;
    piece.scale.setScalar(size);
    piece.position.set(side * (2.8 + Math.random() * 4.5), 0.4 + Math.random() * 5.5, -6 - i * 8 - Math.random() * 5);
    piece.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    scene.add(piece);
    debris.push(piece);
  }

  const player: Player = createPlayer(0, COURSE_SPAWN_Z);
  playerGroup.position.set(player.x, player.y, player.z);

  const BEST_KEY = 'skyprism.best';
  const SETTINGS_KEY = 'skyprism.settings';
  let best = 0;
  try {
    const stored = Number(window.localStorage.getItem(BEST_KEY));
    if (Number.isFinite(stored) && stored > 0) best = stored;
  } catch {
    // Storage can be off. The run still works.
  }
  bestEl.textContent = String(Math.floor(best));

  type Settings = { reducedMotion: boolean; showStats: boolean };
  const settings: Settings = { reducedMotion: false, showStats: false };
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<Settings>;
      settings.reducedMotion = parsed.reducedMotion === true;
      settings.showStats = parsed.showStats === true;
    }
  } catch {
    // Storage can be off. Defaults stay.
  }
  motionEl.checked = settings.reducedMotion;
  statsToggle.checked = settings.showStats;

  function saveSettings(): void {
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Storage can be off. The setting still works for this page.
    }
  }

  function updateStatsVisibility(): void {
    statsEl.hidden = !(debug || settings.showStats);
  }

  type Screen = 'title' | 'playing' | 'paused' | 'settings' | 'quit' | 'dead';
  let screen: Screen = 'title';
  let backTo: Screen = 'title';
  let newBest = false;
  let seed = 1;
  let course = new EndlessCourse(seed);

  const panels = Array.from(document.querySelectorAll<HTMLElement>('[data-panel]'));

  const keys = new Set<string>();
  const input: MoveInput = {
    strafe: 0,
    jumpHeld: false,
    jumpQueued: false,
    slideQueued: false,
    dashQueued: false,
  };
  const clock = createClock();
  let last = performance.now();
  let stepTotal = 0;
  let stepsThisWindow = 0;
  let framesThisWindow = 0;
  let windowStart = last;
  let alpha = 0;

  function setScreen(next: Screen): void {
    screen = next;
    overlayEl.hidden = next === 'playing';
    for (const panel of panels) {
      panel.hidden = panel.dataset.panel !== next;
    }
    pauseEl.hidden = next !== 'playing';
    if (next !== 'playing') keys.clear();
    if (next === 'playing') {
      clock.accumulator = 0;
      last = performance.now();
    }
  }

  function reset(): void {
    for (const view of courseViews.values()) scene.remove(view);
    courseViews.clear();
    seed = Math.floor(Math.random() * 1_000_000_000);
    course = new EndlessCourse(seed);
    for (const segment of course.segments) addSegmentView(segment);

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
    player.dash = 0;
    player.dashCooldown = 0;
    player.boost = 0;
    player.dead = false;
    input.jumpQueued = false;
    input.slideQueued = false;
    input.dashQueued = false;
    newBest = false;
    stepTotal = 0;
    distanceEl.textContent = '0';
    snapCamera();
  }

  function beginRun(): void {
    reset();
    setScreen('playing');
  }

  function toTitle(): void {
    reset();
    setScreen('title');
  }

  function showDead(): void {
    deadDistanceEl.textContent = `${Math.floor(player.distance)} m`;
    deadCopyEl.textContent = newBest
      ? 'New best.'
      : best > 0
        ? `Best ${Math.floor(best)} m`
        : 'First run. Set a best.';
    setScreen('dead');
  }

  function handleAction(action: string): void {
    switch (action) {
      case 'start':
        beginRun();
        break;
      case 'settings':
        backTo = screen;
        setScreen('settings');
        break;
      case 'back':
        setScreen(backTo);
        break;
      case 'resume':
        setScreen('playing');
        break;
      case 'restart':
        beginRun();
        break;
      case 'quit':
        backTo = screen;
        setScreen('quit');
        break;
      case 'confirm-quit':
        toTitle();
        break;
      case 'title':
        toTitle();
        break;
      case 'reset-best':
        best = 0;
        bestEl.textContent = '0';
        try {
          window.localStorage.removeItem(BEST_KEY);
        } catch {
          // Storage can be off. The best is still cleared for this page.
        }
        break;
    }
  }

  function readInput(): MoveInput {
    const left = keys.has('KeyA') || keys.has('ArrowLeft');
    const right = keys.has('KeyD') || keys.has('ArrowRight');
    input.strafe = (right ? 1 : 0) - (left ? 1 : 0);
    input.jumpHeld = keys.has('Space');
    return input;
  }

  function tick(): void {
    const events = stepPlayer(player, input, course.solids);
    input.jumpQueued = false;
    input.slideQueued = false;
    input.dashQueued = false;
    stepTotal += 1;
    if (events.died) {
      distanceEl.textContent = String(Math.floor(player.distance));
      newBest = player.distance > best;
      if (newBest) {
        best = player.distance;
        try {
          window.localStorage.setItem(BEST_KEY, String(Math.floor(best)));
        } catch {
          // Storage can be off. The best still shows for this page.
        }
        bestEl.textContent = String(Math.floor(best));
      }
      showDead();
    }
  }

  const cameraTarget = new THREE.Vector3();
  const desiredTarget = new THREE.Vector3();

  function snapCamera(): void {
    camera.position.set(player.x + 1.0, player.y + 2.0, player.z + 4.5);
    cameraTarget.set(player.x + 0.25, player.y + 0.15, player.z - 6);
    camera.lookAt(cameraTarget);
  }

  function followCamera(delta: number): void {
    camera.position.lerp(
      desiredTarget.set(player.x + 1.0, player.y + 2.0, player.z + 4.5),
      1 - Math.exp(-8 * delta),
    );
    cameraTarget.lerp(
      desiredTarget.set(player.x + 0.25, player.y + 0.15, player.z - 6),
      1 - Math.exp(-6 * delta),
    );
    camera.lookAt(cameraTarget);
  }

  function topUnder(x: number, z: number): number | null {
    let top: number | null = null;
    for (const solid of course.solids) {
      if (x >= solid.minX && x <= solid.maxX && z >= solid.minZ && z <= solid.maxZ) {
        if (top === null || solid.top > top) top = solid.top;
      }
    }
    return top;
  }

  for (const segment of course.segments) addSegmentView(segment);
  snapCamera();
  setScreen('title');
  updateStatsVisibility();

  overlayEl.addEventListener('click', (event) => {
    const target = event.target as HTMLElement;
    const button = target.closest<HTMLButtonElement>('[data-action]');
    if (button) handleAction(button.dataset.action ?? '');
  });

  pauseEl.addEventListener('click', () => {
    if (screen === 'playing') setScreen('paused');
  });

  motionEl.addEventListener('change', () => {
    settings.reducedMotion = motionEl.checked;
    saveSettings();
  });

  statsToggle.addEventListener('change', () => {
    settings.showStats = statsToggle.checked;
    saveSettings();
    updateStatsVisibility();
  });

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

    if (code === 'Escape') {
      if (screen === 'playing') setScreen('paused');
      else if (screen === 'paused') setScreen('playing');
      else if (screen === 'settings' || screen === 'quit') setScreen(backTo);
      return;
    }

    if (screen === 'title' || screen === 'dead') {
      if (code === 'Space') beginRun();
      return;
    }

    if (screen !== 'playing') return;

    if (code === 'Space') input.jumpQueued = true;
    if (code === 'ControlLeft' || code === 'ControlRight' || code === 'KeyS') input.slideQueued = true;
    if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyE') input.dashQueued = true;
    if (code === 'KeyR') {
      beginRun();
      return;
    }
    keys.add(code);
  });

  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
  });

  window.addEventListener('blur', () => {
    keys.clear();
    input.jumpHeld = false;
  });

  function frame(now: number): void {
    const delta = Math.min((now - last) / 1000, 0.25);
    last = now;

    if (screen === 'playing') {
      readInput();
      const stepped = advance(clock, delta);
      for (let i = 0; i < stepped.steps; i += 1) {
        tick();
      }
      stepsThisWindow += stepped.steps;
      framesThisWindow += 1;
      alpha = stepped.alpha;

      for (const segment of course.ensure(player.z)) addSegmentView(segment);
      for (const segment of course.prune(player.z)) removeSegmentView(segment);
    }

    const sliding = isSliding(player);
    playerGroup.position.set(player.x, player.y, player.z);
    playerGroup.scale.y = sliding ? 0.5 : 1;
    playerGroup.rotation.x = player.dash > 0 ? -0.18 : 0;
    const phase = player.distance * 2.2;
    const swing = player.grounded ? Math.sin(phase) * 0.65 : 0;
    legL.rotation.x = player.grounded ? swing : 0.5;
    legR.rotation.x = player.grounded ? -swing : -0.3;
    armL.rotation.x = player.grounded ? -swing * 0.8 : -0.8;
    armR.rotation.x = player.grounded ? swing * 0.8 : -0.8;
    playerGroup.rotation.y = Math.sin(phase * 0.5) * 0.04;

    const ground = topUnder(player.x, player.z);
    if (ground !== null) {
      const lift = Math.max(0, player.y - ground);
      blob.position.set(player.x, ground + 0.02, player.z);
      blob.visible = true;
      blob.material.opacity = Math.max(0.06, 0.3 - lift * 0.16);
      const spread = 1 + lift * 0.35;
      blob.scale.set(spread, spread, spread);
    } else {
      blob.visible = false;
    }

    shard.rotation.y = stepTotal * STEP * 0.9;
    shard.position.y = 1.2 + Math.sin(stepTotal * STEP * 1.4) * 0.08;
    shardGlow.intensity = 5 + Math.sin(stepTotal * STEP * 2.2) * 1.2;

    if (!settings.reducedMotion) {
      for (const piece of debris) {
        piece.rotation.y += delta * 0.35;
        piece.rotation.x += delta * 0.18;
      }
      if (prismCrystal) prismCrystal.rotation.y += delta * 0.03;

      const pos = dustGeo.getAttribute('position') as THREE.BufferAttribute;
      const array = pos.array as Float32Array;
      const drift = player.grounded ? 7.5 : 5.5;
      for (let i = 0; i < DUST_COUNT; i += 1) {
        array[i * 3 + 2] += drift * delta;
        if (array[i * 3 + 2] > 16) array[i * 3 + 2] -= 168;
      }
      pos.needsUpdate = true;
    }

    sky.position.set(camera.position.x, 0, camera.position.z);

    sun.position.set(player.x + 8, 14, player.z + 6);
    sun.target.position.set(player.x, 0, player.z - 4);
    sun.target.updateMatrixWorld();

    followCamera(delta);
    renderer.render(scene, camera);

    if (screen === 'playing') {
      distanceEl.textContent = String(Math.floor(player.distance));
      const ready = 1 - Math.min(1, player.dashCooldown / BALANCE.dashCooldown);
      dashEl.style.width = `${Math.round(ready * 100)}%`;
      dashEl.classList.toggle('ready', ready >= 1);
    }

    if (now - windowStart >= 500) {
      const seconds = (now - windowStart) / 1000;
      statsEl.textContent = [
        `steps  ${(stepsThisWindow / seconds).toFixed(1)} /s  target 60`,
        `frames ${(framesThisWindow / seconds).toFixed(1)} /s`,
        `alpha  ${alpha.toFixed(2)}`,
        `distance ${player.distance.toFixed(1)} m`,
        `feet   ${player.y.toFixed(2)} m`,
        `dash   ${player.dash.toFixed(2)}  cd ${player.dashCooldown.toFixed(2)}`,
        `state  ${screen === 'playing' ? (player.dead ? 'dead' : sliding ? 'slide' : player.grounded ? 'ground' : 'air') : screen}`,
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

  (window as unknown as { skyprism: unknown }).skyprism = {
    player,
    input,
    get solids() {
      return course.solids;
    },
    get course() {
      return course;
    },
    get screen() {
      return screen;
    },
  };
  requestAnimationFrame(frame);
}
