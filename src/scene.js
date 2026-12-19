import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { FlightModel } from './physics.js';

const LIME = 0xc6f36b;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function randomGenerator(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function heightAt(x, z) {
  const distance = Math.hypot(x, z);
  const runwayCorridor = Math.abs(x) < 10 && z > -67 && z < 20;
  const flat = runwayCorridor ? 0 : THREE.MathUtils.smoothstep(distance, 14, 48);
  return (Math.sin(x * 0.105) + Math.cos(z * 0.09) + Math.sin((x + z) * 0.045)) * 1.15 * flat;
}

function makeTextTexture(text, { width = 512, height = 512, background = 'transparent', color = '#d9f99d', font = '700 110px Arial', subtext = '' } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (background !== 'transparent') {
    context.fillStyle = background;
    context.fillRect(0, 0, width, height);
  }
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillStyle = color;
  context.font = font;
  context.fillText(text, width / 2, height / 2 - (subtext ? 25 : 0));
  if (subtext) {
    context.font = '600 24px Arial';
    context.letterSpacing = '5px';
    context.fillText(subtext, width / 2, height / 2 + 65);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function makeHelipadTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 512, 512);
  ctx.beginPath();
  ctx.arc(256, 256, 244, 0, Math.PI * 2);
  ctx.fillStyle = '#263b35';
  ctx.fill();
  ctx.lineWidth = 12;
  ctx.strokeStyle = '#c6f36b';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(256, 256, 205, 0, Math.PI * 2);
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(198,243,107,.45)';
  ctx.stroke();
  ctx.fillStyle = '#e7f2d8';
  ctx.font = '700 170px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('H', 256, 250);
  ctx.fillStyle = '#c6f36b';
  ctx.font = '600 22px Arial';
  ctx.fillText('A E R O L A B   /   0 1', 256, 405);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function cylinderBetween(start, end, radius, material, radialSegments = 8) {
  const direction = new THREE.Vector3().subVectors(end, start);
  const length = direction.length();
  const geometry = new THREE.CylinderGeometry(radius, radius, length, radialSegments);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.copy(start).add(end).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  mesh.castShadow = true;
  return mesh;
}

function addMesh(parent, geometry, material, position = [0, 0, 0]) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

/**
 * Merge static meshes in the root's local space. Dynamic groups (rotors,
 * clouds, the aircraft itself) are explicitly excluded and stay independent.
 */
function mergeStaticMeshes(root) {
  root.updateMatrixWorld(true);
  const rootInverse = root.matrixWorld.clone().invert();
  const groups = new Map();
  root.traverse((object) => {
    if (!object.isMesh || object.isInstancedMesh || Array.isArray(object.material) || object.material.isShaderMaterial) return;
    let ancestor = object;
    while (ancestor && ancestor !== root) {
      if (ancestor.userData.dynamic) return;
      ancestor = ancestor.parent;
    }
    const attributes = Object.keys(object.geometry.attributes).sort().join(',');
    const key = `${object.material.uuid}|${attributes}|${object.geometry.index ? 'indexed' : 'plain'}`;
    if (!groups.has(key)) groups.set(key, { material: object.material, objects: [], geometries: [] });
    const group = groups.get(key);
    const geometry = object.geometry.clone();
    geometry.applyMatrix4(new THREE.Matrix4().multiplyMatrices(rootInverse, object.matrixWorld));
    group.objects.push(object);
    group.geometries.push(geometry);
  });
  groups.forEach((group) => {
    if (group.objects.length < 2) return;
    const merged = mergeGeometries(group.geometries, false);
    if (!merged) return;
    group.objects.forEach((object) => object.removeFromParent());
    const mesh = new THREE.Mesh(merged, group.material);
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    root.add(mesh);
  });
}

function createSky(scene) {
  const skyMaterial = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color('#5f96b5') },
      horizonColor: { value: new THREE.Color('#c2d9d8') },
      bottomColor: { value: new THREE.Color('#b4cdbd') },
    },
    vertexShader: `
      varying vec3 vWorldPosition;
      void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPosition.xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 horizonColor;
      uniform vec3 bottomColor;
      varying vec3 vWorldPosition;
      void main() {
        float h = normalize(vWorldPosition).y;
        float upper = smoothstep(-0.08, 0.32, h);
        float lower = smoothstep(-0.32, 0.02, h);
        vec3 color = mix(bottomColor, horizonColor, lower);
        color = mix(color, topColor, upper);
        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(190, 32, 16), skyMaterial);
  scene.add(sky);

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(255,250,211,1)');
  gradient.addColorStop(0.18, 'rgba(255,244,185,.95)');
  gradient.addColorStop(0.45, 'rgba(255,235,170,.25)');
  gradient.addColorStop(1, 'rgba(255,235,170,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  const sunTexture = new THREE.CanvasTexture(canvas);
  const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: sunTexture, transparent: true, depthWrite: false }));
  sun.position.set(-48, 38, -78);
  sun.scale.set(18, 18, 1);
  scene.add(sun);
}

function createGround(scene) {
  const geometry = new THREE.PlaneGeometry(220, 220, 72, 72);
  geometry.rotateX(-Math.PI / 2);
  const positions = geometry.attributes.position;
  const colors = [];
  const random = randomGenerator(42);
  const color = new THREE.Color();
  for (let i = 0; i < positions.count; i += 1) {
    const x = positions.getX(i);
    const z = positions.getZ(i);
    const y = heightAt(x, z);
    positions.setY(i, y);
    const variation = random() * 0.08 + y * 0.012;
    color.setHSL(0.255 + variation * 0.12, 0.22 + variation * 0.5, 0.36 + variation * 0.25, THREE.SRGBColorSpace);
    colors.push(color.r, color.g, color.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const ground = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }));
  ground.receiveShadow = true;
  scene.add(ground);

  const grid = new THREE.GridHelper(28, 28, 0xb5c99c, 0xb5c99c);
  grid.position.y = 0.025;
  grid.material.transparent = true;
  grid.material.opacity = 0.055;
  scene.add(grid);

  const runway = addMesh(scene, new THREE.PlaneGeometry(10, 52), new THREE.MeshStandardMaterial({ color: 0x354b46, roughness: 0.96 }), [0, 0.055, -30]);
  runway.rotation.x = -Math.PI / 2;
  runway.receiveShadow = true;

  const markingMaterial = new THREE.MeshBasicMaterial({ color: 0xd8e2c8 });
  for (let z = -49; z <= -9; z += 4.5) {
    const stripe = addMesh(scene, new THREE.PlaneGeometry(0.22, 2.2), markingMaterial, [0, 0.075, z]);
    stripe.rotation.x = -Math.PI / 2;
  }
  for (const z of [-51, -7]) {
    for (let x = -3.6; x <= 3.6; x += 1.2) {
      const stripe = addMesh(scene, new THREE.PlaneGeometry(0.55, 2.4), markingMaterial, [x, 0.078, z]);
      stripe.rotation.x = -Math.PI / 2;
    }
  }
  const runwayNumber = addMesh(scene, new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({ map: makeTextTexture('27', { width: 256, height: 256, color: '#e2e8d5', font: '700 150px Arial' }), transparent: true }), [0, 0.08, -45]);
  runwayNumber.rotation.x = -Math.PI / 2;

  const pad = addMesh(scene, new THREE.PlaneGeometry(5.2, 5.2), new THREE.MeshStandardMaterial({ map: makeHelipadTexture(), transparent: true, roughness: 0.85 }), [0, 0.09, 0]);
  pad.rotation.x = -Math.PI / 2;
  const padRing = addMesh(scene, new THREE.TorusGeometry(2.48, 0.035, 8, 64), new THREE.MeshBasicMaterial({ color: LIME }), [0, 0.12, 0]);
  padRing.rotation.x = Math.PI / 2;

  const lightMaterial = new THREE.MeshStandardMaterial({ color: LIME, emissive: LIME, emissiveIntensity: 1.4 });
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2;
    addMesh(scene, new THREE.SphereGeometry(0.055, 8, 8), lightMaterial, [Math.cos(angle) * 2.85, 0.14, Math.sin(angle) * 2.85]);
  }

  const wash = addMesh(scene, new THREE.RingGeometry(1.4, 1.46, 64), new THREE.MeshBasicMaterial({ color: LIME, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false }), [0, 0.13, 0]);
  wash.rotation.x = -Math.PI / 2;
  return { wash };
}
function createTrees(scene) {
  const random = randomGenerator(7);
  const count = 145;
  const trunkGeometry = new THREE.CylinderGeometry(0.11, 0.17, 1.5, 5);
  const foliageGeometry = new THREE.ConeGeometry(1.05, 3.1, 7);
  const topGeometry = new THREE.ConeGeometry(0.78, 2.3, 7);
  const trunkMaterial = new THREE.MeshStandardMaterial({ color: 0x5b5138, roughness: 1 });
  const foliageMaterial = new THREE.MeshStandardMaterial({ color: 0x476b4c, roughness: 1, flatShading: true });
  const topMaterial = new THREE.MeshStandardMaterial({ color: 0x5d8055, roughness: 1, flatShading: true });
  const trunks = new THREE.InstancedMesh(trunkGeometry, trunkMaterial, count);
  const foliage = new THREE.InstancedMesh(foliageGeometry, foliageMaterial, count);
  const tops = new THREE.InstancedMesh(topGeometry, topMaterial, count);
  const dummy = new THREE.Object3D();
  let placed = 0;
  let attempts = 0;
  while (placed < count && attempts < count * 20) {
    attempts += 1;
    const angle = random() * Math.PI * 2;
    const radius = 22 + random() * 65;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    if (Math.abs(x) < 9 && z < 15 && z > -65) continue;
    const scale = 0.5 + random() * 0.9;
    const y = heightAt(x, z);
    dummy.position.set(x, y + 0.75 * scale, z);
    dummy.scale.set(scale, scale, scale);
    dummy.rotation.y = random() * Math.PI;
    dummy.updateMatrix();
    trunks.setMatrixAt(placed, dummy.matrix);
    dummy.position.y = y + 2.25 * scale;
    dummy.updateMatrix();
    foliage.setMatrixAt(placed, dummy.matrix);
    dummy.position.y = y + 3.45 * scale;
    dummy.scale.set(scale * 0.85, scale * 0.85, scale * 0.85);
    dummy.updateMatrix();
    tops.setMatrixAt(placed, dummy.matrix);
    placed += 1;
  }
  trunks.count = placed;
  foliage.count = placed;
  tops.count = placed;
  for (const mesh of [trunks, foliage, tops]) {
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    mesh.instanceMatrix.needsUpdate = true;
    scene.add(mesh);
  }
}
function createMountains(scene) {
  const random = randomGenerator(19);
  const colors = [0x718b78, 0x78917e, 0x658374, 0x829589];
  const materials = colors.map((color) => new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true }));
  for (let i = 0; i < 17; i += 1) {
    const angle = (i / 17) * Math.PI * 2 + random() * 0.18;
    const radius = 120 + random() * 30;
    const height = 8 + random() * 14;
    const mountain = addMesh(
      scene,
      new THREE.ConeGeometry(15 + random() * 12, height, 6 + Math.floor(random() * 3)),
      materials[i % materials.length],
      [Math.cos(angle) * radius, height / 2 - 3, Math.sin(angle) * radius],
    );
    mountain.rotation.y = random() * Math.PI;
    mountain.castShadow = false;
  }
}

function createClouds(scene) {
  const random = randomGenerator(88);
  const clouds = [];
  const material = new THREE.MeshBasicMaterial({ color: 0xf4f3e7, transparent: true, opacity: 0.78, depthWrite: false, fog: false });
  const geometry = new THREE.SphereGeometry(1, 12, 8);
  for (let i = 0; i < 7; i += 1) {
    const group = new THREE.Group();
    const pieces = 4 + Math.floor(random() * 3);
    for (let j = 0; j < pieces; j += 1) {
      const puff = new THREE.Mesh(geometry, material);
      puff.position.set((j - pieces / 2) * 1.5 + random(), random() * 1.2, random() * 1.8);
      const scale = 1.3 + random() * 1.7;
      puff.scale.set(scale * 1.35, scale * 0.65, scale);
      group.add(puff);
    }
    group.position.set(-35 + random() * 70, 9 + random() * 7, -55 + random() * 25);
    group.scale.setScalar(0.35 + random() * 0.25);
    mergeStaticMeshes(group);
    group.userData.dynamic = true;
    scene.add(group);
    clouds.push(group);
  }
  return clouds;
}

function createDrone(scene) {
  const drone = new THREE.Group();
  drone.rotation.order = 'YXZ';
  const bodyMaterial = new THREE.MeshStandardMaterial({ color: 0x17231f, metalness: 0.62, roughness: 0.28 });
  const darkMaterial = new THREE.MeshStandardMaterial({ color: 0x0d1513, metalness: 0.5, roughness: 0.35 });
  const metalMaterial = new THREE.MeshStandardMaterial({ color: 0x71817a, metalness: 0.75, roughness: 0.25 });
  const accentMaterial = new THREE.MeshStandardMaterial({ color: LIME, emissive: 0x344d13, emissiveIntensity: 0.35, metalness: 0.25, roughness: 0.35 });
  const lensMaterial = new THREE.MeshStandardMaterial({ color: 0x9ce8df, emissive: 0x3b9f9a, emissiveIntensity: 0.7, metalness: 0.4, roughness: 0.2 });
  const ringMaterial = new THREE.MeshStandardMaterial({ color: 0x9aaba0, metalness: 0.5, roughness: 0.4, transparent: true, opacity: 0.65 });

  addMesh(drone, new RoundedBoxGeometry(1.18, 0.43, 0.82, 4, 0.15), bodyMaterial, [0, 0, 0]);
  addMesh(drone, new RoundedBoxGeometry(0.72, 0.13, 0.54, 3, 0.06), accentMaterial, [0, 0.25, 0.03]);
  addMesh(drone, new RoundedBoxGeometry(0.36, 0.08, 0.18, 2, 0.025), darkMaterial, [0, 0.34, 0.06]);

  const motorPositions = [
    [-0.88, 0.03, -0.66],
    [0.88, 0.03, -0.66],
    [-0.88, 0.03, 0.66],
    [0.88, 0.03, 0.66],
  ];
  const rotors = [];
  const discs = [];
  motorPositions.forEach(([x, y, z], index) => {
    const start = new THREE.Vector3(x * 0.42, -0.02, z * 0.42);
    const end = new THREE.Vector3(x, y, z);
    drone.add(cylinderBetween(start, end, 0.075, bodyMaterial));
    addMesh(drone, new THREE.CylinderGeometry(0.14, 0.17, 0.2, 12), metalMaterial, [x, y + 0.09, z]);
    addMesh(drone, new THREE.CylinderGeometry(0.09, 0.09, 0.07, 12), accentMaterial, [x, y + 0.22, z]);

    const ring = addMesh(drone, new THREE.TorusGeometry(0.51, 0.018, 6, 40), ringMaterial, [x, y + 0.23, z]);
    ring.rotation.x = Math.PI / 2;
    ring.castShadow = false;

    const rotor = new THREE.Group();
    rotor.position.set(x, y + 0.25, z);
    const bladeMaterial = new THREE.MeshStandardMaterial({ color: index % 2 ? 0x33473e : 0x263a32, metalness: 0.3, roughness: 0.45 });
    addMesh(rotor, new THREE.BoxGeometry(1.0, 0.022, 0.085), bladeMaterial);
    const crossBlade = addMesh(rotor, new THREE.BoxGeometry(0.085, 0.022, 1.0), bladeMaterial);
    crossBlade.rotation.y = Math.PI / 2;
    addMesh(rotor, new THREE.BoxGeometry(0.18, 0.028, 0.09), accentMaterial, [0.42, 0, 0]);
    drone.add(rotor);
    rotors.push(rotor);

    const disc = addMesh(drone, new THREE.CircleGeometry(0.5, 32), new THREE.MeshBasicMaterial({ color: 0xd8e7d5, transparent: true, opacity: 0.075, side: THREE.DoubleSide, depthWrite: false }), [x, y + 0.255, z]);
    disc.rotation.x = -Math.PI / 2;
    disc.castShadow = false;
    discs.push(disc);
  });

  // Landing gear and a small stabilised camera gimbal.
  for (const x of [-0.43, 0.43]) {
    drone.add(cylinderBetween(new THREE.Vector3(x, -0.18, -0.28), new THREE.Vector3(x, -0.52, -0.28), 0.035, metalMaterial));
    drone.add(cylinderBetween(new THREE.Vector3(x, -0.18, 0.28), new THREE.Vector3(x, -0.52, 0.28), 0.035, metalMaterial));
    drone.add(cylinderBetween(new THREE.Vector3(x, -0.53, -0.58), new THREE.Vector3(x, -0.53, 0.58), 0.045, darkMaterial));
  }
  addMesh(drone, new THREE.SphereGeometry(0.19, 16, 12), darkMaterial, [0, -0.19, -0.43]);
  const lens = addMesh(drone, new THREE.CylinderGeometry(0.105, 0.105, 0.12, 16), lensMaterial, [0, -0.2, -0.59]);
  lens.rotation.x = Math.PI / 2;
  addMesh(drone, new THREE.SphereGeometry(0.045, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff6b5f }), [-0.48, 0.02, 0.44]);
  addMesh(drone, new THREE.SphereGeometry(0.045, 8, 8), new THREE.MeshBasicMaterial({ color: 0x8cff9b }), [0.48, 0.02, 0.44]);

  rotors.forEach((rotor) => mergeStaticMeshes(rotor));
  rotors.forEach((rotor) => { rotor.userData.dynamic = true; });
  discs.forEach((disc) => { disc.userData.dynamic = true; });
  mergeStaticMeshes(drone);
  drone.userData.dynamic = true;
  drone.scale.setScalar(1.12);
  drone.traverse((object) => {
    if (object.isMesh) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });
  scene.add(drone);
  return { drone, rotors, discs };
}

export class FlightScene {
  constructor(container, { onTelemetry = () => {}, onReady = () => {} } = {}) {
    this.container = container;
    this.onTelemetry = onTelemetry;
    this.onReady = onReady;
    this.model = new FlightModel({ altitude: 2 });
    this.input = { forward: 0, side: 0, vertical: 0, yaw: 0 };
    this.wind = { ...this.model.wind };
    this.paused = false;
    this.cameraMode = 'chase';
    this.cameraTouched = false;
    this.cameraYaw = 0.66;
    this.cameraPitch = 0.2;
    this.cameraDistance = 13.8;
    this.cameraTarget = new THREE.Vector3(0, 2.75, 0);
    this.lastTelemetry = 0;
    this.lastFrame = performance.now();
    this.physicsLast = performance.now();
    this.destroyed = false;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(0xc4d9d4, 55, 175);
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 400);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.domElement.setAttribute('aria-label', 'Интерактивная 3D-сцена с дроном');
    this.renderer.domElement.setAttribute('role', 'img');
    this.container.appendChild(this.renderer.domElement);

    createSky(this.scene);
    const hemisphere = new THREE.HemisphereLight(0xe9f5f1, 0x52634a, 1.5);
    this.scene.add(hemisphere);
    const sun = new THREE.DirectionalLight(0xfff1d2, 2.4);
    sun.position.set(-18, 28, 16);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -25;
    sun.shadow.camera.right = 25;
    sun.shadow.camera.top = 25;
    sun.shadow.camera.bottom = -25;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 90;
    sun.shadow.bias = -0.0004;
    this.scene.add(sun);
    const fill = new THREE.DirectionalLight(0xb9d9d2, 0.45);
    fill.position.set(20, 10, -20);
    this.scene.add(fill);

    const groundParts = createGround(this.scene);
    this.wash = groundParts.wash;
    this.wash.userData.dynamic = true;
    createTrees(this.scene);
    createMountains(this.scene);
    this.clouds = createClouds(this.scene);
    const droneParts = createDrone(this.scene);
    mergeStaticMeshes(this.scene);
    this.drone = droneParts.drone;
    this.drone.position.set(0, this.model.altitude + 0.75, 0);
    this.rotors = droneParts.rotors;
    this.discs = droneParts.discs;

    this.bindCameraControls();
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.container);
    this.resize();
    this.updateCamera(1, true);
    this.onReady();
    this.animate = this.animate.bind(this);
    requestAnimationFrame(this.animate);
    this.physicsTimer = setInterval(() => this.stepPhysics(), 16);
  }

  stepPhysics() {
    if (this.destroyed) return;
    const now = performance.now();
    if (this.paused || document.hidden) {
      this.physicsLast = now;
      return;
    }
    const elapsed = Math.min((now - this.physicsLast) / 1000, 0.5);
    this.physicsLast = now;
    let remaining = elapsed;
    while (remaining > 0.0001) {
      const step = Math.min(remaining, 1 / 60);
      this.model.update(step, this.input, this.wind);
      remaining -= step;
    }
    if (now - this.lastTelemetry > 90) {
      this.lastTelemetry = now;
      this.onTelemetry(this.model.getTelemetry());
    }
  }

  bindCameraControls() {
    const canvas = this.renderer.domElement;
    let dragging = false;
    let previousX = 0;
    let previousY = 0;
    canvas.addEventListener('pointerdown', (event) => {
      this.cameraTouched = true;
      dragging = true;
      previousX = event.clientX;
      previousY = event.clientY;
      canvas.setPointerCapture(event.pointerId);
      canvas.classList.add('is-dragging');
    });
    canvas.addEventListener('pointermove', (event) => {
      if (!dragging) return;
      const dx = event.clientX - previousX;
      const dy = event.clientY - previousY;
      previousX = event.clientX;
      previousY = event.clientY;
      this.cameraYaw -= dx * 0.006;
      this.cameraPitch = clamp(this.cameraPitch + dy * 0.004, 0.12, 0.95);
    });
    const stopDragging = () => {
      dragging = false;
      canvas.classList.remove('is-dragging');
    };
    canvas.addEventListener('pointerup', stopDragging);
    canvas.addEventListener('pointercancel', stopDragging);
    canvas.addEventListener('wheel', (event) => {
      this.cameraTouched = true;
      event.preventDefault();
      this.cameraDistance = clamp(this.cameraDistance + event.deltaY * 0.012, 6.5, 25);
    }, { passive: false });
  }

  setInput(nextInput) {
    this.input = { ...this.input, ...nextInput };
    const active = Object.values(this.input).some((value) => Math.abs(value) > 0.01);
    if (active && !this.model.tracking) this.physicsLast = performance.now();
    if (active) this.model.startTracking();
  }

  setWind(wind) {
    this.wind = { x: Number(wind.x) || 0, z: Number(wind.z) || 0 };
    this.model.setWind(this.wind.x, this.wind.z);
  }

  setMass(mass) {
    this.model.setMass(mass);
  }

  setPaused(paused) {
    this.paused = paused;
    this.lastFrame = performance.now();
    this.physicsLast = performance.now();
  }

  reset({ altitude = 0, wind = this.wind } = {}) {
    this.model.reset({ altitude });
    this.setWind(wind);
    this.input = { forward: 0, side: 0, vertical: 0, yaw: 0 };
    this.physicsLast = performance.now();
    this.drone.position.set(0, altitude + 0.75, 0);
    this.cameraTarget.set(0, altitude + 0.75, 0);
    this.updateCamera(1, true);
  }

  cycleCamera() {
    this.cameraTouched = true;
    const modes = ['chase', 'side', 'top'];
    this.cameraMode = modes[(modes.indexOf(this.cameraMode) + 1) % modes.length];
    if (this.cameraMode === 'chase') {
      this.cameraYaw = 0.66;
      this.cameraPitch = 0.2;
      this.cameraDistance = 13.8;
    } else if (this.cameraMode === 'side') {
      this.cameraYaw = Math.PI / 2;
      this.cameraPitch = 0.22;
      this.cameraDistance = 12.5;
    } else {
      this.cameraYaw = 0.01;
      this.cameraPitch = 1.15;
      this.cameraDistance = 15;
    }
    return this.cameraMode;
  }

  resize() {
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    const portrait = this.camera.aspect < 0.8;
    this.camera.fov = portrait ? 44 : 42;
    if (this.cameraMode === 'chase' && !this.cameraTouched) this.cameraDistance = portrait ? 17 : 13.8;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  updateCamera(dt, immediate = false) {
    const target = this.drone.position.clone().add(new THREE.Vector3(0, 0.15, 0));
    const ease = immediate ? 1 : 1 - Math.exp(-4.5 * dt);
    this.cameraTarget.lerp(target, ease);
    const horizontalDistance = Math.cos(this.cameraPitch) * this.cameraDistance;
    const desired = new THREE.Vector3(
      this.cameraTarget.x + Math.sin(this.cameraYaw) * horizontalDistance,
      this.cameraTarget.y + Math.sin(this.cameraPitch) * this.cameraDistance,
      this.cameraTarget.z + Math.cos(this.cameraYaw) * horizontalDistance,
    );
    this.camera.position.lerp(desired, ease);
    this.camera.lookAt(this.cameraTarget);
  }

  animate(now) {
    if (this.destroyed) return;
    requestAnimationFrame(this.animate);
    const dt = Math.min((now - this.lastFrame) / 1000, 0.1);
    this.lastFrame = now;
    if (!this.paused) {
      const telemetry = this.model.getTelemetry();
      const bob = telemetry.altitude > 0.1 ? Math.sin(now * 0.0022) * 0.035 : 0;
      this.drone.position.set(telemetry.position.x, telemetry.altitude + 0.75 + bob, telemetry.position.z);
      this.drone.rotation.y = telemetry.yaw;
      this.drone.rotation.x = telemetry.pitch;
      this.drone.rotation.z = telemetry.roll;
      const rotorSpeed = 3 + telemetry.throttle * 46 + telemetry.speed * 4;
      this.rotors.forEach((rotor, index) => {
        rotor.rotation.y += dt * rotorSpeed * (index % 2 ? -1 : 1);
      });
      this.discs.forEach((disc) => {
        disc.material.opacity = 0.035 + telemetry.throttle * 0.075;
      });
      this.wash.position.set(telemetry.position.x, 0.13, telemetry.position.z);
      this.wash.material.opacity = clamp(0.24 - telemetry.altitude * 0.035, 0.025, 0.22);
      this.wash.scale.setScalar(1 + telemetry.altitude * 0.08);
      this.clouds.forEach((cloud, index) => {
        cloud.position.x += dt * (0.12 + index * 0.015) + this.wind.x * dt * 0.3;
        if (cloud.position.x > 85) cloud.position.x = -85;
      });
      this.updateCamera(dt);
    }
    this.renderer.render(this.scene, this.camera);
  }

  destroy() {
    this.destroyed = true;
    clearInterval(this.physicsTimer);
    this.resizeObserver?.disconnect();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
