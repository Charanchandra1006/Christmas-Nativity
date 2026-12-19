import * as THREE from 'three';
import { BaseScene } from './BaseScene';
import {
  createProceduralSky,
  createStarfield,
  createFloatingMotes,
} from '../procedural/skyAndParticles';
import { createHumanFigure, createAngelFigure } from '../procedural/characters';
import {
  createTerrain,
  createJudeanHouse,
  createOliveTree,
  createCypressTree,
  createPathwayRoute,
  createGrassField,
  createStoneWell,
  createVillageCart,
  createCandleCluster,
} from '../procedural/props';

/**
 * Scene 1: The Annunciation (Nazareth, Warm Dusk)
 * A humble Galilean stone-and-clay house with a walled courtyard, olive tree,
 * warm oil lamp glow, Mary in prayerful awe, and the luminous Angel Gabriel
 * descending in golden light rays.
 */
export class Scene1Annunciation extends BaseScene {
  public build(): void {
    this.fogColor = 0x2a2033;
    this.fogDensity = 0.015;

    // Warm violet-amber Galilean dusk sky
    const sky = createProceduralSky({
      topColor: 0x101632,
      midColor: 0x3b2848,
      horizonColor: 0xb86646,
      groundColor: 0x24191e,
      sunDir: [-0.65, 0.1, -0.75],
      sunColor: 0xffb36c,
      sunIntensity: 0.65,
    });
    this.root.add(sky.mesh);

    const stars = createStarfield(450, 120, 0.2);
    this.root.add(stars.group);
    this.updaters.push((dt, el, rm) => stars.update(dt, el, rm));

    // Rolling green hills of Nazareth beyond the courtyard
    const terrain = createTerrain({
      size: 130,
      segments: 68,
      color: 0x5c6e3f,
      map: this.textures.grass,
      roughness: 0.94,
      heightFn: (x, z) => {
        const d = Math.hypot(x, z);
        if (d < 8.5) return 0;
        const t = Math.min(1, (d - 8.5) / 14);
        return (Math.sin(x * 0.07) * 2.2 + Math.cos(z * 0.06) * 2.0 + 1.4) * t;
      },
    });
    this.root.add(terrain.mesh);

    // Winding village lane leading past the courtyard & toward the distant Nazareth houses
    const villageLane = createPathwayRoute({
      points: [
        [5.2, -1.8],
        [8.5, -5.2],
        [11.8, -8.8],
      ],
      width: 2.0,
      heightAt: terrain.heightAt,
      map: this.textures.dirtPath,
      color: 0x998365,
      samples: 28,
      borderStones: true,
      yOffset: 0.035,
    });
    this.root.add(villageLane);

    const frontPath = createPathwayRoute({
      points: [
        [0.4, 6.2],
        [-1.8, 10.5],
        [-4.5, 16.5],
      ],
      width: 1.85,
      heightAt: terrain.heightAt,
      map: this.textures.cobblestone,
      color: 0x8c7f6c,
      samples: 24,
      borderStones: true,
      yOffset: 0.035,
    });
    this.root.add(frontPath);

    // Flagstone courtyard floor
    const courtyard = new THREE.Mesh(
      new THREE.CylinderGeometry(7.2, 7.6, 0.1, 24),
      new THREE.MeshStandardMaterial({
        color: 0xbda788,
        map: this.textures.cobblestone,
        roughness: 0.9,
      })
    );
    courtyard.position.y = 0.02;
    courtyard.receiveShadow = true;
    this.root.add(courtyard);

    // Humble Nazareth stone-and-clay house
    const home = createJudeanHouse(this.textures, {
      width: 5.4,
      height: 3.4,
      depth: 4.2,
      wallColor: 0xd9c3a0,
      hasGlowWindows: true,
      hasDoor: true,
      hasStairs: true,
    });
    home.position.set(-4.2, 0.04, -3.4);
    home.rotation.y = 0.42;
    this.root.add(home);

    // Low limestone courtyard garden wall wrapping behind
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0xcab391,
      map: this.textures.stonePlaster,
      roughness: 0.92,
    });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(9.5, 1.15, 0.45), wallMat);
    backWall.position.set(1.8, 0.58, -4.6);
    backWall.rotation.y = -0.22;
    backWall.castShadow = true;
    backWall.receiveShadow = true;
    this.root.add(backWall);

    // Neighboring village houses in the distance for 360° depth
    for (const [hx, hz, rot, sc] of [
      [11.5, -10.5, -0.5, 0.9],
      [-12.5, 6.2, 1.2, 0.85],
      [9.2, 9.8, 2.4, 0.88],
    ]) {
      const nh = createJudeanHouse(this.textures, {
        width: 4.2 * sc,
        height: 3.0 * sc,
        depth: 3.6 * sc,
        wallColor: 0xc9b08e,
      });
      nh.position.set(hx, terrain.heightAt(hx, hz) - 0.15, hz);
      nh.rotation.y = rot;
      this.root.add(nh);
    }

    // Gnarled Galilean Olive Tree overhanging the courtyard
    const olive = createOliveTree(this.textures, 1.15);
    olive.position.set(4.1, 0.06, -2.5);
    this.root.add(olive);
    this.addSway(olive, 0.02, 1.1);

    // Distant olive & cypress grove + village stone well, cart & hillside grass tufts
    for (const [ox, oz, s] of [
      [-9.5, -7.5, 0.95],
      [8.5, 2.5, 0.85],
      [-5.5, 9.5, 1.05],
    ]) {
      const ot = createOliveTree(this.textures, s);
      ot.position.set(ox, terrain.heightAt(ox, oz) - 0.05, oz);
      this.root.add(ot);
    }

    for (const [cx, cz, sc] of [
      [11.8, -5.8, 1.1],
      [-11.5, -2.5, 1.05],
    ]) {
      const cypress = createCypressTree(this.textures, sc);
      cypress.position.set(cx, terrain.heightAt(cx, cz) - 0.05, cz);
      this.root.add(cypress);
      this.addSway(cypress, 0.02, 1.0);
    }

    const courtyardWell = createStoneWell(this.textures);
    courtyardWell.position.set(5.4, 0.05, 1.8);
    this.root.add(courtyardWell);

    const cart = createVillageCart(this.textures);
    cart.position.set(-5.8, 0.05, 4.4);
    cart.rotation.y = -0.5;
    this.root.add(cart);

    const hillsGrass = createGrassField({
      count: 320,
      shrubCount: 32,
      spreadX: 42,
      spreadZ: 42,
      heightAt: terrain.heightAt,
      avoidFn: (x, z) => Math.hypot(x, z) < 8.2,
      tintPalette: [0x58713c, 0x678146, 0x485f31, 0x73884c],
      seed: 101,
    });
    this.root.add(hillsGrass);

    // Terracotta clay water jars & stone well bench
    const clayMat = new THREE.MeshStandardMaterial({ color: 0xb06b49, roughness: 0.78 });
    const jarPts = [
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(0.14, 0),
      new THREE.Vector2(0.24, 0.28),
      new THREE.Vector2(0.11, 0.52),
      new THREE.Vector2(0.15, 0.62),
    ];
    const jarGeo = new THREE.LatheGeometry(jarPts, 12);
    for (const [jx, jz, sc] of [
      [-2.9, 1.2, 1.0],
      [-3.35, 0.72, 0.78],
      [2.9, -2.8, 0.9],
    ]) {
      const jar = new THREE.Mesh(jarGeo, clayMat);
      jar.position.set(jx, 0.06, jz);
      jar.scale.setScalar(sc);
      jar.castShadow = true;
      this.root.add(jar);
    }

    // Warm oil lamp / candle stand on stone plinth
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.68, 8), wallMat);
    plinth.position.set(-2.3, 0.38, -0.9);
    this.root.add(plinth);
    const lamp = createCandleCluster(this.textures);
    lamp.group.position.set(-2.3, 0.72, -0.9);
    this.root.add(lamp.group);
    this.updaters.push((_dt, el, rm) => lamp.update(el, rm));

    // Mary in humble blue-and-cream robes in prayerful reverence
    const mary = createHumanFigure(this.textures, {
      robeColor: 0xe9e0d2,
      cloakColor: 0x2d5488,
      headscarfColor: 0xf4eee2,
      height: 1.56,
      kneeling: true,
      armGesture: 'prayer',
    });
    mary.group.position.set(-1.45, 0.06, 0.35);
    mary.group.rotation.y = 1.12;
    this.root.add(mary.group);
    this.actors.push(mary);

    // Radiant Angel Gabriel descending before Mary with golden light rays
    const gabriel = createAngelFigure(this.textures, { scale: 1.15, withRays: true });
    gabriel.group.position.set(1.45, 0.65, -0.4);
    gabriel.group.rotation.y = -1.2;
    this.root.add(gabriel.group);
    this.actors.push(gabriel);

    // Floating golden light motes swirling between Gabriel and Mary
    const motes = createFloatingMotes({
      count: 130,
      spreadX: 8,
      spreadY: 6.5,
      spreadZ: 7,
      center: [0.4, 2.5, -0.2],
      color: 0xffe49e,
      size: 4.5,
      riseSpeed: 0.32,
    });
    this.root.add(motes.points);
    this.updaters.push((dt, el, rm) => motes.update(dt, el, rm));

    // Quiet Nazareth villagers walking along the distant village lane at dusk
    for (const [vx, vz, rot, robe] of [
      [8.2, -5.8, -1.8, 0x6b513b],
      [9.1, -5.2, -2.1, 0x855a45],
    ]) {
      const v = createHumanFigure(this.textures, {
        robeColor: robe,
        cloakColor: 0x453428,
        headscarfColor: 0xcab391,
        height: 1.58,
      });
      v.group.position.set(vx, terrain.heightAt(vx, vz), vz);
      v.group.rotation.y = rot;
      this.root.add(v.group);
      this.actors.push(v);
    }

    // Lighting: warm dusk rim + luminous golden radiance around Gabriel + flickering oil lamp
    this.root.add(new THREE.HemisphereLight(0x6b6a96, 0x30231a, 0.58));

    const duskKey = new THREE.DirectionalLight(0xffb57a, 1.05);
    duskKey.position.set(-12, 10, -14);
    duskKey.castShadow = true;
    duskKey.shadow.mapSize.set(1024, 1024);
    duskKey.shadow.camera.left = -14;
    duskKey.shadow.camera.right = 14;
    duskKey.shadow.camera.top = 14;
    duskKey.shadow.camera.bottom = -14;
    duskKey.shadow.bias = -0.0005;
    duskKey.shadow.normalBias = 0.02;
    this.root.add(duskKey);

    const gabrielLight = new THREE.PointLight(0xffdf94, 7.6, 15, 1.5);
    gabrielLight.position.set(1.35, 2.6, -0.2);
    this.root.add(gabrielLight);
    this.addFlickerLight(gabrielLight, 3.0);

    const lampLight = new THREE.PointLight(0xff9c38, 4.4, 10, 1.6);
    lampLight.position.set(-2.3, 1.25, -0.9);
    this.root.add(lampLight);
    this.addFlickerLight(lampLight, 9.5);
  }
}
