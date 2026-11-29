import * as THREE from 'three';
import {
  ARENA_EDGE_LENGTH,
  ARENA_HALF_EDGE,
  CIRCLE_FAR_RADIUS,
  PLAYER_EYE_HEIGHT,
  type PeriodKind,
  type Vec2,
} from '../game/types';
import type { GameSnapshot } from '../game/session';
import { createAnimalMesh } from './animals';

export interface ProjectedAnchor {
  x: number;
  y: number;
}

export interface AllocentricAnchors {
  north: ProjectedAnchor;
  south: ProjectedAnchor;
  east: ProjectedAnchor;
  west: ProjectedAnchor;
}

export interface EgocentricAnchors {
  ahead: ProjectedAnchor;
  behind: ProjectedAnchor;
  right: ProjectedAnchor;
  left: ProjectedAnchor;
  close: ProjectedAnchor;
  far: ProjectedAnchor;
}

export interface GardenRenderer {
  render(snapshot: GameSnapshot, elapsedSec: number): void;
  screenToMapCoord(
    clientX: number,
    clientY: number,
    kind: 'AllocentricRetrieval' | 'EgocentricRetrieval',
  ): Vec2 | null;
  getAllocentricAnchors(): AllocentricAnchors;
  getEgocentricAnchors(): EgocentricAnchors;
  resize(): void;
  dispose(): void;
}

const DEG_TO_RAD = Math.PI / 180;

function createGrassTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#5c9340';
    ctx.fillRect(0, 0, size, size);
    let seed = 1337;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 2400; i += 1) {
      const x = rand() * size;
      const y = rand() * size;
      const shade = rand();
      ctx.fillStyle = shade < 0.33 ? '#518537' : shade < 0.66 ? '#69a248' : '#74ad52';
      ctx.fillRect(x, y, 2 + rand() * 3, 2 + rand() * 3);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(90, 90);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCrossMarker(color: number, size = 1.15, thickness = 0.22): THREE.Group {
  const group = new THREE.Group();
  const material = new THREE.MeshBasicMaterial({ color });
  const barA = new THREE.Mesh(new THREE.BoxGeometry(size, 0.08, thickness), material);
  const barB = new THREE.Mesh(new THREE.BoxGeometry(thickness, 0.08, size), material);
  barA.rotation.y = Math.PI / 4;
  barB.rotation.y = Math.PI / 4;
  group.add(barA, barB);
  return group;
}

function createFenceSide(length: number, color: number): THREE.Group {
  const group = new THREE.Group();
  const material = new THREE.MeshStandardMaterial({ color, roughness: 0.82 });
  const postCount = 11;
  const postGeo = new THREE.BoxGeometry(0.16, 1.35, 0.16);
  for (let i = 0; i < postCount; i += 1) {
    const t = -length / 2 + (i / (postCount - 1)) * length;
    const post = new THREE.Mesh(postGeo, material);
    post.position.set(t, 0.675, 0);
    group.add(post);
  }
  const railGeo = new THREE.BoxGeometry(length + 0.16, 0.11, 0.09);
  for (const railY of [0.42, 0.84, 1.2]) {
    const rail = new THREE.Mesh(railGeo, material);
    rail.position.set(0, railY, 0);
    group.add(rail);
  }
  return group;
}

function createTree(): THREE.Group {
  const group = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4426, roughness: 0.9 });
  const leafDark = new THREE.MeshStandardMaterial({ color: 0x2f6b33, roughness: 0.82 });
  const leafMid = new THREE.MeshStandardMaterial({ color: 0x3f843e, roughness: 0.8 });
  const leafLight = new THREE.MeshStandardMaterial({ color: 0x509946, roughness: 0.78 });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 2.2, 8), trunkMat);
  trunk.position.y = 1.1;
  group.add(trunk);

  const tier1 = new THREE.Mesh(new THREE.ConeGeometry(1.55, 2.1, 9), leafDark);
  tier1.position.y = 2.6;
  group.add(tier1);

  const tier2 = new THREE.Mesh(new THREE.ConeGeometry(1.2, 1.85, 9), leafMid);
  tier2.position.y = 3.7;
  group.add(tier2);

  const tier3 = new THREE.Mesh(new THREE.ConeGeometry(0.8, 1.45, 9), leafLight);
  tier3.position.y = 4.65;
  group.add(tier3);

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(1.15, 16),
    new THREE.MeshBasicMaterial({ color: 0x25401b, transparent: true, opacity: 0.32 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  group.add(shadow);

  return group;
}

function createBikeHandlebars(): THREE.Group {
  const pivot = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: 0x454b52, roughness: 0.35, metalness: 0.75 });
  const grip = new THREE.MeshStandardMaterial({ color: 0x1b1d20, roughness: 0.85 });

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.16, 10), metal);
  stem.position.set(0, -0.08, 0);
  pivot.add(stem);

  const centerBar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.42, 10), metal);
  centerBar.rotation.z = Math.PI / 2;
  pivot.add(centerBar);

  const leftWing = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.24, 10), metal);
  leftWing.rotation.z = Math.PI / 2;
  leftWing.rotation.y = 0.24;
  leftWing.position.set(-0.3, 0, 0.03);
  pivot.add(leftWing);

  const rightWing = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.24, 10), metal);
  rightWing.rotation.z = Math.PI / 2;
  rightWing.rotation.y = -0.24;
  rightWing.position.set(0.3, 0, 0.03);
  pivot.add(rightWing);

  const leftGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.18, 10), grip);
  leftGrip.rotation.z = Math.PI / 2;
  leftGrip.rotation.y = 0.24;
  leftGrip.position.set(-0.38, 0, 0.05);
  pivot.add(leftGrip);

  const rightGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.18, 10), grip);
  rightGrip.rotation.z = Math.PI / 2;
  rightGrip.rotation.y = -0.24;
  rightGrip.position.set(0.38, 0, 0.05);
  pivot.add(rightGrip);

  return pivot;
}

function addEvenLights(scene: THREE.Scene): void {
  scene.add(new THREE.HemisphereLight(0xf6fbff, 0x5c7c48, 1.35));
  const dirs: Array<[number, number, number]> = [
    [0, 18, 22],
    [0, 18, -22],
    [22, 18, 0],
    [-22, 18, 0],
  ];
  for (const [x, y, z] of dirs) {
    const light = new THREE.DirectionalLight(0xffffff, 0.34);
    light.position.set(x, y, z);
    scene.add(light);
  }
}

function createRing(radius: number, thickness: number, color: number): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new THREE.RingGeometry(radius - thickness / 2, radius + thickness / 2, 96),
    new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }),
  );
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

function buildEncodingScene() {
  const scene = new THREE.Scene();
  const skyColor = 0x8cc9f0;
  scene.background = new THREE.Color(skyColor);
  scene.fog = new THREE.Fog(skyColor, 48, 190);
  addEvenLights(scene);

  const grassTexture = createGrassTexture();
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(520, 520),
    new THREE.MeshStandardMaterial({ map: grassTexture, roughness: 0.95 }),
  );
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  const northFence = createFenceSide(ARENA_EDGE_LENGTH, 0x16171c);
  northFence.position.set(0, 0, -ARENA_HALF_EDGE);
  scene.add(northFence);

  const southFence = createFenceSide(ARENA_EDGE_LENGTH, 0x82512c);
  southFence.position.set(0, 0, ARENA_HALF_EDGE);
  scene.add(southFence);

  const eastFence = createFenceSide(ARENA_EDGE_LENGTH, 0x82512c);
  eastFence.rotation.y = Math.PI / 2;
  eastFence.position.set(ARENA_HALF_EDGE, 0, 0);
  scene.add(eastFence);

  const westFence = createFenceSide(ARENA_EDGE_LENGTH, 0x82512c);
  westFence.rotation.y = Math.PI / 2;
  westFence.position.set(-ARENA_HALF_EDGE, 0, 0);
  scene.add(westFence);

  const trees = [createTree(), createTree(), createTree()];
  for (const tree of trees) {
    scene.add(tree);
  }

  const animalAnchor = new THREE.Group();
  const animalShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.62, 16),
    new THREE.MeshBasicMaterial({ color: 0x243b19, transparent: true, opacity: 0.28 }),
  );
  animalShadow.rotation.x = -Math.PI / 2;
  animalShadow.position.y = 0.02;
  animalAnchor.add(animalShadow);
  scene.add(animalAnchor);

  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 300);
  camera.position.set(0, PLAYER_EYE_HEIGHT, 0);
  const handlebars = createBikeHandlebars();
  handlebars.position.set(0, -0.31, -0.72);
  handlebars.rotation.set(0.28, 0, 0);
  camera.add(handlebars);
  scene.add(camera);

  return { scene, camera, trees, animalAnchor, handlebars, grassTexture };
}

function buildAllocentricScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xd5dce2);
  addEvenLights(scene);

  const arenaFill = new THREE.Mesh(
    new THREE.PlaneGeometry(ARENA_EDGE_LENGTH, ARENA_EDGE_LENGTH),
    new THREE.MeshBasicMaterial({ color: 0xe9eee7 }),
  );
  arenaFill.rotation.x = -Math.PI / 2;
  arenaFill.position.y = -0.02;
  scene.add(arenaFill);

  const edgeWidth = 0.32;
  const blackMat = new THREE.MeshBasicMaterial({ color: 0x121316 });
  const brownMat = new THREE.MeshBasicMaterial({ color: 0x82512c });

  const northEdge = new THREE.Mesh(
    new THREE.BoxGeometry(ARENA_EDGE_LENGTH + edgeWidth, 0.08, edgeWidth * 1.45),
    blackMat,
  );
  northEdge.position.set(0, 0.01, -ARENA_HALF_EDGE);
  scene.add(northEdge);

  const southEdge = new THREE.Mesh(
    new THREE.BoxGeometry(ARENA_EDGE_LENGTH + edgeWidth, 0.06, edgeWidth),
    brownMat,
  );
  southEdge.position.set(0, 0.01, ARENA_HALF_EDGE);
  scene.add(southEdge);

  const eastEdge = new THREE.Mesh(
    new THREE.BoxGeometry(edgeWidth, 0.06, ARENA_EDGE_LENGTH + edgeWidth),
    brownMat,
  );
  eastEdge.position.set(ARENA_HALF_EDGE, 0.01, 0);
  scene.add(eastEdge);

  const westEdge = new THREE.Mesh(
    new THREE.BoxGeometry(edgeWidth, 0.06, ARENA_EDGE_LENGTH + edgeWidth),
    brownMat,
  );
  westEdge.position.set(-ARENA_HALF_EDGE, 0.01, 0);
  scene.add(westEdge);

  const responseGroup = new THREE.Group();
  responseGroup.add(createCrossMarker(0xd92626, 1.35, 0.24));
  const responseAnimalSlot = new THREE.Group();
  responseAnimalSlot.position.set(0, 0.16, 0);
  responseGroup.add(responseAnimalSlot);
  scene.add(responseGroup);

  const correctMarker = createCrossMarker(0x1664ff, 1.45, 0.28);
  correctMarker.position.y = 0.06;
  correctMarker.visible = false;
  scene.add(correctMarker);

  const camera = new THREE.PerspectiveCamera(50, 1, 0.5, 160);
  camera.position.set(0, 32, 0);
  camera.up.set(0, 0, -1);
  camera.lookAt(0, 0, 0);

  return { scene, camera, responseGroup, responseAnimalSlot, correctMarker };
}

function buildEgocentricScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xd5dce2);
  addEvenLights(scene);

  const diskFill = new THREE.Mesh(
    new THREE.CircleGeometry(CIRCLE_FAR_RADIUS, 96),
    new THREE.MeshBasicMaterial({ color: 0xe9eee7 }),
  );
  diskFill.rotation.x = -Math.PI / 2;
  diskFill.position.y = -0.02;
  scene.add(diskFill);

  const ringColor = 0x2c343d;
  scene.add(createRing(CIRCLE_FAR_RADIUS / 3, 0.1, ringColor));
  scene.add(createRing((CIRCLE_FAR_RADIUS * 2) / 3, 0.1, ringColor));
  scene.add(createRing(CIRCLE_FAR_RADIUS, 0.16, 0x161a1f));

  const axisMat = new THREE.MeshBasicMaterial({ color: 0x4b5663 });
  const hAxis = new THREE.Mesh(new THREE.BoxGeometry(21, 0.04, 0.09), axisMat);
  const vAxis = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.04, 21), axisMat);
  scene.add(hAxis, vAxis);

  const centerSphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.38, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0x1d232a, roughness: 0.4 }),
  );
  centerSphere.position.y = 0.08;
  scene.add(centerSphere);

  const linePositions = new Float32Array([0, 0.09, 0, 0, 0.09, -5]);
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
  const responseLine = new THREE.Line(
    lineGeo,
    new THREE.LineBasicMaterial({ color: 0xd92626 }),
  );
  scene.add(responseLine);

  const responseGroup = new THREE.Group();
  responseGroup.add(createCrossMarker(0xd92626, 1.35, 0.24));
  const responseAnimalSlot = new THREE.Group();
  responseAnimalSlot.position.set(0, 0.16, 0);
  responseGroup.add(responseAnimalSlot);
  scene.add(responseGroup);

  const correctMarker = createCrossMarker(0x1664ff, 1.45, 0.28);
  correctMarker.position.y = 0.06;
  correctMarker.visible = false;
  scene.add(correctMarker);

  const camera = new THREE.PerspectiveCamera(50, 1, 0.5, 160);
  camera.position.set(0, 32, 0);
  camera.up.set(0, 0, -1);
  camera.lookAt(0, 0, 0);

  return {
    scene,
    camera,
    responseGroup,
    responseAnimalSlot,
    correctMarker,
    responseLine,
    linePositions,
  };
}

export function createGardenRenderer(container: HTMLElement): GardenRenderer {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const encoding = buildEncodingScene();
  const allo = buildAllocentricScene();
  const ego = buildEgocentricScene();

  const animalCacheEnc = new Map<string, THREE.Group>();
  const animalCacheAllo = new Map<string, THREE.Group>();
  const animalCacheEgo = new Map<string, THREE.Group>();

  let currentEncAnimal: THREE.Group | null = null;
  let currentAlloAnimal: THREE.Group | null = null;
  let currentEgoAnimal: THREE.Group | null = null;

  const raycaster = new THREE.Raycaster();
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const ndc = new THREE.Vector2();
  const hitPoint = new THREE.Vector3();

  function getCachedAnimal(
    cache: Map<string, THREE.Group>,
    id: string,
    forMap: boolean,
  ): THREE.Group {
    let mesh = cache.get(id);
    if (!mesh) {
      mesh = createAnimalMesh(id);
      if (forMap) {
        mesh.scale.setScalar(1.05);
        mesh.rotation.set(-0.35, 0.45, 0);
      } else {
        mesh.scale.setScalar(1.05);
      }
      cache.set(id, mesh);
    }
    return mesh;
  }

  function updateMapCameraHeight(camera: THREE.PerspectiveCamera, width: number, height: number): void {
    const aspect = width / Math.max(height, 1);
    camera.aspect = aspect;
    const halfFovRad = (camera.fov * DEG_TO_RAD) / 2;
    const requiredHalfSpanV = aspect < 0.8 ? 16.0 : 15.2;
    const requiredHalfSpanH = aspect < 0.8 ? 17.8 : 16.5;
    const distForV = requiredHalfSpanV / Math.tan(halfFovRad);
    const distForH = requiredHalfSpanH / (Math.tan(halfFovRad) * Math.max(aspect, 0.35));
    camera.position.set(0, Math.max(distForV, distForH), 0);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  }

  function resize(): void {
    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = `${width}px`;
    renderer.domElement.style.height = `${height}px`;

    encoding.camera.aspect = width / height;
    encoding.camera.updateProjectionMatrix();
    updateMapCameraHeight(allo.camera, width, height);
    updateMapCameraHeight(ego.camera, width, height);
  }

  function projectPoint(camera: THREE.PerspectiveCamera, x: number, zLogical: number): ProjectedAnchor {
    const v = new THREE.Vector3(x, 0, -zLogical);
    v.project(camera);
    const width = container.clientWidth || 1;
    const height = container.clientHeight || 1;
    return {
      x: ((v.x + 1) / 2) * width,
      y: ((1 - v.y) / 2) * height,
    };
  }

  resize();

  function syncEncoding(snapshot: GameSnapshot, elapsedSec: number): void {
    for (let i = 0; i < encoding.trees.length; i += 1) {
      const tree = encoding.trees[i];
      const pos = snapshot.trees[i];
      if (pos) {
        tree.visible = true;
        tree.position.set(pos.x, 0, -pos.z);
      } else {
        tree.visible = false;
      }
    }

    encoding.camera.position.set(
      snapshot.encoding.playerPos.x,
      PLAYER_EYE_HEIGHT,
      -snapshot.encoding.playerPos.z,
    );
    encoding.camera.rotation.order = 'YXZ';
    encoding.camera.rotation.set(0, -snapshot.encoding.playerYawDeg * DEG_TO_RAD, 0);

    const targetSteer = -snapshot.encoding.handlebarSteer * 0.24;
    encoding.handlebars.rotation.y += (targetSteer - encoding.handlebars.rotation.y) * 0.25;

    const animalId = snapshot.encoding.activeAnimalId;
    const animalPos = snapshot.encoding.activeAnimalPos;
    if (animalId && animalPos) {
      encoding.animalAnchor.visible = true;
      encoding.animalAnchor.position.set(animalPos.x, 0, -animalPos.z);
      const nextMesh = getCachedAnimal(animalCacheEnc, animalId, false);
      if (currentEncAnimal !== nextMesh) {
        if (currentEncAnimal) {
          encoding.animalAnchor.remove(currentEncAnimal);
        }
        encoding.animalAnchor.add(nextMesh);
        currentEncAnimal = nextMesh;
      }
      nextMesh.position.y = Math.sin(elapsedSec * 3.2) * 0.03 + 0.03;
      nextMesh.lookAt(0, nextMesh.position.y, 0);
    } else {
      encoding.animalAnchor.visible = false;
    }
  }

  function syncAllocentric(snapshot: GameSnapshot): void {
    const { responsePos, correctPos, animalId } = snapshot.retrieval;
    allo.responseGroup.position.set(responsePos.x, 0.04, -responsePos.z);

    if (animalId) {
      const nextMesh = getCachedAnimal(animalCacheAllo, animalId, true);
      if (currentAlloAnimal !== nextMesh) {
        if (currentAlloAnimal) {
          allo.responseAnimalSlot.remove(currentAlloAnimal);
        }
        allo.responseAnimalSlot.add(nextMesh);
        currentAlloAnimal = nextMesh;
      }
    }

    if (correctPos) {
      allo.correctMarker.visible = true;
      allo.correctMarker.position.set(correctPos.x, 0.08, -correctPos.z);
    } else {
      allo.correctMarker.visible = false;
    }
  }

  function syncEgocentric(snapshot: GameSnapshot): void {
    const { responsePos, correctPos, animalId } = snapshot.retrieval;
    ego.responseGroup.position.set(responsePos.x, 0.04, -responsePos.z);
    ego.linePositions[3] = responsePos.x;
    ego.linePositions[4] = 0.09;
    ego.linePositions[5] = -responsePos.z;
    ego.responseLine.geometry.attributes.position.needsUpdate = true;

    if (animalId) {
      const nextMesh = getCachedAnimal(animalCacheEgo, animalId, true);
      if (currentEgoAnimal !== nextMesh) {
        if (currentEgoAnimal) {
          ego.responseAnimalSlot.remove(currentEgoAnimal);
        }
        ego.responseAnimalSlot.add(nextMesh);
        currentEgoAnimal = nextMesh;
      }
    }

    if (correctPos) {
      ego.correctMarker.visible = true;
      ego.correctMarker.position.set(correctPos.x, 0.08, -correctPos.z);
    } else {
      ego.correctMarker.visible = false;
    }
  }

  function renderIdleBackdrop(elapsedSec: number): void {
    const angle = elapsedSec * 0.08;
    encoding.animalAnchor.visible = false;
    encoding.trees[0].position.set(-5, 0, -5);
    encoding.trees[1].position.set(5, 0, -5);
    encoding.trees[2].position.set(-5, 0, 5);
    for (const t of encoding.trees) {
      t.visible = true;
    }
    encoding.camera.position.set(Math.sin(angle) * 4, PLAYER_EYE_HEIGHT, Math.cos(angle) * 4);
    encoding.camera.rotation.order = 'YXZ';
    encoding.camera.rotation.set(0, angle, 0);
    encoding.handlebars.visible = false;
    renderer.render(encoding.scene, encoding.camera);
  }

  let activeKind: PeriodKind | 'Menu' = 'Menu';

  return {
    render(snapshot: GameSnapshot, elapsedSec: number): void {
      activeKind = snapshot.kind;
      encoding.handlebars.visible = true;

      if (snapshot.kind === 'Encoding') {
        syncEncoding(snapshot, elapsedSec);
        renderer.render(encoding.scene, encoding.camera);
      } else if (snapshot.kind === 'AllocentricRetrieval') {
        syncAllocentric(snapshot);
        renderer.render(allo.scene, allo.camera);
      } else if (snapshot.kind === 'EgocentricRetrieval') {
        syncEgocentric(snapshot);
        renderer.render(ego.scene, ego.camera);
      } else {
        renderIdleBackdrop(elapsedSec);
      }
    },

    screenToMapCoord(
      clientX: number,
      clientY: number,
      kind: 'AllocentricRetrieval' | 'EgocentricRetrieval',
    ): Vec2 | null {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) {
        return null;
      }
      ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      const cam = kind === 'AllocentricRetrieval' ? allo.camera : ego.camera;
      raycaster.setFromCamera(ndc, cam);
      if (!raycaster.ray.intersectPlane(groundPlane, hitPoint)) {
        return null;
      }
      return { x: hitPoint.x, z: -hitPoint.z };
    },

    getAllocentricAnchors(): AllocentricAnchors {
      return {
        north: projectPoint(allo.camera, 0, ARENA_HALF_EDGE + 0.7),
        south: projectPoint(allo.camera, 0, -(ARENA_HALF_EDGE + 0.7)),
        east: projectPoint(allo.camera, ARENA_HALF_EDGE + 0.7, 0),
        west: projectPoint(allo.camera, -(ARENA_HALF_EDGE + 0.7), 0),
      };
    },

    getEgocentricAnchors(): EgocentricAnchors {
      return {
        ahead: projectPoint(ego.camera, 0, CIRCLE_FAR_RADIUS + 0.8),
        behind: projectPoint(ego.camera, 0, -(CIRCLE_FAR_RADIUS + 0.8)),
        right: projectPoint(ego.camera, CIRCLE_FAR_RADIUS + 0.75, 0),
        left: projectPoint(ego.camera, -(CIRCLE_FAR_RADIUS + 0.75), 0),
        close: projectPoint(ego.camera, 1.9, 1.9),
        far: projectPoint(ego.camera, 8.2, -8.2),
      };
    },

    resize,

    dispose(): void {
      if (activeKind) {
        encoding.grassTexture.dispose();
      }
      renderer.dispose();
    },
  };
}

export function renderMenuPreview(renderer: GardenRenderer, elapsedSec: number): void {
  renderer.render(
    {
      periodIdx: 0,
      trialIdx: 0,
      maxTrialIdx: 0,
      kind: 'End',
      fadeAlpha: 0,
      fading: 'none',
      inputEnabled: false,
      explanationPlaying: false,
      playerScore: 0,
      records: [],
      trees: [
        { x: -5, z: 5 },
        { x: 5, z: 5 },
        { x: -5, z: -5 },
      ],
      encoding: {
        subPhase: 'initialView',
        playerPos: { x: 0, z: 0 },
        playerYawDeg: 0,
        trialStartPos: { x: 0, z: 0 },
        trialStartYawDeg: 0,
        handlebarSteer: 0,
        initialViewRemaining: 0,
        playerReady: false,
        activeAnimalId: null,
        activeAnimalPos: null,
        collectedAnimalId: null,
      },
      retrieval: {
        subPhase: 'responding',
        animalId: null,
        responsePos: { x: 0, z: 0 },
        correctPos: null,
        lastPoints: null,
        lastDropError: null,
      },
      score: {
        completed: false,
        lastRoundPoints: null,
      },
    },
    elapsedSec,
  );
}
