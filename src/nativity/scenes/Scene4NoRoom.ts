import * as THREE from 'three';
import { BaseScene } from './BaseScene';
import {
  createProceduralSky,
  createStarfield,
  createFloatingMotes,
} from '../procedural/skyAndParticles';
import { createHumanFigure, createDonkey } from '../procedural/characters';
import {
  createTerrain,
  createJudeanHouse,
  createLanternPost,
  createStableStructure,
  createOliveTree,
  createCypressTree,
  createPathwayRoute,
  createGrassField,
  createStoneWall,
  createStoneWell,
  createVillageCart,
} from '../procedural/props';

/**
 * Scene 4: "No Room at the Inn" (Bethlehem Streets, Starry Night)
 * Cobblestone street lined with warm lantern-lit limestone dwellings and
 * star-lit rooftops in 360°. Joseph stands before the closed inn doorway as
 * the innkeeper gestures toward a softly glowing stable down the side lane.
 */
export class Scene4NoRoom extends BaseScene {
  public build(): void {
    this.fogColor = 0x0b1224;
    this.fogDensity = 0.018;

    const sky = createProceduralSky({
      topColor: 0x040916,
      midColor: 0x0e1933,
      horizonColor: 0x202d4a,
      groundColor: 0x0b101d,
      sunDir: [0.3, 0.55, -0.8],
      sunColor: 0xbcd6ff,
      sunIntensity: 0.3,
    });
    this.root.add(sky.mesh);

    const stars = createStarfield(900, 120, 0.08);
    this.root.add(stars.group);
    this.updaters.push((dt, el, rm) => stars.update(dt, el, rm));

    // Rolling green Judean hillside perimeter around Bethlehem town
    const terrain = createTerrain({
      size: 125,
      segments: 60,
      color: 0x455635,
      map: this.textures.grass,
      roughness: 0.94,
      heightFn: (x, z) => {
        const d = Math.hypot(x, z);
        if (d < 11.5) return 0;
        return Math.min(4.2, (d - 11.5) * 0.11) * (0.65 + 0.35 * Math.sin(x * 0.1));
      },
    });
    this.root.add(terrain.mesh);

    // Cobblestone town square & branching Bethlehem street routes
    const townPlaza = new THREE.Mesh(
      new THREE.CylinderGeometry(8.5, 9.0, 0.05, 32),
      new THREE.MeshStandardMaterial({
        color: 0x676056,
        map: this.textures.cobblestone,
        roughness: 0.9,
      })
    );
    townPlaza.position.y = 0.01;
    townPlaza.receiveShadow = true;
    this.root.add(townPlaza);

    // Side route leading directly toward the glowing stable down the lane
    const stableLane = createPathwayRoute({
      points: [
        [1.2, 0.2],
        [3.2, -3.5],
        [4.8, -6.8],
        [5.4, -9.2],
      ],
      width: 2.3,
      heightAt: terrain.heightAt,
      map: this.textures.cobblestone,
      color: 0x736b60,
      samples: 36,
      borderStones: true,
      yOffset: 0.035,
    });
    this.root.add(stableLane);

    // Main hillside entry road curving out from the town square
    const townEntryRoad = createPathwayRoute({
      points: [
        [-2.0, 4.5],
        [-0.4, 9.2],
        [1.6, 15.5],
        [4.2, 23.0],
      ],
      width: 2.7,
      heightAt: terrain.heightAt,
      map: this.textures.cobblestone,
      color: 0x6b6359,
      samples: 40,
      borderStones: true,
      yOffset: 0.035,
    });
    this.root.add(townEntryRoad);

    // West hillside footpath winding past the houses
    const westAlley = createPathwayRoute({
      points: [
        [-5.2, 0.8],
        [-10.2, 1.4],
        [-15.5, 3.2],
      ],
      width: 1.7,
      heightAt: terrain.heightAt,
      map: this.textures.dirtPath,
      color: 0x87755b,
      samples: 24,
      borderStones: true,
      yOffset: 0.035,
    });
    this.root.add(westAlley);

    // Main Bethlehem Inn (front-left hero building)
    const inn = createJudeanHouse(this.textures, {
      width: 6.2,
      height: 4.5,
      depth: 4.6,
      wallColor: 0xd4be9b,
      hasGlowWindows: true,
      hasDoor: true,
      hasStairs: true,
    });
    inn.position.set(-2.4, 0, -4.4);
    inn.rotation.y = 0.22;
    this.root.add(inn);

    // Hanging wooden Inn sign bracket + glowing porch lantern
    const woodMat = new THREE.MeshStandardMaterial({
      color: 0x52361f,
      map: this.textures.wood,
      roughness: 0.86,
    });
    const signBoard = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.55, 0.08), woodMat);
    signBoard.position.set(-0.6, 2.75, -1.85);
    signBoard.rotation.y = 0.22;
    this.root.add(signBoard);

    // Surrounding 360° Bethlehem stone town buildings with glowing windows
    const townSpecs: [number, number, number, number, number, number][] = [
      [-8.5, -2.5, 0.85, 4.6, 3.6, 4.0],
      [-8.8, 4.5, 1.35, 4.4, 3.2, 3.8],
      [-4.2, 9.6, 2.4, 5.0, 3.5, 4.0],
      [3.8, 9.8, 3.1, 4.8, 3.3, 4.0],
      [8.6, 4.8, -1.5, 4.6, 3.8, 4.2],
      [8.4, -2.2, -1.1, 4.4, 3.4, 4.0],
      [-8.0, -9.5, 0.3, 5.2, 4.2, 4.0],
    ];
    for (const [bx, bz, rot, bw, bh, bd] of townSpecs) {
      const house = createJudeanHouse(this.textures, {
        width: bw,
        height: bh,
        depth: bd,
        wallColor: 0xcab28e,
        hasGlowWindows: true,
        hasDoor: true,
      });
      house.position.set(bx, terrain.heightAt(bx, bz) - 0.08, bz);
      house.rotation.y = rot;
      this.root.add(house);
    }

    // Distant warmly lit stable glimpsed down the right-hand lane
    const farStable = createStableStructure(this.textures);
    farStable.scale.setScalar(0.68);
    farStable.position.set(5.4, 0, -9.2);
    farStable.rotation.y = -0.35;
    this.root.add(farStable);

    const stableBeacon = new THREE.PointLight(0xffbd59, 8.5, 14, 1.4);
    stableBeacon.position.set(5.2, 1.8, -8.5);
    this.root.add(stableBeacon);
    this.addFlickerLight(stableBeacon, 6.2);

    // Nearby Bethlehem surroundings: town stone well, market cart, stone walls, olive & cypress trees, hillside grass
    const well = createStoneWell(this.textures);
    well.position.set(4.1, 0.02, 2.2);
    this.root.add(well);

    const cart = createVillageCart(this.textures);
    cart.position.set(-4.9, 0.02, -1.8);
    cart.rotation.y = 0.75;
    this.root.add(cart);

    for (const [wx, wz, len, rot] of [
      [-6.8, -6.2, 4.4, 0.45],
      [7.2, -5.8, 4.0, -0.6],
      [-6.6, 7.2, 4.8, 0.8],
      [6.8, 7.6, 4.6, -0.7],
    ]) {
      const wall = createStoneWall(this.textures, len, 0.8);
      wall.position.set(wx, terrain.heightAt(wx, wz) - 0.02, wz);
      wall.rotation.y = rot;
      this.root.add(wall);
    }

    for (const [ox, oz, sc] of [
      [-11.8, -6.2, 1.0],
      [11.4, -7.4, 1.05],
      [10.2, 9.2, 0.95],
    ]) {
      const olive = createOliveTree(this.textures, sc);
      olive.position.set(ox, terrain.heightAt(ox, oz) - 0.05, oz);
      this.root.add(olive);
      this.addSway(olive, 0.02, 1.1);
    }

    for (const [cx, cz, sc] of [
      [-11.5, 2.2, 1.1],
      [2.2, -12.6, 1.15],
      [12.8, 1.8, 1.05],
    ]) {
      const cypress = createCypressTree(this.textures, sc);
      cypress.position.set(cx, terrain.heightAt(cx, cz) - 0.05, cz);
      this.root.add(cypress);
      this.addSway(cypress, 0.02, 1.0);
    }

    const outerGrass = createGrassField({
      count: 260,
      shrubCount: 28,
      spreadX: 44,
      spreadZ: 44,
      heightAt: terrain.heightAt,
      avoidFn: (x, z) =>
        Math.hypot(x, z) < 9.5 ||
        Math.hypot(x - 5.4, z + 9.2) < 3.6 ||
        (Math.abs(x) < 2.2 && z > 4),
      tintPalette: [0x4c6634, 0x5c773f, 0x3e542a, 0x677c43],
      seed: 402,
    });
    this.root.add(outerGrass);

    // Warm street lantern posts along the cobblestone lane
    for (const [lx, lz, rot] of [
      [3.1, -0.6, Math.PI],
      [-5.1, 1.5, 0.3],
      [4.2, 5.2, -2.5],
      [2.8, -5.8, -1.6],
    ]) {
      const lp = createLanternPost(this.textures, 3.1);
      lp.position.set(lx, 0, lz);
      lp.rotation.y = rot;
      this.root.add(lp);
    }

    // Innkeeper standing by the inn doorway gesturing gently toward the stable path
    const innkeeper = createHumanFigure(this.textures, {
      robeColor: 0x6b3f36,
      cloakColor: 0x3b2a24,
      headscarfColor: 0x997c5c,
      height: 1.66,
      hasBeard: true,
      armGesture: 'pointing',
    });
    innkeeper.group.position.set(-1.55, 0, -1.8);
    innkeeper.group.rotation.y = 0.65;
    this.root.add(innkeeper.group);
    this.actors.push(innkeeper);

    // Joseph standing earnestly in front of the inn
    const joseph = createHumanFigure(this.textures, {
      robeColor: 0x76573b,
      cloakColor: 0x4e3927,
      headscarfColor: 0xcbb692,
      height: 1.72,
      hasStaff: true,
      hasBeard: true,
    });
    joseph.group.position.set(-0.6, 0, -0.35);
    joseph.group.rotation.y = -2.6;
    this.root.add(joseph.group);
    this.actors.push(joseph);

    // Mary waiting beside the faithful donkey
    const mary = createHumanFigure(this.textures, {
      robeColor: 0xebe2d2,
      cloakColor: 0x2e558a,
      headscarfColor: 0xf4eee0,
      height: 1.56,
      armGesture: 'prayer',
    });
    mary.group.position.set(0.85, 0, 0.6);
    mary.group.rotation.y = -2.2;
    this.root.add(mary.group);
    this.actors.push(mary);

    const donkey = createDonkey(this.textures, { withSaddle: true, walking: false });
    donkey.group.position.set(1.85, 0, 1.35);
    donkey.group.rotation.y = -2.4;
    this.root.add(donkey.group);
    this.actors.push(donkey);

    // Bustling Bethlehem townspeople & census travelers across the 360° street
    const townspeople: Array<[number, number, number, number, number, number, boolean, 'neutral' | 'pointing']> = [
      [-4.6, 0.2, 0.9, 0x5c4a3c, 0x3b2d24, 1.68, true, 'neutral'],
      [-5.1, 1.2, 2.1, 0x8a5b44, 0x54382c, 1.54, false, 'neutral'],
      [3.9, 1.4, -1.8, 0x4c5a6e, 0x2f3a47, 1.7, true, 'pointing'],
      [4.5, 2.3, -2.5, 0x7b4c42, 0x4a2e28, 1.56, false, 'neutral'],
      [-1.8, 5.2, 2.8, 0x6b563c, 0x443525, 1.66, true, 'neutral'],
      [-0.7, 5.5, -2.2, 0x916e4e, 0x5b4430, 1.52, false, 'neutral'],
      [5.4, -2.6, -1.2, 0x624d3f, 0x3b2f26, 1.64, false, 'neutral'],
    ];
    for (const [tx, tz, rot, robe, cloak, ht, staff, gesture] of townspeople) {
      const villager = createHumanFigure(this.textures, {
        robeColor: robe,
        cloakColor: cloak,
        headscarfColor: 0xcab492,
        height: ht,
        hasStaff: staff,
        hasBeard: staff,
        armGesture: gesture,
      });
      villager.group.position.set(tx, 0, tz);
      villager.group.rotation.y = rot;
      this.root.add(villager.group);
      this.actors.push(villager);
    }

    // Subtle warm lantern motes in the night air
    const motes = createFloatingMotes({
      count: 75,
      spreadX: 14,
      spreadY: 5,
      spreadZ: 14,
      center: [0, 2.4, -1],
      color: 0xffcf7d,
      size: 3.2,
      riseSpeed: 0.16,
    });
    this.root.add(motes.points);
    this.updaters.push((dt, el, rm) => motes.update(dt, el, rm));

    // Lighting (balanced for crisp midnight-blue & warm-lantern contrast)
    this.root.add(new THREE.HemisphereLight(0x4a6499, 0x201914, 0.56));

    const moon = new THREE.DirectionalLight(0xa3c2f5, 0.85);
    moon.position.set(12, 20, 10);
    moon.castShadow = true;
    moon.shadow.mapSize.set(1024, 1024);
    moon.shadow.bias = -0.0005;
    moon.shadow.normalBias = 0.02;
    this.root.add(moon);

    const innLamp = new THREE.PointLight(0xffa842, 7.2, 15, 1.55);
    innLamp.position.set(-1.3, 2.4, -1.6);
    this.root.add(innLamp);
    this.addFlickerLight(innLamp, 7.8);

    const streetLamp = new THREE.PointLight(0xffb44c, 5.6, 14, 1.55);
    streetLamp.position.set(2.6, 2.7, -0.5);
    this.root.add(streetLamp);
    this.addFlickerLight(streetLamp, 6.4);
  }
}
