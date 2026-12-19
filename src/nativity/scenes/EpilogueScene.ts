import * as THREE from 'three';
import { BaseScene } from './BaseScene';
import {
  createProceduralSky,
  createStarfield,
  createSnowfall,
  createStarburstFireworks,
} from '../procedural/skyAndParticles';
import {
  createTerrain,
  createChristmasTree,
  createFestiveCottage,
  createLanternPost,
} from '../procedural/props';
import { createHumanFigure } from '../procedural/characters';

/**
 * Epilogue Scene: "Merry Christmas" Celebration Panorama
 * A radiant festive winter wonderland with a grand illuminated Christmas tree,
 * floating golden sky lanterns drifting heavenward, snowy village cottages,
 * falling snow, and joyful star-burst fireworks blooming across the starry sky.
 */
export class EpilogueScene extends BaseScene {
  public build(): void {
    this.fogColor = 0x09132b;
    this.fogDensity = 0.015;

    const sky = createProceduralSky({
      topColor: 0x040a1a,
      midColor: 0x102044,
      horizonColor: 0x263759,
      groundColor: 0x0b1224,
      sunDir: [0, 0.55, -0.85],
      sunColor: 0xffe49e,
      sunIntensity: 0.42,
    });
    this.root.add(sky.mesh);

    const stars = createStarfield(1100, 125, 0.05);
    this.root.add(stars.group);
    this.updaters.push((dt, el, rm) => stars.update(dt, el, rm));

    // Snowy festive amphitheater ground
    const terrain = createTerrain({
      size: 135,
      segments: 64,
      color: 0xe2ecf8,
      map: this.textures.snow,
      roughness: 0.82,
      heightFn: (x, z) => {
        const d = Math.hypot(x, z);
        if (d < 10) return 0;
        return Math.pow(Math.max(0, d - 10) * 0.06, 1.45) + Math.sin(x * 0.09) * 0.6;
      },
    });
    this.root.add(terrain.mesh);

    // Grand centerpiece Christmas Tree
    const tree = createChristmasTree(this.textures, 8.2);
    tree.group.position.set(0, 0, 0);
    this.root.add(tree.group);
    this.updaters.push((_dt, el, rm) => tree.update(el, rm));

    // Snow cottages & warm lantern posts encircling the square
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + 0.5;
      const cx = Math.cos(ang) * 14.5;
      const cz = Math.sin(ang) * 14.5;
      const cottage = createFestiveCottage(this.textures, 1.0);
      cottage.position.set(cx, terrain.heightAt(cx, cz) - 0.1, cz);
      cottage.lookAt(0, cottage.position.y, 0);
      this.root.add(cottage);

      const post = createLanternPost(this.textures, 3.2);
      post.position.set(Math.cos(ang + 0.25) * 8.2, 0, Math.sin(ang + 0.25) * 8.2);
      this.root.add(post);
    }

    // Floating warm golden sky lanterns rising gently into the night sky (instanced)
    const lanternCount = 42;
    const lanternGeo = new THREE.CylinderGeometry(0.18, 0.14, 0.34, 8);
    const lanternMat = new THREE.MeshBasicMaterial({
      color: 0xffd275,
      transparent: true,
      opacity: 0.9,
    });
    const lanterns = new THREE.InstancedMesh(lanternGeo, lanternMat, lanternCount);
    const lanternSeeds = Array.from({ length: lanternCount }, (_, i) => ({
      angle: (i / lanternCount) * Math.PI * 2 + Math.random() * 0.5,
      radius: 4.5 + Math.random() * 14,
      y0: 1.5 + Math.random() * 18,
      speed: 0.35 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
    }));

    const dummy = new THREE.Object3D();
    const updateLanterns = (elapsed: number, reduceMotion: boolean) => {
      const t = reduceMotion ? 0 : elapsed;
      for (let i = 0; i < lanternCount; i++) {
        const l = lanternSeeds[i];
        const y = ((l.y0 + t * l.speed) % 20) + 1.5;
        const x = Math.cos(l.angle + t * 0.05) * l.radius + Math.sin(t * 0.7 + l.phase) * 0.4;
        const z = Math.sin(l.angle + t * 0.05) * l.radius + Math.cos(t * 0.6 + l.phase) * 0.4;
        dummy.position.set(x, y, z);
        dummy.rotation.set(0, t * 0.2 + l.phase, Math.sin(t + l.phase) * 0.08);
        dummy.scale.setScalar(0.85 + Math.sin(t * 2.5 + l.phase) * 0.1);
        dummy.updateMatrix();
        lanterns.setMatrixAt(i, dummy.matrix);
      }
      lanterns.instanceMatrix.needsUpdate = true;
    };
    updateLanterns(0, false);
    lanterns.frustumCulled = false;
    this.root.add(lanterns);
    this.updaters.push((_dt, el, rm) => updateLanterns(el, rm));

    // Joyful star-burst fireworks in the night sky
    const fireworks = createStarburstFireworks(5);
    this.root.add(fireworks.group);
    this.updaters.push((dt, _el, rm) => fireworks.update(dt, rm));

    // Gentle Christmas snowfall
    const snow = createSnowfall(680, 46, 24);
    this.root.add(snow.points);
    this.updaters.push((dt, el, rm) => snow.update(dt, el, rm));

    // Joyful families & villagers celebrating beneath the Christmas tree & floating lanterns
    const celebrants: Array<[number, number, number, number, number, number]> = [
      [-4.4, 3.8, 0.85, 0x992b38, 0x451f26, 1.68],
      [-3.5, 4.4, 0.62, 0x254d7d, 0x183252, 1.54],
      [-3.9, 3.3, 0.72, 0x2a6648, 0x1c4530, 1.14],
      [4.2, 3.6, -0.78, 0x7d4c32, 0x472c1e, 1.66],
      [3.4, 4.3, -0.55, 0x6b3550, 0x3b1f2e, 1.56],
      [-5.2, -3.4, 2.2, 0x2c5685, 0x1b3757, 1.64],
      [5.0, -3.2, -2.1, 0x8a343d, 0x4a1d22, 1.58],
    ];
    for (const [vx, vz, rot, robe, cloak, ht] of celebrants) {
      const person = createHumanFigure(this.textures, {
        robeColor: robe,
        cloakColor: cloak,
        headscarfColor: 0xe8dfd0,
        height: ht,
        armGesture: 'awe',
      });
      person.group.position.set(vx, 0.04, vz);
      person.group.rotation.y = rot;
      this.root.add(person.group);
      this.actors.push(person);
    }

    // Lighting (balanced exposure)
    this.root.add(new THREE.HemisphereLight(0x7094cc, 0x1b2133, 0.62));

    const key = new THREE.DirectionalLight(0xd2e4ff, 0.92);
    key.position.set(14, 22, 16);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.02;
    this.root.add(key);

    const warmCenter = new THREE.PointLight(0xffbd54, 7.6, 22, 1.5);
    warmCenter.position.set(0, 3.6, 2.2);
    this.root.add(warmCenter);
    this.addFlickerLight(warmCenter, 4.8);
  }
}
