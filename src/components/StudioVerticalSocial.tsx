import { useEffect, useMemo, useState } from 'react';
import {
  Captions,
  Pause,
  Play,
  SkipBack,
  Smartphone,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { VERTICAL_TRANSCRIPT, formatShortTime } from '../data/concepts';
import { MediaFrame } from './MediaFrame';

interface StudioVerticalSocialProps {
  brandName: string;
}

type AspectPreset = '9:16' | '4:5' | '1:1' | '16:9';
type CaptionStyle = 'minimal' | 'bold' | 'cinematic';

const LOOK_PRESETS = [
  { id: 'natural', label: 'Doğal', filter: 'contrast(103%) saturate(102%)' },
  { id: 'warm', label: 'Portra Sıcak', filter: 'brightness(104%) contrast(106%) saturate(112%) sepia(14%)' },
  { id: 'moody', label: 'Kontrastlı', filter: 'brightness(96%) contrast(124%) saturate(92%)' },
  { id: 'mono', label: 'Siyah Beyaz', filter: 'grayscale(100%) contrast(118%)' },
];

export function StudioVerticalSocial({ brandName }: StudioVerticalSocialProps) {
  const totalDuration = 24;
  const [currentTime, setCurrentTime] = useState(2.2);
  const [isPlaying, setIsPlaying] = useState(false);
  const [aspect, setAspect] = useState<AspectPreset>('9:16');
  const [captionsEnabled, setCaptionsEnabled] = useState(true);
  const [captionStyle, setCaptionStyle] = useState<CaptionStyle>('bold');
  const [showSafeZone, setShowSafeZone] = useState(true);
  const [lookId, setLookId] = useState('natural');
  const [autoSilenceCut, setAutoSilenceCut] = useState(true);
  const [voiceBoost, setVoiceBoost] = useState(true);

  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      setCurrentTime((prev) => (prev + 0.1 >= totalDuration ? 0 : +(prev + 0.1).toFixed(2)));
    }, 100);
    return () => window.clearInterval(id);
  }, [isPlaying]);

  const activeSegment = useMemo(() => {
    return (
      VERTICAL_TRANSCRIPT.find((s) => currentTime >= s.startSec && currentTime < s.endSec) ||
      VERTICAL_TRANSCRIPT[0]
    );
  }, [currentTime]);

  const activeLook = LOOK_PRESETS.find((l) => l.id === lookId) || LOOK_PRESETS[0];

  const aspectClass =
    aspect === '9:16'
      ? 'aspect-[9/16] h-[400px] sm:h-[440px]'
      : aspect === '4:5'
      ? 'aspect-[4/5] h-[390px] sm:h-[430px]'
      : aspect === '1:1'
      ? 'aspect-square h-[360px] sm:h-[390px]'
      : 'aspect-video w-full max-w-[580px]';

  return (
    <div className="flex flex-col h-full min-h-[700px] bg-[#111216] text-zinc-100 select-none">
      {/* Sub-bar */}
      <div className="h-10 px-4 border-b border-white/[0.08] bg-[#171920] flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-display font-semibold text-xs text-[#EF533A] whitespace-nowrap shrink-0">
            {brandName || 'Ritim Cut'}
          </span>
          <span className="text-zinc-600 text-xs">/</span>
          <span className="text-xs text-zinc-200 truncate">Sabah_Kahvesi_Reels</span>
        </div>

        <div className="flex items-center gap-1 bg-black/35 p-0.5 rounded-md border border-white/[0.06]">
          {(['9:16', '4:5', '1:1', '16:9'] as AspectPreset[]).map((ratio) => (
            <button
              key={ratio}
              type="button"
              onClick={() => setAspect(ratio)}
              className={`px-2 py-1 rounded text-[11px] font-mono tabular-nums transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                aspect === ratio
                  ? 'bg-[#EF533A] text-white font-medium'
                  : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              {ratio}
            </button>
          ))}
        </div>
      </div>

      {/* Main 3-Column Social Studio */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-[480px] border-b border-white/[0.08]">
        {/* Left: Transcript-based Editor */}
        <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-white/[0.08] bg-[#15171D] flex flex-col">
          <div className="px-4 py-3 border-b border-white/[0.07] flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-100">
              <Captions className="w-3.5 h-3.5 text-[#EF533A]" />
              Metinle Kurgu
            </span>
            <button
              type="button"
              onClick={() => setCaptionsEnabled((v) => !v)}
              className={`text-[11px] font-medium px-2 py-1 rounded transition-colors cursor-pointer ${
                captionsEnabled
                  ? 'bg-[#EF533A]/18 text-[#FF8A76]'
                  : 'bg-white/[0.05] text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {captionsEnabled ? 'Altyazı Açık' : 'Altyazı Kapalı'}
            </button>
          </div>

          <div className="flex-1 p-3 space-y-2 overflow-y-auto studio-scroll">
            <p className="text-[11px] text-zinc-500 px-1 pb-1">
              İlgili sahneye atlamak için herhangi bir cümleye tıklayın.
            </p>
            {VERTICAL_TRANSCRIPT.map((seg) => {
              const isActive = seg.id === activeSegment.id;
              return (
                <button
                  key={seg.id}
                  type="button"
                  onClick={() => setCurrentTime(seg.startSec + 0.1)}
                  className={`w-full text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#EF533A]/10 border-[#EF533A]/55'
                      : 'bg-white/[0.02] border-white/[0.06] hover:border-white/[0.15]'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] mb-1.5">
                    <span className={isActive ? 'text-[#FF8A76] font-medium' : 'text-zinc-400'}>
                      {seg.speaker}
                    </span>
                    <span className="font-mono text-zinc-500 tabular-nums">
                      {formatShortTime(seg.startSec)} – {formatShortTime(seg.endSec)}
                    </span>
                  </div>
                  <p className={`text-sm leading-relaxed ${isActive ? 'text-zinc-50' : 'text-zinc-300'}`}>
                    {seg.text}
                  </p>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Center: Vertical Preview Canvas */}
        <section className="lg:col-span-5 bg-[#0C0D11] flex flex-col items-center justify-between p-5 gap-4">
          <div className="w-full flex items-center justify-between text-xs text-zinc-400">
            <span className="inline-flex items-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5" />
              Önizleme · {aspect}
            </span>
            <button
              type="button"
              onClick={() => setShowSafeZone((s) => !s)}
              className={`text-[11px] px-2.5 py-1 rounded border transition-colors cursor-pointer ${
                showSafeZone
                  ? 'border-[#EF533A]/50 text-[#FF8A76] bg-[#EF533A]/12'
                  : 'border-white/[0.08] text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Güvenli Alan
            </button>
          </div>

          <div className="flex-1 flex items-center justify-center w-full min-h-[360px]">
            <div
              className={`relative ${aspectClass} rounded-xl overflow-hidden bg-black border border-white/[0.14] shadow-2xl transition-all duration-200`}
            >
              <MediaFrame
                src={activeSegment.image}
                alt={activeSegment.text}
                className="w-full h-full"
                style={{ filter: activeLook.filter }}
              />

              {/* Subtle bottom scrim for caption contrast */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />

              {/* Platform UI safe-zone guides */}
              {showSafeZone && (
                <div className="pointer-events-none absolute inset-0">
                  <div className="absolute inset-x-4 top-5 bottom-16 border border-dashed border-white/35 rounded-md" />
                  <div className="absolute right-2.5 bottom-20 flex flex-col gap-2 opacity-50">
                    <div className="w-5 h-5 rounded-full border border-white/60" />
                    <div className="w-5 h-5 rounded-full border border-white/60" />
                    <div className="w-5 h-5 rounded-full border border-white/60" />
                  </div>
                </div>
              )}

              {/* Live Caption Overlay */}
              {captionsEnabled && (
                <div className="absolute inset-x-5 bottom-12 text-center pointer-events-none">
                  {captionStyle === 'bold' && (
                    <span className="inline-block px-3 py-1.5 rounded-md bg-black/75 text-white font-display font-bold text-sm leading-snug tracking-tight shadow-lg">
                      {activeSegment.text}
                    </span>
                  )}
                  {captionStyle === 'minimal' && (
                    <span className="inline-block px-2 py-1 text-white text-xs font-medium leading-snug drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
                      {activeSegment.text}
                    </span>
                  )}
                  {captionStyle === 'cinematic' && (
                    <span className="inline-block px-3 py-1 text-amber-100 text-xs tracking-wide font-medium bg-black/45 rounded-sm">
                      {activeSegment.text}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setCurrentTime(0)}
              className="p-2 rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06] cursor-pointer"
              aria-label="Başa dön"
            >
              <SkipBack className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-md bg-[#EF533A] text-white text-xs font-semibold hover:bg-[#f2644d] transition-colors cursor-pointer"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {isPlaying ? 'Duraklat' : 'Oynat'}
            </button>
            <span className="font-mono text-xs text-zinc-400 tabular-nums w-20 text-center">
              {formatShortTime(currentTime)} / {formatShortTime(totalDuration)}
            </span>
          </div>
        </section>

        {/* Right: Quick Presets */}
        <aside className="lg:col-span-3 border-t lg:border-t-0 lg:border-l border-white/[0.08] bg-[#15171D] p-4 space-y-6 overflow-y-auto studio-scroll">
          {/* Caption Styles */}
          <div className="space-y-2.5">
            <div className="text-xs font-medium text-zinc-200">Altyazı Stili</div>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  ['minimal', 'Minimal'],
                  ['bold', 'Vurgulu'],
                  ['cinematic', 'Sinematik'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setCaptionStyle(key)}
                  className={`py-2 px-2 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                    captionStyle === key
                      ? 'bg-[#EF533A]/18 border-[#EF533A]/60 text-white'
                      : 'bg-white/[0.03] border-white/[0.07] text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Look Presets */}
          <div className="space-y-2.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-200">
              <Sparkles className="w-3.5 h-3.5 text-[#EF533A]" />
              Hızlı Renk Havası
            </div>
            <div className="grid grid-cols-2 gap-2">
              {LOOK_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setLookId(preset.id)}
                  className={`text-left rounded-md overflow-hidden border transition-colors cursor-pointer ${
                    lookId === preset.id
                      ? 'border-[#EF533A] ring-1 ring-[#EF533A]/50'
                      : 'border-white/[0.08] hover:border-white/[0.22]'
                  }`}
                >
                  <MediaFrame
                    src={activeSegment.image}
                    alt={preset.label}
                    className="w-full aspect-video"
                    style={{ filter: preset.filter }}
                  />
                  <div className="px-2 py-1.5 text-[11px] font-medium text-zinc-200 bg-black/40">
                    {preset.label}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Quick Audio Toggles */}
          <div className="space-y-2.5 pt-2 border-t border-white/[0.07]">
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-200">
              <Volume2 className="w-3.5 h-3.5 text-[#EF533A]" />
              Hızlı Ses Araçları
            </div>

            <button
              type="button"
              onClick={() => setAutoSilenceCut((v) => !v)}
              className="w-full flex items-center justify-between px-3 py-2.5 rounded-md bg-white/[0.03] border border-white/[0.07] text-xs cursor-pointer"
            >
              <span className="text-zinc-200">Sessizlikleri Kırp</span>
              <span className={autoSilenceCut ? 'text-[#FF8A76] font-medium' : 'text-zinc-500'}>
                {autoSilenceCut ? 'Açık' : 'Kapalı'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setVoiceBoost((v) => !v)}
              className="w-full flex items-center justify-between px-3 py-2.5 rounded-md bg-white/[0.03] border border-white/[0.07] text-xs cursor-pointer"
            >
              <span className="text-zinc-200">Konuşma Netleştir</span>
              <span className={voiceBoost ? 'text-[#FF8A76] font-medium' : 'text-zinc-500'}>
                {voiceBoost ? 'Açık' : 'Kapalı'}
              </span>
            </button>
          </div>
        </aside>
      </div>

      {/* Bottom: Simplified Magnetic Single-Track Timeline */}
      <div className="h-32 bg-[#0F1014] px-4 py-3 flex flex-col gap-2 shrink-0">
        <div className="flex items-center justify-between text-[11px] text-zinc-400">
          <span>Manyetik Sahne Şeridi · {VERTICAL_TRANSCRIPT.length} sahne</span>
          <span className="font-mono tabular-nums">{formatShortTime(totalDuration)} toplam</span>
        </div>

        <div
          className="relative flex-1 flex items-stretch gap-1.5 cursor-crosshair"
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
            setCurrentTime(+(ratio * totalDuration).toFixed(2));
          }}
        >
          {VERTICAL_TRANSCRIPT.map((seg, idx) => {
            const isActive = seg.id === activeSegment.id;
            return (
              <button
                key={seg.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setCurrentTime(seg.startSec + 0.1);
                }}
                className={`flex-1 rounded-lg overflow-hidden border relative text-left transition-all cursor-pointer ${
                  isActive ? 'border-[#EF533A] ring-1 ring-[#EF533A]/50' : 'border-white/[0.12]'
                }`}
              >
                <MediaFrame src={seg.image} alt={seg.text} className="w-full h-full opacity-75" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent p-2 flex flex-col justify-end">
                  <span className="font-mono text-[10px] text-white/75 tabular-nums">
                    Sahne 0{idx + 1}
                  </span>
                  <span className="text-[11px] text-white font-medium truncate">{seg.text}</span>
                </div>
              </button>
            );
          })}

          <div
            className="pointer-events-none absolute -top-1 -bottom-1 w-[2px] bg-white z-20"
            style={{ left: `${(currentTime / totalDuration) * 100}%` }}
          >
            <div className="w-2.5 h-2.5 -ml-[4px] rounded-full bg-[#EF533A]" />
          </div>
        </div>
      </div>
    </div>
  );
}
