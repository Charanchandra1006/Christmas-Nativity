import * as THREE from 'three';
import { BaseScene } from './BaseScene';
import {
  createProceduralSky,
  createStarfield,
  createSnowfall,
  createFloatingMotes,
} from '../procedural/skyAndParticles';
import {
  createTerrain,
  createChristmasTree,
  createFestiveCottage,
  createLanternPost,
  createCandleCluster,
  createSnowman,
  createCandyCanePost,
  createWrappedGift,
} from '../procedural/props';
import {
  createHumanFigure,
  createSantaClaus,
  createReindeer,
} from '../procedural/characters';

/**
 * Intro Scene: Festive Starry Winter Village Square
 * Features:
 * - Animated swaying Christmas tree with twinkling string lights, ornaments & star topper
 * - Santa Claus riding Rudolph the Reindeer into the square, dismounting, walking
 *   to the Christmas tree, bending to place glowing wrapped gifts, and waving warmly!
 * - Rich decorations: garlanded star entrance arch, candy-cane pillars, snowmen,
 *   hanging golden stars, festoon string lights, and sharply detailed timber cottages
 * - Joyful village families, carolers & children celebrating around the square
 */
export class IntroScene extends BaseScene {
  public build(): void {
    this.fogColor = 0x091329;
    this.fogDensity = 0.015;

    // Deep starry midnight winter sky
    const sky = createProceduralSky({
      topColor: 0x050b1c,
      midColor: 0x0d1b38,
      horizonColor: 0x1d2e4d,
      groundColor: 0x091120,
      sunDir: [-0.3, 0.45, -0.85],
      sunColor: 0xcbe2ff,
      sunIntensity: 0.3,
    });
    this.root.add(sky.mesh);

    const stars = createStarfield(950, 120, 0.06);
    this.root.add(stars.group);
    this.updaters.push((dt, el, rm) => stars.update(dt, el, rm));

    // Gentle snow-blanketed village plaza terrain
    const terrain = createTerrain({
      size: 130,
      segments: 72,
      color: 0xdce7f5,
      map: this.textures.snow,
      roughness: 0.84,
      heightFn: (x, z) => {
        const d = Math.hypot(x, z);
        if (d < 10.5) return 0;
        const rim = Math.max(0, (d - 10.5) * 0.08);
        return (
          Math.sin(x * 0.08) * Math.cos(z * 0.08) * rim * 1.3 +
          Math.pow(Math.max(0, d - 20) * 0.06, 1.5)
        );
      },
    });
    this.root.add(terrain.mesh);

    // Crisp cobblestone central village plaza with stone curb ring
    const plaza = new THREE.Mesh(
      new THREE.CylinderGeometry(8.2, 8.6, 0.08, 40),
      new THREE.MeshStandardMaterial({
        color: 0x8f8a83,
        map: this.textures.cobblestone,
        roughness: 0.86,
      })
    );
    plaza.position.y = 0.02;
    plaza.receiveShadow = true;
    this.root.add(plaza);

    // Centerpiece Grand Decorated Christmas Tree (with living swaying pine leaves/boughs!)
    const tree = createChristmasTree(this.textures, 7.6);
    tree.group.position.set(0, 0.06, 0);
    this.root.add(tree.group);
    this.updaters.push((_dt, el, rm) => tree.update(el, rm));

    // Festive Garlanded Welcome Archway behind the tree with glowing hanging Star
    const archGroup = new THREE.Group();
    archGroup.position.set(0, 0.06, -8.3);
    const archWood = new THREE.MeshStandardMaterial({
      color: 0x54341e,
      map: this.textures.wood,
      roughness: 0.84,
    });
    const archPine = new THREE.MeshStandardMaterial({ color: 0x185231, roughness: 0.86 });
    for (const sx of [-2.8, 2.8]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 4.4, 8), archWood);
      col.position.set(sx, 2.2, 0);
      col.castShadow = true;
      archGroup.add(col);
    }
    const archCurve = new THREE.TorusGeometry(2.8, 0.24, 8, 24, Math.PI);
    const archGarland = new THREE.Mesh(archCurve, archPine);
    archGarland.position.set(0, 4.3, 0);
    const archStar = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.38, 0),
      new THREE.MeshStandardMaterial({
        color: 0xfff0b0,
        emissive: 0xffc84a,
        emissiveIntensity: 1.8,
        roughness: 0.2,
      })
    );
    archStar.position.set(0, 6.2, 0);
    archGroup.add(archGarland, archStar);
    this.root.add(archGroup);
    this.updaters.push((_dt, el, rm) => {
      if (!rm) archStar.rotation.y = el * 0.9;
    });

    // Ring of sharply detailed timber-framed snow cottages around the square (360° vista)
    const cottageAngles = [0.62, 1.5, 2.48, 3.55, 4.55, 5.58];
    for (let i = 0; i < cottageAngles.length; i++) {
      const ang = cottageAngles[i];
      const dist = 14.2 + (i % 2) * 1.8;
      const cx = Math.cos(ang) * dist;
      const cz = Math.sin(ang) * dist;
      const cottage = createFestiveCottage(this.textures, 0.98 + (i % 2) * 0.14);
      cottage.position.set(cx, terrain.heightAt(cx, cz) - 0.1, cz);
      cottage.lookAt(0, cottage.position.y, 0);
      this.root.add(cottage);
    }

    // Perimeter festive lantern posts + hanging golden string light arches + hanging stars
    const postCount = 6;
    const postTops: THREE.Vector3[] = [];
    for (let i = 0; i < postCount; i++) {
      const ang = (i / postCount) * Math.PI * 2 + 0.28;
      const px = Math.cos(ang) * 8.3;
      const pz = Math.sin(ang) * 8.3;
      const post = createLanternPost(this.textures, 3.4);
      post.position.set(px, 0.04, pz);
      post.rotation.y = -ang + Math.PI;
      this.root.add(post);
      postTops.push(new THREE.Vector3(px, 3.2, pz));
    }

    // Draped glowing string light festoons + hanging star ornaments at each midpoint
    const festoonBulbPositions: THREE.Vector3[] = [];
    const hangingStars: THREE.Mesh[] = [];
    const starOrnMat = new THREE.MeshStandardMaterial({
      color: 0xffeb9e,
      emissive: 0xffbf42,
      emissiveIntensity: 1.5,
      metalness: 0.7,
      roughness: 0.25,
    });
    for (let i = 0; i < postCount; i++) {
      const a = postTops[i];
      const b = postTops[(i + 1) % postCount];
      const mid = a.clone().lerp(b, 0.5);
      mid.y -= 0.78;
      const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
      const wire = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 16, 0.018, 4, false),
        new THREE.MeshBasicMaterial({ color: 0x3b3328 })
      );
      this.root.add(wire);
      for (let k = 1; k <= 7; k++) {
        festoonBulbPositions.push(curve.getPoint(k / 8));
      }
      const hStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), starOrnMat);
      hStar.position.set(mid.x, mid.y - 0.22, mid.z);
      this.root.add(hStar);
      hangingStars.push(hStar);
    }
    this.updaters.push((_dt, el, rm) => {
      if (rm) return;
      hangingStars.forEach((s, idx) => {
        s.rotation.y = el * 0.8 + idx;
      });
    });

    const festoonInst = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.065, 6, 6),
      new THREE.MeshBasicMaterial({ color: 0xffe296 }),
      festoonBulbPositions.length
    );
    const dummy = new THREE.Object3D();
    festoonBulbPositions.forEach((pt, idx) => {
      dummy.position.copy(pt);
      dummy.updateMatrix();
      festoonInst.setMatrixAt(idx, dummy.matrix);
    });
    festoonInst.computeBoundingSphere();
    this.root.add(festoonInst);

    // Striped Candy-Cane Pillars & Cheerful Snowmen decorating the plaza
    for (const [cx, cz, rot] of [
      [-5.6, 5.4, 0.4],
      [5.6, 5.4, -0.4],
      [-5.8, -5.2, 2.2],
      [5.8, -5.2, -2.2],
    ]) {
      const cane = createCandyCanePost(2.5);
      cane.position.set(cx, 0.06, cz);
      cane.rotation.y = rot;
      this.root.add(cane);
    }

    const snowmanLeft = createSnowman(this.textures, 0.95);
    snowmanLeft.position.set(-6.4, 0.06, 2.8);
    snowmanLeft.rotation.y = 0.75;
    this.root.add(snowmanLeft);

    const snowmanRight = createSnowman(this.textures, 0.88);
    snowmanRight.position.set(6.5, 0.06, -1.8);
    snowmanRight.rotation.y = -1.1;
    this.root.add(snowmanRight);

    // Warm candle clusters around the plaza edge
    for (const [cx, cz] of [
      [-3.4, 4.8],
      [3.6, 4.6],
      [-4.2, -3.6],
      [4.2, -3.5],
    ]) {
      const candles = createCandleCluster(this.textures);
      candles.group.position.set(cx, 0.06, cz);
      this.root.add(candles.group);
      this.updaters.push((_dt, el, rm) => candles.update(el, rm));
    }

    // =========================================================================
    // SANTA CLAUS RIDING REINDEER -> DISMOUNTING -> WALKING -> PLACING GIFTS!
    // =========================================================================
    const reindeer = createReindeer(this.textures);
    const santa = createSantaClaus(this.textures);
    this.root.add(reindeer.group, santa.group);

    // Three special wrapped gift boxes that Santa places beneath the tree!
    const placedGifts: THREE.Group[] = [
      createWrappedGift(0x225a94, 0.56),
      createWrappedGift(0xc82436, 0.46),
      createWrappedGift(0x226946, 0.5),
    ];
    const giftSpotPositions: [number, number, number][] = [
      [1.25, 0.06, 2.45],
      [1.82, 0.06, 2.25],
      [0.72, 0.06, 2.65],
    ];
    placedGifts.forEach((g, idx) => {
      g.position.set(...giftSpotPositions[idx]);
      g.rotation.y = idx * 0.65;
      g.scale.setScalar(0.001);
      g.visible = false;
      this.root.add(g);
    });

    // Sweeping curved arrival path for Rudolph & Santa into the Christmas plaza
    const rideCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-12.5, 0.06, 8.5),
      new THREE.Vector3(-7.2, 0.06, 7.6),
      new THREE.Vector3(-1.2, 0.06, 6.8),
      new THREE.Vector3(4.2, 0.06, 5.2),
    ]);
    const reindeerStopPos = new THREE.Vector3(4.2, 0.06, 5.2);
    const dismountPos = new THREE.Vector3(3.35, 0.06, 4.75);
    const treeDropPos = new THREE.Vector3(1.55, 0.06, 3.05);

    const _ridePt = new THREE.Vector3();
    const _rideLook = new THREE.Vector3();
    const _saddleWorld = new THREE.Vector3();
    const _tmpPos = new THREE.Vector3();

    // Smooth repeatable 20-second choreography:
    //  0.0..5.0s : Santa rides Reindeer smoothly into the square
    //  5.0..6.5s : Reindeer halts; Santa dismounts gently to the snow
    //  6.5..10.2s: Santa walks toward the Christmas tree carrying a gift
    // 10.2..12.4s: Santa bends down & places gifts under the tree!
    // 12.4..17.5s: Santa stands & waves joyfully to the villagers
    // 17.5..20.0s: Santa walks back to Rudolph to begin another cheerful visit
    const CYCLE_DURATION = 20.0;

    const updateSantaChoreo = (elapsed: number, reduceMotion: boolean) => {
      if (reduceMotion) {
        reindeer.group.position.copy(reindeerStopPos);
        reindeer.group.lookAt(0, 0.06, 0);
        santa.group.position.copy(treeDropPos);
        santa.group.lookAt(0, 0.06, 0);
        santa.carriedGift.visible = false;
        santa.setPose('waving', 0);
        placedGifts.forEach((g) => {
          g.visible = true;
          g.scale.setScalar(1);
        });
        return;
      }

      const t = elapsed % CYCLE_DURATION;

      if (t < 5.0) {
        // Phase 1: Riding in on Rudolph the Reindeer
        const u = THREE.MathUtils.smoothstep(t / 5.0, 0, 1);
        rideCurve.getPoint(u, _ridePt);
        rideCurve.getPoint(Math.min(1, u + 0.02), _rideLook);
        reindeer.group.position.copy(_ridePt);
        reindeer.group.lookAt(_rideLook.x, _ridePt.y, _rideLook.z);
        reindeer.updateMotion(elapsed, true, false);
        reindeer.group.updateMatrixWorld(true);

        reindeer.saddleAnchor.getWorldPosition(_saddleWorld);
        santa.group.position.set(_saddleWorld.x, _saddleWorld.y - 0.35, _saddleWorld.z);
        santa.group.rotation.y = reindeer.group.rotation.y;
        santa.carriedGift.visible = true;
        santa.setPose('riding', elapsed);

        // Reset gifts cleanly at start of new loop
        if (t < 0.8) {
          placedGifts.forEach((g) => {
            g.visible = false;
            g.scale.setScalar(0.001);
          });
        }
      } else if (t < 6.5) {
        // Phase 2: Reindeer stops gently; Santa swings down off the Reindeer onto the snow
        const u = THREE.MathUtils.smoothstep((t - 5.0) / 1.5, 0, 1);
        reindeer.group.position.copy(reindeerStopPos);
        reindeer.updateMotion(elapsed, false, false);
        reindeer.group.updateMatrixWorld(true);

        reindeer.saddleAnchor.getWorldPosition(_saddleWorld);
        _tmpPos.set(_saddleWorld.x, _saddleWorld.y - 0.35, _saddleWorld.z);
        santa.group.position.lerpVectors(_tmpPos, dismountPos, u);
        // Hop arc while stepping down
        santa.group.position.y += Math.sin(u * Math.PI) * 0.32;
        santa.group.lookAt(treeDropPos.x, santa.group.position.y, treeDropPos.z);
        santa.carriedGift.visible = true;
        santa.setPose('walking', elapsed);
      } else if (t < 10.2) {
        // Phase 3: Santa walks step-by-step toward the Christmas Tree carrying his gift
        const u = THREE.MathUtils.smoothstep((t - 6.5) / 3.7, 0, 1);
        reindeer.group.position.copy(reindeerStopPos);
        reindeer.updateMotion(elapsed, false, false);

        santa.group.position.lerpVectors(dismountPos, treeDropPos, u);
        santa.group.position.y = 0.06 + Math.abs(Math.sin(elapsed * 6.5)) * 0.055;
        santa.group.lookAt(0, santa.group.position.y, 0);
        santa.carriedGift.visible = true;
        santa.setPose('walking', elapsed);
      } else if (t < 12.4) {
        // Phase 4: Santa bends down & places wrapped gifts beneath the tree!
        const u = (t - 10.2) / 2.2;
        const bend = Math.sin(u * Math.PI);
        reindeer.group.position.copy(reindeerStopPos);
        reindeer.updateMotion(elapsed, false, false);

        santa.group.position.copy(treeDropPos);
        santa.group.lookAt(0, santa.group.position.y, 0);
        santa.setPose('placing', elapsed, bend);
        santa.carriedGift.visible = u < 0.5;

        if (u >= 0.45) {
          const pop = THREE.MathUtils.clamp((u - 0.45) / 0.45, 0, 1);
          const easePop = 1 - Math.pow(1 - pop, 3);
          placedGifts.forEach((g) => {
            g.visible = true;
            g.scale.setScalar(Math.max(0.01, easePop));
          });
        }
      } else if (t < 17.5) {
        // Phase 5: Santa turns warmly toward viewers & waves beside the newly placed gifts!
        reindeer.group.position.copy(reindeerStopPos);
        reindeer.updateMotion(elapsed, false, false);

        santa.group.position.copy(treeDropPos);
        santa.group.lookAt(3.0, santa.group.position.y, 12.0);
        santa.carriedGift.visible = false;
        santa.setPose('waving', elapsed);
        placedGifts.forEach((g) => {
          g.visible = true;
          g.scale.setScalar(1);
        });
      } else {
        // Phase 6: Santa walks briskly back to Rudolph for the next joyful lap
        const u = THREE.MathUtils.smoothstep((t - 17.5) / 2.5, 0, 1);
        reindeer.group.position.copy(reindeerStopPos);
        reindeer.updateMotion(elapsed, false, false);

        santa.group.position.lerpVectors(treeDropPos, dismountPos, u);
        santa.group.position.y = 0.06 + Math.abs(Math.sin(elapsed * 6.5)) * 0.05;
        santa.group.lookAt(dismountPos.x, santa.group.position.y, dismountPos.z);
        santa.carriedGift.visible = false;
        santa.setPose('walking', elapsed);
      }
    };

    updateSantaChoreo(0, false);
    this.updaters.push((_dt, el, rm) => updateSantaChoreo(el, rm));

    // =========================================================================
    // JOYFUL VILLAGERS, CAROLERS & FAMILIES GATHERED AROUND THE PLAZA (11 PEOPLE)
    // =========================================================================
    const villagerSpecs: Array<[number, number, number, number, number, number, 'awe' | 'neutral' | 'prayer']> = [
      [-4.2, 3.2, 0.95, 0x8f2834, 0x3b1f24, 1.66, 'neutral'],
      [-3.3, 3.8, 0.72, 0x264b7a, 0x1a3052, 1.54, 'awe'],
      [-3.65, 2.8, 0.85, 0x275e42, 0x1c402e, 1.15, 'awe'], // Child cheering
      [-5.2, -0.6, 1.55, 0x6b3a4b, 0x3b222c, 1.62, 'neutral'],
      [-4.8, -1.7, 1.85, 0x7c5734, 0x45311e, 1.7, 'neutral'],
      [4.9, 1.5, -1.1, 0x2d5482, 0x1d3554, 1.64, 'awe'],
      [5.2, 0.4, -1.45, 0x993440, 0x4d1d24, 1.52, 'neutral'],
      [4.4, 0.9, -1.25, 0xc28a38, 0x6e4b1a, 1.12, 'awe'], // Child watching Santa
      [2.6, -4.6, -0.5, 0x245e45, 0x173c2c, 1.68, 'prayer'],
      [-1.8, -4.9, 0.35, 0x7a4256, 0x452230, 1.58, 'neutral'],
      [0.4, -5.2, 0.05, 0x2d5482, 0x1d3554, 1.64, 'awe'],
    ];
    for (const [vx, vz, rot, robe, cloak, ht, gesture] of villagerSpecs) {
      const person = createHumanFigure(this.textures, {
        robeColor: robe,
        cloakColor: cloak,
        headscarfColor: 0xe6dcc8,
        height: ht,
        armGesture: gesture,
      });
      person.group.position.set(vx, 0.06, vz);
      person.group.rotation.y = rot;
      this.root.add(person.group);
      this.actors.push(person);
    }

    // Instanced snow-dusted pine forest ringing the outer hills
    const pineCount = 68;
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x163829, roughness: 0.88 });
    const pineInst = new THREE.InstancedMesh(new THREE.ConeGeometry(1.4, 4.8, 7), pineMat, pineCount);
    const tint = new THREE.Color();
    for (let i = 0; i < pineCount; i++) {
      const ang = (i / pineCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const dist = 22 + Math.random() * 24;
      const px = Math.cos(ang) * dist;
      const pz = Math.sin(ang) * dist;
      const sc = 0.8 + Math.random() * 0.9;
      dummy.position.set(px, terrain.heightAt(px, pz) + 2.2 * sc, pz);
      dummy.scale.set(sc, sc, sc);
      dummy.rotation.y = Math.random() * Math.PI;
      dummy.updateMatrix();
      pineInst.setMatrixAt(i, dummy.matrix);
      tint.setHSL(0.41, 0.42, 0.14 + Math.random() * 0.08);
      pineInst.setColorAt(i, tint);
    }
    pineInst.computeBoundingSphere();
    this.root.add(pineInst);

    // Falling snow + warm golden ember motes around tree
    const snow = createSnowfall(650, 44, 24);
    this.root.add(snow.points);
    this.updaters.push((dt, el, rm) => snow.update(dt, el, rm));

    const motes = createFloatingMotes({
      count: 95,
      spreadX: 13,
      spreadY: 8,
      spreadZ: 13,
      center: [0, 3.8, 0],
      color: 0xffdf8e,
      size: 3.8,
      riseSpeed: 0.28,
    });
    this.root.add(motes.points);
    this.updaters.push((dt, el, rm) => motes.update(dt, el, rm));

    // Lighting: Crisp 2048x2048 shadows + balanced moonlight & warm festive glow
    this.root.add(new THREE.HemisphereLight(0x6c90c4, 0x181e2e, 0.62));

    const moonLight = new THREE.DirectionalLight(0xc2dcff, 0.95);
    moonLight.position.set(-14, 22, -16);
    moonLight.castShadow = true;
    moonLight.shadow.mapSize.set(2048, 2048);
    moonLight.shadow.camera.near = 2;
    moonLight.shadow.camera.far = 55;
    moonLight.shadow.camera.left = -22;
    moonLight.shadow.camera.right = 22;
    moonLight.shadow.camera.top = 22;
    moonLight.shadow.camera.bottom = -22;
    moonLight.shadow.bias = -0.0004;
    moonLight.shadow.normalBias = 0.02;
    this.root.add(moonLight);

    const treeWarmLight = new THREE.PointLight(0xffb854, 7.2, 22, 1.5);
    treeWarmLight.position.set(0, 3.2, 2.2);
    this.root.add(treeWarmLight);
    this.addFlickerLight(treeWarmLight, 5.2);

    const treeTopGlow = new THREE.PointLight(0xffe08a, 4.8, 16, 1.5);
    treeTopGlow.position.set(0, 7.2, 0);
    this.root.add(treeTopGlow);
  }
}
