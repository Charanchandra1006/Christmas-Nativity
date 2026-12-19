import * as THREE from 'three';
import { HotspotMeshHandle, SceneMeta } from '../types';
import { ProceduralTextureAtlas } from '../procedural/textures';
import { createHotspotMarker } from '../procedural/props';
import { AnimatedActor } from '../procedural/characters';

/**
 * Abstract base class for every Nativity 3D scene.
 * Enforces a clean lifecycle: build() -> enter() -> update(dt, elapsed) -> exit() -> dispose().
 */
export abstract class BaseScene {
  public readonly meta: SceneMeta;
  public readonly root: THREE.Group;
  public readonly hotspots: HotspotMeshHandle[] = [];

  protected readonly textures: ProceduralTextureAtlas;
  protected readonly actors: AnimatedActor[] = [];
  protected readonly updaters: Array<(dt: number, elapsed: number, reduceMotion: boolean, camera: THREE.Camera) => void> = [];
  protected readonly flickeringLights: Array<{ light: THREE.PointLight; base: number; speed: number; phase: number }> = [];
  protected readonly swayingObjects: Array<{ obj: THREE.Object3D; baseRotZ: number; amp: number; speed: number; phase: number }> = [];
  protected fogColor = 0x0b1326;
  protected fogDensity = 0.015;

  private built = false;

  constructor(meta: SceneMeta, textures: ProceduralTextureAtlas) {
    this.meta = meta;
    this.textures = textures;
    this.root = new THREE.Group();
    this.root.name = `scene-${meta.id}`;
  }

  public abstract build(): void;

  public ensureBuilt(): void {
    if (this.built) return;
    this.build();
    this.buildHotspots();
    this.built = true;
  }

  protected buildHotspots(): void {
    for (const hs of this.meta.hotspots) {
      const handle = createHotspotMarker(hs, this.textures);
      this.root.add(handle.group);
      this.hotspots.push(handle);
    }
  }

  public enter(scene: THREE.Scene): void {
    this.ensureBuilt();
    scene.add(this.root);
    scene.fog = new THREE.FogExp2(this.fogColor, this.fogDensity);
  }

  public exit(scene: THREE.Scene): void {
    scene.remove(this.root);
  }

  public update(
    dt: number,
    elapsed: number,
    reduceMotion: boolean,
    camera: THREE.Camera,
    hoveredHotspotId: string | null
  ): void {
    for (const actor of this.actors) {
      actor.update(elapsed, reduceMotion);
    }

    for (const fn of this.updaters) {
      fn(dt, elapsed, reduceMotion, camera);
    }

    if (!reduceMotion) {
      for (const fl of this.flickeringLights) {
        const wave =
          Math.sin(elapsed * fl.speed + fl.phase) * 0.55 +
          Math.sin(elapsed * fl.speed * 1.9 + fl.phase) * 0.45;
        fl.light.intensity = fl.base + wave * (fl.base * 0.14);
      }

      for (const sw of this.swayingObjects) {
        sw.obj.rotation.z = sw.baseRotZ + Math.sin(elapsed * sw.speed + sw.phase) * sw.amp;
      }
    }

    // Animate interactive 3D hotspots (gentle bob, rotation, billboard ring, hover scale)
    for (let i = 0; i < this.hotspots.length; i++) {
      const hs = this.hotspots[i];
      const isHovered = hs.data.id === hoveredHotspotId;
      const targetScale = isHovered ? 1.38 : 1.0;
      hs.group.scale.x = THREE.MathUtils.damp(hs.group.scale.x, targetScale, 8, dt);
      hs.group.scale.y = hs.group.scale.x;
      hs.group.scale.z = hs.group.scale.x;

      if (!reduceMotion) {
        hs.group.position.y = hs.baseY + Math.sin(elapsed * 2.2 + i * 1.4) * 0.1;
        hs.coreMesh.rotation.y = elapsed * 1.2 + i;
      }
      hs.ringMesh.quaternion.copy(camera.quaternion);
      const ringMat = hs.ringMesh.material as THREE.MeshBasicMaterial;
      ringMat.opacity = isHovered ? 1.0 : 0.62 + (reduceMotion ? 0 : Math.sin(elapsed * 2.8 + i) * 0.22);
    }
  }

  protected addFlickerLight(light: THREE.PointLight, speed = 7.5): void {
    this.flickeringLights.push({
      light,
      base: light.intensity,
      speed,
      phase: Math.random() * Math.PI * 2,
    });
  }

  protected addSway(obj: THREE.Object3D, amp = 0.035, speed = 1.4): void {
    this.swayingObjects.push({
      obj,
      baseRotZ: obj.rotation.z,
      amp,
      speed,
      phase: Math.random() * Math.PI * 2,
    });
  }

  /**
   * Thoroughly disposes all geometries and materials owned by this scene
   * while preserving the shared ProceduralTextureAtlas textures.
   */
  public dispose(): void {
    const sharedTextures = new Set<THREE.Texture>([
      this.textures.stonePlaster,
      this.textures.wood,
      this.textures.cobblestone,
      this.textures.sand,
      this.textures.grass,
      this.textures.dirtPath,
      this.textures.straw,
      this.textures.snow,
      this.textures.fabric,
      this.textures.scroll,
      this.textures.softGlow,
      this.textures.contactShadow,
    ]);

    this.root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh || (obj as THREE.Points).isPoints || (obj as THREE.Sprite).isSprite) {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) {
          mesh.geometry.dispose();
        }
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const mat of mats) {
          if (!mat) continue;
          const m = mat as THREE.MeshStandardMaterial;
          if (m.map && !sharedTextures.has(m.map)) {
            m.map.dispose();
          }
          mat.dispose();
        }
      }
    });

    this.root.clear();
    this.hotspots.length = 0;
    this.actors.length = 0;
    this.updaters.length = 0;
    this.flickeringLights.length = 0;
    this.swayingObjects.length = 0;
    this.built = false;
  }
}
