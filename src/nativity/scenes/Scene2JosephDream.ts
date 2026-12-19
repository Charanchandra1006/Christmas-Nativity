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
  createImperialScroll,
  createCandleCluster,
  createOliveTree,
  createCypressTree,
  createPathwayRoute,
  createGrassField,
  createStoneWall,
} from '../procedural/props';

/**
 * Scene 2: Joseph's Dream & The Decree (Nazareth, Starlit Night)
 * Joseph rests asleep in a serene stone rooftop alcove under the stars while
 * a luminous dream-angel appears in a soft cloud of celestial light, and Caesar
 * Augustus's glowing parchment decree hovers beside an archway opening to the road.
 */
export class Scene2JosephDream extends BaseScene {
  public build(): void {
    this.fogColor = 0x081024;
    this.fogDensity = 0.016;

    const sky = createProceduralSky({
      topColor: 0x040917,
      midColor: 0x0b1630,
      horizonColor: 0x1a2847,
      groundColor: 0x070d1a,
      sunDir: [0.4, 0.45, -0.8],
      sunColor: 0xb7d4ff,
      sunIntensity: 0.35,
    });
    this.root.add(sky.mesh);

    const stars = createStarfield(900, 120, 0.06);
    this.root.add(stars.group);
    this.updaters.push((dt, el, rm) => stars.update(dt, el, rm));

    const terrain = createTerrain({
      size: 130,
      segments: 64,
      color: 0x465836,
      map: this.textures.grass,
      roughness: 0.94,
      heightFn: (x, z) => {
        const d = Math.hypot(x, z);
        if (d < 8) return 0;
        const t = Math.min(1, (d - 8) / 14);
        return (Math.sin(x * 0.07) * 1.8 + Math.cos(z * 0.08) * 1.8) * t;
      },
    });
    this.root.add(terrain.mesh);

    // Elevated limestone sleeping terrace / open chamber floor
    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0xc2b093,
      map: this.textures.stonePlaster,
      roughness: 0.92,
    });
    const woodMat = new THREE.MeshStandardMaterial({
      color: 0x624227,
      map: this.textures.wood,
      roughness: 0.86,
    });

    const floor = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.24, 7.6), stoneMat);
    floor.position.set(0, 0.12, -0.4);
    floor.receiveShadow = true;
    this.root.add(floor);

    // Open stone archway framing the night road & stars behind Joseph
    const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(1.4, 3.6, 0.65), stoneMat);
    leftPillar.position.set(-3.2, 1.9, -3.6);
    leftPillar.castShadow = true;
    const rightPillar = leftPillar.clone();
    rightPillar.position.x = 3.2;
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.55, 0.72), stoneMat);
    lintel.position.set(0, 3.85, -3.6);
    lintel.castShadow = true;
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.55, 3.1, 6.8), stoneMat);
    sideWall.position.set(-4.35, 1.65, -0.4);
    sideWall.castShadow = true;
    sideWall.receiveShadow = true;
    this.root.add(leftPillar, rightPillar, lintel, sideWall);

    // Carpenter's wooden workbench with timber planks & chisel mallet
    const benchTop = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.14, 0.82), woodMat);
    benchTop.position.set(-3.2, 0.96, -1.6);
    benchTop.castShadow = true;
    for (const [lx, lz] of [
      [-0.8, -0.32],
      [0.8, -0.32],
      [-0.8, 0.32],
      [0.8, 0.32],
    ]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.76, 0.12), woodMat);
      leg.position.set(-3.2 + lx, 0.58, -1.6 + lz);
      this.root.add(leg);
    }
    const plank = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.06, 0.24), woodMat);
    plank.position.set(-3.15, 1.06, -1.55);
    plank.rotation.y = 0.14;
    this.root.add(benchTop, plank);

    // Woven sleeping mat & Joseph resting peacefully
    const matMesh = new THREE.Mesh(
      new THREE.BoxGeometry(2.15, 0.08, 1.15),
      new THREE.MeshStandardMaterial({
        color: 0x7d4c35,
        map: this.textures.fabric,
        roughness: 0.92,
      })
    );
    matMesh.position.set(-0.35, 0.28, -0.3);
    matMesh.receiveShadow = true;
    this.root.add(matMesh);

    const joseph = createHumanFigure(this.textures, {
      robeColor: 0x75573c,
      cloakColor: 0x453528,
      lying: true,
      height: 1.72,
    });
    joseph.group.position.set(-0.35, 0.32, -0.3);
    this.root.add(joseph.group);
    this.actors.push(joseph);

    // Warm bedside candle / oil lamp
    const lamp = createCandleCluster(this.textures);
    lamp.group.position.set(-1.9, 0.24, 0.6);
    this.root.add(lamp.group);
    this.updaters.push((_dt, el, rm) => lamp.update(el, rm));

    // Luminous Dream-Angel hovering in a soft cloud of celestial mist above Joseph
    const dreamAngel = createAngelFigure(this.textures, { scale: 0.92, withRays: false });
    dreamAngel.group.position.set(-0.2, 2.05, -0.95);
    dreamAngel.group.rotation.y = 0.12;
    this.root.add(dreamAngel.group);
    this.actors.push(dreamAngel);

    // Soft glowing dream cloud puffs beneath the angel
    const cloudMat = new THREE.MeshBasicMaterial({
      color: 0xdde9ff,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    });
    const cloudGroup = new THREE.Group();
    cloudGroup.position.set(-0.2, 2.0, -0.95);
    for (const [cx, cy, cz, r] of [
      [0, 0, 0, 0.92],
      [-0.78, -0.06, 0.12, 0.64],
      [0.78, -0.04, 0.08, 0.68],
      [0.25, 0.18, -0.25, 0.55],
    ]) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), cloudMat);
      puff.scale.set(1.3, 0.58, 1.0);
      puff.position.set(cx, cy, cz);
      cloudGroup.add(puff);
    }
    this.root.add(cloudGroup);
    this.updaters.push((_dt, el, rm) => {
      if (rm) return;
      cloudGroup.position.y = 2.0 + Math.sin(el * 1.1) * 0.12;
    });

    // Floating Imperial Census Decree Scroll on the right
    const scroll = createImperialScroll(this.textures);
    scroll.group.position.set(2.7, 2.15, 0.25);
    this.root.add(scroll.group);
    this.updaters.push((_dt, el, rm) => scroll.update(el, rm));

    // Winding limestone-bordered road visible through the arch leading south toward Bethlehem
    const road = createPathwayRoute({
      points: [
        [0, -4.6],
        [1.5, -12],
        [-1.2, -22],
        [2.2, -34],
      ],
      width: 1.9,
      heightAt: terrain.heightAt,
      map: this.textures.dirtPath,
      color: 0x8e7c61,
      samples: 36,
      borderStones: true,
      yOffset: 0.04,
    });
    this.root.add(road);

    // Neighboring Nazareth houses, olive & cypress trees, stone garden walls & hillside grass
    for (const [hx, hz, ry] of [
      [-12, -10, 0.4],
      [11, -9, -0.6],
      [10, 8, 2.2],
    ]) {
      const h = createJudeanHouse(this.textures, { width: 3.8, height: 2.9, depth: 3.4 });
      h.position.set(hx, terrain.heightAt(hx, hz) - 0.1, hz);
      h.rotation.y = ry;
      this.root.add(h);
    }

    for (const [ox, oz, sc] of [
      [-8.5, -7.2, 0.95],
      [7.8, -5.8, 1.0],
      [-7.8, 6.2, 0.9],
    ]) {
      const olive = createOliveTree(this.textures, sc);
      olive.position.set(ox, terrain.heightAt(ox, oz) - 0.05, oz);
      this.root.add(olive);
      this.addSway(olive, 0.02, 1.0);
    }

    for (const [cx, cz, sc] of [
      [-5.8, -14.5, 1.15],
      [6.2, -13.2, 1.1],
    ]) {
      const cypress = createCypressTree(this.textures, sc);
      cypress.position.set(cx, terrain.heightAt(cx, cz) - 0.05, cz);
      this.root.add(cypress);
      this.addSway(cypress, 0.02, 1.0);
    }

    const backWall = createStoneWall(this.textures, 5.0, 0.78);
    backWall.position.set(6.5, terrain.heightAt(6.5, -2.5) - 0.02, -2.5);
    backWall.rotation.y = 0.7;
    this.root.add(backWall);

    const hillsGrass = createGrassField({
      count: 280,
      shrubCount: 28,
      spreadX: 40,
      spreadZ: 40,
      heightAt: terrain.heightAt,
      avoidFn: (x, z) => Math.abs(x) < 5.5 && Math.abs(z + 0.4) < 4.8,
      tintPalette: [0x4c6535, 0x5d7640, 0x3f542c, 0x6b7f45],
      seed: 202,
    });
    this.root.add(hillsGrass);

    // Dream light motes drifting around angel & scroll
    const motes = createFloatingMotes({
      count: 110,
      spreadX: 8.5,
      spreadY: 5.5,
      spreadZ: 6.5,
      center: [0.6, 2.6, -0.5],
      color: 0xdbe9ff,
      size: 4.0,
      riseSpeed: 0.22,
    });
    this.root.add(motes.points);
    this.updaters.push((dt, el, rm) => motes.update(dt, el, rm));

    // Lighting (balanced night contrast)
    this.root.add(new THREE.HemisphereLight(0x4b68a3, 0x19161f, 0.52));

    const moon = new THREE.DirectionalLight(0xa4c6ff, 0.88);
    moon.position.set(10, 18, -14);
    moon.castShadow = true;
    moon.shadow.mapSize.set(1024, 1024);
    moon.shadow.bias = -0.0005;
    moon.shadow.normalBias = 0.02;
    this.root.add(moon);

    const dreamLight = new THREE.PointLight(0xd9eaff, 6.8, 14, 1.5);
    dreamLight.position.set(-0.2, 3.1, -0.7);
    this.root.add(dreamLight);
    this.addFlickerLight(dreamLight, 2.5);

    const scrollLight = new THREE.PointLight(0xffd27a, 3.8, 8.5, 1.55);
    scrollLight.position.set(2.7, 2.2, 0.6);
    this.root.add(scrollLight);

    const lampLight = new THREE.PointLight(0xff9c3c, 4.0, 8.5, 1.6);
    lampLight.position.set(-1.9, 0.85, 0.6);
    this.root.add(lampLight);
    this.addFlickerLight(lampLight, 9.0);
  }
}
