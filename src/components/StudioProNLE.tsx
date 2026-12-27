import { useEffect, useMemo, useState } from 'react';
import {
  Eye,
  EyeOff,
  Film,
  Grid,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Scissors,
  Search,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Unlock,
  Volume2,
  VolumeX,
  ZoomIn,
} from 'lucide-react';
import {
  INITIAL_CLIPS,
  MEDIA_ASSETS,
  formatShortTime,
  formatTimecode,
  type TimelineClip,
} from '../data/concepts';
import { MediaFrame } from './MediaFrame';

interface StudioProNLEProps {
  brandName: string;
}

const WAVEFORM_A1 = [
  18, 42, 68, 35, 74, 88, 52, 30, 62, 79, 44, 22, 58, 84, 70, 38, 65, 92, 48, 28,
  54, 76, 36, 18, 60, 82, 46, 72, 90, 56, 32, 48, 66, 40, 24, 52, 78, 44, 68, 86,
  50, 34, 64, 74, 42, 20, 56, 80, 46, 30, 62, 72, 38, 24, 48, 64, 36, 22, 40, 28,
];

export function StudioProNLE({ brandName }: StudioProNLEProps) {
  const [clips, setClips] = useState<TimelineClip[]>(INITIAL_CLIPS);
  const [selectedClipId, setSelectedClipId] = useState<string>(INITIAL_CLIPS[0].id);
  const [currentTime, setCurrentTime] = useState<number>(6.5);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [leftTab, setLeftTab] = useState<'media' | 'effects' | 'audio'>('media');
  const [rightTab, setRightTab] = useState<'color' | 'transform' | 'info'>('color');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showSafeGuides, setShowSafeGuides] = useState<boolean>(false);
  const [timelineZoom, setTimelineZoom] = useState<number>(100);

  // Track controls
  const [v1Visible, setV1Visible] = useState(true);
  const [a1Muted, setA1Muted] = useState(false);
  const [a2Muted, setA2Muted] = useState(false);
  const [v1Locked, setV1Locked] = useState(false);

  // Live grading parameters
  const [exposure, setExposure] = useState(104);
  const [contrast, setContrast] = useState(108);
  const [saturation, setSaturation] = useState(105);
  const [warmth, setWarmth] = useState(8);
  const [scale, setScale] = useState(100);

  const totalDuration = useMemo(
    () => clips.reduce((acc, c) => Math.max(acc, c.startSec + c.durationSec), 0) || 54,
    [clips],
  );

  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      setCurrentTime((prev) => (prev + 0.1 >= totalDuration ? 0 : +(prev + 0.1).toFixed(2)));
    }, 100);
    return () => window.clearInterval(id);
  }, [isPlaying, totalDuration]);

  const activeClip = useMemo(() => {
    return (
      clips.find((c) => currentTime >= c.startSec && currentTime < c.startSec + c.durationSec) ||
      clips[0]
    );
  }, [clips, currentTime]);

  const inspectedClip = useMemo(
    () => clips.find((c) => c.id === selectedClipId) || activeClip,
    [clips, selectedClipId, activeClip],
  );

  const filteredClips = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return clips;
    return clips.filter(
      (c) => c.label.toLowerCase().includes(q) || c.fileName.toLowerCase().includes(q),
    );
  }, [clips, searchQuery]);

  const cssFilter = `brightness(${exposure}%) contrast(${contrast}%) saturate(${saturation}%) sepia(${Math.max(
    0,
    warmth,
  )}%) hue-rotate(${warmth < 0 ? warmth * 1.8 : 0}deg)`;

  const handleSplitAtPlayhead = () => {
    if (v1Locked) return;
    const target = clips.find(
      (c) => currentTime > c.startSec + 1 && currentTime < c.startSec + c.durationSec - 1,
    );
    if (!target) return;
    const splitOffset = +(currentTime - target.startSec).toFixed(1);
    const firstPart: TimelineClip = {
      ...target,
      durationSec: splitOffset,
    };
    const secondPart: TimelineClip = {
      ...target,
      id: `${target.id}-b-${Date.now()}`,
      label: `${target.label} (Parça 2)`,
      startSec: +currentTime.toFixed(1),
      durationSec: +(target.durationSec - splitOffset).toFixed(1),
    };
    setClips((prev) => prev.flatMap((c) => (c.id === target.id ? [firstPart, secondPart] : [c])));
    setSelectedClipId(secondPart.id);
  };

  const handleResetGrade = () => {
    setExposure(100);
    setContrast(100);
    setSaturation(100);
    setWarmth(0);
    setScale(100);
  };

  const handleTimelineClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const nextTime = +(ratio * totalDuration).toFixed(2);
    setCurrentTime(nextTime);
    const hit = clips.find((c) => nextTime >= c.startSec && nextTime < c.startSec + c.durationSec);
    if (hit) setSelectedClipId(hit.id);
  };

  return (
    <div className="flex flex-col h-full min-h-[700px] bg-[#0E0F12] text-zinc-100 select-none">
      {/* Studio Workspace Sub-bar */}
      <div className="h-10 px-4 border-b border-white/[0.08] bg-[#13151A] flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-display font-semibold text-xs text-amber-400 whitespace-nowrap shrink-0">
            {brandName || 'Reelix Editor'}
          </span>
          <span className="text-zinc-600 text-xs">/</span>
          <span className="text-xs text-zinc-200 truncate">Istanbul_Belgesel_Bolum02.prj</span>
          <span className="hidden sm:inline text-xs text-zinc-500 whitespace-nowrap">
            · 3840 × 2160 · 24 fps
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setClips(INITIAL_CLIPS)}
            className="text-xs text-zinc-400 hover:text-zinc-100 px-2 py-1 rounded hover:bg-white/[0.06] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Zaman Çizelgesini Sıfırla
          </button>
          <span className="text-xs text-zinc-500 hidden md:inline whitespace-nowrap">
            {clips.length} klip
          </span>
        </div>
      </div>

      {/* Main Upper Split: Media Bin | Monitor | Inspector */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-[380px] border-b border-white/[0.08]">
        {/* Left: Media Bin */}
        <aside className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-white/[0.08] bg-[#121419] flex flex-col min-h-0">
          <div className="flex items-center border-b border-white/[0.07] px-2 pt-2 gap-1">
            {(
              [
                ['media', 'Medya'],
                ['effects', 'Efektler'],
                ['audio', 'Ses'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setLeftTab(key)}
                className={`px-3 py-2 text-xs font-medium rounded-t-md border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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
            <div className="flex-1 flex flex-col p-3 gap-3 overflow-y-auto studio-scroll">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Klip ara..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-md bg-black/35 border border-white/[0.08] text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-amber-500/60"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {filteredClips.map((clip) => {
                  const active = activeClip.id === clip.id;
                  return (
                    <button
                      key={clip.id}
                      type="button"
                      onClick={() => {
                        setCurrentTime(clip.startSec + 0.1);
                        setSelectedClipId(clip.id);
                      }}
                      className={`text-left rounded-md overflow-hidden border transition-colors cursor-pointer ${
                        active
                          ? 'border-amber-400 bg-amber-500/10'
                          : 'border-white/[0.07] bg-white/[0.02] hover:border-white/[0.2]'
                      }`}
                    >
                      <MediaFrame
                        src={clip.image}
                        alt={clip.label}
                        className="w-full aspect-video"
                      />
                      <div className="p-1.5 space-y-0.5">
                        <div className="text-[11px] font-medium text-zinc-100 truncate">
                          {clip.label}
                        </div>
                        <div className="font-mono text-[10px] text-zinc-500 tabular-nums">
                          {formatShortTime(clip.durationSec)} · {clip.fps}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
              {filteredClips.length === 0 && (
                <p className="text-xs text-zinc-500 py-8 text-center">
                  Aramanızla eşleşen klip bulunamadı.
                </p>
              )}
            </div>
          )}

          {leftTab === 'effects' && (
            <div className="p-3 space-y-1.5 overflow-y-auto studio-scroll">
              {[
                { name: 'Sinematik Kontrast', exp: 96, con: 124, sat: 108, warm: 10 },
                { name: 'Soğuk Gece Tonu', exp: 94, con: 114, sat: 88, warm: -14 },
                { name: 'Altın Saat Sıcak', exp: 106, con: 105, sat: 116, warm: 22 },
                { name: 'Monokrom Belgesel', exp: 102, con: 128, sat: 0, warm: 0 },
              ].map((fx) => (
                <button
                  key={fx.name}
                  type="button"
                  onClick={() => {
                    setExposure(fx.exp);
                    setContrast(fx.con);
                    setSaturation(fx.sat);
                    setWarmth(fx.warm);
                  }}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-md bg-white/[0.03] border border-white/[0.06] hover:border-amber-400/50 text-left transition-colors cursor-pointer"
                >
                  <span className="text-xs font-medium text-zinc-200">{fx.name}</span>
                  <span className="text-[11px] text-amber-400">Uygula</span>
                </button>
              ))}
            </div>
          )}

          {leftTab === 'audio' && (
            <div className="p-3 space-y-2 overflow-y-auto studio-scroll">
              {[
                { title: 'Şehir Yağmur Ambiyans.wav', dur: '02:14', level: '-18 dB' },
                { title: 'Piyano Altlık_Soft.wav', dur: '01:48', level: '-12 dB' },
                { title: 'Röportaj_YakaMikrofonu.wav', dur: '04:02', level: '-6 dB' },
              ].map((track) => (
                <div
                  key={track.title}
                  className="px-3 py-2.5 rounded-md bg-white/[0.03] border border-white/[0.06] space-y-1"
                >
                  <div className="text-xs font-medium text-zinc-200 truncate">{track.title}</div>
                  <div className="font-mono text-[10px] text-zinc-500 tabular-nums">
                    {track.dur} · {track.level}
                  </div>
                </div>
              ))}
            </div>
          )}
        </aside>

        {/* Center: Program Monitor */}
        <section className="lg:col-span-6 bg-[#090A0C] flex flex-col justify-between p-4 gap-3 min-h-[320px]">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span className="truncate">{activeClip.label}</span>
            <span className="font-mono tabular-nums text-zinc-300">
              {formatTimecode(currentTime)}
            </span>
          </div>

          <div className="flex-1 flex items-center justify-center min-h-0">
            <div className="relative w-full max-w-[680px] aspect-video rounded-md overflow-hidden bg-black border border-white/[0.1]">
              {v1Visible ? (
                <MediaFrame
                  src={activeClip.image}
                  alt={activeClip.label}
                  className="w-full h-full"
                  style={{
                    filter: cssFilter,
                    transform: `scale(${scale / 100})`,
                    transition: 'transform 160ms ease-out',
                  }}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs text-zinc-500">
                  V1 kanalı gizlendi
                </div>
              )}

              {showSafeGuides && (
                <div className="pointer-events-none absolute inset-0">
                  <div className="absolute inset-[10%] border border-dashed border-amber-300/60" />
                  <div className="absolute inset-[5%] border border-dashed border-white/30" />
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-5 h-5 border border-white/40 rounded-full" />
                </div>
              )}
            </div>
          </div>

          {/* Transport Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/[0.07]">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCurrentTime(0)}
                title="Başa al"
                className="p-2 rounded-md text-zinc-300 hover:bg-white/[0.08] cursor-pointer"
              >
                <SkipBack className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                title={isPlaying ? 'Duraklat' : 'Oynat'}
                className="p-2 rounded-md bg-amber-500 text-zinc-950 hover:bg-amber-400 transition-colors cursor-pointer"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => setCurrentTime(Math.max(0, totalDuration - 0.5))}
                title="Sona al"
                className="p-2 rounded-md text-zinc-300 hover:bg-white/[0.08] cursor-pointer"
              >
                <SkipForward className="w-4 h-4" />
              </button>
              <span className="font-mono text-xs text-zinc-400 tabular-nums ml-2">
                {formatShortTime(currentTime)} / {formatShortTime(totalDuration)}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleSplitAtPlayhead}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium bg-white/[0.05] border border-white/[0.08] text-zinc-200 hover:border-amber-400/60 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Scissors className="w-3.5 h-3.5" />
                Böl
              </button>
              <button
                type="button"
                onClick={() => setShowSafeGuides((g) => !g)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showSafeGuides
                    ? 'bg-amber-500/18 border-amber-400/50 text-amber-300'
                    : 'bg-white/[0.05] border-white/[0.08] text-zinc-300 hover:text-white'
                }`}
              >
                <Grid className="w-3.5 h-3.5" />
                Kılavuz
              </button>
            </div>
          </div>
        </section>

        {/* Right: Inspector */}
        <aside className="lg:col-span-3 border-t lg:border-t-0 lg:border-l border-white/[0.08] bg-[#121419] flex flex-col">
          <div className="flex items-center border-b border-white/[0.07] px-2 pt-2 gap-1">
            {(
              [
                ['color', 'Renk'],
                ['transform', 'Dönüşüm'],
                ['info', 'Bilgi'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setRightTab(key)}
                className={`px-3 py-2 text-xs font-medium rounded-t-md border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  rightTab === key
                    ? 'text-amber-300 border-amber-400 bg-white/[0.03]'
                    : 'text-zinc-400 border-transparent hover:text-zinc-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="p-4 flex-1 space-y-5 overflow-y-auto studio-scroll">
            {rightTab === 'color' && (
              <>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-200">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-amber-400" />
                    Temel Denge
                  </span>
                  <button
                    type="button"
                    onClick={handleResetGrade}
                    className="inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-amber-300 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Sıfırla
                  </button>
                </div>

                {[
                  { label: 'Pozlama', val: exposure, min: 60, max: 145, unit: '%', set: setExposure },
                  { label: 'Kontrast', val: contrast, min: 60, max: 150, unit: '%', set: setContrast },
                  { label: 'Doygunluk', val: saturation, min: 0, max: 180, unit: '%', set: setSaturation },
                  { label: 'Sıcaklık', val: warmth, min: -25, max: 35, unit: '', set: setWarmth },
                ].map((ctrl) => (
                  <div key={ctrl.label} className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-zinc-400">{ctrl.label}</span>
                      <span className="font-mono text-zinc-200 tabular-nums">
                        {ctrl.val}
                        {ctrl.unit}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={ctrl.min}
                      max={ctrl.max}
                      value={ctrl.val}
                      onChange={(e) => ctrl.set(Number(e.target.value))}
                      className="w-full studio-slider"
                      style={{ ['--slider-accent' as string]: '#e89d24' }}
                    />
                  </div>
                ))}
              </>
            )}

            {rightTab === 'transform' && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-zinc-400">Yakınlaştırma</span>
                    <span className="font-mono text-zinc-200 tabular-nums">{scale}%</span>
                  </div>
                  <input
                    type="range"
                    min={80}
                    max={150}
                    value={scale}
                    onChange={(e) => setScale(Number(e.target.value))}
                    className="w-full studio-slider"
                    style={{ ['--slider-accent' as string]: '#e89d24' }}
                  />
                </div>
                <p className="text-xs text-zinc-500 leading-relaxed">
                  Aktif kare üzerinde canlı ölçekleme uygulanır. Diğer kadraj ve dönüşüm ayarları buradan yönetilir.
                </p>
              </div>
            )}

            {rightTab === 'info' && (
              <div className="space-y-3 text-xs">
                <div className="pb-2 border-b border-white/[0.06]">
                  <div className="text-zinc-500 mb-0.5">Dosya Adı</div>
                  <div className="font-mono text-zinc-200 break-all">{inspectedClip.fileName}</div>
                </div>
                <div className="grid grid-cols-2 gap-3 pb-2 border-b border-white/[0.06]">
                  <div>
                    <div className="text-zinc-500 mb-0.5">Çözünürlük</div>
                    <div className="font-mono text-zinc-200 tabular-nums">
                      {inspectedClip.resolution}
                    </div>
                  </div>
                  <div>
                    <div className="text-zinc-500 mb-0.5">Kare Hızı</div>
                    <div className="font-mono text-zinc-200 tabular-nums">{inspectedClip.fps}</div>
                  </div>
                </div>
                <div>
                  <div className="text-zinc-500 mb-0.5">Kodlama</div>
                  <div className="font-mono text-zinc-200">{inspectedClip.codec}</div>
                </div>
                <div>
                  <div className="text-zinc-500 mb-0.5">Yönetmen Notu</div>
                  <p className="text-zinc-300 leading-relaxed">{inspectedClip.note}</p>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Bottom: Multi-Track Timeline */}
      <div className="h-[250px] bg-[#0F1115] flex flex-col shrink-0">
        {/* Timeline toolbar */}
        <div className="h-9 px-4 border-b border-white/[0.07] bg-[#14171D] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-xs text-zinc-400">
            <span className="inline-flex items-center gap-1.5 text-zinc-200 font-medium">
              <Film className="w-3.5 h-3.5 text-amber-400" />
              Çok Kanallı Zaman Çizelgesi
            </span>
            <span className="hidden sm:inline text-zinc-600">·</span>
            <span className="hidden sm:inline text-zinc-500">
              İmleci taşımak için şeride tıklayın
            </span>
          </div>
          <div className="flex items-center gap-2">
            <ZoomIn className="w-3.5 h-3.5 text-zinc-400" />
            <input
              type="range"
              min={100}
              max={180}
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
          {/* Track headers */}
          <div className="w-24 sm:w-28 border-r border-white/[0.08] bg-[#13161C] flex flex-col shrink-0">
            <div className="h-6 border-b border-white/[0.07]" />
            <div className="h-14 px-2.5 border-b border-white/[0.06] flex items-center justify-between">
              <span className="font-mono text-[11px] text-zinc-200">V1</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setV1Visible((v) => !v)}
                  className="p-1 text-zinc-400 hover:text-zinc-100 cursor-pointer"
                  aria-label="V1 görünürlük"
                >
                  {v1Visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => setV1Locked((l) => !l)}
                  className="p-1 text-zinc-400 hover:text-zinc-100 cursor-pointer"
                  aria-label="V1 kilitle"
                >
                  {v1Locked ? (
                    <Lock className="w-3.5 h-3.5 text-amber-400" />
                  ) : (
                    <Unlock className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>
            <div className="h-11 px-2.5 border-b border-white/[0.06] flex items-center justify-between">
              <span className="font-mono text-[11px] text-zinc-300">A1 Diyalog</span>
              <button
                type="button"
                onClick={() => setA1Muted((m) => !m)}
                className="p-1 text-zinc-400 hover:text-zinc-100 cursor-pointer"
                aria-label="A1 sessiz"
              >
                {a1Muted ? (
                  <VolumeX className="w-3.5 h-3.5 text-rose-400" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
            <div className="h-10 px-2.5 border-b border-white/[0.06] flex items-center justify-between">
              <span className="font-mono text-[11px] text-zinc-400">A2 Müzik</span>
              <button
                type="button"
                onClick={() => setA2Muted((m) => !m)}
                className="p-1 text-zinc-400 hover:text-zinc-100 cursor-pointer"
                aria-label="A2 sessiz"
              >
                {a2Muted ? (
                  <VolumeX className="w-3.5 h-3.5 text-rose-400" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
            <div className="flex-1 px-2.5 flex items-center">
              <span className="font-mono text-[11px] text-zinc-400">T1 Altyazı</span>
            </div>
          </div>

          {/* Scrollable Tracks */}
          <div className="flex-1 overflow-x-auto studio-scroll relative">
            <div
              className="relative h-full min-w-full cursor-crosshair"
              style={{ width: `${timelineZoom}%` }}
              onClick={handleTimelineClick}
            >
              {/* Time ruler */}
              <div className="h-6 border-b border-white/[0.07] flex items-end justify-between px-1 font-mono text-[10px] text-zinc-500 tabular-nums">
                {[0, 10, 20, 30, 40, 50].map((sec) => (
                  <span key={sec}>{formatShortTime(sec)}</span>
                ))}
              </div>

              {/* V1 Video Track */}
              <div className="h-14 border-b border-white/[0.06] relative py-1.5">
                {clips.map((clip) => {
                  const leftPct = (clip.startSec / totalDuration) * 100;
                  const widthPct = (clip.durationSec / totalDuration) * 100;
                  const isSelected = clip.id === selectedClipId;
                  return (
                    <button
                      key={clip.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedClipId(clip.id);
                        setCurrentTime(clip.startSec + 0.1);
                      }}
                      className={`absolute top-1.5 bottom-1.5 rounded-[4px] overflow-hidden border text-left transition-opacity cursor-pointer ${
                        isSelected
                          ? 'border-amber-400 ring-1 ring-amber-400/60'
                          : 'border-white/20 hover:border-white/40'
                      } ${!v1Visible ? 'opacity-30' : ''}`}
                      style={{
                        left: `${leftPct}%`,
                        width: `calc(${widthPct}% - 2px)`,
                        backgroundColor: clip.color,
                      }}
                    >
                      <div className="flex h-full w-full items-center">
                        <img
                          src={clip.image}
                          alt=""
                          className="h-full w-14 object-cover opacity-80 shrink-0 hidden sm:block"
                        />
                        <span className="px-2 text-[11px] font-medium text-white truncate drop-shadow">
                          {clip.label}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* A1 Dialogue Waveform Track */}
              <div
                className={`h-11 border-b border-white/[0.06] relative flex items-center px-1 ${
                  a1Muted ? 'opacity-30' : ''
                }`}
              >
                <div className="w-[82%] h-7 rounded-[3px] bg-emerald-950/60 border border-emerald-500/35 px-1.5 flex items-center gap-[2px] overflow-hidden">
                  {WAVEFORM_A1.map((h, idx) => (
                    <div
                      key={idx}
                      className="flex-1 bg-emerald-400/75 rounded-full"
                      style={{ height: `${h}%` }}
                    />
                  ))}
                </div>
              </div>

              {/* A2 Music Track */}
              <div
                className={`h-10 border-b border-white/[0.06] relative flex items-center px-1 ${
                  a2Muted ? 'opacity-30' : ''
                }`}
              >
                <div className="w-full h-6 rounded-[3px] bg-sky-950/55 border border-sky-400/30 px-2 flex items-center justify-between text-[10px] text-sky-200/80 font-mono truncate">
                  <span>Piyano_Altlık_Soft.wav</span>
                  <span className="hidden sm:inline">-12.4 dB</span>
                </div>
              </div>

              {/* T1 Subtitles */}
              <div className="h-9 relative flex items-center px-1">
                <div
                  className="absolute h-5 rounded-[3px] bg-amber-500/22 border border-amber-400/40 px-2 flex items-center text-[10px] text-amber-100 truncate"
                  style={{ left: '4%', width: '24%' }}
                >
                  “Şehir yağmur altında uyanırken…”
                </div>
                <div
                  className="absolute h-5 rounded-[3px] bg-amber-500/22 border border-amber-400/40 px-2 flex items-center text-[10px] text-amber-100 truncate"
                  style={{ left: '42%', width: '28%' }}
                >
                  “Her kare kendi ritmini bulur.”
                </div>
              </div>

              {/* Playhead */}
              <div
                className="pointer-events-none absolute top-0 bottom-0 w-[2px] bg-amber-400 z-20"
                style={{ left: `${(currentTime / totalDuration) * 100}%` }}
              >
                <div className="w-3 h-3 -ml-[5px] bg-amber-400 rounded-b-sm" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tiny hidden preload reference so TS keeps MEDIA_ASSETS used cleanly if refactored */}
      <span className="sr-only">{MEDIA_ASSETS.nightCar}</span>
    </div>
  );
}
