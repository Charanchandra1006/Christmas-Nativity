import * as THREE from 'three';
import { BaseScene } from './BaseScene';
import {
  createProceduralSky,
  createStarfield,
  createCelestialAurora,
  createFloatingMotes,
} from '../procedural/skyAndParticles';
import {
  createHumanFigure,
  createAngelFigure,
  createSheep,
} from '../procedural/characters';
import {
  createTerrain,
  createCampfire,
  createJudeanHouse,
  createOliveTree,
  createCypressTree,
  createPathwayRoute,
  createGrassField,
  createStoneWall,
  createStoneWell,
} from '../procedural/props';

/**
 * Scene 6: The Shepherds & the Angels (Judean Hillside, Deep Night)
 * Shepherds with staffs gather by a crackling campfire with their sheep while
 * the full 360° heavens open with shimmering aurora curtains and a glorious
 * choir of 36 instanced radiant angels singing across the sky.
 */
export class Scene6ShepherdsAngels extends BaseScene {
  public build(): void {
    this.fogColor = 0x071024;
    this.fogDensity = 0.013;

    const sky = createProceduralSky({
      topColor: 0x030817,
      midColor: 0x0b1a3d,
      horizonColor: 0x1b2f57,
      groundColor: 0x060b14,
      sunDir: [0, 0.72, -0.68],
      sunColor: 0xffdf90,
      sunIntensity: 0.48,
    });
    this.root.add(sky.mesh);

    const stars = createStarfield(1100, 125, 0.04);
    this.root.add(stars.group);
    this.updaters.push((dt, el, rm) => stars.update(dt, el, rm));

    // Shimmering aurora veil filling the upper 360° sky dome
    const aurora = createCelestialAurora();
    this.root.add(aurora.mesh);
    this.updaters.push((_dt, el, rm) => aurora.update(el, rm));

    // Rolling green Judean pasture hillside outside Bethlehem
    const terrain = createTerrain({
      size: 145,
      segments: 76,
      color: 0x4e683b,
      map: this.textures.grass,
      roughness: 0.94,
      heightFn: (x, z) => {
        const d = Math.hypot(x, z);
        const plateau = THREE.MathUtils.smoothstep(d, 4.5, 14);
        const slope =
          Math.sin(x * 0.06) * 2.1 +
          Math.cos(z * 0.065) * 1.9 -
          Math.max(0, -z - 8) * 0.14;
        return slope * plateau;
      },
    });
    this.root.add(terrain.mesh);

    // Winding shepherd footpath leading down the grassy hillside toward Bethlehem in the valley
    const valleyPath = createPathwayRoute({
      points: [
        [2.2, -1.8],
        [6.0, -7.2],
        [10.2, -13.5],
        [15.2, -21.0],
      ],
      width: 1.65,
      heightAt: terrain.heightAt,
      map: this.textures.dirtPath,
      color: 0x877559,
      samples: 44,
      borderStones: true,
      yOffset: 0.035,
    });
    this.root.add(valleyPath);

    // Secondary ridge trail across the sheep pasture
    const ridgeTrail = createPathwayRoute({
      points: [
        [-14.5, 3.8],
        [-7.5, 2.2],
        [-3.6, 4.6],
        [4.8, 6.2],
        [12.0, 5.0],
      ],
      width: 1.4,
      heightAt: terrain.heightAt,
      map: this.textures.dirtPath,
      color: 0x7e6c52,
      samples: 42,
      borderStones: false,
      yOffset: 0.035,
    });
    this.root.add(ridgeTrail);

    // Dry-stone sheepfold walls, stone well, olive & cypress trees & grassy meadow tufts
    for (const [wx, wz, len, rot] of [
      [-6.4, -2.5, 5.2, 0.72],
      [-5.6, 4.8, 4.6, -0.4],
      [6.5, 2.8, 4.4, 0.55],
    ]) {
      const wall = createStoneWall(this.textures, len, 0.75);
      wall.position.set(wx, terrain.heightAt(wx, wz) - 0.04, wz);
      wall.rotation.y = rot;
      this.root.add(wall);
    }

    const pastureWell = createStoneWell(this.textures);
    pastureWell.position.set(-7.6, terrain.heightAt(-7.6, 0.8), 0.8);
    this.root.add(pastureWell);

    for (const [ox, oz, sc] of [
      [-9.5, -5.2, 1.05],
      [8.8, -3.6, 1.1],
      [-10.2, 7.6, 0.95],
      [9.4, 7.4, 1.0],
    ]) {
      const olive = createOliveTree(this.textures, sc);
      olive.position.set(ox, terrain.heightAt(ox, oz) - 0.05, oz);
      this.root.add(olive);
      this.addSway(olive, 0.022, 1.15);
    }

    for (const [cx, cz, sc] of [
      [-12.5, -1.5, 1.15],
      [12.2, -9.5, 1.2],
      [13.8, -19.2, 1.15],
    ]) {
      const cypress = createCypressTree(this.textures, sc);
      cypress.position.set(cx, terrain.heightAt(cx, cz) - 0.05, cz);
      this.root.add(cypress);
      this.addSway(cypress, 0.02, 1.0);
    }

    const pastureGrass = createGrassField({
      count: 420,
      shrubCount: 40,
      spreadX: 44,
      spreadZ: 40,
      heightAt: terrain.heightAt,
      avoidFn: (x, z) =>
        Math.hypot(x - 0.2, z - 1.6) < 2.4 ||
        Math.hypot(x + 7.6, z - 0.8) < 1.6 ||
        Math.hypot(x - 16, z + 24) < 5.0,
      tintPalette: [0x516e3a, 0x628044, 0x425b30, 0x6f874a],
      seed: 604,
    });
    this.root.add(pastureGrass);

    // Crackling Shepherd's Campfire
    const campfire = createCampfire(this.textures);
    campfire.group.position.set(0.2, terrain.heightAt(0.2, 1.6), 1.6);
    this.root.add(campfire.group);
    this.updaters.push((_dt, el, rm) => campfire.update(el, rm));

    // Six Shepherds (including a young shepherd boy) with staffs looking upward in awe
    const shepherdSpecs: [number, number, number, number, number, 'awe' | 'pointing' | 'prayer'][] = [
      [-2.1, 1.2, 2.55, 0x6f5a44, 1.68, 'awe'],
      [2.25, 0.8, -2.4, 0x5c4b3c, 1.7, 'pointing'],
      [-0.6, 3.3, 3.0, 0x7c6348, 1.66, 'awe'],
      [-3.3, 2.8, 2.45, 0x544638, 1.62, 'prayer'],
      [3.4, 2.5, -2.6, 0x765c42, 1.66, 'awe'],
      [1.2, 3.5, -2.9, 0x876c50, 1.32, 'awe'], // Young shepherd boy
    ];
    for (const [sx, sz, rot, robeCol, ht, gesture] of shepherdSpecs) {
      const sh = createHumanFigure(this.textures, {
        robeColor: robeCol,
        cloakColor: 0x3d3025,
        headscarfColor: 0xc2b093,
        height: ht,
        hasStaff: ht > 1.5,
        hasBeard: ht > 1.5,
        armGesture: gesture,
      });
      sh.group.position.set(sx, terrain.heightAt(sx, sz), sz);
      sh.group.rotation.y = rot;
      this.root.add(sh.group);
      this.actors.push(sh);
    }

    // Flock of Sheep scattered peacefully around the hillside
    const sheepCoords: [number, number, number, boolean][] = [
      [-3.6, 0.4, 0.8, false],
      [-4.4, 2.2, 1.7, true],
      [-2.8, -1.6, 2.2, false],
      [3.5, 2.4, -1.3, true],
      [4.2, -0.4, -2.5, false],
      [1.8, -2.4, -0.6, false],
      [-1.1, -3.2, 0.5, true],
      [5.4, 1.2, -1.9, false],
    ];
    for (const [sx, sz, rot, lying] of sheepCoords) {
      const sheep = createSheep(this.textures, lying);
      sheep.group.position.set(sx, terrain.heightAt(sx, sz), sz);
      sheep.group.rotation.y = rot;
      this.root.add(sheep.group);
      this.actors.push(sheep);
    }

    // Herald Angel leading the heavenly host high above the hill
    const herald = createAngelFigure(this.textures, { scale: 1.45, withRays: true });
    herald.group.position.set(0, 6.2, -6.5);
    herald.group.rotation.y = 0.06;
    this.root.add(herald.group);
    this.actors.push(herald);

    // Instanced Heavenly Choir of 36 luminous winged angel figures arching across the 360° sky!
    const choirCount = 36;
    const bodyGeo = new THREE.ConeGeometry(0.28, 1.35, 8);
    const bodyMat = new THREE.MeshBasicMaterial({
      color: 0xfff5d4,
      transparent: true,
      opacity: 0.92,
    });
    const choirBodies = new THREE.InstancedMesh(bodyGeo, bodyMat, choirCount);

    const wingGeo = new THREE.PlaneGeometry(1.55, 0.65);
    const wingMat = new THREE.MeshBasicMaterial({
      color: 0xffdf8c,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const choirWings = new THREE.InstancedMesh(wingGeo, wingMat, choirCount);

    const choirBase: Array<{ angle: number; radius: number; y: number; speed: number; phase: number; sc: number }> = [];
    const dummy = new THREE.Object3D();

    for (let i = 0; i < choirCount; i++) {
      const ring = i < 20 ? 0 : 1;
      const idx = ring === 0 ? i : i - 20;
      const total = ring === 0 ? 20 : 16;
      const angle = (idx / total) * Math.PI * 2;
      const radius = ring === 0 ? 11.5 + (i % 3) * 1.4 : 18.5 + (i % 3) * 1.8;
      const y = ring === 0 ? 8.2 + Math.sin(angle * 2) * 1.8 : 11.8 + Math.cos(angle * 3) * 2.0;
      const sc = 0.85 + (i % 4) * 0.16;
      choirBase.push({
        angle,
        radius,
        y,
        speed: ring === 0 ? 0.08 : -0.06,
        phase: i * 0.7,
        sc,
      });
    }

    const updateChoir = (elapsed: number, reduceMotion: boolean) => {
      const t = reduceMotion ? 0 : elapsed;
      for (let i = 0; i < choirCount; i++) {
        const c = choirBase[i];
        const ang = c.angle + t * c.speed;
        const x = Math.cos(ang) * c.radius;
        const z = Math.sin(ang) * c.radius - 2.0;
        const y = c.y + Math.sin(t * 1.4 + c.phase) * 0.5;

        dummy.position.set(x, y, z);
        dummy.lookAt(0, 2, 0);
        dummy.scale.setScalar(c.sc);
        dummy.updateMatrix();
        choirBodies.setMatrixAt(i, dummy.matrix);

        dummy.scale.set(c.sc * (0.9 + Math.sin(t * 2.6 + c.phase) * 0.18), c.sc, c.sc);
        dummy.updateMatrix();
        choirWings.setMatrixAt(i, dummy.matrix);
      }
      choirBodies.instanceMatrix.needsUpdate = true;
      choirWings.instanceMatrix.needsUpdate = true;
    };

    updateChoir(0, false);
    choirBodies.frustumCulled = false;
    choirWings.frustumCulled = false;
    this.root.add(choirBodies, choirWings);
    this.updaters.push((_dt, el, rm) => updateChoir(el, rm));

    // Distant warm glow of Bethlehem nestled in the green valley below
    const bethGroup = new THREE.Group();
    bethGroup.position.set(16, terrain.heightAt(16, -24) - 0.5, -24);
    for (const [bx, bz, bh] of [
      [0, 0, 2.2],
      [-2.4, 0.8, 1.9],
      [2.2, -0.5, 2.4],
      [-0.8, -2.1, 2.6],
      [3.4, 1.3, 2.0],
    ]) {
      const h = createJudeanHouse(this.textures, {
        width: 2.6,
        height: bh,
        depth: 2.4,
        wallColor: 0xbba381,
        hasDoor: false,
      });
      h.position.set(bx, 0, bz);
      bethGroup.add(h);
    }
    this.root.add(bethGroup);

    // Rising campfire embers + descending celestial light motes
    const embers = createFloatingMotes({
      count: 65,
      spreadX: 2.2,
      spreadY: 4.5,
      spreadZ: 2.2,
      center: [0.2, 2.2, 1.6],
      color: 0xff9a38,
      size: 3.4,
      riseSpeed: 0.72,
    });
    this.root.add(embers.points);
    this.updaters.push((dt, el, rm) => embers.update(dt, el, rm));

    const celestialMotes = createFloatingMotes({
      count: 150,
      spreadX: 26,
      spreadY: 14,
      spreadZ: 24,
      center: [0, 8.0, -3],
      color: 0xffe69c,
      size: 4.6,
      riseSpeed: 0.16,
    });
    this.root.add(celestialMotes.points);
    this.updaters.push((dt, el, rm) => celestialMotes.update(dt, el, rm));

    // Lighting: Celestial golden glow from the opened heavens + warm campfire + moonlight
    this.root.add(new THREE.HemisphereLight(0x7499d9, 0x201d18, 0.6));

    const heavenLight = new THREE.DirectionalLight(0xffe5a0, 1.18);
    heavenLight.position.set(0, 22, -10);
    heavenLight.castShadow = true;
    heavenLight.shadow.mapSize.set(1024, 1024);
    heavenLight.shadow.camera.left = -16;
    heavenLight.shadow.camera.right = 16;
    heavenLight.shadow.camera.top = 16;
    heavenLight.shadow.camera.bottom = -16;
    heavenLight.shadow.bias = -0.0005;
    heavenLight.shadow.normalBias = 0.02;
    this.root.add(heavenLight);
  }
}
