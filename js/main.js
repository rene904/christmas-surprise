import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/* =========================================================
   EDIT YOUR PHOTOS AND THEIR CAPTIONS HERE.
   Put matching files in the images/ folder.
========================================================= */
const memories = [
  {
    image: './images/photo-1.jpeg',
    date: '18/09/2025',
    title: '我们的第一次合照',
    text: '我很庆幸当下我主动找你合照了'
  },
  {
    image: './images/photo-2.jpeg',
    date: '15/10/2025',
    title: '我第一次约你出来',
    text: '也是第一次对你敞开心扉，那天我很开心'
  },
  {
    image: './images/photo-3.jpeg',
    date: '30/10/2025',
    title: '第一次搂你的腰拍照',
    text: '虽然是偷偷的 但是依然很开心'
  },
  {
    image: './images/photo-4.jpeg',
    date: '05/12/2025',
    title: '第一次和你去海边',
    text: '一个说走就走的海边之旅 我们一起吃东西还有玩泡泡'
  },
  {
    image: './images/photo-5.jpeg',
    date: '15/12/2025',
    title: '我们的第一次出国旅行',
    text: '能和你去 我真的很开心 希望你也是'
  },
  {
    image: './images/photo-6.jpeg',
    date: '09/01/2026',
    title: '我们第一次一起做ole',
    text: '很开心 也很累'
  },
  {
    image: './images/photo-7.jpeg',
    date: '24/02/2026',
    title: '我第一次做副主席',
    text: '也是我们一起拍committee照片的美好回忆'
  },
  {
    image: './images/photo-8.jpeg',
    date: '31/07/2026',
    title: '我们第一次一起去gay bar',
    text: '等之后我们再去一次吧~'
  },
  {
    image: './images/photo-9.jpeg',
    date: '22/10/2026',
    title: '我们的最后一个event',
    text: '虽然过程中我们一直吵架 但是好在我们都包容彼此，爱彼此'
  },
  {
    image: './images/photo-10.jpeg',
    date: '08/11/2026',
    title: '我们的第一个couple trip',
    text: '很开心和你一起有这个couple trip 感觉我们又更近了一步'
  },
  {
    image: './images/photo-11.jpeg',
    date: '17/12/2026',
    title: '我们终于有属于我们的小小家了',
    text: '花很美 但是你更美 就继续多多指教吧~'
  }
];

const invitation = document.querySelector('#invitation');
const universe = document.querySelector('#universe');
const openInvite = document.querySelector('#openInvite');
const stage = document.querySelector('#treeStage');
const loadingMessage = document.querySelector('#loadingMessage');
const music = document.querySelector('#backgroundMusic');
const musicToggle = document.querySelector('#musicToggle');
const modal = document.querySelector('#memoryModal');
const closeMemory = document.querySelector('#closeMemory');

let scene, camera, renderer, controls, treeGroup, raycaster, pointer;
let treeParticles, floorParticles, distantStars, ambientGlints;
let star, photoCards = [], clickablePhotos = [];
let animationFrame = 0;
let startTime = 0;
let treeIsReady = false;
let isStarted = false;
const clock = new THREE.Clock();
const SCATTER_SECONDS = 4.5;
const GATHER_SECONDS = 9.5;
const PHOTO_GATHER_SECONDS = 2.8;
const TREE_PARTICLE_COUNT = 22000;
const FLOOR_PARTICLE_COUNT = 7000;

// 打字机效果
function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function typeWriter(element, speed = 120) {
  const originalText = element.textContent.trim();
  const characters = Array.from(originalText);

  element.textContent = '';
  element.classList.remove('typed');
  element.classList.add('typing');

  for (const character of characters) {
    element.textContent += character;
    await wait(speed);
  }

  element.classList.remove('typing');
  element.classList.add('typed');
}

async function startChristmasTyping() {
  const heading = document.querySelector('#sceneHeading');

  if (!heading || heading.dataset.started === 'true') return;

  heading.dataset.started = 'true';

  // 显示文字区域
  heading.classList.add('show-heading');

  const title = heading.querySelector('h1');
  const wishTo = heading.querySelector('.wish-to');
  const messages = heading.querySelectorAll(
    '.christmas-wishes p:not(.wish-to)'
  );

  // 逐字写出标题
  await typeWriter(title, 130);

  await wait(500);

  // 逐字写出 TO
  await typeWriter(wishTo, 110);

  // 逐行写出祝福
  for (const message of messages) {
    await wait(400);
    await typeWriter(message, 130);
  }
}

openInvite.addEventListener('click', () => {
  if (isStarted) return;

  isStarted = true;
  openInvite.disabled = true;

  // Start the animation timeline.
  startTime = clock.getElapsedTime();

  // Transform the invitation.
  invitation.classList.add('is-transforming');

  // Start music.
  try {
    const playPromise = music.play();

    if (playPromise) {
      playPromise
        .then(() => {
          musicToggle.innerHTML = '♫ <span>Music on</span>';
        })
        .catch(() => {
          musicToggle.innerHTML = '♫ <span>Tap for music</span>';
        });
    }
  } catch (error) {
    musicToggle.innerHTML = '♫ <span>Tap for music</span>';
  }

  // Remove only the invitation overlay after its animation.
  // The 3D world underneath is never switched or restarted.
  window.setTimeout(() => {
    invitation.classList.add('is-hidden');
  }, 2400);
});

musicToggle.addEventListener('click', async () => {
  if (music.paused) {
    try { await music.play(); musicToggle.innerHTML = '♫ <span>Music on</span>'; }
    catch { musicToggle.innerHTML = '♫ <span>Tap for music</span>'; }
  } else {
    music.pause();
    musicToggle.innerHTML = '♫ <span>Music off</span>';
  }
});

closeMemory.addEventListener('click', () => modal.classList.add('is-hidden'));
modal.addEventListener('click', (event) => { if (event.target === modal) modal.classList.add('is-hidden'); });
window.addEventListener('keydown', (event) => { if (event.key === 'Escape') modal.classList.add('is-hidden'); });
window.addEventListener('resize', onResize);

function showSceneError(message) {
  loadingMessage.textContent = message + ' Check the browser console (F12) for details.';
  loadingMessage.classList.remove('is-gone');
}

function initWorld() {
  if (!stage || stage.clientWidth < 10 || stage.clientHeight < 10) {
    throw new Error('The 3D stage has no layout size. Check that the universe screen is visible.');
  }

  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x05030a, 0.012);

  camera = new THREE.PerspectiveCamera(42, stage.clientWidth / stage.clientHeight, 0.1, 120);
  camera.position.set(0, 4.3, 15.8);

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
  renderer.setSize(stage.clientWidth, stage.clientHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x030207, 1);
  stage.appendChild(renderer.domElement);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.045;
  controls.enablePan = false;
  controls.minDistance = 8.5;
  controls.maxDistance = 23;
  controls.minPolarAngle = 0.38;
  controls.maxPolarAngle = Math.PI * 0.79;
  controls.autoRotate = false;
  controls.autoRotateSpeed = 0.32;
  // Aim at the middle of the full tree, not at its base.
  controls.target.set(0, 3.45, 0);
  controls.update();

  scene.add(new THREE.AmbientLight(0xffffff, 0.8));
  const pinkLight = new THREE.PointLight(0xffb9e8, 3.5, 25);
  pinkLight.position.set(-4, 5, 5);
  scene.add(pinkLight);
  const goldLight = new THREE.PointLight(0xffd99a, 2.5, 20);
  goldLight.position.set(4, 2, -4);
  scene.add(goldLight);

  treeGroup = new THREE.Group();
  scene.add(treeGroup);

  raycaster = new THREE.Raycaster();
  pointer = new THREE.Vector2();

  const glowTexture = makeGlowTexture();
  createDistantStars(glowTexture);
  createTreeParticles(glowTexture);
  createFloorVortex(glowTexture);
  createSpiralLight();
  createTopStar(glowTexture);
  createPhotoOrnaments();
  createAmbientGlints(glowTexture);

  renderer.domElement.addEventListener('click', onCanvasClick);
  startTime = clock.getElapsedTime();
  animate();
}

function makeGlowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const context = canvas.getContext('2d');
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.12, 'rgba(255,244,255,.95)');
  gradient.addColorStop(0.32, 'rgba(255,210,246,.42)');
  gradient.addColorStop(1, 'rgba(255,190,240,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createDistantStars(glowTexture) {
  const count = 1800;

  const positions = new Float32Array(count * 3);
  const starts = new Float32Array(count * 3);
  const targets = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);

  const palette = [
    new THREE.Color('#ffffff'),
    new THREE.Color('#f3d6ff'),
    new THREE.Color('#fbdcb2')
  ];

  for (let i = 0; i < count; i++) {
    // Starting position: scattered in 3D space.
    const directionY = Math.random() * 2 - 1;
    const directionAngle = Math.random() * Math.PI * 2;
    const distance = 7 + Math.random() * 9;

    const horizontal = Math.sqrt(1 - directionY * directionY);

    starts[i * 3] =
      Math.cos(directionAngle) * horizontal * distance;

    starts[i * 3 + 1] =
      3.5 + directionY * distance;

    starts[i * 3 + 2] =
      Math.sin(directionAngle) * horizontal * distance;

    positions[i * 3] = starts[i * 3];
    positions[i * 3 + 1] = starts[i * 3 + 1];
    positions[i * 3 + 2] = starts[i * 3 + 2];

    // Final position: inside the Christmas tree.
    const t = Math.random();
    const y = 0.25 + t * 7.35;
    const maxRadius = (1 - t) * 2.55;
    const radius = maxRadius * (0.2 + Math.sqrt(Math.random()) * 0.8);
    const angle = Math.random() * Math.PI * 2;

    targets[i * 3] = Math.cos(angle) * radius;
    targets[i * 3 + 1] = y;
    targets[i * 3 + 2] = Math.sin(angle) * radius;

    const c = palette[Math.floor(Math.random() * palette.length)];

    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  const geometry = new THREE.BufferGeometry();

  geometry.setAttribute(
    'position',
    new THREE.BufferAttribute(positions, 3)
  );

  geometry.setAttribute(
    'color',
    new THREE.BufferAttribute(colors, 3)
  );

  geometry.userData.starts = starts;
  geometry.userData.targets = targets;

  const material = new THREE.PointsMaterial({
    map: glowTexture,
    size: 0.12,
    vertexColors: true,
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true
  });

  distantStars = new THREE.Points(geometry, material);

  // These stars will also become part of the Christmas tree.
  treeGroup.add(distantStars);
}


function createTreeParticles(glowTexture) {
  const positions = new Float32Array(TREE_PARTICLE_COUNT * 3);
  const starts = new Float32Array(TREE_PARTICLE_COUNT * 3);
  const targets = new Float32Array(TREE_PARTICLE_COUNT * 3);
  const colors = new Float32Array(TREE_PARTICLE_COUNT * 3);

  const palette = [
    new THREE.Color('#fffaff'),
    new THREE.Color('#e9c9ff'),
    new THREE.Color('#c99aff'),
    new THREE.Color('#f5c5ec'),
    new THREE.Color('#f8dfbb'),
    new THREE.Color('#a99bff')
  ];

  for (let i = 0; i < TREE_PARTICLE_COUNT; i++) {
    // FINAL POSITION: a full 3D Christmas tree.
    const t = Math.random();
    const y = 0.25 + t * 7.35;
    const maxRadius = (1 - t) * 2.55;

    let radius;
    let angle;

    if (Math.random() < 0.68) {
      radius = maxRadius * Math.sqrt(Math.random());
      angle = Math.random() * Math.PI * 2;
    } else {
      angle = t * Math.PI * 17 + (Math.random() - 0.5) * 1.15;
      radius = maxRadius * (0.82 + Math.random() * 0.22);
    }

    targets[i * 3] = Math.cos(angle) * radius;
    targets[i * 3 + 1] = y + (Math.random() - 0.5) * 0.18;
    targets[i * 3 + 2] = Math.sin(angle) * radius;

    // START POSITION: particles scattered throughout 3D space.
    const directionY = Math.random() * 2 - 1;
    const directionAngle = Math.random() * Math.PI * 2;
    const distance = 5 + Math.random() * 9;
    const horizontal = Math.sqrt(1 - directionY * directionY);

    starts[i * 3] =
      Math.cos(directionAngle) * horizontal * distance;

    starts[i * 3 + 1] =
      3.5 + directionY * distance;

    starts[i * 3 + 2] =
      Math.sin(directionAngle) * horizontal * distance;

    positions[i * 3] = starts[i * 3];
    positions[i * 3 + 1] = starts[i * 3 + 1];
    positions[i * 3 + 2] = starts[i * 3 + 2];

    const c = palette[Math.floor(Math.random() * palette.length)];
    const tint = 0.75 + Math.random() * 0.5;

    colors[i * 3] = Math.min(1, c.r * tint);
    colors[i * 3 + 1] = Math.min(1, c.g * tint);
    colors[i * 3 + 2] = Math.min(1, c.b * tint);
  }

  const geometry = new THREE.BufferGeometry();

  geometry.setAttribute(
    'position',
    new THREE.BufferAttribute(positions, 3)
  );

  geometry.setAttribute(
    'color',
    new THREE.BufferAttribute(colors, 3)
  );

  geometry.userData.starts = starts;
  geometry.userData.targets = targets;

  const material = new THREE.PointsMaterial({
    map: glowTexture,
    size: 0.11,
    vertexColors: true,
    transparent: true,
    opacity: 0.96,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true
  });

  treeParticles = new THREE.Points(geometry, material);
  treeGroup.add(treeParticles);
}


function createFloorVortex(glowTexture) {
  const positions = new Float32Array(FLOOR_PARTICLE_COUNT * 3);
  const starts = new Float32Array(FLOOR_PARTICLE_COUNT * 3);
  const targets = new Float32Array(FLOOR_PARTICLE_COUNT * 3);
  const colors = new Float32Array(FLOOR_PARTICLE_COUNT * 3);
  const warm = new THREE.Color('#e9c7df');
  const gold = new THREE.Color('#f1d9a9');

  for (let i = 0; i < FLOOR_PARTICLE_COUNT; i++) {
    // Start as a scattered 3D cloud, not a ready-made ground circle.
    const a = Math.random() * Math.PI * 2;
    const directionY = Math.random() * 2 - 1;
    const distance = 5 + Math.random() * 9;
    const horizontal = Math.sqrt(1 - directionY * directionY);

    starts[i * 3] = Math.cos(a) * horizontal * distance;
    starts[i * 3 + 1] = 3.5 + directionY * distance;
    starts[i * 3 + 2] = Math.sin(a) * horizontal * distance;
    positions[i * 3] = starts[i * 3];
    positions[i * 3 + 1] = starts[i * 3 + 1];
    positions[i * 3 + 2] = starts[i * 3 + 2];

    const targetAngle = a + (Math.random() - 0.5) * 0.4;
    const targetRadius = 2.2 + Math.random() * 6.2;
    targets[i * 3] = Math.cos(targetAngle) * targetRadius;
    targets[i * 3 + 1] = -0.45 + (Math.random() - 0.5) * 0.32;
    targets[i * 3 + 2] = Math.sin(targetAngle) * targetRadius * 0.72;

    const c = Math.random() > 0.7 ? gold : warm;
    const k = 0.55 + Math.random() * 0.5;
    colors[i * 3] = c.r * k; colors[i * 3 + 1] = c.g * k; colors[i * 3 + 2] = c.b * k;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.userData.starts = starts;
  geometry.userData.targets = targets;
  floorParticles = new THREE.Points(geometry, new THREE.PointsMaterial({ map: glowTexture, size: 0.09, vertexColors: true, transparent: true, opacity: 0.72, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(floorParticles);
}


function createSpiralLight() {
  const points = [];
  const turns = 7.4;
  const segments = 1200;

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;

    const angle = t * Math.PI * 2 * turns;
    const radius = (1 - t) * 2.63 + 0.035;
    const y = 0.22 + t * 7.38;

    points.push(
      new THREE.Vector3(
        Math.cos(angle) * radius,
        y,
        Math.sin(angle) * radius
      )
    );
  }

  const curve = new THREE.CatmullRomCurve3(points);

  const geometry = new THREE.TubeGeometry(
    curve,
    segments,
    0.018,
    6,
    false
  );

  // Hide the entire tube at the beginning.
  geometry.setDrawRange(0, 0);

  const material = new THREE.MeshBasicMaterial({
    color: 0xf3d4ff,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });

  const ribbon = new THREE.Mesh(geometry, material);

  ribbon.userData.totalSegments = segments;
  ribbon.userData.isRibbon = true;

  treeGroup.add(ribbon);
  treeGroup.userData.ribbon = ribbon;
}


function createTopStar(glowTexture) {
  const shape = new THREE.Shape();

  for (let i = 0; i < 10; i++) {
    const radius = i % 2 === 0 ? 0.33 : 0.145;
    const angle = (i / 10) * Math.PI * 2 - Math.PI / 2;

    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;

    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }

  shape.closePath();

  const material = new THREE.MeshBasicMaterial({
    color: 0xffe4ae,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0
  });

  const starMesh = new THREE.Mesh(
    new THREE.ShapeGeometry(shape),
    material
  );

  // Start at the camera's viewing center,
  // approximately where the invitation disappears.
  const direction = new THREE.Vector3();
  camera.getWorldDirection(direction);

  const startPosition = camera.position.clone()
    .addScaledVector(direction, 8);

  starMesh.position.copy(startPosition);
  starMesh.scale.setScalar(0.001);

  treeGroup.add(starMesh);

  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTexture,
      color: 0xffd9a5,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );

  halo.position.copy(startPosition);
  halo.scale.set(0.001, 0.001, 1);

  treeGroup.add(halo);

  star = starMesh;

  star.userData.halo = halo;
  star.userData.startPosition = startPosition.clone();
  star.userData.targetPosition = new THREE.Vector3(0, 7.82, 0);
  star.userData.gatherFrom = null;
}

function updateMagicStar(elapsed) {
  if (!star) return;

  const data = star.userData;

  const flightStart = 2.15;
  const gatherStart = 6.3;
  const gatherDuration = 7.4;

  if (elapsed < flightStart) {
    star.material.opacity = 0;
    star.scale.setScalar(0.001);
    data.halo.material.opacity = 0;
    return;
  }

  // Fade into the scene.
  const fade = THREE.MathUtils.clamp(
    (elapsed - flightStart) / 0.4,
    0,
    1
  );

  star.material.opacity = fade;

  // Free flight: move around the space with the other particles.
  if (elapsed < gatherStart) {
    const t = elapsed - flightStart;
    const start = data.startPosition;

    star.position.set(
      start.x + Math.sin(t * 1.8) * 3.2,
      start.y + Math.cos(t * 2.1) * 1.8,
      start.z + Math.sin(t * 1.35) * 2.4
    );

    star.scale.setScalar(fade * 1.15);
  } else {
    // Save the current position when it starts returning.
    if (!data.gatherFrom) {
      data.gatherFrom = star.position.clone();
    }

    const p = THREE.MathUtils.clamp(
      (elapsed - gatherStart) / gatherDuration,
      0,
      1
    );

    const e = 1 - Math.pow(1 - p, 3);

    star.position.lerpVectors(
      data.gatherFrom,
      data.targetPosition,
      e
    );

    star.scale.setScalar(1.15 - e * 0.15);
  }

  star.rotation.z = elapsed * 1.5;

  data.halo.position.copy(star.position);
  data.halo.scale.set(1.55, 1.55, 1);
  data.halo.material.opacity =
    fade * (0.75 + Math.sin(elapsed * 5) * 0.2);
}


function createPhotoOrnaments() {
  const loader = new THREE.TextureLoader();
  const count = memories.length;

  memories.forEach((memory, index) => {
    // Distribute photos around the entire tree.
    const t = 0.12 + ((index + 0.5) / count) * 0.76;

    const y = 0.6 + t * 6.45;
    const radius = (1 - t) * 2.55 + 0.43;

    // Golden-angle distribution avoids a straight row.
    const angle = index * 2.399963;

    const target = new THREE.Vector3(
      Math.sin(angle) * radius,
      y,
      Math.cos(angle) * radius
    );

    const group = new THREE.Group();

    // Each photo begins somewhere in the surrounding 3D space.
    const startAngle = Math.random() * Math.PI * 2;
    const startRadius = 7 + Math.random() * 5;

    group.position.set(
      Math.cos(startAngle) * startRadius,
      Math.random() * 10 - 1,
      Math.sin(startAngle) * startRadius
    );

    group.rotation.y = angle;
    group.rotation.z = (Math.random() - 0.5) * 0.4;
    group.scale.setScalar(0.55);

    // Golden hanging loop.
    const loop = new THREE.Mesh(
      new THREE.TorusGeometry(0.065, 0.008, 5, 18),
      new THREE.MeshBasicMaterial({ color: 0xe8d3a7 })
    );

    loop.position.y = 0.57;
    group.add(loop);

    // Hanging thread.
    const thread = new THREE.Mesh(
      new THREE.CylinderGeometry(0.006, 0.006, 0.18, 5),
      new THREE.MeshBasicMaterial({ color: 0xe6d5bc })
    );

    thread.position.y = 0.44;
    group.add(thread);

    // Polaroid backing.
    const backing = new THREE.Mesh(
      new THREE.PlaneGeometry(0.78, 0.98),
      new THREE.MeshBasicMaterial({
        color: 0xfffaf5,
        side: THREE.DoubleSide
      })
    );

    backing.position.y = -0.01;
    group.add(backing);

    // Photo itself.
    const photoMaterial = new THREE.MeshBasicMaterial({
      color: 0x9b82a6,
      side: THREE.DoubleSide
    });

    const photo = new THREE.Mesh(
      new THREE.PlaneGeometry(0.68, 0.72),
      photoMaterial
    );

    photo.position.set(0, 0.075, 0.009);
    group.add(photo);

    // Small decorative caption line.
    const captionLine = new THREE.Mesh(
      new THREE.PlaneGeometry(0.32, 0.012),
      new THREE.MeshBasicMaterial({
        color: 0xb5a18c,
        side: THREE.DoubleSide
      })
    );

    captionLine.position.set(0, -0.405, 0.01);
    group.add(captionLine);

    loader.load(
      memory.image,
      (texture) => {
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = renderer.capabilities.getMaxAnisotropy();

        photo.material.map = texture;
        photo.material.color.set(0xffffff);
        photo.material.needsUpdate = true;
      },
      undefined,
      () => {
        console.warn('Photo not found:', memory.image);
      }
    );

    group.userData.target = target;
    group.userData.start = group.position.clone();
    group.userData.baseRotationY = angle;

    group.userData.delay = 7.0 + index * 0.18;
    group.userData.driftPhase = Math.random() * Math.PI * 2;

    group.userData.memoryIndex = index;

    backing.userData.memoryIndex = index;
    photo.userData.memoryIndex = index;

    clickablePhotos.push(backing, photo);
    photoCards.push(group);

    treeGroup.add(group);
  });
}


function createAmbientGlints(glowTexture) {
  const count = 130;

  const positions = new Float32Array(count * 3);
  const phases = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const radius = 2.8 + Math.random() * 5.5;
    const angle = Math.random() * Math.PI * 2;

    positions[i * 3] = Math.cos(angle) * radius;
    positions[i * 3 + 1] = Math.random() * 8;
    positions[i * 3 + 2] = Math.sin(angle) * radius;

    phases[i] = Math.random() * Math.PI * 2;
  }

  const geometry = new THREE.BufferGeometry();

  geometry.setAttribute(
    'position',
    new THREE.BufferAttribute(positions, 3)
  );

  geometry.userData.basePositions = positions.slice();
  geometry.userData.phases = phases;

  ambientGlints = new THREE.Points(
    geometry,
    new THREE.PointsMaterial({
      map: glowTexture,
      color: 0xf5ddff,
      size: 0.16,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );

  ambientGlints.userData.isGlint = true;

  scene.add(ambientGlints);
}

function updateAmbientGlints(elapsed) {
  if (!ambientGlints) return;

  const geometry = ambientGlints.geometry;
  const positions = geometry.attributes.position;

  const base = geometry.userData.basePositions;
  const phases = geometry.userData.phases;

  for (let i = 0; i < positions.count; i++) {
    const phase = phases[i];

    const x = base[i * 3];
    const y = base[i * 3 + 1];
    const z = base[i * 3 + 2];

    positions.setXYZ(
      i,

      x + Math.sin(elapsed * 0.55 + phase) * 0.38,

      y + Math.cos(elapsed * 0.43 + phase) * 0.5,

      z + Math.sin(elapsed * 0.37 + phase * 1.5) * 0.35
    );
  }

  positions.needsUpdate = true;
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function updateGather(elapsed) {
  // First scatter, then gather.
  const gatherElapsed = Math.max(0, elapsed - SCATTER_SECONDS);

  const progress = THREE.MathUtils.clamp(
    gatherElapsed / GATHER_SECONDS,
    0,
    1
  );

  const eased = easeInOutCubic(progress);

  // All particle groups move independently before gathering.
  updateParticleCloud(distantStars, elapsed, eased, true);
  updateParticleCloud(treeParticles, elapsed, eased, true);
  updateParticleCloud(floorParticles, elapsed, eased, false);

  // Animate the photo ornaments.
  photoCards.forEach((card, index) => {
    const data = card.userData;

    const start = data.start;
    const target = data.target;

    const phase = data.driftPhase ?? index * 2.399963;
    const delay = data.delay;

    // PHASE 1: photos freely float around the 3D space.
    if (elapsed < delay) {
      const t = elapsed;

      card.position.set(
        start.x +
          Math.sin(t * 0.85 + phase) * 3.2 +
          Math.cos(t * 0.42 + phase * 2) * 1.2,

        start.y +
          Math.cos(t * 0.72 + phase * 1.3) * 2.6 +
          Math.sin(t * 0.37 + phase) * 1.0,

        start.z +
          Math.sin(t * 0.76 + phase * 2.1) * 3.2 +
          Math.cos(t * 0.52 + phase) * 1.1
      );

      // Each photo rotates differently.
      card.rotation.x = Math.sin(t * 0.65 + phase) * 0.24;

      card.rotation.y =
        data.baseRotationY + Math.sin(t * 0.45 + phase) * 0.32;

      card.rotation.z = Math.cos(t * 0.72 + phase) * 0.25;

      card.scale.setScalar(
        0.55 + 0.08 * (0.5 + 0.5 * Math.sin(t * 1.2 + phase))
      );

      return;
    }

    // PHASE 2: save the current floating position.
    if (!data.gatherStarted) {
      data.gatherStart = card.position.clone();
      data.gatherRotation = card.rotation.clone();
      data.gatherScale = card.scale.x;
      data.gatherStarted = true;
    }

    const p = THREE.MathUtils.clamp(
      (elapsed - delay) / PHOTO_GATHER_SECONDS,
      0,
      1
    );

    const e = 1 - Math.pow(1 - p, 3);

    // Fly from the current position towards the tree.
    card.position.lerpVectors(
      data.gatherStart,
      target,
      e
    );

    card.rotation.x = THREE.MathUtils.lerp(
      data.gatherRotation.x,
      0,
      e
    );

    card.rotation.y = THREE.MathUtils.lerp(
      data.gatherRotation.y,
      data.baseRotationY,
      e
    );

    card.rotation.z = THREE.MathUtils.lerp(
      data.gatherRotation.z,
      0,
      e
    );

    card.scale.setScalar(
      THREE.MathUtils.lerp(data.gatherScale, 1, e)
    );
  });

  // Reveal the spiral light during the gathering phase.
  const ribbonProgress = THREE.MathUtils.clamp(
    (progress - 0.08) / 0.84,
    0,
    1
  );

  const ribbonEase = 1 - Math.pow(1 - ribbonProgress, 3);

  if (treeGroup.userData.ribbon) {
    const ribbon = treeGroup.userData.ribbon;

    ribbon.geometry.setDrawRange(
      0,
      Math.floor(ribbon.userData.totalSegments * ribbonEase) * 36
    );

    ribbon.material.opacity = ribbonEase * 0.82;
  }

  updateMagicStar(elapsed);

  // Wait until both the tree and all photos have finished.
  const allPhotosFinished =
    elapsed >= 7.0 +
      (memories.length - 1) * 0.18 +
      PHOTO_GATHER_SECONDS;

  if (progress >= 1 && allPhotosFinished && !treeIsReady) {
    treeIsReady = true;

    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.22;

    loadingMessage.classList.add('is-gone');

    window.setTimeout(() => {
      loadingMessage.classList.add('is-hidden');
    }, 1000);

    startChristmasTyping();
  }
}


function updateParticleCloud(points, elapsed, eased, isTree) {
  if (!points) return;

  const geometry = points.geometry;
  const positions = geometry.attributes.position;

  const starts = geometry.userData.starts;
  const targets = geometry.userData.targets;

  const count = positions.count;

  for (let i = 0; i < count; i++) {
    const phase = ((i * 37) % 1000) / 1000 * Math.PI * 2;

    // Different particles begin gathering at slightly different times.
    const delay = ((i * 37) % 1000) / 1000 * 0.18;

    const localProgress = THREE.MathUtils.clamp(
      (eased - delay) / (1 - delay),
      0,
      1
    );

    const localEase =
      localProgress * localProgress * (3 - 2 * localProgress);

    // Random movement gradually decreases as particles gather.
    const chaos = 1 - localEase;

    const sx = starts[i * 3];
    const sy = starts[i * 3 + 1];
    const sz = starts[i * 3 + 2];

    const tx = targets[i * 3];
    const ty = targets[i * 3 + 1];
    const tz = targets[i * 3 + 2];

    // Individual rotation.
    const angle =
      elapsed * (isTree ? 0.42 : -0.48) +
      Math.sin(phase) * 0.55;

    const rotatedX =
      sx * Math.cos(angle) - sz * Math.sin(angle);

    const rotatedZ =
      sx * Math.sin(angle) + sz * Math.cos(angle);

    // Irregular 3D movement.
    const driftX = (
      Math.sin(elapsed * 1.25 + phase * 1.9) * 1.2 +
      Math.cos(elapsed * 0.73 + phase * 2.3) * 0.8
    ) * 2.5 * chaos;

    const driftY = (
      Math.cos(elapsed * 1.05 + phase * 1.4) * 1.1 +
      Math.sin(elapsed * 0.62 + phase * 2.1) * 0.7
    ) * 2.2 * chaos;

    const driftZ = (
      Math.sin(elapsed * 0.95 + phase * 2.2) * 1.2 +
      Math.cos(elapsed * 0.68 + phase * 1.3) * 0.8
    ) * 2.5 * chaos;

    const movingX = rotatedX + driftX;
    const movingY = sy + driftY;
    const movingZ = rotatedZ + driftZ;

    positions.setXYZ(
      i,
      THREE.MathUtils.lerp(movingX, tx, localEase),
      THREE.MathUtils.lerp(movingY, ty, localEase),
      THREE.MathUtils.lerp(movingZ, tz, localEase)
    );
  }

  positions.needsUpdate = true;
}


function onCanvasClick(event) {
  if (!treeIsReady || !renderer) return;
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const intersections = raycaster.intersectObjects(clickablePhotos, false);
  if (intersections.length) openMemory(intersections[0].object.userData.memoryIndex);
}

function openMemory(index) {
  const memory = memories[index];
  document.querySelector('#memoryImage').src = memory.image;
  document.querySelector('#memoryDate').textContent = memory.date;
  document.querySelector('#memoryTitle').textContent = memory.title;
  document.querySelector('#memoryText').textContent = memory.text;
  modal.classList.remove('is-hidden');
}

function onResize() {
  if (!renderer || !camera || !stage) return;
  const width = stage.clientWidth;
  const height = stage.clientHeight;
  if (width < 1 || height < 1) return;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
}

function animate() {
  animationFrame = requestAnimationFrame(animate);

  const now = clock.getElapsedTime();

  // Background glints keep moving.
  updateAmbientGlints(now);

  // Do not start the tree formation before the invitation is opened.
  if (isStarted) {
    const elapsed = now - startTime;

    if (!treeIsReady) {
      updateGather(elapsed);
    } else {
      treeGroup.position.y = Math.sin(now * 0.65) * 0.035;
      treeGroup.rotation.y += 0.0005;
    }
  }

  // Twinkle the completed tree's top star.
  if (star && treeIsReady) {
    star.rotation.z = Math.sin(now * 0.7) * 0.08;

    star.userData.halo.material.opacity =
      0.72 + Math.sin(now * 2.1) * 0.18;
  }

  controls.update();
  renderer.render(scene, camera);
}

// If WebGL is unavailable, show a useful message instead of leaving a blank background.
window.addEventListener('unhandledrejection', (event) => {
  console.error('A resource or module failed:', event.reason);
  if (loadingMessage && !treeIsReady) showSceneError('A 3D resource failed to load. Check your internet connection and refresh.');
});

try {
  initWorld();
} catch (error) {
  console.error('Christmas scene could not start:', error);
  showSceneError('The 3D scene could not start. Please refresh and try again.');
}
