import * as THREE from 'three';
import { HotspotData, HotspotMeshHandle } from '../types';
import { ProceduralTextureAtlas } from './textures';
import { addContactShadow } from './characters';

export interface TerrainHandle {
  mesh: THREE.Mesh;
  heightAt: (x: number, z: number) => number;
}

/**
 * Generates an organic rolling terrain with an exact `heightAt(x, z)` lookup
 * so every character, building, and tree sits flush on the ground.
 */
export function createTerrain(opts: {
  size: number;
  segments?: number;
  color: number;
  map?: THREE.Texture;
  roughness?: number;
  heightFn: (x: number, z: number) => number;
}): TerrainHandle {
  const seg = opts.segments ?? 72;
  const geo = new THREE.PlaneGeometry(opts.size, opts.size, seg, seg);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    pos.setY(i, opts.heightFn(x, z));
  }
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    color: opts.color,
    map: opts.map,
    roughness: opts.roughness ?? 0.92,
    metalness: 0.02,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return { mesh, heightAt: opts.heightFn };
}

/**
 * First-century Galilean / Judean stone-and-clay house with parapet roof,
 * timber beams, arched doorway, and glowing oil-lamp windows.
 */
export function createJudeanHouse(
  textures: ProceduralTextureAtlas,
  opts: {
    width?: number;
    height?: number;
    depth?: number;
    wallColor?: number;
    hasGlowWindows?: boolean;
    hasDoor?: boolean;
    hasStairs?: boolean;
  } = {}
): THREE.Group {
  const group = new THREE.Group();
  const w = opts.width ?? 4.6;
  const h = opts.height ?? 3.4;
  const d = opts.depth ?? 4.0;

  const wallMat = new THREE.MeshStandardMaterial({
    color: opts.wallColor ?? 0xd8c3a2,
    map: textures.stonePlaster,
    roughness: 0.92,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x614025,
    map: textures.wood,
    roughness: 0.85,
  });
  const windowMat = new THREE.MeshStandardMaterial({
    color: 0xffd584,
    emissive: 0xffa838,
    emissiveIntensity: opts.hasGlowWindows === false ? 0.1 : 1.65,
    roughness: 0.3,
  });

  // Main masonry body
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  body.position.y = h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Roof parapet rim (4 low walls)
  const rimH = 0.42;
  const rimT = 0.22;
  const rimFront = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, rimH, rimT), wallMat);
  rimFront.position.set(0, h + rimH / 2, d / 2 - rimT / 2);
  const rimBack = rimFront.clone();
  rimBack.position.z = -d / 2 + rimT / 2;
  const rimLeft = new THREE.Mesh(new THREE.BoxGeometry(rimT, rimH, d), wallMat);
  rimLeft.position.set(-w / 2 + rimT / 2, h + rimH / 2, 0);
  const rimRight = rimLeft.clone();
  rimRight.position.x = w / 2 - rimT / 2;
  group.add(rimFront, rimBack, rimLeft, rimRight);

  // Projecting cedar roof beam ends
  const beamGeo = new THREE.CylinderGeometry(0.08, 0.08, d + 0.55, 6);
  beamGeo.rotateX(Math.PI / 2);
  const count = Math.max(2, Math.floor(w / 1.1));
  for (let i = 0; i < count; i++) {
    const bx = -w / 2 + 0.65 + (i * (w - 1.3)) / Math.max(1, count - 1);
    const beam = new THREE.Mesh(beamGeo, woodMat);
    beam.position.set(bx, h - 0.18, 0);
    group.add(beam);
  }

  // Timber door
  if (opts.hasDoor !== false) {
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.0, 0.16), wallMat);
    doorFrame.position.set(0, 1.0, d / 2 + 0.03);
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.84, 0.1), woodMat);
    door.position.set(0, 0.92, d / 2 + 0.07);
    group.add(doorFrame, door);
  }

  // Warm glowing windows
  for (const wx of [-w * 0.28, w * 0.28]) {
    if (opts.hasDoor !== false && Math.abs(wx) < 0.7) continue;
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.78, 0.12), windowMat);
    win.position.set(wx, h * 0.62, d / 2 + 0.02);
    group.add(win);
  }

  // Exterior stone steps to roof
  if (opts.hasStairs) {
    for (let s = 0; s < 6; s++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.36, 0.52), wallMat);
      step.position.set(w / 2 + 0.34, 0.18 + s * 0.45, d / 2 - 0.5 - s * 0.46);
      step.castShadow = true;
      group.add(step);
    }
  }

  return group;
}

/**
 * Rustic Bethlehem wooden & stone stable with thatched pitched roof, rafters,
 * hay bales, and warm hanging lantern.
 */
export function createStableStructure(textures: ProceduralTextureAtlas): THREE.Group {
  const group = new THREE.Group();

  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x6b472a,
    map: textures.wood,
    roughness: 0.88,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x9f8f79,
    map: textures.stonePlaster,
    roughness: 0.94,
  });
  const thatchMat = new THREE.MeshStandardMaterial({
    color: 0xc2984e,
    map: textures.straw,
    roughness: 0.94,
  });

  const W = 7.4;
  const D = 5.4;
  const H = 3.6;

  // Low back stone wall & partial side walls
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(W, 2.5, 0.4), stoneMat);
  backWall.position.set(0, 1.25, -D / 2);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  group.add(backWall);

  for (const sx of [-W / 2, W / 2]) {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.45, D * 0.65), stoneMat);
    sideWall.position.set(sx, 0.72, -D * 0.16);
    sideWall.castShadow = true;
    sideWall.receiveShadow = true;
    group.add(sideWall);
  }

  // Heavy timber corner & mid posts
  const postGeo = new THREE.CylinderGeometry(0.14, 0.16, H, 7);
  for (const [px, pz] of [
    [-W / 2 + 0.15, D / 2 - 0.15],
    [W / 2 - 0.15, D / 2 - 0.15],
    [-W / 2 + 0.15, -D / 2 + 0.15],
    [W / 2 - 0.15, -D / 2 + 0.15],
    [0, -D / 2 + 0.2],
  ]) {
    const post = new THREE.Mesh(postGeo, woodMat);
    post.position.set(px, H / 2, pz);
    post.castShadow = true;
    group.add(post);
  }

  // Front crossbeam & diagonal timber braces
  const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(W + 0.5, 0.24, 0.24), woodMat);
  crossBeam.position.set(0, H - 0.1, D / 2 - 0.15);
  crossBeam.castShadow = true;
  group.add(crossBeam);

  for (const sx of [-1, 1]) {
    const brace = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.14, 0.14), woodMat);
    brace.position.set(sx * (W / 2 - 0.52), H - 0.52, D / 2 - 0.15);
    brace.rotation.z = sx * 0.78;
    group.add(brace);
  }

  // Pitched thatched roof (two thick sloped planes + ridge timber)
  const roofW = W + 1.3;
  const slopeLen = 3.65;
  const pitch = 0.42;
  const leftSlope = new THREE.Mesh(new THREE.BoxGeometry(roofW, 0.32, slopeLen), thatchMat);
  leftSlope.position.set(0, H + 0.72, -1.35);
  leftSlope.rotation.x = -pitch;
  leftSlope.castShadow = true;
  leftSlope.receiveShadow = true;

  const rightSlope = new THREE.Mesh(new THREE.BoxGeometry(roofW, 0.32, slopeLen), thatchMat);
  rightSlope.position.set(0, H + 0.72, 1.35);
  rightSlope.rotation.x = pitch;
  rightSlope.castShadow = true;
  rightSlope.receiveShadow = true;

  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, roofW + 0.2, 8), woodMat);
  ridge.rotation.z = Math.PI / 2;
  ridge.position.set(0, H + 1.48, 0);
  group.add(leftSlope, rightSlope, ridge);

  // Scattered golden hay bales inside corners
  for (const [hx, hy, hz, ry] of [
    [-2.75, 0.36, -1.65, 0.2],
    [-2.5, 0.36, -0.7, -0.35],
    [2.7, 0.36, -1.5, -0.25],
    [2.65, 0.92, -1.55, 0.4],
  ]) {
    const bale = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.72, 0.76), thatchMat);
    bale.position.set(hx, hy, hz);
    bale.rotation.y = ry;
    bale.castShadow = true;
    bale.receiveShadow = true;
    group.add(bale);
  }

  // Hanging brass lantern from center beam
  const chain = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.02, 0.75, 6),
    new THREE.MeshStandardMaterial({ color: 0x3b2c1d, metalness: 0.7, roughness: 0.4 })
  );
  chain.position.set(0, H - 0.52, D / 2 - 0.3);
  const lanternGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.11, 0.3, 8),
    new THREE.MeshStandardMaterial({
      color: 0xffe4a0,
      emissive: 0xffae34,
      emissiveIntensity: 2.2,
      roughness: 0.2,
    })
  );
  lanternGlass.position.set(0, H - 0.95, D / 2 - 0.3);
  group.add(chain, lanternGlass);

  return group;
}

/**
 * Olive Tree with gnarled trunk & silvery-sage foliage clusters.
 */
export function createOliveTree(textures: ProceduralTextureAtlas, scale = 1): THREE.Group {
  const group = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x634d39,
    map: textures.wood,
    roughness: 0.94,
  });
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x6a7c54,
    roughness: 0.85,
  });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * scale, 0.3 * scale, 2.0 * scale, 8), trunkMat);
  trunk.position.y = 1.0 * scale;
  trunk.rotation.z = 0.08;
  trunk.castShadow = true;
  group.add(trunk);

  const branches: [number, number, number, number][] = [
    [-0.55, 2.15, 0.15, 0.45],
    [0.55, 2.2, -0.2, -0.42],
    [0.05, 2.4, 0.42, 0.18],
  ];
  for (const [bx, by, bz, rz] of branches) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.07 * scale, 0.12 * scale, 1.0 * scale, 6), trunkMat);
    b.position.set(bx * 0.5 * scale, by * 0.85 * scale, bz * 0.5 * scale);
    b.rotation.z = rz;
    group.add(b);
  }

  const puffs: [number, number, number, number][] = [
    [0, 2.85, 0, 1.05],
    [-0.85, 2.45, 0.3, 0.78],
    [0.82, 2.55, -0.25, 0.82],
    [0.15, 2.6, 0.72, 0.72],
    [-0.3, 2.65, -0.68, 0.76],
  ];
  for (const [x, y, z, r] of puffs) {
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(r * scale, 1), leafMat);
    crown.scale.set(1.15, 0.78, 1.05);
    crown.position.set(x * scale, y * scale, z * scale);
    crown.castShadow = true;
    group.add(crown);
  }

  addContactShadow(group, textures, 1.45 * scale);
  return group;
}

/**
 * Desert Date Palm Tree with segmented curved trunk & graceful fronds.
 */
export function createPalmTree(textures: ProceduralTextureAtlas, scale = 1): THREE.Group {
  const group = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x7c5b3b,
    map: textures.wood,
    roughness: 0.92,
  });
  const frondMat = new THREE.MeshStandardMaterial({
    color: 0x4f7339,
    roughness: 0.78,
    side: THREE.DoubleSide,
  });

  // Curved segmented trunk
  let curX = 0;
  let curY = 0;
  const segCount = 6;
  for (let i = 0; i < segCount; i++) {
    const segH = 0.78 * scale;
    const rTop = (0.2 - i * 0.016) * scale;
    const rBot = (0.24 - i * 0.016) * scale;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, segH, 7), trunkMat);
    const tilt = i * 0.045;
    seg.position.set(curX, curY + segH * 0.5, 0);
    seg.rotation.z = -tilt;
    seg.castShadow = true;
    group.add(seg);
    curX += Math.sin(tilt) * segH * 0.78;
    curY += segH * 0.94;
  }

  // Fronds radiating from crown
  const crown = new THREE.Group();
  crown.position.set(curX, curY, 0);
  const frondCount = 8;
  for (let i = 0; i < frondCount; i++) {
    const angle = (i / frondCount) * Math.PI * 2;
    const frondPivot = new THREE.Group();
    frondPivot.rotation.y = angle;

    const blade = new THREE.Mesh(
      new THREE.ConeGeometry(0.32 * scale, 2.35 * scale, 4),
      frondMat
    );
    blade.scale.set(1, 1, 0.14);
    blade.position.set(0, 0.2 * scale, 1.05 * scale);
    blade.rotation.x = Math.PI * 0.62;
    blade.castShadow = true;
    frondPivot.add(blade);
    crown.add(frondPivot);
  }
  group.add(crown);
  addContactShadow(group, textures, 1.2 * scale);
  return group;
}

export interface CampfireHandle {
  group: THREE.Group;
  light: THREE.PointLight;
  update: (elapsed: number, reduceMotion: boolean) => void;
}

/**
 * Shepherd's crackling campfire with stone ring, crossed timber logs, glowing
 * embers, multi-layered dancing flames, and flickering warm point light.
 */
export function createCampfire(textures: ProceduralTextureAtlas): CampfireHandle {
  const group = new THREE.Group();

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x625a52, roughness: 0.95 });
  const logMat = new THREE.MeshStandardMaterial({
    color: 0x3f2918,
    map: textures.wood,
    roughness: 0.92,
  });

  // Ring of field stones
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2;
    const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.19, 0), stoneMat);
    stone.scale.set(1.2, 0.75, 1.0);
    stone.position.set(Math.cos(ang) * 0.66, 0.1, Math.sin(ang) * 0.66);
    group.add(stone);
  }

  // Crossed logs
  for (let i = 0; i < 4; i++) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 1.05, 7), logMat);
    log.position.set(0, 0.16, 0);
    log.rotation.z = Math.PI * 0.42;
    log.rotation.y = (i / 4) * Math.PI;
    group.add(log);
  }

  // Glowing ember core
  const embers = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xff5a18 })
  );
  embers.scale.set(1.2, 0.45, 1.2);
  embers.position.y = 0.12;
  group.add(embers);

  // Layered flickering flame cones
  const flames: THREE.Mesh[] = [];
  const flameSpecs: [number, number, number, number, number][] = [
    [0, 0.56, 0, 0.24, 0xff7b1c],
    [-0.12, 0.44, 0.08, 0.18, 0xffb338],
    [0.14, 0.46, -0.07, 0.16, 0xffe27a],
  ];
  for (const [fx, fy, fz, r, col] of flameSpecs) {
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(r, r * 3.1, 7),
      new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: 0.9,
      })
    );
    flame.position.set(fx, fy, fz);
    group.add(flame);
    flames.push(flame);
  }

  // Warm glow halo
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: textures.softGlow,
      color: 0xff9a3c,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  halo.scale.set(2.4, 2.4, 1);
  halo.position.y = 0.55;
  group.add(halo);

  const light = new THREE.PointLight(0xff8e36, 7.5, 18, 1.5);
  light.position.set(0, 0.95, 0);
  group.add(light);

  return {
    group,
    light,
    update: (elapsed, reduceMotion) => {
      if (reduceMotion) return;
      const flick =
        Math.sin(elapsed * 11.3) * 0.45 +
        Math.sin(elapsed * 19.7) * 0.35 +
        Math.cos(elapsed * 7.1) * 0.25;
      light.intensity = 7.4 + flick * 1.4;
      flames.forEach((f, idx) => {
        f.scale.y = 0.92 + Math.sin(elapsed * (9 + idx * 3.1) + idx) * 0.22;
        f.scale.x = 0.94 + Math.cos(elapsed * (8 + idx * 2.4)) * 0.12;
        f.rotation.y = elapsed * (1.2 + idx * 0.6);
      });
    },
  };
}

export interface ChristmasTreeHandle {
  group: THREE.Group;
  update: (elapsed: number, reduceMotion: boolean) => void;
}

/**
 * Festive grand decorated Christmas tree with tiered evergreen boughs,
 * glowing golden star topper, instanced twinkling string lights, colorful
 * metallic ornaments, draped gold garlands, and wrapped gift boxes underneath!
 */
export function createChristmasTree(
  textures: ProceduralTextureAtlas,
  height = 7.2
): ChristmasTreeHandle {
  const group = new THREE.Group();
  const s = height / 7.2;

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28 * s, 0.42 * s, 1.4 * s, 10),
    new THREE.MeshStandardMaterial({ color: 0x4f321e, map: textures.wood, roughness: 0.9 })
  );
  trunk.position.y = 0.7 * s;
  trunk.castShadow = true;
  group.add(trunk);

  const foliageMat = new THREE.MeshStandardMaterial({
    color: 0x16422c,
    roughness: 0.85,
  });
  const snowTrimMat = new THREE.MeshStandardMaterial({
    color: 0xeaf2fb,
    map: textures.snow,
    roughness: 0.75,
  });

  // 5 lush evergreen tiers built into individually swaying bough groups + outer needle clusters
  const boughTiers: Array<{ group: THREE.Group; phase: number; amp: number }> = [];
  const tiers = 5;
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1);
    const radius = (2.6 - t * 1.75) * s;
    const coneH = (2.15 - t * 0.4) * s;
    const y = (1.85 + i * 1.12) * s;

    const tierGroup = new THREE.Group();
    tierGroup.position.y = y;

    const bough = new THREE.Mesh(new THREE.ConeGeometry(radius, coneH, 14), foliageMat);
    bough.rotation.y = i * 0.35;
    bough.castShadow = true;
    bough.receiveShadow = true;
    tierGroup.add(bough);

    // Individual protruding pine-branch leaf tufts around each tier for rich silhouette & animated flutter
    const tuftCount = Math.max(6, 12 - i * 2);
    const tuftMat = new THREE.MeshStandardMaterial({
      color: i % 2 === 0 ? 0x1a4f34 : 0x15432c,
      roughness: 0.84,
    });
    for (let k = 0; k < tuftCount; k++) {
      const ang = (k / tuftCount) * Math.PI * 2 + i * 0.4;
      const tuft = new THREE.Mesh(
        new THREE.ConeGeometry(0.38 * (1 - t * 0.45) * s, 0.95 * (1 - t * 0.35) * s, 6),
        tuftMat
      );
      const rPos = radius * 0.78;
      tuft.position.set(Math.cos(ang) * rPos, -coneH * 0.32, Math.sin(ang) * rPos);
      tuft.rotation.z = -Math.cos(ang) * 0.68;
      tuft.rotation.x = Math.sin(ang) * 0.68;
      tuft.castShadow = true;
      tierGroup.add(tuft);
    }

    // Crisp snow dusting rim on each tier
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.88, 0.075 * s, 6, 18),
      snowTrimMat
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = -coneH * 0.44;
    tierGroup.add(rim);

    group.add(tierGroup);
    boughTiers.push({
      group: tierGroup,
      phase: i * 0.85,
      amp: 0.022 + t * 0.028, // Upper boughs sway slightly more in the winter breeze
    });
  }

  // Spiraling golden garland using TubeGeometry
  const garlandPts: THREE.Vector3[] = [];
  const turns = 4.2;
  for (let i = 0; i <= 64; i++) {
    const p = i / 64;
    const ang = p * Math.PI * 2 * turns;
    const y = (1.3 + p * 5.2) * s;
    const r = (2.32 * (1 - p * 0.82)) * s;
    garlandPts.push(new THREE.Vector3(Math.cos(ang) * r, y, Math.sin(ang) * r));
  }
  const garlandGeo = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(garlandPts),
    72,
    0.045 * s,
    6,
    false
  );
  const garlandMat = new THREE.MeshStandardMaterial({
    color: 0xe9be5f,
    emissive: 0x7c5412,
    emissiveIntensity: 0.35,
    metalness: 0.82,
    roughness: 0.25,
  });
  group.add(new THREE.Mesh(garlandGeo, garlandMat));

  // Instanced twinkling fairy lights (72 bulbs spiraled around the tree)
  const bulbCount = 72;
  const bulbGeo = new THREE.SphereGeometry(0.065 * s, 8, 6);
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const bulbs = new THREE.InstancedMesh(bulbGeo, bulbMat, bulbCount);
  const dummy = new THREE.Object3D();
  const baseBulbColors: THREE.Color[] = [];
  const lightPalette = [0xffe08a, 0xfff5d6, 0xffaa52, 0xff6b52, 0x8fd3ff];
  for (let i = 0; i < bulbCount; i++) {
    const p = i / bulbCount;
    const ang = p * Math.PI * 2 * 5.5 + 0.4;
    const y = (1.35 + p * 5.1) * s;
    const r = (2.38 * (1 - p * 0.82)) * s;
    dummy.position.set(Math.cos(ang) * r, y, Math.sin(ang) * r);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    bulbs.setMatrixAt(i, dummy.matrix);
    const col = new THREE.Color(lightPalette[i % lightPalette.length]);
    baseBulbColors.push(col);
    bulbs.setColorAt(i, col);
  }
  bulbs.computeBoundingSphere();
  group.add(bulbs);

  // Instanced metallic ornaments (36 baubles)
  const ornCount = 36;
  const ornGeo = new THREE.SphereGeometry(0.13 * s, 10, 8);
  const ornMat = new THREE.MeshStandardMaterial({
    roughness: 0.18,
    metalness: 0.88,
  });
  const ornaments = new THREE.InstancedMesh(ornGeo, ornMat, ornCount);
  const ornPalette = [0xc92c3a, 0xe8bc5a, 0x26589e, 0xf2e8d5];
  for (let i = 0; i < ornCount; i++) {
    const p = (i + 0.5) / ornCount;
    const ang = i * 2.39996; // Golden angle distribution
    const y = (1.4 + p * 4.8) * s;
    const r = (2.3 * (1 - p * 0.8)) * s;
    dummy.position.set(Math.cos(ang) * r, y, Math.sin(ang) * r);
    dummy.scale.setScalar(0.85 + (i % 3) * 0.14);
    dummy.updateMatrix();
    ornaments.setMatrixAt(i, dummy.matrix);
    ornaments.setColorAt(i, new THREE.Color(ornPalette[i % ornPalette.length]));
  }
  ornaments.computeBoundingSphere();
  group.add(ornaments);

  // Radiant Star Topper
  const starTopper = new THREE.Group();
  starTopper.position.y = 7.05 * s;
  const starMat = new THREE.MeshStandardMaterial({
    color: 0xfff0b2,
    emissive: 0xffca4a,
    emissiveIntensity: 2.2,
    roughness: 0.18,
    metalness: 0.7,
  });
  const starA = new THREE.Mesh(new THREE.OctahedronGeometry(0.42 * s, 0), starMat);
  const starB = new THREE.Mesh(new THREE.OctahedronGeometry(0.32 * s, 0), starMat);
  starB.rotation.y = Math.PI / 4;
  starB.rotation.x = Math.PI / 4;
  starTopper.add(starA, starB);

  const starGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: textures.softGlow,
      color: 0xffe28a,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  starGlow.scale.set(2.5 * s, 2.5 * s, 1);
  starTopper.add(starGlow);
  group.add(starTopper);

  // Wrapped Gift Boxes beneath the tree
  const giftSpecs: [number, number, number, number, number, number, number][] = [
    [1.6, 0.35, 1.5, 0.72, 0.7, 0.72, 0xa82430],
    [2.25, 0.25, 0.85, 0.56, 0.5, 0.56, 0x224c85],
    [-1.65, 0.32, 1.35, 0.75, 0.64, 0.62, 0x216143],
    [-1.1, 0.24, 1.95, 0.52, 0.48, 0.52, 0xc79238],
    [0.5, 0.28, 2.05, 0.64, 0.56, 0.6, 0x8b2c4e],
    [-2.1, 0.3, -0.7, 0.68, 0.6, 0.68, 0xa82430],
    [1.8, 0.26, -1.2, 0.58, 0.52, 0.58, 0x216143],
  ];
  const ribbonMat = new THREE.MeshStandardMaterial({
    color: 0xf0c96e,
    roughness: 0.28,
    metalness: 0.75,
  });
  for (const [gx, gy, gz, gw, gh, gd, col] of giftSpecs) {
    const gift = new THREE.Group();
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(gw * s, gh * s, gd * s),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.55 })
    );
    box.castShadow = true;
    const ribA = new THREE.Mesh(new THREE.BoxGeometry(gw * 1.03 * s, gh * 1.03 * s, 0.1 * s), ribbonMat);
    const ribB = new THREE.Mesh(new THREE.BoxGeometry(0.1 * s, gh * 1.03 * s, gd * 1.03 * s), ribbonMat);
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.11 * s, 0.03 * s, 6, 10), ribbonMat);
    bow.position.y = gh * 0.54 * s;
    gift.add(box, ribA, ribB, bow);
    gift.position.set(gx * s, gy * s, gz * s);
    gift.rotation.y = gx * 0.6;
    group.add(gift);
  }

  addContactShadow(group, textures, 3.2 * s);

  const _tmpCol = new THREE.Color();
  return {
    group,
    update: (elapsed, reduceMotion) => {
      if (reduceMotion) return;
      starTopper.rotation.y = elapsed * 0.55;
      // Gentle living winter breeze rustling each evergreen bough tier
      for (const tier of boughTiers) {
        tier.group.rotation.z = Math.sin(elapsed * 1.65 + tier.phase) * tier.amp;
        tier.group.rotation.x = Math.cos(elapsed * 1.25 + tier.phase) * tier.amp * 0.75;
      }
      for (let i = 0; i < bulbCount; i++) {
        const twinkle = 0.55 + 0.45 * Math.sin(elapsed * 2.8 + i * 0.9);
        _tmpCol.copy(baseBulbColors[i]).multiplyScalar(twinkle * 1.35);
        bulbs.setColorAt(i, _tmpCol);
      }
      if (bulbs.instanceColor) bulbs.instanceColor.needsUpdate = true;
    },
  };
}

/**
 * Sharply detailed alpine/winter cottage with timber framing, stone foundation,
 * snow-laden eaves, mullioned glowing windows, porch awning, wreath, and
 * festive golden eaves lights.
 */
export function createFestiveCottage(
  textures: ProceduralTextureAtlas,
  scale = 1
): THREE.Group {
  const group = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xdccdb8,
    map: textures.stonePlaster,
    roughness: 0.84,
  });
  const baseStoneMat = new THREE.MeshStandardMaterial({
    color: 0x7e766d,
    map: textures.cobblestone,
    roughness: 0.92,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0xe6effa,
    map: textures.snow,
    roughness: 0.72,
  });
  const roofTimberMat = new THREE.MeshStandardMaterial({
    color: 0x4b2f1c,
    map: textures.wood,
    roughness: 0.82,
  });
  const winMat = new THREE.MeshStandardMaterial({
    color: 0xffe29c,
    emissive: 0xffa838,
    emissiveIntensity: 1.45,
    roughness: 0.25,
  });
  const pineGarlandMat = new THREE.MeshStandardMaterial({
    color: 0x1b5c36,
    roughness: 0.86,
  });

  // Stone foundation plinth
  const foundation = new THREE.Mesh(
    new THREE.BoxGeometry(4.05 * scale, 0.55 * scale, 3.45 * scale),
    baseStoneMat
  );
  foundation.position.y = 0.275 * scale;
  foundation.castShadow = true;
  foundation.receiveShadow = true;
  group.add(foundation);

  // Main plaster wall body
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(3.85 * scale, 2.35 * scale, 3.25 * scale),
    wallMat
  );
  body.position.y = 1.68 * scale;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Crisp half-timber corner & horizontal trim beams
  for (const cx of [-1.92, 1.92]) {
    for (const cz of [-1.62, 1.62]) {
      const post = new THREE.Mesh(
        new THREE.BoxGeometry(0.18 * scale, 2.45 * scale, 0.18 * scale),
        roofTimberMat
      );
      post.position.set(cx * scale, 1.68 * scale, cz * scale);
      group.add(post);
    }
  }
  const eavesTrim = new THREE.Mesh(
    new THREE.BoxGeometry(4.08 * scale, 0.18 * scale, 3.48 * scale),
    roofTimberMat
  );
  eavesTrim.position.y = 2.86 * scale;
  group.add(eavesTrim);

  // Pitched snowy roof + dark wood eaves underside
  const roofUnder = new THREE.Mesh(
    new THREE.ConeGeometry(3.32 * scale, 1.95 * scale, 4),
    roofTimberMat
  );
  roofUnder.rotation.y = Math.PI / 4;
  roofUnder.position.y = 3.74 * scale;
  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(3.36 * scale, 1.98 * scale, 4),
    roofMat
  );
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 3.84 * scale;
  roof.castShadow = true;
  group.add(roofUnder, roof);

  // Stone chimney with snow cap
  const chimney = new THREE.Mesh(
    new THREE.BoxGeometry(0.62 * scale, 1.35 * scale, 0.62 * scale),
    baseStoneMat
  );
  chimney.position.set(1.05 * scale, 4.05 * scale, -0.45 * scale);
  const chimneyCap = new THREE.Mesh(
    new THREE.BoxGeometry(0.74 * scale, 0.16 * scale, 0.74 * scale),
    roofMat
  );
  chimneyCap.position.set(1.05 * scale, 4.78 * scale, -0.45 * scale);
  group.add(chimney, chimneyCap);

  // Framed oak door, snow porch canopy & wreath
  const doorFrame = new THREE.Mesh(
    new THREE.BoxGeometry(1.12 * scale, 1.72 * scale, 0.18 * scale),
    roofTimberMat
  );
  doorFrame.position.set(0, 1.38 * scale, 1.63 * scale);
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(0.9 * scale, 1.56 * scale, 0.12 * scale),
    new THREE.MeshStandardMaterial({ color: 0x6b3e22, map: textures.wood, roughness: 0.8 })
  );
  door.position.set(0, 1.32 * scale, 1.69 * scale);
  const porchAwning = new THREE.Mesh(
    new THREE.BoxGeometry(1.42 * scale, 0.14 * scale, 0.68 * scale),
    roofMat
  );
  porchAwning.position.set(0, 2.34 * scale, 1.94 * scale);
  porchAwning.rotation.x = 0.24;
  group.add(doorFrame, door, porchAwning);

  const wreath = new THREE.Mesh(
    new THREE.TorusGeometry(0.24 * scale, 0.07 * scale, 8, 14),
    pineGarlandMat
  );
  wreath.position.set(0, 1.62 * scale, 1.78 * scale);
  const bow = new THREE.Mesh(
    new THREE.SphereGeometry(0.07 * scale, 8, 6),
    new THREE.MeshStandardMaterial({ color: 0xc82333, roughness: 0.45 })
  );
  bow.position.set(0, 1.39 * scale, 1.82 * scale);
  group.add(wreath, bow);

  // Mullioned warm glowing windows (front & sides) with wood frames & snow sills
  const addWindow = (wx: number, wy: number, wz: number, rotY = 0) => {
    const wg = new THREE.Group();
    wg.position.set(wx * scale, wy * scale, wz * scale);
    wg.rotation.y = rotY;
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(0.84 * scale, 0.92 * scale, 0.12 * scale),
      roofTimberMat
    );
    const pane = new THREE.Mesh(
      new THREE.BoxGeometry(0.68 * scale, 0.76 * scale, 0.14 * scale),
      winMat
    );
    const barV = new THREE.Mesh(
      new THREE.BoxGeometry(0.05 * scale, 0.78 * scale, 0.16 * scale),
      roofTimberMat
    );
    const barH = new THREE.Mesh(
      new THREE.BoxGeometry(0.7 * scale, 0.05 * scale, 0.16 * scale),
      roofTimberMat
    );
    const sill = new THREE.Mesh(
      new THREE.BoxGeometry(0.92 * scale, 0.1 * scale, 0.24 * scale),
      roofMat
    );
    sill.position.y = -0.48 * scale;
    wg.add(frame, pane, barV, barH, sill);
    group.add(wg);
  };

  addWindow(-1.18, 1.72, 1.63, 0);
  addWindow(1.18, 1.72, 1.63, 0);
  addWindow(1.94, 1.72, 0, Math.PI / 2);
  addWindow(-1.94, 1.72, 0, -Math.PI / 2);

  // Festive front eaves pine garland + warm fairy bulbs
  const eavesGarland = new THREE.Mesh(
    new THREE.BoxGeometry(3.9 * scale, 0.16 * scale, 0.18 * scale),
    pineGarlandMat
  );
  eavesGarland.position.set(0, 2.74 * scale, 1.72 * scale);
  group.add(eavesGarland);

  const bulbGeo = new THREE.SphereGeometry(0.055 * scale, 6, 6);
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe294 });
  for (let b = -3; b <= 3; b++) {
    const bulb = new THREE.Mesh(bulbGeo, bulbMat);
    bulb.position.set(b * 0.56 * scale, 2.66 * scale, 1.82 * scale);
    group.add(bulb);
  }

  return group;
}

/**
 * Cheerful festive Snowman with scarf, carrot nose, top hat, and twig arms.
 */
export function createSnowman(textures: ProceduralTextureAtlas, scale = 1): THREE.Group {
  const group = new THREE.Group();
  const snowMat = new THREE.MeshStandardMaterial({
    color: 0xeef5fc,
    map: textures.snow,
    roughness: 0.72,
  });
  const coalMat = new THREE.MeshStandardMaterial({ color: 0x1f222a, roughness: 0.7 });
  const scarfMat = new THREE.MeshStandardMaterial({ color: 0xc22735, roughness: 0.75 });

  const bot = new THREE.Mesh(new THREE.SphereGeometry(0.55 * scale, 14, 12), snowMat);
  bot.position.y = 0.48 * scale;
  bot.castShadow = true;
  const mid = new THREE.Mesh(new THREE.SphereGeometry(0.4 * scale, 14, 12), snowMat);
  mid.position.y = 1.18 * scale;
  mid.castShadow = true;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28 * scale, 14, 12), snowMat);
  head.position.y = 1.72 * scale;
  head.castShadow = true;

  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.26 * scale, 0.075 * scale, 8, 16), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.48 * scale;

  const nose = new THREE.Mesh(
    new THREE.ConeGeometry(0.045 * scale, 0.24 * scale, 7),
    new THREE.MeshStandardMaterial({ color: 0xeb7a26, roughness: 0.6 })
  );
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 1.72 * scale, 0.32 * scale);

  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.32 * scale, 0.32 * scale, 0.05 * scale, 14), coalMat);
  brim.position.y = 1.96 * scale;
  const hatTop = new THREE.Mesh(new THREE.CylinderGeometry(0.2 * scale, 0.22 * scale, 0.36 * scale, 14), coalMat);
  hatTop.position.y = 2.16 * scale;

  for (const by of [1.04, 1.2, 1.34]) {
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.036 * scale, 6, 6), coalMat);
    btn.position.set(0, by * scale, 0.39 * scale);
    group.add(btn);
  }

  group.add(bot, mid, head, scarf, nose, brim, hatTop);
  addContactShadow(group, textures, 0.65 * scale);
  return group;
}

/**
 * Festive striped Candy-Cane light pillar for the Christmas plaza.
 */
export function createCandyCanePost(height = 2.6): THREE.Group {
  const group = new THREE.Group();
  const redMat = new THREE.MeshStandardMaterial({ color: 0xc92534, roughness: 0.35 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf6f3ec, roughness: 0.4 });

  const segs = 10;
  const segH = (height - 0.5) / segs;
  for (let i = 0; i < segs; i++) {
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.085, segH + 0.01, 10),
      i % 2 === 0 ? redMat : whiteMat
    );
    seg.position.y = segH * 0.5 + i * segH;
    seg.castShadow = true;
    group.add(seg);
  }

  const hook = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.082, 8, 16, Math.PI),
    redMat
  );
  hook.position.set(0.24, height - 0.5, 0);
  group.add(hook);
  return group;
}

/**
 * Single wrapped Christmas gift box with ribbon & bow (used for Santa placing gifts).
 */
export function createWrappedGift(color = 0xb82432, size = 0.54): THREE.Group {
  const group = new THREE.Group();
  const box = new THREE.Mesh(
    new THREE.BoxGeometry(size, size * 0.85, size),
    new THREE.MeshStandardMaterial({ color, roughness: 0.48, metalness: 0.08 })
  );
  box.position.y = size * 0.425;
  box.castShadow = true;

  const ribbonMat = new THREE.MeshStandardMaterial({
    color: 0xf4cc6e,
    roughness: 0.24,
    metalness: 0.82,
  });
  const ribA = new THREE.Mesh(
    new THREE.BoxGeometry(size * 1.04, size * 0.88, size * 0.18),
    ribbonMat
  );
  ribA.position.y = size * 0.425;
  const ribB = new THREE.Mesh(
    new THREE.BoxGeometry(size * 0.18, size * 0.88, size * 1.04),
    ribbonMat
  );
  ribB.position.y = size * 0.425;
  const bow = new THREE.Mesh(
    new THREE.TorusGeometry(size * 0.18, size * 0.05, 6, 12),
    ribbonMat
  );
  bow.position.y = size * 0.92;
  group.add(box, ribA, ribB, bow);
  return group;
}

/**
 * Glowing wooden lantern post for streets and snowy squares.
 */
export function createLanternPost(textures: ProceduralTextureAtlas, height = 3.1): THREE.Group {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x4b3320,
    map: textures.wood,
    roughness: 0.88,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x2c2927,
    metalness: 0.75,
    roughness: 0.35,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xffe4a0,
    emissive: 0xffb342,
    emissiveIntensity: 2.3,
    roughness: 0.2,
  });

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, height, 7), woodMat);
  post.position.y = height / 2;
  post.castShadow = true;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.08), ironMat);
  arm.position.set(0.3, height - 0.18, 0);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.14, 6), ironMat);
  cap.position.set(0.56, height - 0.26, 0);
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.1, 0.28, 6), glassMat);
  lantern.position.set(0.56, height - 0.44, 0);

  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: textures.softGlow,
      color: 0xffc864,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  glow.scale.set(1.5, 1.5, 1);
  glow.position.set(0.56, height - 0.44, 0);

  group.add(post, arm, cap, lantern, glow);
  return group;
}

/**
 * Cluster of flickering wax candles for warm intimate scenes.
 */
export function createCandleCluster(textures: ProceduralTextureAtlas): {
  group: THREE.Group;
  update: (elapsed: number, reduceMotion: boolean) => void;
} {
  const group = new THREE.Group();
  const waxMat = new THREE.MeshStandardMaterial({ color: 0xf4ead4, roughness: 0.65 });
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffd268 });
  const flames: THREE.Mesh[] = [];

  const specs: [number, number, number][] = [
    [0, 0.42, 0],
    [0.14, 0.3, 0.09],
    [-0.13, 0.24, 0.08],
  ];
  for (const [cx, ch, cz] of specs) {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.052, ch, 8), waxMat);
    body.position.set(cx, ch / 2, cz);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.1, 6), flameMat);
    flame.position.set(cx, ch + 0.06, cz);
    group.add(body, flame);
    flames.push(flame);
  }

  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: textures.softGlow,
      color: 0xffc45a,
      transparent: true,
      opacity: 0.6,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  glow.scale.set(1.1, 1.1, 1);
  glow.position.set(0, 0.45, 0);
  group.add(glow);

  return {
    group,
    update: (elapsed, reduceMotion) => {
      if (reduceMotion) return;
      flames.forEach((f, idx) => {
        f.scale.y = 0.9 + Math.sin(elapsed * 12 + idx * 2.1) * 0.18;
      });
    },
  };
}

/**
 * Floating luminous parchment scroll representing Caesar Augustus's Decree.
 */
export function createImperialScroll(textures: ProceduralTextureAtlas): {
  group: THREE.Group;
  update: (elapsed: number, reduceMotion: boolean) => void;
} {
  const group = new THREE.Group();
  const paperMat = new THREE.MeshStandardMaterial({
    map: textures.scroll,
    emissive: 0xffe0a6,
    emissiveIntensity: 0.35,
    roughness: 0.65,
    side: THREE.DoubleSide,
  });
  const rodMat = new THREE.MeshStandardMaterial({
    color: 0xc99642,
    metalness: 0.78,
    roughness: 0.28,
  });

  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1.3), paperMat);
  const topRod = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.26, 10), rodMat);
  topRod.rotation.z = Math.PI / 2;
  topRod.position.y = 0.66;
  const botRod = topRod.clone();
  botRod.position.y = -0.66;

  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: textures.softGlow,
      color: 0xffd98a,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  halo.scale.set(2.4, 2.6, 1);
  halo.position.z = -0.08;

  group.add(sheet, topRod, botRod, halo);

  return {
    group,
    update: (elapsed, reduceMotion) => {
      if (reduceMotion) return;
      group.position.y += Math.sin(elapsed * 1.6) * 0.0025;
      group.rotation.y = Math.sin(elapsed * 0.7) * 0.22;
    },
  };
}

/**
 * Interactive 3D Hotspot marker (glowing golden crystal core + soft outer ring
 * + invisible enlarged raycast hit proxy on layer 1 for effortless tapping/hover).
 */
export function createHotspotMarker(
  data: HotspotData,
  textures: ProceduralTextureAtlas
): HotspotMeshHandle {
  const group = new THREE.Group();
  group.position.set(...data.position);

  const coreMat = new THREE.MeshBasicMaterial({
    color: 0xffecaa,
    transparent: true,
    opacity: 0.95,
  });
  const coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), coreMat);
  group.add(coreMesh);

  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xffcf6a,
    transparent: true,
    opacity: 0.75,
    side: THREE.DoubleSide,
  });
  const ringMesh = new THREE.Mesh(new THREE.RingGeometry(0.24, 0.31, 24), ringMat);
  group.add(ringMesh);

  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: textures.softGlow,
      color: 0xffd570,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  glow.scale.set(1.15, 1.15, 1);
  group.add(glow);

  // Invisible generous raycast target on layer 1
  const hitMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.62, 10, 8),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitMesh.layers.set(1);
  hitMesh.userData.hotspotId = data.id;
  group.add(hitMesh);

  return {
    data,
    group,
    hitMesh,
    coreMesh,
    ringMesh,
    baseY: data.position[1],
  };
}

/**
 * Slender Mediterranean Cypress Tree common across the Judean & Galilean hills.
 */
export function createCypressTree(
  textures: ProceduralTextureAtlas,
  scale = 1
): THREE.Group {
  const group = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x5c432e,
    map: textures.wood,
    roughness: 0.92,
  });
  const needleMat = new THREE.MeshStandardMaterial({
    color: 0x2e4a29,
    roughness: 0.86,
  });

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11 * scale, 0.19 * scale, 1.3 * scale, 7),
    trunkMat
  );
  trunk.position.y = 0.65 * scale;
  trunk.castShadow = true;
  group.add(trunk);

  const tiers: [number, number, number][] = [
    [0.72, 2.2, 2.0],
    [0.58, 2.1, 3.1],
    [0.42, 1.9, 4.15],
    [0.24, 1.4, 5.05],
  ];
  for (const [r, h, y] of tiers) {
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(r * scale, h * scale, 8),
      needleMat
    );
    cone.position.y = y * scale;
    cone.castShadow = true;
    cone.receiveShadow = true;
    group.add(cone);
  }

  addContactShadow(group, textures, 0.9 * scale);
  return group;
}

/**
 * Terrain-conforming Judean pathway or cobblestone street route with optional
 * limestone border curbs along both edges.
 */
export function createPathwayRoute(opts: {
  points: [number, number][];
  width: number;
  heightAt: (x: number, z: number) => number;
  map: THREE.Texture;
  color?: number;
  samples?: number;
  borderStones?: boolean;
  yOffset?: number;
}): THREE.Group {
  const group = new THREE.Group();
  const curvePts = opts.points.map(
    ([x, z]) => new THREE.Vector3(x, 0, z)
  );
  const curve = new THREE.CatmullRomCurve3(curvePts);
  const samples = opts.samples ?? 64;
  const halfW = opts.width * 0.5;
  const yOff = opts.yOffset ?? 0.045;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  let accumDist = 0;
  let prevCenter: THREE.Vector3 | null = null;
  const stonePositions: Array<{ x: number; y: number; z: number; rot: number; sc: number }> = [];

  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const p = curve.getPoint(t);
    const tangent = curve.getTangent(t).normalize();
    const normalX = -tangent.z;
    const normalZ = tangent.x;

    if (prevCenter) {
      accumDist += p.distanceTo(prevCenter);
    }
    prevCenter = p.clone();

    const lx = p.x + normalX * halfW;
    const lz = p.z + normalZ * halfW;
    const rx = p.x - normalX * halfW;
    const rz = p.z - normalZ * halfW;

    const ly = opts.heightAt(lx, lz) + yOff;
    const ry = opts.heightAt(rx, rz) + yOff;

    positions.push(lx, ly, lz, rx, ry, rz);
    const vCoord = accumDist * 0.35;
    uvs.push(0, vCoord, 1, vCoord);

    if (i < samples) {
      const base = i * 2;
      indices.push(base, base + 2, base + 1);
      indices.push(base + 1, base + 2, base + 3);
    }

    if (opts.borderStones && i % 2 === 0) {
      const rot = Math.atan2(tangent.x, tangent.z);
      for (const side of [-1, 1]) {
        const sx = p.x + normalX * (halfW + 0.14) * side;
        const sz = p.z + normalZ * (halfW + 0.14) * side;
        stonePositions.push({
          x: sx,
          y: opts.heightAt(sx, sz) + 0.05,
          z: sz,
          rot: rot + ((i + side) % 3) * 0.25,
          sc: 0.75 + ((i * 7 + (side > 0 ? 3 : 1)) % 5) * 0.1,
        });
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    color: opts.color ?? 0xa68e6c,
    map: opts.map,
    roughness: 0.95,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });

  const roadMesh = new THREE.Mesh(geo, mat);
  roadMesh.receiveShadow = true;
  group.add(roadMesh);

  if (opts.borderStones && stonePositions.length > 0) {
    const stoneInst = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(0.18, 0),
      new THREE.MeshStandardMaterial({ color: 0xb6a892, roughness: 0.94 }),
      stonePositions.length
    );
    const dummy = new THREE.Object3D();
    for (let i = 0; i < stonePositions.length; i++) {
      const s = stonePositions[i];
      dummy.position.set(s.x, s.y, s.z);
      dummy.rotation.set(0.1, s.rot, 0.1);
      dummy.scale.set(s.sc * 1.15, s.sc * 0.55, s.sc * 1.4);
      dummy.updateMatrix();
      stoneInst.setMatrixAt(i, dummy.matrix);
    }
    stoneInst.receiveShadow = true;
    stoneInst.castShadow = true;
    group.add(stoneInst);
  }

  return group;
}

/**
 * Instanced 3D hillside grass tufts & low wild shrubs / wildflowers
 * distributed naturally across Judean slopes while skipping roads & plazas.
 */
export function createGrassField(opts: {
  count: number;
  spreadX: number;
  spreadZ: number;
  heightAt: (x: number, z: number) => number;
  avoidFn?: (x: number, z: number) => boolean;
  tintPalette?: number[];
  shrubCount?: number;
  seed?: number;
}): THREE.Group {
  const group = new THREE.Group();
  let s = (opts.seed ?? 733) % 2147483647;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  // Crossed three-blade grass tuft geometry
  const bladeA = new THREE.ConeGeometry(0.055, 0.34, 4);
  bladeA.translate(0, 0.16, 0);
  const tuftGeo = bladeA;

  const tuftMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.9,
  });

  const palette = opts.tintPalette ?? [0x5d783d, 0x6c8747, 0x4b6432, 0x7a904e, 0x62733d];
  const placed: Array<{ x: number; y: number; z: number; sc: number; ry: number; tilt: number }> = [];
  let tries = 0;
  while (placed.length < opts.count && tries < opts.count * 5) {
    tries++;
    const x = (rand() - 0.5) * opts.spreadX;
    const z = (rand() - 0.5) * opts.spreadZ;
    if (opts.avoidFn?.(x, z)) continue;
    placed.push({
      x,
      y: opts.heightAt(x, z),
      z,
      sc: 0.65 + rand() * 0.95,
      ry: rand() * Math.PI * 2,
      tilt: (rand() - 0.5) * 0.24,
    });
  }

  if (placed.length > 0) {
    const inst = new THREE.InstancedMesh(tuftGeo, tuftMat, placed.length);
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    for (let i = 0; i < placed.length; i++) {
      const p = placed[i];
      dummy.position.set(p.x, p.y - 0.02, p.z);
      dummy.rotation.set(p.tilt, p.ry, p.tilt * 0.6);
      dummy.scale.set(p.sc * 1.2, p.sc, p.sc * 1.2);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
      col.setHex(palette[i % palette.length]);
      inst.setColorAt(i, col);
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.receiveShadow = true;
    group.add(inst);
  }

  const shrubTarget = opts.shrubCount ?? Math.floor(opts.count * 0.08);
  if (shrubTarget > 0) {
    const shrubGeo = new THREE.DodecahedronGeometry(0.28, 0);
    const shrubMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92 });
    const shrubs: Array<{ x: number; y: number; z: number; sc: number; ry: number }> = [];
    let sTries = 0;
    while (shrubs.length < shrubTarget && sTries < shrubTarget * 6) {
      sTries++;
      const x = (rand() - 0.5) * opts.spreadX;
      const z = (rand() - 0.5) * opts.spreadZ;
      if (opts.avoidFn?.(x, z)) continue;
      shrubs.push({
        x,
        y: opts.heightAt(x, z),
        z,
        sc: 0.7 + rand() * 0.9,
        ry: rand() * Math.PI * 2,
      });
    }
    if (shrubs.length > 0) {
      const shrubInst = new THREE.InstancedMesh(shrubGeo, shrubMat, shrubs.length);
      const dummy = new THREE.Object3D();
      const col = new THREE.Color();
      const shrubCols = [0x4c6835, 0x5d7640, 0x3e592d, 0x738248];
      for (let i = 0; i < shrubs.length; i++) {
        const sh = shrubs[i];
        dummy.position.set(sh.x, sh.y + 0.14 * sh.sc, sh.z);
        dummy.rotation.set(0, sh.ry, 0);
        dummy.scale.set(sh.sc * 1.25, sh.sc * 0.75, sh.sc * 1.15);
        dummy.updateMatrix();
        shrubInst.setMatrixAt(i, dummy.matrix);
        col.setHex(shrubCols[i % shrubCols.length]);
        shrubInst.setColorAt(i, col);
      }
      shrubInst.instanceMatrix.needsUpdate = true;
      if (shrubInst.instanceColor) shrubInst.instanceColor.needsUpdate = true;
      shrubInst.castShadow = true;
      shrubInst.receiveShadow = true;
      group.add(shrubInst);
    }
  }

  return group;
}

/**
 * Low Judean dry-stone terraced wall / pasture boundary wall.
 */
export function createStoneWall(
  textures: ProceduralTextureAtlas,
  length = 5.0,
  height = 0.85
): THREE.Group {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xc2b298,
    map: textures.stonePlaster,
    roughness: 0.95,
  });

  const mainWall = new THREE.Mesh(
    new THREE.BoxGeometry(length, height, 0.42),
    stoneMat
  );
  mainWall.position.y = height * 0.5;
  mainWall.castShadow = true;
  mainWall.receiveShadow = true;
  group.add(mainWall);

  // Capstone course along the top for rustic limestone character
  const segCount = Math.max(3, Math.floor(length / 0.85));
  const segW = length / segCount;
  for (let i = 0; i < segCount; i++) {
    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(segW - 0.06, 0.14, 0.48),
      stoneMat
    );
    cap.position.set(-length * 0.5 + segW * (i + 0.5), height + 0.05, 0);
    cap.rotation.y = ((i % 3) - 1) * 0.03;
    cap.castShadow = true;
    cap.receiveShadow = true;
    group.add(cap);
  }

  return group;
}

/**
 * Traditional Judean village stone well with wooden A-frame & bucket.
 */
export function createStoneWell(textures: ProceduralTextureAtlas): THREE.Group {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xc0ae93,
    map: textures.stonePlaster,
    roughness: 0.94,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x684528,
    map: textures.wood,
    roughness: 0.88,
  });

  const curb = new THREE.Mesh(
    new THREE.CylinderGeometry(0.82, 0.9, 0.82, 14),
    stoneMat
  );
  curb.position.y = 0.41;
  curb.castShadow = true;
  curb.receiveShadow = true;
  group.add(curb);

  const water = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.62, 0.06, 12),
    new THREE.MeshStandardMaterial({ color: 0x264b5e, roughness: 0.25, metalness: 0.2 })
  );
  water.position.y = 0.81;
  group.add(water);

  for (const sx of [-0.68, 0.68]) {
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.07, 1.55, 6),
      woodMat
    );
    post.position.set(sx, 1.48, 0);
    post.castShadow = true;
    group.add(post);
  }

  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 1.6, 6),
    woodMat
  );
  beam.rotation.z = Math.PI / 2;
  beam.position.y = 2.15;
  beam.castShadow = true;
  group.add(beam);

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(1.15, 0.55, 4),
    new THREE.MeshStandardMaterial({
      color: 0xb9914b,
      map: textures.straw,
      roughness: 0.95,
    })
  );
  roof.position.y = 2.48;
  roof.rotation.y = Math.PI * 0.25;
  roof.castShadow = true;
  group.add(roof);

  addContactShadow(group, textures, 1.15);
  return group;
}

/**
 * Wooden village handcart with barrels/amphorae for town lanes & roadside scenes.
 */
export function createVillageCart(textures: ProceduralTextureAtlas): THREE.Group {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x6f4a2b,
    map: textures.wood,
    roughness: 0.88,
  });

  const bed = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.14, 0.95), woodMat);
  bed.position.set(0, 0.44, 0);
  bed.castShadow = true;
  group.add(bed);

  for (const sz of [-0.44, 0.44]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.34, 0.07), woodMat);
    rail.position.set(0, 0.66, sz);
    rail.castShadow = true;
    group.add(rail);

    const wheel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.34, 0.34, 0.08, 12),
      woodMat
    );
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(-0.15, 0.34, sz * 1.15);
    wheel.castShadow = true;
    group.add(wheel);
  }

  for (const sz of [-0.28, 0.28]) {
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.07, 0.07), woodMat);
    handle.position.set(1.15, 0.42, sz);
    handle.rotation.z = -0.14;
    group.add(handle);
  }

  const sackMat = new THREE.MeshStandardMaterial({
    color: 0xbda174,
    map: textures.fabric,
    roughness: 0.95,
  });
  const sack1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 1), sackMat);
  sack1.scale.set(1.2, 0.8, 1.0);
  sack1.position.set(-0.25, 0.66, -0.12);
  const sack2 = sack1.clone();
  sack2.position.set(0.22, 0.64, 0.14);
  group.add(sack1, sack2);

  addContactShadow(group, textures, 1.15);
  return group;
}
