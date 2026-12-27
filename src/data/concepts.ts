export type StudioView =
  | 'home'
  | 'hybrid'
  | 'website'
  | 'gallery'
  | 'pro-nle'
  | 'vertical'
  | 'editorial'
  | 'color-node';

export const MEDIA_ASSETS = {
  nightCar: '/src/assets/images/frame_cinema_night_1798272539143.jpg',
  verticalBarista: '/src/assets/images/frame_vertical_creator_1798272537606.jpg',
  editorialWood: '/src/assets/images/frame_editorial_doc_1798272540616.jpg',
  droneCoast: '/src/assets/images/frame_broll_drone_1798272540290.jpg',
  audioMixer: '/src/assets/images/frame_broll_sound_1798272539532.jpg',
  editorInterview: '/src/assets/images/frame_broll_portrait_1798272538874.jpg',
  siteHeroDesk: '/src/assets/images/kesit_site_hero_desk_1798299124300.jpg',
  siteStudioLight: '/src/assets/images/kesit_site_studio_light_1798299124729.jpg',
  siteMobileCreator: '/src/assets/images/kesit_site_mobile_creator_1798299123675.jpg',
} as const;

export interface NameIdea {
  name: string;
  vibe: string;
}

export const NAME_IDEAS: NameIdea[] = [
  { name: 'Reelix Editor', vibe: 'Seçilen ana marka' },
  { name: 'Kadraj', vibe: 'Sinematik ve güçlü' },
  { name: 'Kesit', vibe: 'Kısa ve akılda kalıcı' },
  { name: 'Sahne', vibe: 'Sinematik Türkçe' },
  { name: 'Kare Studio', vibe: 'Profesyonel ve net' },
  { name: 'Bant', vibe: 'Analog kurgu ruhu' },
];

export interface ConceptCardInfo {
  id: Exclude<StudioView, 'gallery' | 'website'>;
  index: string;
  title: string;
  subtitle: string;
  mood: string;
  focus: string;
  timelineStyle: string;
  targetUser: string;
  keyPanel: string;
  themeLabel: string;
  accentHex: string;
  surfaceHex: string;
  isLight?: boolean;
  previewImage: string;
  description: string;
}

export const CONCEPT_CARDS: ConceptCardInfo[] = [
  {
    id: 'pro-nle',
    index: '01',
    title: 'Klasik Çok Kanallı Kurgu',
    subtitle: 'Pro NLE',
    mood: 'Koyu kömür · Kehribar vurgu',
    focus: 'Belgesel, YouTube, uzun metraj',
    timelineStyle: 'Çok katmanlı (V1-V2, A1-A2, Altyazı)',
    targetUser: 'Deneyimli kurgucular ve ekipler',
    keyPanel: 'Medya Havuzu + Denetleyici',
    themeLabel: 'Koyu stüdyo (#0E0F12)',
    accentHex: '#E89D24',
    surfaceHex: '#15171C',
    previewImage: MEDIA_ASSETS.nightCar,
    description:
      'Geleneksel masaüstü kurgu düzeni: solda medya havuzu, ortada hassas monitör, sağda anlık renk ve dönüşüm ayarları, altta çok kanallı zaman çizelgesi.',
  },
  {
    id: 'vertical',
    index: '02',
    title: 'Sosyal & Dikey Stüdyo',
    subtitle: 'Reels / Shorts',
    mood: 'Koyu arduvaz · Mercan vurgu',
    focus: 'Dikey içerik, hızlı altyazı ve kesim',
    timelineStyle: 'Manyetik tek şerit sahne bloğu',
    targetUser: 'İçerik üreticileri ve sosyal medya',
    keyPanel: 'Metinle Kurgu + Güvenli Alan',
    themeLabel: 'Koyu stüdyo (#111216)',
    accentHex: '#EF533A',
    surfaceHex: '#181A20',
    previewImage: MEDIA_ASSETS.verticalBarista,
    description:
      '9:16 dikey tuval odaklı modern stüdyo. Konuşma metnine tıklayarak görüntüye atlama, canlı altyazı stilleri ve platform güvenli alan kılavuzları.',
  },
  {
    id: 'editorial',
    index: '03',
    title: 'Aydınlık Editoryal Kurgu',
    subtitle: 'Minimalist',
    mood: 'Sıcak kağıt beyazı · Kobalt vurgu',
    focus: 'Hikâye akışı, sunum, sakin kurgu',
    timelineStyle: 'Sade tek bant film şeridi',
    targetUser: 'Yeni başlayanlar ve sade çalışma sevenler',
    keyPanel: 'Sahne Listesi + Bölüm Kartları',
    themeLabel: 'Aydınlık tema (#F4F3EF)',
    accentHex: '#1D4ED8',
    surfaceHex: '#FFFFFF',
    isLight: true,
    previewImage: MEDIA_ASSETS.editorialWood,
    description:
      'Koyu stüdyolara alternatif, göz yormayan gündüz arayüzü. Solda numaralı sahne listesi, geniş beyaz boşlukta temiz önizleme ve sade geçiş ayarları.',
  },
  {
    id: 'color-node',
    index: '04',
    title: 'Renk & Düğüm Laboratuvarı',
    subtitle: 'Color & Node',
    mood: 'Derin obsidyen · Turkuaz vurgu',
    focus: 'Renk düzenleme, LUT ve efekt zinciri',
    timelineStyle: 'Anahtar kare ve sahne seçici',
    targetUser: 'Renk uzmanları ve görsel yönetmenler',
    keyPanel: 'Renk Tekerleri + Düğüm Akışı',
    themeLabel: 'Koyu stüdyo (#0B0C0F)',
    accentHex: '#22B3B8',
    surfaceHex: '#12151B',
    previewImage: MEDIA_ASSETS.droneCoast,
    description:
      'İki ekranlı karşılaştırmalı önizleme, tıklanabilir düğüm (node) ağacı, etkileşimli Lift / Gamma / Gain renk tekerleri ve canlı RGB histogram.',
  },
];

export interface TimelineClip {
  id: string;
  label: string;
  fileName: string;
  image: string;
  startSec: number;
  durationSec: number;
  resolution: string;
  fps: string;
  codec: string;
  note: string;
  color: string;
}

export const INITIAL_CLIPS: TimelineClip[] = [
  {
    id: 'clip-1',
    label: 'Gece Sürüşü Açılış',
    fileName: 'A001_Gece_Surus.mov',
    image: MEDIA_ASSETS.nightCar,
    startSec: 0,
    durationSec: 12,
    resolution: '3840 × 2160',
    fps: '24 fps',
    codec: 'ProRes 422',
    note: 'Yağmurlu cadde, ıslak asfalt yansımaları güçlü.',
    color: '#3B6E8C',
  },
  {
    id: 'clip-2',
    label: 'Kıyı Drone Geçişi',
    fileName: 'D004_Kiyi_Gunbatimi.mp4',
    image: MEDIA_ASSETS.droneCoast,
    startSec: 12,
    durationSec: 10,
    resolution: '3840 × 2160',
    fps: '60 fps',
    codec: 'H.265 10-bit',
    note: 'Altın saat ışığı, yavaş yatay kaydırma.',
    color: '#8C6239',
  },
  {
    id: 'clip-3',
    label: 'Yönetmen Röportaj',
    fileName: 'B012_Roportaj_Ana.mov',
    image: MEDIA_ASSETS.editorInterview,
    startSec: 22,
    durationSec: 14,
    resolution: '4096 × 2160',
    fps: '25 fps',
    codec: 'BRAW 8:1',
    note: 'Yumuşak yan ışık, cilt tonu dengelenmeli.',
    color: '#4E6B50',
  },
  {
    id: 'clip-4',
    label: 'Atölye Detay',
    fileName: 'A009_Atolye_Mese.mov',
    image: MEDIA_ASSETS.editorialWood,
    startSec: 36,
    durationSec: 9,
    resolution: '3840 × 2160',
    fps: '24 fps',
    codec: 'ProRes 422',
    note: 'Gün ışığı yüksek, doğal ahşap dokusu.',
    color: '#6C5D4F',
  },
  {
    id: 'clip-5',
    label: 'Ses Miksaj Kapanış',
    fileName: 'C003_Mikser_Makro.mov',
    image: MEDIA_ASSETS.audioMixer,
    startSec: 45,
    durationSec: 9,
    resolution: '1920 × 1080',
    fps: '50 fps',
    codec: 'H.264',
    note: 'VU metre hareketiyle kapanış karartması.',
    color: '#68507A',
  },
];

export interface TranscriptSegment {
  id: string;
  startSec: number;
  endSec: number;
  speaker: string;
  text: string;
  image: string;
}

export const VERTICAL_TRANSCRIPT: TranscriptSegment[] = [
  {
    id: 'tr-1',
    startSec: 0,
    endSec: 6,
    speaker: 'Anlatıcı',
    text: 'İyi bir sabah kahvesinin sırrı, sütü döktüğünüz son beş saniyede saklı.',
    image: MEDIA_ASSETS.verticalBarista,
  },
  {
    id: 'tr-2',
    startSec: 6,
    endSec: 12,
    speaker: 'Anlatıcı',
    text: 'Işığı doğru yakaladığınızda en sade an bile sinema karesine dönüşüyor.',
    image: MEDIA_ASSETS.editorialWood,
  },
  {
    id: 'tr-3',
    startSec: 12,
    endSec: 18,
    speaker: 'Anlatıcı',
    text: 'Şehrin akşam ritmi başladığında kamera sadece sesi takip eder.',
    image: MEDIA_ASSETS.nightCar,
  },
  {
    id: 'tr-4',
    startSec: 18,
    endSec: 24,
    speaker: 'Anlatıcı',
    text: 'Kurguda her kesme bir nefes gibidir; ne erken ne de geç olmalı.',
    image: MEDIA_ASSETS.audioMixer,
  },
];

export function formatTimecode(seconds: number, fps = 24): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const frames = Math.floor((safe % 1) * fps);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `00:${pad(mins)}:${pad(secs)}:${pad(frames)}`;
}

export function formatShortTime(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
