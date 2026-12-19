import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CameraMode, CameraPreset } from './types';

// Reusable scratch vectors to avoid GC in the animation loop
const _desiredPos = new THREE.Vector3();
const _desiredTarget = new THREE.Vector3();
const _offset = new THREE.Vector3();
const _spherical = new THREE.Spherical();

/**
 * CameraRig wraps OrbitControls with:
 * - Cinematic eased auto-intro sweeps per scene (immediately yields to user drag)
 * - Free 360° orbit vs Guided 180° story-facing arc
 * - Polar angle limits so the camera never dips underground
 * - Smooth hotspot focus glides & view reset
 * - Optional mobile DeviceOrientation (gyroscope) look offset
 */
export class CameraRig {
  public readonly camera: THREE.PerspectiveCamera;
  public readonly controls: OrbitControls;

  private mode: CameraMode = 'free';
  private reduceMotion = false;
  private currentPreset: CameraPreset | null = null;

  // Cinematic glide state (auto-intro or hotspot focus)
  private glideActive = false;
  private glideElapsed = 0;
  private glideDuration = 2.5;
  private glideStartPos = new THREE.Vector3();
  private glideEndPos = new THREE.Vector3();
  private glideStartTarget = new THREE.Vector3();
  private glideEndTarget = new THREE.Vector3();

  // Gentle auto-orbit after intro finishes (for Intro, Stable, Star, Epilogue)
  private idleOrbitSpeed = 0;
  private userTookControl = false;

  // Mobile gyroscope support
  private gyroEnabled = false;
  private gyroBaseAlpha: number | null = null;
  private gyroBaseBeta: number | null = null;
  private gyroDeltaYaw = 0;
  private gyroDeltaPitch = 0;
  private boundDeviceOrientation: (e: DeviceOrientationEvent) => void;

  constructor(
    domElement: HTMLElement,
    aspect: number,
    isSoftwareGl: boolean
  ) {
    const initialFov = aspect < 1 ? THREE.MathUtils.clamp(50 / Math.pow(aspect, 0.36), 50, 72) : 50;
    this.camera = new THREE.PerspectiveCamera(initialFov, aspect, 0.15, 280);
    this.camera.position.set(0, 4, 15);

    this.controls = new OrbitControls(this.camera, domElement);
    this.controls.enableDamping = !isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.enablePan = false;
    this.controls.rotateSpeed = 0.7;
    this.controls.zoomSpeed = 0.8;
    // Polar limits: look all the way up to the sky, never below ground
    this.controls.minPolarAngle = 0.14;
    this.controls.maxPolarAngle = Math.PI * 0.485;

    // Immediately cancel scripted glides when user grabs the camera
    this.controls.addEventListener('start', () => {
      this.glideActive = false;
      this.userTookControl = true;
    });

    this.boundDeviceOrientation = this.onDeviceOrientation.bind(this);
  }

  public applyPreset(preset: CameraPreset, instant = false): void {
    this.currentPreset = preset;
    this.controls.minDistance = preset.minDistance;
    this.controls.maxDistance = preset.maxDistance;
    this.idleOrbitSpeed = preset.autoOrbitSpeed ?? 0;
    this.userTookControl = false;
    this.applyCameraModeLimits();

    if (instant || this.reduceMotion) {
      this.glideActive = false;
      this.camera.position.set(...preset.restPos);
      this.controls.target.set(...preset.target);
      this.controls.update();
    } else {
      this.camera.position.set(...preset.introStartPos);
      this.controls.target.set(...preset.target);
      this.controls.update();

      this.glideStartPos.set(...preset.introStartPos);
      this.glideEndPos.set(...preset.restPos);
      this.glideStartTarget.set(...preset.target);
      this.glideEndTarget.set(...preset.target);
      this.glideElapsed = 0;
      this.glideDuration = preset.introDuration;
      this.glideActive = true;
    }
  }

  public focusOn(targetPos: [number, number, number], cameraPos: [number, number, number]): void {
    this.userTookControl = true;
    if (this.reduceMotion) {
      this.glideActive = false;
      this.camera.position.set(...cameraPos);
      this.controls.target.set(...targetPos);
      this.controls.update();
      return;
    }

    this.glideStartPos.copy(this.camera.position);
    this.glideEndPos.set(...cameraPos);
    this.glideStartTarget.copy(this.controls.target);
    this.glideEndTarget.set(...targetPos);
    this.glideElapsed = 0;
    this.glideDuration = 1.25;
    this.glideActive = true;
  }

  public resetView(): void {
    if (!this.currentPreset) return;
    this.focusOn(this.currentPreset.target, this.currentPreset.restPos);
  }

  public setMode(mode: CameraMode): void {
    this.mode = mode;
    this.applyCameraModeLimits();
  }

  public setReduceMotion(reduce: boolean): void {
    this.reduceMotion = reduce;
    if (reduce) {
      this.glideActive = false;
    }
  }

  private applyCameraModeLimits(): void {
    if (this.mode === 'guided' && this.currentPreset) {
      const center = this.currentPreset.guidedAzimuth;
      const halfArc = Math.PI * 0.5; // 180-degree story-facing arc
      this.controls.minAzimuthAngle = center - halfArc;
      this.controls.maxAzimuthAngle = center + halfArc;
    } else {
      this.controls.minAzimuthAngle = -Infinity;
      this.controls.maxAzimuthAngle = Infinity;
    }
  }

  public async setGyroEnabled(enable: boolean): Promise<boolean> {
    if (!enable) {
      this.gyroEnabled = false;
      this.gyroBaseAlpha = null;
      this.gyroBaseBeta = null;
      window.removeEventListener('deviceorientation', this.boundDeviceOrientation);
      return false;
    }

    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
      return false;
    }

    // iOS 13+ permission check
    const DevOri = DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof DevOri.requestPermission === 'function') {
      try {
        const res = await DevOri.requestPermission();
        if (res !== 'granted') return false;
      } catch {
        return false;
      }
    }

    this.gyroEnabled = true;
    this.gyroBaseAlpha = null;
    this.gyroBaseBeta = null;
    window.addEventListener('deviceorientation', this.boundDeviceOrientation);
    return true;
  }

  private onDeviceOrientation(e: DeviceOrientationEvent): void {
    if (!this.gyroEnabled || e.alpha === null || e.beta === null) return;
    if (this.gyroBaseAlpha === null || this.gyroBaseBeta === null) {
      this.gyroBaseAlpha = e.alpha;
      this.gyroBaseBeta = e.beta;
      return;
    }
    let dAlpha = e.alpha - this.gyroBaseAlpha;
    if (dAlpha > 180) dAlpha -= 360;
    if (dAlpha < -180) dAlpha += 360;
    const dBeta = THREE.MathUtils.clamp(e.beta - this.gyroBaseBeta, -35, 35);

    this.gyroDeltaYaw = THREE.MathUtils.degToRad(dAlpha) * 0.45;
    this.gyroDeltaPitch = THREE.MathUtils.degToRad(dBeta) * 0.35;
  }

  public resize(width: number, height: number): void {
    const aspect = width / Math.max(height, 1);
    this.camera.aspect = aspect;
    this.camera.fov =
      aspect < 1 ? THREE.MathUtils.clamp(50 / Math.pow(aspect, 0.36), 50, 72) : 50;
    this.camera.updateProjectionMatrix();
  }

  public update(dt: number): void {
    if (this.glideActive) {
      this.glideElapsed += dt;
      const raw = Math.min(this.glideElapsed / Math.max(this.glideDuration, 0.01), 1);
      // Cubic ease-in-out
      const t = raw < 0.5 ? 4 * raw * raw * raw : 1 - Math.pow(-2 * raw + 2, 3) / 2;

      _desiredPos.lerpVectors(this.glideStartPos, this.glideEndPos, t);
      _desiredTarget.lerpVectors(this.glideStartTarget, this.glideEndTarget, t);

      this.camera.position.copy(_desiredPos);
      this.controls.target.copy(_desiredTarget);

      if (raw >= 1) {
        this.glideActive = false;
      }
    } else if (
      !this.userTookControl &&
      !this.reduceMotion &&
      this.idleOrbitSpeed > 0 &&
      this.mode === 'free'
    ) {
      // Gentle reverent slow orbit around centerpiece scenes
      _offset.copy(this.camera.position).sub(this.controls.target);
      _spherical.setFromVector3(_offset);
      _spherical.theta += this.idleOrbitSpeed * dt * 0.32;
      _offset.setFromSpherical(_spherical);
      this.camera.position.copy(this.controls.target).add(_offset);
    }

    // Apply subtle mobile gyroscope relative look
    if (this.gyroEnabled && !this.glideActive) {
      _offset.copy(this.camera.position).sub(this.controls.target);
      _spherical.setFromVector3(_offset);
      _spherical.theta = THREE.MathUtils.damp(
        _spherical.theta,
        _spherical.theta + this.gyroDeltaYaw * 0.05,
        4,
        dt
      );
      _spherical.phi = THREE.MathUtils.clamp(
        THREE.MathUtils.damp(
          _spherical.phi,
          _spherical.phi - this.gyroDeltaPitch * 0.04,
          4,
          dt
        ),
        this.controls.minPolarAngle,
        this.controls.maxPolarAngle
      );
      _offset.setFromSpherical(_spherical);
      this.camera.position.copy(this.controls.target).add(_offset);
    }

    this.controls.update();
  }

  public dispose(): void {
    window.removeEventListener('deviceorientation', this.boundDeviceOrientation);
    this.controls.dispose();
  }
}
