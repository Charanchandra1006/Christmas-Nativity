import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  Compass,
  Play,
  Pause,
  List,
  HelpCircle,
  X,
  RotateCcw,
  SlidersHorizontal,
  Smartphone,
  MessageSquare,
  Mic,
  MicOff,
  EyeOff,
  Loader2,
} from 'lucide-react';
import {
  CameraMode,
  HotspotData,
  NarrationLang,
  QualityMode,
  SceneMeta,
} from '../nativity/types';
import { STORY_CHAPTER_COUNT, STORY_SCENES } from '../nativity/storyData';

interface NativityHUDProps {
  currentScene: SceneMeta;
  transitionPhase: 'in' | 'out' | 'idle';
  loadingProgress: number;
  loadingLabel: string;
  isLoading: boolean;
  webglUnsupported: boolean;
  selectedHotspot: HotspotData | null;
  hoveredHotspot: HotspotData | null;
  muted: boolean;
  volume: number;
  ttsEnabled: boolean;
  narrationLang: NarrationLang;
  voiceLoading: boolean;
  voiceNotice: string | null;
  cameraMode: CameraMode;
  gyroEnabled: boolean;
  gyroMessage: string | null;
  quality: QualityMode;
  reduceMotion: boolean;
  highContrastSubtitles: boolean;
  autoPlay: boolean;
  isFullscreen: boolean;
  showTutorial: boolean;
  onBeginStory: () => void;
  onReplayStory: () => void;
  onPrevScene: () => void;
  onNextScene: () => void;
  onSelectScene: (index: number) => void;
  onToggleMute: () => void;
  onVolumeChange: (vol: number) => void;
  onToggleTts: () => void;
  onSelectNarrationLang: (lang: NarrationLang, activateVoice?: boolean) => void;
  onReplayVoice: () => void;
  onToggleCameraMode: () => void;
  onToggleGyro: () => void;
  onToggleQuality: () => void;
  onToggleReduceMotion: () => void;
  onToggleHighContrastSubtitles: () => void;
  onToggleAutoPlay: () => void;
  onToggleFullscreen: () => void;
  onCloseHotspot: () => void;
  onResetView: () => void;
  onDismissTutorial: () => void;
  onOpenTutorial: () => void;
}

export const NativityHUD: React.FC<NativityHUDProps> = ({
  currentScene,
  transitionPhase,
  loadingProgress,
  loadingLabel,
  isLoading,
  webglUnsupported,
  selectedHotspot,
  hoveredHotspot,
  muted,
  volume,
  ttsEnabled,
  narrationLang,
  voiceLoading,
  voiceNotice,
  cameraMode,
  gyroEnabled,
  gyroMessage,
  quality,
  reduceMotion,
  highContrastSubtitles,
  autoPlay,
  isFullscreen,
  showTutorial,
  onBeginStory,
  onReplayStory,
  onPrevScene,
  onNextScene,
  onSelectScene,
  onToggleMute,
  onVolumeChange,
  onToggleTts,
  onSelectNarrationLang,
  onReplayVoice,
  onToggleCameraMode,
  onToggleGyro,
  onToggleQuality,
  onToggleReduceMotion,
  onToggleHighContrastSubtitles,
  onToggleAutoPlay,
  onToggleFullscreen,
  onCloseHotspot,
  onResetView,
  onDismissTutorial,
  onOpenTutorial,
}) => {
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [subtitlesCollapsed, setSubtitlesCollapsed] = useState(false);
  const [introCollapsed, setIntroCollapsed] = useState(false);
  const [epilogueCollapsed, setEpilogueCollapsed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [subtitleIdx, setSubtitleIdx] = useState(0);
  const [visibleChars, setVisibleChars] = useState(0);

  const isIntro = currentScene.id === 'intro';
  const isEpilogue = currentScene.id === 'epilogue';
  const isStoryChapter = !isIntro && !isEpilogue;
  const isTelugu = narrationLang === 'te';
  const fullscreenSupported =
    typeof document !== 'undefined' && document.fullscreenEnabled !== false;

  const activeTitle = isTelugu ? currentScene.titleTe : currentScene.title;
  const activeLocation = isTelugu ? currentScene.locationTe : currentScene.location;
  const activeLines = isTelugu ? currentScene.narrationTe : currentScene.narration;

  // Reset subtitle line index when scene or narration language changes
  useEffect(() => {
    setSubtitleIdx(0);
    setVisibleChars(0);
  }, [currentScene.id, narrationLang]);

  const activeLine = activeLines[subtitleIdx] ?? activeLines[0] ?? '';

  useEffect(() => {
    if (reduceMotion) {
      setVisibleChars(activeLine.length);
      return;
    }
    setVisibleChars(0);
    let count = 0;
    const stepMs = 24;
    const id = window.setInterval(() => {
      count += 2;
      if (count >= activeLine.length) {
        setVisibleChars(activeLine.length);
        window.clearInterval(id);
      } else {
        setVisibleChars(count);
      }
    }, stepMs);
    return () => window.clearInterval(id);
  }, [activeLine, reduceMotion]);

  useEffect(() => {
    if (activeLines.length <= 1) return;
    const lineDurationMs = Math.max(
      4800,
      Math.floor((currentScene.autoPlayDuration * 1000) / activeLines.length)
    );
    const timer = window.setTimeout(() => {
      setSubtitleIdx((prev) =>
        prev < activeLines.length - 1 ? prev + 1 : prev
      );
    }, lineDurationMs);
    return () => window.clearTimeout(timer);
  }, [currentScene.id, subtitleIdx, activeLines.length, currentScene.autoPlayDuration]);

  // Keyboard shortcut 'H' to collapse/expand bottom dock, 'Escape' to close dialogs
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      } else if (e.key === 'Escape') {
        if (menuOpen) setMenuOpen(false);
        else if (settingsOpen) setSettingsOpen(false);
        else if (showTutorial) onDismissTutorial();
        else if (selectedHotspot) onCloseHotspot();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen, settingsOpen, showTutorial, selectedHotspot, onDismissTutorial, onCloseHotspot]);

  // WebGL Unsupported graceful fallback
  if (webglUnsupported) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#060a16] px-6 text-center">
        <div className="max-w-lg border border-[#e8c47a]/30 bg-[#0d152c] p-8 rounded-xl">
          <h1 className="font-display text-2xl text-[#e8c47a] mb-3">
            The Nativity: A Christmas Story in 3D
          </h1>
          <p className="text-sm leading-relaxed text-[#f8f4ea]/85 mb-4">
            This interactive 3D experience requires WebGL graphics support, which is currently
            unavailable or disabled in your browser.
          </p>
          <p className="text-xs text-[#f8f4ea]/65">
            Please enable hardware acceleration in your browser settings or open this page in a
            modern desktop or mobile browser.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between">
      {/* Smooth Fade-Through-Light Scene Transition Veil (~1.5s) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-40 transition-opacity duration-700 ease-in-out ${
          transitionPhase === 'out'
            ? 'opacity-100'
            : transitionPhase === 'in'
              ? 'opacity-0'
              : 'opacity-0'
        }`}
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(255, 240, 200, 0.96) 0%, rgba(24, 32, 58, 0.98) 70%, rgba(7, 11, 24, 1) 100%)',
        }}
      />

      {/* Loading Screen */}
      {isLoading && (
        <div className="pointer-events-auto fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#060a16] px-6 text-center">
          <div className="max-w-md w-full">
            <p className="text-xs tracking-[0.22em] text-[#e8c47a]/80 mb-3">
              A Christmas Story in 3D
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#f8f4ea] tracking-wide mb-8">
              The Nativity
            </h1>
            <div className="w-full h-1.5 bg-[#15203d] rounded-full overflow-hidden mb-3">
              <div
                className="h-full bg-[#e8c47a] transition-all duration-300"
                style={{ width: `${Math.min(100, loadingProgress)}%` }}
              />
            </div>
            <p className="text-xs text-[#f8f4ea]/65 tabular-nums">
              {loadingLabel} · {Math.round(loadingProgress)}%
            </p>
          </div>
        </div>
      )}

      {/* ALWAYS-ACCESSIBLE SIDE PREV / NEXT BUTTONS (tablet/desktop; mobile uses bottom dock & collapsed pills) */}
      {!isLoading && currentScene.index > 0 && (
        <button
          type="button"
          onClick={onPrevScene}
          aria-label="Previous scene"
          title="Previous Scene (←)"
          className="pointer-events-auto hidden sm:flex fixed left-3.5 top-1/2 -translate-y-1/2 z-30 items-center justify-center w-10 h-14 rounded-xl bg-[#070d1e]/68 hover:bg-[#070d1e]/92 border border-[#e8c47a]/28 hover:border-[#e8c47a]/75 text-[#e8c47a] transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
      )}
      {!isLoading && currentScene.index < STORY_SCENES.length - 1 && (
        <button
          type="button"
          onClick={onNextScene}
          aria-label="Next scene"
          title="Next Scene (→)"
          className="pointer-events-auto hidden sm:flex fixed right-3.5 top-1/2 -translate-y-1/2 z-30 items-center justify-center w-10 h-14 rounded-xl bg-[#070d1e]/68 hover:bg-[#070d1e]/92 border border-[#e8c47a]/28 hover:border-[#e8c47a]/75 text-[#e8c47a] transition-colors cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      )}

      {/* TOP BAR: Unobtrusive Title + Minimal Utility Actions */}
      <header className="pointer-events-none flex items-start justify-between gap-2 sm:gap-4 px-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] sm:px-7 pt-[max(0.75rem,env(safe-area-inset-top))] sm:pt-5 shrink-0">
        {/* Top-Left Scene Title & Unboxed Metadata */}
        <div className="pointer-events-auto min-w-0 flex-1 max-w-md">
          {isStoryChapter ? (
            <div className="px-2.5 py-1.5 sm:px-3.5 sm:py-2.5 rounded-lg bg-[#070d1e]/85 border border-[#e8c47a]/20">
              <div className="flex flex-wrap items-center gap-x-1.5 sm:gap-x-2 gap-y-0.5 text-[11px] sm:text-xs text-[#e8c47a] tabular-nums">
                <span>
                  {currentScene.storyNumber} / {STORY_CHAPTER_COUNT}
                </span>
                <span aria-hidden="true" className="text-[#e8c47a]/45">
                  ·
                </span>
                <span className="text-[#f8f4ea]/80 truncate max-w-[140px] sm:max-w-none">{activeLocation}</span>
                <span aria-hidden="true" className="hidden sm:inline text-[#e8c47a]/45">
                  ·
                </span>
                <span className="hidden sm:inline text-[#f8f4ea]/70">{currentScene.scriptureRef}</span>
              </div>
              <h1 className="font-display text-sm sm:text-xl font-semibold text-[#f8f4ea] leading-snug mt-0.5 truncate sm:whitespace-normal">
                {activeTitle}
              </h1>
            </div>
          ) : (
            <div className="inline-block px-2.5 py-1.5 sm:px-3 rounded-lg bg-[#070d1e]/75 border border-[#e8c47a]/15">
              <span className="font-display text-xs sm:text-base tracking-wide text-[#e8c47a]">
                {isTelugu ? 'క్రీస్తు జననం' : 'The Nativity'}
              </span>
            </div>
          )}
        </div>

        {/* Top-Right Compact Utility Icons */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open scene list"
            title="Scenes"
            className="flex items-center justify-center gap-1.5 min-w-[40px] h-10 px-2.5 sm:px-3 rounded-lg bg-[#070d1e]/85 border border-[#e8c47a]/25 text-xs font-medium text-[#f8f4ea] hover:border-[#e8c47a]/65 hover:text-[#e8c47a] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <List className="w-4 h-4" />
            <span className="hidden sm:inline">Scenes</span>
          </button>

          <button
            type="button"
            onClick={onOpenTutorial}
            aria-label="How to explore controls and shortcuts"
            title="How to Explore"
            className="flex items-center justify-center w-10 h-10 rounded-lg bg-[#070d1e]/85 border border-[#e8c47a]/25 text-[#f8f4ea] hover:border-[#e8c47a]/65 hover:text-[#e8c47a] transition-colors cursor-pointer"
          >
            <HelpCircle className="w-4 h-4" />
          </button>

          {fullscreenSupported && (
            <button
              type="button"
              onClick={onToggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              title="Fullscreen (F)"
              className="flex items-center justify-center w-10 h-10 rounded-lg bg-[#070d1e]/85 border border-[#e8c47a]/25 text-[#f8f4ea] hover:border-[#e8c47a]/65 hover:text-[#e8c47a] transition-colors cursor-pointer"
            >
              {isFullscreen ? (
                <Minimize2 className="w-4 h-4" />
              ) : (
                <Maximize2 className="w-4 h-4" />
              )}
            </button>
          )}
        </div>
      </header>

      {/* MIDDLE VIEWPORT: 100% Unobstructed Center + Contextual Hotspot Tooltip / Card */}
      <div className="pointer-events-none flex-1 min-h-0 relative flex flex-col items-center justify-end px-3 sm:px-4 pb-2 sm:pb-3 overflow-hidden">
        {/* Gyroscope status toast if unsupported */}
        {gyroMessage && (
          <div className="mb-2 px-3.5 py-2 rounded-lg bg-[#070d1e]/92 border border-[#e8c47a]/35 text-xs text-[#f8f4ea]">
            {gyroMessage}
          </div>
        )}

        {/* Voice-over hint if OS lacks installed Telugu speech voice */}
        {voiceNotice && ttsEnabled && (
          <div className="mb-2 max-w-xl px-3.5 py-1.5 rounded-lg bg-[#070d1e]/92 border border-[#e8c47a]/35 text-[11px] text-[#f8f4ea]/85 text-center">
            {voiceNotice}
          </div>
        )}

        {/* Hover hint for 3D hotspot */}
        {hoveredHotspot && !selectedHotspot && (
          <div className="mb-2 px-3.5 py-1.5 rounded-lg bg-[#070d1e]/90 border border-[#e8c47a]/45 text-xs text-[#f8f4ea]">
            <span className="font-medium text-[#e8c47a]">{hoveredHotspot.label}</span>
            <span className="text-[#f8f4ea]/70"> · Click to inspect</span>
          </div>
        )}

        {/* Selected Hotspot Historical Note Card */}
        {selectedHotspot && (
          <aside
            aria-label={selectedHotspot.label}
            className="pointer-events-auto mb-2 sm:mb-3 max-w-md w-full max-h-[46dvh] overflow-y-auto rounded-xl bg-[#080f22]/94 border border-[#e8c47a]/45 p-3.5 sm:p-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 mb-2">
              <div>
                <p className="text-xs text-[#e8c47a]">{selectedHotspot.subtitle}</p>
                <h2 className="font-display text-base sm:text-lg font-semibold text-[#f8f4ea]">
                  {selectedHotspot.label}
                </h2>
              </div>
              <button
                type="button"
                onClick={onCloseHotspot}
                aria-label="Close note"
                className="flex items-center justify-center w-9 h-9 rounded-md text-[#f8f4ea]/75 hover:text-[#f8f4ea] hover:bg-white/10 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs sm:text-sm leading-relaxed text-[#f8f4ea]/90 mb-3">
              {selectedHotspot.note}
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={onResetView}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#15203d] border border-[#e8c47a]/30 text-xs font-medium text-[#e8c47a] hover:bg-[#1e2d54] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset View
              </button>
            </div>
          </aside>
        )}

        {/* COMPACT COLLAPSIBLE INTRO OVERLAY (keeps the Christmas tree, Santa & village fully visible) */}
        {isIntro && !isLoading && (
          introCollapsed ? (
            <div className="pointer-events-auto mb-2 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={onBeginStory}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#e8c47a] text-[#081022] font-semibold text-xs hover:bg-[#f2d494] transition-colors cursor-pointer whitespace-nowrap"
              >
                {isTelugu ? 'కథ ప్రారంభించండి' : 'Begin Story'}
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIntroCollapsed(false)}
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg bg-[#070d1e]/85 border border-[#e8c47a]/30 text-xs text-[#f8f4ea]/85 hover:text-[#e8c47a] transition-colors cursor-pointer whitespace-nowrap"
              >
                <ChevronUp className="w-3.5 h-3.5" />
                {isTelugu ? 'శీర్షిక చూపించు' : 'Show Title'}
              </button>
            </div>
          ) : (
            <section className="pointer-events-auto mb-2 max-w-md w-full max-h-[48dvh] overflow-y-auto px-3.5 py-2.5 rounded-xl bg-[#070d1e]/84 border border-[#e8c47a]/30">
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="text-left min-w-0">
                  <h1 className="font-display text-sm sm:text-lg font-semibold text-[#f8f4ea] truncate">
                    {activeTitle}
                  </h1>
                </div>
                <button
                  type="button"
                  onClick={() => setIntroCollapsed(true)}
                  aria-label="Hide intro panel to view full scene"
                  title="Hide Panel"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#111b36] border border-white/12 text-[11px] text-[#f8f4ea]/75 hover:text-[#e8c47a] transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <EyeOff className="w-3 h-3" />
                  <span>Hide</span>
                </button>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={onBeginStory}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-[#e8c47a] text-[#081022] font-semibold text-xs hover:bg-[#f2d494] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {isTelugu ? 'కథ ప్రారంభించండి' : 'Begin Story'}
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setMenuOpen(true)}
                    className="inline-flex items-center px-3 py-2 rounded-lg bg-[#111b36] border border-[#e8c47a]/30 text-[#f8f4ea] text-xs hover:border-[#e8c47a]/70 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {isTelugu ? 'దృశ్యాలు' : 'Scenes'}
                  </button>
                </div>
                <div className="flex items-center gap-1 text-[11px]">
                  <button
                    type="button"
                    onClick={() => onSelectNarrationLang('te', true)}
                    className={`px-2.5 py-1.5 rounded-md border font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      narrationLang === 'te' && ttsEnabled
                        ? 'bg-[#e8c47a]/22 border-[#e8c47a]/75 text-[#e8c47a]'
                        : 'bg-[#111b36] border-white/12 text-[#f8f4ea]/80 hover:border-[#e8c47a]/50'
                    }`}
                  >
                    తెలుగు వాయిస్
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectNarrationLang('en', true)}
                    className={`px-2.5 py-1.5 rounded-md border font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      narrationLang === 'en' && ttsEnabled
                        ? 'bg-[#e8c47a]/22 border-[#e8c47a]/75 text-[#e8c47a]'
                        : 'bg-[#111b36] border-white/12 text-[#f8f4ea]/80 hover:border-[#e8c47a]/50'
                    }`}
                  >
                    EN Voice
                  </button>
                </div>
              </div>
            </section>
          )
        )}

        {/* COMPACT COLLAPSIBLE EPILOGUE OVERLAY */}
        {isEpilogue && (
          epilogueCollapsed ? (
            <div className="pointer-events-auto mb-2 flex items-center gap-2">
              <button
                type="button"
                onClick={onReplayStory}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#e8c47a] text-[#081022] font-semibold text-xs hover:bg-[#f2d494] transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {isTelugu ? 'మళ్ళీ చూడండి' : 'Replay'}
              </button>
              <button
                type="button"
                onClick={() => setEpilogueCollapsed(false)}
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg bg-[#070d1e]/85 border border-[#e8c47a]/30 text-xs text-[#f8f4ea]/85 hover:text-[#e8c47a] transition-colors cursor-pointer whitespace-nowrap"
              >
                <ChevronUp className="w-3.5 h-3.5" />
                Show Message
              </button>
            </div>
          ) : (
            <section className="pointer-events-auto mb-2 max-w-md w-full max-h-[48dvh] overflow-y-auto px-4 py-3 rounded-xl bg-[#070d1e]/86 border border-[#e8c47a]/35 text-center">
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-[11px] text-[#e8c47a]">{currentScene.scriptureRef}</span>
                <button
                  type="button"
                  onClick={() => setEpilogueCollapsed(true)}
                  aria-label="Hide Merry Christmas panel"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#111b36] border border-white/12 text-[11px] text-[#f8f4ea]/75 hover:text-[#e8c47a] cursor-pointer"
                >
                  <EyeOff className="w-3 h-3" />
                  Hide
                </button>
              </div>
              <h2 className="font-display text-lg sm:text-2xl font-semibold text-[#f8f4ea] mb-1">
                {activeTitle}
              </h2>
              <p className="text-xs sm:text-[13px] italic text-[#f8f4ea]/90 leading-snug mb-2.5">
                {activeLines[0]}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={onReplayStory}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#e8c47a] text-[#081022] font-semibold text-xs hover:bg-[#f2d494] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {isTelugu ? 'మళ్ళీ చూడండి' : 'Replay Story'}
                </button>
                <button
                  type="button"
                  onClick={() => setMenuOpen(true)}
                  className="inline-flex items-center px-3 py-2 rounded-lg bg-[#111b36] border border-[#e8c47a]/35 text-[#f8f4ea] text-xs hover:border-[#e8c47a]/70 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {isTelugu ? 'దృశ్యాలు' : 'Scenes'}
                </button>
              </div>
            </section>
          )
        )}

        {/* COMPACT COLLAPSIBLE NARRATION SUBTITLES (Story Scenes 1–7) */}
        {isStoryChapter && !selectedHotspot && !subtitlesCollapsed && (
          <div
            role="region"
            aria-live="polite"
            aria-label="Story narration"
            className={`pointer-events-auto max-w-lg w-full max-h-[26dvh] overflow-y-auto rounded-lg px-3 py-2 mb-1 sm:mb-1.5 transition-colors ${
              highContrastSubtitles
                ? 'bg-[#03050c] border-2 border-[#e8c47a] text-white'
                : 'bg-[#070d1e]/84 border border-[#e8c47a]/25 text-[#f8f4ea]'
            }`}
          >
            <p className="text-xs sm:text-[13px] leading-snug text-center">
              {activeLine.slice(0, visibleChars)}
            </p>
            <div className="mt-1.5 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={onReplayVoice}
                aria-label="Play voice explanation for this scene"
                title={isTelugu ? 'తెలుగు వివరణ వినండి' : 'Play voice explanation'}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#111b36] border border-[#e8c47a]/28 text-[11px] text-[#e8c47a] hover:border-[#e8c47a]/65 transition-colors cursor-pointer whitespace-nowrap"
              >
                {voiceLoading ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <Mic className="w-3 h-3" />
                )}
                <span>
                  {voiceLoading
                    ? isTelugu
                      ? 'లోడ్...'
                      : 'Loading...'
                    : isTelugu
                      ? 'తెలుగు వినండి'
                      : 'Listen'}
                </span>
              </button>

              {activeLines.length > 1 && (
                <div className="flex items-center justify-center gap-1.5">
                  {activeLines.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSubtitleIdx(idx)}
                      aria-label={`Read narration part ${idx + 1}`}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
                        idx === subtitleIdx
                          ? 'w-5 bg-[#e8c47a]'
                          : 'w-1.5 bg-[#f8f4ea]/30 hover:bg-[#f8f4ea]/55'
                      }`}
                    />
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={() => setSubtitlesCollapsed(true)}
                aria-label="Hide subtitles"
                title="Hide Subtitles"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#111b36] border border-white/12 text-[11px] text-[#f8f4ea]/70 hover:text-[#e8c47a] transition-colors cursor-pointer whitespace-nowrap"
              >
                <EyeOff className="w-3 h-3" />
                <span>Hide</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* UNIFIED COLLAPSIBLE BOTTOM CONTROL DOCK */}
      <footer className="pointer-events-none flex flex-col items-center px-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] pb-[max(0.625rem,env(safe-area-inset-bottom))] sm:pb-3.5 shrink-0">
        {/* Collapse / Expand Tabs (Mobile Quick Prev/Next when collapsed + Controls + Subtitles Restore) */}
        <div className="pointer-events-auto mb-1.5 flex flex-wrap items-center justify-center gap-1.5">
          {dockCollapsed && currentScene.index > 0 && (
            <button
              type="button"
              onClick={onPrevScene}
              aria-label="Previous scene"
              className="sm:hidden inline-flex items-center gap-0.5 px-2.5 py-1.5 rounded-md bg-[#070d1e]/88 border border-[#e8c47a]/25 text-[11px] font-medium text-[#e8c47a] cursor-pointer whitespace-nowrap"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Prev
            </button>
          )}
          {isStoryChapter && subtitlesCollapsed && (
            <button
              type="button"
              onClick={() => setSubtitlesCollapsed(false)}
              aria-label="Show subtitles"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#070d1e]/88 border border-[#e8c47a]/25 text-[11px] font-medium text-[#f8f4ea]/80 hover:text-[#e8c47a] transition-colors cursor-pointer whitespace-nowrap"
            >
              <MessageSquare className="w-3 h-3" />
              Subtitles
            </button>
          )}
          <button
            type="button"
            onClick={() => setDockCollapsed((v) => !v)}
            aria-expanded={!dockCollapsed}
            aria-label={dockCollapsed ? 'Show controls' : 'Hide controls'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-t-lg rounded-b-md bg-[#070d1e]/88 border border-[#e8c47a]/25 text-[11px] font-medium text-[#f8f4ea]/80 hover:text-[#e8c47a] transition-colors cursor-pointer whitespace-nowrap"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                Show Controls
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                Hide Controls
              </>
            )}
          </button>
          {dockCollapsed && currentScene.index < STORY_SCENES.length - 1 && (
            <button
              type="button"
              onClick={onNextScene}
              aria-label="Next scene"
              className="sm:hidden inline-flex items-center gap-0.5 px-2.5 py-1.5 rounded-md bg-[#e8c47a] text-[#081022] text-[11px] font-semibold cursor-pointer whitespace-nowrap"
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Settings Popover (anchored directly above bottom dock) */}
        {settingsOpen && !dockCollapsed && (
          <div className="pointer-events-auto mb-2 w-full max-w-md max-h-[55dvh] overflow-y-auto rounded-xl bg-[#080f22]/96 border border-[#e8c47a]/35 p-3.5 sm:p-4 text-xs shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <span className="font-display text-sm text-[#e8c47a]">
                Viewing & Accessibility
              </span>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                aria-label="Close settings"
                className="p-1.5 text-[#f8f4ea]/70 hover:text-[#f8f4ea] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {/* Volume Slider */}
              <label className="sm:col-span-2 flex items-center justify-between gap-3 min-h-[42px] py-1.5 px-3 rounded-lg bg-[#0f1936] border border-white/10">
                <span className="text-[#f8f4ea]/85">Master Volume</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={muted ? 0 : volume}
                  onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
                  aria-label="Master audio volume"
                  className="nativity-slider w-32 sm:w-36"
                />
              </label>

              <button
                type="button"
                onClick={onToggleTts}
                className={`flex items-center justify-between min-h-[42px] px-3 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                  ttsEnabled
                    ? 'bg-[#e8c47a]/20 border-[#e8c47a]/65 text-[#e8c47a]'
                    : 'bg-[#0f1936] border-white/10 text-[#f8f4ea]/80'
                }`}
              >
                <span>Voice Narration</span>
                <span className="font-semibold">{ttsEnabled ? 'On' : 'Off'}</span>
              </button>

              <div className="flex items-center justify-between gap-1.5 min-h-[42px] px-3 py-1.5 rounded-lg bg-[#0f1936] border border-white/10">
                <span className="text-[#f8f4ea]/80">Language</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onSelectNarrationLang('te', ttsEnabled)}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                      narrationLang === 'te'
                        ? 'bg-[#e8c47a] text-[#081022]'
                        : 'bg-[#17254a] text-[#f8f4ea]/80 hover:text-white'
                    }`}
                  >
                    తెలుగు
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectNarrationLang('en', ttsEnabled)}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                      narrationLang === 'en'
                        ? 'bg-[#e8c47a] text-[#081022]'
                        : 'bg-[#17254a] text-[#f8f4ea]/80 hover:text-white'
                    }`}
                  >
                    EN
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={onToggleQuality}
                className="flex items-center justify-between min-h-[42px] px-3 py-2 rounded-lg bg-[#0f1936] border border-white/10 text-[#f8f4ea]/85 hover:border-[#e8c47a]/45 transition-colors cursor-pointer"
              >
                <span>Graphics Quality</span>
                <span className="font-semibold text-[#e8c47a]">
                  {quality === 'high' ? 'High' : 'Low'}
                </span>
              </button>

              <button
                type="button"
                onClick={onToggleGyro}
                className={`flex items-center justify-between min-h-[42px] px-3 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                  gyroEnabled
                    ? 'bg-[#e8c47a]/20 border-[#e8c47a]/65 text-[#e8c47a]'
                    : 'bg-[#0f1936] border-white/10 text-[#f8f4ea]/80'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Smartphone className="w-3.5 h-3.5" />
                  Gyroscope
                </span>
                <span className="font-semibold">{gyroEnabled ? 'On' : 'Off'}</span>
              </button>

              <button
                type="button"
                onClick={onToggleReduceMotion}
                className={`flex items-center justify-between min-h-[42px] px-3 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                  reduceMotion
                    ? 'bg-[#e8c47a]/20 border-[#e8c47a]/65 text-[#e8c47a]'
                    : 'bg-[#0f1936] border-white/10 text-[#f8f4ea]/80'
                }`}
              >
                <span>Reduce Motion</span>
                <span className="font-semibold">{reduceMotion ? 'On' : 'Off'}</span>
              </button>

              <button
                type="button"
                onClick={onToggleHighContrastSubtitles}
                className={`sm:col-span-2 flex items-center justify-between min-h-[42px] px-3 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                  highContrastSubtitles
                    ? 'bg-[#e8c47a]/20 border-[#e8c47a]/65 text-[#e8c47a]'
                    : 'bg-[#0f1936] border-white/10 text-[#f8f4ea]/80'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5" />
                  High-Contrast Subtitles
                </span>
                <span className="font-semibold">
                  {highContrastSubtitles ? 'On' : 'Off'}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* Main Horizontal Bottom Dock (2 clean rows on mobile, single row on md+) */}
        <div
          className={`pointer-events-auto w-full max-w-[920px] rounded-xl bg-[#070d1e]/92 border border-[#e8c47a]/28 px-2.5 sm:px-4 py-2 sm:py-2.5 transition-all duration-300 ${
            dockCollapsed
              ? 'translate-y-24 opacity-0 pointer-events-none h-0 py-0 overflow-hidden border-0'
              : 'translate-y-0 opacity-100'
          }`}
        >
          <div className="flex flex-col gap-1.5 md:flex-row md:items-center md:justify-between md:gap-3">
            {/* Mobile Tier 1: Prev + Timeline Dots + Next (flattens into md row via md:contents) */}
            <div className="flex items-center justify-between gap-2 w-full md:w-auto md:contents">
              <div className="flex items-center gap-1.5 md:order-1 shrink-0">
                <button
                  type="button"
                  onClick={onPrevScene}
                  disabled={currentScene.index === 0}
                  aria-label="Previous scene"
                  title="Previous Scene (←)"
                  className="inline-flex items-center justify-center gap-1 h-9 px-2.5 sm:px-3 rounded-lg bg-[#111b36] border border-[#e8c47a]/25 text-xs font-medium text-[#f8f4ea] hover:border-[#e8c47a]/70 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span className="hidden sm:inline">Prev</span>
                </button>

                <button
                  type="button"
                  onClick={onNextScene}
                  disabled={currentScene.index === STORY_SCENES.length - 1}
                  aria-label="Next scene"
                  title="Next Scene (→)"
                  className="hidden md:inline-flex items-center gap-1 h-9 px-3 rounded-lg bg-[#e8c47a] text-[#081022] text-xs font-semibold hover:bg-[#f3d696] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Next</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* Clickable 9-Scene Progress Timeline Dots */}
              <nav
                aria-label="Story timeline"
                className="flex items-center justify-center gap-0.5 sm:gap-1.5 overflow-x-auto py-0.5 md:order-2 min-w-0"
              >
                {STORY_SCENES.map((s) => {
                  const isCurrent = s.index === currentScene.index;
                  const isBookend = s.index === 0 || s.index === STORY_SCENES.length - 1;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => onSelectScene(s.index)}
                      aria-label={
                        s.storyNumber
                          ? `Scene ${s.storyNumber}: ${s.title}`
                          : s.title
                      }
                      aria-current={isCurrent ? 'step' : undefined}
                      title={
                        s.storyNumber
                          ? `${s.storyNumber}. ${s.title}`
                          : s.title
                      }
                      className="flex items-center justify-center min-w-[18px] sm:min-w-[24px] h-8 sm:h-7 cursor-pointer shrink-0"
                    >
                      <span
                        className={`block rounded-full transition-all ${
                          isCurrent
                            ? 'w-5 sm:w-7 h-2.5 sm:h-3 bg-[#e8c47a]'
                            : isBookend
                              ? 'w-2 h-2 sm:w-2.5 sm:h-2.5 bg-[#f8f4ea]/35 hover:bg-[#e8c47a]/75'
                              : 'w-2.5 h-2.5 sm:w-3 sm:h-3 bg-[#f8f4ea]/45 hover:bg-[#e8c47a]/80'
                        }`}
                      />
                    </button>
                  );
                })}
              </nav>

              <button
                type="button"
                onClick={onNextScene}
                disabled={currentScene.index === STORY_SCENES.length - 1}
                aria-label="Next scene"
                title="Next Scene (→)"
                className="md:hidden inline-flex items-center justify-center gap-1 h-9 px-2.5 rounded-lg bg-[#e8c47a] text-[#081022] text-xs font-semibold hover:bg-[#f3d696] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Next</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Right / Mobile Tier 2 Controls: Voice-Over + తెలుగు/EN, Auto-Play, Camera Mode, Mute, Settings */}
            <div className="flex items-center justify-between md:justify-end gap-1.5 w-full md:w-auto md:order-3">
              {/* Voice-Over Toggle & తెలుగు / EN Language Switch */}
              <div className="flex items-center rounded-lg bg-[#111b36] border border-white/12 overflow-hidden shrink-0">
                <button
                  type="button"
                  onClick={onToggleTts}
                  aria-label={ttsEnabled ? 'Turn off voice explanation' : 'Turn on voice explanation'}
                  title="Voice Explanation On/Off"
                  className={`inline-flex items-center justify-center gap-1 h-9 px-2.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    ttsEnabled
                      ? 'bg-[#e8c47a]/22 text-[#e8c47a]'
                      : 'text-[#f8f4ea]/80 hover:text-[#e8c47a]'
                  }`}
                >
                  {voiceLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : ttsEnabled ? (
                    <Mic className="w-3.5 h-3.5" />
                  ) : (
                    <MicOff className="w-3.5 h-3.5" />
                  )}
                  <span className="hidden lg:inline">
                    {voiceLoading ? 'Loading' : 'Voice'}
                  </span>
                </button>
                <div className="w-px h-5 bg-white/12" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => onSelectNarrationLang('te', ttsEnabled)}
                  aria-label="Telugu narration"
                  title="Telugu Voice & Subtitles (తెలుగు)"
                  className={`h-9 px-2 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    narrationLang === 'te'
                      ? 'bg-[#e8c47a] text-[#081022]'
                      : 'text-[#f8f4ea]/75 hover:text-[#f8f4ea]'
                  }`}
                >
                  తెలుగు
                </button>
                <button
                  type="button"
                  onClick={() => onSelectNarrationLang('en', ttsEnabled)}
                  aria-label="English narration"
                  title="English Voice & Subtitles"
                  className={`h-9 px-2 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    narrationLang === 'en'
                      ? 'bg-[#e8c47a] text-[#081022]'
                      : 'text-[#f8f4ea]/75 hover:text-[#f8f4ea]'
                  }`}
                >
                  EN
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onToggleAutoPlay}
                  aria-label={autoPlay ? 'Pause auto-play story' : 'Start auto-play story'}
                  title="Auto-Play Story (Space)"
                  className={`inline-flex items-center justify-center gap-1.5 h-9 px-2.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    autoPlay
                      ? 'bg-[#e8c47a]/20 border-[#e8c47a]/70 text-[#e8c47a]'
                      : 'bg-[#111b36] border-white/12 text-[#f8f4ea]/85 hover:border-[#e8c47a]/50'
                  }`}
                >
                  {autoPlay ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span className="hidden md:inline">{autoPlay ? 'Playing' : 'Auto'}</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleCameraMode}
                  aria-label={`Switch camera mode, currently ${
                    cameraMode === 'free' ? 'Free 360 degrees' : 'Guided 180 degrees'
                  }`}
                  title="Toggle Free 360° / Guided 180°"
                  className="inline-flex items-center justify-center gap-1 h-9 px-2.5 rounded-lg bg-[#111b36] border border-white/12 text-xs font-medium text-[#f8f4ea]/90 hover:border-[#e8c47a]/50 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Compass className="w-3.5 h-3.5 text-[#e8c47a]" />
                  <span>{cameraMode === 'free' ? '360°' : '180°'}</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleMute}
                  aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                  title="Mute / Unmute (M)"
                  className="flex items-center justify-center w-9 h-9 rounded-lg bg-[#111b36] border border-white/12 text-[#f8f4ea]/90 hover:border-[#e8c47a]/50 transition-colors cursor-pointer"
                >
                  {muted ? (
                    <VolumeX className="w-4 h-4 text-[#f8f4ea]/55" />
                  ) : (
                    <Volume2 className="w-4 h-4 text-[#e8c47a]" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setSettingsOpen((v) => !v)}
                  aria-label="Open audio, quality, gyroscope and accessibility settings"
                  aria-expanded={settingsOpen}
                  title="Settings & Accessibility"
                  className={`flex items-center justify-center w-9 h-9 rounded-lg border transition-colors cursor-pointer ${
                    settingsOpen
                      ? 'bg-[#e8c47a]/20 border-[#e8c47a]/70 text-[#e8c47a]'
                      : 'bg-[#111b36] border-white/12 text-[#f8f4ea]/90 hover:border-[#e8c47a]/50'
                  }`}
                >
                  <SlidersHorizontal className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </footer>

      {/* SCENE MENU MODAL */}
      {menuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Scene navigation menu"
          className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#040712]/80 px-4 py-6"
          onClick={() => setMenuOpen(false)}
        >
          <div
            className="max-w-lg w-full max-h-[82dvh] overflow-y-auto rounded-xl bg-[#091126] border border-[#e8c47a]/35 p-4 sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-xs text-[#e8c47a]">Table of Chapters</p>
                <h2 className="font-display text-xl text-[#f8f4ea]">
                  The Nativity Story
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Close scene menu"
                className="w-9 h-9 flex items-center justify-center rounded-lg text-[#f8f4ea]/75 hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-1.5">
              {STORY_SCENES.map((s) => {
                const active = s.index === currentScene.index;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      onSelectScene(s.index);
                      setMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#e8c47a]/18 border-[#e8c47a]/70'
                        : 'bg-[#0e1834] border-white/8 hover:border-[#e8c47a]/45'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-[#e8c47a] tabular-nums">
                          {s.storyNumber ? `${s.storyNumber}.` : s.index === 0 ? 'Intro' : 'Outro'}
                        </span>
                        <span className="font-display text-sm sm:text-base text-[#f8f4ea]">
                          {isTelugu ? s.titleTe : s.title}
                        </span>
                      </div>
                      <p className="text-xs text-[#f8f4ea]/65 mt-0.5">
                        {isTelugu ? s.locationTe : s.location} · {s.timeOfDay} · {s.scriptureRef}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#e8c47a]/70 shrink-0" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* HOW TO EXPLORE TUTORIAL OVERLAY */}
      {showTutorial && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="How to explore The Nativity"
          className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#040712]/80 px-4"
          onClick={onDismissTutorial}
        >
          <div
            className="max-w-md w-full max-h-[82dvh] overflow-y-auto rounded-xl bg-[#091126] border border-[#e8c47a]/40 p-5 sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-xl text-[#e8c47a]">How to Explore</h2>
              <button
                type="button"
                onClick={onDismissTutorial}
                aria-label="Close guide"
                className="w-8 h-8 flex items-center justify-center rounded-lg text-[#f8f4ea]/75 hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-sm text-[#f8f4ea]/88 mb-5">
              <div>
                <p className="font-semibold text-[#f8f4ea]">Look Around in 360°</p>
                <p className="text-xs text-[#f8f4ea]/72">
                  Drag with mouse or touch to look around every scene, or switch to Guided 180° for
                  a gentle story-facing view.
                </p>
              </div>
              <div>
                <p className="font-semibold text-[#f8f4ea]">Zoom &amp; Inspect</p>
                <p className="text-xs text-[#f8f4ea]/72">
                  Scroll or pinch to zoom in closer. Tap any glowing golden diamond marker to focus
                  and read a historical note.
                </p>
              </div>
              <div>
                <p className="font-semibold text-[#f8f4ea]">Keyboard Shortcuts</p>
                <p className="text-xs text-[#f8f4ea]/72">
                  ← / → Change scenes · Space Auto-play · M Mute · F Fullscreen · H Hide controls
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onDismissTutorial}
              className="w-full py-2.5 rounded-lg bg-[#e8c47a] text-[#081022] font-semibold text-sm hover:bg-[#f2d494] transition-colors cursor-pointer"
            >
              Continue Exploring
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
