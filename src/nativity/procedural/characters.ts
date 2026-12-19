import * as THREE from 'three';
import { ProceduralTextureAtlas } from './textures';

export interface HumanFigureOptions {
  robeColor: number;
  cloakColor: number;
  headscarfColor?: number;
  skinColor?: number;
  height?: number;
  kneeling?: boolean;
  seated?: boolean;
  lying?: boolean;
  hasStaff?: boolean;
  hasCrown?: boolean;
  hasTurban?: boolean;
  hasBeard?: boolean;
  giftType?: 'gold' | 'frankincense' | 'myrrh';
  armGesture?: 'neutral' | 'prayer' | 'pointing' | 'holding-reins' | 'awe';
}

export interface AnimatedActor {
  group: THREE.Group;
  update: (elapsed: number, reduceMotion: boolean) => void;
}

/**
 * Adds a soft circular ground contact shadow plane directly beneath an actor or prop.
 */
export function addContactShadow(
  parent: THREE.Group,
  textures: ProceduralTextureAtlas,
  radius = 0.65
): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.02;
  parent.add(mesh);
  return mesh;
}

/**
 * Builds a dignified, faceless-stylized low-poly robed human figure (7–11 parts)
 * pivoted at bottom-center (y = 0).
 */
export function createHumanFigure(
  textures: ProceduralTextureAtlas,
  opts: HumanFigureOptions
): AnimatedActor {
  const group = new THREE.Group();
  const h = opts.height ?? 1.65;
  const s = h / 1.65;

  const robeMat = new THREE.MeshStandardMaterial({
    color: opts.robeColor,
    map: textures.fabric,
    roughness: 0.85,
    metalness: 0.04,
  });
  const cloakMat = new THREE.MeshStandardMaterial({
    color: opts.cloakColor,
    map: textures.fabric,
    roughness: 0.78,
    metalness: 0.08,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: opts.skinColor ?? 0xd7a882,
    roughness: 0.62,
    metalness: 0.02,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xe6b95c,
    roughness: 0.24,
    metalness: 0.88,
  });

  const bodyRig = new THREE.Group();
  group.add(bodyRig);

  if (opts.lying) {
    // Sleeping Joseph reclining on a mat
    const torsoGeo = new THREE.CylinderGeometry(0.22 * s, 0.3 * s, 1.15 * s, 10);
    torsoGeo.rotateZ(Math.PI / 2);
    const torso = new THREE.Mesh(torsoGeo, robeMat);
    torso.position.set(0, 0.24 * s, 0);
    torso.castShadow = true;
    bodyRig.add(torso);

    // Draped warm blanket over legs
    const blanket = new THREE.Mesh(
      new THREE.BoxGeometry(0.85 * s, 0.26 * s, 0.56 * s),
      cloakMat
    );
    blanket.position.set(0.22 * s, 0.2 * s, 0);
    blanket.castShadow = true;
    bodyRig.add(blanket);

    // Head resting on pillow
    const pillow = new THREE.Mesh(
      new THREE.BoxGeometry(0.32 * s, 0.14 * s, 0.44 * s),
      new THREE.MeshStandardMaterial({ color: 0xc9b492, roughness: 0.9 })
    );
    pillow.position.set(-0.66 * s, 0.09 * s, 0);
    bodyRig.add(pillow);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.17 * s, 12, 10), skinMat);
    head.position.set(-0.66 * s, 0.26 * s, 0);
    head.castShadow = true;
    bodyRig.add(head);

    const scarf = new THREE.Mesh(
      new THREE.SphereGeometry(0.18 * s, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62),
      cloakMat
    );
    scarf.position.set(-0.69 * s, 0.26 * s, 0);
    scarf.rotation.z = Math.PI * 0.48;
    bodyRig.add(scarf);

    addContactShadow(group, textures, 0.85 * s);
    return {
      group,
      update: (elapsed, reduceMotion) => {
        if (reduceMotion) return;
        bodyRig.scale.y = 1 + Math.sin(elapsed * 1.4) * 0.025;
      },
    };
  }

  // Sculpted draped robe using LatheGeometry
  const robeH = opts.kneeling ? 0.84 * s : opts.seated ? 0.96 * s : 1.24 * s;
  const lathePts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.36 * s, 0),
    new THREE.Vector2(0.33 * s, robeH * 0.25),
    new THREE.Vector2(0.24 * s, robeH * 0.68),
    new THREE.Vector2(0.2 * s, robeH),
    new THREE.Vector2(0.12 * s, robeH * 1.04),
  ];
  const robe = new THREE.Mesh(new THREE.LatheGeometry(lathePts, 14), robeMat);
  robe.castShadow = true;
  robe.receiveShadow = true;
  bodyRig.add(robe);

  // Draped mantle / cloak over shoulders
  const cloakPts = [
    new THREE.Vector2(0.35 * s, robeH * 0.16),
    new THREE.Vector2(0.28 * s, robeH * 0.62),
    new THREE.Vector2(0.24 * s, robeH * 0.96),
    new THREE.Vector2(0.14 * s, robeH * 1.03),
  ];
  const cloak = new THREE.Mesh(
    new THREE.LatheGeometry(cloakPts, 12, Math.PI * 0.18, Math.PI * 1.64),
    cloakMat
  );
  cloak.castShadow = true;
  bodyRig.add(cloak);

  // Sash / waist belt
  const sash = new THREE.Mesh(
    new THREE.TorusGeometry(0.22 * s, 0.032 * s, 8, 16),
    opts.hasCrown ? goldMat : cloakMat
  );
  sash.rotation.x = Math.PI / 2;
  sash.position.y = robeH * 0.64;
  bodyRig.add(sash);

  // Head & neck
  const headY = robeH + 0.19 * s;
  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07 * s, 0.09 * s, 0.12 * s, 8),
    skinMat
  );
  neck.position.y = robeH + 0.04 * s;
  bodyRig.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.155 * s, 14, 12), skinMat);
  head.position.y = headY;
  head.castShadow = true;
  bodyRig.add(head);

  if (opts.hasBeard) {
    const beard = new THREE.Mesh(
      new THREE.ConeGeometry(0.1 * s, 0.18 * s, 8),
      new THREE.MeshStandardMaterial({ color: 0x3b2a1f, roughness: 0.9 })
    );
    beard.rotation.x = Math.PI;
    beard.position.set(0, headY - 0.11 * s, 0.08 * s);
    bodyRig.add(beard);
  }

  // Headscarf / Veil / Turban / Crown
  if (opts.hasTurban) {
    const turban = new THREE.Mesh(
      new THREE.TorusGeometry(0.14 * s, 0.068 * s, 10, 16),
      new THREE.MeshStandardMaterial({
        color: opts.headscarfColor ?? 0xd8c39b,
        roughness: 0.72,
      })
    );
    turban.rotation.x = Math.PI / 2 - 0.15;
    turban.position.set(0, headY + 0.08 * s, 0);
    bodyRig.add(turban);

    const jewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.045 * s, 0), goldMat);
    jewel.position.set(0, headY + 0.1 * s, 0.19 * s);
    bodyRig.add(jewel);
  } else {
    const veilMat = new THREE.MeshStandardMaterial({
      color: opts.headscarfColor ?? opts.cloakColor,
      map: textures.fabric,
      roughness: 0.82,
    });
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.172 * s, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
      veilMat
    );
    cap.position.set(0, headY + 0.015 * s, -0.02 * s);
    cap.rotation.x = -0.22;
    bodyRig.add(cap);

    // Flowing scarf back drape
    const drape = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16 * s, 0.25 * s, 0.42 * s, 10, 1, true, Math.PI * 0.5, Math.PI),
      veilMat
    );
    drape.position.set(0, headY - 0.2 * s, -0.05 * s);
    bodyRig.add(drape);
  }

  if (opts.hasCrown) {
    const crown = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15 * s, 0.13 * s, 0.1 * s, 8, 1, true),
      goldMat
    );
    crown.position.set(0, headY + 0.14 * s, 0);
    bodyRig.add(crown);
  }

  // Arms
  const armGeo = new THREE.CapsuleGeometry(0.055 * s, 0.34 * s, 4, 8);
  const leftArm = new THREE.Mesh(armGeo, robeMat);
  const rightArm = new THREE.Mesh(armGeo, robeMat);
  leftArm.castShadow = true;
  rightArm.castShadow = true;

  const shoulderY = robeH * 0.88;
  leftArm.position.set(-0.24 * s, shoulderY - 0.12 * s, 0.06 * s);
  rightArm.position.set(0.24 * s, shoulderY - 0.12 * s, 0.06 * s);

  if (opts.armGesture === 'prayer') {
    leftArm.position.set(-0.14 * s, shoulderY - 0.14 * s, 0.22 * s);
    rightArm.position.set(0.14 * s, shoulderY - 0.14 * s, 0.22 * s);
    leftArm.rotation.set(Math.PI * 0.35, 0, -0.45);
    rightArm.rotation.set(Math.PI * 0.35, 0, 0.45);
  } else if (opts.armGesture === 'pointing') {
    leftArm.rotation.z = 0.22;
    rightArm.position.set(0.28 * s, shoulderY - 0.02 * s, 0.2 * s);
    rightArm.rotation.set(-Math.PI * 0.38, 0, -0.45);
  } else if (opts.armGesture === 'awe') {
    leftArm.position.set(-0.26 * s, shoulderY + 0.06 * s, 0.12 * s);
    rightArm.position.set(0.26 * s, shoulderY + 0.06 * s, 0.12 * s);
    leftArm.rotation.set(-0.4, 0, 0.55);
    rightArm.rotation.set(-0.4, 0, -0.55);
  } else if (opts.armGesture === 'holding-reins') {
    leftArm.rotation.set(-0.5, 0, 0.15);
    rightArm.rotation.set(-0.55, 0, -0.15);
  } else {
    leftArm.rotation.z = 0.2;
    rightArm.rotation.z = -0.2;
  }
  bodyRig.add(leftArm, rightArm);

  // Shepherd or traveler wooden staff
  if (opts.hasStaff) {
    const staffWood = new THREE.MeshStandardMaterial({
      color: 0x5c3e24,
      map: textures.wood,
      roughness: 0.86,
    });
    const staffShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022 * s, 0.028 * s, 1.75 * s, 8),
      staffWood
    );
    staffShaft.position.set(0.32 * s, 0.88 * s, 0.16 * s);
    staffShaft.rotation.z = -0.08;
    staffShaft.castShadow = true;
    bodyRig.add(staffShaft);

    const crook = new THREE.Mesh(
      new THREE.TorusGeometry(0.095 * s, 0.022 * s, 6, 12, Math.PI * 1.15),
      staffWood
    );
    crook.position.set(0.3 * s, 1.76 * s, 0.16 * s);
    crook.rotation.z = 0.2;
    bodyRig.add(crook);
  }

  // Magi Gift Vessels
  if (opts.giftType) {
    const giftGroup = new THREE.Group();
    giftGroup.position.set(0, shoulderY - 0.24 * s, 0.34 * s);
    if (opts.giftType === 'gold') {
      const chest = new THREE.Mesh(
        new THREE.BoxGeometry(0.26 * s, 0.16 * s, 0.18 * s),
        goldMat
      );
      const lid = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09 * s, 0.09 * s, 0.26 * s, 10, 1, false, 0, Math.PI),
        goldMat
      );
      lid.rotation.z = Math.PI / 2;
      lid.position.y = 0.08 * s;
      giftGroup.add(chest, lid);
    } else if (opts.giftType === 'frankincense') {
      const censer = new THREE.Mesh(
        new THREE.SphereGeometry(0.11 * s, 12, 10),
        goldMat
      );
      const dome = new THREE.Mesh(
        new THREE.ConeGeometry(0.1 * s, 0.14 * s, 10),
        goldMat
      );
      dome.position.y = 0.12 * s;
      const glow = new THREE.Mesh(
        new THREE.SphereGeometry(0.06 * s, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xffd27d })
      );
      giftGroup.add(censer, dome, glow);
    } else {
      // Myrrh alabaster & bronze amphora
      const jarPts = [
        new THREE.Vector2(0.01, 0),
        new THREE.Vector2(0.07 * s, 0),
        new THREE.Vector2(0.11 * s, 0.11 * s),
        new THREE.Vector2(0.045 * s, 0.2 * s),
        new THREE.Vector2(0.065 * s, 0.26 * s),
      ];
      const jar = new THREE.Mesh(
        new THREE.LatheGeometry(jarPts, 12),
        new THREE.MeshStandardMaterial({
          color: 0xc29e76,
          roughness: 0.28,
          metalness: 0.35,
        })
      );
      jar.position.y = -0.1 * s;
      giftGroup.add(jar);
    }
    bodyRig.add(giftGroup);
  }

  addContactShadow(group, textures, 0.45 * s);

  const phase = Math.random() * Math.PI * 2;
  return {
    group,
    update: (elapsed, reduceMotion) => {
      if (reduceMotion) return;
      const breathe = Math.sin(elapsed * 1.6 + phase) * 0.014;
      bodyRig.scale.y = 1 + breathe;
      head.rotation.x = Math.sin(elapsed * 0.9 + phase) * 0.03;
    },
  };
}

/**
 * Luminous stylized Angel (Gabriel / Dream Angel / Herald) with multi-layered
 * curved wings, golden sash, halo ring, and soft volumetric light rays.
 */
export function createAngelFigure(
  textures: ProceduralTextureAtlas,
  opts: { scale?: number; withRays?: boolean } = {}
): AnimatedActor {
  const s = opts.scale ?? 1.0;
  const group = new THREE.Group();
  const rig = new THREE.Group();
  group.add(rig);

  const gownMat = new THREE.MeshStandardMaterial({
    color: 0xfffaf0,
    emissive: 0xffe4aa,
    emissiveIntensity: 0.42,
    roughness: 0.45,
    metalness: 0.12,
  });

  const wingMat = new THREE.MeshStandardMaterial({
    color: 0xfff8e6,
    emissive: 0xffd98c,
    emissiveIntensity: 0.6,
    roughness: 0.35,
    metalness: 0.15,
    side: THREE.DoubleSide,
  });

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf7cf74,
    emissive: 0xe3a83c,
    emissiveIntensity: 0.55,
    roughness: 0.22,
    metalness: 0.85,
  });

  // Flowing sculpted celestial gown
  const pts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.42 * s, 0),
    new THREE.Vector2(0.32 * s, 0.45 * s),
    new THREE.Vector2(0.22 * s, 1.05 * s),
    new THREE.Vector2(0.2 * s, 1.38 * s),
    new THREE.Vector2(0.11 * s, 1.45 * s),
  ];
  const robe = new THREE.Mesh(new THREE.LatheGeometry(pts, 16), gownMat);
  rig.add(robe);

  // Golden sash
  const sash = new THREE.Mesh(new THREE.TorusGeometry(0.22 * s, 0.03 * s, 8, 18), goldMat);
  sash.rotation.x = Math.PI / 2;
  sash.position.y = 1.02 * s;
  rig.add(sash);

  // Head
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.16 * s, 14, 12),
    new THREE.MeshStandardMaterial({
      color: 0xffe9cf,
      emissive: 0xffd9a0,
      emissiveIntensity: 0.28,
      roughness: 0.48,
    })
  );
  head.position.y = 1.62 * s;
  rig.add(head);

  // Halo ring
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.22 * s, 0.02 * s, 8, 24), goldMat);
  halo.rotation.x = Math.PI / 2 - 0.25;
  halo.position.set(0, 1.88 * s, -0.04 * s);
  rig.add(halo);

  // Outstretched blessing arms
  const armGeo = new THREE.CapsuleGeometry(0.055 * s, 0.42 * s, 4, 8);
  const leftArm = new THREE.Mesh(armGeo, gownMat);
  leftArm.position.set(-0.28 * s, 1.26 * s, 0.14 * s);
  leftArm.rotation.set(-0.45, 0, 0.55);
  const rightArm = new THREE.Mesh(armGeo, gownMat);
  rightArm.position.set(0.28 * s, 1.26 * s, 0.14 * s);
  rightArm.rotation.set(-0.45, 0, -0.55);
  rig.add(leftArm, rightArm);

  // Layered feathered wings using extruded Bezier wing silhouette
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  wingShape.bezierCurveTo(0.35 * s, 0.65 * s, 1.05 * s, 0.85 * s, 1.22 * s, 0.3 * s);
  wingShape.bezierCurveTo(1.05 * s, -0.1 * s, 0.72 * s, -0.45 * s, 0.55 * s, -0.82 * s);
  wingShape.bezierCurveTo(0.32 * s, -0.55 * s, 0.14 * s, -0.35 * s, 0, -0.12 * s);
  wingShape.closePath();

  const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.04 * s,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.015 * s,
    bevelThickness: 0.015 * s,
  });

  const leftWingPivot = new THREE.Group();
  leftWingPivot.position.set(-0.12 * s, 1.3 * s, -0.14 * s);
  const leftWing = new THREE.Mesh(wingGeo, wingMat);
  leftWing.scale.x = -1;
  leftWingPivot.add(leftWing);
  leftWingPivot.rotation.y = 0.35;
  rig.add(leftWingPivot);

  const rightWingPivot = new THREE.Group();
  rightWingPivot.position.set(0.12 * s, 1.3 * s, -0.14 * s);
  const rightWing = new THREE.Mesh(wingGeo, wingMat);
  rightWingPivot.add(rightWing);
  rightWingPivot.rotation.y = -0.35;
  rig.add(rightWingPivot);

  // Soft golden aura sprite behind angel
  const aura = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: textures.softGlow,
      color: 0xffe49e,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  aura.scale.set(3.2 * s, 3.6 * s, 1);
  aura.position.set(0, 1.2 * s, -0.15 * s);
  rig.add(aura);

  // Optional diagonal light ray shafts behind Gabriel
  let raysGroup: THREE.Group | null = null;
  if (opts.withRays) {
    raysGroup = new THREE.Group();
    const rayMat = new THREE.MeshBasicMaterial({
      color: 0xffe6a6,
      transparent: true,
      opacity: 0.12,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    for (let i = 0; i < 4; i++) {
      const cone = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18 * s, 1.15 * s, 5.2 * s, 12, 1, true),
        rayMat
      );
      cone.position.set((i - 1.5) * 0.45 * s, 2.2 * s, -0.4 * s);
      cone.rotation.z = (i - 1.5) * 0.18;
      cone.rotation.x = 0.15;
      raysGroup.add(cone);
    }
    rig.add(raysGroup);
  }

  return {
    group,
    update: (elapsed, reduceMotion) => {
      if (reduceMotion) return;
      rig.position.y = Math.sin(elapsed * 1.35) * 0.14 * s;
      const flap = Math.sin(elapsed * 1.9) * 0.14;
      leftWingPivot.rotation.y = 0.38 + flap;
      rightWingPivot.rotation.y = -0.38 - flap;
      halo.rotation.z = Math.sin(elapsed * 0.8) * 0.08;
      if (raysGroup) {
        raysGroup.rotation.y = Math.sin(elapsed * 0.4) * 0.12;
      }
    },
  };
}

/**
 * Baby Jesus swaddled in linen inside a handcrafted wooden X-frame manger
 * filled with glowing golden straw.
 */
export function createBabyJesusInManger(textures: ProceduralTextureAtlas): AnimatedActor {
  const group = new THREE.Group();

  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x764f2c,
    map: textures.wood,
    roughness: 0.85,
  });
  const strawMat = new THREE.MeshStandardMaterial({
    color: 0xe6be63,
    map: textures.straw,
    emissive: 0x8a5b14,
    emissiveIntensity: 0.25,
    roughness: 0.9,
  });

  // Wooden X-frame legs (front & back)
  for (const xPos of [-0.42, 0.42]) {
    for (const tilt of [-0.46, 0.46]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.82, 0.08), woodMat);
      leg.position.set(xPos, 0.36, 0);
      leg.rotation.x = tilt;
      leg.castShadow = true;
      group.add(leg);
    }
  }

  // Wooden crib trough
  const troughBase = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.08, 0.56), woodMat);
  troughBase.position.y = 0.44;
  troughBase.castShadow = true;
  group.add(troughBase);

  for (const zSide of [-0.28, 0.28]) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.24, 0.06), woodMat);
    plank.position.set(0, 0.56, zSide);
    plank.rotation.x = zSide > 0 ? 0.24 : -0.24;
    plank.castShadow = true;
    group.add(plank);
  }

  // Soft mound of golden hay inside the manger
  const hayMound = new THREE.Mesh(new THREE.SphereGeometry(0.46, 12, 8), strawMat);
  hayMound.scale.set(1.18, 0.42, 0.64);
  hayMound.position.y = 0.56;
  group.add(hayMound);

  // Swaddled Baby Jesus
  const linenMat = new THREE.MeshStandardMaterial({
    color: 0xfffaf0,
    emissive: 0xffe4a8,
    emissiveIntensity: 0.55,
    roughness: 0.65,
  });
  const swaddle = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.32, 6, 10), linenMat);
  swaddle.rotation.z = Math.PI / 2;
  swaddle.position.set(0.04, 0.72, 0);
  group.add(swaddle);

  const babyHead = new THREE.Mesh(
    new THREE.SphereGeometry(0.095, 12, 10),
    new THREE.MeshStandardMaterial({
      color: 0xf4cfa8,
      emissive: 0xffd79e,
      emissiveIntensity: 0.3,
      roughness: 0.55,
    })
  );
  babyHead.position.set(-0.22, 0.77, 0);
  group.add(babyHead);

  // Subtle golden halo & radiant glow sprite over the Christ Child
  const glowSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: textures.softGlow,
      color: 0xffdfa0,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  glowSprite.scale.set(2.1, 2.1, 1);
  glowSprite.position.set(0, 0.92, 0);
  group.add(glowSprite);

  addContactShadow(group, textures, 0.85);

  return {
    group,
    update: (elapsed, reduceMotion) => {
      if (reduceMotion) return;
      const pulse = 0.82 + Math.sin(elapsed * 2.0) * 0.14;
      glowSprite.scale.set(2.0 * pulse, 2.0 * pulse, 1);
    },
  };
}

/**
 * Stylized Donkey (9 parts) with optional saddle blanket & animated walking/tail swish.
 */
export function createDonkey(
  textures: ProceduralTextureAtlas,
  opts: { withSaddle?: boolean; walking?: boolean } = {}
): AnimatedActor {
  const group = new THREE.Group();
  const coatMat = new THREE.MeshStandardMaterial({ color: 0x7c736b, roughness: 0.88 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x453e38, roughness: 0.9 });
  const muzzleMat = new THREE.MeshStandardMaterial({ color: 0xb9aea1, roughness: 0.82 });

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.62, 6, 10), coatMat);
  body.rotation.z = Math.PI / 2;
  body.position.set(0, 0.82, 0);
  body.castShadow = true;
  group.add(body);

  if (opts.withSaddle) {
    const blanket = new THREE.Mesh(
      new THREE.BoxGeometry(0.54, 0.36, 0.62),
      new THREE.MeshStandardMaterial({
        color: 0x8b3a3a,
        map: textures.fabric,
        roughness: 0.8,
      })
    );
    blanket.position.set(0, 0.88, 0);
    group.add(blanket);
  }

  // Neck & head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.19, 0.44, 8), coatMat);
  neck.position.set(0.48, 1.06, 0);
  neck.rotation.z = -0.5;
  group.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.set(0.68, 1.24, 0);
  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.22), coatMat);
  const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.18), muzzleMat);
  muzzle.position.set(0.22, -0.03, 0);
  headGroup.add(skull, muzzle);

  // Characteristic long donkey ears
  for (const z of [-0.07, 0.07]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.3, 6), coatMat);
    ear.position.set(-0.08, 0.22, z);
    ear.rotation.z = 0.24;
    ear.rotation.x = z > 0 ? 0.18 : -0.18;
    headGroup.add(ear);
  }
  group.add(headGroup);

  // Four legs
  const legGeo = new THREE.CylinderGeometry(0.06, 0.048, 0.72, 7);
  const legPositions: [number, number][] = [
    [0.32, 0.14],
    [0.32, -0.14],
    [-0.32, 0.14],
    [-0.32, -0.14],
  ];
  const legs: THREE.Mesh[] = [];
  for (const [lx, lz] of legPositions) {
    const leg = new THREE.Mesh(legGeo, darkMat);
    leg.position.set(lx, 0.36, lz);
    leg.castShadow = true;
    group.add(leg);
    legs.push(leg);
  }

  // Tail pivot
  const tailPivot = new THREE.Group();
  tailPivot.position.set(-0.48, 0.84, 0);
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.02, 0.42, 6), darkMat);
  tail.position.y = -0.2;
  tailPivot.add(tail);
  group.add(tailPivot);

  addContactShadow(group, textures, 0.75);

  const phase = Math.random() * Math.PI * 2;
  return {
    group,
    update: (elapsed, reduceMotion) => {
      if (reduceMotion) return;
      tailPivot.rotation.x = Math.sin(elapsed * 3.1 + phase) * 0.22;
      headGroup.rotation.z = Math.sin(elapsed * 1.4 + phase) * 0.06;
      if (opts.walking) {
        const stride = Math.sin(elapsed * 3.6);
        legs[0].rotation.z = stride * 0.26;
        legs[3].rotation.z = stride * 0.26;
        legs[1].rotation.z = -stride * 0.26;
        legs[2].rotation.z = -stride * 0.26;
        body.position.y = 0.82 + Math.abs(stride) * 0.03;
      }
    },
  };
}

/**
 * Gentle Stable Ox (resting or standing) with curved horns and tail swish.
 */
export function createOx(
  textures: ProceduralTextureAtlas,
  lying = true
): AnimatedActor {
  const group = new THREE.Group();
  const coatMat = new THREE.MeshStandardMaterial({ color: 0x6b4730, roughness: 0.86 });
  const hornMat = new THREE.MeshStandardMaterial({ color: 0xdfd3bc, roughness: 0.42 });

  const yOff = lying ? 0.42 : 0.92;
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.88, 6, 12), coatMat);
  body.rotation.z = Math.PI / 2;
  body.position.set(0, yOff, 0);
  body.castShadow = true;
  group.add(body);

  const headGroup = new THREE.Group();
  headGroup.position.set(0.76, yOff + 0.28, 0);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.34), coatMat);
  headGroup.add(head);

  for (const z of [-0.17, 0.17]) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.32, 7), hornMat);
    horn.position.set(0, 0.22, z);
    horn.rotation.x = z > 0 ? 0.72 : -0.72;
    horn.rotation.z = -0.35;
    headGroup.add(horn);
  }
  group.add(headGroup);

  if (!lying) {
    const legGeo = new THREE.CylinderGeometry(0.09, 0.07, 0.82, 7);
    for (const [lx, lz] of [
      [0.4, 0.22],
      [0.4, -0.22],
      [-0.4, 0.22],
      [-0.4, -0.22],
    ]) {
      const leg = new THREE.Mesh(legGeo, coatMat);
      leg.position.set(lx, 0.41, lz);
      group.add(leg);
    }
  }

  const tailPivot = new THREE.Group();
  tailPivot.position.set(-0.62, yOff, 0);
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.02, 0.46, 6), coatMat);
  tail.position.y = -0.22;
  tailPivot.add(tail);
  group.add(tailPivot);

  addContactShadow(group, textures, 1.0);

  return {
    group,
    update: (elapsed, reduceMotion) => {
      if (reduceMotion) return;
      headGroup.rotation.y = Math.sin(elapsed * 0.75) * 0.1;
      tailPivot.rotation.x = Math.sin(elapsed * 2.5) * 0.18;
    },
  };
}

/**
 * Fluffy stylized Sheep (standing or resting).
 */
export function createSheep(
  textures: ProceduralTextureAtlas,
  lying = false
): AnimatedActor {
  const group = new THREE.Group();
  const woolMat = new THREE.MeshStandardMaterial({ color: 0xf0ebe0, roughness: 0.95 });
  const faceMat = new THREE.MeshStandardMaterial({ color: 0x3b332c, roughness: 0.78 });

  const yBase = lying ? 0.26 : 0.5;
  const puffOffsets: [number, number, number, number][] = [
    [0, yBase, 0, 0.28],
    [0.18, yBase + 0.04, 0.05, 0.22],
    [-0.18, yBase + 0.02, -0.04, 0.23],
    [0.02, yBase + 0.08, -0.08, 0.21],
  ];
  for (const [x, y, z, r] of puffOffsets) {
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), woolMat);
    puff.position.set(x, y, z);
    puff.castShadow = true;
    group.add(puff);
  }

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), faceMat);
  head.scale.set(1.25, 0.92, 0.85);
  head.position.set(0.36, yBase + 0.08, 0);
  group.add(head);

  if (!lying) {
    const legGeo = new THREE.CylinderGeometry(0.036, 0.028, 0.42, 6);
    for (const [lx, lz] of [
      [0.14, 0.1],
      [0.14, -0.1],
      [-0.14, 0.1],
      [-0.14, -0.1],
    ]) {
      const leg = new THREE.Mesh(legGeo, faceMat);
      leg.position.set(lx, 0.21, lz);
      group.add(leg);
    }
  }

  addContactShadow(group, textures, 0.44);
  const phase = Math.random() * Math.PI * 2;
  return {
    group,
    update: (elapsed, reduceMotion) => {
      if (reduceMotion) return;
      head.rotation.z = Math.sin(elapsed * 1.2 + phase) * 0.08;
    },
  };
}

/**
 * Desert Camel with ornate saddle tapestry for the Three Wise Men.
 */
export function createCamel(
  textures: ProceduralTextureAtlas,
  blanketColor = 0x8e2b36
): AnimatedActor {
  const group = new THREE.Group();
  const coatMat = new THREE.MeshStandardMaterial({ color: 0xc29864, roughness: 0.88 });
  const saddleMat = new THREE.MeshStandardMaterial({
    color: blanketColor,
    map: textures.fabric,
    roughness: 0.72,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xe3b85a,
    roughness: 0.28,
    metalness: 0.82,
  });

  // Main torso
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.38, 0.86, 6, 12), coatMat);
  torso.rotation.z = Math.PI / 2;
  torso.position.set(0, 1.38, 0);
  torso.castShadow = true;
  group.add(torso);

  // Hump
  const hump = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), coatMat);
  hump.scale.set(1.15, 1.0, 0.85);
  hump.position.set(-0.04, 1.76, 0);
  group.add(hump);

  // Ornate saddle cloth & gold trim
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.56, 0.84), saddleMat);
  blanket.position.set(-0.04, 1.62, 0);
  group.add(blanket);

  const trim = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.06, 0.88), goldMat);
  trim.position.set(-0.04, 1.36, 0);
  group.add(trim);

  // Curved neck (2 segments) + noble head
  const neckLow = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.72, 8), coatMat);
  neckLow.position.set(0.68, 1.48, 0);
  neckLow.rotation.z = -0.95;
  group.add(neckLow);

  const neckUp = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.68, 8), coatMat);
  neckUp.position.set(0.98, 1.92, 0);
  neckUp.rotation.z = 0.22;
  group.add(neckUp);

  const headGroup = new THREE.Group();
  headGroup.position.set(1.12, 2.24, 0);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.22), coatMat);
  headGroup.add(head);
  group.add(headGroup);

  // Long legs
  const legGeo = new THREE.CylinderGeometry(0.075, 0.055, 1.3, 7);
  for (const [lx, lz] of [
    [0.42, 0.2],
    [0.42, -0.2],
    [-0.42, 0.2],
    [-0.42, -0.2],
  ]) {
    const leg = new THREE.Mesh(legGeo, coatMat);
    leg.position.set(lx, 0.65, lz);
    leg.castShadow = true;
    group.add(leg);
  }

  addContactShadow(group, textures, 1.05);
  const phase = Math.random() * Math.PI * 2;
  return {
    group,
    update: (elapsed, reduceMotion) => {
      if (reduceMotion) return;
      headGroup.rotation.z = Math.sin(elapsed * 1.1 + phase) * 0.06;
    },
  };
}

export interface SantaHandle {
  group: THREE.Group;
  carriedGift: THREE.Group;
  setPose: (
    mode: 'riding' | 'walking' | 'placing' | 'waving',
    elapsed: number,
    bendAmount?: number
  ) => void;
}

/**
 * Festive multi-part Santa Claus (crimson fur-trimmed coat, wide belt with gold
 * buckle, fluffy white beard, hat with pom-pom, boots, articulated arms & legs,
 * and a wrapped gift box he carries to the Christmas tree).
 */
export function createSantaClaus(textures: ProceduralTextureAtlas): SantaHandle {
  const group = new THREE.Group();
  const rig = new THREE.Group();
  group.add(rig);

  const redMat = new THREE.MeshStandardMaterial({
    color: 0xb81d2c,
    map: textures.fabric,
    roughness: 0.78,
  });
  const furMat = new THREE.MeshStandardMaterial({ color: 0xf7f5f0, roughness: 0.92 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x1d1a1a, roughness: 0.42 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf2c962,
    metalness: 0.85,
    roughness: 0.22,
  });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf0be9c, roughness: 0.62 });

  // Articulated legs + black winter boots
  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.15, 0.56, 0);
  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.15, 0.56, 0);

  for (const legPivot of [leftLegPivot, rightLegPivot]) {
    const pant = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.4, 8), redMat);
    pant.position.y = -0.2;
    const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.105, 0.22, 8), bootMat);
    boot.position.y = -0.45;
    boot.castShadow = true;
    legPivot.add(pant, boot);
    rig.add(legPivot);
  }

  // Jolly upper torso pivot (so Santa can bend forward smoothly when placing gifts)
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.56, 0);
  rig.add(torsoPivot);

  const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.38, 0.82, 14), redMat);
  coat.position.y = 0.42;
  coat.castShadow = true;
  torsoPivot.add(coat);

  // White fur coat hem & front trim
  const hemFur = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.055, 8, 18), furMat);
  hemFur.rotation.x = Math.PI / 2;
  hemFur.position.y = 0.04;
  const frontFur = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.74, 0.08), furMat);
  frontFur.position.set(0, 0.42, 0.3);
  torsoPivot.add(hemFur, frontFur);

  // Black leather belt & golden buckle
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.325, 0.34, 0.11, 14), bootMat);
  belt.position.y = 0.3;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.13, 0.06), goldMat);
  buckle.position.set(0, 0.3, 0.33);
  torsoPivot.add(belt, buckle);

  // Toy sack slung gently on Santa's back
  const sack = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0x7c4e28, map: textures.fabric, roughness: 0.9 })
  );
  sack.scale.set(0.95, 1.15, 0.82);
  sack.position.set(0, 0.55, -0.32);
  sack.castShadow = true;
  torsoPivot.add(sack);

  // Head, fluffy beard & classic crimson hat with white pom-pom
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 12), skinMat);
  head.position.y = 0.96;
  head.castShadow = true;
  torsoPivot.add(head);

  const beard = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.28, 10), furMat);
  beard.rotation.x = Math.PI;
  beard.position.set(0, 0.82, 0.11);
  const mustache = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.12, 4, 6), furMat);
  mustache.rotation.z = Math.PI / 2;
  mustache.position.set(0, 0.91, 0.16);
  torsoPivot.add(beard, mustache);

  const hatBrim = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.042, 8, 16), furMat);
  hatBrim.rotation.x = Math.PI / 2;
  hatBrim.position.y = 1.07;
  const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.38, 10), redMat);
  hatCone.position.set(-0.04, 1.24, -0.05);
  hatCone.rotation.z = 0.28;
  hatCone.rotation.x = -0.22;
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), furMat);
  pom.position.set(-0.14, 1.4, -0.14);
  torsoPivot.add(hatBrim, hatCone, pom);

  // Articulated arms
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.28, 0.72, 0);
  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.28, 0.72, 0);

  for (const armPivot of [leftArmPivot, rightArmPivot]) {
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.32, 4, 8), redMat);
    sleeve.position.y = -0.18;
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.028, 6, 10), furMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.34;
    const mitten = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), bootMat);
    mitten.position.y = -0.39;
    armPivot.add(sleeve, cuff, mitten);
    torsoPivot.add(armPivot);
  }

  // Wrapped gift box held in Santa's hands while walking to the tree
  const carriedGift = new THREE.Group();
  const giftBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.3, 0.36),
    new THREE.MeshStandardMaterial({ color: 0x225a94, roughness: 0.45 })
  );
  const ribA = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.32, 0.07), goldMat);
  const ribB = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.32, 0.38), goldMat);
  carriedGift.add(giftBox, ribA, ribB);
  carriedGift.position.set(0, 0.46, 0.44);
  torsoPivot.add(carriedGift);

  addContactShadow(group, textures, 0.52);

  return {
    group,
    carriedGift,
    setPose: (mode, elapsed, bendAmount = 0) => {
      if (mode === 'riding') {
        torsoPivot.rotation.x = 0.06;
        leftLegPivot.rotation.x = -0.55;
        rightLegPivot.rotation.x = -0.55;
        leftLegPivot.rotation.z = -0.36;
        rightLegPivot.rotation.z = 0.36;
        leftArmPivot.rotation.set(-0.75, 0, 0.15);
        rightArmPivot.rotation.set(-0.75, 0, -0.15);
      } else if (mode === 'walking') {
        const stride = Math.sin(elapsed * 6.5);
        torsoPivot.rotation.x = 0.05;
        leftLegPivot.rotation.set(stride * 0.42, 0, 0);
        rightLegPivot.rotation.set(-stride * 0.42, 0, 0);
        leftArmPivot.rotation.set(-0.95, 0, -0.18);
        rightArmPivot.rotation.set(-0.95, 0, 0.18);
      } else if (mode === 'placing') {
        torsoPivot.rotation.x = bendAmount * 0.62;
        leftLegPivot.rotation.set(0, 0, 0);
        rightLegPivot.rotation.set(0, 0, 0);
        leftArmPivot.rotation.set(-0.85 - bendAmount * 0.35, 0, -0.12);
        rightArmPivot.rotation.set(-0.85 - bendAmount * 0.35, 0, 0.12);
      } else {
        // Waving warmly beside the tree
        torsoPivot.rotation.x = 0;
        leftLegPivot.rotation.set(0, 0, 0);
        rightLegPivot.rotation.set(0, 0, 0);
        leftArmPivot.rotation.set(0, 0, 0.22);
        rightArmPivot.rotation.set(-2.4, 0, -0.35 + Math.sin(elapsed * 5.2) * 0.32);
      }
    },
  };
}

export interface ReindeerHandle {
  group: THREE.Group;
  saddleAnchor: THREE.Object3D;
  updateMotion: (elapsed: number, trotting: boolean, reduceMotion: boolean) => void;
}

/**
 * Majestic festive Reindeer (Rudolph) with branched antlers, glowing ruby-red
 * nose, festive red & gold harness with jingle bells, and articulated trotting legs.
 */
export function createReindeer(textures: ProceduralTextureAtlas): ReindeerHandle {
  const group = new THREE.Group();
  const coatMat = new THREE.MeshStandardMaterial({ color: 0x7b4f2e, roughness: 0.84 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0xc9a882, roughness: 0.88 });
  const hoofMat = new THREE.MeshStandardMaterial({ color: 0x261d17, roughness: 0.55 });
  const antlerMat = new THREE.MeshStandardMaterial({ color: 0xcdb896, roughness: 0.65 });
  const harnessMat = new THREE.MeshStandardMaterial({ color: 0xb81d2c, roughness: 0.55 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf5cc62,
    metalness: 0.88,
    roughness: 0.2,
  });

  // Body & festive saddle blanket (faces +Z forward for intuitive path lookAt!)
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.78, 8, 12), coatMat);
  body.rotation.x = Math.PI / 2;
  body.position.set(0, 1.02, 0);
  body.castShadow = true;
  group.add(body);

  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.36, 0.62), harnessMat);
  saddle.position.set(0, 1.1, -0.02);
  const saddleTrim = new THREE.Mesh(new THREE.BoxGeometry(0.71, 0.06, 0.66), goldMat);
  saddleTrim.position.set(0, 0.94, -0.02);
  group.add(saddle, saddleTrim);

  // Saddle anchor where Santa rides cleanly
  const saddleAnchor = new THREE.Object3D();
  saddleAnchor.position.set(0, 1.08, -0.02);
  group.add(saddleAnchor);

  // Festive collar with golden jingle bells
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.055, 8, 16), harnessMat);
  collar.position.set(0, 1.18, 0.45);
  collar.rotation.x = 0.55;
  group.add(collar);
  for (let b = 0; b < 5; b++) {
    const ang = -0.9 + (b / 4) * 1.8;
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), goldMat);
    bell.position.set(Math.sin(ang) * 0.26, 1.06, 0.48 + Math.cos(ang) * 0.14);
    group.add(bell);
  }

  // Proud arched neck & head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.21, 0.62, 8), coatMat);
  neck.position.set(0, 1.38, 0.52);
  neck.rotation.x = 0.36;
  neck.castShadow = true;
  group.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.66, 0.72);
  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.42), coatMat);
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.22), bellyMat);
  snout.position.set(0, -0.03, 0.25);

  // Glowing Rudolph red nose!
  const redNose = new THREE.Mesh(
    new THREE.SphereGeometry(0.062, 10, 8),
    new THREE.MeshStandardMaterial({
      color: 0xff2c38,
      emissive: 0xff1e2a,
      emissiveIntensity: 1.9,
      roughness: 0.2,
    })
  );
  redNose.position.set(0, -0.01, 0.37);
  headGroup.add(skull, snout, redNose);

  // Branched antlers (left & right)
  for (const sx of [-1, 1]) {
    const antlerGroup = new THREE.Group();
    antlerGroup.position.set(sx * 0.11, 0.14, -0.04);
    antlerGroup.rotation.z = -sx * 0.32;
    antlerGroup.rotation.x = -0.18;

    const mainBranch = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.032, 0.62, 6),
      antlerMat
    );
    mainBranch.position.y = 0.31;
    const tine1 = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.022, 0.28, 6), antlerMat);
    tine1.position.set(sx * 0.08, 0.36, 0.1);
    tine1.rotation.x = 0.68;
    const tine2 = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.02, 0.24, 6), antlerMat);
    tine2.position.set(sx * 0.1, 0.52, -0.04);
    tine2.rotation.z = -sx * 0.55;
    antlerGroup.add(mainBranch, tine1, tine2);
    headGroup.add(antlerGroup);
  }
  group.add(headGroup);

  // Short fluffy white tail
  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), bellyMat);
  tail.position.set(0, 1.12, -0.62);
  group.add(tail);

  // Four articulated legs (pivoted at shoulders/hips)
  const legs: THREE.Group[] = [];
  const legSpecs: [number, number][] = [
    [-0.18, 0.38],
    [0.18, 0.38],
    [-0.18, -0.38],
    [0.18, -0.38],
  ];
  for (const [lx, lz] of legSpecs) {
    const pivot = new THREE.Group();
    pivot.position.set(lx, 0.88, lz);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.048, 0.78, 7), coatMat);
    upper.position.y = -0.39;
    upper.castShadow = true;
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.058, 0.12, 7), hoofMat);
    hoof.position.y = -0.82;
    pivot.add(upper, hoof);
    group.add(pivot);
    legs.push(pivot);
  }

  addContactShadow(group, textures, 0.92);

  return {
    group,
    saddleAnchor,
    updateMotion: (elapsed, trotting, reduceMotion) => {
      if (reduceMotion) return;
      if (trotting) {
        const stride = Math.sin(elapsed * 7.2);
        legs[0].rotation.x = stride * 0.45;
        legs[3].rotation.x = stride * 0.45;
        legs[1].rotation.x = -stride * 0.45;
        legs[2].rotation.x = -stride * 0.45;
        body.position.y = 1.02 + Math.abs(stride) * 0.05;
        saddleAnchor.position.y = 1.08 + Math.abs(stride) * 0.05;
        headGroup.rotation.x = Math.sin(elapsed * 7.2) * 0.08;
      } else {
        legs.forEach((l) => (l.rotation.x *= 0.85));
        body.position.y = 1.02;
        saddleAnchor.position.y = 1.08;
        headGroup.rotation.x = Math.sin(elapsed * 1.4) * 0.07;
        headGroup.rotation.y = Math.sin(elapsed * 0.9) * 0.14;
      }
    },
  };
}
