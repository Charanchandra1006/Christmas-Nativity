import * as THREE from 'three';
import { BaseScene } from './BaseScene';
import {
  createProceduralSky,
  createStarfield,
  createStarOfBethlehem,
  createFloatingMotes,
} from '../procedural/skyAndParticles';
import {
  createHumanFigure,
  createBabyJesusInManger,
  createDonkey,
  createOx,
  createSheep,
} from '../procedural/characters';
import {
  createTerrain,
  createStableStructure,
  createCandleCluster,
  createOliveTree,
  createCypressTree,
  createPathwayRoute,
  createGrassField,
  createStoneWall,
  createStoneWell,
  createLanternPost,
  createJudeanHouse,
} from '../procedural/props';

/**
 * Scene 5: The Birth in the Stable (Sacred Night — Emotional Centerpiece)
 * Intimate timber-and-stone stable with thatched roof, golden hay, radiant
 * glowing manger with swaddled Baby Jesus, Mary and Joseph in tender wonder,
 * ox, donkey, and resting sheep bathed in warm flickering candle/lantern light
 * and floating golden dust motes.
 */
export class Scene5StableBirth extends BaseScene {
  public build(): void {
    this.fogColor = 0x091021;
    this.fogDensity = 0.017;

    const sky = createProceduralSky({
      topColor: 0x030712,
      midColor: 0x0a142a,
      horizonColor: 0x1a2642,
      groundColor: 0x0a0d16,
      sunDir: [0, 0.52, -0.85],
      sunColor: 0xffe49c,
      sunIntensity: 0.42,
    });
    this.root.add(sky.mesh);

    const stars = createStarfield(1000, 120, 0.05);
    this.root.add(stars.group);
    this.updaters.push((dt, el, rm) => stars.update(dt, el, rm));

    // Lush green Judean hillside pasture around the Bethlehem stable
    const terrain = createTerrain({
      size: 130,
      segments: 68,
      color: 0x4b5f38,
      map: this.textures.grass,
      roughness: 0.94,
      heightFn: (x, z) => {
        const d = Math.hypot(x, z);
        if (d < 7.8) return 0;
        const t = Math.min(1, (d - 7.8) / 14);
        return (Math.sin(x * 0.08) * 1.6 + Math.cos(z * 0.07) * 1.5) * t;
      },
    });
    this.root.add(terrain.mesh);

    // Winding stone-bordered pathway leading from Bethlehem village up to the stable courtyard
    const stableApproach = createPathwayRoute({
      points: [
        [0, 2.2],
        [0.8, 5.8],
        [3.2, 10.5],
        [7.5, 16.5],
      ],
      width: 2.2,
      heightAt: terrain.heightAt,
      map: this.textures.cobblestone,
      color: 0x766c5f,
      samples: 40,
      borderStones: true,
      yOffset: 0.035,
    });
    this.root.add(stableApproach);

    // Shepherd trail curving from the eastern pastures toward the stable
    const pastureTrail = createPathwayRoute({
      points: [
        [-3.4, 2.6],
        [-7.2, 4.4],
        [-12.5, 7.6],
      ],
      width: 1.5,
      heightAt: terrain.heightAt,
      map: this.textures.dirtPath,
      color: 0x89765a,
      samples: 28,
      borderStones: false,
      yOffset: 0.035,
    });
    this.root.add(pastureTrail);

    // Warm golden straw carpet inside the stable
    const strawFloor = new THREE.Mesh(
      new THREE.CylinderGeometry(3.8, 4.1, 0.06, 20),
      new THREE.MeshStandardMaterial({
        color: 0xcba152,
        map: this.textures.straw,
        roughness: 0.96,
      })
    );
    strawFloor.position.set(0, 0.03, -0.2);
    strawFloor.receiveShadow = true;
    this.root.add(strawFloor);

    // The Bethlehem Stable
    const stable = createStableStructure(this.textures);
    stable.position.set(0, 0, -0.5);
    this.root.add(stable);

    // Emotional centerpiece: Swaddled Baby Jesus in the glowing manger
    const manger = createBabyJesusInManger(this.textures);
    manger.group.position.set(0, 0.06, 0.2);
    this.root.add(manger.group);
    this.actors.push(manger);

    // Mary kneeling lovingly on the left of the manger
    const mary = createHumanFigure(this.textures, {
      robeColor: 0xefe6d6,
      cloakColor: 0x2c568c,
      headscarfColor: 0xf6f0e4,
      height: 1.56,
      kneeling: true,
      armGesture: 'prayer',
    });
    mary.group.position.set(-1.25, 0.06, -0.15);
    mary.group.rotation.y = 1.25;
    this.root.add(mary.group);
    this.actors.push(mary);

    // Joseph standing/leaning gently with his staff behind Mary
    const joseph = createHumanFigure(this.textures, {
      robeColor: 0x76573b,
      cloakColor: 0x4b3624,
      headscarfColor: 0xcab48f,
      height: 1.72,
      hasStaff: true,
      hasBeard: true,
    });
    joseph.group.position.set(-1.82, 0.06, -0.92);
    joseph.group.rotation.y = 0.85;
    this.root.add(joseph.group);
    this.actors.push(joseph);

    // Gentle resting Ox on the right side
    const ox = createOx(this.textures, true);
    ox.group.position.set(2.15, 0.06, -0.85);
    ox.group.rotation.y = -2.4;
    this.root.add(ox.group);
    this.actors.push(ox);

    // Faithful Donkey standing peacefully behind right
    const donkey = createDonkey(this.textures, { withSaddle: false, walking: false });
    donkey.group.position.set(1.45, 0.06, -1.9);
    donkey.group.rotation.y = -1.95;
    this.root.add(donkey.group);
    this.actors.push(donkey);

    // Resting & standing Sheep near the front edges
    const sheep1 = createSheep(this.textures, true);
    sheep1.group.position.set(1.95, 0.06, 1.05);
    sheep1.group.rotation.y = -2.7;
    this.root.add(sheep1.group);
    this.actors.push(sheep1);

    const sheep2 = createSheep(this.textures, false);
    sheep2.group.position.set(-2.35, 0.06, 1.35);
    sheep2.group.rotation.y = 0.55;
    this.root.add(sheep2.group);
    this.actors.push(sheep2);

    // Flickering warm candle clusters flanking the stable entrance
    for (const [cx, cz] of [
      [-1.05, 1.15],
      [1.15, 1.0],
      [-2.95, 1.7],
      [2.85, 1.65],
    ]) {
      const candles = createCandleCluster(this.textures);
      candles.group.position.set(cx, 0.06, cz);
      this.root.add(candles.group);
      this.updaters.push((_dt, el, rm) => candles.update(el, rm));
    }

    // Outside 360° Bethlehem hillside backdrop: olive & cypress trees, stone walls, well, grass tufts & town houses
    for (const [oxPos, ozPos, sc] of [
      [-8.5, -5.5, 1.1],
      [9.0, -4.5, 1.0],
      [-7.5, 8.2, 0.95],
      [8.6, 5.4, 1.05],
    ]) {
      const tree = createOliveTree(this.textures, sc);
      tree.position.set(oxPos, terrain.heightAt(oxPos, ozPos) - 0.05, ozPos);
      this.root.add(tree);
      this.addSway(tree, 0.02, 1.0);
    }

    for (const [cx, cz, sc] of [
      [-10.8, -1.8, 1.1],
      [11.2, -9.2, 1.18],
      [-5.2, -10.8, 1.05],
    ]) {
      const cypress = createCypressTree(this.textures, sc);
      cypress.position.set(cx, terrain.heightAt(cx, cz) - 0.05, cz);
      this.root.add(cypress);
      this.addSway(cypress, 0.02, 1.0);
    }

    // Dry-stone pasture walls & nearby water trough / stone well + roadside lantern
    for (const [wx, wz, len, rot] of [
      [-6.8, -1.8, 4.6, 0.48],
      [6.9, -1.2, 4.4, -0.45],
      [-6.2, 6.2, 4.2, -0.35],
    ]) {
      const wall = createStoneWall(this.textures, len, 0.78);
      wall.position.set(wx, terrain.heightAt(wx, wz) - 0.04, wz);
      wall.rotation.y = rot;
      this.root.add(wall);
    }

    const courtyardWell = createStoneWell(this.textures);
    courtyardWell.position.set(-5.8, terrain.heightAt(-5.8, 2.2), 2.2);
    this.root.add(courtyardWell);

    const pathLantern = createLanternPost(this.textures, 2.8);
    pathLantern.position.set(2.4, terrain.heightAt(2.4, 6.4), 6.4);
    pathLantern.rotation.y = -0.6;
    this.root.add(pathLantern);

    const grassField = createGrassField({
      count: 340,
      shrubCount: 36,
      spreadX: 40,
      spreadZ: 38,
      heightAt: terrain.heightAt,
      avoidFn: (x, z) =>
        Math.hypot(x, z + 0.2) < 5.0 ||
        Math.hypot(x + 5.8, z - 2.2) < 1.6 ||
        (z > 2 && Math.abs(x - (z - 2) * 0.45) < 1.6),
      tintPalette: [0x4c6835, 0x5d7840, 0x3d552b, 0x6b8247],
      seed: 503,
    });
    this.root.add(grassField);

    for (const [hx, hz, ry] of [
      [-14, -14, 0.5],
      [13, -15, -0.4],
      [15, 10, -2.2],
      [-13, 12, 1.9],
    ]) {
      const h = createJudeanHouse(this.textures, {
        width: 4.0,
        height: 3.0,
        depth: 3.4,
        wallColor: 0xbfa987,
        hasGlowWindows: true,
      });
      h.position.set(hx, terrain.heightAt(hx, hz) - 0.15, hz);
      h.rotation.y = ry;
      this.root.add(h);
    }

    // Floating golden dust motes rising gently from the manger glow
    const motes = createFloatingMotes({
      count: 145,
      spreadX: 7.5,
      spreadY: 4.5,
      spreadZ: 6.5,
      center: [0, 2.0, 0],
      color: 0xffe296,
      size: 4.3,
      riseSpeed: 0.24,
    });
    this.root.add(motes.points);
    this.updaters.push((dt, el, rm) => motes.update(dt, el, rm));

    // Three humble shepherds arriving & kneeling reverently near the stable entrance
    const visitingShepherds: Array<[number, number, number, number, boolean]> = [
      [-3.15, 2.35, 2.35, 0x695541, true],
      [3.2, 2.1, -2.4, 0x5c4c3d, true],
      [2.55, 2.95, -2.65, 0x765e46, false],
    ];
    for (const [sx, sz, rot, robe, kneeling] of visitingShepherds) {
      const sh = createHumanFigure(this.textures, {
        robeColor: robe,
        cloakColor: 0x3c2e22,
        headscarfColor: 0xc4b090,
        height: 1.64,
        kneeling,
        hasStaff: !kneeling,
        hasBeard: true,
        armGesture: 'prayer',
      });
      sh.group.position.set(sx, 0.05, sz);
      sh.group.rotation.y = rot;
      this.root.add(sh.group);
      this.actors.push(sh);
    }

    // Luminous Star of Bethlehem shining serenely above the stable roof
    const stableStar = createStarOfBethlehem(9.5);
    stableStar.group.scale.setScalar(0.65);
    stableStar.group.position.set(0, 9.8, -0.8);
    this.root.add(stableStar.group);
    this.updaters.push((_dt, el, rm, cam) => stableStar.update(el, cam, rm));

    // Lighting: Intimate golden manger radiance + warm lantern glow + soft cool moonlight
    this.root.add(new THREE.HemisphereLight(0x466094, 0x291c12, 0.48));

    const moonLight = new THREE.DirectionalLight(0x96b8f0, 0.72);
    moonLight.position.set(-10, 16, 12);
    moonLight.castShadow = true;
    moonLight.shadow.mapSize.set(1024, 1024);
    moonLight.shadow.camera.left = -12;
    moonLight.shadow.camera.right = 12;
    moonLight.shadow.camera.top = 12;
    moonLight.shadow.camera.bottom = -12;
    moonLight.shadow.bias = -0.0005;
    moonLight.shadow.normalBias = 0.02;
    this.root.add(moonLight);

    // Radiant golden core light emanating directly from the manger (crisp, not blown out)
    const mangerLight = new THREE.PointLight(0xffcf6e, 7.6, 13, 1.55);
    mangerLight.position.set(0, 1.05, 0.2);
    this.root.add(mangerLight);
    this.addFlickerLight(mangerLight, 4.2);

    // Overhead hanging lantern warm wash
    const lanternLight = new THREE.PointLight(0xffa742, 4.8, 12, 1.55);
    lanternLight.position.set(0, 2.55, 1.85);
    this.root.add(lanternLight);
    this.addFlickerLight(lanternLight, 7.8);
  }
}
