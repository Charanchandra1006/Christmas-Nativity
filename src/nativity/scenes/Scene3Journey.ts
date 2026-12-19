import * as THREE from 'three';
import { BaseScene } from './BaseScene';
import {
  createProceduralSky,
  createFloatingMotes,
} from '../procedural/skyAndParticles';
import { createHumanFigure, createDonkey } from '../procedural/characters';
import {
  createTerrain,
  createOliveTree,
  createCypressTree,
  createPathwayRoute,
  createGrassField,
  createStoneWall,
  createStoneWell,
  createVillageCart,
  createJudeanHouse,
} from '../procedural/props';

/**
 * Scene 3: The Journey to Bethlehem (Golden Hour, Judean Hills)
 * Mary rides a gently stepping donkey led by Joseph along a winding highland
 * road with branching footpaths, stone terrace walls, olive groves, cypress
 * trees, and green pasture hills toward terraced Bethlehem on the ridge.
 */
export class Scene3Journey extends BaseScene {
  public build(): void {
    this.fogColor = 0xb8966e;
    this.fogDensity = 0.0115;

    // Warm Golden Hour Judean hillside sky
    const sky = createProceduralSky({
      topColor: 0x3b507d,
      midColor: 0xb8764e,
      horizonColor: 0xf2ba72,
      groundColor: 0x4e5936,
      sunDir: [-0.72, 0.16, -0.68],
      sunColor: 0xffe49e,
      sunIntensity: 1.05,
    });
    this.root.add(sky.mesh);

    // Sweeping rolling green Judean hills with a carved winding highland road
    const pathZAt = (x: number) => Math.sin(x * 0.12) * 2.2;
    const terrain = createTerrain({
      size: 160,
      segments: 84,
      color: 0x768b4e,
      map: this.textures.grass,
      roughness: 0.94,
      heightFn: (x, z) => {
        const distFromRoad = Math.abs(z - pathZAt(x));
        const roadFlatten = THREE.MathUtils.smoothstep(distFromRoad, 1.9, 7.5);
        const hills =
          Math.sin(x * 0.055 + 0.6) * 2.7 +
          Math.cos(z * 0.06) * 2.5 +
          Math.sin((x + z) * 0.09) * 1.0;
        // Rise slightly toward distant Bethlehem limestone ridge
        const ridge = z < -14 ? Math.min(4.2, (-14 - z) * 0.25) : 0;
        return Math.max(-0.35, hills * roadFlatten) + ridge;
      },
    });
    this.root.add(terrain.mesh);

    // Main winding packed-earth & limestone-bordered highland route
    const mainRoadPts: [number, number][] = [];
    for (let x = -30; x <= 30; x += 3) {
      mainRoadPts.push([x, pathZAt(x)]);
    }
    const mainRoad = createPathwayRoute({
      points: mainRoadPts,
      width: 2.65,
      heightAt: terrain.heightAt,
      map: this.textures.dirtPath,
      color: 0xa89270,
      samples: 76,
      borderStones: true,
    });
    this.root.add(mainRoad);

    // Branching hillside footpath curving toward Bethlehem ridge & wayside well
    const sideRoute = createPathwayRoute({
      points: [
        [3.6, pathZAt(3.6) - 0.8],
        [5.8, -4.6],
        [9.2, -10.5],
        [13.2, -17.5],
      ],
      width: 1.55,
      heightAt: terrain.heightAt,
      map: this.textures.dirtPath,
      color: 0x9c8666,
      samples: 42,
      borderStones: true,
    });
    this.root.add(sideRoute);

    // Second quiet shepherd footpath branching south across the foreground pasture
    const southPath = createPathwayRoute({
      points: [
        [-4.5, pathZAt(-4.5) + 0.9],
        [-6.8, 5.8],
        [-10.5, 11.2],
      ],
      width: 1.35,
      heightAt: terrain.heightAt,
      map: this.textures.dirtPath,
      color: 0x998364,
      samples: 28,
      borderStones: false,
    });
    this.root.add(southPath);

    // Traveling Group: Joseph leading the donkey with Mary seated gently atop
    const caravan = new THREE.Group();
    const donkey = createDonkey(this.textures, { withSaddle: true, walking: true });
    donkey.group.position.set(-0.9, 0, 0);
    caravan.add(donkey.group);
    this.actors.push(donkey);

    const mary = createHumanFigure(this.textures, {
      robeColor: 0xebe2d2,
      cloakColor: 0x2e558a,
      headscarfColor: 0xf4eee0,
      height: 1.54,
      seated: true,
      armGesture: 'holding-reins',
    });
    mary.group.position.set(-0.92, 0.72, 0.04);
    mary.group.rotation.y = Math.PI * 0.5;
    caravan.add(mary.group);
    this.actors.push(mary);

    const joseph = createHumanFigure(this.textures, {
      robeColor: 0x76573b,
      cloakColor: 0x4e3927,
      headscarfColor: 0xcbb692,
      height: 1.72,
      hasStaff: true,
      hasBeard: true,
      armGesture: 'holding-reins',
    });
    joseph.group.position.set(1.15, 0, 0.25);
    joseph.group.rotation.y = Math.PI * 0.45;
    caravan.add(joseph.group);
    this.actors.push(joseph);

    // Lead rope connecting Joseph's hand to the donkey's bridle
    const ropeCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-0.1, 1.18, 0),
      new THREE.Vector3(0.5, 0.96, 0.12),
      new THREE.Vector3(1.0, 1.15, 0.22)
    );
    const rope = new THREE.Mesh(
      new THREE.TubeGeometry(ropeCurve, 12, 0.018, 5, false),
      new THREE.MeshStandardMaterial({ color: 0x6b4f35, roughness: 0.9 })
    );
    caravan.add(rope);

    caravan.position.set(0, terrain.heightAt(0, pathZAt(0)), pathZAt(0));
    this.root.add(caravan);

    // Gentle rhythmic forward sway to evoke steady travel
    this.updaters.push((_dt, el, rm) => {
      if (rm) return;
      const swayX = Math.sin(el * 0.22) * 0.55;
      const pz = pathZAt(swayX);
      caravan.position.set(swayX, terrain.heightAt(swayX, pz), pz);
      joseph.group.position.y = Math.abs(Math.sin(el * 3.6)) * 0.04;
      mary.group.position.y = 0.72 + Math.abs(Math.sin(el * 3.6)) * 0.035;
    });

    // Judean olive groves & slender cypress trees along the terraced slopes
    const oliveCoords: [number, number, number][] = [
      [-6.5, -5.2, 1.1],
      [-4.8, -6.8, 0.92],
      [9.5, -5.4, 1.15],
      [10.5, 4.8, 1.0],
      [-10.2, 5.5, 1.05],
      [2.5, 7.6, 0.9],
      [-14.5, -6.2, 1.15],
    ];
    for (const [ox, oz, sc] of oliveCoords) {
      const olive = createOliveTree(this.textures, sc);
      olive.position.set(ox, terrain.heightAt(ox, oz) - 0.08, oz);
      olive.rotation.y = ox * 0.7;
      this.root.add(olive);
      this.addSway(olive, 0.025, 1.3);
    }

    for (const [cx, cz, sc] of [
      [-8.5, -9.2, 1.15],
      [12.4, -13.5, 1.25],
      [16.8, -17.2, 1.15],
      [-12.8, 9.8, 1.05],
      [7.4, 8.2, 1.0],
    ]) {
      const cypress = createCypressTree(this.textures, sc);
      cypress.position.set(cx, terrain.heightAt(cx, cz) - 0.05, cz);
      this.root.add(cypress);
      this.addSway(cypress, 0.022, 1.15);
    }

    // Nearby roadside stone well, wooden cart & carved Roman/Judean milestone at the fork
    const well = createStoneWell(this.textures);
    well.position.set(6.8, terrain.heightAt(6.8, -3.4), -3.4);
    this.root.add(well);

    const cart = createVillageCart(this.textures);
    cart.position.set(-4.2, terrain.heightAt(-4.2, -3.5), -3.5);
    cart.rotation.y = 0.45;
    this.root.add(cart);

    const milestone = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.22, 1.05, 8),
      new THREE.MeshStandardMaterial({
        color: 0xc4b49a,
        map: this.textures.stonePlaster,
        roughness: 0.94,
      })
    );
    milestone.position.set(2.5, terrain.heightAt(2.5, -1.5) + 0.52, -1.5);
    milestone.castShadow = true;
    this.root.add(milestone);

    // Traditional dry-stone terrace walls stepping up the Judean hillsides
    for (const [wx, wz, len, rot] of [
      [-8.2, -3.6, 6.2, 0.14],
      [8.6, 3.8, 5.6, -0.18],
      [-2.0, 5.6, 5.2, 0.08],
      [11.0, -8.5, 6.5, 0.32],
    ]) {
      const wall = createStoneWall(this.textures, len, 0.78);
      wall.position.set(wx, terrain.heightAt(wx, wz) - 0.05, wz);
      wall.rotation.y = rot;
      this.root.add(wall);
    }

    // Dense 3D hillside grass tufts & low Mediterranean shrubs across the slopes
    const grassField = createGrassField({
      count: 420,
      shrubCount: 42,
      spreadX: 46,
      spreadZ: 36,
      heightAt: terrain.heightAt,
      avoidFn: (x, z) =>
        Math.abs(z - pathZAt(x)) < 2.0 ||
        Math.hypot(x - 6.8, z + 3.4) < 1.8 ||
        Math.hypot(x - 14, z + 20) < 5.5,
      tintPalette: [0x678242, 0x76914c, 0x566f37, 0x889b52, 0x6f7e44],
      seed: 301,
    });
    this.root.add(grassField);

    // Instanced pale Judean limestone boulders & hillside outcrops
    const rockCount = 34;
    const rockInst = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(0.5, 0),
      new THREE.MeshStandardMaterial({ color: 0xb6ab96, roughness: 0.95 }),
      rockCount
    );
    const dummy = new THREE.Object3D();
    for (let i = 0; i < rockCount; i++) {
      const rx = (Math.random() - 0.5) * 44;
      let rz = (Math.random() - 0.5) * 34;
      if (Math.abs(rz - pathZAt(rx)) < 2.6) rz += rz > 0 ? 3.2 : -3.2;
      const sc = 0.45 + Math.random() * 1.15;
      dummy.position.set(rx, terrain.heightAt(rx, rz) + 0.14 * sc, rz);
      dummy.scale.set(sc * 1.3, sc * 0.62, sc);
      dummy.rotation.set(Math.random(), Math.random(), Math.random());
      dummy.updateMatrix();
      rockInst.setMatrixAt(i, dummy.matrix);
    }
    rockInst.computeBoundingSphere();
    this.root.add(rockInst);

    // Nearby countryside cottage on the left slope
    const waysideHouse = createJudeanHouse(this.textures, {
      width: 3.6,
      height: 2.6,
      depth: 3.2,
      wallColor: 0xd3be9a,
      hasGlowWindows: true,
    });
    waysideHouse.position.set(-12.5, terrain.heightAt(-12.5, -10.5) - 0.12, -10.5);
    waysideHouse.rotation.y = 0.52;
    this.root.add(waysideHouse);

    // Distant silhouette of terraced Bethlehem perched on the far green ridge
    const bethlehem = new THREE.Group();
    const bethX = 14;
    const bethZ = -20;
    const bethY = terrain.heightAt(bethX, bethZ) - 0.2;
    bethlehem.position.set(bethX, bethY, bethZ);
    const bethSpecs: [number, number, number, number, number, number][] = [
      [0, 0, 0, 3.2, 2.5, 2.8],
      [-2.8, -0.3, 0.8, 2.6, 2.0, 2.4],
      [2.6, 0.2, -0.6, 2.8, 2.3, 2.4],
      [-1.1, 0.9, -2.0, 2.5, 2.8, 2.2],
      [1.4, 0.7, -1.8, 3.0, 2.6, 2.4],
    ];
    for (const [bx, by, bz, bw, bh, bd] of bethSpecs) {
      const h = createJudeanHouse(this.textures, {
        width: bw,
        height: bh,
        depth: bd,
        wallColor: 0xdab485,
        hasDoor: false,
        hasGlowWindows: true,
      });
      h.position.set(bx, by, bz);
      bethlehem.add(h);
    }
    this.root.add(bethlehem);

    // Soft golden evening pollen/motes drifting across the green valley road
    const dust = createFloatingMotes({
      count: 110,
      spreadX: 28,
      spreadY: 5.5,
      spreadZ: 20,
      center: [0, 2.2, 0],
      color: 0xffdea2,
      size: 3.1,
      riseSpeed: 0.08,
      driftX: 1.0,
    });
    this.root.add(dust.points);
    this.updaters.push((dt, el, rm) => dust.update(dt, el, rm));

    // Fellow census travelers walking along the road ahead and behind Joseph & Mary
    const travelerSpecs: Array<[number, number, number, number, boolean]> = [
      [5.4, 0.35, 0x6f4d36, 0x473326, true],
      [6.5, -0.35, 0x855a45, 0x52372c, false],
      [-6.8, -0.25, 0x5a4c3b, 0x3b3127, true],
      [-7.9, 0.45, 0x7b634b, 0x4d3d2f, false],
    ];
    for (const [tx, tzOff, robe, cloak, staff] of travelerSpecs) {
      const tz = pathZAt(tx) + tzOff;
      const traveler = createHumanFigure(this.textures, {
        robeColor: robe,
        cloakColor: cloak,
        headscarfColor: 0xc9b38f,
        height: staff ? 1.68 : 1.54,
        hasStaff: staff,
        hasBeard: staff,
      });
      traveler.group.position.set(tx, terrain.heightAt(tx, tz), tz);
      traveler.group.rotation.y = Math.PI * 0.48;
      this.root.add(traveler.group);
      this.actors.push(traveler);
    }

    // Lighting: Dramatic low golden sun casting long warm shadows + cool indigo sky fill
    this.root.add(new THREE.HemisphereLight(0x8e9ec7, 0x734926, 0.65));

    const sunLight = new THREE.DirectionalLight(0xffbe70, 1.72);
    sunLight.position.set(-22, 9, -18);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 65;
    sunLight.shadow.camera.left = -22;
    sunLight.shadow.camera.right = 22;
    sunLight.shadow.camera.top = 18;
    sunLight.shadow.camera.bottom = -18;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    this.root.add(sunLight);

    const warmRim = new THREE.DirectionalLight(0xffe0a8, 0.45);
    warmRim.position.set(12, 6, 14);
    this.root.add(warmRim);
  }
}
