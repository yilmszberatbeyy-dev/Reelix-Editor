import { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Type,
} from 'lucide-react';
import { INITIAL_CLIPS, formatShortTime } from '../data/concepts';
import { MediaFrame } from './MediaFrame';

interface StudioEditorialLightProps {
  brandName: string;
}

const TRANSITIONS = ['Sert Kesme', 'Çapraz Erime', 'Siyaha İniş', 'Yumuşak İtiş'];

export function StudioEditorialLight({ brandName }: StudioEditorialLightProps) {
  const scenes = useMemo(() => INITIAL_CLIPS.slice(0, 4), []);
  const totalDuration = useMemo(
    () => scenes.reduce((sum, s) => sum + s.durationSec, 0),
    [scenes],
  );

  const [selectedIdx, setSelectedIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [elapsedInScene, setElapsedInScene] = useState(1.2);
  const [showTitleCard, setShowTitleCard] = useState(true);
  const [titleText, setTitleText] = useState('Bölüm 01 · Atölyede Sabah');
  const [brightness, setBrightness] = useState(102);
  const [contrast, setContrast] = useState(104);
  const [transition, setTransition] = useState(TRANSITIONS[1]);

  const currentScene = scenes[selectedIdx] || scenes[0];

  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      setElapsedInScene((prev) => {
        if (prev + 0.1 >= currentScene.durationSec) {
          setSelectedIdx((i) => (i + 1) % scenes.length);
          return 0;
        }
        return +(prev + 0.1).toFixed(2);
      });
    }, 100);
    return () => window.clearInterval(id);
  }, [isPlaying, currentScene.durationSec, scenes.length]);

  const elapsedGlobal = useMemo(() => {
    const before = scenes.slice(0, selectedIdx).reduce((sum, s) => sum + s.durationSec, 0);
    return before + elapsedInScene;
  }, [scenes, selectedIdx, elapsedInScene]);

  return (
    <div className="flex flex-col h-full min-h-[700px] bg-[#F4F3EF] text-zinc-900 select-none">
      {/* Calm Daylight Header Bar */}
      <div className="h-11 px-5 border-b border-zinc-200/90 bg-white flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-display font-semibold text-sm text-[#1D4ED8] whitespace-nowrap shrink-0">
            {brandName || 'Sahne'}
          </span>
          <span className="text-zinc-300">/</span>
          <span className="text-xs font-medium text-zinc-700 truncate">
            Marangozluk_Belgesel_Taslak
          </span>
        </div>
        <div className="flex items-center gap-3 text-xs text-zinc-500 font-mono tabular-nums shrink-0">
          <span>
            {formatShortTime(elapsedGlobal)} / {formatShortTime(totalDuration)}
          </span>
          <span className="hidden sm:inline text-zinc-300">·</span>
          <span className="hidden sm:inline font-sans">Aydınlık Stüdyo</span>
        </div>
      </div>

      {/* Main 3-Column Airy Editorial Layout */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-[440px]">
        {/* Left: Clean Numbered Storyboard */}
        <aside className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-zinc-200/90 bg-white p-4 space-y-3 overflow-y-auto">
          <div className="flex items-baseline justify-between pb-1">
            <h3 className="font-display text-sm font-semibold text-zinc-900">Sahne Akışı</h3>
            <span className="text-xs text-zinc-400 tabular-nums">{scenes.length} sahne</span>
          </div>

          <div className="space-y-2">
            {scenes.map((scene, idx) => {
              const active = idx === selectedIdx;
              return (
                <button
                  key={scene.id}
                  type="button"
                  onClick={() => {
                    setSelectedIdx(idx);
                    setElapsedInScene(0);
                  }}
                  className={`w-full text-left p-2.5 rounded-lg border transition-colors cursor-pointer flex gap-3 items-start ${
                    active
                      ? 'bg-[#EEF2FF] border-[#1D4ED8]/50'
                      : 'bg-zinc-50/70 border-zinc-200/70 hover:bg-zinc-100/70'
                  }`}
                >
                  <MediaFrame
                    src={scene.image}
                    alt={scene.label}
                    className="w-16 aspect-video rounded shrink-0"
                  />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span
                        className={`font-mono tabular-nums ${
                          active ? 'text-[#1D4ED8] font-medium' : 'text-zinc-400'
                        }`}
                      >
                        0{idx + 1}
                      </span>
                      <span className="font-mono text-zinc-400 tabular-nums">
                        {formatShortTime(scene.durationSec)}
                      </span>
                    </div>
                    <div className="text-xs font-medium text-zinc-900 truncate">{scene.label}</div>
                    <p className="text-[11px] text-zinc-500 line-clamp-1">{scene.note}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Center: Generously Framed Monitor */}
        <section className="lg:col-span-6 p-6 lg:p-8 flex flex-col items-center justify-center gap-5 bg-[#F4F3EF]">
          <div className="w-full max-w-[660px] bg-white p-2.5 rounded-xl border border-zinc-200/90 shadow-sm">
            <div className="relative aspect-video rounded-lg overflow-hidden bg-zinc-900">
              <MediaFrame
                src={currentScene.image}
                alt={currentScene.label}
                className="w-full h-full"
                style={{ filter: `brightness(${brightness}%) contrast(${contrast}%)` }}
              />
              {showTitleCard && titleText.trim() && (
                <div className="pointer-events-none absolute inset-x-0 bottom-0 p-5 bg-gradient-to-t from-black/70 via-black/25 to-transparent">
                  <div className="font-display text-lg sm:text-xl font-semibold text-white tracking-tight">
                    {titleText}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setSelectedIdx((i) => (i - 1 + scenes.length) % scenes.length);
                setElapsedInScene(0);
              }}
              className="p-2 rounded-lg bg-white border border-zinc-200 text-zinc-700 hover:border-zinc-400 transition-colors cursor-pointer"
              aria-label="Önceki sahne"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold hover:bg-[#1e40af] transition-colors cursor-pointer"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {isPlaying ? 'Duraklat' : 'Oynat'}
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedIdx((i) => (i + 1) % scenes.length);
                setElapsedInScene(0);
              }}
              className="p-2 rounded-lg bg-white border border-zinc-200 text-zinc-700 hover:border-zinc-400 transition-colors cursor-pointer"
              aria-label="Sonraki sahne"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </section>

        {/* Right: Calm Minimal Inspector */}
        <aside className="lg:col-span-3 border-t lg:border-t-0 lg:border-l border-zinc-200/90 bg-white p-5 space-y-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-900">
                <Type className="w-3.5 h-3.5 text-[#1D4ED8]" />
                Başlık Kartı
              </span>
              <button
                type="button"
                onClick={() => setShowTitleCard((v) => !v)}
                className={`text-[11px] font-medium cursor-pointer ${
                  showTitleCard ? 'text-[#1D4ED8]' : 'text-zinc-400'
                }`}
              >
                {showTitleCard ? 'Görünür' : 'Gizli'}
              </button>
            </div>
            <input
              type="text"
              value={titleText}
              onChange={(e) => setTitleText(e.target.value)}
              placeholder="Başlık metni..."
              className="w-full px-3 py-2 rounded-lg bg-zinc-50 border border-zinc-200 text-xs text-zinc-900 focus:border-[#1D4ED8]"
            />
          </div>

          <div className="space-y-4 pt-4 border-t border-zinc-100">
            <div className="text-xs font-semibold text-zinc-900">Işık Dengesi</div>
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-zinc-500">Parlaklık</span>
                <span className="font-mono text-zinc-800 tabular-nums">{brightness}%</span>
              </div>
              <input
                type="range"
                min={70}
                max={135}
                value={brightness}
                onChange={(e) => setBrightness(Number(e.target.value))}
                className="w-full studio-slider-light"
              />
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-zinc-500">Kontrast</span>
                <span className="font-mono text-zinc-800 tabular-nums">{contrast}%</span>
              </div>
              <input
                type="range"
                min={70}
                max={140}
                value={contrast}
                onChange={(e) => setContrast(Number(e.target.value))}
                className="w-full studio-slider-light"
              />
            </div>
          </div>

          <div className="space-y-2.5 pt-4 border-t border-zinc-100">
            <div className="text-xs font-semibold text-zinc-900">Sahne Geçişi</div>
            <div className="grid grid-cols-2 gap-1.5">
              {TRANSITIONS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTransition(t)}
                  className={`px-2.5 py-2 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
                    transition === t
                      ? 'bg-[#EEF2FF] border-[#1D4ED8]/50 text-[#1D4ED8]'
                      : 'bg-zinc-50 border-zinc-200 text-zinc-600 hover:bg-zinc-100'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        </aside>
      </div>

      {/* Bottom: Minimalist Single-Band Hairline Filmstrip */}
      <div className="h-28 bg-white border-t border-zinc-200/90 px-5 py-3 flex flex-col gap-2 shrink-0">
        <div className="flex items-center justify-between text-[11px] text-zinc-500">
          <span>Sade Film Şeridi · Seçili geçiş: {transition}</span>
          <span className="font-mono tabular-nums">Sahne 0{selectedIdx + 1} / 0{scenes.length}</span>
        </div>

        <div className="flex-1 flex items-stretch gap-2">
          {scenes.map((scene, idx) => {
            const active = idx === selectedIdx;
            const progress = active
              ? Math.min(100, (elapsedInScene / scene.durationSec) * 100)
              : idx < selectedIdx
              ? 100
              : 0;
            return (
              <button
                key={scene.id}
                type="button"
                onClick={() => {
                  setSelectedIdx(idx);
                  setElapsedInScene(0);
                }}
                className={`flex-1 rounded-lg border p-1.5 flex items-center gap-2.5 text-left transition-colors relative overflow-hidden cursor-pointer ${
                  active
                    ? 'bg-[#EEF2FF]/70 border-[#1D4ED8]/60'
                    : 'bg-zinc-50 border-zinc-200 hover:border-zinc-300'
                }`}
              >
                <MediaFrame src={scene.image} alt={scene.label} className="h-full aspect-video rounded shrink-0" />
                <div className="min-w-0 hidden sm:block">
                  <div className="text-xs font-medium text-zinc-900 truncate">{scene.label}</div>
                  <div className="font-mono text-[10px] text-zinc-500 tabular-nums">
                    {formatShortTime(scene.durationSec)}
                  </div>
                </div>
                {progress > 0 && (
                  <div
                    className="pointer-events-none absolute bottom-0 left-0 h-[2.5px] bg-[#1D4ED8]"
                    style={{ width: `${progress}%` }}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
