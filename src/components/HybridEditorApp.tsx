import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Camera,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  EyeOff,
  FileText,
  Film,
  FlipHorizontal2,
  FlipVertical2,
  FolderKanban,
  FolderOpen,
  Grid,
  Image as ImageIcon,
  Lock,
  Mic,
  Pause,
  Play,
  Plus,
  Redo2,
  Save,
  Scissors,
  Search,
  SkipBack,
  SkipForward,
  Star,
  Trash2,
  Undo2,
  Unlock,
  Upload,
  Volume2,
  VolumeX,
  ZoomIn,
} from 'lucide-react';
import {
  NAME_IDEAS,
  formatShortTime,
  formatTimecode,
} from '../data/concepts';
import {
  DEFAULT_AUDIO_MIXER,
  DEFAULT_CHROMA_KEY,
  DEFAULT_CROP,
  DEFAULT_GRADE,
  DEFAULT_MASK,
  DEFAULT_SUBTITLE_STYLE,
  EFFECT_CATALOG,
  LOOK_PRESETS,
  type ActiveEffect,
  type AppLang,
  type AspectPreset,
  type AudioMixerConfig,
  type AudioTrackClip,
  type BlendModeType,
  type CaptionStyle,
  type ChromaKeyConfig,
  type ColorGrade,
  type EditorClip,
  type EditorHistorySnapshot,
  type FitMode,
  type KeyframeEasing,
  type KeyframePoint,
  type MaskShape,
  type MediaLibraryItem,
  type OverlayItem,
  type RenderHistoryItem,
  type SavedProjectSummary,
  type ScopeMode,
  type SpeedCurvePoint,
  type SpeedPresetId,
  type SubtitleSegment,
  type SubtitleStyleConfig,
  type TimelineMarker,
  type TransitionType,
  type VideoEffectType,
} from '../types/editor';
import {
  computeRgbHistogram,
  computeWaveformScope,
  downloadBlob,
  drawMediaFrame,
  drawOverlays,
  drawPostEffectsOverlay,
  drawScopeOverlay,
  drawSubtitleOverlay,
  drawWatermarkOverlay,
  evaluateKeyframes,
  evaluateSpeedCurve,
  generateSrtContent,
  getCanvasDimensions,
  parseSrtContent,
} from '../utils/canvasRenderer';
import { importMediaFile, loadImageElement } from '../utils/mediaLoader';
import {
  generateEdlContent,
  generateFcpxmlContent,
  generateVttContent,
} from '../utils/projectExportUtils';
import { createGeneratedAudioClip, exportTimelineAudioWav } from '../utils/studioAudio';
import { AudioStudioPanel } from './AudioStudioPanel';
import { ColorLabPanel } from './ColorLabPanel';
import { EffectsLibraryPanel } from './EffectsLibraryPanel';
import { ExportModal, type ExportResolution } from './ExportModal';
import { ProjectHubModal } from './ProjectHubModal';
import { PWAInstallButton } from './PWAInstallButton';
import { SpeedRampPanel } from './SpeedRampPanel';
import { StickersPanel } from './StickersPanel';
import type { StudioLaunchIntent } from './StudioHomeHub';
import { ThumbnailStudioModal } from './ThumbnailStudioModal';

interface HybridEditorAppProps {
  brandName: string;
  onBrandNameChange: (name: string) => void;
  exportOpen: boolean;
  onExportOpenChange: (open: boolean) => void;
  launchIntent?: StudioLaunchIntent | null;
  onLaunchIntentHandled?: () => void;
  onProjectsChange?: (projects: SavedProjectSummary[]) => void;
}

type LeftTab = 'media' | 'effects' | 'transitions' | 'transcript' | 'stickers' | 'audio';
type RightTab = 'color' | 'speed' | 'caption' | 'transform' | 'info';

const WAVEFORM_BARS = [
  22, 46, 70, 38, 82, 92, 54, 30, 62, 78, 44, 24, 58, 86, 70, 36, 66, 94, 48, 28,
  54, 74, 36, 18, 60, 82, 46, 72, 90, 56, 32, 48, 66, 40, 24, 52, 78, 44, 68, 84,
];

function repackClips(list: EditorClip[]): EditorClip[] {
  let cursor = 0;
  return list.map((clip) => {
    const next = { ...clip, startSec: +cursor.toFixed(2) };
    cursor += clip.durationSec;
    return next;
  });
}

function pickSupportedMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
    'video/mp4',
  ];
  return candidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';
}

function loadSavedProjects(): SavedProjectSummary[] {
  try {
    const raw = localStorage.getItem('reelix_saved_projects');
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function HybridEditorApp({
  brandName,
  onBrandNameChange,
  exportOpen,
  onExportOpenChange,
  launchIntent,
  onLaunchIntentHandled,
  onProjectsChange,
}: HybridEditorAppProps) {
  // Persisted prefs
  const [lang, setLang] = useState<AppLang>('tr');
  const [projectTitle, setProjectTitle] = useState<string>(() => {
    try {
      return localStorage.getItem('kesit_project_title') || 'Yeni Kurgu Projesi';
    } catch {
      return 'Yeni Kurgu Projesi';
    }
  });
  const [aspect, setAspect] = useState<AspectPreset>(() => {
    try {
      const saved = localStorage.getItem('kesit_aspect') as AspectPreset | null;
      if (saved === '16:9' || saved === '9:16' || saved === '4:5' || saved === '1:1') return saved;
    } catch {
      // ignore
    }
    return '16:9';
  });
  const [captionStyle, setCaptionStyle] = useState<CaptionStyle>(() => {
    try {
      const saved = localStorage.getItem('kesit_caption_style') as CaptionStyle | null;
      if (saved === 'minimal' || saved === 'bold' || saved === 'cinematic') return saved;
    } catch {
      // ignore
    }
    return 'bold';
  });

  // Editor Core State
  const [library, setLibrary] = useState<MediaLibraryItem[]>([]);
  const [clips, setClips] = useState<EditorClip[]>([]);
  const [audioClips, setAudioClips] = useState<AudioTrackClip[]>([]);
  const [subtitles, setSubtitles] = useState<SubtitleSegment[]>([]);
  const [overlays, setOverlays] = useState<OverlayItem[]>([]);
  const [selectedOverlayId, setSelectedOverlayId] = useState<string>('');
  const [markers, setMarkers] = useState<TimelineMarker[]>([]);
  const [selectedClipId, setSelectedClipId] = useState<string>('');
  const [copiedClip, setCopiedClip] = useState<EditorClip | null>(null);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  // History
  const [past, setPast] = useState<EditorHistorySnapshot[]>([]);
  const [future, setFuture] = useState<EditorHistorySnapshot[]>([]);
  const [savedProjects, setSavedProjects] = useState<SavedProjectSummary[]>(loadSavedProjects);
  const [renderHistory, setRenderHistory] = useState<RenderHistoryItem[]>([]);
  const [hasRecovery, setHasRecovery] = useState<boolean>(() => {
    try {
      return Boolean(localStorage.getItem('reelix_recovery_v1'));
    } catch {
      return false;
    }
  });

  // Panels & UI
  const [leftTab, setLeftTab] = useState<LeftTab>('media');
  const [rightTab, setRightTab] = useState<RightTab>('speed');
  const [projectHubOpen, setProjectHubOpen] = useState<boolean>(false);
  const [thumbnailOpen, setThumbnailOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [mediaFilter, setMediaFilter] = useState<'all' | 'video' | 'image' | 'audio' | 'fav'>('all');
  const [showSafeGuides, setShowSafeGuides] = useState<boolean>(false);
  const [captionsEnabled, setCaptionsEnabled] = useState<boolean>(true);
  const [watermarkEnabled, setWatermarkEnabled] = useState<boolean>(false);
  const [showNameMenu, setShowNameMenu] = useState<boolean>(false);
  const [isDraggingFiles, setIsDraggingFiles] = useState<boolean>(false);
  const [isImporting, setIsImporting] = useState<boolean>(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [isDictating, setIsDictating] = useState<boolean>(false);

  // Track controls
  const [v1Visible, setV1Visible] = useState<boolean>(true);
  const [v1Locked, setV1Locked] = useState<boolean>(false);
  const [t1Visible, setT1Visible] = useState<boolean>(true);
  const [a1Muted, setA1Muted] = useState<boolean>(false);
  const [a2Muted, setA2Muted] = useState<boolean>(false);
  const [timelineZoom, setTimelineZoom] = useState<number>(100);

  // Color, Effects, Chroma, Scopes, Subtitle Styling, Audio Mixer
  const [grade, setGrade] = useState<ColorGrade>(DEFAULT_GRADE);
  const [activeEffects, setActiveEffects] = useState<ActiveEffect[]>([]);
  const [chromaKey, setChromaKey] = useState<ChromaKeyConfig>(DEFAULT_CHROMA_KEY);
  const [subStyle, setSubStyle] = useState<SubtitleStyleConfig>(DEFAULT_SUBTITLE_STYLE);
  const [audioMixer, setAudioMixer] = useState<AudioMixerConfig>(DEFAULT_AUDIO_MIXER);
  const [compareEnabled, setCompareEnabled] = useState<boolean>(false);
  const [compareSplit, setCompareSplit] = useState<number>(50);
  const [scopeMode, setScopeMode] = useState<ScopeMode>('none');
  const [scale, setScale] = useState<number>(100);
  const [fitMode, setFitMode] = useState<FitMode>('cover');
  const [histogram, setHistogram] = useState<{ r: number[]; g: number[]; b: number[] } | null>(null);
  const [waveform, setWaveform] = useState<number[] | null>(null);

  // Export state
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportProgress, setExportProgress] = useState<number>(0);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportedUrl, setExportedUrl] = useState<string | null>(null);
  const [exportedFileName, setExportedFileName] = useState<string>('video.webm');

  // Refs
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const srtInputRef = useRef<HTMLInputElement>(null);
  const projectFileInputRef = useRef<HTMLInputElement>(null);
  const imageCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const timelineTrackRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  const lastFrameTsRef = useRef<number>(0);
  const timeRef = useRef<number>(0);
  const activeVideoSrcRef = useRef<string>('');
  const activeAudioSrcRef = useRef<string>('');
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  // Export refs
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const exportCancelledRef = useRef<boolean>(false);
  const exportIncludeSubsRef = useRef<boolean>(true);
  const exportIncludeWatermarkRef = useRef<boolean>(false);
  const exportResRef = useRef<ExportResolution>('720p');
  const exportFpsRef = useRef<number>(30);
  const isExportingRef = useRef<boolean>(false);

  // AudioContext graph refs (real EQ + Pan + audio muxing)
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioDestRef = useRef<MediaStreamAudioDestinationNode | null>(null);
  const bassFilterRef = useRef<BiquadFilterNode | null>(null);
  const trebleFilterRef = useRef<BiquadFilterNode | null>(null);
  const pannerRef = useRef<StereoPannerNode | null>(null);
  const videoNodeConnectedRef = useRef<boolean>(false);
  const audioNodeConnectedRef = useRef<boolean>(false);
  const [imageCacheTick, setImageCacheTick] = useState<number>(0);

  timeRef.current = currentTime;
  isExportingRef.current = isExporting;

  useEffect(() => {
    try {
      localStorage.setItem('kesit_project_title', projectTitle);
      localStorage.setItem('kesit_aspect', aspect);
      localStorage.setItem('kesit_caption_style', captionStyle);
    } catch {
      // ignore
    }
  }, [projectTitle, aspect, captionStyle]);

  useEffect(() => {
    try {
      localStorage.setItem('reelix_saved_projects', JSON.stringify(savedProjects.slice(0, 12)));
    } catch {
      // ignore
    }
    onProjectsChange?.(savedProjects);
  }, [savedProjects, onProjectsChange]);

  const showNotice = useCallback((msg: string) => {
    setStatusNotice(msg);
    window.setTimeout(() => {
      setStatusNotice((prev) => (prev === msg ? null : prev));
    }, 2800);
  }, []);

  const totalDuration = useMemo(() => {
    if (clips.length === 0) return 0;
    return +clips.reduce((acc, c) => Math.max(acc, c.startSec + c.durationSec), 0).toFixed(2);
  }, [clips]);

  const activeClip = useMemo(() => {
    if (clips.length === 0) return null;
    return (
      clips.find((c) => currentTime >= c.startSec && currentTime < c.startSec + c.durationSec) ||
      clips[clips.length - 1]
    );
  }, [clips, currentTime]);

  const inspectedClip = useMemo(
    () => clips.find((c) => c.id === selectedClipId) || activeClip,
    [clips, selectedClipId, activeClip],
  );

  const inspectedClipProgress = useMemo(() => {
    if (!inspectedClip || inspectedClip.durationSec <= 0) return 0;
    return Math.max(
      0,
      Math.min(1, (currentTime - inspectedClip.startSec) / inspectedClip.durationSec),
    );
  }, [inspectedClip, currentTime]);

  const activeAudioClip = useMemo(() => {
    if (audioClips.length === 0) return null;
    return (
      audioClips.find((a) => currentTime >= a.startSec && currentTime < a.startSec + a.durationSec) ||
      null
    );
  }, [audioClips, currentTime]);

  const activeSubtitle = useMemo(
    () => subtitles.find((s) => currentTime >= s.startSec && currentTime < s.endSec) || null,
    [subtitles, currentTime],
  );

  const filteredLibrary = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return library.filter((item) => {
      if (mediaFilter === 'fav' && !item.favorite) return false;
      if (mediaFilter !== 'all' && mediaFilter !== 'fav' && item.kind !== mediaFilter) return false;
      if (!q) return true;
      return item.label.toLowerCase().includes(q) || item.fileName.toLowerCase().includes(q);
    });
  }, [library, searchQuery, mediaFilter]);

  // History
  const pushHistory = useCallback(() => {
    setPast((prev) => [
      ...prev.slice(-24),
      {
        clips: [...clips],
        subtitles: [...subtitles],
        audioClips: [...audioClips],
        markers: [...markers],
        overlays: [...overlays],
      },
    ]);
    setFuture([]);
  }, [clips, subtitles, audioClips, markers, overlays]);

  const handleUndo = useCallback(() => {
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    setPast((prev) => prev.slice(0, -1));
    setFuture((prev) => [{ clips, subtitles, audioClips, markers, overlays }, ...prev]);
    setClips(previous.clips);
    setSubtitles(previous.subtitles);
    setAudioClips(previous.audioClips);
    if (previous.markers) setMarkers(previous.markers);
    if (previous.overlays) setOverlays(previous.overlays);
    showNotice('Son işlem geri alındı');
  }, [past, clips, subtitles, audioClips, markers, overlays, showNotice]);

  const handleRedo = useCallback(() => {
    if (future.length === 0) return;
    const next = future[0];
    setFuture((prev) => prev.slice(1));
    setPast((prev) => [...prev, { clips, subtitles, audioClips, markers, overlays }]);
    setClips(next.clips);
    setSubtitles(next.subtitles);
    setAudioClips(next.audioClips);
    if (next.markers) setMarkers(next.markers);
    if (next.overlays) setOverlays(next.overlays);
    showNotice('İşlem yinelendi');
  }, [future, clips, subtitles, audioClips, markers, overlays, showNotice]);

  // Preload images and video thumbnails
  useEffect(() => {
    let alive = true;
    clips.forEach((clip) => {
      const targetSrc = clip.kind === 'image' ? clip.src : clip.thumbnail;
      if (targetSrc && !imageCacheRef.current.has(targetSrc)) {
        loadImageElement(targetSrc)
          .then((img) => {
            if (alive) {
              imageCacheRef.current.set(targetSrc, img);
              setImageCacheTick((t) => t + 1);
            }
          })
          .catch(() => {});
      }
    });
    return () => {
      alive = false;
    };
  }, [clips]);

  // Redraw once web fonts load
  useEffect(() => {
    let alive = true;
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready
        .then(() => {
          if (alive) setImageCacheTick((t) => t + 1);
        })
        .catch(() => {});
    }
    return () => {
      alive = false;
    };
  }, []);

  // Core Canvas Frame Renderer (10 transitions + 13 live effects + Chroma Key + Before/After)
  const renderCurrentFrame = useCallback(
    (timeToDraw: number, forceSubtitles?: boolean, forceWatermark?: boolean) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const res = isExportingRef.current ? exportResRef.current : '720p';
      const { width, height } = getCanvasDimensions(aspect, res);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }

      if (!v1Visible || clips.length === 0) {
        ctx.fillStyle = '#07080B';
        ctx.fillRect(0, 0, width, height);
        ctx.fillStyle = 'rgba(212,212,216,0.5)';
        ctx.font = '500 22px "DM Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          clips.length === 0 ? 'Başlamak için video veya görsel ekleyin' : 'V1 kanalı gizlendi',
          width / 2,
          height / 2,
        );
        return;
      }

      let clipIndex = clips.findIndex(
        (c) => timeToDraw >= c.startSec && timeToDraw < c.startSec + c.durationSec,
      );
      if (clipIndex === -1) clipIndex = clips.length - 1;
      const clip = clips[clipIndex];
      const prevClip = clipIndex > 0 ? clips[clipIndex - 1] : null;

      const resolveSource = (
        target: EditorClip,
        isCurrent: boolean,
      ): HTMLVideoElement | HTMLImageElement | null => {
        if (target.kind === 'video') {
          if (isCurrent) {
            const video = videoRef.current;
            if (video && video.readyState >= 2) return video;
          }
          if (target.thumbnail) return imageCacheRef.current.get(target.thumbnail) || null;
          return null;
        }
        return imageCacheRef.current.get(target.src) || null;
      };

      const currSource = resolveSource(clip, true);
      const trans: TransitionType = clip.transitionIn || 'cut';
      const transDur = clip.transitionDuration ?? 0.6;
      const elapsed = timeToDraw - clip.startSec;
      const clipProgressNorm =
        clip.durationSec > 0 ? Math.max(0, Math.min(1, elapsed / clip.durationSec)) : 0;

      const kf = evaluateKeyframes(clip.keyframes, clipProgressNorm, {
        scale,
        opacity: clip.opacity ?? 1,
        rotation: clip.rotation ?? 0,
        offsetX: clip.offsetX ?? 0,
        offsetY: clip.offsetY ?? 0,
      });

      const baseOpts = {
        effects: activeEffects,
        timeSec: timeToDraw,
        rotationDeg: kf.rotation,
        flipX: clip.flipX ?? false,
        flipY: clip.flipY ?? false,
        offsetXFrac: kf.offsetX,
        offsetYFrac: kf.offsetY,
        blendMode: clip.blendMode ?? 'source-over',
        mask: clip.mask,
        crop: clip.crop,
        chromaKey,
      };
      const effectiveScale = kf.scale;

      // Optional checkerboard behind chroma key or mask so transparency reads clearly
      if (chromaKey.enabled || (clip.mask && clip.mask.shape !== 'none')) {
        ctx.fillStyle = '#181a20';
        ctx.fillRect(0, 0, width, height);
        const sq = 24;
        ctx.fillStyle = '#252932';
        for (let y = 0; y < height; y += sq) {
          for (let x = 0; x < width; x += sq) {
            if (((x / sq) + (y / sq)) % 2 === 0) ctx.fillRect(x, y, sq, sq);
          }
        }
      }

      if (prevClip && trans !== 'cut' && elapsed >= 0 && elapsed < transDur && currSource) {
        const raw = Math.max(0, Math.min(1, elapsed / transDur));
        const p = raw * raw * (3 - 2 * raw);
        const prevSource = resolveSource(prevClip, false);

        if (!chromaKey.enabled) {
          ctx.fillStyle = trans === 'dip-white' ? '#ffffff' : '#050608';
          ctx.fillRect(0, 0, width, height);
        }

        if (trans === 'fade') {
          if (prevSource)
            drawMediaFrame(ctx, prevSource, width, height, grade, effectiveScale, fitMode, {
              ...baseOpts,
              alpha: 1,
            });
          drawMediaFrame(ctx, currSource, width, height, grade, effectiveScale, fitMode, {
            ...baseOpts,
            alpha: p,
          });
        } else if (trans === 'dip-black' || trans === 'dip-white') {
          if (p < 0.5) {
            if (prevSource)
              drawMediaFrame(ctx, prevSource, width, height, grade, effectiveScale, fitMode, {
                ...baseOpts,
                alpha: 1 - p * 2,
              });
          } else {
            drawMediaFrame(ctx, currSource, width, height, grade, effectiveScale, fitMode, {
              ...baseOpts,
              alpha: (p - 0.5) * 2,
            });
          }
        } else if (trans === 'slide') {
          if (prevSource)
            drawMediaFrame(ctx, prevSource, width, height, grade, effectiveScale, fitMode, {
              ...baseOpts,
              offsetXFrac: kf.offsetX - p,
            });
          drawMediaFrame(ctx, currSource, width, height, grade, effectiveScale, fitMode, {
            ...baseOpts,
            offsetXFrac: kf.offsetX + (1 - p),
          });
        } else if (trans === 'push') {
          if (prevSource)
            drawMediaFrame(ctx, prevSource, width, height, grade, effectiveScale, fitMode, {
              ...baseOpts,
              offsetYFrac: kf.offsetY - p,
            });
          drawMediaFrame(ctx, currSource, width, height, grade, effectiveScale, fitMode, {
            ...baseOpts,
            offsetYFrac: kf.offsetY + (1 - p),
          });
        } else if (trans === 'wipe') {
          if (prevSource)
            drawMediaFrame(ctx, prevSource, width, height, grade, effectiveScale, fitMode, baseOpts);
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, 0, width * p, height);
          ctx.clip();
          drawMediaFrame(ctx, currSource, width, height, grade, effectiveScale, fitMode, baseOpts);
          ctx.restore();
        } else if (trans === 'circle') {
          if (prevSource)
            drawMediaFrame(ctx, prevSource, width, height, grade, effectiveScale, fitMode, baseOpts);
          ctx.save();
          ctx.beginPath();
          ctx.arc(width / 2, height / 2, Math.hypot(width, height) * 0.6 * p, 0, Math.PI * 2);
          ctx.clip();
          drawMediaFrame(ctx, currSource, width, height, grade, effectiveScale, fitMode, baseOpts);
          ctx.restore();
        } else if (trans === 'split') {
          if (prevSource)
            drawMediaFrame(ctx, prevSource, width, height, grade, effectiveScale, fitMode, baseOpts);
          const half = (width / 2) * p;
          ctx.save();
          ctx.beginPath();
          ctx.rect(width / 2 - half, 0, half * 2, height);
          ctx.clip();
          drawMediaFrame(ctx, currSource, width, height, grade, effectiveScale, fitMode, baseOpts);
          ctx.restore();
        } else if (trans === 'zoom') {
          if (prevSource)
            drawMediaFrame(ctx, prevSource, width, height, grade, effectiveScale, fitMode, {
              ...baseOpts,
              extraScale: 1 + p * 0.45,
              alpha: 1 - p,
            });
          drawMediaFrame(ctx, currSource, width, height, grade, effectiveScale, fitMode, {
            ...baseOpts,
            extraScale: 1.4 - p * 0.4,
            alpha: p,
          });
        } else if (trans === 'blur') {
          if (prevSource)
            drawMediaFrame(ctx, prevSource, width, height, grade, effectiveScale, fitMode, {
              ...baseOpts,
              extraBlurPx: p * 18,
              alpha: 1 - p,
            });
          drawMediaFrame(ctx, currSource, width, height, grade, effectiveScale, fitMode, {
            ...baseOpts,
            extraBlurPx: (1 - p) * 18,
            alpha: p,
          });
        } else if (trans === 'flash') {
          drawMediaFrame(ctx, currSource, width, height, grade, effectiveScale, fitMode, {
            ...baseOpts,
            alpha: p,
          });
          ctx.save();
          ctx.fillStyle = `rgba(255,255,255,${((1 - p) * 0.85).toFixed(2)})`;
          ctx.fillRect(0, 0, width, height);
          ctx.restore();
        } else if (trans === 'glitch') {
          const jitter = Math.sin(p * 42) * (1 - p) * 0.08;
          drawMediaFrame(ctx, currSource, width, height, grade, effectiveScale, fitMode, {
            ...baseOpts,
            offsetXFrac: kf.offsetX + jitter,
            extraScale: 1 + (1 - p) * 0.12,
            alpha: p,
          });
        } else if (trans === 'film-burn') {
          if (prevSource)
            drawMediaFrame(ctx, prevSource, width, height, grade, effectiveScale, fitMode, {
              ...baseOpts,
              alpha: 1 - p,
            });
          drawMediaFrame(ctx, currSource, width, height, grade, effectiveScale, fitMode, {
            ...baseOpts,
            alpha: p,
          });
          ctx.save();
          ctx.globalCompositeOperation = 'screen';
          ctx.fillStyle = `rgba(255, 130, 35, ${(Math.sin(p * Math.PI) * 0.72).toFixed(2)})`;
          ctx.fillRect(0, 0, width, height);
          ctx.restore();
        } else if (trans === 'rotate-3d') {
          const flipScale = Math.abs(Math.cos((1 - p) * Math.PI));
          if (p < 0.5 && prevSource) {
            drawMediaFrame(ctx, prevSource, width, height, grade, effectiveScale, fitMode, {
              ...baseOpts,
              scaleX: Math.max(0.06, flipScale),
            });
          } else {
            drawMediaFrame(ctx, currSource, width, height, grade, effectiveScale, fitMode, {
              ...baseOpts,
              scaleX: Math.max(0.06, flipScale),
            });
          }
        } else if (trans === 'spin') {
          drawMediaFrame(ctx, currSource, width, height, grade, effectiveScale, fitMode, {
            ...baseOpts,
            rotationDeg: kf.rotation + (1 - p) * 180,
            extraScale: 0.65 + p * 0.35,
            alpha: p,
          });
        }
      } else if (currSource) {
        drawMediaFrame(ctx, currSource, width, height, grade, effectiveScale, fitMode, {
          ...baseOpts,
          alpha: kf.opacity,
        });
      } else {
        ctx.fillStyle = '#090A0D';
        ctx.fillRect(0, 0, width, height);
      }

      // Live Post Effects Overlay
      drawPostEffectsOverlay(ctx, width, height, grade, activeEffects, timeToDraw);

      // Graphic / Sticker / Lower-Third Overlays (baked into export!)
      if (overlays.length > 0) {
        drawOverlays(ctx, overlays, timeToDraw, width, height);
      }

      // Zebra / False Color exposure scopes (preview-only)
      if (scopeMode !== 'none' && !isExportingRef.current) {
        drawScopeOverlay(ctx, canvas, scopeMode);
      }

      // Before / After split comparison (non-exported)
      if (compareEnabled && !isExportingRef.current && currSource) {
        const splitX = Math.round((compareSplit / 100) * width);
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, splitX, height);
        ctx.clip();
        drawMediaFrame(
          ctx,
          currSource,
          width,
          height,
          { ...DEFAULT_GRADE, exposure: 100, brightness: 100, contrast: 100, saturation: 100, warmth: 0, vignette: 0, blur: 0 },
          scale,
          fitMode,
          { rotationDeg: clip.rotation ?? 0, flipX: clip.flipX ?? false, flipY: clip.flipY ?? false },
        );
        ctx.restore();

        ctx.save();
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(splitX, 0);
        ctx.lineTo(splitX, height);
        ctx.stroke();
        ctx.fillStyle = 'rgba(0,0,0,0.65)';
        ctx.fillRect(10, 10, 62, 22);
        ctx.fillRect(width - 72, 10, 62, 22);
        ctx.font = '600 11px "DM Sans", sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Öncesi', 41, 21);
        ctx.fillText('Sonrası', width - 41, 21);
        ctx.restore();
      }

      // Live Subtitles with animations & styling
      const drawSubs =
        forceSubtitles !== undefined ? forceSubtitles : captionsEnabled && t1Visible;
      if (drawSubs) {
        const sub = subtitles.find((s) => timeToDraw >= s.startSec && timeToDraw < s.endSec);
        if (sub?.text.trim()) {
          drawSubtitleOverlay(
            ctx,
            sub.text,
            width,
            height,
            captionStyle,
            aspect === '9:16' || aspect === '4:5',
            subStyle,
            Math.max(0, timeToDraw - sub.startSec),
          );
        }
      }

      // Watermark
      const drawWm = forceWatermark !== undefined ? forceWatermark : watermarkEnabled;
      if (drawWm) {
        drawWatermarkOverlay(ctx, brandName || 'Reelix Editor', width, height);
      }
    },
    [
      activeEffects,
      aspect,
      brandName,
      captionStyle,
      captionsEnabled,
      chromaKey,
      clips,
      compareEnabled,
      compareSplit,
      fitMode,
      grade,
      imageCacheTick,
      overlays,
      scale,
      scopeMode,
      subStyle,
      subtitles,
      t1Visible,
      v1Visible,
      watermarkEnabled,
    ],
  );

  // Sync hidden video element source, speed ramp rate & seek
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (!activeClip || activeClip.kind !== 'video') {
      video.pause();
      if (activeVideoSrcRef.current) {
        activeVideoSrcRef.current = '';
        video.removeAttribute('src');
        video.load();
      }
      return;
    }

    if (activeVideoSrcRef.current !== activeClip.src) {
      activeVideoSrcRef.current = activeClip.src;
      video.src = activeClip.src;
      video.load();
    }

    const prog =
      activeClip.durationSec > 0
        ? Math.max(0, Math.min(1, (currentTime - activeClip.startSec) / activeClip.durationSec))
        : 0;
    const effectiveSpeed =
      activeClip.speedCurve && activeClip.speedCurve.length >= 2
        ? evaluateSpeedCurve(activeClip.speedCurve, prog, activeClip.speed ?? 1)
        : activeClip.speed ?? 1;

    video.playbackRate = Math.max(0.2, Math.min(4, effectiveSpeed));
    video.muted = a1Muted || Boolean(activeClip.muted);
    video.volume = Math.min(1, Math.max(0, activeClip.volume * audioMixer.masterVolume));

    const targetSourceTime = Math.max(
      0,
      Math.min(
        activeClip.sourceDurationSec - 0.05,
        activeClip.sourceStartSec + (currentTime - activeClip.startSec) * (activeClip.speed ?? 1),
      ),
    );

    if (Math.abs(video.currentTime - targetSourceTime) > (isPlaying ? 0.38 : 0.05)) {
      try {
        video.currentTime = targetSourceTime;
      } catch {
        // ignore seek before metadata
      }
    }

    if (isPlaying) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, [activeClip, currentTime, isPlaying, a1Muted, audioMixer.masterVolume]);

  // Sync hidden audio element (A2 track)
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!activeAudioClip) {
      audio.pause();
      return;
    }

    if (activeAudioSrcRef.current !== activeAudioClip.src) {
      activeAudioSrcRef.current = activeAudioClip.src;
      audio.src = activeAudioClip.src;
      audio.load();
    }

    audio.muted = a2Muted;
    audio.volume = Math.min(1, Math.max(0, activeAudioClip.volume * audioMixer.masterVolume));

    const target = Math.max(0, currentTime - activeAudioClip.startSec);
    if (Math.abs(audio.currentTime - target) > (isPlaying ? 0.35 : 0.08)) {
      try {
        audio.currentTime = target;
      } catch {
        // ignore
      }
    }

    if (isPlaying) {
      audio.play().catch(() => {});
    } else {
      audio.pause();
    }
  }, [activeAudioClip, currentTime, isPlaying, a2Muted, audioMixer.masterVolume]);

  // Redraw when paused and state updates + update RGB Histogram & Waveform smoothly
  useEffect(() => {
    renderCurrentFrame(
      currentTime,
      isExporting ? exportIncludeSubsRef.current : undefined,
      isExporting ? exportIncludeWatermarkRef.current : undefined,
    );
    if (rightTab === 'color' && canvasRef.current && !isPlaying) {
      setHistogram(computeRgbHistogram(canvasRef.current));
      setWaveform(computeWaveformScope(canvasRef.current));
    }
  }, [currentTime, renderCurrentFrame, isExporting, rightTab, isPlaying]);

  // Live EQ / Pan Audio Filter Updates
  useEffect(() => {
    if (bassFilterRef.current) bassFilterRef.current.gain.value = audioMixer.bassBoost;
    if (trebleFilterRef.current) trebleFilterRef.current.gain.value = audioMixer.trebleBoost;
    if (pannerRef.current) pannerRef.current.pan.value = audioMixer.mono ? 0 : audioMixer.pan;
    if (audioDestRef.current) {
      audioDestRef.current.channelCount = audioMixer.mono ? 1 : 2;
    }
  }, [audioMixer.bassBoost, audioMixer.trebleBoost, audioMixer.pan, audioMixer.mono]);

  // Playback RAF Loop
  useEffect(() => {
    if (!isPlaying) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      lastFrameTsRef.current = 0;
      return;
    }

    lastFrameTsRef.current = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastFrameTsRef.current) / 1000);
      lastFrameTsRef.current = now;

      let nextTime = timeRef.current + dt;
      if (totalDuration > 0 && nextTime >= totalDuration) {
        if (isExportingRef.current) {
          setCurrentTime(totalDuration);
          renderCurrentFrame(
            totalDuration,
            exportIncludeSubsRef.current,
            exportIncludeWatermarkRef.current,
          );
          if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
            mediaRecorderRef.current.stop();
          }
          setIsPlaying(false);
          return;
        }
        nextTime = 0;
      }

      if (isExportingRef.current && totalDuration > 0) {
        setExportProgress((nextTime / totalDuration) * 100);
      }

      timeRef.current = nextTime;
      setCurrentTime(nextTime);
      renderCurrentFrame(
        nextTime,
        isExportingRef.current ? exportIncludeSubsRef.current : undefined,
        isExportingRef.current ? exportIncludeWatermarkRef.current : undefined,
      );

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isPlaying, totalDuration, renderCurrentFrame]);

  // Auto-save snapshot to project hub history every 30s
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (clips.length === 0) return;
      setSavedProjects((prev) => {
        const idx = prev.findIndex((p) => p.title === projectTitle);
        const summary: SavedProjectSummary = {
          id: idx >= 0 ? prev[idx].id : `proj-${Date.now()}`,
          title: projectTitle || 'Yeni Kurgu Projesi',
          aspect,
          clipCount: clips.length,
          durationSec: totalDuration,
          updatedAt: new Date().toISOString(),
        };
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = summary;
          return copy;
        }
        return [summary, ...prev].slice(0, 12);
      });
      try {
        localStorage.setItem(
          'reelix_recovery_v1',
          JSON.stringify({
            projectTitle,
            aspect,
            grade,
            activeEffects,
            subtitles,
            markers,
            overlays,
            clips: clips.filter((c) => !c.src.startsWith('blob:')),
            savedAt: new Date().toISOString(),
          }),
        );
        setHasRecovery(true);
      } catch {
        // ignore quota limits
      }
    }, 30000);
    return () => window.clearInterval(timer);
  }, [aspect, clips, projectTitle, totalDuration, grade, activeEffects, subtitles, markers, overlays]);

  // File Import
  const handleFilesSelected = useCallback(
    async (fileList: FileList | File[]) => {
      const files = Array.from(fileList);
      if (files.length === 0) return;

      setIsImporting(true);
      try {
        const addedItems: MediaLibraryItem[] = [];
        const newVideoClips: EditorClip[] = [];
        const newAudioClips: AudioTrackClip[] = [];

        for (const file of files) {
          if (
            !file.type.startsWith('video/') &&
            !file.type.startsWith('image/') &&
            !file.type.startsWith('audio/')
          ) {
            continue;
          }
          const item = await importMediaFile(file);
          item.fileSizeBytes = file.size;
          addedItems.push(item);

          if (item.kind === 'audio') {
            newAudioClips.push({
              id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              label: item.label,
              fileName: item.fileName,
              src: item.src,
              startSec: 0,
              durationSec: item.durationSec,
              sourceDurationSec: item.durationSec,
              volume: 1,
              peaks: item.peaks,
            });
          } else {
            newVideoClips.push({
              id: `clip-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              label: item.label,
              fileName: item.fileName,
              kind: item.kind,
              src: item.src,
              thumbnail: item.thumbnail,
              startSec: 0,
              durationSec: item.durationSec,
              sourceStartSec: 0,
              sourceDurationSec: item.durationSec,
              width: item.width,
              height: item.height,
              fps: item.fps,
              codec: item.codec,
              color: item.kind === 'video' ? '#2F5D7C' : '#6A5B4D',
              volume: 1,
              speed: 1,
              transitionIn: 'fade',
              transitionDuration: 0.6,
            });
          }
        }

        if (addedItems.length === 0) {
          showNotice('Desteklenen bir video, ses veya görsel dosyası seçin.');
          return;
        }

        pushHistory();
        setLibrary((prev) => [...addedItems, ...prev]);

        if (newVideoClips.length > 0) {
          setClips((prev) => {
            const cleaned = prev.every((c) => c.isDemo) ? [] : prev;
            const merged = repackClips([...cleaned, ...newVideoClips]);
            setSelectedClipId(newVideoClips[0].id);
            setCurrentTime(cleaned.length === 0 ? 0 : merged[cleaned.length].startSec);
            return merged;
          });
        }

        if (newAudioClips.length > 0) {
          setAudioClips((prev) => [...prev, ...newAudioClips]);
        }

        setLeftTab('media');
        showNotice(`${addedItems.length} dosya projeye eklendi`);
      } catch (err) {
        showNotice(err instanceof Error ? err.message : 'Dosya yüklenemedi.');
      } finally {
        setIsImporting(false);
      }
    },
    [pushHistory, showNotice],
  );

  // Add library item
  const handleAddLibraryItemToTimeline = (item: MediaLibraryItem) => {
    pushHistory();
    if (item.kind === 'audio') {
      setAudioClips((prev) => [
        ...prev,
        {
          id: `aud-${Date.now()}`,
          label: item.label,
          fileName: item.fileName,
          src: item.src,
          startSec: 0,
          durationSec: item.durationSec,
          sourceDurationSec: item.durationSec,
          volume: 1,
          peaks: item.peaks,
        },
      ]);
      showNotice(`"${item.label}" müzik kanalına eklendi`);
      return;
    }

    const newClip: EditorClip = {
      id: `clip-${Date.now()}`,
      label: item.label,
      fileName: item.fileName,
      kind: item.kind,
      src: item.src,
      thumbnail: item.thumbnail,
      startSec: totalDuration,
      durationSec: item.durationSec,
      sourceStartSec: 0,
      sourceDurationSec: item.durationSec,
      width: item.width,
      height: item.height,
      fps: item.fps,
      codec: item.codec,
      color: item.kind === 'video' ? '#2F5D7C' : '#6A5B4D',
      volume: 1,
      speed: 1,
      transitionIn: 'fade',
      transitionDuration: 0.6,
      isDemo: item.isDemo,
    };
    setClips((prev) => repackClips([...prev, newClip]));
    setSelectedClipId(newClip.id);
    showNotice(`"${item.label}" zaman çizelgesine eklendi`);
  };

  // Split, Duplicate, Freeze Frame, Marker, Delete, Move
  const handleSplitAtPlayhead = useCallback(() => {
    if (v1Locked || clips.length === 0) return;
    const target = clips.find(
      (c) => currentTime > c.startSec + 0.5 && currentTime < c.startSec + c.durationSec - 0.5,
    );
    if (!target) {
      showNotice('Bölmek için imleci bir klibin içine getirin');
      return;
    }
    pushHistory();
    const offset = +(currentTime - target.startSec).toFixed(2);
    const speed = target.speed ?? 1;
    const left: EditorClip = { ...target, durationSec: offset };
    const right: EditorClip = {
      ...target,
      id: `${target.id}-s-${Date.now()}`,
      label: `${target.label} (2)`,
      startSec: +currentTime.toFixed(2),
      durationSec: +(target.durationSec - offset).toFixed(2),
      sourceStartSec: +(target.sourceStartSec + offset * speed).toFixed(2),
    };
    setClips((prev) =>
      repackClips(prev.flatMap((c) => (c.id === target.id ? [left, right] : [c]))),
    );
    setSelectedClipId(right.id);
    showNotice('Klip ikiye bölündü');
  }, [clips, currentTime, pushHistory, showNotice, v1Locked]);

  const handleDuplicateSelectedClip = useCallback(() => {
    if (v1Locked || !selectedClipId) return;
    const idx = clips.findIndex((c) => c.id === selectedClipId);
    if (idx === -1) return;
    pushHistory();
    const copy: EditorClip = {
      ...clips[idx],
      id: `clip-dup-${Date.now()}`,
      label: `${clips[idx].label} (Kopya)`,
    };
    const next = [...clips];
    next.splice(idx + 1, 0, copy);
    setClips(repackClips(next));
    setSelectedClipId(copy.id);
    showNotice('Klip çoğaltıldı');
  }, [clips, pushHistory, selectedClipId, showNotice, v1Locked]);

  const handleFreezeFrame = useCallback(() => {
    if (v1Locked || !canvasRef.current || clips.length === 0) return;
    renderCurrentFrame(currentTime, false, false);
    const dataUrl = canvasRef.current.toDataURL('image/png');
    const idx = clips.findIndex(
      (c) => currentTime >= c.startSec && currentTime < c.startSec + c.durationSec,
    );
    const insertAt = idx >= 0 ? idx + 1 : clips.length;
    const { width, height } = getCanvasDimensions(aspect, '720p');
    const frozenClip: EditorClip = {
      id: `freeze-${Date.now()}`,
      label: 'Dondurulmuş Kare',
      fileName: `freeze_${formatShortTime(currentTime).replace(':', '-')}.png`,
      kind: 'image',
      src: dataUrl,
      thumbnail: dataUrl,
      startSec: currentTime,
      durationSec: 2.5,
      sourceStartSec: 0,
      sourceDurationSec: 2.5,
      width,
      height,
      fps: 'Sabit',
      codec: 'PNG',
      color: '#475569',
      volume: 0,
      isFreezeFrame: true,
      transitionIn: 'cut',
    };
    pushHistory();
    const next = [...clips];
    next.splice(insertAt, 0, frozenClip);
    setClips(repackClips(next));
    setSelectedClipId(frozenClip.id);
    showNotice('Mevcut kare 2.5 sn olarak donduruldu');
  }, [aspect, clips, currentTime, pushHistory, renderCurrentFrame, showNotice, v1Locked]);

  const handleAddMarker = useCallback(() => {
    const newMarker: TimelineMarker = {
      id: `mk-${Date.now()}`,
      timeSec: +currentTime.toFixed(2),
      label: `İşaret ${markers.length + 1}`,
      color: '#f59e0b',
    };
    pushHistory();
    setMarkers((prev) => [...prev, newMarker].sort((a, b) => a.timeSec - b.timeSec));
    showNotice(`${formatShortTime(currentTime)} noktasına işaret eklendi`);
  }, [currentTime, markers.length, pushHistory, showNotice]);

  const handleDeleteSelectedClip = useCallback(() => {
    if (v1Locked || !selectedClipId) return;
    const idx = clips.findIndex((c) => c.id === selectedClipId);
    if (idx === -1) return;
    pushHistory();
    const next = repackClips(clips.filter((c) => c.id !== selectedClipId));
    setClips(next);
    const fallback = next[Math.min(idx, next.length - 1)];
    setSelectedClipId(fallback ? fallback.id : '');
    if (currentTime > next.reduce((a, b) => a + b.durationSec, 0)) setCurrentTime(0);
    showNotice('Klip silindi');
  }, [clips, currentTime, pushHistory, selectedClipId, showNotice, v1Locked]);

  const handleMoveClip = (direction: -1 | 1) => {
    if (v1Locked || !selectedClipId) return;
    const idx = clips.findIndex((c) => c.id === selectedClipId);
    const swapIdx = idx + direction;
    if (idx === -1 || swapIdx < 0 || swapIdx >= clips.length) return;
    pushHistory();
    const copy = [...clips];
    [copy[idx], copy[swapIdx]] = [copy[swapIdx], copy[idx]];
    setClips(repackClips(copy));
  };

  const handleUpdateClipProps = (clipId: string, patch: Partial<EditorClip>) => {
    if (v1Locked) return;
    pushHistory();
    setClips((prev) =>
      repackClips(
        prev.map((c) => {
          if (c.id !== clipId) return c;
          const next = { ...c, ...patch };
          if (patch.speed !== undefined && c.kind === 'video') {
            const safeSpeed = Math.max(0.25, Math.min(4, patch.speed));
            next.speed = safeSpeed;
            next.durationSec = Math.max(
              0.4,
              +((c.sourceDurationSec - c.sourceStartSec) / safeSpeed).toFixed(2),
            );
          }
          return next;
        }),
      ),
    );
  };

  const handleUpdateSpeedCurve = (points: SpeedCurvePoint[], preset: SpeedPresetId) => {
    if (!inspectedClip || v1Locked) return;
    pushHistory();
    setClips((prev) =>
      prev.map((c) =>
        c.id === inspectedClip.id
          ? {
              ...c,
              speedCurve: points.length >= 2 ? points : undefined,
              speedPreset: preset,
            }
          : c,
      ),
    );
  };

  // Effects Toggle & Intensity
  const handleToggleEffect = (type: VideoEffectType) => {
    setActiveEffects((prev) => {
      const exists = prev.find((e) => e.type === type);
      if (exists) {
        return prev.map((e) => (e.type === type ? { ...e, enabled: !e.enabled } : e));
      }
      const meta = EFFECT_CATALOG.find((c) => c.type === type);
      return [...prev, { type, intensity: meta?.defaultIntensity ?? 50, enabled: true }];
    });
  };

  const handleUpdateEffectIntensity = (type: VideoEffectType, intensity: number) => {
    setActiveEffects((prev) =>
      prev.map((e) => (e.type === type ? { ...e, intensity } : e)),
    );
  };

  // Trim handle drag
  const handleStartTrim = (e: React.PointerEvent, clipId: string, edge: 'left' | 'right') => {
    e.stopPropagation();
    if (v1Locked || totalDuration <= 0 || !timelineTrackRef.current) return;
    const rect = timelineTrackRef.current.getBoundingClientRect();
    const startX = e.clientX;
    const target = clips.find((c) => c.id === clipId);
    if (!target) return;

    pushHistory();

    const onMove = (moveEvt: PointerEvent) => {
      const deltaSec = ((moveEvt.clientX - startX) / rect.width) * totalDuration;
      setClips((prev) =>
        repackClips(
          prev.map((c) => {
            if (c.id !== clipId) return c;
            const spd = c.speed ?? 1;
            if (edge === 'right') {
              const maxDur =
                c.kind === 'video' ? (c.sourceDurationSec - c.sourceStartSec) / spd : 30;
              return { ...c, durationSec: +Math.max(0.6, Math.min(maxDur, target.durationSec + deltaSec)).toFixed(2) };
            }
            const maxShift = target.durationSec - 0.6;
            const clampedShift = Math.max(
              c.kind === 'video' ? -target.sourceStartSec / spd : -5,
              Math.min(maxShift, deltaSec),
            );
            return {
              ...c,
              sourceStartSec:
                c.kind === 'video'
                  ? +Math.max(0, target.sourceStartSec + clampedShift * spd).toFixed(2)
                  : c.sourceStartSec,
              durationSec: +(target.durationSec - clampedShift).toFixed(2),
            };
          }),
        ),
      );
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // Subtitles CRUD + Real SRT Import
  const handleAddSubtitle = () => {
    pushHistory();
    const start = +currentTime.toFixed(1);
    const end = +Math.min(Math.max(start + 4, start + 1), Math.max(totalDuration, start + 4)).toFixed(1);
    setSubtitles((prev) =>
      [...prev, { id: `sub-${Date.now()}`, startSec: start, endSec: end, speaker: 'Altyazı', text: 'Yeni altyazı metnini buraya yazın' }].sort(
        (a, b) => a.startSec - b.startSec,
      ),
    );
    setCaptionsEnabled(true);
    setRightTab('caption');
  };

  const handleUpdateSubtitle = (id: string, patch: Partial<SubtitleSegment>) => {
    setSubtitles((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const handleDeleteSubtitle = (id: string) => {
    pushHistory();
    setSubtitles((prev) => prev.filter((s) => s.id !== id));
  };

  const handleImportSrt = async (file: File) => {
    try {
      const raw = await file.text();
      const parsed = parseSrtContent(raw);
      if (parsed.length === 0) {
        showNotice('Geçerli SRT altyazı bulunamadı.');
        return;
      }
      pushHistory();
      setSubtitles(parsed);
      setCaptionsEnabled(true);
      showNotice(`${parsed.length} altyazı satırı içe aktarıldı`);
    } catch {
      showNotice('SRT dosyası okunamadı.');
    }
  };

  // Real Web Speech API Dictation -> Live Subtitle
  const handleToggleDictate = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        continuous: boolean;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        continuous: boolean;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
    };
    const SR = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SR) {
      showNotice('Tarayıcınız konuşmadan altyazı algılamayı desteklemiyor.');
      return;
    }
    if (isDictating) {
      recognitionRef.current?.stop();
      setIsDictating(false);
      return;
    }
    try {
      const rec = new SR();
      rec.lang = lang === 'tr' ? 'tr-TR' : 'en-US';
      rec.continuous = false;
      rec.interimResults = false;
      rec.onresult = (evt) => {
        const text = evt.results?.[0]?.[0]?.transcript?.trim();
        if (text) {
          pushHistory();
          const start = +currentTime.toFixed(1);
          setSubtitles((prev) =>
            [...prev, { id: `sub-${Date.now()}`, startSec: start, endSec: +(start + 3.5).toFixed(1), speaker: 'Konuşma', text }].sort(
              (a, b) => a.startSec - b.startSec,
            ),
          );
          setCaptionsEnabled(true);
          showNotice('Konuşma altyazıya dönüştürüldü');
        }
      };
      rec.onerror = () => {
        setIsDictating(false);
        showNotice('Mikrofon / konuşma algılama başarısız.');
      };
      rec.onend = () => setIsDictating(false);
      recognitionRef.current = rec;
      rec.start();
      setIsDictating(true);
      showNotice('Dinleniyor... konuşmanız altyazı olarak eklenecek');
    } catch {
      showNotice('Konuşma algılama başlatılamadı.');
    }
  };

  // Clip Copy / Paste
  const handleCopyClip = useCallback(() => {
    const target = clips.find((c) => c.id === selectedClipId);
    if (!target) return;
    setCopiedClip({ ...target });
    showNotice(`"${target.label}" kopyalandı`);
  }, [clips, selectedClipId, showNotice]);

  const handlePasteClip = useCallback(() => {
    if (v1Locked || !copiedClip) return;
    pushHistory();
    const pasted: EditorClip = {
      ...copiedClip,
      id: `clip-paste-${Date.now()}`,
      label: `${copiedClip.label} (Kopya)`,
    };
    setClips((prev) => repackClips([...prev, pasted]));
    setSelectedClipId(pasted.id);
    showNotice('Klip zaman çizelgesine yapıştırıldı');
  }, [copiedClip, pushHistory, showNotice, v1Locked]);

  // Overlay CRUD
  const handleAddOverlay = (item: Omit<OverlayItem, 'id' | 'startSec' | 'endSec'>) => {
    pushHistory();
    const start = +currentTime.toFixed(1);
    const end = +Math.min(Math.max(totalDuration, start + 4), start + 4).toFixed(1);
    const created: OverlayItem = {
      ...item,
      id: `ov-${Date.now()}`,
      startSec: start,
      endSec: end,
    };
    setOverlays((prev) => [...prev, created]);
    setSelectedOverlayId(created.id);
    showNotice(`"${item.label}" sahneye eklendi`);
  };

  const handleUpdateOverlay = (id: string, patch: Partial<OverlayItem>) => {
    setOverlays((prev) => prev.map((o) => (o.id === id ? { ...o, ...patch } : o)));
  };

  const handleDeleteOverlay = (id: string) => {
    pushHistory();
    setOverlays((prev) => prev.filter((o) => o.id !== id));
    if (selectedOverlayId === id) setSelectedOverlayId('');
  };

  // Keyframe Add / Delete
  const handleAddKeyframe = (clip: EditorClip, easing: KeyframeEasing = 'ease-in-out') => {
    const tNorm =
      clip.durationSec > 0
        ? Math.max(0, Math.min(1, (currentTime - clip.startSec) / clip.durationSec))
        : 0;
    const kf: KeyframePoint = {
      id: `kf-${Date.now()}`,
      timeNorm: +tNorm.toFixed(2),
      scale,
      opacity: clip.opacity ?? 1,
      rotation: clip.rotation ?? 0,
      offsetX: clip.offsetX ?? 0,
      offsetY: clip.offsetY ?? 0,
      easing,
    };
    const nextList = [...(clip.keyframes || []).filter((p) => Math.abs(p.timeNorm - kf.timeNorm) > 0.03), kf].sort(
      (a, b) => a.timeNorm - b.timeNorm,
    );
    handleUpdateClipProps(clip.id, { keyframes: nextList });
    showNotice(`Keyframe eklendi (${Math.round(tNorm * 100)}%)`);
  };

  const handleDeleteKeyframe = (clip: EditorClip, kfId: string) => {
    handleUpdateClipProps(clip.id, {
      keyframes: (clip.keyframes || []).filter((k) => k.id !== kfId),
    });
  };

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || exportOpen || projectHubOpen || thumbnailOpen) return;

      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if (e.key.toLowerCase() === 's' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        handleSplitAtPlayhead();
      } else if (e.key.toLowerCase() === 'm' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        handleAddMarker();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        handleCopyClip();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        handlePasteClip();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        handleDeleteSelectedClip();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setCurrentTime((t) => Math.max(0, +(t - (e.shiftKey ? 1 / 30 : 1)).toFixed(2)));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setCurrentTime((t) => Math.min(totalDuration, +(t + (e.shiftKey ? 1 / 30 : 1)).toFixed(2)));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    exportOpen,
    projectHubOpen,
    thumbnailOpen,
    handleAddMarker,
    handleCopyClip,
    handlePasteClip,
    handleDeleteSelectedClip,
    handleRedo,
    handleSplitAtPlayhead,
    handleUndo,
    totalDuration,
  ]);

  // Save / Load Project (.reelix.json)
  const handleSaveProject = () => {
    const payload = {
      version: 2,
      savedAt: new Date().toISOString(),
      brandName,
      projectTitle,
      aspect,
      captionStyle,
      subStyle,
      grade,
      activeEffects,
      chromaKey,
      scale,
      fitMode,
      watermarkEnabled,
      clips,
      subtitles,
      overlays,
      markers,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const safeName = (projectTitle || 'proje')
      .replace(/[^\w\u00C0-\u024F-]+/g, '_')
      .toLowerCase();
    downloadBlob(blob, `${safeName}.reelix.json`);
    showNotice('Proje .reelix.json olarak kaydedildi');
  };

  const handleLoadProject = async (file: File) => {
    try {
      const data = JSON.parse(await file.text());
      if (!data || !Array.isArray(data.clips)) {
        showNotice('Geçersiz proje dosyası.');
        return;
      }
      pushHistory();
      if (typeof data.brandName === 'string' && data.brandName.trim()) onBrandNameChange(data.brandName);
      if (typeof data.projectTitle === 'string') setProjectTitle(data.projectTitle);
      if (data.aspect === '16:9' || data.aspect === '9:16' || data.aspect === '4:5' || data.aspect === '1:1') {
        setAspect(data.aspect);
      }
      if (data.captionStyle) setCaptionStyle(data.captionStyle);
      if (data.subStyle) setSubStyle({ ...DEFAULT_SUBTITLE_STYLE, ...data.subStyle });
      if (data.grade) setGrade({ ...DEFAULT_GRADE, ...data.grade });
      if (Array.isArray(data.activeEffects)) setActiveEffects(data.activeEffects);
      if (data.chromaKey) setChromaKey({ ...DEFAULT_CHROMA_KEY, ...data.chromaKey });
      if (typeof data.scale === 'number') setScale(data.scale);
      if (data.fitMode === 'cover' || data.fitMode === 'contain') setFitMode(data.fitMode);
      if (typeof data.watermarkEnabled === 'boolean') setWatermarkEnabled(data.watermarkEnabled);
      if (Array.isArray(data.subtitles)) setSubtitles(data.subtitles);
      if (Array.isArray(data.overlays)) setOverlays(data.overlays);
      if (Array.isArray(data.markers)) setMarkers(data.markers);

      const loadedClips: EditorClip[] = data.clips;
      setClips(repackClips(loadedClips));
      setSelectedClipId(loadedClips[0]?.id || '');
      setCurrentTime(0);

      const hasBlob = loadedClips.some((c) => typeof c.src === 'string' && c.src.startsWith('blob:'));
      showNotice(
        hasBlob
          ? 'Proje açıldı — yerel video/görselleri yeniden içe aktarın'
          : `"${data.projectTitle || file.name}" yüklendi`,
      );
    } catch {
      showNotice('Proje dosyası okunamadı.');
    }
  };

  // Snapshot / SRT / Video Export
  const handleDownloadSnapshot = () => {
    renderCurrentFrame(currentTime);
    canvasRef.current?.toBlob((blob) => {
      if (!blob) return;
      const safeName = (projectTitle || 'kare').replace(/\s+/g, '_').toLowerCase();
      downloadBlob(blob, `${safeName}_${formatShortTime(currentTime).replace(':', '-')}.png`);
      showNotice('Kare PNG olarak indirildi');
    }, 'image/png');
  };

  const handleDownloadSrt = () => {
    if (subtitles.length === 0) {
      showNotice('İndirilecek altyazı bulunamadı');
      return;
    }
    const blob = new Blob([generateSrtContent(subtitles)], { type: 'text/plain;charset=utf-8' });
    const safeName = (projectTitle || 'altyazi').replace(/\s+/g, '_').toLowerCase();
    downloadBlob(blob, `${safeName}.srt`);
    showNotice('SRT altyazı dosyası indirildi');
  };

  const handleDownloadVtt = () => {
    if (subtitles.length === 0) {
      showNotice('İndirilecek altyazı bulunamadı');
      return;
    }
    const blob = new Blob([generateVttContent(subtitles)], { type: 'text/vtt;charset=utf-8' });
    const safeName = (projectTitle || 'altyazi').replace(/\s+/g, '_').toLowerCase();
    downloadBlob(blob, `${safeName}.vtt`);
    showNotice('VTT altyazı dosyası indirildi');
  };

  const handleDownloadEdl = () => {
    const blob = new Blob([generateEdlContent(projectTitle, clips, 30)], { type: 'text/plain;charset=utf-8' });
    const safeName = (projectTitle || 'proje').replace(/\s+/g, '_').toLowerCase();
    downloadBlob(blob, `${safeName}.edl`);
    showNotice('EDL zaman çizelgesi indirildi');
  };

  const handleDownloadXml = () => {
    const { width, height } = getCanvasDimensions(aspect, '1080p');
    const blob = new Blob([generateFcpxmlContent(projectTitle, clips, width, height, 30)], {
      type: 'application/xml;charset=utf-8',
    });
    const safeName = (projectTitle || 'proje').replace(/\s+/g, '_').toLowerCase();
    downloadBlob(blob, `${safeName}.fcpxml`);
    showNotice('FCPXML zaman çizelgesi indirildi');
  };

  const handleDownloadWav = () => {
    const blob = exportTimelineAudioWav(audioClips, totalDuration || 5);
    const safeName = (projectTitle || 'ses').replace(/\s+/g, '_').toLowerCase();
    downloadBlob(blob, `${safeName}.wav`);
    showNotice('WAV ses dosyası indirildi');
  };

  const handleRestoreRecovery = () => {
    try {
      const raw = localStorage.getItem('reelix_recovery_v1');
      if (!raw) return;
      const data = JSON.parse(raw);
      if (data.projectTitle) setProjectTitle(data.projectTitle);
      if (data.aspect) setAspect(data.aspect);
      if (data.grade) setGrade(data.grade);
      if (Array.isArray(data.activeEffects)) setActiveEffects(data.activeEffects);
      if (Array.isArray(data.subtitles)) setSubtitles(data.subtitles);
      if (Array.isArray(data.markers)) setMarkers(data.markers);
      if (Array.isArray(data.overlays)) setOverlays(data.overlays);
      if (Array.isArray(data.clips) && data.clips.length > 0) {
        setClips(repackClips(data.clips));
        setSelectedClipId(data.clips[0].id);
      }
      showNotice('Oturum kurtarma yedeği geri yüklendi');
    } catch {
      showNotice('Kurtarma yedeği okunamadı');
    }
  };

  useEffect(() => {
    if (!launchIntent) return;
    if (launchIntent.type === 'blank') {
      setProjectTitle('Yeni Video');
      setClips([]);
      setSubtitles([]);
      setAudioClips([]);
      setOverlays([]);
      setMarkers([]);
      setSelectedClipId('');
      setCurrentTime(0);
      setLeftTab('media');
      showNotice('Yeni boş video projesi hazır');
    } else if (launchIntent.type === 'thumbnail') {
      setThumbnailOpen(true);
    } else if (launchIntent.type === 'import-media') {
      setLeftTab('media');
      window.setTimeout(() => fileInputRef.current?.click(), 80);
    } else if (launchIntent.type === 'open-file') {
      window.setTimeout(() => projectFileInputRef.current?.click(), 80);
    } else if (launchIntent.type === 'restore-recovery') {
      handleRestoreRecovery();
    } else if (launchIntent.type === 'open-project') {
      setProjectTitle(launchIntent.title);
      setAspect(launchIntent.aspect);
      showNotice(`"${launchIntent.title}" açıldı`);
    } else if (launchIntent.type === 'template') {
      setProjectTitle(launchIntent.name);
      setAspect(launchIntent.aspect);
      const preset = LOOK_PRESETS.find((l) => l.id === launchIntent.gradeId);
      if (preset) setGrade(preset.grade);
      showNotice(`"${launchIntent.name}" şablonu uygulandı`);
    }
    onLaunchIntentHandled?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [launchIntent?.id]);

  const handleStartExport = (options: {
    bitrateMbps: number;
    fps: number;
    resolution: ExportResolution;
    includeSubtitles: boolean;
    includeWatermark: boolean;
  }) => {
    if (clips.length === 0 || totalDuration <= 0) {
      setExportError('Dışa aktarmak için zaman çizelgesinde en az bir klip olmalı.');
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas || typeof MediaRecorder === 'undefined') {
      setExportError('Tarayıcınız doğrudan video kaydını desteklemiyor.');
      return;
    }
    const mimeType = pickSupportedMimeType();
    if (!mimeType) {
      setExportError('Uygun video kodlayıcı bulunamadı.');
      return;
    }

    setExportError(null);
    setExportedUrl((old) => {
      if (old) URL.revokeObjectURL(old);
      return null;
    });
    exportCancelledRef.current = false;
    exportIncludeSubsRef.current = options.includeSubtitles;
    exportIncludeWatermarkRef.current = options.includeWatermark;
    exportResRef.current = options.resolution;
    exportFpsRef.current = options.fps;

    const { width, height } = getCanvasDimensions(aspect, options.resolution);
    canvas.width = width;
    canvas.height = height;

    const canvasStream = canvas.captureStream(options.fps);
    const combinedTracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];

    try {
      const hasAudio =
        (!a1Muted && clips.some((c) => c.kind === 'video')) ||
        (!a2Muted && audioClips.length > 0);
      if (hasAudio) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
          const ctx = audioCtxRef.current;
          if (ctx.state === 'suspended') ctx.resume().catch(() => {});
          if (!audioDestRef.current) audioDestRef.current = ctx.createMediaStreamDestination();
          if (!bassFilterRef.current) {
            const bass = ctx.createBiquadFilter();
            bass.type = 'lowshelf';
            bass.frequency.value = 180;
            bass.gain.value = audioMixer.bassBoost;
            bassFilterRef.current = bass;
          }
          if (!trebleFilterRef.current) {
            const treble = ctx.createBiquadFilter();
            treble.type = 'highshelf';
            treble.frequency.value = 3200;
            treble.gain.value = audioMixer.trebleBoost;
            trebleFilterRef.current = treble;
          }
          if (!pannerRef.current) {
            const pan = ctx.createStereoPanner();
            pan.pan.value = audioMixer.mono ? 0 : audioMixer.pan;
            pannerRef.current = pan;
            bassFilterRef.current.connect(trebleFilterRef.current);
            trebleFilterRef.current.connect(pan);
            pan.connect(audioDestRef.current);
            pan.connect(ctx.destination);
          }
          if (videoRef.current && !videoNodeConnectedRef.current) {
            const vSrc = ctx.createMediaElementSource(videoRef.current);
            vSrc.connect(bassFilterRef.current);
            videoNodeConnectedRef.current = true;
          }
          if (audioRef.current && !audioNodeConnectedRef.current) {
            const aSrc = ctx.createMediaElementSource(audioRef.current);
            aSrc.connect(bassFilterRef.current);
            audioNodeConnectedRef.current = true;
          }
          audioDestRef.current.channelCount = audioMixer.mono ? 1 : 2;
          audioDestRef.current.stream.getAudioTracks().forEach((t) => combinedTracks.push(t));
        }
      }
    } catch {
      // Fall back gracefully to video-only
    }

    const stream = new MediaStream(combinedTracks);
    const chunks: BlobPart[] = [];
    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: options.bitrateMbps * 1_000_000,
      });
    } catch {
      recorder = new MediaRecorder(stream);
    }

    mediaRecorderRef.current = recorder;
    recorder.ondataavailable = (evt) => {
      if (evt.data && evt.data.size > 0) chunks.push(evt.data);
    };
    recorder.onstop = () => {
      setIsExporting(false);
      isExportingRef.current = false;
      exportResRef.current = '720p';
      canvasStream.getTracks().forEach((t) => t.stop());
      if (exportCancelledRef.current) {
        setExportProgress(0);
        return;
      }
      const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';
      const safeName = `${(projectTitle || brandName || 'reelix_video')
        .replace(/[^\w\u00C0-\u024F-]+/g, '_')
        .toLowerCase()}.${ext}`;
      const blob = new Blob(chunks, { type: mimeType || 'video/webm' });
      const url = URL.createObjectURL(blob);
      setExportedFileName(safeName);
      setExportedUrl(url);
      setExportProgress(100);
      setRenderHistory((prev) => [
        {
          id: `ren-${Date.now()}`,
          fileName: safeName,
          resolution: options.resolution,
          fps: options.fps,
          createdAt: new Date().toISOString(),
          sizeLabel: `${(blob.size / (1024 * 1024)).toFixed(1)} MB`,
        },
        ...prev,
      ].slice(0, 10));
      downloadBlob(blob, safeName);
      showNotice('Video hazırlandı ve indirildi');
    };

    setExportProgress(0);
    setCurrentTime(0);
    timeRef.current = 0;
    setIsExporting(true);
    isExportingRef.current = true;
    renderCurrentFrame(0, options.includeSubtitles, options.includeWatermark);

    window.setTimeout(() => {
      recorder.start(250);
      setIsPlaying(true);
    }, 180);
  };

  const handleCancelExport = () => {
    exportCancelledRef.current = true;
    setIsPlaying(false);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    setIsExporting(false);
    isExportingRef.current = false;
    exportResRef.current = '720p';
    setExportProgress(0);
  };

  const handleTimelineClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (totalDuration <= 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const nextTime = +(ratio * totalDuration).toFixed(2);
    setCurrentTime(nextTime);
    const hit = clips.find((c) => nextTime >= c.startSec && nextTime < c.startSec + c.durationSec);
    if (hit) setSelectedClipId(hit.id);
  };

  const isVerticalFrame = aspect === '9:16' || aspect === '4:5';
  const canvasBoxClass =
    aspect === '9:16'
      ? 'aspect-[9/16] h-[340px] sm:h-[395px]'
      : aspect === '4:5'
      ? 'aspect-[4/5] h-[330px] sm:h-[385px]'
      : aspect === '1:1'
      ? 'aspect-square h-[320px] sm:h-[365px]'
      : 'aspect-video w-full max-w-[680px]';

  const rulerTicks = useMemo(() => {
    const dur = Math.max(10, Math.ceil(totalDuration));
    const step = dur <= 20 ? 2 : dur <= 60 ? 5 : 10;
    const arr: number[] = [];
    for (let t = 0; t <= dur; t += step) arr.push(t);
    return arr;
  }, [totalDuration]);

  const enabledFxList = activeEffects.filter((e) => e.enabled);

  return (
    <div
      className="flex flex-col flex-1 min-h-[calc(100vh-3.5rem)] bg-[#0D0E12] text-zinc-100 select-none relative"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDraggingFiles(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget.contains(e.relatedTarget as Node)) return;
        setIsDraggingFiles(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDraggingFiles(false);
        if (e.dataTransfer.files?.length) handleFilesSelected(e.dataTransfer.files);
      }}
    >
      {/* Hidden native elements */}
      <video
        ref={videoRef}
        playsInline
        crossOrigin="anonymous"
        className="hidden"
        onSeeked={() => renderCurrentFrame(timeRef.current)}
        onLoadedData={() => renderCurrentFrame(timeRef.current)}
      />
      <audio ref={audioRef} crossOrigin="anonymous" className="hidden" />
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="video/*,image/*,audio/*"
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) handleFilesSelected(e.target.files);
          e.target.value = '';
        }}
      />
      <input
        ref={srtInputRef}
        type="file"
        accept=".srt,text/plain"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleImportSrt(f);
          e.target.value = '';
        }}
      />
      <input
        ref={projectFileInputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleLoadProject(f);
          e.target.value = '';
        }}
      />

      {isDraggingFiles && (
        <div className="pointer-events-none fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-8">
          <div className="max-w-md w-full rounded-xl border-2 border-dashed border-amber-400 bg-[#15171D]/95 p-10 text-center space-y-2">
            <Upload className="w-8 h-8 text-amber-400 mx-auto" />
            <div className="font-display text-lg font-semibold text-zinc-50">
              Dosyaları buraya bırakın
            </div>
            <p className="text-xs text-zinc-400">
              Video (MP4, WebM, MOV), görsel (PNG, JPG, WEBP) veya ses (MP3, WAV)
            </p>
          </div>
        </div>
      )}

      {/* Compact Studio Sub-Bar */}
      <div className="h-11 px-4 border-b border-white/[0.08] bg-[#13151B] flex items-center justify-between gap-3 shrink-0 relative z-20">
        <div className="flex items-center gap-2 min-w-0">
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowNameMenu((v) => !v)}
              className="font-display font-semibold text-xs text-amber-400 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {brandName || 'Reelix Editor'}
            </button>
            {showNameMenu && (
              <div className="absolute left-0 top-7 w-56 p-2.5 rounded-lg bg-[#1A1D25] border border-white/[0.12] shadow-xl space-y-2 z-30">
                <div className="text-[11px] text-zinc-400">Uygulama adı</div>
                <input
                  type="text"
                  value={brandName}
                  maxLength={24}
                  onChange={(e) => onBrandNameChange(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded bg-black/40 border border-white/[0.1] text-xs text-zinc-100 focus:border-amber-400"
                />
                <div className="flex flex-wrap gap-1">
                  {NAME_IDEAS.map((idea) => (
                    <button
                      key={idea.name}
                      type="button"
                      onClick={() => {
                        onBrandNameChange(idea.name);
                        setShowNameMenu(false);
                      }}
                      className={`px-2 py-1 rounded text-[11px] cursor-pointer ${
                        brandName === idea.name
                          ? 'bg-amber-500 text-zinc-950 font-medium'
                          : 'bg-white/[0.05] text-zinc-300 hover:bg-white/[0.1]'
                      }`}
                    >
                      {idea.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
          <span className="text-zinc-600 text-xs">/</span>
          <input
            type="text"
            value={projectTitle}
            onChange={(e) => setProjectTitle(e.target.value)}
            aria-label="Proje adı"
            className="bg-transparent text-xs text-zinc-200 hover:bg-white/[0.04] focus:bg-black/40 px-1.5 py-1 rounded border border-transparent focus:border-amber-400/60 truncate max-w-[160px] sm:max-w-[220px]"
          />
          <button
            type="button"
            onClick={() => setProjectHubOpen(true)}
            className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FolderKanban className="w-3.5 h-3.5" />
            Projeler
          </button>
          <button
            type="button"
            onClick={() => setThumbnailOpen(true)}
            className="hidden md:inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] text-zinc-400 hover:text-amber-300 hover:bg-white/[0.06] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ImageIcon className="w-3.5 h-3.5" />
            Kapak
          </button>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div className="hidden sm:flex items-center gap-0.5 mr-1">
            <button
              type="button"
              disabled={past.length === 0}
              onClick={handleUndo}
              title="Geri Al (Ctrl+Z)"
              className="p-1.5 rounded text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.07] disabled:opacity-30 cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={future.length === 0}
              onClick={handleRedo}
              title="Yinele (Ctrl+Shift+Z)"
              className="p-1.5 rounded text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.07] disabled:opacity-30 cursor-pointer"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
            <span className="h-3.5 w-px bg-white/[0.1] mx-1" aria-hidden="true" />
            <button
              type="button"
              onClick={() => projectFileInputRef.current?.click()}
              title="Proje aç (.reelix.json)"
              className="p-1.5 rounded text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.07] cursor-pointer"
            >
              <FolderOpen className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleSaveProject}
              title="Projeyi kaydet (.reelix.json)"
              className="p-1.5 rounded text-zinc-400 hover:text-amber-300 hover:bg-white/[0.07] cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
            </button>
          </div>

          <div
            className="flex items-center gap-0.5 bg-black/40 p-0.5 rounded-md border border-white/[0.07]"
            role="group"
            aria-label="Tuval oranı"
          >
            {(['16:9', '9:16', '4:5', '1:1'] as AspectPreset[]).map((ratio) => (
              <button
                key={ratio}
                type="button"
                onClick={() => setAspect(ratio)}
                className={`px-2 py-1 rounded text-[11px] font-mono tabular-nums transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  aspect === ratio
                    ? 'bg-amber-500 text-zinc-950 font-semibold'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                {ratio}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isImporting}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium bg-white/[0.06] border border-white/[0.1] text-zinc-100 hover:border-amber-400/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            <Upload className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">{isImporting ? 'Yükleniyor...' : 'Medya Ekle'}</span>
          </button>

          <PWAInstallButton />
        </div>
      </div>

      {/* Main Upper Workspace */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-[430px] border-b border-white/[0.08]">
        {/* Left Library Panel (CapCut-inspired: Medya, Efekt, Geçiş, Metin, Ses) */}
        <aside className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-white/[0.08] bg-[#121419] flex flex-col min-h-0 max-h-[480px] lg:max-h-[540px]">
          <div className="flex items-center border-b border-white/[0.07] px-1 pt-2 gap-0.5 overflow-x-auto studio-scroll shrink-0">
            {(
              [
                ['media', 'Medya'],
                ['effects', 'Efekt'],
                ['transitions', 'Geçiş'],
                ['transcript', 'Metin'],
                ['stickers', 'Grafik'],
                ['audio', 'Ses'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setLeftTab(key)}
                className={`px-2 py-2 text-[11px] font-medium rounded-t-md border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  leftTab === key
                    ? 'text-amber-300 border-amber-400 bg-white/[0.03]'
                    : 'text-zinc-400 border-transparent hover:text-zinc-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {leftTab === 'media' && (
            <div className="flex-1 flex flex-col p-3 gap-2.5 overflow-y-auto studio-scroll">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-2 px-3 rounded-lg border border-dashed border-white/[0.16] hover:border-amber-400/70 bg-white/[0.02] text-xs text-zinc-300 hover:text-white flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-amber-400" />
                Video, görsel veya ses yükle
              </button>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Medya ara..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-md bg-black/35 border border-white/[0.08] text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-amber-500/60"
                />
              </div>
              <div className="flex items-center gap-1 overflow-x-auto studio-scroll">
                {(
                  [
                    ['all', 'Tümü'],
                    ['video', 'Video'],
                    ['image', 'Görsel'],
                    ['audio', 'Ses'],
                    ['fav', '★'],
                  ] as const
                ).map(([f, lbl]) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setMediaFilter(f)}
                    className={`px-2 py-1 rounded text-[10px] border whitespace-nowrap shrink-0 cursor-pointer ${
                      mediaFilter === f
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                        : 'bg-black/30 border-white/[0.07] text-zinc-400'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              {filteredLibrary.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center px-4 py-8 gap-2 rounded-lg border border-dashed border-white/[0.1] bg-black/20">
                  <Film className="w-6 h-6 text-zinc-600" />
                  <p className="text-xs font-medium text-zinc-300">
                    {library.length === 0 ? 'Medya kütüphanesi boş' : 'Eşleşen medya bulunamadı'}
                  </p>
                  <p className="text-[11px] text-zinc-500 leading-relaxed">
                    {library.length === 0
                      ? 'Video, görsel veya ses dosyalarını yükle ya da buraya sürükle.'
                      : 'Arama metnini veya filtreyi temizlemeyi dene.'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {filteredLibrary.map((item) => {
                    const isUsed = clips.some((c) => c.src === item.src) || audioClips.some((a) => a.src === item.src);
                    const sizeMb = item.fileSizeBytes ? `${(item.fileSizeBytes / (1024 * 1024)).toFixed(1)} MB` : '';
                    return (
                      <div
                        key={item.id}
                        onClick={() => handleAddLibraryItemToTimeline(item)}
                        className="group rounded-md overflow-hidden border border-white/[0.08] hover:border-amber-400/70 bg-black/30 text-left transition-colors cursor-pointer relative"
                      >
                        <div className="aspect-[16/10] bg-zinc-900 overflow-hidden relative">
                          {item.kind === 'audio' ? (
                            <div className="w-full h-full flex items-center justify-center bg-sky-950/60 text-sky-300 text-[10px] font-mono">
                              SES
                            </div>
                          ) : item.thumbnail ? (
                            <img src={item.thumbnail} alt={item.label} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <Film className="w-5 h-5 text-zinc-500" />
                            </div>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setLibrary((prev) =>
                                prev.map((m) => (m.id === item.id ? { ...m, favorite: !m.favorite } : m)),
                              );
                            }}
                            className="absolute top-1 left-1 p-0.5 rounded bg-black/65 cursor-pointer"
                            title="Favorilere ekle"
                          >
                            <Star
                              className={`w-3 h-3 ${item.favorite ? 'text-amber-400 fill-amber-400' : 'text-zinc-400'}`}
                            />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setLibrary((prev) => prev.filter((m) => m.id !== item.id));
                            }}
                            className="absolute top-1 right-1 p-0.5 rounded bg-black/65 text-zinc-400 hover:text-rose-400 opacity-0 group-hover:opacity-100 cursor-pointer"
                            title="Kütüphaneden kaldır"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                          <span className="absolute bottom-1 right-1 px-1 py-0.5 rounded bg-black/75 font-mono text-[9px] text-zinc-100 tabular-nums">
                            {formatShortTime(item.durationSec)}
                          </span>
                        </div>
                        <div className="px-2 py-1.5 space-y-0.5">
                          <div className="text-[11px] text-zinc-200 truncate">{item.label}</div>
                          <div className="font-mono text-[9px] text-zinc-500 truncate">
                            {isUsed ? 'Kullanılıyor' : 'Boşta'}{sizeMb ? ` · ${sizeMb}` : ''}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {(leftTab === 'effects' || leftTab === 'transitions') && (
            <EffectsLibraryPanel
              mode={leftTab}
              previewThumbnail={inspectedClip?.thumbnail || ''}
              activeEffects={activeEffects}
              onToggleEffect={handleToggleEffect}
              onUpdateEffectIntensity={handleUpdateEffectIntensity}
              selectedTransition={inspectedClip?.transitionIn || 'cut'}
              transitionDuration={inspectedClip?.transitionDuration ?? 0.6}
              onSelectTransition={(t) => {
                if (inspectedClip) handleUpdateClipProps(inspectedClip.id, { transitionIn: t });
              }}
              onUpdateTransitionDuration={(sec) => {
                if (inspectedClip) handleUpdateClipProps(inspectedClip.id, { transitionDuration: sec });
              }}
            />
          )}

          {leftTab === 'transcript' && (
            <div className="flex-1 flex flex-col p-3 gap-2.5 overflow-y-auto studio-scroll">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <button
                  type="button"
                  onClick={handleAddSubtitle}
                  className="inline-flex items-center gap-1 px-2 py-1.5 rounded bg-amber-500/18 border border-amber-400/50 text-[11px] font-medium text-amber-200 cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  Ekle
                </button>
                <button
                  type="button"
                  onClick={handleToggleDictate}
                  className={`inline-flex items-center gap-1 px-2 py-1.5 rounded border text-[11px] cursor-pointer ${
                    isDictating
                      ? 'bg-rose-500/25 border-rose-400 text-rose-200'
                      : 'bg-white/[0.05] border-white/[0.08] text-zinc-200 hover:border-rose-400/50'
                  }`}
                >
                  <Mic className="w-3 h-3" />
                  {isDictating ? 'Dinliyor' : 'Sesle Yaz'}
                </button>
                <button
                  type="button"
                  onClick={() => srtInputRef.current?.click()}
                  className="inline-flex items-center gap-1 px-2 py-1.5 rounded bg-white/[0.05] border border-white/[0.08] text-[11px] text-zinc-200 hover:border-amber-400/50 cursor-pointer"
                >
                  <Upload className="w-3 h-3" />
                  SRT
                </button>
                <button
                  type="button"
                  onClick={handleDownloadVtt}
                  className="inline-flex items-center gap-1 px-2 py-1.5 rounded bg-white/[0.05] border border-white/[0.08] text-[11px] text-zinc-200 hover:border-amber-400/50 cursor-pointer"
                >
                  <FileText className="w-3 h-3" />
                  VTT
                </button>
              </div>
              <div className="space-y-2">
                {subtitles.map((seg) => {
                  const active = activeSubtitle?.id === seg.id;
                  return (
                    <button
                      key={seg.id}
                      type="button"
                      onClick={() => {
                        setCurrentTime(seg.startSec + 0.05);
                        setRightTab('caption');
                      }}
                      className={`w-full p-2.5 rounded-lg border text-left transition-colors cursor-pointer space-y-1 ${
                        active
                          ? 'bg-amber-500/15 border-amber-400/60 text-amber-50'
                          : 'bg-black/25 border-white/[0.07] text-zinc-300 hover:border-white/20'
                      }`}
                    >
                      <div className="font-mono text-[10px] text-zinc-500 tabular-nums">
                        {formatShortTime(seg.startSec)} – {formatShortTime(seg.endSec)}
                      </div>
                      <p className="text-xs leading-relaxed line-clamp-2">{seg.text}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {leftTab === 'stickers' && (
            <StickersPanel
              overlays={overlays}
              selectedOverlayId={selectedOverlayId}
              onSelectOverlay={setSelectedOverlayId}
              onAddOverlay={handleAddOverlay}
              onUpdateOverlay={handleUpdateOverlay}
              onDeleteOverlay={handleDeleteOverlay}
            />
          )}

          {leftTab === 'audio' && (
            <AudioStudioPanel
              audioClips={audioClips}
              audioMixer={audioMixer}
              onChangeMixer={setAudioMixer}
              onUploadAudio={() => fileInputRef.current?.click()}
              onAddSynthPreset={(presetId) => {
                const clip = createGeneratedAudioClip(presetId, currentTime);
                pushHistory();
                setAudioClips((prev) => [...prev, clip]);
                showNotice(`"${clip.label}" A2 kanalına eklendi`);
              }}
              onDeleteAudioClip={(id) => {
                pushHistory();
                setAudioClips((prev) => prev.filter((a) => a.id !== id));
              }}
            />
          )}
        </aside>

        {/* Center Monitor */}
        <section className="lg:col-span-6 bg-[#090A0C] flex flex-col justify-between p-4 gap-3 min-h-[380px]">
          <div className="flex items-center justify-between text-xs text-zinc-400 gap-3">
            <span className="truncate">
              {activeClip ? activeClip.label : 'Boş Zaman Çizelgesi'} · {aspect}
              {enabledFxList.length > 0 ? ` · ${enabledFxList.length} efekt` : ''}
            </span>
            <span className="font-mono tabular-nums text-zinc-200 shrink-0">
              {formatTimecode(currentTime)}
            </span>
          </div>

          <div className="flex-1 flex items-center justify-center min-h-0">
            <div
              className={`relative ${canvasBoxClass} rounded-lg overflow-hidden bg-black border border-white/[0.12] shadow-2xl transition-all duration-200`}
            >
              <canvas ref={canvasRef} className="w-full h-full block" />
              {showSafeGuides && !isExporting && !isVerticalFrame && (
                <div className="pointer-events-none absolute inset-0">
                  <div className="absolute inset-[10%] border border-dashed border-amber-300/50" />
                  <div className="absolute inset-[5%] border border-dashed border-white/20" />
                </div>
              )}
              {showSafeGuides && !isExporting && isVerticalFrame && (
                <div className="pointer-events-none absolute inset-0">
                  <div className="absolute inset-x-3.5 top-4 bottom-14 border border-dashed border-amber-300/45 rounded-md" />
                </div>
              )}
            </div>
          </div>

          {/* Transport Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/[0.07]">
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => setCurrentTime(0)}
                title="Başa al"
                className="p-1.5 rounded-md text-zinc-300 hover:bg-white/[0.08] cursor-pointer"
              >
                <SkipBack className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setCurrentTime((t) => Math.max(0, +(t - 1 / 30).toFixed(2)))}
                title="1 kare geri"
                className="p-1.5 rounded-md text-zinc-400 hover:bg-white/[0.08] cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={clips.length === 0 || isExporting}
                onClick={() => setIsPlaying((p) => !p)}
                title="Oynat / Duraklat (Boşluk)"
                className="p-2 rounded-md bg-amber-500 text-zinc-950 hover:bg-amber-400 transition-colors cursor-pointer disabled:opacity-40 mx-0.5"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => setCurrentTime((t) => Math.min(totalDuration, +(t + 1 / 30).toFixed(2)))}
                title="1 kare ileri"
                className="p-1.5 rounded-md text-zinc-400 hover:bg-white/[0.08] cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setCurrentTime(Math.max(0, totalDuration - 0.1))}
                title="Sona al"
                className="p-1.5 rounded-md text-zinc-300 hover:bg-white/[0.08] cursor-pointer"
              >
                <SkipForward className="w-4 h-4" />
              </button>
              <span className="font-mono text-xs text-zinc-400 tabular-nums ml-1.5">
                {formatShortTime(currentTime)} / {formatShortTime(totalDuration)}
              </span>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleSplitAtPlayhead}
                title="Böl (S)"
                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-xs bg-white/[0.05] border border-white/[0.08] text-zinc-200 hover:border-amber-400/60 hover:text-amber-300 cursor-pointer"
              >
                <Scissors className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Böl</span>
              </button>
              <button
                type="button"
                onClick={handleDuplicateSelectedClip}
                title="Klibi çoğalt"
                className="p-1.5 rounded-md bg-white/[0.05] border border-white/[0.08] text-zinc-300 hover:border-amber-400/60 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleFreezeFrame}
                title="Kare dondur (Freeze Frame)"
                className="p-1.5 rounded-md bg-white/[0.05] border border-white/[0.08] text-zinc-300 hover:border-teal-400/60 cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleAddMarker}
                title="İşaret ekle (M)"
                className="p-1.5 rounded-md bg-white/[0.05] border border-white/[0.08] text-zinc-300 hover:border-amber-400/60 cursor-pointer"
              >
                <Bookmark className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleDeleteSelectedClip}
                disabled={!selectedClipId}
                title="Sil (Delete)"
                className="p-1.5 rounded-md bg-white/[0.05] border border-white/[0.08] text-zinc-300 hover:border-rose-400/60 hover:text-rose-300 cursor-pointer disabled:opacity-35"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setShowSafeGuides((g) => !g)}
                title="Güvenli alan kılavuzu"
                className={`p-1.5 rounded-md border cursor-pointer ${
                  showSafeGuides
                    ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                    : 'bg-white/[0.05] border-white/[0.08] text-zinc-300 hover:text-white'
                }`}
              >
                <Grid className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </section>

        {/* Right Inspector (Renk, Hız, Yazı, Kadraj, Bilgi) */}
        <aside className="lg:col-span-3 border-t lg:border-t-0 lg:border-l border-white/[0.08] bg-[#121419] flex flex-col max-h-[540px]">
          <div className="flex items-center border-b border-white/[0.07] px-1 pt-2 gap-0.5 overflow-x-auto studio-scroll shrink-0">
            {(
              [
                ['color', 'Renk'],
                ['speed', 'Hız'],
                ['caption', 'Yazı'],
                ['transform', 'Kadraj'],
                ['info', 'Bilgi'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setRightTab(key)}
                className={`px-2.5 py-2 text-xs font-medium rounded-t-md border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  rightTab === key
                    ? key === 'speed'
                      ? 'text-teal-300 border-teal-400 bg-white/[0.03]'
                      : 'text-amber-300 border-amber-400 bg-white/[0.03]'
                    : 'text-zinc-400 border-transparent hover:text-zinc-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="p-4 flex-1 overflow-y-auto studio-scroll space-y-4">
            {rightTab === 'color' && (
              <ColorLabPanel
                grade={grade}
                onChangeGrade={setGrade}
                compareEnabled={compareEnabled}
                compareSplit={compareSplit}
                onToggleCompare={() => setCompareEnabled((v) => !v)}
                onChangeCompareSplit={setCompareSplit}
                histogram={histogram}
                waveform={waveform}
                scopeMode={scopeMode}
                onChangeScopeMode={setScopeMode}
              />
            )}

            {rightTab === 'speed' && inspectedClip && (
              <SpeedRampPanel
                clip={inspectedClip}
                clipProgress={inspectedClipProgress}
                onUpdateUniformSpeed={(spd) => handleUpdateClipProps(inspectedClip.id, { speed: spd })}
                onUpdateSpeedCurve={handleUpdateSpeedCurve}
              />
            )}

            {rightTab === 'caption' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-zinc-200">Yazı & Altyazı Stili</span>
                  <button
                    type="button"
                    onClick={() => setCaptionsEnabled((v) => !v)}
                    className={`text-[11px] font-medium cursor-pointer ${
                      captionsEnabled ? 'text-amber-300' : 'text-zinc-500'
                    }`}
                  >
                    {captionsEnabled ? 'Görünür' : 'Gizli'}
                  </button>
                </div>

                {activeSubtitle ? (
                  <div className="space-y-2.5">
                    <textarea
                      rows={3}
                      value={activeSubtitle.text}
                      onChange={(e) => handleUpdateSubtitle(activeSubtitle.id, { text: e.target.value })}
                      className="w-full px-3 py-2 rounded-md bg-black/35 border border-white/[0.1] text-xs text-zinc-100 leading-relaxed focus:border-amber-400 resize-none"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <label className="space-y-1">
                        <span className="text-[10px] text-zinc-500">Başlangıç (sn)</span>
                        <input
                          type="number"
                          step="0.5"
                          min={0}
                          value={activeSubtitle.startSec}
                          onChange={(e) =>
                            handleUpdateSubtitle(activeSubtitle.id, { startSec: Math.max(0, Number(e.target.value)) })
                          }
                          className="w-full px-2 py-1 rounded bg-black/35 border border-white/[0.1] font-mono text-xs tabular-nums"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[10px] text-zinc-500">Bitiş (sn)</span>
                        <input
                          type="number"
                          step="0.5"
                          min={0.5}
                          value={activeSubtitle.endSec}
                          onChange={(e) =>
                            handleUpdateSubtitle(activeSubtitle.id, {
                              endSec: Math.max(activeSubtitle.startSec + 0.5, Number(e.target.value)),
                            })
                          }
                          className="w-full px-2 py-1 rounded bg-black/35 border border-white/[0.1] font-mono text-xs tabular-nums"
                        />
                      </label>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteSubtitle(activeSubtitle.id)}
                      className="text-xs text-rose-300 hover:text-rose-200 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      Bu altyazıyı sil
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleAddSubtitle}
                    className="w-full py-2 rounded-md bg-amber-500/18 border border-amber-400/50 text-xs font-medium text-amber-200 cursor-pointer"
                  >
                    + Buraya Altyazı Ekle
                  </button>
                )}

                <div className="space-y-2.5 pt-3 border-t border-white/[0.07]">
                  <div className="grid grid-cols-3 gap-1">
                    {(['minimal', 'bold', 'cinematic'] as CaptionStyle[]).map((k) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setCaptionStyle(k)}
                        className={`py-1.5 rounded text-[11px] font-medium border cursor-pointer ${
                          captionStyle === k
                            ? 'bg-amber-500/18 border-amber-400 text-amber-200'
                            : 'bg-white/[0.03] border-white/[0.08] text-zinc-400'
                        }`}
                      >
                        {k === 'minimal' ? 'Minimal' : k === 'bold' ? 'Vurgulu' : 'Sinematik'}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-1">
                    <div className="text-[11px] text-zinc-400">Yazı Tipi</div>
                    <select
                      value={subStyle.fontFamily}
                      onChange={(e) =>
                        setSubStyle((s) => ({
                          ...s,
                          fontFamily: e.target.value as SubtitleStyleConfig['fontFamily'],
                        }))
                      }
                      className="w-full px-2.5 py-1.5 rounded bg-black/40 border border-white/[0.1] text-xs text-zinc-100"
                    >
                      <option value="Bricolage Grotesque">Bricolage Grotesque</option>
                      <option value="DM Sans">DM Sans</option>
                      <option value="JetBrains Mono">JetBrains Mono</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-zinc-400">Boyut</span>
                      <span className="font-mono text-zinc-200 tabular-nums">
                        {Math.round(subStyle.fontSizeScale * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.7}
                      max={1.5}
                      step={0.05}
                      value={subStyle.fontSizeScale}
                      onChange={(e) => setSubStyle((s) => ({ ...s, fontSizeScale: Number(e.target.value) }))}
                      className="w-full studio-slider"
                      style={{ ['--slider-accent' as string]: '#e89d24' }}
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="text-[11px] text-zinc-400">Giriş Animasyonu</div>
                    <div className="grid grid-cols-2 gap-1">
                      {(
                        [
                          ['none', 'Yok'],
                          ['fade', 'Solma'],
                          ['slide-up', 'Yukarı Kay'],
                          ['typewriter', 'Daktilo'],
                        ] as const
                      ).map(([anim, lbl]) => (
                        <button
                          key={anim}
                          type="button"
                          onClick={() => setSubStyle((s) => ({ ...s, animation: anim }))}
                          className={`py-1 rounded text-[11px] border cursor-pointer ${
                            subStyle.animation === anim
                              ? 'bg-amber-500/18 border-amber-400 text-amber-200'
                              : 'bg-white/[0.03] border-white/[0.08] text-zinc-400'
                          }`}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[11px] text-zinc-400">Yazı Rengi</span>
                    <input
                      type="color"
                      value={subStyle.color}
                      onChange={(e) => setSubStyle((s) => ({ ...s, color: e.target.value }))}
                      className="w-8 h-6 rounded bg-transparent border border-white/20 cursor-pointer"
                    />
                  </div>

                  {/* Bold / Italic / Underline + Align + Vertical Pos */}
                  <div className="grid grid-cols-6 gap-1">
                    <button
                      type="button"
                      onClick={() => setSubStyle((s) => ({ ...s, bold: !(s.bold ?? true) }))}
                      className={`py-1 rounded text-[11px] font-bold border cursor-pointer ${
                        subStyle.bold !== false ? 'bg-amber-500/20 border-amber-400 text-amber-200' : 'bg-black/30 border-white/[0.08] text-zinc-400'
                      }`}
                    >
                      B
                    </button>
                    <button
                      type="button"
                      onClick={() => setSubStyle((s) => ({ ...s, italic: !s.italic }))}
                      className={`py-1 rounded text-[11px] italic border cursor-pointer ${
                        subStyle.italic ? 'bg-amber-500/20 border-amber-400 text-amber-200' : 'bg-black/30 border-white/[0.08] text-zinc-400'
                      }`}
                    >
                      I
                    </button>
                    <button
                      type="button"
                      onClick={() => setSubStyle((s) => ({ ...s, underline: !s.underline }))}
                      className={`py-1 rounded text-[11px] underline border cursor-pointer ${
                        subStyle.underline ? 'bg-amber-500/20 border-amber-400 text-amber-200' : 'bg-black/30 border-white/[0.08] text-zinc-400'
                      }`}
                    >
                      U
                    </button>
                    {(['left', 'center', 'right'] as const).map((al) => (
                      <button
                        key={al}
                        type="button"
                        onClick={() => setSubStyle((s) => ({ ...s, align: al }))}
                        className={`py-1 rounded text-[10px] border cursor-pointer ${
                          (subStyle.align || 'center') === al ? 'bg-white/[0.12] border-white/30 text-white' : 'bg-black/30 border-white/[0.08] text-zinc-500'
                        }`}
                      >
                        {al === 'left' ? 'Sol' : al === 'center' ? 'Ort' : 'Sağ'}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-3 gap-1">
                    {(['top', 'middle', 'bottom'] as const).map((vp) => (
                      <button
                        key={vp}
                        type="button"
                        onClick={() => setSubStyle((s) => ({ ...s, verticalPos: vp }))}
                        className={`py-1 rounded text-[10px] border cursor-pointer ${
                          (subStyle.verticalPos || 'bottom') === vp ? 'bg-amber-500/18 border-amber-400 text-amber-200' : 'bg-black/30 border-white/[0.08] text-zinc-400'
                        }`}
                      >
                        {vp === 'top' ? 'Üst' : vp === 'middle' ? 'Orta' : 'Alt'}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-0.5">
                      <span className="text-[10px] text-zinc-500">Kenarlık ({subStyle.strokeWidth}px)</span>
                      <input
                        type="range"
                        min={0}
                        max={6}
                        value={subStyle.strokeWidth}
                        onChange={(e) => setSubStyle((s) => ({ ...s, strokeWidth: Number(e.target.value) }))}
                        className="w-full studio-slider"
                        style={{ ['--slider-accent' as string]: '#e89d24' }}
                      />
                    </label>
                    <label className="space-y-0.5">
                      <span className="text-[10px] text-zinc-500">Zemin ({Math.round(subStyle.bgOpacity * 100)}%)</span>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={subStyle.bgOpacity}
                        onChange={(e) => setSubStyle((s) => ({ ...s, bgOpacity: Number(e.target.value) }))}
                        className="w-full studio-slider"
                        style={{ ['--slider-accent' as string]: '#e89d24' }}
                      />
                    </label>
                  </div>
                </div>
              </div>
            )}

            {rightTab === 'transform' && (
              <div className="space-y-4">
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-zinc-400">Yakınlaştırma</span>
                    <span className="font-mono text-zinc-200 tabular-nums">{scale}%</span>
                  </div>
                  <input
                    type="range"
                    min={60}
                    max={180}
                    value={scale}
                    onChange={(e) => setScale(Number(e.target.value))}
                    className="w-full studio-slider"
                    style={{ ['--slider-accent' as string]: '#e89d24' }}
                  />
                </div>

                {inspectedClip && (
                  <>
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-zinc-400">Döndürme</span>
                        <span className="font-mono text-zinc-200 tabular-nums">
                          {inspectedClip.rotation ?? 0}°
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-180}
                        max={180}
                        value={inspectedClip.rotation ?? 0}
                        onChange={(e) =>
                          handleUpdateClipProps(inspectedClip.id, { rotation: Number(e.target.value) })
                        }
                        className="w-full studio-slider"
                        style={{ ['--slider-accent' as string]: '#e89d24' }}
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateClipProps(inspectedClip.id, { flipX: !inspectedClip.flipX })
                        }
                        className={`inline-flex items-center justify-center gap-1 py-2 rounded text-[11px] border cursor-pointer ${
                          inspectedClip.flipX
                            ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                            : 'bg-white/[0.04] border-white/[0.08] text-zinc-200'
                        }`}
                      >
                        <FlipHorizontal2 className="w-3.5 h-3.5" />
                        Yatay
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateClipProps(inspectedClip.id, { flipY: !inspectedClip.flipY })
                        }
                        className={`inline-flex items-center justify-center gap-1 py-2 rounded text-[11px] border cursor-pointer ${
                          inspectedClip.flipY
                            ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                            : 'bg-white/[0.04] border-white/[0.08] text-zinc-200'
                        }`}
                      >
                        <FlipVertical2 className="w-3.5 h-3.5" />
                        Dikey
                      </button>
                      <button
                        type="button"
                        onClick={() => setFitMode((m) => (m === 'cover' ? 'contain' : 'cover'))}
                        className="py-2 rounded text-[11px] bg-white/[0.04] border border-white/[0.08] text-zinc-200 hover:border-amber-400/50 cursor-pointer"
                      >
                        {fitMode === 'cover' ? 'Doldur' : 'Sığdır'}
                      </button>
                    </div>

                    {/* Opacity & Position */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-zinc-400">Opaklık</span>
                        <span className="font-mono text-zinc-200 tabular-nums">
                          {Math.round((inspectedClip.opacity ?? 1) * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.1}
                        max={1}
                        step={0.05}
                        value={inspectedClip.opacity ?? 1}
                        onChange={(e) => handleUpdateClipProps(inspectedClip.id, { opacity: Number(e.target.value) })}
                        className="w-full studio-slider"
                        style={{ ['--slider-accent' as string]: '#e89d24' }}
                      />
                    </div>

                    {/* Blend Mode */}
                    <div className="space-y-1">
                      <div className="text-[11px] text-zinc-400">Karıştırma Modu (Blend)</div>
                      <select
                        value={inspectedClip.blendMode || 'source-over'}
                        onChange={(e) =>
                          handleUpdateClipProps(inspectedClip.id, { blendMode: e.target.value as BlendModeType })
                        }
                        className="w-full px-2 py-1.5 rounded bg-black/40 border border-white/[0.1] text-xs text-zinc-100"
                      >
                        <option value="source-over">Normal</option>
                        <option value="screen">Screen (Aydınlat)</option>
                        <option value="multiply">Multiply (Çarp)</option>
                        <option value="overlay">Overlay (Kapla)</option>
                        <option value="lighten">Lighten (Açık)</option>
                        <option value="difference">Difference (Fark)</option>
                      </select>
                    </div>

                    {/* Shape Mask */}
                    <div className="space-y-2 pt-2 border-t border-white/[0.07]">
                      <div className="text-[11px] text-zinc-300 font-medium">Şekil Maskesi</div>
                      <div className="grid grid-cols-4 gap-1">
                        {(
                          [
                            ['none', 'Yok'],
                            ['rect', 'Kare'],
                            ['circle', 'Daire'],
                            ['ellipse', 'Elips'],
                          ] as [MaskShape, string][]
                        ).map(([sh, lbl]) => (
                          <button
                            key={sh}
                            type="button"
                            onClick={() =>
                              handleUpdateClipProps(inspectedClip.id, {
                                mask: { ...(inspectedClip.mask || DEFAULT_MASK), shape: sh },
                              })
                            }
                            className={`py-1 rounded text-[10px] border cursor-pointer ${
                              (inspectedClip.mask?.shape || 'none') === sh
                                ? 'bg-teal-500/20 border-teal-400 text-teal-200'
                                : 'bg-black/30 border-white/[0.08] text-zinc-400'
                            }`}
                          >
                            {lbl}
                          </button>
                        ))}
                      </div>
                      {inspectedClip.mask && inspectedClip.mask.shape !== 'none' && (
                        <div className="space-y-1.5">
                          <input
                            type="range"
                            min={35}
                            max={125}
                            value={inspectedClip.mask.scale}
                            onChange={(e) =>
                              handleUpdateClipProps(inspectedClip.id, {
                                mask: { ...inspectedClip.mask!, scale: Number(e.target.value) },
                              })
                            }
                            className="w-full studio-slider"
                            style={{ ['--slider-accent' as string]: '#2dd4bf' }}
                          />
                          <label className="flex items-center justify-between text-[11px] text-zinc-400 cursor-pointer">
                            <span>Maskeyi Ters Çevir</span>
                            <input
                              type="checkbox"
                              checked={inspectedClip.mask.invert}
                              onChange={(e) =>
                                handleUpdateClipProps(inspectedClip.id, {
                                  mask: { ...inspectedClip.mask!, invert: e.target.checked },
                                })
                              }
                              className="accent-teal-400"
                            />
                          </label>
                        </div>
                      )}
                    </div>

                    {/* Crop Edges */}
                    <div className="space-y-1.5 pt-2 border-t border-white/[0.07]">
                      <div className="text-[11px] text-zinc-300 font-medium">Kenar Kırpma</div>
                      <div className="grid grid-cols-2 gap-2">
                        {(['top', 'bottom', 'left', 'right'] as const).map((edge) => {
                          const crop = inspectedClip.crop || DEFAULT_CROP;
                          const label = edge === 'top' ? 'Üst' : edge === 'bottom' ? 'Alt' : edge === 'left' ? 'Sol' : 'Sağ';
                          return (
                            <label key={edge} className="space-y-0.5">
                              <span className="text-[10px] text-zinc-500">
                                {label} ({crop[edge]}%)
                              </span>
                              <input
                                type="range"
                                min={0}
                                max={35}
                                value={crop[edge]}
                                onChange={(e) =>
                                  handleUpdateClipProps(inspectedClip.id, {
                                    crop: { ...crop, [edge]: Number(e.target.value) },
                                  })
                                }
                                className="w-full studio-slider"
                                style={{ ['--slider-accent' as string]: '#e89d24' }}
                              />
                            </label>
                          );
                        })}
                      </div>
                    </div>

                    {/* Keyframe Animation */}
                    <div className="space-y-2 pt-2 border-t border-white/[0.07]">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] text-zinc-300 font-medium">
                          Keyframe Animasyon ({inspectedClip.keyframes?.length || 0})
                        </span>
                        <button
                          type="button"
                          onClick={() => handleAddKeyframe(inspectedClip)}
                          className="text-[10px] text-amber-300 hover:text-amber-200 cursor-pointer"
                        >
                          + Nokta Ekle
                        </button>
                      </div>
                      {(inspectedClip.keyframes || []).length > 0 && (
                        <div className="space-y-1">
                          {(inspectedClip.keyframes || []).map((kf) => (
                            <div
                              key={kf.id}
                              className="flex items-center justify-between px-2 py-1 rounded bg-black/30 border border-white/[0.07] text-[10px] font-mono text-zinc-300"
                            >
                              <span>
                                {Math.round(kf.timeNorm * 100)}% · {kf.scale}% · {kf.rotation}°
                              </span>
                              <button
                                type="button"
                                onClick={() => handleDeleteKeyframe(inspectedClip, kf.id)}
                                className="text-zinc-500 hover:text-rose-400 cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                )}

                {/* Chroma Key (Green Screen) */}
                <div className="space-y-2 pt-3 border-t border-white/[0.07]">
                  <label className="flex items-center justify-between text-xs text-zinc-200 cursor-pointer">
                    <span>Yeşil Ekran (Chroma Key)</span>
                    <input
                      type="checkbox"
                      checked={chromaKey.enabled}
                      onChange={(e) => setChromaKey((k) => ({ ...k, enabled: e.target.checked }))}
                      className="accent-emerald-500 w-4 h-4"
                    />
                  </label>
                  {chromaKey.enabled && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-zinc-400">Anahtar Renk</span>
                        <input
                          type="color"
                          value={chromaKey.color}
                          onChange={(e) => setChromaKey((k) => ({ ...k, color: e.target.value }))}
                          className="w-8 h-6 rounded border border-white/20 cursor-pointer"
                        />
                      </div>
                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px]">
                          <span className="text-zinc-400">Tolerans</span>
                          <span className="font-mono text-zinc-200 tabular-nums">{chromaKey.tolerance}</span>
                        </div>
                        <input
                          type="range"
                          min={15}
                          max={120}
                          value={chromaKey.tolerance}
                          onChange={(e) =>
                            setChromaKey((k) => ({ ...k, tolerance: Number(e.target.value) }))
                          }
                          className="w-full studio-slider"
                          style={{ ['--slider-accent' as string]: '#10b981' }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Order */}
                <div className="space-y-2 pt-3 border-t border-white/[0.07]">
                  <div className="text-xs text-zinc-400">Klip Sırası</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleMoveClip(-1)}
                      className="inline-flex items-center justify-center gap-1 py-2 rounded text-xs bg-white/[0.04] border border-white/[0.08] text-zinc-200 hover:border-amber-400/50 cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      Sola Al
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveClip(1)}
                      className="inline-flex items-center justify-center gap-1 py-2 rounded text-xs bg-white/[0.04] border border-white/[0.08] text-zinc-200 hover:border-amber-400/50 cursor-pointer"
                    >
                      Sağa Al
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <label className="flex items-center justify-between text-xs text-zinc-300 pt-2 border-t border-white/[0.07] cursor-pointer">
                  <span>Köşe filigranı ({brandName || 'Reelix Editor'})</span>
                  <input
                    type="checkbox"
                    checked={watermarkEnabled}
                    onChange={(e) => setWatermarkEnabled(e.target.checked)}
                    className="accent-amber-500 w-4 h-4"
                  />
                </label>
              </div>
            )}

            {rightTab === 'info' && inspectedClip && (
              <div className="space-y-4 text-xs">
                <div className="space-y-2 pb-3 border-b border-white/[0.07]">
                  <div className="text-zinc-500">Dosya Adı</div>
                  <div className="font-mono text-zinc-200 break-all">{inspectedClip.fileName}</div>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div>
                      <div className="text-zinc-500">Çözünürlük</div>
                      <div className="font-mono text-zinc-200 tabular-nums">
                        {inspectedClip.width} × {inspectedClip.height}
                      </div>
                    </div>
                    <div>
                      <div className="text-zinc-500">Süre</div>
                      <div className="font-mono text-zinc-200 tabular-nums">
                        {formatShortTime(inspectedClip.durationSec)}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-zinc-300 font-medium">İşaretler (Marker)</span>
                    <button
                      type="button"
                      onClick={handleAddMarker}
                      className="text-[11px] text-amber-300 hover:text-amber-200 cursor-pointer"
                    >
                      + Ekle (M)
                    </button>
                  </div>
                  {markers.length === 0 ? (
                    <p className="text-[11px] text-zinc-500">Henüz işaret yok.</p>
                  ) : (
                    <div className="space-y-1.5">
                      {markers.map((mk) => (
                        <div
                          key={mk.id}
                          className="flex items-center justify-between gap-2 px-2 py-1.5 rounded bg-black/30 border border-white/[0.07]"
                        >
                          <button
                            type="button"
                            onClick={() => setCurrentTime(mk.timeSec)}
                            className="flex items-center gap-2 text-left min-w-0 cursor-pointer"
                          >
                            <span className="font-mono text-[10px] text-amber-300 tabular-nums shrink-0">
                              {formatShortTime(mk.timeSec)}
                            </span>
                            <span className="truncate text-zinc-200">{mk.label}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setMarkers((prev) => prev.filter((m) => m.id !== mk.id))}
                            className="text-zinc-500 hover:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Bottom Multi-Track Timeline */}
      <div className="h-[268px] bg-[#0F1115] flex flex-col shrink-0">
        <div className="h-9 px-4 border-b border-white/[0.07] bg-[#14171D] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-xs text-zinc-400 min-w-0">
            <span className="inline-flex items-center gap-1.5 text-zinc-200 font-medium whitespace-nowrap">
              <Film className="w-3.5 h-3.5 text-amber-400" />
              Zaman Çizelgesi
            </span>
            {statusNotice ? (
              <span className="text-amber-300 truncate">{statusNotice}</span>
            ) : (
              <span className="hidden sm:inline text-zinc-500 truncate">
                {clips.length} klip · {enabledFxList.length} efekt · Kısayollar: Boşluk (Oynat), S (Böl), M (İşaret)
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <ZoomIn className="w-3.5 h-3.5 text-zinc-400" />
            <input
              type="range"
              min={100}
              max={220}
              value={timelineZoom}
              onChange={(e) => setTimelineZoom(Number(e.target.value))}
              className="w-24 studio-slider"
              style={{ ['--slider-accent' as string]: '#e89d24' }}
            />
            <span className="font-mono text-[11px] text-zinc-400 tabular-nums w-9 text-right">
              {timelineZoom}%
            </span>
          </div>
        </div>

        <div className="flex-1 flex min-h-0 overflow-hidden">
          {/* Track Headers */}
          <div className="w-24 sm:w-28 border-r border-white/[0.08] bg-[#13161C] flex flex-col shrink-0">
            <div className="h-6 border-b border-white/[0.07]" />
            <div className="h-7 px-2.5 border-b border-white/[0.06] flex items-center text-[10px] font-mono text-purple-300">
              FX Efekt
            </div>
            <div className="h-7 px-2.5 border-b border-white/[0.06] flex items-center text-[10px] font-mono text-teal-300">
              O1 Grafik
            </div>
            <div className="h-14 px-2.5 border-b border-white/[0.06] flex items-center justify-between">
              <span className="font-mono text-[11px] text-zinc-200">V1 Video</span>
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => setV1Visible((v) => !v)}
                  className="p-1 text-zinc-400 hover:text-zinc-100 cursor-pointer"
                >
                  {v1Visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => setV1Locked((l) => !l)}
                  className="p-1 text-zinc-400 hover:text-zinc-100 cursor-pointer"
                >
                  {v1Locked ? <Lock className="w-3.5 h-3.5 text-amber-400" /> : <Unlock className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
            <div className="h-10 px-2.5 border-b border-white/[0.06] flex items-center justify-between">
              <span className="font-mono text-[11px] text-zinc-300">T1 Yazı</span>
              <button
                type="button"
                onClick={() => setT1Visible((v) => !v)}
                className="p-1 text-zinc-400 hover:text-zinc-100 cursor-pointer"
              >
                {t1Visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              </button>
            </div>
            <div className="h-9 px-2.5 border-b border-white/[0.06] flex items-center justify-between">
              <span className="font-mono text-[11px] text-zinc-300">A1 Video</span>
              <button
                type="button"
                onClick={() => setA1Muted((m) => !m)}
                className="p-1 text-zinc-400 hover:text-zinc-100 cursor-pointer"
              >
                {a1Muted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
            </div>
            <div className="flex-1 px-2.5 flex items-center justify-between">
              <span className="font-mono text-[11px] text-zinc-400">A2 Ses</span>
              <button
                type="button"
                onClick={() => setA2Muted((m) => !m)}
                className="p-1 text-zinc-400 hover:text-zinc-100 cursor-pointer"
              >
                {a2Muted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          {/* Scrollable Track Lanes */}
          <div className="flex-1 overflow-x-auto studio-scroll relative">
            <div
              ref={timelineTrackRef}
              className="relative h-full min-w-full cursor-crosshair"
              style={{ width: `${timelineZoom}%` }}
              onClick={handleTimelineClick}
            >
              {/* Time Ruler + Markers */}
              <div className="h-6 border-b border-white/[0.07] flex items-end justify-between px-1 font-mono text-[10px] text-zinc-500 tabular-nums relative">
                {rulerTicks.map((sec) => (
                  <span key={sec}>{formatShortTime(sec)}</span>
                ))}
                {markers.map((mk) => (
                  <button
                    key={mk.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setCurrentTime(mk.timeSec);
                    }}
                    title={`${mk.label} (${formatShortTime(mk.timeSec)})`}
                    className="absolute bottom-0 w-2.5 h-4 -ml-[5px] bg-amber-400 rounded-t-sm cursor-pointer z-10"
                    style={{ left: `${Math.min(100, (mk.timeSec / Math.max(totalDuration, 1)) * 100)}%` }}
                  />
                ))}
              </div>

              {/* FX Track Lane (CapCut style!) */}
              <div className="h-7 border-b border-white/[0.06] px-1 flex items-center gap-1.5 overflow-hidden">
                {enabledFxList.length > 0 ? (
                  enabledFxList.map((fx) => {
                    const meta = EFFECT_CATALOG.find((c) => c.type === fx.type);
                    return (
                      <button
                        key={fx.type}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setLeftTab('effects');
                        }}
                        className="h-5 px-2 rounded-[3px] bg-purple-500/25 border border-purple-400/50 text-[10px] text-purple-100 whitespace-nowrap cursor-pointer"
                      >
                        {meta?.label || fx.type} · {fx.intensity}%
                      </button>
                    );
                  })
                ) : (
                  <span className="text-[10px] text-zinc-600 px-1">
                    Efekt sekmesinden görsel efekt ekleyin
                  </span>
                )}
              </div>

              {/* O1 Graphic / Sticker Track Lane */}
              <div className="h-7 border-b border-white/[0.06] relative flex items-center px-1">
                {overlays.length > 0 ? (
                  overlays.map((ov) => {
                    const denom = Math.max(totalDuration, ov.endSec, 1);
                    return (
                      <button
                        key={ov.id}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedOverlayId(ov.id);
                          setLeftTab('stickers');
                        }}
                        className="h-5 px-1.5 rounded-[3px] bg-teal-500/25 border border-teal-400/50 text-[10px] text-teal-100 truncate absolute cursor-pointer"
                        style={{
                          left: `${(ov.startSec / denom) * 100}%`,
                          width: `${Math.max(4, ((ov.endSec - ov.startSec) / denom) * 100)}%`,
                        }}
                      >
                        {ov.label}
                      </button>
                    );
                  })
                ) : (
                  <span className="text-[10px] text-zinc-600 px-1">
                    Grafik sekmesinden şekil, emoji veya alt bant ekleyin
                  </span>
                )}
              </div>

              {/* V1 Video Lane */}
              <div className="h-14 border-b border-white/[0.06] relative py-1.5">
                {clips.map((clip) => {
                  const denom = Math.max(totalDuration, 1);
                  const leftPct = (clip.startSec / denom) * 100;
                  const widthPct = (clip.durationSec / denom) * 100;
                  const selected = clip.id === selectedClipId;
                  return (
                    <div
                      key={clip.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedClipId(clip.id);
                        setCurrentTime(clip.startSec + 0.05);
                      }}
                      className={`group absolute top-1.5 bottom-1.5 rounded-[4px] overflow-hidden border text-left cursor-pointer ${
                        selected
                          ? 'border-amber-400 ring-1 ring-amber-400/60 z-10'
                          : 'border-white/20 hover:border-white/40'
                      } ${!v1Visible ? 'opacity-30' : ''}`}
                      style={{
                        left: `${leftPct}%`,
                        width: `calc(${widthPct}% - 2px)`,
                        backgroundColor: clip.color,
                      }}
                    >
                      <div className="flex h-full w-full items-center pointer-events-none">
                        {clip.thumbnail && (
                          <img
                            src={clip.thumbnail}
                            alt=""
                            className="h-full w-12 object-cover opacity-80 shrink-0 hidden sm:block"
                          />
                        )}
                        <div className="px-2 min-w-0">
                          <div className="text-[11px] font-medium text-white truncate drop-shadow">
                            {clip.label}
                          </div>
                          <div className="font-mono text-[9px] text-white/75 tabular-nums truncate">
                            {clip.durationSec.toFixed(1)}s
                            {clip.speedCurve ? ' · Eğri' : clip.speed && clip.speed !== 1 ? ` · ${clip.speed}×` : ''}
                            {clip.transitionIn && clip.transitionIn !== 'cut' ? ' · ◈' : ''}
                          </div>
                        </div>
                      </div>
                      <div
                        onPointerDown={(e) => handleStartTrim(e, clip.id, 'left')}
                        className="absolute left-0 inset-y-0 w-2 cursor-ew-resize bg-amber-400/0 hover:bg-amber-400/80"
                      />
                      <div
                        onPointerDown={(e) => handleStartTrim(e, clip.id, 'right')}
                        className="absolute right-0 inset-y-0 w-2 cursor-ew-resize bg-amber-400/0 hover:bg-amber-400/80"
                      />
                    </div>
                  );
                })}
              </div>

              {/* T1 Subtitle Lane */}
              <div className={`h-10 border-b border-white/[0.06] relative py-1.5 ${!t1Visible ? 'opacity-30' : ''}`}>
                {subtitles.map((seg) => {
                  const denom = Math.max(totalDuration, seg.endSec, 1);
                  const leftPct = (seg.startSec / denom) * 100;
                  const widthPct = ((seg.endSec - seg.startSec) / denom) * 100;
                  const isActive = activeSubtitle?.id === seg.id;
                  return (
                    <button
                      key={seg.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setCurrentTime(seg.startSec + 0.05);
                        setRightTab('caption');
                      }}
                      className={`absolute top-1.5 bottom-1.5 rounded-[3px] px-2 flex items-center text-[10px] truncate border cursor-pointer ${
                        isActive
                          ? 'bg-amber-500/28 border-amber-400 text-amber-50'
                          : 'bg-amber-500/14 border-amber-400/35 text-amber-100/85 hover:border-amber-400/70'
                      }`}
                      style={{
                        left: `${leftPct}%`,
                        width: `calc(${Math.max(widthPct, 2)}% - 2px)`,
                      }}
                    >
                      <span className="truncate">{seg.text}</span>
                    </button>
                  );
                })}
              </div>

              {/* A1 Video Audio */}
              <div className={`h-9 border-b border-white/[0.06] relative flex items-center px-1 ${a1Muted ? 'opacity-30' : ''}`}>
                {clips.some((c) => c.kind === 'video') ? (
                  <div className="w-full h-5 rounded-[3px] bg-emerald-950/60 border border-emerald-500/35 px-1.5 flex items-center gap-[3px] overflow-hidden">
                    {WAVEFORM_BARS.map((h, i) => (
                      <div key={i} className="flex-1 bg-emerald-400/70 rounded-full" style={{ height: `${h}%` }} />
                    ))}
                  </div>
                ) : (
                  <span className="text-[10px] text-zinc-600 px-2">Video klibi eklendiğinde orijinal ses burada çalar</span>
                )}
              </div>

              {/* A2 Music / Recording Track */}
              <div className={`h-10 relative flex items-center px-1 ${a2Muted ? 'opacity-30' : ''}`}>
                {audioClips.length > 0 ? (
                  audioClips.map((aud) => (
                    <div
                      key={aud.id}
                      className={`h-6 rounded-[3px] px-2 flex items-center text-[10px] font-mono overflow-hidden absolute border ${
                        aud.isRecording
                          ? 'bg-rose-950/70 border-rose-400/45 text-rose-100'
                          : 'bg-sky-950/70 border-sky-400/40 text-sky-100'
                      }`}
                      style={{
                        left: `${(aud.startSec / Math.max(totalDuration, aud.durationSec, 1)) * 100}%`,
                        width: `${Math.min(100, (aud.durationSec / Math.max(totalDuration, aud.durationSec, 1)) * 100)}%`,
                      }}
                    >
                      {aud.peaks && aud.peaks.length > 0 && (
                        <div className="pointer-events-none absolute inset-0 px-1 flex items-center gap-[2px] opacity-45">
                          {aud.peaks.map((peak, idx) => (
                            <div
                              key={idx}
                              className={`flex-1 rounded-full ${aud.isRecording ? 'bg-rose-300' : 'bg-sky-300'}`}
                              style={{ height: `${peak}%` }}
                            />
                          ))}
                        </div>
                      )}
                      <span className="relative z-10 truncate drop-shadow">{aud.label}</span>
                    </div>
                  ))
                ) : (
                  <span className="text-[10px] text-zinc-600 px-2">MP3 / WAV veya mikrofon kaydı ekleyin</span>
                )}
              </div>

              {/* Playhead */}
              {totalDuration > 0 && (
                <div
                  className="pointer-events-none absolute top-0 bottom-0 w-[2px] bg-amber-400 z-20"
                  style={{ left: `${Math.min(100, (currentTime / totalDuration) * 100)}%` }}
                >
                  <div className="w-3 h-3 -ml-[5px] bg-amber-400 rounded-b-sm" />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <ExportModal
        open={exportOpen}
        onClose={() => onExportOpenChange(false)}
        brandName={brandName}
        projectTitle={projectTitle}
        aspect={aspect}
        totalDuration={totalDuration}
        isExporting={isExporting}
        exportProgress={exportProgress}
        exportError={exportError}
        exportedUrl={exportedUrl}
        exportedFileName={exportedFileName}
        renderHistory={renderHistory}
        onStartExport={handleStartExport}
        onCancelExport={handleCancelExport}
        onDownloadSnapshot={handleDownloadSnapshot}
        onDownloadSrt={handleDownloadSrt}
        onDownloadVtt={handleDownloadVtt}
        onDownloadEdl={handleDownloadEdl}
        onDownloadXml={handleDownloadXml}
        onDownloadWav={handleDownloadWav}
      />

      <ProjectHubModal
        open={projectHubOpen}
        onClose={() => setProjectHubOpen(false)}
        lang={lang}
        onChangeLang={setLang}
        projects={savedProjects}
        hasRecovery={hasRecovery}
        onRestoreRecovery={handleRestoreRecovery}
        onCreateBlank={() => {
          pushHistory();
          setProjectTitle('Boş Proje');
          setClips([]);
          setSubtitles([]);
          setAudioClips([]);
          setOverlays([]);
          setMarkers([]);
          setSelectedClipId('');
          setCurrentTime(0);
          showNotice('Boş proje oluşturuldu');
        }}
        onCreateFromTemplate={(name, tplAspect, gradeId) => {
          setProjectTitle(name);
          setAspect(tplAspect);
          const preset = LOOK_PRESETS.find((l) => l.id === gradeId);
          if (preset) setGrade(preset.grade);
          showNotice(`"${name}" şablonu uygulandı`);
        }}
        onOpenProjectFile={() => projectFileInputRef.current?.click()}
        onDuplicateProject={(id) => {
          const found = savedProjects.find((p) => p.id === id);
          if (!found) return;
          setSavedProjects((prev) => [
            { ...found, id: `proj-${Date.now()}`, title: `${found.title} (Kopya)`, updatedAt: new Date().toISOString() },
            ...prev,
          ]);
        }}
        onRenameProject={(id, newTitle) => {
          setSavedProjects((prev) => prev.map((p) => (p.id === id ? { ...p, title: newTitle } : p)));
        }}
        onDeleteProject={(id) => setSavedProjects((prev) => prev.filter((p) => p.id !== id))}
        onSaveCurrentSnapshot={() => {
          setSavedProjects((prev) => [
            {
              id: `proj-${Date.now()}`,
              title: projectTitle || 'Yeni Kurgu Projesi',
              aspect,
              clipCount: clips.length,
              durationSec: totalDuration,
              updatedAt: new Date().toISOString(),
            },
            ...prev,
          ]);
          showNotice('Proje geçmişe kaydedildi');
        }}
      />

      <ThumbnailStudioModal
        open={thumbnailOpen}
        onClose={() => setThumbnailOpen(false)}
        defaultImageUrl={inspectedClip?.thumbnail || ''}
        projectTitle={projectTitle}
      />
    </div>
  );
}
