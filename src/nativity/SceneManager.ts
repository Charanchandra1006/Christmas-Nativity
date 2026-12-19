/**
 * ============================================================================
 * SceneManager — Core 3D Engine for "The Nativity: A Christmas Story in 3D"
 * ============================================================================
 * Manages:
 *  - WebGLRenderer (SRGBColorSpace, ACESFilmicToneMapping, RoomEnvironment PMREM,
 *    software-WebGL detection & afterDraw pacing)
 *  - Post-processing pipeline (RenderPass -> UnrealBloomPass -> Vignette -> OutputPass)
 *    with High/Low quality toggle
 *  - Scene registry & smooth fade-through-light transitions (~1.5s) with full
 *    GPU resource disposal on scene exit
 *  - Throttled layer-1 Raycaster for hotspot hover highlighting & tap selection
 *  - Tab visibility pause, resize/orientation changes & WebGL context recovery
 * ============================================================================
 */

import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import {
  CameraMode,
  HotspotData,
  NativityUICallbacks,
  QualityMode,
  SceneMeta,
} from './types';
import { STORY_SCENES } from './storyData';
import {
  createProceduralTextures,
  ProceduralTextureAtlas,
} from './procedural/textures';
import { CameraRig } from './CameraRig';
import { AudioManager } from './AudioManager';
import { BaseScene } from './scenes/BaseScene';
import { IntroScene } from './scenes/IntroScene';
import { Scene1Annunciation } from './scenes/Scene1Annunciation';
import { Scene2JosephDream } from './scenes/Scene2JosephDream';
import { Scene3Journey } from './scenes/Scene3Journey';
import { Scene4NoRoom } from './scenes/Scene4NoRoom';
import { Scene5StableBirth } from './scenes/Scene5StableBirth';
import { Scene6ShepherdsAngels } from './scenes/Scene6ShepherdsAngels';
import { Scene7StarMagi } from './scenes/Scene7StarMagi';
import { EpilogueScene } from './scenes/EpilogueScene';

const VignetteShader = {
  uniforms: {
    tDiffuse: { value: null },
    uOffset: { value: 1.05 },
    uDarkness: { value: 0.72 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uOffset;
    uniform float uDarkness;
    varying vec2 vUv;
    void main() {
      vec4 texel = texture2D(tDiffuse, vUv);
      vec2 uv = (vUv - vec2(0.5)) * vec2(uOffset);
      float vig = clamp(1.0 - dot(uv, uv) * uDarkness, 0.35, 1.0);
      gl_FragColor = vec4(texel.rgb * vig, texel.a);
    }
  `,
};

function detectSoftwareWebGL(): { supported: boolean; isSoftwareGl: boolean } {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return { supported: false, isSoftwareGl: true };
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    const isSoftware = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return { supported: true, isSoftwareGl: isSoftware };
  } catch {
    return { supported: false, isSoftwareGl: true };
  }
}

export class SceneManager {
  private container: HTMLElement;
  private callbacks: NativityUICallbacks;
  private isSoftwareGl = false;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private cameraRig!: CameraRig;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private envRT: THREE.WebGLRenderTarget | null = null;
  private textures!: ProceduralTextureAtlas;
  public readonly audio: AudioManager;

  private activeScene: BaseScene | null = null;
  private currentIndex = 0;
  private transitioning = false;
  private quality: QualityMode = 'low';
  private reduceMotion = false;

  // Render loop & visibility state
  private frameId = 0;
  private isPaused = false;
  private isDisposed = false;
  private lastTime = 0;
  private sceneElapsed = 0;

  // Throttled raycasting for hotspots on layer 1
  private raycaster = new THREE.Raycaster();
  private pointerNDC = new THREE.Vector2();
  private lastHoverCheck = 0;
  private hoveredHotspotId: string | null = null;
  private pointerDownPos = { x: 0, y: 0 };

  // Bound event listeners
  private boundResize: () => void;
  private boundVisibility: () => void;
  private boundPointerMove: (e: PointerEvent) => void;
  private boundPointerDown: (e: PointerEvent) => void;
  private boundPointerUp: (e: PointerEvent) => void;
  private boundContextLost: (e: Event) => void;
  private boundContextRestored: () => void;

  constructor(container: HTMLElement, callbacks: NativityUICallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.audio = new AudioManager();

    this.boundResize = this.onResize.bind(this);
    this.boundVisibility = this.onVisibilityChange.bind(this);
    this.boundPointerMove = this.onPointerMove.bind(this);
    this.boundPointerDown = this.onPointerDown.bind(this);
    this.boundPointerUp = this.onPointerUp.bind(this);
    this.boundContextLost = (e: Event) => {
      e.preventDefault();
      this.isPaused = true;
    };
    this.boundContextRestored = () => {
      this.isPaused = false;
      this.lastTime = performance.now();
      this.scheduleNextFrame();
    };
  }

  public init(): void {
    const { supported, isSoftwareGl } = detectSoftwareWebGL();
    if (!supported) {
      this.callbacks.onWebGLUnsupported();
      return;
    }
    this.isSoftwareGl = isSoftwareGl;

    this.callbacks.onLoadingProgress(18, 'Initializing 3D renderer…');

    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.78;
    const isLow = this.quality === 'low';
    this.renderer.setPixelRatio(
      isSoftwareGl || isLow ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !isSoftwareGl && !isLow;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x060a16);

    // Mandatory procedural RoomEnvironment reflections on every device
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envRT = pmrem.fromScene(roomEnv, 0.04);
    this.scene.environment = this.envRT.texture;
    roomEnv.dispose();
    pmrem.dispose();

    this.callbacks.onLoadingProgress(45, 'Synthesizing procedural textures…');
    this.textures = createProceduralTextures(
      this.renderer.capabilities.getMaxAnisotropy()
    );

    this.cameraRig = new CameraRig(
      this.renderer.domElement,
      width / Math.max(height, 1),
      isSoftwareGl
    );
    this.raycaster.layers.set(1);

    // Post-processing pipeline (UnrealBloom + subtle Vignette) only built when High quality is active
    if (!isSoftwareGl && this.quality === 'high') {
      this.setupPostProcessing(width, height);
    }

    this.callbacks.onLoadingProgress(75, 'Building starlit village…');
    this.mountSceneByIndex(0, true);

    if (!isSoftwareGl) {
      this.renderer.compile(this.scene, this.cameraRig.camera);
    }

    // Bind listeners
    window.addEventListener('resize', this.boundResize);
    window.addEventListener('orientationchange', this.boundResize);
    document.addEventListener('visibilitychange', this.boundVisibility);
    const dom = this.renderer.domElement;
    dom.addEventListener('pointermove', this.boundPointerMove);
    dom.addEventListener('pointerdown', this.boundPointerDown);
    dom.addEventListener('pointerup', this.boundPointerUp);
    dom.addEventListener('webglcontextlost', this.boundContextLost);
    dom.addEventListener('webglcontextrestored', this.boundContextRestored);

    this.callbacks.onLoadingProgress(100, 'Ready');

    this.lastTime = performance.now();
    this.tick();
  }

  private setupPostProcessing(width: number, height: number): void {
    const composer = new EffectComposer(this.renderer);
    composer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    const renderPass = new RenderPass(this.scene, this.cameraRig.camera);
    composer.addPass(renderPass);

    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      0.38,
      0.42,
      0.78
    );
    composer.addPass(bloomPass);

    const vignettePass = new ShaderPass(VignetteShader);
    composer.addPass(vignettePass);

    const outputPass = new OutputPass();
    composer.addPass(outputPass);

    this.composer = composer;
    this.bloomPass = bloomPass;
  }

  private createSceneInstance(meta: SceneMeta): BaseScene {
    switch (meta.id) {
      case 'intro':
        return new IntroScene(meta, this.textures);
      case 'annunciation':
        return new Scene1Annunciation(meta, this.textures);
      case 'joseph-dream':
        return new Scene2JosephDream(meta, this.textures);
      case 'journey':
        return new Scene3Journey(meta, this.textures);
      case 'no-room':
        return new Scene4NoRoom(meta, this.textures);
      case 'stable-birth':
        return new Scene5StableBirth(meta, this.textures);
      case 'shepherds':
        return new Scene6ShepherdsAngels(meta, this.textures);
      case 'star-magi':
        return new Scene7StarMagi(meta, this.textures);
      case 'epilogue':
        return new EpilogueScene(meta, this.textures);
    }
  }

  private mountSceneByIndex(index: number, instantCamera = false): void {
    const clamped = Math.max(0, Math.min(STORY_SCENES.length - 1, index));
    const meta = STORY_SCENES[clamped];

    if (this.activeScene) {
      this.activeScene.exit(this.scene);
      this.activeScene.dispose();
      this.activeScene = null;
    }

    const nextScene = this.createSceneInstance(meta);
    nextScene.enter(this.scene);
    this.activeScene = nextScene;
    this.currentIndex = clamped;
    this.sceneElapsed = 0;
    this.hoveredHotspotId = null;

    if (this.bloomPass) {
      this.bloomPass.strength = meta.bloom.strength;
      this.bloomPass.radius = meta.bloom.radius;
      this.bloomPass.threshold = meta.bloom.threshold;
    }

    this.cameraRig.applyPreset(meta.camera, instantCamera);
    this.audio.applyProfile(meta.audioProfile);
    this.callbacks.onHotspotSelected(null);
    this.callbacks.onHotspotHovered(null);
    this.callbacks.onSceneChanged(meta);
  }

  /**
   * Smooth ~1.5s fade-through-light transition to any scene index.
   */
  public goToScene(targetIndex: number): void {
    const clamped = Math.max(0, Math.min(STORY_SCENES.length - 1, targetIndex));
    if (this.transitioning || clamped === this.currentIndex) return;

    this.audio.unlock();
    this.audio.playChime();

    if (this.reduceMotion) {
      this.mountSceneByIndex(clamped, true);
      return;
    }

    this.transitioning = true;
    this.callbacks.onTransitionState(true, 'out');

    window.setTimeout(() => {
      if (this.isDisposed) return;
      this.mountSceneByIndex(clamped, false);
      this.callbacks.onTransitionState(true, 'in');

      window.setTimeout(() => {
        if (this.isDisposed) return;
        this.transitioning = false;
        this.callbacks.onTransitionState(false, 'idle');
      }, 760);
    }, 680);
  }

  public nextScene(): void {
    if (this.currentIndex < STORY_SCENES.length - 1) {
      this.goToScene(this.currentIndex + 1);
    }
  }

  public prevScene(): void {
    if (this.currentIndex > 0) {
      this.goToScene(this.currentIndex - 1);
    }
  }

  public getCurrentIndex(): number {
    return this.currentIndex;
  }

  public setQuality(quality: QualityMode): void {
    this.quality = quality;
    if (!this.renderer || this.isSoftwareGl) return;
    if (quality === 'low') {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
    } else {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      this.renderer.shadowMap.enabled = true;
      if (!this.composer) {
        const width = this.container.clientWidth || window.innerWidth;
        const height = this.container.clientHeight || window.innerHeight;
        this.setupPostProcessing(width, height);
        if (this.bloomPass && this.activeScene) {
          const b = this.activeScene.meta.bloom;
          this.bloomPass.strength = b.strength;
          this.bloomPass.radius = b.radius;
          this.bloomPass.threshold = b.threshold;
        }
      }
    }
    this.onResize();
  }

  public setCameraMode(mode: CameraMode): void {
    this.cameraRig?.setMode(mode);
  }

  public setReduceMotion(reduce: boolean): void {
    this.reduceMotion = reduce;
    this.cameraRig?.setReduceMotion(reduce);
  }

  public async setGyroEnabled(enable: boolean): Promise<boolean> {
    if (!this.cameraRig) return false;
    return this.cameraRig.setGyroEnabled(enable);
  }

  public focusHotspot(hotspot: HotspotData): void {
    this.audio.unlock();
    this.audio.playChime();
    this.cameraRig?.focusOn(hotspot.position, hotspot.cameraOffset);
    this.callbacks.onHotspotSelected(hotspot);
  }

  public resetCameraView(): void {
    this.cameraRig?.resetView();
    this.callbacks.onHotspotSelected(null);
  }

  private updatePointerNDC(e: PointerEvent): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNDC.x = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
    this.pointerNDC.y = -((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 + 1;
  }

  private pickHotspot(): HotspotData | null {
    if (!this.activeScene || this.activeScene.hotspots.length === 0) return null;
    this.raycaster.setFromCamera(this.pointerNDC, this.cameraRig.camera);
    const targets = this.activeScene.hotspots.map((h) => h.hitMesh);
    const hits = this.raycaster.intersectObjects(targets, false);
    if (hits.length === 0) return null;
    const hitId = hits[0].object.userData.hotspotId as string | undefined;
    const found = this.activeScene.hotspots.find((h) => h.data.id === hitId);
    return found ? found.data : null;
  }

  private onPointerMove(e: PointerEvent): void {
    const now = performance.now();
    if (now - this.lastHoverCheck < 50) return; // Throttle to ~20Hz
    this.lastHoverCheck = now;

    this.updatePointerNDC(e);
    const hit = this.pickHotspot();
    const newId = hit ? hit.id : null;
    if (newId !== this.hoveredHotspotId) {
      this.hoveredHotspotId = newId;
      this.renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
      this.callbacks.onHotspotHovered(hit);
    }
  }

  private onPointerDown(e: PointerEvent): void {
    this.audio.unlock();
    this.pointerDownPos.x = e.clientX;
    this.pointerDownPos.y = e.clientY;
    if (!this.hoveredHotspotId) {
      this.renderer.domElement.style.cursor = 'grabbing';
    }
  }

  private onPointerUp(e: PointerEvent): void {
    const dist = Math.hypot(
      e.clientX - this.pointerDownPos.x,
      e.clientY - this.pointerDownPos.y
    );
    this.renderer.domElement.style.cursor = this.hoveredHotspotId ? 'pointer' : 'grab';
    // Only treat as a hotspot click if pointer barely moved (not an orbit drag)
    if (dist < 7) {
      this.updatePointerNDC(e);
      const hit = this.pickHotspot();
      if (hit) {
        this.focusHotspot(hit);
      }
    }
  }

  private onResize(): void {
    if (!this.renderer || !this.cameraRig) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.cameraRig.resize(width, height);
    this.renderer.setSize(width, height);
    if (this.composer) {
      this.composer.setSize(width, height);
      if (this.bloomPass) {
        this.bloomPass.resolution.set(width, height);
      }
    }
  }

  private onVisibilityChange(): void {
    if (document.hidden) {
      this.isPaused = true;
      cancelAnimationFrame(this.frameId);
      clearTimeout(this.frameId);
    } else if (!this.isDisposed) {
      this.isPaused = false;
      this.lastTime = performance.now();
      this.scheduleNextFrame();
    }
  }

  /**
   * Software-WebGL fenceSync + 80ms cooldown pacing to prevent starving the
   * browser compositor on GPU-less environments.
   */
  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.isDisposed || this.isPaused) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private scheduleNextFrame(): void {
    if (this.isDisposed || this.isPaused) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => this.tick());
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private tick(): void {
    if (this.isDisposed || this.isPaused) return;

    const now = performance.now();
    const dt = Math.min((now - this.lastTime) / 1000, 0.1);
    this.lastTime = now;
    this.sceneElapsed += dt;

    this.cameraRig.update(dt);

    if (this.activeScene) {
      this.activeScene.update(
        dt,
        this.sceneElapsed,
        this.reduceMotion,
        this.cameraRig.camera,
        this.hoveredHotspotId
      );
    }

    const useComposer =
      !this.isSoftwareGl && this.quality === 'high' && this.composer !== null;
    if (useComposer && this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.cameraRig.camera);
    }

    this.scheduleNextFrame();
  }

  public dispose(): void {
    this.isDisposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.boundResize);
    window.removeEventListener('orientationchange', this.boundResize);
    document.removeEventListener('visibilitychange', this.boundVisibility);

    if (this.renderer?.domElement) {
      const dom = this.renderer.domElement;
      dom.removeEventListener('pointermove', this.boundPointerMove);
      dom.removeEventListener('pointerdown', this.boundPointerDown);
      dom.removeEventListener('pointerup', this.boundPointerUp);
      dom.removeEventListener('webglcontextlost', this.boundContextLost);
      dom.removeEventListener('webglcontextrestored', this.boundContextRestored);
    }

    if (this.activeScene) {
      this.activeScene.exit(this.scene);
      this.activeScene.dispose();
    }
    this.textures?.dispose();
    this.envRT?.dispose();
    this.composer?.dispose();
    this.cameraRig?.dispose();
    this.audio.dispose();

    if (this.renderer) {
      this.renderer.dispose();
      if (this.renderer.domElement.parentNode === this.container) {
        this.container.removeChild(this.renderer.domElement);
      }
    }
  }
}
