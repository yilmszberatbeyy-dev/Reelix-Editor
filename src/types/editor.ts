export type AspectPreset = '16:9' | '9:16' | '4:5' | '1:1';
export type CaptionStyle = 'minimal' | 'bold' | 'cinematic';
export type FitMode = 'cover' | 'contain';
export type MediaKind = 'video' | 'image';
export type AppLang = 'tr' | 'en';

export type TransitionType =
  | 'cut'
  | 'fade'
  | 'dip-black'
  | 'dip-white'
  | 'slide'
  | 'wipe'
  | 'zoom'
  | 'blur'
  | 'flash'
  | 'spin'
  | 'circle'
  | 'split'
  | 'push'
  | 'glitch'
  | 'film-burn'
  | 'rotate-3d';

export type VideoEffectType =
  | 'vignette'
  | 'grain'
  | 'vhs'
  | 'glitch'
  | 'rgb-split'
  | 'glow'
  | 'light-leak'
  | 'sharpen'
  | 'mono'
  | 'vintage'
  | 'shake'
  | 'zoom-pulse'
  | 'blur'
  | 'pixelate'
  | 'mirror'
  | 'kaleidoscope'
  | 'color-invert'
  | 'neon'
  | 'film-burn'
  | 'lens-flare';

export type MaskShape = 'none' | 'rect' | 'circle' | 'ellipse';
export type BlendModeType = 'source-over' | 'screen' | 'multiply' | 'overlay' | 'difference' | 'lighten';
export type ScopeMode = 'none' | 'zebra' | 'false-color';
export type KeyframeEasing = 'linear' | 'ease-in' | 'ease-out' | 'ease-in-out';

export interface ActiveEffect {
  type: VideoEffectType;
  intensity: number; // 0..100
  enabled: boolean;
}

export interface SpeedCurvePoint {
  t: number; // 0..1 normalized clip progress
  speed: number; // 0.1..5.0
}

export type SpeedPresetId = 'none' | 'montage' | 'hero' | 'bullet' | 'jumper' | 'flash-in';

export interface ChromaKeyConfig {
  enabled: boolean;
  color: string; // hex e.g. '#00b140'
  tolerance: number; // 10..120
}

export interface MaskConfig {
  shape: MaskShape;
  feather: number; // 0..60
  invert: boolean;
  scale: number; // 30..130 (%)
}

export interface CropConfig {
  top: number;    // 0..35 (%)
  right: number;  // 0..35 (%)
  bottom: number; // 0..35 (%)
  left: number;   // 0..35 (%)
}

export interface KeyframePoint {
  id: string;
  timeNorm: number; // 0..1 within clip
  scale: number;    // 60..200 (%)
  opacity: number;  // 0..1
  rotation: number; // -180..180 deg
  offsetX: number;  // -0.4..0.4 frac
  offsetY: number;  // -0.4..0.4 frac
  easing: KeyframeEasing;
}

export type OverlayKind = 'emoji' | 'shape' | 'arrow' | 'lower-third' | 'badge';

export interface OverlayItem {
  id: string;
  kind: OverlayKind;
  label: string;
  content: string; // emoji char, shape id ('rect'|'circle'|'triangle'|'line'), or text
  subtext?: string;
  startSec: number;
  endSec: number;
  x: number; // 0..100 (%)
  y: number; // 0..100 (%)
  size: number; // 24..220 px relative
  rotation: number; // deg
  color: string;
  opacity: number; // 0..1
}

export interface LutProfile {
  name: string;
  exposureMul: number;
  contrastMul: number;
  saturationMul: number;
  warmthShift: number;
  tintShift: number;
}

export interface ColorGrade {
  exposure: number;    // 50..160 (%)
  brightness: number;  // 50..150 (%)
  contrast: number;    // 50..180 (%)
  saturation: number;  // 0..200 (%)
  warmth: number;      // -40..50
  tint: number;        // -40..40 (hue rotate deg)
  highlights: number;  // -50..50
  shadows: number;     // -50..50
  vignette: number;    // 0..100
  blur: number;        // 0..12 (px)
}

export interface SubtitleStyleConfig {
  fontFamily: 'Bricolage Grotesque' | 'DM Sans' | 'JetBrains Mono';
  fontSizeScale: number; // 0.7..1.6
  color: string;
  bgOpacity: number;     // 0..1
  strokeWidth: number;   // 0..6
  letterSpacing: number; // 0..6
  animation: 'none' | 'fade' | 'slide-up' | 'typewriter';
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  align?: 'left' | 'center' | 'right';
  verticalPos?: 'top' | 'middle' | 'bottom';
  rotation?: number; // -20..20 deg
}

export interface TimelineMarker {
  id: string;
  timeSec: number;
  label: string;
  color: string;
}

export interface EditorClip {
  id: string;
  label: string;
  fileName: string;
  kind: MediaKind;
  src: string;
  thumbnail: string;
  startSec: number;
  durationSec: number;
  sourceStartSec: number;
  sourceDurationSec: number;
  width: number;
  height: number;
  fps: string;
  codec: string;
  color: string;
  volume: number; // 0..1
  muted?: boolean;
  speed?: number; // 0.1..8
  speedCurve?: SpeedCurvePoint[];
  speedPreset?: SpeedPresetId;
  transitionIn?: TransitionType;
  transitionDuration?: number; // 0.2..2.0
  rotation?: number; // deg
  flipX?: boolean;
  flipY?: boolean;
  opacity?: number; // 0..1
  offsetX?: number; // -0.4..0.4 frac
  offsetY?: number; // -0.4..0.4 frac
  blendMode?: BlendModeType;
  mask?: MaskConfig;
  crop?: CropConfig;
  keyframes?: KeyframePoint[];
  isFreezeFrame?: boolean;
  isDemo?: boolean;
}

export interface AudioTrackClip {
  id: string;
  label: string;
  fileName: string;
  src: string;
  startSec: number;
  durationSec: number;
  sourceDurationSec: number;
  volume: number; // 0..1
  fadeInSec?: number;
  fadeOutSec?: number;
  peaks?: number[]; // normalized 10..100 waveform bars
  isRecording?: boolean;
  isGenerated?: boolean;
}

export interface AudioMixerConfig {
  bassBoost: number;   // 0..15 dB
  trebleBoost: number; // -10..12 dB
  masterVolume: number; // 0..1.5
  pan: number;         // -1..1 (Left..Right)
  mono: boolean;
}

export interface SubtitleSegment {
  id: string;
  startSec: number;
  endSec: number;
  speaker: string;
  text: string;
}

export interface MediaLibraryItem {
  id: string;
  label: string;
  fileName: string;
  kind: MediaKind | 'audio';
  src: string;
  thumbnail: string;
  durationSec: number;
  width: number;
  height: number;
  fps: string;
  codec: string;
  fileSizeBytes?: number;
  favorite?: boolean;
  tags?: string[];
  peaks?: number[];
  isDemo?: boolean;
}

export interface EditorHistorySnapshot {
  clips: EditorClip[];
  subtitles: SubtitleSegment[];
  audioClips: AudioTrackClip[];
  markers?: TimelineMarker[];
  overlays?: OverlayItem[];
}

export interface SavedProjectSummary {
  id: string;
  title: string;
  description?: string;
  aspect: AspectPreset;
  targetFps?: number;
  clipCount: number;
  durationSec: number;
  updatedAt: string;
  thumbnail?: string;
}

export interface RenderHistoryItem {
  id: string;
  fileName: string;
  resolution: string;
  fps: number;
  createdAt: string;
  sizeLabel: string;
}

export const DEFAULT_GRADE: ColorGrade = {
  exposure: 102,
  brightness: 100,
  contrast: 106,
  saturation: 104,
  warmth: 4,
  tint: 0,
  highlights: 0,
  shadows: 0,
  vignette: 0,
  blur: 0,
};

export const DEFAULT_SUBTITLE_STYLE: SubtitleStyleConfig = {
  fontFamily: 'Bricolage Grotesque',
  fontSizeScale: 1,
  color: '#FFFFFF',
  bgOpacity: 0.78,
  strokeWidth: 0,
  letterSpacing: 0,
  animation: 'fade',
  bold: true,
  italic: false,
  underline: false,
  align: 'center',
  verticalPos: 'bottom',
  rotation: 0,
};

export const DEFAULT_AUDIO_MIXER: AudioMixerConfig = {
  bassBoost: 0,
  trebleBoost: 0,
  masterVolume: 1,
  pan: 0,
  mono: false,
};

export const DEFAULT_MASK: MaskConfig = {
  shape: 'none',
  feather: 0,
  invert: false,
  scale: 85,
};

export const DEFAULT_CROP: CropConfig = {
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
};

export const DEFAULT_CHROMA_KEY: ChromaKeyConfig = {
  enabled: false,
  color: '#00b140',
  tolerance: 62,
};

export const LOOK_PRESETS: { id: string; name: string; grade: ColorGrade }[] = [
  {
    id: 'natural',
    name: 'Doğal',
    grade: { ...DEFAULT_GRADE, exposure: 100, contrast: 100, saturation: 100, warmth: 0 },
  },
  {
    id: 'portra',
    name: 'Portra Sıcak',
    grade: { ...DEFAULT_GRADE, exposure: 105, contrast: 106, saturation: 112, warmth: 16, vignette: 12 },
  },
  {
    id: 'cinema',
    name: 'Sinematik',
    grade: { ...DEFAULT_GRADE, exposure: 95, contrast: 126, saturation: 108, warmth: 8, tint: -6, vignette: 28 },
  },
  {
    id: 'night',
    name: 'Soğuk Gece',
    grade: { ...DEFAULT_GRADE, exposure: 92, contrast: 118, saturation: 88, warmth: -18, tint: -10, vignette: 32 },
  },
  {
    id: 'mono',
    name: 'Siyah Beyaz',
    grade: { ...DEFAULT_GRADE, exposure: 102, contrast: 132, saturation: 0, warmth: 0, vignette: 24 },
  },
  {
    id: 'vintage',
    name: 'Retro Film',
    grade: { ...DEFAULT_GRADE, exposure: 99, contrast: 96, saturation: 80, warmth: 24, vignette: 36 },
  },
  {
    id: 'teal-orange',
    name: 'Turkuaz & Amber',
    grade: { ...DEFAULT_GRADE, exposure: 98, contrast: 122, saturation: 118, warmth: 12, tint: -14, vignette: 22 },
  },
  {
    id: 'crisp-clean',
    name: 'Keskin Temiz',
    grade: { ...DEFAULT_GRADE, exposure: 106, brightness: 103, contrast: 114, saturation: 106, warmth: -2 },
  },
];

export const TRANSITION_OPTIONS: {
  id: TransitionType;
  label: string;
  desc: string;
}[] = [
  { id: 'cut', label: 'Kesme', desc: 'Anında doğrudan geçiş' },
  { id: 'fade', label: 'Çapraz Erime', desc: 'İki sahneyi yumuşak birleştirir' },
  { id: 'dip-black', label: 'Siyaha İniş', desc: 'Karanlıktan yeni sahneye geçer' },
  { id: 'dip-white', label: 'Beyaza Çıkış', desc: 'Parlak ışıkla sahne değiştirir' },
  { id: 'slide', label: 'Kaydır', desc: 'Sahneyi yatay eksende iter' },
  { id: 'wipe', label: 'Süpür (Wipe)', desc: 'Soldan sağa keskin perde geçişi' },
  { id: 'zoom', label: 'Zoom Geçiş', desc: 'Derinlikli yakınlaşma geçişi' },
  { id: 'blur', label: 'Bulanık Geçiş', desc: 'Odak dışı yumuşak geçiş' },
  { id: 'flash', label: 'Flaş Patlama', desc: 'Kısa parlama ve hızlı giriş' },
  { id: 'spin', label: 'Dönüş (Spin)', desc: 'Dinamik açılı sahne dönüşü' },
  { id: 'circle', label: 'Daire Açılış', desc: 'Merkezden büyüyen iris geçişi' },
  { id: 'split', label: 'Ortadan Böl', desc: 'Perde gibi iki yana açılır' },
  { id: 'push', label: 'Yukarı İt', desc: 'Dikey eksende yeni sahneyi iter' },
  { id: 'glitch', label: 'Glitch Geçiş', desc: 'Dijital bozulmalı keskin geçiş' },
  { id: 'film-burn', label: 'Film Yanığı', desc: 'Sıcak amber yanık parlaması' },
  { id: 'rotate-3d', label: '3B Çevirme', desc: 'Perspektifli yatay dönme geçişi' },
];

export const EFFECT_CATALOG: {
  type: VideoEffectType;
  label: string;
  category: 'cinematic' | 'retro' | 'light' | 'motion' | 'basic';
  defaultIntensity: number;
  previewFilter: string;
  desc: string;
}[] = [
  {
    type: 'vignette',
    label: 'Vinyet',
    category: 'cinematic',
    defaultIntensity: 48,
    previewFilter: 'contrast(108%) brightness(92%)',
    desc: 'Kenarları yumuşakça karartır',
  },
  {
    type: 'grain',
    label: 'Film Gren',
    category: 'retro',
    defaultIntensity: 42,
    previewFilter: 'contrast(110%) saturate(85%)',
    desc: 'Analog sinema dokusu ekler',
  },
  {
    type: 'vhs',
    label: 'VHS Kaset',
    category: 'retro',
    defaultIntensity: 60,
    previewFilter: 'saturate(118%) contrast(94%) sepia(18%)',
    desc: 'Tarama çizgileri ve retro ton',
  },
  {
    type: 'glitch',
    label: 'Glitch',
    category: 'motion',
    defaultIntensity: 55,
    previewFilter: 'contrast(124%) saturate(135%)',
    desc: 'Dijital bozulma ve kayma',
  },
  {
    type: 'rgb-split',
    label: 'RGB Split',
    category: 'light',
    defaultIntensity: 50,
    previewFilter: 'saturate(145%) contrast(112%)',
    desc: 'Kırmızı-mavi renk ayrışması',
  },
  {
    type: 'glow',
    label: 'Yumuşak Parıltı',
    category: 'light',
    defaultIntensity: 45,
    previewFilter: 'brightness(114%) contrast(96%)',
    desc: 'Parlak alanlara ışık halesi',
  },
  {
    type: 'light-leak',
    label: 'Işık Sızıntısı',
    category: 'light',
    defaultIntensity: 52,
    previewFilter: 'sepia(22%) brightness(110%) saturate(125%)',
    desc: 'Sıcak sinematik kenar ışığı',
  },
  {
    type: 'mono',
    label: 'Siyah Beyaz',
    category: 'cinematic',
    defaultIntensity: 100,
    previewFilter: 'grayscale(100%) contrast(124%)',
    desc: 'Klasik monokrom görünüm',
  },
  {
    type: 'vintage',
    label: 'Eski Film',
    category: 'retro',
    defaultIntensity: 65,
    previewFilter: 'sepia(55%) contrast(96%) brightness(96%)',
    desc: 'Sararmış arşiv film tonu',
  },
  {
    type: 'sharpen',
    label: 'Keskinleştir',
    category: 'basic',
    defaultIntensity: 45,
    previewFilter: 'contrast(122%) saturate(108%)',
    desc: 'Detay ve kenar kontrastı',
  },
  {
    type: 'blur',
    label: 'Bulanıklık',
    category: 'basic',
    defaultIntensity: 35,
    previewFilter: 'blur(2px)',
    desc: 'Arka plan ve rüya hissi',
  },
  {
    type: 'shake',
    label: 'Kamera Sarsıntısı',
    category: 'motion',
    defaultIntensity: 40,
    previewFilter: 'contrast(105%)',
    desc: 'Elde çekim dinamizmi',
  },
  {
    type: 'zoom-pulse',
    label: 'Ritim Zoom',
    category: 'motion',
    defaultIntensity: 42,
    previewFilter: 'brightness(104%) contrast(106%)',
    desc: 'Hafif nefes alan yakınlaşma',
  },
  {
    type: 'pixelate',
    label: 'Piksel / Mozaik',
    category: 'retro',
    defaultIntensity: 55,
    previewFilter: 'contrast(115%) saturate(110%)',
    desc: 'Retro blok ve mozaik dokusu',
  },
  {
    type: 'mirror',
    label: 'Ayna',
    category: 'motion',
    defaultIntensity: 100,
    previewFilter: 'contrast(106%)',
    desc: 'Yatay simetrik ayna görünümü',
  },
  {
    type: 'kaleidoscope',
    label: 'Kaleydoskop',
    category: 'motion',
    defaultIntensity: 100,
    previewFilter: 'saturate(130%) contrast(112%)',
    desc: '4 yönlü geometrik yansıma',
  },
  {
    type: 'color-invert',
    label: 'Negatif / Ters Renk',
    category: 'basic',
    defaultIntensity: 100,
    previewFilter: 'invert(100%)',
    desc: 'Renkleri tersine çevirir',
  },
  {
    type: 'neon',
    label: 'Neon Işık',
    category: 'light',
    defaultIntensity: 62,
    previewFilter: 'saturate(220%) contrast(135%) brightness(108%)',
    desc: 'Canlı pembe-turkuaz neon atmosferi',
  },
  {
    type: 'film-burn',
    label: 'Film Yanığı',
    category: 'cinematic',
    defaultIntensity: 58,
    previewFilter: 'sepia(38%) contrast(112%) brightness(108%)',
    desc: 'Analog film kenar yanığı',
  },
  {
    type: 'lens-flare',
    label: 'Mercek Parlaması',
    category: 'light',
    defaultIntensity: 54,
    previewFilter: 'brightness(112%) contrast(105%)',
    desc: 'Sinematik güneş / ışık yansıması',
  },
];

export const SPEED_PRESETS: {
  id: SpeedPresetId;
  label: string;
  points: SpeedCurvePoint[];
}[] = [
  {
    id: 'none',
    label: 'Sabit',
    points: [
      { t: 0, speed: 1 },
      { t: 0.5, speed: 1 },
      { t: 1, speed: 1 },
    ],
  },
  {
    id: 'montage',
    label: 'Montaj',
    points: [
      { t: 0, speed: 1 },
      { t: 0.28, speed: 3.2 },
      { t: 0.58, speed: 0.45 },
      { t: 0.8, speed: 2.2 },
      { t: 1, speed: 1 },
    ],
  },
  {
    id: 'hero',
    label: 'Kahraman Anı',
    points: [
      { t: 0, speed: 1 },
      { t: 0.25, speed: 2.8 },
      { t: 0.5, speed: 0.35 },
      { t: 0.78, speed: 2.6 },
      { t: 1, speed: 1 },
    ],
  },
  {
    id: 'bullet',
    label: 'Ağır Çekim',
    points: [
      { t: 0, speed: 1.5 },
      { t: 0.35, speed: 0.3 },
      { t: 0.65, speed: 0.3 },
      { t: 1, speed: 1.5 },
    ],
  },
  {
    id: 'jumper',
    label: 'Zıplama',
    points: [
      { t: 0, speed: 0.7 },
      { t: 0.45, speed: 3.6 },
      { t: 1, speed: 0.8 },
    ],
  },
  {
    id: 'flash-in',
    label: 'Hızlı Giriş',
    points: [
      { t: 0, speed: 3.5 },
      { t: 0.32, speed: 1 },
      { t: 1, speed: 1 },
    ],
  },
];

export const PROJECT_TEMPLATES: {
  id: string;
  name: string;
  aspect: AspectPreset;
  desc: string;
  defaultGradeId: string;
}[] = [
  {
    id: 'tpl-reels',
    name: 'Reels / Shorts Hızlı Kurgu',
    aspect: '9:16',
    desc: '9:16 dikey tuval, güvenli alan kılavuzu ve vurgulu Türkçe altyazı.',
    defaultGradeId: 'cinema',
  },
  {
    id: 'tpl-youtube',
    name: 'YouTube Geniş Ekran',
    aspect: '16:9',
    desc: '16:9 sinematik kadraj, çok kanallı ses ve dengeli doğal renk.',
    defaultGradeId: 'natural',
  },
  {
    id: 'tpl-insta',
    name: 'Instagram Akış Postu',
    aspect: '4:5',
    desc: '4:5 dikey akış oranı, sıcak Portra tonu ve temiz başlık düzeni.',
    defaultGradeId: 'portra',
  },
  {
    id: 'tpl-square',
    name: 'Kare Tanıtım Videosu',
    aspect: '1:1',
    desc: '1:1 dengeli sosyal medya karesi, keskin kontrast ve altyazı hazır.',
    defaultGradeId: 'teal-orange',
  },
];
