import { useMemo, useState } from 'react';
import { Check, Search } from 'lucide-react';
import {
  EFFECT_CATALOG,
  TRANSITION_OPTIONS,
  type ActiveEffect,
  type TransitionType,
  type VideoEffectType,
} from '../types/editor';
import { MediaFrame } from './MediaFrame';

interface EffectsLibraryPanelProps {
  mode: 'effects' | 'transitions';
  previewThumbnail: string;
  activeEffects: ActiveEffect[];
  onToggleEffect: (type: VideoEffectType) => void;
  onUpdateEffectIntensity: (type: VideoEffectType, intensity: number) => void;
  selectedTransition: TransitionType;
  transitionDuration: number;
  onSelectTransition: (type: TransitionType) => void;
  onUpdateTransitionDuration: (sec: number) => void;
}

const CATEGORIES: { id: string; label: string }[] = [
  { id: 'all', label: 'Tümü' },
  { id: 'cinematic', label: 'Sinematik' },
  { id: 'retro', label: 'Retro' },
  { id: 'light', label: 'Işık' },
  { id: 'motion', label: 'Hareket' },
];

export function EffectsLibraryPanel({
  mode,
  previewThumbnail,
  activeEffects,
  onToggleEffect,
  onUpdateEffectIntensity,
  selectedTransition,
  transitionDuration,
  onSelectTransition,
  onUpdateTransitionDuration,
}: EffectsLibraryPanelProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');

  const filteredEffects = useMemo(() => {
    const q = query.trim().toLowerCase();
    return EFFECT_CATALOG.filter((fx) => {
      const catMatch = category === 'all' || fx.category === category;
      const textMatch =
        !q || fx.label.toLowerCase().includes(q) || fx.desc.toLowerCase().includes(q);
      return catMatch && textMatch;
    });
  }, [query, category]);

  if (mode === 'transitions') {
    return (
      <div className="flex-1 flex flex-col p-3 gap-3 overflow-y-auto studio-scroll">
        <div className="space-y-1.5 pb-2 border-b border-white/[0.07]">
          <div className="flex items-center justify-between text-xs">
            <span className="text-zinc-300 font-medium">Geçiş Süresi</span>
            <span className="font-mono text-amber-300 tabular-nums">
              {transitionDuration.toFixed(1)}s
            </span>
          </div>
          <input
            type="range"
            min={0.2}
            max={2}
            step={0.1}
            value={transitionDuration}
            onChange={(e) => onUpdateTransitionDuration(Number(e.target.value))}
            className="w-full studio-slider"
            style={{ ['--slider-accent' as string]: '#e89d24' }}
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          {TRANSITION_OPTIONS.map((tr) => {
            const active = selectedTransition === tr.id;
            return (
              <button
                key={tr.id}
                type="button"
                onClick={() => onSelectTransition(tr.id)}
                className={`p-2 rounded-lg border text-left transition-colors cursor-pointer space-y-1.5 ${
                  active
                    ? 'bg-amber-500/15 border-amber-400 text-amber-100'
                    : 'bg-black/25 border-white/[0.08] text-zinc-300 hover:border-white/25'
                }`}
              >
                <div className="aspect-[16/9] rounded overflow-hidden bg-zinc-950 relative">
                  <div className="w-full h-full flex">
                    <div className="w-1/2 h-full bg-zinc-700/70" />
                    <div className="w-1/2 h-full bg-amber-500/35" />
                  </div>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="font-mono text-[10px] text-white/90 drop-shadow">
                      {tr.id === 'cut'
                        ? '|'
                        : tr.id === 'fade'
                        ? '◐'
                        : tr.id === 'dip-black'
                        ? '▪'
                        : tr.id === 'dip-white'
                        ? '▫'
                        : tr.id === 'slide'
                        ? '→'
                        : tr.id === 'wipe'
                        ? '▸'
                        : tr.id === 'zoom'
                        ? '⊕'
                        : tr.id === 'blur'
                        ? '◌'
                        : tr.id === 'flash'
                        ? '✦'
                        : '↻'}
                    </span>
                  </div>
                  {active && (
                    <span className="absolute top-1 right-1 w-4 h-4 rounded bg-amber-500 text-zinc-950 flex items-center justify-center">
                      <Check className="w-2.5 h-2.5" />
                    </span>
                  )}
                </div>
                <div className="text-[11px] font-medium truncate">{tr.label}</div>
                <div className="text-[9px] text-zinc-500 truncate">{tr.desc}</div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col p-3 gap-3 overflow-y-auto studio-scroll">
      <div className="relative">
        <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Efekt ara..."
          className="w-full pl-8 pr-3 py-1.5 rounded-md bg-black/35 border border-white/[0.08] text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-amber-500/60"
        />
      </div>

      {/* Category Chips (interactive filter buttons) */}
      <div className="flex items-center gap-1 overflow-x-auto studio-scroll pb-0.5 shrink-0">
        {CATEGORIES.map((cat) => {
          const active = category === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`px-2.5 py-1 rounded text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-amber-500 text-zinc-950'
                  : 'bg-white/[0.04] text-zinc-400 hover:text-zinc-100'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Active Effects Intensity Sliders */}
      {activeEffects.filter((e) => e.enabled).length > 0 && (
        <div className="p-2.5 rounded-lg bg-amber-500/[0.06] border border-amber-400/25 space-y-2.5">
          <div className="text-[11px] font-medium text-amber-200">
            Aktif Efektler ({activeEffects.filter((e) => e.enabled).length})
          </div>
          {activeEffects
            .filter((e) => e.enabled)
            .map((fx) => {
              const meta = EFFECT_CATALOG.find((c) => c.type === fx.type);
              return (
                <div key={fx.type} className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-zinc-200">{meta?.label || fx.type}</span>
                    <span className="font-mono text-amber-300 tabular-nums">{fx.intensity}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={fx.intensity}
                    onChange={(e) => onUpdateEffectIntensity(fx.type, Number(e.target.value))}
                    className="w-full studio-slider"
                    style={{ ['--slider-accent' as string]: '#e89d24' }}
                  />
                </div>
              );
            })}
        </div>
      )}

      {/* Visual Effect Thumbnail Grid (inspired by CapCut screenshot) */}
      <div className="grid grid-cols-2 gap-2">
        {filteredEffects.map((fx) => {
          const entry = activeEffects.find((e) => e.type === fx.type);
          const isOn = Boolean(entry?.enabled);
          return (
            <button
              key={fx.type}
              type="button"
              onClick={() => onToggleEffect(fx.type)}
              className={`group rounded-lg overflow-hidden border text-left transition-colors cursor-pointer ${
                isOn
                  ? 'border-amber-400 bg-amber-500/12'
                  : 'border-white/[0.08] bg-black/25 hover:border-white/25'
              }`}
            >
              <div className="aspect-[16/10] overflow-hidden bg-zinc-950 relative">
                {previewThumbnail ? (
                  <div
                    className="w-full h-full"
                    style={{ filter: fx.previewFilter }}
                  >
                    <MediaFrame
                      src={previewThumbnail}
                      alt={fx.label}
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="w-full h-full bg-zinc-900" />
                )}
                {isOn && (
                  <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded bg-amber-500 text-zinc-950 flex items-center justify-center">
                    <Check className="w-2.5 h-2.5" />
                  </span>
                )}
              </div>
              <div className="px-2 py-1.5">
                <div className="text-[11px] font-medium text-zinc-100 truncate">{fx.label}</div>
                <div className="text-[9px] text-zinc-500 truncate">{fx.desc}</div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
