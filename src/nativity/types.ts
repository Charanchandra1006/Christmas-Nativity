import * as THREE from 'three';

export type SceneId =
  | 'intro'
  | 'annunciation'
  | 'joseph-dream'
  | 'journey'
  | 'no-room'
  | 'stable-birth'
  | 'shepherds'
  | 'star-magi'
  | 'epilogue';

export type QualityMode = 'high' | 'low';
export type CameraMode = 'free' | 'guided';
export type NarrationLang = 'en' | 'te';

export interface HotspotData {
  id: string;
  label: string;
  subtitle: string;
  note: string;
  position: [number, number, number];
  cameraOffset: [number, number, number];
}

export interface CameraPreset {
  /** Starting camera position for the cinematic auto-intro */
  introStartPos: [number, number, number];
  /** Resting camera position after auto-intro completes */
  restPos: [number, number, number];
  /** Target point the camera orbits around */
  target: [number, number, number];
  /** Duration of intro camera glide in seconds */
  introDuration: number;
  /** Center azimuth angle (radians) for Guided 180° mode */
  guidedAzimuth: number;
  /** Minimum / maximum zoom distance */
  minDistance: number;
  maxDistance: number;
  /** Gentle idle auto-orbit speed (0 to disable) */
  autoOrbitSpeed?: number;
}

export interface SceneMeta {
  id: SceneId;
  index: number; // 0 = intro, 1..7 = story scenes, 8 = epilogue
  storyNumber?: number; // 1..7 for the 7 Nativity chapters
  title: string;
  titleTe: string;
  location: string;
  locationTe: string;
  timeOfDay: string;
  scriptureRef: string;
  narration: string[];
  narrationTe: string[];
  /** Suggested auto-play dwell duration in seconds */
  autoPlayDuration: number;
  /** Bloom settings tuned to this scene's lighting mood */
  bloom: {
    strength: number;
    radius: number;
    threshold: number;
  };
  /** Procedural audio ambience profile */
  audioProfile: {
    carol: 'silent-night' | 'o-come' | 'none';
    carolVolume: number;
    padVolume: number;
    windVolume: number;
    cricketsVolume: number;
    fireVolume: number;
    bellsVolume: number;
    choirVolume: number;
    footstepsVolume: number;
  };
  camera: CameraPreset;
  hotspots: HotspotData[];
}

export interface NativityUICallbacks {
  onSceneChanged: (meta: SceneMeta) => void;
  onTransitionState: (transitioning: boolean, phase: 'in' | 'out' | 'idle') => void;
  onHotspotSelected: (hotspot: HotspotData | null) => void;
  onHotspotHovered: (hotspot: HotspotData | null) => void;
  onLoadingProgress: (progress: number, label: string) => void;
  onWebGLUnsupported: () => void;
}

export interface HotspotMeshHandle {
  data: HotspotData;
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  coreMesh: THREE.Mesh;
  ringMesh: THREE.Mesh;
  baseY: number;
}
