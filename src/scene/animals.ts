import * as THREE from 'three';

function mat(color: number, roughness = 0.72): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.04 });
}

function addPart(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  x: number,
  y: number,
  z: number,
  rx = 0,
  ry = 0,
  rz = 0,
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  parent.add(mesh);
  return mesh;
}

function addEyes(parent: THREE.Object3D, xSpread: number, y: number, z: number, radius = 0.045): void {
  const dark = mat(0x16161a, 0.25);
  const geo = new THREE.SphereGeometry(radius, 8, 8);
  addPart(parent, geo, dark, -xSpread, y, z);
  addPart(parent, geo, dark, xSpread, y, z);
}

function addFourLegs(
  parent: THREE.Object3D,
  material: THREE.Material,
  xSpread: number,
  zFront: number,
  zBack: number,
  height: number,
  radius: number,
): void {
  const geo = new THREE.CylinderGeometry(radius, radius * 0.9, height, 8);
  const y = height / 2;
  addPart(parent, geo, material, -xSpread, y, zFront);
  addPart(parent, geo, material, xSpread, y, zFront);
  addPart(parent, geo, material, -xSpread, y, zBack);
  addPart(parent, geo, material, xSpread, y, zBack);
}

function buildBird(): THREE.Group {
  const g = new THREE.Group();
  const blue = mat(0x2b8ae2);
  const belly = mat(0xf6dc67);
  const beak = mat(0xf08c24);
  const leg = mat(0xca731d);

  const body = addPart(g, new THREE.SphereGeometry(0.32, 12, 10), blue, 0, 0.52, -0.02);
  body.scale.set(0.85, 0.9, 1.3);
  const chest = addPart(g, new THREE.SphereGeometry(0.24, 10, 8), belly, 0, 0.44, 0.14);
  chest.scale.set(0.85, 0.9, 0.9);
  addPart(g, new THREE.SphereGeometry(0.21, 12, 10), blue, 0, 0.78, 0.24);
  addPart(g, new THREE.ConeGeometry(0.075, 0.24, 8), beak, 0, 0.76, 0.49, Math.PI / 2);
  addEyes(g, 0.12, 0.82, 0.36, 0.036);

  const wingGeo = new THREE.BoxGeometry(0.55, 0.06, 0.3);
  addPart(g, wingGeo, mat(0x1e6bb8), -0.42, 0.56, -0.02, 0, 0.15, 0.28);
  addPart(g, wingGeo, mat(0x1e6bb8), 0.42, 0.56, -0.02, 0, -0.15, -0.28);

  addPart(g, new THREE.BoxGeometry(0.22, 0.05, 0.42), mat(0x1c5c9e), 0, 0.52, -0.52, 0.35);

  const legGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.32, 6);
  addPart(g, legGeo, leg, -0.1, 0.16, 0);
  addPart(g, legGeo, leg, 0.1, 0.16, 0);
  const footGeo = new THREE.BoxGeometry(0.11, 0.03, 0.18);
  addPart(g, footGeo, leg, -0.1, 0.015, 0.05);
  addPart(g, footGeo, leg, 0.1, 0.015, 0.05);
  return g;
}

function buildCamel(): THREE.Group {
  const g = new THREE.Group();
  const sand = mat(0xd4a45d);
  const darkSand = mat(0xb2813f);

  addFourLegs(g, sand, 0.24, 0.45, -0.45, 0.85, 0.075);
  addPart(g, new THREE.BoxGeometry(0.58, 0.48, 1.25), sand, 0, 1.0, 0);
  addPart(g, new THREE.SphereGeometry(0.28, 10, 10), darkSand, 0, 1.36, 0.24);
  addPart(g, new THREE.SphereGeometry(0.26, 10, 10), darkSand, 0, 1.34, -0.26);

  addPart(g, new THREE.CylinderGeometry(0.12, 0.16, 0.72, 8), sand, 0, 1.25, 0.7, 0.42);
  addPart(g, new THREE.BoxGeometry(0.26, 0.24, 0.44), sand, 0, 1.56, 0.96);
  addPart(g, new THREE.BoxGeometry(0.2, 0.18, 0.22), darkSand, 0, 1.52, 1.2);
  addEyes(g, 0.135, 1.61, 1.05, 0.035);

  const earGeo = new THREE.SphereGeometry(0.06, 6, 6);
  addPart(g, earGeo, darkSand, -0.13, 1.71, 0.85);
  addPart(g, earGeo, darkSand, 0.13, 1.71, 0.85);
  addPart(g, new THREE.CylinderGeometry(0.03, 0.025, 0.45, 6), darkSand, 0, 0.86, -0.7, -0.35);
  return g;
}

function buildCat(): THREE.Group {
  const g = new THREE.Group();
  const orange = mat(0xe37d2b);
  const cream = mat(0xf8e7cc);
  const pink = mat(0xeb8da1);

  addFourLegs(g, orange, 0.14, 0.26, -0.26, 0.34, 0.052);
  addPart(g, new THREE.BoxGeometry(0.34, 0.28, 0.72), orange, 0, 0.44, 0);
  addPart(g, new THREE.SphereGeometry(0.21, 12, 10), orange, 0, 0.62, 0.42);
  addPart(g, new THREE.SphereGeometry(0.09, 8, 8), cream, 0, 0.56, 0.58);
  addPart(g, new THREE.SphereGeometry(0.032, 6, 6), pink, 0, 0.59, 0.66);
  addEyes(g, 0.085, 0.66, 0.59, 0.032);

  const earGeo = new THREE.ConeGeometry(0.075, 0.18, 4);
  addPart(g, earGeo, orange, -0.12, 0.83, 0.41, 0, 0, 0.18);
  addPart(g, earGeo, orange, 0.12, 0.83, 0.41, 0, 0, -0.18);

  addPart(g, new THREE.CylinderGeometry(0.035, 0.04, 0.48, 8), orange, 0, 0.72, -0.44, -0.35);
  addPart(g, new THREE.SphereGeometry(0.05, 8, 8), cream, 0, 0.94, -0.52);
  return g;
}

function buildChicken(): THREE.Group {
  const g = new THREE.Group();
  const white = mat(0xf6f2e8);
  const red = mat(0xd92b2b);
  const yellow = mat(0xf2b529);

  const body = addPart(g, new THREE.SphereGeometry(0.32, 12, 10), white, 0, 0.46, 0);
  body.scale.set(0.9, 0.95, 1.25);
  addPart(g, new THREE.SphereGeometry(0.18, 10, 10), white, 0, 0.76, 0.26);
  addPart(g, new THREE.ConeGeometry(0.06, 0.16, 6), yellow, 0, 0.74, 0.46, Math.PI / 2);
  addPart(g, new THREE.BoxGeometry(0.06, 0.13, 0.22), red, 0, 0.95, 0.26);
  addPart(g, new THREE.SphereGeometry(0.055, 8, 8), red, 0, 0.65, 0.4);
  addEyes(g, 0.11, 0.8, 0.36, 0.03);

  const wingGeo = new THREE.BoxGeometry(0.08, 0.22, 0.36);
  addPart(g, wingGeo, mat(0xe6dfd1), -0.31, 0.48, -0.02, 0, 0, 0.12);
  addPart(g, wingGeo, mat(0xe6dfd1), 0.31, 0.48, -0.02, 0, 0, -0.12);

  addPart(g, new THREE.BoxGeometry(0.14, 0.26, 0.12), white, 0, 0.65, -0.4, -0.4);

  const legGeo = new THREE.CylinderGeometry(0.026, 0.026, 0.28, 6);
  addPart(g, legGeo, yellow, -0.11, 0.14, 0);
  addPart(g, legGeo, yellow, 0.11, 0.14, 0);
  addPart(g, new THREE.BoxGeometry(0.12, 0.03, 0.18), yellow, -0.11, 0.015, 0.05);
  addPart(g, new THREE.BoxGeometry(0.12, 0.03, 0.18), yellow, 0.11, 0.015, 0.05);
  return g;
}

function buildDog(): THREE.Group {
  const g = new THREE.Group();
  const coat = mat(0xb8763b);
  const dark = mat(0x7c481e);
  const nose = mat(0x1f1c1a);

  addFourLegs(g, coat, 0.18, 0.34, -0.34, 0.48, 0.065);
  addPart(g, new THREE.BoxGeometry(0.44, 0.38, 0.92), coat, 0, 0.6, 0);
  addPart(g, new THREE.BoxGeometry(0.32, 0.3, 0.36), coat, 0, 0.84, 0.52);
  addPart(g, new THREE.BoxGeometry(0.18, 0.16, 0.26), dark, 0, 0.78, 0.76);
  addPart(g, new THREE.SphereGeometry(0.048, 8, 8), nose, 0, 0.83, 0.89);
  addEyes(g, 0.1, 0.9, 0.69, 0.036);

  const earGeo = new THREE.BoxGeometry(0.08, 0.24, 0.14);
  addPart(g, earGeo, dark, -0.18, 0.82, 0.5, 0, 0, 0.22);
  addPart(g, earGeo, dark, 0.18, 0.82, 0.5, 0, 0, -0.22);

  addPart(g, new THREE.CylinderGeometry(0.045, 0.05, 0.44, 8), coat, 0, 0.85, -0.56, -0.65);
  return g;
}

function buildElephant(): THREE.Group {
  const g = new THREE.Group();
  const gray = mat(0x7e858c);
  const darkGray = mat(0x636970);
  const ivory = mat(0xf6f1dc);

  addFourLegs(g, gray, 0.34, 0.44, -0.44, 0.74, 0.15);
  const body = addPart(g, new THREE.SphereGeometry(0.62, 14, 12), gray, 0, 1.05, -0.02);
  body.scale.set(0.92, 0.92, 1.25);

  addPart(g, new THREE.SphereGeometry(0.42, 12, 10), gray, 0, 1.24, 0.72);
  const earGeo = new THREE.BoxGeometry(0.46, 0.56, 0.08);
  addPart(g, earGeo, darkGray, -0.5, 1.26, 0.62, 0, 0.35, 0);
  addPart(g, earGeo, darkGray, 0.5, 1.26, 0.62, 0, -0.35, 0);

  addPart(g, new THREE.CylinderGeometry(0.11, 0.085, 0.55, 8), gray, 0, 1.0, 1.12, 0.45);
  addPart(g, new THREE.CylinderGeometry(0.085, 0.06, 0.46, 8), darkGray, 0, 0.64, 1.25, -0.1);

  const tuskGeo = new THREE.ConeGeometry(0.05, 0.42, 8);
  addPart(g, tuskGeo, ivory, -0.18, 1.02, 1.15, 1.2, 0, 0.12);
  addPart(g, tuskGeo, ivory, 0.18, 1.02, 1.15, 1.2, 0, -0.12);
  addEyes(g, 0.24, 1.36, 1.04, 0.045);

  addPart(g, new THREE.CylinderGeometry(0.03, 0.02, 0.5, 6), darkGray, 0, 0.92, -0.82, -0.25);
  return g;
}

function buildHorse(): THREE.Group {
  const g = new THREE.Group();
  const chestnut = mat(0x8a4522);
  const mane = mat(0x2d180e);

  addFourLegs(g, chestnut, 0.21, 0.48, -0.48, 0.88, 0.068);
  addPart(g, new THREE.BoxGeometry(0.5, 0.48, 1.25), chestnut, 0, 1.05, 0);
  addPart(g, new THREE.BoxGeometry(0.24, 0.7, 0.3), chestnut, 0, 1.4, 0.62, 0.38);
  addPart(g, new THREE.BoxGeometry(0.08, 0.62, 0.12), mane, 0, 1.44, 0.48, 0.38);
  addPart(g, new THREE.BoxGeometry(0.24, 0.24, 0.52), chestnut, 0, 1.66, 0.9, 0.32);
  addEyes(g, 0.125, 1.72, 0.94, 0.035);

  const earGeo = new THREE.ConeGeometry(0.045, 0.15, 6);
  addPart(g, earGeo, chestnut, -0.09, 1.84, 0.78);
  addPart(g, earGeo, chestnut, 0.09, 1.84, 0.78);

  addPart(g, new THREE.BoxGeometry(0.11, 0.62, 0.13), mane, 0, 0.92, -0.7, -0.28);
  return g;
}

function buildLeopard(): THREE.Group {
  const g = new THREE.Group();
  const gold = mat(0xe3b145);
  const spot = mat(0x2b2014);

  addFourLegs(g, gold, 0.18, 0.42, -0.42, 0.52, 0.065);
  addPart(g, new THREE.BoxGeometry(0.42, 0.36, 1.06), gold, 0, 0.66, 0);
  addPart(g, new THREE.SphereGeometry(0.23, 12, 10), gold, 0, 0.82, 0.62);
  addPart(g, new THREE.BoxGeometry(0.16, 0.13, 0.16), mat(0xf5e5c1), 0, 0.76, 0.8);
  addEyes(g, 0.1, 0.86, 0.8, 0.034);

  const earGeo = new THREE.SphereGeometry(0.06, 8, 8);
  addPart(g, earGeo, gold, -0.14, 1.01, 0.58);
  addPart(g, earGeo, gold, 0.14, 1.01, 0.58);

  const spotGeo = new THREE.SphereGeometry(0.055, 6, 6);
  const spotCoords: Array<[number, number, number]> = [
    [-0.21, 0.74, 0.25],
    [0.21, 0.72, 0.18],
    [-0.21, 0.62, -0.05],
    [0.21, 0.64, -0.15],
    [-0.21, 0.75, -0.32],
    [0.21, 0.73, -0.38],
    [0, 0.84, 0.1],
    [-0.1, 0.84, -0.22],
    [0.11, 0.84, 0.32],
    [0.08, 0.84, -0.38],
  ];
  for (const [sx, sy, sz] of spotCoords) {
    addPart(g, spotGeo, spot, sx, sy, sz);
  }

  addPart(g, new THREE.CylinderGeometry(0.036, 0.045, 0.7, 8), gold, 0, 0.64, -0.82, 1.1);
  addPart(g, new THREE.SphereGeometry(0.05, 8, 8), spot, 0, 0.52, -1.14);
  return g;
}

function buildPenguin(): THREE.Group {
  const g = new THREE.Group();
  const black = mat(0x1f242c);
  const white = mat(0xf6f8fa);
  const orange = mat(0xf08620);

  const body = addPart(g, new THREE.SphereGeometry(0.3, 12, 12), black, 0, 0.5, 0);
  body.scale.set(0.95, 1.45, 0.9);
  const belly = addPart(g, new THREE.SphereGeometry(0.24, 10, 10), white, 0, 0.46, 0.13);
  belly.scale.set(0.85, 1.3, 0.6);

  addPart(g, new THREE.SphereGeometry(0.2, 12, 10), black, 0, 0.96, 0.04);
  addPart(g, new THREE.ConeGeometry(0.065, 0.22, 8), orange, 0, 0.94, 0.28, Math.PI / 2);
  addEyes(g, 0.1, 1.0, 0.19, 0.032);

  const flipperGeo = new THREE.BoxGeometry(0.08, 0.38, 0.18);
  addPart(g, flipperGeo, black, -0.32, 0.56, 0, 0, 0, 0.28);
  addPart(g, flipperGeo, black, 0.32, 0.56, 0, 0, 0, -0.28);

  const footGeo = new THREE.BoxGeometry(0.15, 0.05, 0.24);
  addPart(g, footGeo, orange, -0.12, 0.025, 0.08);
  addPart(g, footGeo, orange, 0.12, 0.025, 0.08);
  return g;
}

function buildPig(): THREE.Group {
  const g = new THREE.Group();
  const pink = mat(0xf29fb1);
  const deepPink = mat(0xdf7b92);

  addFourLegs(g, pink, 0.19, 0.28, -0.28, 0.32, 0.068);
  const body = addPart(g, new THREE.SphereGeometry(0.4, 12, 10), pink, 0, 0.52, 0);
  body.scale.set(0.92, 0.88, 1.25);

  addPart(g, new THREE.SphereGeometry(0.26, 12, 10), pink, 0, 0.62, 0.48);
  addPart(g, new THREE.CylinderGeometry(0.11, 0.11, 0.12, 10), deepPink, 0, 0.58, 0.72, Math.PI / 2);
  addEyes(g, 0.11, 0.7, 0.68, 0.032);

  const earGeo = new THREE.BoxGeometry(0.14, 0.14, 0.06);
  addPart(g, earGeo, deepPink, -0.17, 0.83, 0.48, 0.4, 0, 0.4);
  addPart(g, earGeo, deepPink, 0.17, 0.83, 0.48, 0.4, 0, -0.4);

  addPart(g, new THREE.TorusGeometry(0.075, 0.024, 6, 12), deepPink, 0, 0.62, -0.52);
  return g;
}

function buildPug(): THREE.Group {
  const g = new THREE.Group();
  const fawn = mat(0xdcc296);
  const mask = mat(0x282320);

  addFourLegs(g, fawn, 0.16, 0.22, -0.22, 0.3, 0.062);
  addPart(g, new THREE.BoxGeometry(0.4, 0.34, 0.62), fawn, 0, 0.44, 0);
  addPart(g, new THREE.SphereGeometry(0.23, 12, 10), fawn, 0, 0.64, 0.36);
  addPart(g, new THREE.BoxGeometry(0.22, 0.16, 0.12), mask, 0, 0.6, 0.56);
  addEyes(g, 0.11, 0.68, 0.55, 0.042);

  const earGeo = new THREE.BoxGeometry(0.09, 0.16, 0.12);
  addPart(g, earGeo, mask, -0.21, 0.72, 0.36, 0, 0, 0.35);
  addPart(g, earGeo, mask, 0.21, 0.72, 0.36, 0, 0, -0.35);

  addPart(g, new THREE.TorusGeometry(0.09, 0.034, 8, 12), fawn, 0, 0.66, -0.32, 0, Math.PI / 2, 0);
  return g;
}

function buildRhino(): THREE.Group {
  const g = new THREE.Group();
  const slate = mat(0x5e646c);
  const armor = mat(0x4b5058);
  const horn = mat(0xd8d3c4);

  addFourLegs(g, slate, 0.3, 0.44, -0.44, 0.56, 0.13);
  addPart(g, new THREE.BoxGeometry(0.76, 0.64, 1.32), slate, 0, 0.82, -0.02);
  addPart(g, new THREE.BoxGeometry(0.8, 0.52, 0.48), armor, 0, 0.85, 0.18);
  addPart(g, new THREE.BoxGeometry(0.48, 0.44, 0.54), slate, 0, 0.88, 0.82);

  addPart(g, new THREE.ConeGeometry(0.08, 0.42, 8), horn, 0, 1.18, 1.05, 0.25);
  addPart(g, new THREE.ConeGeometry(0.055, 0.22, 8), horn, 0, 1.12, 0.84, 0.15);
  addEyes(g, 0.24, 0.96, 0.88, 0.038);

  const earGeo = new THREE.ConeGeometry(0.06, 0.16, 6);
  addPart(g, earGeo, armor, -0.18, 1.16, 0.66);
  addPart(g, earGeo, armor, 0.18, 1.16, 0.66);
  return g;
}

function buildSheep(): THREE.Group {
  const g = new THREE.Group();
  const wool = mat(0xf4f2ea, 0.9);
  const dark = mat(0x2d2b2e);

  addFourLegs(g, dark, 0.19, 0.3, -0.3, 0.44, 0.055);
  const puffGeo = new THREE.SphereGeometry(0.28, 10, 8);
  const puffs: Array<[number, number, number]> = [
    [0, 0.66, 0],
    [0, 0.68, 0.24],
    [0, 0.66, -0.26],
    [-0.18, 0.62, 0.08],
    [0.18, 0.62, 0.08],
    [-0.18, 0.62, -0.15],
    [0.18, 0.62, -0.15],
    [0, 0.82, 0.0],
  ];
  for (const [px, py, pz] of puffs) {
    addPart(g, puffGeo, wool, px, py, pz);
  }

  addPart(g, new THREE.BoxGeometry(0.26, 0.26, 0.36), dark, 0, 0.72, 0.56);
  addPart(g, new THREE.SphereGeometry(0.14, 8, 8), wool, 0, 0.88, 0.5);
  addEyes(g, 0.1, 0.76, 0.73, 0.032);

  const earGeo = new THREE.BoxGeometry(0.16, 0.08, 0.08);
  addPart(g, earGeo, dark, -0.2, 0.78, 0.5, 0, 0, 0.3);
  addPart(g, earGeo, dark, 0.2, 0.78, 0.5, 0, 0, -0.3);
  return g;
}

function buildTiger(): THREE.Group {
  const g = new THREE.Group();
  const orange = mat(0xe86c1c);
  const black = mat(0x1b1918);
  const white = mat(0xf7f2e7);

  addFourLegs(g, orange, 0.2, 0.44, -0.44, 0.54, 0.072);
  addPart(g, new THREE.BoxGeometry(0.46, 0.4, 1.12), orange, 0, 0.68, 0);
  addPart(g, new THREE.BoxGeometry(0.36, 0.12, 0.9), white, 0, 0.49, 0);

  const stripeGeo = new THREE.BoxGeometry(0.48, 0.34, 0.075);
  for (const sz of [-0.38, -0.18, 0.02, 0.22, 0.4]) {
    addPart(g, stripeGeo, black, 0, 0.72, sz);
  }

  addPart(g, new THREE.SphereGeometry(0.26, 12, 10), orange, 0, 0.84, 0.66);
  addPart(g, new THREE.BoxGeometry(0.22, 0.14, 0.18), white, 0, 0.77, 0.86);
  addEyes(g, 0.11, 0.89, 0.86, 0.036);

  const earGeo = new THREE.SphereGeometry(0.065, 8, 8);
  addPart(g, earGeo, orange, -0.16, 1.05, 0.62);
  addPart(g, earGeo, orange, 0.16, 1.05, 0.62);

  addPart(g, new THREE.CylinderGeometry(0.04, 0.048, 0.72, 8), orange, 0, 0.66, -0.84, 1.1);
  addPart(g, new THREE.CylinderGeometry(0.045, 0.045, 0.14, 8), black, 0, 0.57, -1.12, 1.1);
  return g;
}

const BUILDERS: Record<string, () => THREE.Group> = {
  bird: buildBird,
  camel: buildCamel,
  cat: buildCat,
  chicken: buildChicken,
  dog: buildDog,
  elephant: buildElephant,
  horse: buildHorse,
  leopard: buildLeopard,
  penguin: buildPenguin,
  pig: buildPig,
  pug: buildPug,
  rhino: buildRhino,
  sheep: buildSheep,
  tiger: buildTiger,
};

export function createAnimalMesh(animalId: string): THREE.Group {
  const builder = BUILDERS[animalId];
  if (!builder) {
    throw new Error(`No 3D builder for animal: ${animalId}`);
  }
  return builder();
}
