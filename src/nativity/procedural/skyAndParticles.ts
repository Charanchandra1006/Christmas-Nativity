import * as THREE from 'three';

export interface SkyConfig {
  topColor: number;
  midColor: number;
  horizonColor: number;
  groundColor: number;
  sunDir?: [number, number, number];
  sunColor?: number;
  sunIntensity?: number;
  radius?: number;
}

export interface SkyHandle {
  mesh: THREE.Mesh;
  uniforms: Record<string, THREE.IUniform>;
}

/**
 * Custom GLSL atmospheric sky dome supporting dusk, deep night, golden hour,
 * and smooth dawn transitions.
 */
export function createProceduralSky(config: SkyConfig): SkyHandle {
  const uniforms: Record<string, THREE.IUniform> = {
    uTopColor: { value: new THREE.Color(config.topColor) },
    uMidColor: { value: new THREE.Color(config.midColor) },
    uHorizonColor: { value: new THREE.Color(config.horizonColor) },
    uGroundColor: { value: new THREE.Color(config.groundColor) },
    uSunDir: {
      value: new THREE.Vector3(...(config.sunDir ?? [0.2, 0.35, -0.9])).normalize(),
    },
    uSunColor: { value: new THREE.Color(config.sunColor ?? 0xffe4b0) },
    uSunIntensity: { value: config.sunIntensity ?? 0.3 },
  };

  const geo = new THREE.SphereGeometry(config.radius ?? 140, 36, 24);
  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uGroundColor;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uSunIntensity;
      varying vec3 vWorldDir;

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = dir.y;
        vec3 col;
        if (h >= 0.0) {
          float midT = smoothstep(0.0, 0.34, h);
          float topT = smoothstep(0.24, 0.85, h);
          col = mix(uHorizonColor, uMidColor, midT);
          col = mix(col, uTopColor, topT);
        } else {
          col = mix(uHorizonColor, uGroundColor, smoothstep(0.0, -0.25, h));
        }
        float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
        float glow = pow(sunDot, 10.0) * 0.45 + pow(sunDot, 96.0) * 1.1;
        col += uSunColor * glow * uSunIntensity;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = -10;
  return { mesh, uniforms };
}

export interface StarfieldHandle {
  group: THREE.Group;
  update: (dt: number, elapsed: number, reduceMotion: boolean) => void;
}

/**
 * Shader-based twinkling starfield + occasional gentle shooting stars.
 */
export function createStarfield(
  count = 900,
  radius = 120,
  minElevation = 0.05
): StarfieldHandle {
  const group = new THREE.Group();

  const positions = new Float32Array(count * 3);
  const scales = new Float32Array(count);
  const phases = new Float32Array(count);
  const colors = new Float32Array(count * 3);

  const palette = [
    new THREE.Color('#fff9e8'),
    new THREE.Color('#ffe0a3'),
    new THREE.Color('#d6e6ff'),
    new THREE.Color('#ffffff'),
  ];

  for (let i = 0; i < count; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(minElevation + Math.random() * (1 - minElevation));
    const r = radius * (0.88 + Math.random() * 0.14);
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.cos(phi);
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

    scales[i] = 1.4 + Math.pow(Math.random(), 2.2) * 3.8;
    phases[i] = Math.random() * Math.PI * 2;

    const c = palette[Math.floor(Math.random() * palette.length)];
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
    },
    vertexShader: /* glsl */ `
      attribute float aScale;
      attribute float aPhase;
      attribute vec3 aColor;
      uniform float uTime;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        vColor = aColor;
        float twinkle = 0.62 + 0.38 * sin(uTime * (1.2 + mod(aPhase, 1.6)) + aPhase * 3.0);
        vAlpha = twinkle;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        gl_PointSize = aScale * uPixelRatio * (180.0 / max(-mvPosition.z, 1.0));
        gl_PointSize = clamp(gl_PointSize, 1.5, 14.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        vec2 p = gl_PointCoord - 0.5;
        float d = length(p);
        float core = smoothstep(0.48, 0.04, d);
        float sparkle = max(
          smoothstep(0.12, 0.0, abs(p.x)) * smoothstep(0.45, 0.0, abs(p.y)),
          smoothstep(0.12, 0.0, abs(p.y)) * smoothstep(0.45, 0.0, abs(p.x))
        ) * 0.45;
        float alpha = (core + sparkle) * vAlpha;
        if (alpha < 0.02) discard;
        gl_FragColor = vec4(vColor, alpha);
      }
    `,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  group.add(points);

  // Shooting Star streaks (2 reusable glowing streaks)
  interface Streak {
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    active: boolean;
    timer: number;
    duration: number;
    start: THREE.Vector3;
    vel: THREE.Vector3;
    cooldown: number;
  }

  const streaks: Streak[] = [];
  const streakGeo = new THREE.ConeGeometry(0.14, 5.2, 6);
  streakGeo.rotateX(Math.PI / 2);

  for (let i = 0; i < 2; i++) {
    const smat = new THREE.MeshBasicMaterial({
      color: 0xfff5d6,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    const smesh = new THREE.Mesh(streakGeo, smat);
    smesh.visible = false;
    group.add(smesh);
    streaks.push({
      mesh: smesh,
      mat: smat,
      active: false,
      timer: 0,
      duration: 1.1,
      start: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      cooldown: 3.5 + i * 5.2,
    });
  }

  const _tmpTarget = new THREE.Vector3();

  return {
    group,
    update: (dt, elapsed, reduceMotion) => {
      mat.uniforms.uTime.value = reduceMotion ? 0 : elapsed;

      if (reduceMotion) {
        streaks.forEach((s) => {
          s.mesh.visible = false;
        });
        return;
      }

      for (const s of streaks) {
        if (!s.active) {
          s.cooldown -= dt;
          if (s.cooldown <= 0) {
            s.active = true;
            s.timer = 0;
            s.duration = 0.9 + Math.random() * 0.6;
            const ang = Math.random() * Math.PI * 2;
            const dist = radius * 0.78;
            s.start.set(
              Math.cos(ang) * dist,
              36 + Math.random() * 30,
              Math.sin(ang) * dist
            );
            s.vel
              .set(
                -Math.sin(ang) * 28 + (Math.random() - 0.5) * 12,
                -15 - Math.random() * 8,
                Math.cos(ang) * 28 + (Math.random() - 0.5) * 12
              );
            s.mesh.position.copy(s.start);
            _tmpTarget.copy(s.start).add(s.vel);
            s.mesh.lookAt(_tmpTarget);
            s.mesh.visible = true;
          }
        } else {
          s.timer += dt;
          const p = s.timer / s.duration;
          if (p >= 1) {
            s.active = false;
            s.mesh.visible = false;
            s.cooldown = 5 + Math.random() * 7;
          } else {
            s.mesh.position.addScaledVector(s.vel, dt);
            s.mat.opacity = Math.sin(p * Math.PI) * 0.9;
          }
        }
      }
    },
  };
}

export interface ParticleSystemHandle {
  points: THREE.Points;
  update: (dt: number, elapsed: number, reduceMotion: boolean) => void;
  setIntensity?: (val: number) => void;
}

/**
 * Drifting gentle snowfall particle system (shader-animated in GPU for 60 fps).
 */
export function createSnowfall(
  count = 650,
  area = 44,
  height = 24
): ParticleSystemHandle {
  const positions = new Float32Array(count * 3);
  const speeds = new Float32Array(count);
  const phases = new Float32Array(count);
  const sizes = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * area;
    positions[i * 3 + 1] = Math.random() * height;
    positions[i * 3 + 2] = (Math.random() - 0.5) * area;
    speeds[i] = 0.7 + Math.random() * 1.1;
    phases[i] = Math.random() * Math.PI * 2;
    sizes[i] = 2.6 + Math.random() * 4.4;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uHeight: { value: height },
      uOpacity: { value: 0.82 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
    },
    vertexShader: /* glsl */ `
      attribute float aSpeed;
      attribute float aPhase;
      attribute float aSize;
      uniform float uTime;
      uniform float uHeight;
      uniform float uPixelRatio;
      varying float vAlpha;

      void main() {
        vec3 pos = position;
        pos.y = mod(pos.y - uTime * aSpeed, uHeight);
        pos.x += sin(uTime * 0.7 + aPhase) * 0.9;
        pos.z += cos(uTime * 0.55 + aPhase * 1.3) * 0.9;
        vAlpha = smoothstep(0.0, 2.0, pos.y) * smoothstep(uHeight, uHeight - 2.5, pos.y);
        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(aSize * uPixelRatio * (34.0 / max(-mv.z, 1.0)), 1.5, 12.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.08, d) * vAlpha * uOpacity;
        if (a < 0.01) discard;
        gl_FragColor = vec4(0.95, 0.97, 1.0, a);
      }
    `,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;

  return {
    points,
    update: (_dt, elapsed, reduceMotion) => {
      mat.uniforms.uTime.value = reduceMotion ? 0 : elapsed;
    },
    setIntensity: (val: number) => {
      mat.uniforms.uOpacity.value = val;
    },
  };
}

/**
 * Floating golden light motes, fireflies, incense wisps, or wind-blown desert dust.
 */
export function createFloatingMotes(opts: {
  count: number;
  spreadX: number;
  spreadY: number;
  spreadZ: number;
  center?: [number, number, number];
  color?: number;
  size?: number;
  riseSpeed?: number;
  driftX?: number;
}): ParticleSystemHandle {
  const {
    count,
    spreadX,
    spreadY,
    spreadZ,
    center = [0, 2, 0],
    color = 0xffdca0,
    size = 4.2,
    riseSpeed = 0.25,
    driftX = 0,
  } = opts;

  const positions = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  const scales = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * spreadX;
    positions[i * 3 + 1] = Math.random() * spreadY;
    positions[i * 3 + 2] = (Math.random() - 0.5) * spreadZ;
    phases[i] = Math.random() * Math.PI * 2;
    scales[i] = 0.55 + Math.random() * 0.95;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geo.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(color) },
      uSpreadY: { value: spreadY },
      uSpreadX: { value: spreadX },
      uSize: { value: size },
      uRise: { value: riseSpeed },
      uDriftX: { value: driftX },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
    },
    vertexShader: /* glsl */ `
      attribute float aPhase;
      attribute float aScale;
      uniform float uTime;
      uniform float uSpreadY;
      uniform float uSpreadX;
      uniform float uSize;
      uniform float uRise;
      uniform float uDriftX;
      uniform float uPixelRatio;
      varying float vAlpha;

      void main() {
        vec3 pos = position;
        pos.y = mod(pos.y + uTime * uRise * aScale, uSpreadY);
        pos.x = mod(pos.x + uTime * uDriftX + uSpreadX * 0.5, uSpreadX) - uSpreadX * 0.5;
        pos.x += sin(uTime * 0.8 + aPhase) * 0.35;
        pos.z += cos(uTime * 0.65 + aPhase * 1.4) * 0.35;

        float fadeY = smoothstep(0.0, uSpreadY * 0.18, pos.y) * smoothstep(uSpreadY, uSpreadY * 0.78, pos.y);
        float pulse = 0.55 + 0.45 * sin(uTime * 2.2 + aPhase * 3.0);
        vAlpha = fadeY * pulse;

        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(uSize * aScale * uPixelRatio * (26.0 / max(-mv.z, 1.0)), 1.5, 16.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = pow(smoothstep(0.5, 0.0, d), 1.8) * vAlpha;
        if (a < 0.01) discard;
        gl_FragColor = vec4(uColor, a);
      }
    `,
  });

  const points = new THREE.Points(geo, mat);
  points.position.set(center[0], center[1] - spreadY * 0.5, center[2]);
  points.frustumCulled = false;

  return {
    points,
    update: (_dt, elapsed, reduceMotion) => {
      mat.uniforms.uTime.value = reduceMotion ? 0 : elapsed;
    },
  };
}

export interface StarOfBethlehemHandle {
  group: THREE.Group;
  update: (elapsed: number, camera: THREE.Camera, reduceMotion: boolean) => void;
  getPresenceFactor: () => number;
}

/**
 * Custom 3D + GLSL radiant Star of Bethlehem with a dramatic appearance sequence:
 * 1) Pinpoint celestial spark ignites in the night sky
 * 2) Expanding 3D golden shockwave halo rings ripple outward
 * 3) Sculpted 3D 8-point crystalline star core & GLSL diffraction rays bloom open
 * 4) Volumetric light shaft descends from heaven onto the stable below with
 *    cascading golden starlight particles
 */
export function createStarOfBethlehem(beamHeight = 14): StarOfBethlehemHandle {
  const group = new THREE.Group();
  let presenceFactor = 0;

  // 1. 3D Sculpted Crystalline Star Core (elongated 6-axis + diagonal diamond spikes)
  const coreGroup = new THREE.Group();
  const starCoreMat = new THREE.MeshBasicMaterial({
    color: 0xfff8df,
    transparent: true,
    opacity: 0.95,
  });
  const starGoldMat = new THREE.MeshBasicMaterial({
    color: 0xffd572,
    transparent: true,
    opacity: 0.85,
  });

  const centerOct = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), starCoreMat);
  coreGroup.add(centerOct);

  // 4 Primary cardinal spikes (vertical tail slightly longer like classic Bethlehem star)
  const spikeSpecs: [number, number, number, number, number, number, number][] = [
    [0, 1.35, 0, 0, 0, 0, 2.3], // Up
    [0, -2.05, 0, Math.PI, 0, 0, 3.6], // Long downward pointing ray
    [1.2, 0, 0, 0, 0, -Math.PI / 2, 2.1], // Right
    [-1.2, 0, 0, 0, 0, Math.PI / 2, 2.1], // Left
    [0, 0, 1.0, Math.PI / 2, 0, 0, 1.7], // Front
    [0, 0, -1.0, -Math.PI / 2, 0, 0, 1.7], // Back
  ];
  for (const [x, y, z, rx, ry, rz, len] of spikeSpecs) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.16, len, 4), starGoldMat);
    spike.position.set(x, y, z);
    spike.rotation.set(rx, ry, rz);
    coreGroup.add(spike);
  }

  // Diagonal 3D star rays
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const diag = new THREE.Mesh(new THREE.ConeGeometry(0.09, 1.45, 4), starGoldMat);
    diag.position.set(Math.cos(ang) * 0.72, Math.sin(ang) * 0.72, 0);
    diag.rotation.z = ang - Math.PI / 2;
    coreGroup.add(diag);
  }
  group.add(coreGroup);

  // 2. Rotating Celestial Concentric Halo Rings (3D Presence Effect)
  const ringMatA = new THREE.MeshBasicMaterial({
    color: 0xffe49e,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ringA = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.035, 8, 48), ringMatA);
  const ringB = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.025, 8, 48), ringMatA.clone());
  ringB.rotation.x = Math.PI * 0.35;
  group.add(ringA, ringB);

  // 3. Expanding Appearance Shockwave Halo Ring (ripples outward as the Star manifests)
  const waveMat = new THREE.MeshBasicMaterial({
    color: 0xfff0be,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
    fog: false,
  });
  const shockwaveRing = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.05, 48), waveMat);
  shockwaveRing.renderOrder = 7;
  group.add(shockwaveRing);

  // 4. Custom GLSL Billboard Diffraction Flare
  const flareMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uPresence: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uPresence;
      varying vec2 vUv;

      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        float angle = atan(p.y, p.x);

        float pulse = 0.9 + 0.1 * sin(uTime * 2.2);

        // Crisp radiant core & soft golden corona
        float core = exp(-r * 7.2) * 1.35;
        float halo = exp(-r * 2.5) * 0.48;

        // Primary vertical & horizontal diffraction spikes
        float vSpike = exp(-abs(p.x) * 28.0) * smoothstep(1.0, 0.0, abs(p.y) * 0.94);
        float hSpike = exp(-abs(p.y) * 30.0) * smoothstep(0.88, 0.0, abs(p.x));

        // Gently rotating diagonal rays
        float rot = uTime * 0.12;
        vec2 d1 = vec2(p.x * cos(rot) - p.y * sin(rot), p.x * sin(rot) + p.y * cos(rot));
        float diagA = exp(-abs(d1.x - d1.y) * 26.0) * smoothstep(0.7, 0.0, r) * 0.42;
        float diagB = exp(-abs(d1.x + d1.y) * 26.0) * smoothstep(0.7, 0.0, r) * 0.42;

        float rayShimmer = (0.75 + 0.25 * sin(angle * 8.0 + uTime * 1.6)) * exp(-r * 4.5) * 0.34;

        float intensity = (core + halo + (vSpike * 0.95 + hSpike * 0.8 + diagA + diagB) * pulse + rayShimmer);
        intensity *= smoothstep(1.0, 0.72, r) * uPresence;

        vec3 col = mix(vec3(1.0, 0.76, 0.32), vec3(1.0, 0.97, 0.88), clamp(core + vSpike * 0.55, 0.0, 1.0));
        if (intensity < 0.01) discard;
        gl_FragColor = vec4(col * intensity, clamp(intensity, 0.0, 0.95));
      }
    `,
  });

  const flarePlane = new THREE.Mesh(new THREE.PlaneGeometry(11.0, 11.0), flareMat);
  flarePlane.renderOrder = 6;
  group.add(flarePlane);

  // 5. Volumetric Downward Light Beam Shaft (descends smoothly after Star ignites)
  const beamMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uBeamReveal: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vNormal = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewDir = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uBeamReveal;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;

      void main() {
        // vUv.y goes from 0 (bottom at stable) to 1 (top at star)
        float descendMask = smoothstep(1.0 - uBeamReveal - 0.08, 1.0 - uBeamReveal + 0.12, vUv.y);
        float fresnel = pow(abs(dot(vNormal, vViewDir)), 1.4);
        float vertical = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.18, vUv.y);
        float shimmer = 0.82 + 0.18 * sin(vUv.x * 18.0 + uTime * 0.9 - vUv.y * 6.0);
        float alpha = fresnel * vertical * shimmer * descendMask * 0.24;
        vec3 col = mix(vec3(1.0, 0.84, 0.45), vec3(1.0, 0.96, 0.84), vUv.y);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const beamGeo = new THREE.CylinderGeometry(0.38, 5.2, beamHeight, 28, 1, true);
  const beamMesh = new THREE.Mesh(beamGeo, beamMat);
  beamMesh.position.y = -beamHeight * 0.5;
  beamMesh.renderOrder = 4;
  group.add(beamMesh);

  // 6. Cascading Golden Starlight Sparks spiraling down the light shaft
  const sparkCount = 95;
  const sparkPos = new Float32Array(sparkCount * 3);
  const sparkSeeds = Array.from({ length: sparkCount }, () => ({
    angle: Math.random() * Math.PI * 2,
    t: Math.random(),
    speed: 0.14 + Math.random() * 0.14,
    radiusJitter: 0.65 + Math.random() * 0.55,
  }));
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  const sparkMat = new THREE.PointsMaterial({
    color: 0xffe49c,
    size: 0.28,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sparks = new THREE.Points(sparkGeo, sparkMat);
  sparks.frustumCulled = false;
  group.add(sparks);

  return {
    group,
    getPresenceFactor: () => presenceFactor,
    update: (elapsed, camera, reduceMotion) => {
      if (reduceMotion) {
        presenceFactor = 1.0;
        coreGroup.scale.setScalar(1.0);
        ringA.scale.setScalar(1.0);
        ringB.scale.setScalar(1.0);
        waveMat.opacity = 0;
        flareMat.uniforms.uTime.value = 0;
        flareMat.uniforms.uPresence.value = 1.0;
        beamMat.uniforms.uTime.value = 0;
        beamMat.uniforms.uBeamReveal.value = 1.0;
        sparkMat.opacity = 0.6;
        flarePlane.quaternion.copy(camera.quaternion);
        return;
      }

      // 0..2.2s: Star ignites and expands from a distant spark into full presence
      const appearT = THREE.MathUtils.clamp(elapsed / 2.2, 0, 1);
      const appearEase = 1 - Math.pow(1 - appearT, 3);
      presenceFactor = appearEase;

      // 1.4..4.4s: Golden volumetric beam cascades smoothly downward to touch the stable
      const beamT = THREE.MathUtils.clamp((elapsed - 1.3) / 3.0, 0, 1);
      const beamEase = THREE.MathUtils.smoothstep(beamT, 0, 1);

      // Gentle breathing scale + slow majestic rotation of the 3D crystalline star
      const breathe = 0.94 + Math.sin(elapsed * 2.1) * 0.08;
      coreGroup.scale.setScalar(Math.max(0.08, appearEase * breathe));
      coreGroup.rotation.y = elapsed * 0.45;
      coreGroup.rotation.z = Math.sin(elapsed * 0.8) * 0.08;

      // Orbiting 3D celestial rings
      ringA.scale.setScalar(Math.max(0.05, appearEase));
      ringB.scale.setScalar(Math.max(0.05, appearEase));
      ringA.rotation.x = Math.PI * 0.35 + elapsed * 0.35;
      ringA.rotation.y = elapsed * 0.5;
      ringB.rotation.y = -elapsed * 0.4;
      ringB.rotation.z = elapsed * 0.28;
      ringMatA.opacity = appearEase * (0.42 + Math.sin(elapsed * 2.4) * 0.14);

      // Periodic golden presence shockwave ripple (big on initial appearance, then subtle pulse every 7s)
      const waveCycle = elapsed < 3.0 ? elapsed / 2.6 : ((elapsed - 3.0) % 7.5) / 2.8;
      if (waveCycle <= 1.0) {
        const wScale = 0.4 + waveCycle * 7.8;
        shockwaveRing.scale.setScalar(wScale);
        shockwaveRing.quaternion.copy(camera.quaternion);
        const peak = elapsed < 3.0 ? 0.78 : 0.32;
        waveMat.opacity = Math.sin(waveCycle * Math.PI) * peak * (1 - waveCycle * 0.4);
      } else {
        waveMat.opacity = 0;
      }

      // Billboard GLSL diffraction flare & descending beam
      flareMat.uniforms.uTime.value = elapsed;
      flareMat.uniforms.uPresence.value = appearEase;
      flarePlane.quaternion.copy(camera.quaternion);

      beamMat.uniforms.uTime.value = elapsed;
      beamMat.uniforms.uBeamReveal.value = beamEase;

      // Update cascading golden light sparks along the descending beam cone
      sparkMat.opacity = beamEase * 0.78;
      const posAttr = sparkGeo.getAttribute('position') as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < sparkCount; i++) {
        const s = sparkSeeds[i];
        const frac = (s.t + elapsed * s.speed) % 1.0;
        const depth = frac * beamHeight * Math.max(0.05, beamEase);
        const coneR = THREE.MathUtils.lerp(0.35, 4.4, frac) * s.radiusJitter;
        const swirl = s.angle + elapsed * 0.45 + frac * 3.0;
        arr[i * 3] = Math.cos(swirl) * coneR;
        arr[i * 3 + 1] = -depth;
        arr[i * 3 + 2] = Math.sin(swirl) * coneR;
      }
      posAttr.needsUpdate = true;
    },
  };
}

export interface AuroraHandle {
  mesh: THREE.Mesh;
  update: (elapsed: number, reduceMotion: boolean) => void;
}

/**
 * Celestial golden-and-sapphire aurora veil across the upper sky for Scene 6.
 */
export function createCelestialAurora(): AuroraHandle {
  const geo = new THREE.SphereGeometry(72, 48, 24, 0, Math.PI * 2, 0.18, 1.05);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.BackSide,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;

      void main() {
        float x = vUv.x * 6.2831853;
        float wave1 = sin(x * 3.0 + uTime * 0.35) * 0.5 + 0.5;
        float wave2 = sin(x * 7.0 - uTime * 0.5 + vUv.y * 4.0) * 0.5 + 0.5;
        float curtains = pow(wave1 * 0.65 + wave2 * 0.35, 2.2);
        float band = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.3, vUv.y);
        vec3 gold = vec3(1.0, 0.85, 0.45);
        vec3 celest = vec3(0.42, 0.72, 1.0);
        vec3 col = mix(celest, gold, smoothstep(0.25, 0.8, curtains));
        float alpha = curtains * band * 0.34;
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = -2;
  return {
    mesh,
    update: (elapsed, reduceMotion) => {
      mat.uniforms.uTime.value = reduceMotion ? 0 : elapsed;
    },
  };
}

export interface StarburstFireworksHandle {
  group: THREE.Group;
  update: (dt: number, reduceMotion: boolean) => void;
}

/**
 * Gentle golden & starlight festive firework bursts for the Epilogue panorama.
 */
export function createStarburstFireworks(burstCount = 4): StarburstFireworksHandle {
  const group = new THREE.Group();
  const particlesPerBurst = 56;
  const palette = [
    new THREE.Color('#ffd97d'),
    new THREE.Color('#fff4d4'),
    new THREE.Color('#ff9d6c'),
    new THREE.Color('#a6d4ff'),
  ];

  interface Burst {
    points: THREE.Points;
    mat: THREE.PointsMaterial;
    dirs: Float32Array;
    origin: THREE.Vector3;
    age: number;
    life: number;
    delay: number;
  }

  const bursts: Burst[] = [];

  for (let b = 0; b < burstCount; b++) {
    const pos = new Float32Array(particlesPerBurst * 3);
    const dirs = new Float32Array(particlesPerBurst * 3);
    for (let i = 0; i < particlesPerBurst; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const speed = 2.6 + Math.random() * 2.8;
      dirs[i * 3] = Math.sin(phi) * Math.cos(theta) * speed;
      dirs[i * 3 + 1] = Math.cos(phi) * speed;
      dirs[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * speed;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: palette[b % palette.length],
      size: 0.42,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    group.add(pts);

    const ang = (b / burstCount) * Math.PI * 2 + 0.5;
    bursts.push({
      points: pts,
      mat,
      dirs,
      origin: new THREE.Vector3(Math.cos(ang) * 14, 11 + (b % 2) * 3.2, Math.sin(ang) * 14 - 4),
      age: 0,
      life: 2.6,
      delay: b * 0.9,
    });
  }

  return {
    group,
    update: (dt, reduceMotion) => {
      if (reduceMotion) {
        bursts.forEach((b) => (b.mat.opacity = 0));
        return;
      }
      for (const b of bursts) {
        if (b.delay > 0) {
          b.delay -= dt;
          continue;
        }
        b.age += dt;
        if (b.age >= b.life) {
          b.age = 0;
          b.delay = 0.6 + Math.random() * 1.4;
          const ang = Math.random() * Math.PI * 2;
          const dist = 11 + Math.random() * 10;
          b.origin.set(Math.cos(ang) * dist, 10 + Math.random() * 5.5, Math.sin(ang) * dist);
          b.mat.color.copy(palette[Math.floor(Math.random() * palette.length)]);
          b.mat.opacity = 0;
          continue;
        }
        const t = b.age / b.life;
        const ease = 1 - Math.pow(1 - t, 2.2);
        const attr = b.points.geometry.getAttribute('position') as THREE.BufferAttribute;
        const arr = attr.array as Float32Array;
        for (let i = 0; i < particlesPerBurst; i++) {
          arr[i * 3] = b.origin.x + b.dirs[i * 3] * ease * 1.6;
          arr[i * 3 + 1] = b.origin.y + b.dirs[i * 3 + 1] * ease * 1.6 - t * t * 2.2;
          arr[i * 3 + 2] = b.origin.z + b.dirs[i * 3 + 2] * ease * 1.6;
        }
        attr.needsUpdate = true;
        b.mat.opacity = t < 0.15 ? t / 0.15 : Math.max(0, 1 - (t - 0.15) / 0.85);
      }
    },
  };
}
