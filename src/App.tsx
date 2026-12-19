/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { SceneManager } from './nativity/SceneManager';
import { STORY_SCENES } from './nativity/storyData';
import {
  CameraMode,
  HotspotData,
  NarrationLang,
  QualityMode,
  SceneMeta,
} from './nativity/types';
import { NativityHUD } from './components/NativityHUD';

const TUTORIAL_STORAGE_KEY = 'nativity-3d-tutorial-seen-v1';

export default function App() {
  // Isolated empty container for Three.js WebGLRenderer (never re-created on React state updates)
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SceneManager | null>(null);

  const [currentScene, setCurrentScene] = useState<SceneMeta>(STORY_SCENES[0]);
  const [transitionPhase, setTransitionPhase] = useState<'in' | 'out' | 'idle'>('idle');
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [loadingLabel, setLoadingLabel] = useState('Preparing starlight…');
  const [isLoading, setIsLoading] = useState(true);
  const [webglUnsupported, setWebglUnsupported] = useState(false);

  const [selectedHotspot, setSelectedHotspot] = useState<HotspotData | null>(null);
  const [hoveredHotspot, setHoveredHotspot] = useState<HotspotData | null>(null);

  // User preferences
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.65);
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [narrationLang, setNarrationLang] = useState<NarrationLang>('te');
  const [voiceReplayNonce, setVoiceReplayNonce] = useState(0);
  const [voiceLoading, setVoiceLoading] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const voiceAudioRef = useRef<HTMLAudioElement | null>(null);
  const voiceUrlCacheRef = useRef<Map<string, string>>(new Map());
  const [cameraMode, setCameraMode] = useState<CameraMode>('free');
  const [gyroEnabled, setGyroEnabled] = useState(false);
  const [gyroMessage, setGyroMessage] = useState<string | null>(null);
  const [quality, setQuality] = useState<QualityMode>('low');
  const [reduceMotion, setReduceMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  });
  const [highContrastSubtitles, setHighContrastSubtitles] = useState(false);
  const [autoPlay, setAutoPlay] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);

  // Mount Three.js SceneManager strictly once
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const manager = new SceneManager(container, {
      onSceneChanged: (meta) => {
        setCurrentScene(meta);
      },
      onTransitionState: (_transitioning, phase) => {
        setTransitionPhase(phase);
      },
      onHotspotSelected: (hs) => {
        setSelectedHotspot(hs);
      },
      onHotspotHovered: (hs) => {
        setHoveredHotspot(hs);
      },
      onLoadingProgress: (progress, label) => {
        setLoadingProgress(progress);
        setLoadingLabel(label);
        if (progress >= 100) {
          window.setTimeout(() => setIsLoading(false), 420);
        }
      },
      onWebGLUnsupported: () => {
        setWebglUnsupported(true);
        setIsLoading(false);
      },
    });

    engineRef.current = manager;
    manager.init();

    return () => {
      if (voiceAudioRef.current) {
        voiceAudioRef.current.pause();
        voiceAudioRef.current.src = '';
        voiceAudioRef.current = null;
      }
      voiceUrlCacheRef.current.forEach((url) => URL.revokeObjectURL(url));
      voiceUrlCacheRef.current.clear();
      manager.dispose();
      engineRef.current = null;
    };
  }, []);

  // Sync reduceMotion preference into SceneManager
  useEffect(() => {
    engineRef.current?.setReduceMotion(reduceMotion);
  }, [reduceMotion]);

  // Show first-run tutorial gently when entering Scene 1 for the first time
  useEffect(() => {
    if (currentScene.index === 1) {
      try {
        if (!window.localStorage.getItem(TUTORIAL_STORAGE_KEY)) {
          setShowTutorial(true);
          window.localStorage.setItem(TUTORIAL_STORAGE_KEY, '1');
        }
      } catch {
        // Ignore storage restrictions in sandboxed iframes
      }
    }
  }, [currentScene.index]);

  // Keep active voice-over audio element volume synced with master volume
  useEffect(() => {
    if (voiceAudioRef.current) {
      voiceAudioRef.current.volume = Math.min(1, Math.max(0.3, volume));
    }
  }, [volume]);

  // Natural server-side Gemini TTS voice-over (native Telugu & warm English) for every scene
  useEffect(() => {
    // Stop any currently playing narration cleanly
    if (voiceAudioRef.current) {
      voiceAudioRef.current.onended = null;
      voiceAudioRef.current.pause();
      voiceAudioRef.current.currentTime = 0;
    }

    if (!ttsEnabled || muted) {
      setVoiceLoading(false);
      setVoiceNotice(null);
      return;
    }

    const controller = new AbortController();
    let cancelled = false;
    const lines =
      narrationLang === 'te' ? currentScene.narrationTe : currentScene.narration;
    const totalParts = Math.max(1, lines.length);

    const fetchPartUrl = async (partIdx: number): Promise<string> => {
      const partKey = `${currentScene.id}:${narrationLang}:${partIdx}`;
      const cachedUrl = voiceUrlCacheRef.current.get(partKey);
      if (cachedUrl) return cachedUrl;

      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sceneId: currentScene.id,
          lang: narrationLang,
          part: partIdx,
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        let errMsg = `Voice service error (HTTP ${res.status}).`;
        try {
          const text = await res.text();
          try {
            const payload = JSON.parse(text);
            if (payload?.error) errMsg = payload.error;
          } catch {
            if (res.status === 504) {
              errMsg = 'Voice generation timed out on server (HTTP 504). Tap Listen to retry.';
            } else if (res.status === 404) {
              errMsg = 'Voice endpoint (/api/tts) was not found (HTTP 404).';
            } else if (text && text.length < 160 && !text.trim().startsWith('<')) {
              errMsg = `Voice error (${res.status}): ${text.trim()}`;
            }
          }
        } catch {
          // Keep HTTP status message
        }
        throw new Error(errMsg);
      }

      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      voiceUrlCacheRef.current.set(partKey, objectUrl);
      return objectUrl;
    };

    const playPartSequence = async (partIdx: number) => {
      if (cancelled || partIdx >= totalParts) return;

      const partKey = `${currentScene.id}:${narrationLang}:${partIdx}`;
      if (!voiceUrlCacheRef.current.has(partKey)) {
        setVoiceLoading(true);
      }

      const url = await fetchPartUrl(partIdx);
      if (cancelled) return;
      setVoiceLoading(false);

      // Prefetch the next part in the background while the current part plays
      let nextPromise: Promise<string> | null = null;
      if (partIdx + 1 < totalParts) {
        nextPromise = fetchPartUrl(partIdx + 1).catch(() => '');
      }

      const audio = voiceAudioRef.current ?? new Audio();
      voiceAudioRef.current = audio;
      audio.onended = () => {
        if (cancelled) return;
        if (partIdx + 1 < totalParts) {
          void (async () => {
            if (nextPromise) await nextPromise;
            if (!cancelled) {
              await playPartSequence(partIdx + 1).catch((err: unknown) => {
                if (!cancelled && !(err instanceof DOMException && err.name === 'AbortError')) {
                  setVoiceLoading(false);
                  setVoiceNotice(
                    err instanceof Error ? err.message : 'Unable to play voice narration.'
                  );
                }
              });
            }
          })();
        }
      };
      audio.src = url;
      audio.volume = Math.min(1, Math.max(0.3, volume));
      audio.play().catch(() => {
        if (!cancelled) {
          setVoiceNotice(
            narrationLang === 'te'
              ? 'తెలుగు వాయిస్ వినడానికి "వినండి" లేదా "కథ ప్రారంభించండి" నొక్కండి.'
              : 'Tap Listen to start voice narration.'
          );
        }
      });
    };

    const run = async () => {
      setVoiceNotice(null);
      try {
        await playPartSequence(0);
      } catch (err: unknown) {
        if (cancelled || (err instanceof DOMException && err.name === 'AbortError')) {
          return;
        }
        setVoiceLoading(false);
        setVoiceNotice(
          err instanceof Error ? err.message : 'Unable to play voice narration.'
        );
      }
    };

    run();

    return () => {
      cancelled = true;
      controller.abort();
      if (voiceAudioRef.current) {
        voiceAudioRef.current.onended = null;
        voiceAudioRef.current.pause();
      }
    };
  }, [currentScene.id, ttsEnabled, narrationLang, muted, voiceReplayNonce]);

  // Auto-Play Story timer advancing scenes naturally with narration timing
  useEffect(() => {
    if (!autoPlay) return;
    if (currentScene.index >= STORY_SCENES.length - 1) {
      setAutoPlay(false);
      return;
    }
    const ms = currentScene.autoPlayDuration * 1000;
    const timer = window.setTimeout(() => {
      engineRef.current?.nextScene();
    }, ms);
    return () => window.clearTimeout(timer);
  }, [autoPlay, currentScene.index, currentScene.autoPlayDuration]);

  // Track Fullscreen API state
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Action Handlers
  const handleBeginStory = useCallback(() => {
    engineRef.current?.audio.unlock();
    engineRef.current?.goToScene(1);
  }, []);

  const handleReplayStory = useCallback(() => {
    engineRef.current?.audio.unlock();
    setAutoPlay(false);
    engineRef.current?.goToScene(1);
  }, []);

  const handlePrevScene = useCallback(() => {
    setAutoPlay(false);
    engineRef.current?.prevScene();
  }, []);

  const handleNextScene = useCallback(() => {
    setAutoPlay(false);
    engineRef.current?.nextScene();
  }, []);

  const handleSelectScene = useCallback((idx: number) => {
    setAutoPlay(false);
    engineRef.current?.goToScene(idx);
  }, []);

  const handleToggleMute = useCallback(() => {
    engineRef.current?.audio.unlock();
    setMuted((prev) => {
      const next = !prev;
      engineRef.current?.audio.setMuted(next);
      return next;
    });
  }, []);

  const handleVolumeChange = useCallback((vol: number) => {
    engineRef.current?.audio.unlock();
    setVolume(vol);
    if (vol > 0 && muted) {
      setMuted(false);
      engineRef.current?.audio.setMuted(false);
    }
    engineRef.current?.audio.setVolume(vol);
  }, [muted]);

  const handleToggleTts = useCallback(() => {
    engineRef.current?.audio.unlock();
    setTtsEnabled((prev) => {
      const next = !prev;
      if (next && muted) {
        setMuted(false);
        engineRef.current?.audio.setMuted(false);
      }
      return next;
    });
  }, [muted]);

  const handleSelectNarrationLang = useCallback(
    (lang: NarrationLang, activateVoice = false) => {
      engineRef.current?.audio.unlock();
      setNarrationLang(lang);
      if (activateVoice) {
        setTtsEnabled(true);
        if (muted) {
          setMuted(false);
          engineRef.current?.audio.setMuted(false);
        }
      }
      setVoiceReplayNonce((n) => n + 1);
    },
    [muted]
  );

  const handleReplayVoice = useCallback(() => {
    engineRef.current?.audio.unlock();
    if (muted) {
      setMuted(false);
      engineRef.current?.audio.setMuted(false);
    }
    setTtsEnabled(true);
    setVoiceReplayNonce((n) => n + 1);
  }, [muted]);

  const handleToggleCameraMode = useCallback(() => {
    setCameraMode((prev) => {
      const next: CameraMode = prev === 'free' ? 'guided' : 'free';
      engineRef.current?.setCameraMode(next);
      return next;
    });
  }, []);

  const handleToggleGyro = useCallback(async () => {
    const next = !gyroEnabled;
    const ok = await engineRef.current?.setGyroEnabled(next);
    if (next && !ok) {
      setGyroEnabled(false);
      setGyroMessage('Gyroscope requires a mobile device with motion sensor permission.');
      window.setTimeout(() => setGyroMessage(null), 3500);
    } else {
      setGyroEnabled(Boolean(ok));
      setGyroMessage(null);
    }
  }, [gyroEnabled]);

  const handleToggleQuality = useCallback(() => {
    setQuality((prev) => {
      const next: QualityMode = prev === 'high' ? 'low' : 'high';
      engineRef.current?.setQuality(next);
      return next;
    });
  }, []);

  const handleToggleReduceMotion = useCallback(() => {
    setReduceMotion((prev) => !prev);
  }, []);

  const handleToggleHighContrastSubtitles = useCallback(() => {
    setHighContrastSubtitles((prev) => !prev);
  }, []);

  const handleToggleAutoPlay = useCallback(() => {
    engineRef.current?.audio.unlock();
    setAutoPlay((prev) => {
      const next = !prev;
      if (next && currentScene.index === 0) {
        engineRef.current?.goToScene(1);
      }
      return next;
    });
  }, [currentScene.index]);

  const handleToggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  const handleCloseHotspot = useCallback(() => {
    setSelectedHotspot(null);
  }, []);

  const handleResetView = useCallback(() => {
    engineRef.current?.resetCameraView();
  }, []);

  // Global keyboard shortcuts (←/→ scenes, M mute, F fullscreen, Space auto-play)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNextScene();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrevScene();
      } else if (e.key === 'm' || e.key === 'M') {
        handleToggleMute();
      } else if (e.key === 'f' || e.key === 'F') {
        handleToggleFullscreen();
      } else if (e.code === 'Space') {
        e.preventDefault();
        handleToggleAutoPlay();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleNextScene,
    handlePrevScene,
    handleToggleMute,
    handleToggleFullscreen,
    handleToggleAutoPlay,
  ]);

  return (
    <main className="relative w-full h-screen h-dvh overflow-hidden bg-[#060a16]">
      {/* Dedicated WebGL Canvas Container */}
      <div
        ref={canvasMountRef}
        className="absolute inset-0 w-full h-full"
        aria-label={`Interactive 3D scene: ${currentScene.title}`}
      />

      {/* Minimal, Accessible Story HUD Overlay */}
      <NativityHUD
        currentScene={currentScene}
        transitionPhase={transitionPhase}
        loadingProgress={loadingProgress}
        loadingLabel={loadingLabel}
        isLoading={isLoading}
        webglUnsupported={webglUnsupported}
        selectedHotspot={selectedHotspot}
        hoveredHotspot={hoveredHotspot}
        muted={muted}
        volume={volume}
        ttsEnabled={ttsEnabled}
        narrationLang={narrationLang}
        voiceLoading={voiceLoading}
        voiceNotice={voiceNotice}
        cameraMode={cameraMode}
        gyroEnabled={gyroEnabled}
        gyroMessage={gyroMessage}
        quality={quality}
        reduceMotion={reduceMotion}
        highContrastSubtitles={highContrastSubtitles}
        autoPlay={autoPlay}
        isFullscreen={isFullscreen}
        showTutorial={showTutorial}
        onBeginStory={handleBeginStory}
        onReplayStory={handleReplayStory}
        onPrevScene={handlePrevScene}
        onNextScene={handleNextScene}
        onSelectScene={handleSelectScene}
        onToggleMute={handleToggleMute}
        onVolumeChange={handleVolumeChange}
        onToggleTts={handleToggleTts}
        onSelectNarrationLang={handleSelectNarrationLang}
        onReplayVoice={handleReplayVoice}
        onToggleCameraMode={handleToggleCameraMode}
        onToggleGyro={handleToggleGyro}
        onToggleQuality={handleToggleQuality}
        onToggleReduceMotion={handleToggleReduceMotion}
        onToggleHighContrastSubtitles={handleToggleHighContrastSubtitles}
        onToggleAutoPlay={handleToggleAutoPlay}
        onToggleFullscreen={handleToggleFullscreen}
        onCloseHotspot={handleCloseHotspot}
        onResetView={handleResetView}
        onDismissTutorial={() => setShowTutorial(false)}
        onOpenTutorial={() => setShowTutorial(true)}
      />
    </main>
  );
}
