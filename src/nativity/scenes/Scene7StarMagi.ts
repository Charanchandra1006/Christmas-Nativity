import * as THREE from 'three';
import { BaseScene } from './BaseScene';
import {
  createProceduralSky,
  createStarfield,
  createStarOfBethlehem,
  createSnowfall,
  createFloatingMotes,
} from '../procedural/skyAndParticles';
import {
  createHumanFigure,
  createBabyJesusInManger,
  createCamel,
} from '../procedural/characters';
import {
  createTerrain,
  createStableStructure,
  createOliveTree,
  createCypressTree,
  createPathwayRoute,
  createGrassField,
  createStoneWall,
  createStoneWell,
  createJudeanHouse,
  createLanternPost,
} from '../procedural/props';

const _nightTop = new THREE.Color(0x04091a);
const _dawnTop = new THREE.Color(0x1b2952);
const _nightMid = new THREE.Color(0x0c1736);
const _dawnMid = new THREE.Color(0x6e4356);
const _nightHor = new THREE.Color(0x1d2c4f);
const _dawnHor = new THREE.Color(0xd99259);
const _fogNight = new THREE.Color(0x091226);
const _fogDawn = new THREE.Color(0x463242);

/**
 * Scene 7: The Star & the Three Wise Men (Night Breaking into Dawn)
 * Features a choreographed 3D appearance of the Star of Bethlehem gliding from
 * the eastern sky to pause directly over the stable—igniting 3D crystalline
 * spikes, expanding shockwave rings, and a descending volumetric golden beam—
 * while the Three Wise Men and their caravan attendants approach along the
 * terraced Judean hillside road and bow in homage presenting Gold, Frankincense, and Myrrh.
 */
export class Scene7StarMagi extends BaseScene {
  private dawnProgress = 0;

  public build(): void {
    this.fogColor = 0x091226;
    this.fogDensity = 0.012;

    const sky = createProceduralSky({
      topColor: 0x04091a,
      midColor: 0x0c1736,
      horizonColor: 0x1d2c4f,
      groundColor: 0x141012,
      sunDir: [0.65, 0.14, -0.75],
      sunColor: 0xffc47d,
      sunIntensity: 0.28,
    });
    this.root.add(sky.mesh);

    const stars = createStarfield(1050, 125, 0.05);
    this.root.add(stars.group);
    this.updaters.push((dt, el, rm) => stars.update(dt, el, rm));

    // Giant 3D Radiant Star of Bethlehem: glides from eastern sky -> settles over stable
    const starStart = new THREE.Vector3(9.5, 16.8, -14.0);
    const starRest = new THREE.Vector3(0, 12.0, -7.2);
    const starOfBethlehem = createStarOfBethlehem(14.5);
    starOfBethlehem.group.position.copy(starStart);
    this.root.add(starOfBethlehem.group);

    // Shimmering celestial arrival trail curving from the eastern sky to the Star's resting place
    const trailCurve = new THREE.QuadraticBezierCurve3(
      starStart.clone(),
      new THREE.Vector3(5.2, 15.6, -10.8),
      starRest.clone()
    );
    const trailMat = new THREE.MeshBasicMaterial({
      color: 0xffe49e,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const trailMesh = new THREE.Mesh(
      new THREE.TubeGeometry(trailCurve, 32, 0.12, 6, false),
      trailMat
    );
    this.root.add(trailMesh);

    // Terraced green Judean hills surrounding the Bethlehem stable courtyard
    const terrain = createTerrain({
      size: 160,
      segments: 80,
      color: 0x576d3f,
      map: this.textures.grass,
      roughness: 0.94,
      heightFn: (x, z) => {
        const distFromPlaza = Math.hypot(x, z + 3.5);
        const flat = THREE.MathUtils.smoothstep(distFromPlaza, 6.4, 15.5);
        const hills =
          Math.sin(x * 0.065 + z * 0.04) * 2.1 +
          Math.cos(z * 0.055 - x * 0.03) * 1.75;
        return Math.max(-0.2, hills * flat);
      },
    });
    this.root.add(terrain.mesh);

    // Cobblestone stable courtyard & winding Judean caravan road + village paths
    const courtyard = new THREE.Mesh(
      new THREE.CylinderGeometry(5.6, 6.0, 0.05, 32),
      new THREE.MeshStandardMaterial({
        color: 0x766c5f,
        map: this.textures.cobblestone,
        roughness: 0.9,
      })
    );
    courtyard.position.set(0, 0.01, -3.2);
    courtyard.receiveShadow = true;
    this.root.add(courtyard);

    const caravanRoad = createPathwayRoute({
      points: [
        [0.4, -1.6],
        [3.6, 2.2],
        [7.4, 6.4],
        [13.5, 13.0],
        [20.5, 20.5],
      ],
      width: 2.5,
      heightAt: terrain.heightAt,
      map: this.textures.dirtPath,
      color: 0x998465,
      samples: 54,
      borderStones: true,
      yOffset: 0.035,
    });
    this.root.add(caravanRoad);

    const westVillagePath = createPathwayRoute({
      points: [
        [-4.2, -3.6],
        [-9.0, -3.2],
        [-14.8, -5.8],
      ],
      width: 1.65,
      heightAt: terrain.heightAt,
      map: this.textures.cobblestone,
      color: 0x72695c,
      samples: 30,
      borderStones: true,
      yOffset: 0.035,
    });
    this.root.add(westVillagePath);

    // Golden ground radiance ring beneath the Star's beam (fades in as the beam touches down)
    const groundHaloMat = new THREE.MeshBasicMaterial({
      map: this.textures.softGlow,
      color: 0xffd578,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const groundHalo = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 11.5), groundHaloMat);
    groundHalo.rotation.x = -Math.PI / 2;
    groundHalo.position.set(0, 0.04, -6.4);
    this.root.add(groundHalo);

    // The Bethlehem Stable directly beneath the Star's luminous beam
    const stable = createStableStructure(this.textures);
    stable.scale.setScalar(0.88);
    stable.position.set(0, terrain.heightAt(0, -7.2), -7.2);
    this.root.add(stable);

    // Manger, Mary & Joseph welcoming the Wise Men
    const manger = createBabyJesusInManger(this.textures);
    manger.group.position.set(0, 0.02, -5.8);
    this.root.add(manger.group);
    this.actors.push(manger);

    const mary = createHumanFigure(this.textures, {
      robeColor: 0xe6dccb,
      cloakColor: 0x2a5285,
      headscarfColor: 0xf0e8da,
      height: 1.54,
      kneeling: true,
      armGesture: 'prayer',
    });
    mary.group.position.set(-1.15, 0.02, -6.15);
    mary.group.rotation.y = 0.72;
    this.root.add(mary.group);
    this.actors.push(mary);

    const joseph = createHumanFigure(this.textures, {
      robeColor: 0x705136,
      cloakColor: 0x453120,
      headscarfColor: 0xc2ab85,
      height: 1.7,
      hasStaff: true,
      hasBeard: true,
    });
    joseph.group.position.set(1.25, 0.02, -6.25);
    joseph.group.rotation.y = -0.65;
    this.root.add(joseph.group);
    this.actors.push(joseph);

    // The Three Wise Men: choreographed approach from the eastern dunes -> reverent bow & offering
    interface MagiChoreo {
      group: THREE.Group;
      startPos: THREE.Vector3;
      endPos: THREE.Vector3;
      delay: number;
      baseRotY: number;
    }

    const magiSpecs: Array<{
      start: [number, number];
      end: [number, number];
      rot: number;
      robe: number;
      cloak: number;
      headscarf: number;
      skin: number;
      crown?: boolean;
      turban?: boolean;
      gift: 'gold' | 'frankincense' | 'myrrh';
      delay: number;
    }> = [
      {
        start: [2.2, 2.2],
        end: [-2.05, -2.0],
        rot: 2.55,
        robe: 0x8e2432,
        cloak: 0xc9963e,
        headscarf: 0xd9c293,
        skin: 0xd9aa84,
        crown: true,
        gift: 'gold',
        delay: 0.4,
      },
      {
        start: [3.8, 3.0],
        end: [0.05, -1.55],
        rot: 3.12,
        robe: 0x234c7d,
        cloak: 0x1a3357,
        headscarf: 0xf0deb2,
        skin: 0xc49068,
        turban: true,
        gift: 'frankincense',
        delay: 0.9,
      },
      {
        start: [5.0, 2.0],
        end: [2.0, -2.1],
        rot: -2.55,
        robe: 0x245e45,
        cloak: 0x8a5b2b,
        headscarf: 0xe6cf9a,
        skin: 0x7c5036,
        turban: true,
        gift: 'myrrh',
        delay: 1.4,
      },
    ];

    const magiChoreo: MagiChoreo[] = [];
    for (const m of magiSpecs) {
      const wiseMan = createHumanFigure(this.textures, {
        robeColor: m.robe,
        cloakColor: m.cloak,
        headscarfColor: m.headscarf,
        skinColor: m.skin,
        height: 1.72,
        kneeling: false,
        hasBeard: true,
        hasCrown: m.crown,
        hasTurban: m.turban,
        giftType: m.gift,
        armGesture: 'prayer',
      });
      const startPos = new THREE.Vector3(
        m.start[0],
        terrain.heightAt(m.start[0], m.start[1]),
        m.start[1]
      );
      const endPos = new THREE.Vector3(
        m.end[0],
        terrain.heightAt(m.end[0], m.end[1]),
        m.end[1]
      );
      wiseMan.group.position.copy(startPos);
      wiseMan.group.rotation.y = m.rot;
      this.root.add(wiseMan.group);
      this.actors.push(wiseMan);
      magiChoreo.push({
        group: wiseMan.group,
        startPos,
        endPos,
        delay: m.delay,
        baseRotY: m.rot,
      });
    }

    // Two caravan attendants & two humble Bethlehem shepherds witnessing the Wise Men's arrival
    const witnessSpecs: Array<[number, number, number, number, number, boolean, 'awe' | 'neutral']> = [
      [4.2, 1.2, -2.2, 0x7d4c34, 0x4b2f21, true, 'awe'], // Caravan attendant 1
      [6.4, -0.4, -2.5, 0x5c4632, 0x3a2c20, true, 'neutral'], // Caravan attendant 2
      [-4.6, -2.4, 1.2, 0x6b5744, 0x3f3126, true, 'awe'], // Watching shepherd 1
      [-5.5, -0.4, 1.5, 0x594a3c, 0x352b22, true, 'awe'], // Watching shepherd 2
    ];
    for (const [wx, wz, rot, robe, cloak, staff, gesture] of witnessSpecs) {
      const person = createHumanFigure(this.textures, {
        robeColor: robe,
        cloakColor: cloak,
        headscarfColor: 0xc9b492,
        height: 1.66,
        hasStaff: staff,
        hasBeard: true,
        armGesture: gesture,
      });
      person.group.position.set(wx, terrain.heightAt(wx, wz), wz);
      person.group.rotation.y = rot;
      this.root.add(person.group);
      this.actors.push(person);
    }

    // Three ornate desert Camels resting near the eastern dunes
    const camelSpecs: [number, number, number, number][] = [
      [5.8, 2.5, 2.15, 0x8e2432],
      [8.0, 0.5, 2.45, 0x234c7d],
      [6.8, 5.1, 1.85, 0x245e45],
    ];
    for (const [cx, cz, rot, blanket] of camelSpecs) {
      const camel = createCamel(this.textures, blanket);
      camel.group.position.set(cx, terrain.heightAt(cx, cz), cz);
      camel.group.rotation.y = rot;
      this.root.add(camel.group);
      this.actors.push(camel);
    }

    // Warm caravan lantern posts flanking the hillside approach road
    for (const [lx, lz, rot] of [
      [4.6, 3.8, -2.0],
      [-4.5, -4.6, 0.9],
      [9.4, 7.6, -2.2],
    ]) {
      const lp = createLanternPost(this.textures, 2.8);
      lp.position.set(lx, terrain.heightAt(lx, lz), lz);
      lp.rotation.y = rot;
      this.root.add(lp);
    }

    // Judean olive & cypress trees, stone terrace walls, stone well, nearby Bethlehem homes & hillside grass
    for (const [ox, oz, sc] of [
      [-9.5, -5.0, 1.1],
      [11.2, -6.5, 1.05],
      [-11.5, 4.5, 0.98],
      [11.6, 4.2, 1.0],
    ]) {
      const olive = createOliveTree(this.textures, sc);
      olive.position.set(ox, terrain.heightAt(ox, oz) - 0.08, oz);
      this.root.add(olive);
      this.addSway(olive, 0.025, 1.15);
    }

    for (const [cx, cz, sc] of [
      [-8.2, -10.4, 1.15],
      [8.8, -11.2, 1.2],
      [-13.5, -1.2, 1.08],
      [14.2, -2.0, 1.12],
    ]) {
      const cypress = createCypressTree(this.textures, sc);
      cypress.position.set(cx, terrain.heightAt(cx, cz) - 0.05, cz);
      this.root.add(cypress);
      this.addSway(cypress, 0.022, 1.05);
    }

    for (const [wx, wz, len, rot] of [
      [-7.2, -7.8, 5.2, 0.42],
      [7.4, -7.6, 5.0, -0.44],
      [-7.4, 2.6, 4.6, 1.05],
    ]) {
      const wall = createStoneWall(this.textures, len, 0.82);
      wall.position.set(wx, terrain.heightAt(wx, wz) - 0.04, wz);
      wall.rotation.y = rot;
      this.root.add(wall);
    }

    const well = createStoneWell(this.textures);
    well.position.set(-6.8, terrain.heightAt(-6.8, -1.2), -1.2);
    this.root.add(well);

    for (const [hx, hz, ry] of [
      [-15.5, -9.5, 0.65],
      [14.8, -12.0, -0.55],
      [-14.2, 10.5, 2.1],
    ]) {
      const house = createJudeanHouse(this.textures, {
        width: 4.0,
        height: 3.0,
        depth: 3.4,
        wallColor: 0xcab490,
        hasGlowWindows: true,
      });
      house.position.set(hx, terrain.heightAt(hx, hz) - 0.14, hz);
      house.rotation.y = ry;
      this.root.add(house);
    }

    const hillsideGrass = createGrassField({
      count: 420,
      shrubCount: 40,
      spreadX: 48,
      spreadZ: 44,
      heightAt: terrain.heightAt,
      avoidFn: (x, z) =>
        Math.hypot(x, z + 3.2) < 6.2 ||
        Math.hypot(x + 6.8, z + 1.2) < 1.6 ||
        (x > 0 && z > -2 && Math.abs(x - z - 1.2) < 2.2),
      tintPalette: [0x58733d, 0x678347, 0x476032, 0x768a4d],
      seed: 705,
    });
    this.root.add(hillsideGrass);

    // Delicate incense wisps rising from the frankincense censer
    const incense = createFloatingMotes({
      count: 55,
      spreadX: 0.75,
      spreadY: 3.0,
      spreadZ: 0.75,
      center: [0.05, 1.8, -1.7],
      color: 0xffe4b2,
      size: 3.4,
      riseSpeed: 0.42,
    });
    this.root.add(incense.points);
    this.updaters.push((dt, el, rm) => incense.update(dt, el, rm));

    // Gentle snowfall that fades in gracefully as dawn warms the sky
    const snow = createSnowfall(460, 46, 24);
    snow.setIntensity?.(0.12);
    this.root.add(snow.points);

    // Balanced lighting (clear, unwashed shadows & rich midnight-to-dawn tones)
    this.root.add(new THREE.HemisphereLight(0x5d78b5, 0x33261a, 0.58));

    const starDir = new THREE.DirectionalLight(0xffdf96, 1.15);
    starDir.position.set(0, 18, -7);
    starDir.castShadow = true;
    starDir.shadow.mapSize.set(1024, 1024);
    starDir.shadow.camera.left = -18;
    starDir.shadow.camera.right = 18;
    starDir.shadow.camera.top = 18;
    starDir.shadow.camera.bottom = -18;
    starDir.shadow.bias = -0.0005;
    starDir.shadow.normalBias = 0.02;
    this.root.add(starDir);

    const dawnFill = new THREE.DirectionalLight(0xffa466, 0.18);
    dawnFill.position.set(16, 5, -18);
    this.root.add(dawnFill);

    const mangerGlow = new THREE.PointLight(0xffc966, 7.2, 14, 1.5);
    mangerGlow.position.set(0, 1.2, -5.6);
    this.root.add(mangerGlow);
    this.addFlickerLight(mangerGlow, 4.5);

    const _pos = new THREE.Vector3();

    // Master choreographed timeline: Star glides into presence -> Wise Men approach & bow -> Dawn breaks
    this.updaters.push((dt, el, rm, cam) => {
      snow.update(dt, el, rm);

      if (rm) {
        starOfBethlehem.group.position.copy(starRest);
        starOfBethlehem.update(el, cam, true);
        trailMat.opacity = 0;
        groundHaloMat.opacity = 0.42;
        for (const m of magiChoreo) {
          m.group.position.copy(m.endPos);
          m.group.rotation.x = 0.22;
        }
        return;
      }

      // 1) Star glides from eastern sky (0..3.6s) along graceful arc to settle over the stable
      const starGlideT = THREE.MathUtils.clamp(el / 3.6, 0, 1);
      const starEase = 1 - Math.pow(1 - starGlideT, 3);
      trailCurve.getPoint(starEase, _pos);
      starOfBethlehem.group.position.copy(_pos);
      starOfBethlehem.update(el, cam, false);

      // Fade out the arrival comet trail softly after the Star settles
      trailMat.opacity =
        starGlideT < 1
          ? Math.sin(starGlideT * Math.PI) * 0.42
          : Math.max(0, 0.15 - (el - 3.6) * 0.04);

      // Starlight beam landing glow on the stable courtyard
      const beamLandT = THREE.MathUtils.smoothstep(el, 2.0, 4.8);
      groundHaloMat.opacity = beamLandT * (0.42 + Math.sin(el * 2.2) * 0.06);
      starDir.intensity = 0.45 + starOfBethlehem.getPresenceFactor() * 0.95;

      // 2) Three Wise Men walk forward from the dunes (0.4s..5.8s), then kneel/bow in homage
      for (const m of magiChoreo) {
        const walkT = THREE.MathUtils.clamp((el - m.delay) / 4.2, 0, 1);
        const walkEase = THREE.MathUtils.smoothstep(walkT, 0, 1);
        m.group.position.lerpVectors(m.startPos, m.endPos, walkEase);
        // Gentle walking stride bounce while approaching
        const stride = walkT < 1 ? Math.abs(Math.sin(el * 5.2 + m.delay * 3)) * 0.06 : 0;

        // Once arrived, bow/kneel gently forward to present their treasure
        const bowT = THREE.MathUtils.clamp((el - (m.delay + 4.2)) / 1.8, 0, 1);
        const bowEase = THREE.MathUtils.smoothstep(bowT, 0, 1);
        m.group.position.y =
          terrain.heightAt(m.group.position.x, m.group.position.z) +
          stride -
          bowEase * 0.28;
        m.group.rotation.x = bowEase * 0.24;
      }

      // 3) Gradual night-to-dawn warming + snowfall
      this.dawnProgress = Math.min(1, this.dawnProgress + dt * 0.038);
      const t = THREE.MathUtils.smoothstep(this.dawnProgress, 0.12, 1.0);
      (sky.uniforms.uTopColor.value as THREE.Color).lerpColors(_nightTop, _dawnTop, t);
      (sky.uniforms.uMidColor.value as THREE.Color).lerpColors(_nightMid, _dawnMid, t);
      (sky.uniforms.uHorizonColor.value as THREE.Color).lerpColors(_nightHor, _dawnHor, t);
      sky.uniforms.uSunIntensity.value = 0.28 + t * 0.58;
      dawnFill.intensity = 0.18 + t * 0.85;
      snow.setIntensity?.(0.12 + t * 0.65);
      if (this.root.parent && (this.root.parent as THREE.Scene).fog) {
        const fog = (this.root.parent as THREE.Scene).fog as THREE.FogExp2;
        fog.color.lerpColors(_fogNight, _fogDawn, t);
      }
    });
  }

  public override enter(scene: THREE.Scene): void {
    this.dawnProgress = 0;
    super.enter(scene);
  }
}
