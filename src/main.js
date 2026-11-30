import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import './style.css';

const mount = document.querySelector('#scene');
const scene = new THREE.Scene();
scene.background = new THREE.Color('#e9decc');
scene.fog = new THREE.Fog('#e9decc', 11, 24);

const camera = new THREE.PerspectiveCamera(33, 1, 0.1, 60);
camera.position.set(0.25, 3.15, 11.8);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;
mount.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0.55, 2.22, 0);
controls.enablePan = false;
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 8.5;
controls.maxDistance = 15;
controls.minPolarAngle = Math.PI * 0.32;
controls.maxPolarAngle = Math.PI * 0.62;
controls.minAzimuthAngle = -0.75;
controls.maxAzimuthAngle = 0.75;
controls.autoRotate = true;
controls.autoRotateSpeed = 0.42;

scene.add(new THREE.HemisphereLight('#fff8eb', '#8e7255', 2.2));

const keyLight = new THREE.DirectionalLight('#fff2d9', 4.1);
keyLight.position.set(-4, 8, 6);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.left = -6;
keyLight.shadow.camera.right = 6;
keyLight.shadow.camera.top = 8;
keyLight.shadow.camera.bottom = -3;
keyLight.shadow.bias = -0.00015;
scene.add(keyLight);

const rimLight = new THREE.PointLight('#f1c985', 42, 16, 2);
rimLight.position.set(4, 4.3, -2.4);
scene.add(rimLight);

const fillLight = new THREE.PointLight('#fff8ed', 18, 12, 2);
fillLight.position.set(2, 5, 6);
scene.add(fillLight);

const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(200, 200),
  new THREE.MeshStandardMaterial({ color: '#cbb18a', roughness: 0.95 }),
);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -0.045;
floor.receiveShadow = true;
scene.add(floor);

const pedestal = new THREE.Mesh(
  new THREE.CylinderGeometry(1.48, 1.62, 0.16, 96),
  new THREE.MeshStandardMaterial({
    color: '#c2a77e',
    roughness: 0.48,
    metalness: 0.1,
  }),
);
pedestal.position.set(0.55, 0.04, 0);
pedestal.castShadow = true;
pedestal.receiveShadow = true;
scene.add(pedestal);

const figure = new THREE.Group();
figure.position.x = 0.55;
scene.add(figure);

const skin = new THREE.MeshPhysicalMaterial({
  color: '#dcae8c',
  roughness: 0.54,
  sheen: 0.12,
  sheenColor: '#f2c8a9',
});
const satin = new THREE.MeshPhysicalMaterial({
  color: '#f6eddf',
  roughness: 0.36,
  metalness: 0.02,
  sheen: 0.8,
  sheenColor: '#fff8ec',
  side: THREE.DoubleSide,
});
const gold = new THREE.MeshStandardMaterial({
  color: '#c69a50',
  metalness: 0.68,
  roughness: 0.28,
});
const hair = new THREE.MeshStandardMaterial({
  color: '#38261f',
  roughness: 0.4,
});
const dark = new THREE.MeshStandardMaterial({ color: '#38241e', roughness: 0.7 });
const iris = new THREE.MeshStandardMaterial({ color: '#76513d', roughness: 0.4 });
const eyeGlint = new THREE.MeshBasicMaterial({ color: '#fff8e9' });
const lips = new THREE.MeshStandardMaterial({ color: '#a65e57', roughness: 0.48 });
const teeth = new THREE.MeshStandardMaterial({ color: '#fff1df', roughness: 0.36 });

function addMesh(geometry, material, parent = figure, castShadow = true) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function ellipsoid(parent, material, position, scale, segments = 32) {
  const mesh = addMesh(new THREE.SphereGeometry(1, segments, Math.max(16, segments / 2)), material, parent);
  mesh.position.set(...position);
  mesh.scale.set(...scale);
  return mesh;
}

function makeTube(points, radius, material, parent = figure, segments = 48) {
  const curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)));
  return addMesh(new THREE.TubeGeometry(curve, segments, radius, 6, false), material, parent);
}

function makeVariableTube(points, radii, material, parent = figure, segments = 48, sides = 16) {
  const curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)));
  const frames = curve.computeFrenetFrames(segments, false);
  const positions = [];
  const indices = [];

  for (let section = 0; section <= segments; section += 1) {
    const t = section / segments;
    const radiusPosition = t * (radii.length - 1);
    const radiusIndex = Math.min(Math.floor(radiusPosition), radii.length - 2);
    const radiusMix = radiusPosition - radiusIndex;
    const radius = THREE.MathUtils.lerp(radii[radiusIndex], radii[radiusIndex + 1], radiusMix);
    const center = curve.getPointAt(t);

    for (let side = 0; side <= sides; side += 1) {
      const angle = (side / sides) * Math.PI * 2;
      const normal = frames.normals[section]
        .clone()
        .multiplyScalar(Math.cos(angle))
        .addScaledVector(frames.binormals[section], Math.sin(angle));
      positions.push(
        center.x + normal.x * radius,
        center.y + normal.y * radius,
        center.z + normal.z * radius,
      );
    }
  }

  for (let section = 0; section < segments; section += 1) {
    for (let side = 0; side < sides; side += 1) {
      const a = section * (sides + 1) + side;
      const b = a + sides + 1;
      indices.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return addMesh(geometry, material, parent);
}

function lathe(points, material, position = [0, 0, 0]) {
  const geometry = new THREE.LatheGeometry(
    points.map(([radius, y]) => new THREE.Vector2(radius, y)),
    64,
  );
  const mesh = addMesh(geometry, material);
  mesh.position.set(...position);
  return mesh;
}

function createSkirt() {
  const around = 192;
  const rows = 90;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let row = 0; row <= rows; row += 1) {
    const t = row / rows;
    const y = 2.18 - 2.06 * t;
    for (let column = 0; column <= around; column += 1) {
      const angle = (column / around) * Math.PI * 2;
      const pleat =
        0.075 * Math.sin(angle * 19 + t * 7) +
        0.03 * Math.sin(angle * 31 - t * 5) +
        0.018 * Math.cos(angle * 11 + t * 13);
      const flare = 0.38 + 2.02 * Math.pow(t, 1.08) + pleat * Math.sin(t * Math.PI * 0.82);
      const train =
        (Math.max(0, Math.cos(angle)) * 0.82 + Math.max(0, -Math.sin(angle)) * 0.28) *
        Math.pow(t, 4);
      const radius = flare + train;
      const x = Math.cos(angle) * radius * 1.08;
      const z = Math.sin(angle) * radius * 0.59;
      const hemWave = t > 0.92 ? 0.035 * Math.sin(angle * 13) * ((t - 0.92) / 0.08) : 0;
      positions.push(x, y - hemWave, z);
      uvs.push(column / around, t);
    }
  }

  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < around; column += 1) {
      const a = row * (around + 1) + column;
      const b = a + around + 1;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  addMesh(geometry, satin);

  for (let seam = 0; seam < 24; seam += 1) {
    const angle = (seam / 24) * Math.PI * 2;
    const points = [];
    for (let step = 0; step <= 36; step += 1) {
      const t = step / 36;
      const y = 2.17 - 2.0 * t;
      const pleat = 0.075 * Math.sin(angle * 19 + t * 7) + 0.03 * Math.sin(angle * 31 - t * 5);
      const radius = 0.38 + 2.02 * Math.pow(t, 1.08) + pleat * Math.sin(t * Math.PI * 0.82);
      const train =
        (Math.max(0, Math.cos(angle)) * 0.82 + Math.max(0, -Math.sin(angle)) * 0.28) *
        Math.pow(t, 4);
      const r = radius + train + 0.012;
      points.push([Math.cos(angle) * r * 1.08, y, Math.sin(angle) * r * 0.59]);
    }
    const accent = seam % 6 === 0;
    makeTube(points, accent ? 0.004 : 0.003, accent ? gold : satin, figure, 56);
  }

  const hem = [];
  for (let step = 0; step <= 144; step += 1) {
    const angle = (step / 144) * Math.PI * 2;
    const t = 1;
    const radius =
      0.38 +
      2.02 +
      Math.max(0, Math.cos(angle)) * 0.82 +
      Math.max(0, -Math.sin(angle)) * 0.28;
    const y = 0.12 - 0.035 * Math.sin(angle * 13);
    hem.push([Math.cos(angle) * radius * 1.08, y, Math.sin(angle) * radius * 0.59]);
  }
  makeTube(hem, 0.012, satin, figure, 180);
}

function createBodice() {
  lathe(
    [
      [0.24, 2.02],
      [0.31, 2.14],
      [0.33, 2.38],
      [0.42, 2.65],
      [0.4, 2.82],
      [0.32, 3.02],
      [0.2, 3.09],
      [0, 3.1],
    ],
    skin,
  );

  const bodice = lathe(
    [
      [0.28, 2.08],
      [0.33, 2.16],
      [0.34, 2.42],
      [0.41, 2.69],
      [0.4, 2.82],
      [0.34, 2.97],
      [0.3, 3.04],
    ],
    satin,
  );
  bodice.material = satin;

  for (let row = 0; row < 21; row += 1) {
    const y = 2.15 + row * 0.041;
    const radiusProfile = [
      [2.15, 0.33],
      [2.42, 0.34],
      [2.69, 0.41],
      [2.82, 0.4],
      [2.97, 0.34],
    ];
    let profileIndex = radiusProfile.findIndex(([profileY]) => profileY >= y);
    profileIndex = Math.max(1, profileIndex);
    const [lowerY, lowerRadius] = radiusProfile[profileIndex - 1];
    const [upperY, upperRadius] = radiusProfile[profileIndex];
    const radius = THREE.MathUtils.lerp(lowerRadius, upperRadius, (y - lowerY) / (upperY - lowerY));
    const points = [];
    for (let step = 0; step <= 56; step += 1) {
      const angle = (step / 56) * Math.PI * 2;
      const wave = 0.012 * Math.sin(angle * 7 + row * 0.45);
      points.push([
        Math.cos(angle) * (radius + wave),
        y + 0.008 * Math.sin(angle * 5 + row * 0.38),
        Math.sin(angle) * (radius + wave),
      ]);
    }
    makeTube(points, row % 4 === 0 ? 0.006 : 0.0035, gold, figure, 72);
  }

  for (const side of [-1, 1]) {
    makeTube(
      [
        [side * 0.34, 2.21, 0],
        [side * 0.36, 2.45, 0],
        [side * 0.41, 2.67, 0],
        [side * 0.37, 2.89, 0],
        [side * 0.31, 3.02, 0],
      ],
      0.005,
      gold,
      figure,
      48,
    );
  }
}

function createShouldersAndArms() {
  ellipsoid(figure, skin, [0, 3.02, 0], [0.44, 0.13, 0.2]);

  for (const side of [-1, 1]) {
    const shoulder = [side * 0.43, 2.96, 0];
    const elbow = [side * 0.72, 2.49, 0.04];
    const wrist = side < 0 ? [-1.14, 2.35, 0.18] : [1.01, 2.2, 0.2];
    const hand = side < 0 ? [-1.29, 2.28, 0.24] : [1.17, 2.12, 0.25];
    makeVariableTube(
      [shoulder, elbow, wrist, hand],
      [0.115, 0.095, 0.058, 0.037],
      skin,
      figure,
      64,
      20,
    );
    for (let finger = 0; finger < 3; finger += 1) {
      const spread = (finger - 1) * 0.045;
      makeVariableTube(
        [
          [hand[0], hand[1] - 0.015, hand[2]],
          [hand[0] + side * spread, hand[1] - 0.09 + Math.abs(finger - 1) * 0.025, hand[2] + 0.015],
        ],
        [0.014, 0.008],
        skin,
        figure,
        14,
        8,
      );
    }
  }

  for (const side of [-1, 1]) {
    const drape = addMesh(new THREE.SphereGeometry(1, 28, 18), satin);
    drape.position.set(side * 0.4, 2.84, 0.015);
    drape.scale.set(0.17, 0.082, 0.15);
    drape.rotation.z = side * -0.24;
  }

  makeTube(
    [
      [-0.55, 2.86, 0.015],
      [-0.42, 2.81, 0.11],
      [-0.22, 2.82, 0.18],
      [0, 2.86, 0.2],
      [0.22, 2.82, 0.18],
      [0.42, 2.81, 0.11],
      [0.55, 2.86, 0.015],
    ],
    0.009,
    gold,
    figure,
    48,
  );
}

function createHeadAndHair() {
  // The head and facial details face toward the camera (+Z).
  const head = ellipsoid(figure, skin, [0, 3.64, 0.02], [0.255, 0.335, 0.24], 48);
  head.scale.x = 0.245;
  const headVertices = head.geometry.attributes.position;
  for (let vertex = 0; vertex < headVertices.count; vertex += 1) {
    const y = headVertices.getY(vertex);
    if (y < 0) {
      headVertices.setX(vertex, headVertices.getX(vertex) * (1 + y * 0.13));
    }
  }
  headVertices.needsUpdate = true;
  head.geometry.computeVertexNormals();

  const neck = addMesh(new THREE.CylinderGeometry(0.105, 0.12, 0.28, 24), skin);
  neck.position.set(0, 3.25, 0.01);

  ellipsoid(figure, hair, [0, 3.68, -0.055], [0.27, 0.34, 0.25], 40);
  ellipsoid(figure, hair, [0, 3.87, 0.015], [0.265, 0.18, 0.235], 40);

  // Fine, overlapping fringe follows the hairline instead of forming separate locks.
  for (let section = 0; section < 7; section += 1) {
    const x = -0.18 + section * 0.06;
    const side = x / 0.255;
    const topY = 3.88 - Math.abs(side) * 0.05;
    const endY = 3.775 + 0.018 * Math.cos(section * 0.75);
    makeVariableTube(
      [
        [x * 0.82, topY, 0.17],
        [x, topY - 0.045, 0.215],
        [x * 1.04, endY, 0.205],
      ],
      [0.016, 0.014, 0.004],
      hair,
      figure,
      16,
      8,
    );
  }
  for (const side of [-1, 1]) {
    makeVariableTube(
      [
        [side * 0.21, 3.74, 0.13],
        [side * 0.23, 3.58, 0.16],
        [side * 0.19, 3.42, 0.12],
      ],
      [0.035, 0.03, 0.012],
      hair,
      figure,
      24,
      10,
    );
  }

  // A low braided ponytail gives the silhouette a little movement.
  for (let braid = 0; braid < 9; braid += 1) {
    const y = 3.58 - braid * 0.105;
    const x = -0.22 - 0.08 * Math.sin(braid * 0.5);
    const bead = ellipsoid(figure, hair, [x, y, -0.06], [0.052, 0.08, 0.06], 24);
    bead.rotation.z = -0.28;
  }

  for (const side of [-1, 1]) {
    ellipsoid(figure, skin, [side * 0.238, 3.62, 0.005], [0.038, 0.06, 0.035], 20);
    ellipsoid(figure, skin, [side * 0.25, 3.62, 0.025], [0.018, 0.034, 0.02], 16);
    ellipsoid(figure, dark, [side * 0.092, 3.665, 0.239], [0.027, 0.021, 0.012], 24);
    ellipsoid(figure, iris, [side * 0.092, 3.665, 0.25], [0.012, 0.015, 0.006], 16);
    ellipsoid(figure, eyeGlint, [side * 0.087, 3.672, 0.255], [0.003, 0.0035, 0.002], 12);
    makeTube(
      [
        [side * 0.058, 3.688, 0.236],
        [side * 0.092, 3.707, 0.24],
        [side * 0.127, 3.689, 0.232],
      ],
      0.008,
      hair,
      figure,
      12,
    );
    makeTube(
      [
        [side * 0.06, 3.712, 0.231],
        [side * 0.092, 3.723, 0.237],
        [side * 0.125, 3.709, 0.23],
      ],
      0.008,
      hair,
      figure,
      12,
    );
    ellipsoid(figure, gold, [side * 0.235, 3.59, 0.12], [0.019, 0.04, 0.016], 16);
  }

  makeVariableTube(
    [
      [0, 3.682, 0.238],
      [0, 3.62, 0.257],
      [0, 3.574, 0.27],
    ],
    [0.014, 0.012, 0.021],
    skin,
    figure,
    18,
    10,
  );
  ellipsoid(figure, skin, [0, 3.574, 0.27], [0.028, 0.018, 0.021], 20);
  ellipsoid(figure, teeth, [0, 3.537, 0.253], [0.036, 0.009, 0.004], 20);
  makeVariableTube(
    [
      [-0.058, 3.535, 0.239],
      [-0.025, 3.544, 0.251],
      [0, 3.536, 0.254],
      [0.025, 3.544, 0.251],
      [0.058, 3.535, 0.239],
    ],
    [0.002, 0.008, 0.004, 0.008, 0.002],
    lips,
    figure,
    28,
    8,
  );
  makeVariableTube(
    [
      [-0.046, 3.529, 0.242],
      [0, 3.516, 0.252],
      [0.046, 3.529, 0.242],
    ],
    [0.002, 0.008, 0.002],
    lips,
    figure,
    16,
    8,
  );

  makeTube(
    [
      [0, 3.06, 0.14],
      [0, 3.12, 0.19],
      [0, 3.17, 0.16],
    ],
    0.008,
    gold,
    figure,
    20,
  );
  ellipsoid(figure, gold, [0, 3.055, 0.15], [0.028, 0.035, 0.018], 16);
}

function createDetails() {
  for (let sparkle = 0; sparkle < 24; sparkle += 1) {
    const t = (sparkle * 0.61803398875) % 1;
    const angle = sparkle * 2.4;
    const y = 2.22 + t * 0.72;
    const r = y < 2.42 ? 0.34 : 0.4 - Math.max(0, y - 2.68) * 0.34;
    const bead = ellipsoid(
      figure,
      gold,
      [Math.cos(angle) * r * 1.015, y, Math.sin(angle) * r * 1.015],
      [0.014, 0.014, 0.014],
      12,
    );
    bead.castShadow = false;
  }

  for (const side of [-1, 1]) {
    const bracelet = addMesh(new THREE.TorusGeometry(0.061, 0.012, 8, 24), gold);
    bracelet.position.set(side * (side < 0 ? 1.12 : 0.99), side < 0 ? 2.35 : 2.2, 0.2);
    bracelet.rotation.x = Math.PI / 2;
  }
}

createSkirt();
createBodice();
createShouldersAndArms();
createHeadAndHair();
createDetails();

const motionButton = document.querySelector('#motion-toggle');
const motionLabel = document.querySelector('#motion-label');
motionButton.addEventListener('click', () => {
  controls.autoRotate = !controls.autoRotate;
  motionButton.setAttribute('aria-pressed', String(controls.autoRotate));
  motionLabel.textContent = controls.autoRotate ? 'MOTION ON' : 'MOTION OFF';
});

const resizeObserver = new ResizeObserver(() => {
  const width = mount.clientWidth;
  const height = mount.clientHeight;
  camera.aspect = width / height;
  camera.position.x = width < 760 ? 0.5 : 0.25;
  camera.position.z = width < 760 ? 13.2 : 11.8;
  camera.fov = width < 760 ? 36 : 33;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
});
resizeObserver.observe(mount);

const clock = new THREE.Clock();
function render() {
  const elapsed = clock.getElapsedTime();
  figure.position.y = Math.sin(elapsed * 0.72) * 0.012;
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(render);
}
render();
