import { ArrowRight, Circle, Minus, Square, Trash2, Triangle } from 'lucide-react';
import type { OverlayItem } from '../types/editor';

interface StickersPanelProps {
  overlays: OverlayItem[];
  selectedOverlayId: string;
  onSelectOverlay: (id: string) => void;
  onAddOverlay: (item: Omit<OverlayItem, 'id' | 'startSec' | 'endSec'>) => void;
  onUpdateOverlay: (id: string, patch: Partial<OverlayItem>) => void;
  onDeleteOverlay: (id: string) => void;
}

const EMOJIS = ['🔥', '🎬', '⚡', '⭐', '👍', '❤️', '🎯', '🚀', '💎', '✅', '👀', '🎵'];

export function StickersPanel({
  overlays,
  selectedOverlayId,
  onSelectOverlay,
  onAddOverlay,
  onUpdateOverlay,
  onDeleteOverlay,
}: StickersPanelProps) {
  const selected = overlays.find((o) => o.id === selectedOverlayId) || null;

  return (
    <div className="flex-1 flex flex-col p-3 gap-3 overflow-y-auto studio-scroll text-xs">
      {/* Shapes & Arrows */}
      <div className="space-y-1.5">
        <div className="text-[11px] text-zinc-400">Şekiller & Ok İşaretleri</div>
        <div className="grid grid-cols-5 gap-1">
          <button
            type="button"
            title="Ok"
            onClick={() =>
              onAddOverlay({ kind: 'arrow', label: 'Ok', content: 'arrow', x: 50, y: 50, size: 110, rotation: 0, color: '#f59e0b', opacity: 1 })
            }
            className="h-9 rounded bg-white/[0.04] border border-white/[0.08] hover:border-amber-400/60 flex items-center justify-center cursor-pointer"
          >
            <ArrowRight className="w-4 h-4 text-amber-300" />
          </button>
          <button
            type="button"
            title="Çember"
            onClick={() =>
              onAddOverlay({ kind: 'shape', label: 'Çember', content: 'circle', x: 50, y: 50, size: 120, rotation: 0, color: '#f59e0b', opacity: 1 })
            }
            className="h-9 rounded bg-white/[0.04] border border-white/[0.08] hover:border-amber-400/60 flex items-center justify-center cursor-pointer"
          >
            <Circle className="w-4 h-4 text-zinc-200" />
          </button>
          <button
            type="button"
            title="Kare"
            onClick={() =>
              onAddOverlay({ kind: 'shape', label: 'Kare', content: 'rect', x: 50, y: 50, size: 130, rotation: 0, color: '#38bdf8', opacity: 1 })
            }
            className="h-9 rounded bg-white/[0.04] border border-white/[0.08] hover:border-amber-400/60 flex items-center justify-center cursor-pointer"
          >
            <Square className="w-4 h-4 text-zinc-200" />
          </button>
          <button
            type="button"
            title="Üçgen"
            onClick={() =>
              onAddOverlay({ kind: 'shape', label: 'Üçgen', content: 'triangle', x: 50, y: 50, size: 120, rotation: 0, color: '#2dd4bf', opacity: 1 })
            }
            className="h-9 rounded bg-white/[0.04] border border-white/[0.08] hover:border-amber-400/60 flex items-center justify-center cursor-pointer"
          >
            <Triangle className="w-4 h-4 text-zinc-200" />
          </button>
          <button
            type="button"
            title="Çizgi"
            onClick={() =>
              onAddOverlay({ kind: 'shape', label: 'Çizgi', content: 'line', x: 50, y: 50, size: 140, rotation: 0, color: '#ffffff', opacity: 1 })
            }
            className="h-9 rounded bg-white/[0.04] border border-white/[0.08] hover:border-amber-400/60 flex items-center justify-center cursor-pointer"
          >
            <Minus className="w-4 h-4 text-zinc-200" />
          </button>
        </div>
      </div>

      {/* Emojis */}
      <div className="space-y-1.5">
        <div className="text-[11px] text-zinc-400">Emoji & Çıkartmalar</div>
        <div className="grid grid-cols-6 gap-1">
          {EMOJIS.map((em) => (
            <button
              key={em}
              type="button"
              onClick={() =>
                onAddOverlay({ kind: 'emoji', label: em, content: em, x: 50, y: 40, size: 96, rotation: 0, color: '#ffffff', opacity: 1 })
              }
              className="h-8 rounded bg-white/[0.04] border border-white/[0.08] hover:border-amber-400/60 text-base flex items-center justify-center cursor-pointer"
            >
              {em}
            </button>
          ))}
        </div>
      </div>

      {/* Lower Third & Callout Badges */}
      <div className="space-y-1.5">
        <div className="text-[11px] text-zinc-400">Hazır Grafik Şablonları</div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() =>
              onAddOverlay({
                kind: 'lower-third',
                label: 'Alt Bant',
                content: 'İsim Soyisim',
                subtext: 'Yönetmen / Editör',
                x: 28,
                y: 80,
                size: 86,
                rotation: 0,
                color: '#f59e0b',
                opacity: 1,
              })
            }
            className="py-2 px-2 rounded bg-white/[0.04] border border-white/[0.08] hover:border-amber-400/60 text-[11px] text-zinc-200 cursor-pointer"
          >
            + Alt Bant
          </button>
          <button
            type="button"
            onClick={() =>
              onAddOverlay({
                kind: 'badge',
                label: 'Abone Ol',
                content: 'ABONE OL',
                x: 82,
                y: 16,
                size: 72,
                rotation: 0,
                color: '#f59e0b',
                opacity: 1,
              })
            }
            className="py-2 px-2 rounded bg-amber-500/15 border border-amber-400/40 hover:border-amber-400 text-[11px] text-amber-200 cursor-pointer"
          >
            + Abone Ol
          </button>
        </div>
      </div>

      {/* Active Overlays List */}
      <div className="space-y-1.5 pt-2 border-t border-white/[0.07]">
        <div className="text-[11px] text-zinc-400">Sahnedeki Grafikler ({overlays.length})</div>
        <div className="space-y-1">
          {overlays.map((ov) => (
            <div
              key={ov.id}
              onClick={() => onSelectOverlay(ov.id)}
              className={`px-2 py-1.5 rounded border flex items-center justify-between gap-2 cursor-pointer ${
                ov.id === selectedOverlayId
                  ? 'bg-amber-500/15 border-amber-400/60 text-amber-100'
                  : 'bg-black/25 border-white/[0.07] text-zinc-300'
              }`}
            >
              <span className="truncate">{ov.label}</span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteOverlay(ov.id);
                }}
                className="text-zinc-500 hover:text-rose-400 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Selected Overlay Inspector */}
      {selected && (
        <div className="space-y-2 pt-2 border-t border-white/[0.07]">
          {(selected.kind === 'lower-third' || selected.kind === 'badge') && (
            <input
              type="text"
              value={selected.content}
              onChange={(e) => onUpdateOverlay(selected.id, { content: e.target.value, label: e.target.value })}
              className="w-full px-2 py-1 rounded bg-black/40 border border-white/[0.1] text-zinc-100"
            />
          )}
          {selected.kind === 'lower-third' && (
            <input
              type="text"
              value={selected.subtext || ''}
              onChange={(e) => onUpdateOverlay(selected.id, { subtext: e.target.value })}
              placeholder="Alt satır"
              className="w-full px-2 py-1 rounded bg-black/40 border border-white/[0.1] text-zinc-200"
            />
          )}
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-0.5">
              <span className="text-[10px] text-zinc-500">X ({selected.x}%)</span>
              <input
                type="range"
                min={5}
                max={95}
                value={selected.x}
                onChange={(e) => onUpdateOverlay(selected.id, { x: Number(e.target.value) })}
                className="w-full studio-slider"
                style={{ ['--slider-accent' as string]: '#e89d24' }}
              />
            </label>
            <label className="space-y-0.5">
              <span className="text-[10px] text-zinc-500">Y ({selected.y}%)</span>
              <input
                type="range"
                min={5}
                max={95}
                value={selected.y}
                onChange={(e) => onUpdateOverlay(selected.id, { y: Number(e.target.value) })}
                className="w-full studio-slider"
                style={{ ['--slider-accent' as string]: '#e89d24' }}
              />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-0.5">
              <span className="text-[10px] text-zinc-500">Boyut ({selected.size})</span>
              <input
                type="range"
                min={32}
                max={220}
                value={selected.size}
                onChange={(e) => onUpdateOverlay(selected.id, { size: Number(e.target.value) })}
                className="w-full studio-slider"
                style={{ ['--slider-accent' as string]: '#e89d24' }}
              />
            </label>
            <label className="space-y-0.5">
              <span className="text-[10px] text-zinc-500">Dönüş ({selected.rotation}°)</span>
              <input
                type="range"
                min={-180}
                max={180}
                value={selected.rotation}
                onChange={(e) => onUpdateOverlay(selected.id, { rotation: Number(e.target.value) })}
                className="w-full studio-slider"
                style={{ ['--slider-accent' as string]: '#e89d24' }}
              />
            </label>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-zinc-400">Renk</span>
            <input
              type="color"
              value={selected.color}
              onChange={(e) => onUpdateOverlay(selected.id, { color: e.target.value })}
              className="w-8 h-5 rounded border border-white/20 cursor-pointer"
            />
          </div>
        </div>
      )}
    </div>
  );
}
