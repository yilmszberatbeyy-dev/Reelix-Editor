import { useRef, useState } from 'react';
import { Plus, RotateCcw, Trash2 } from 'lucide-react';
import {
  SPEED_PRESETS,
  type EditorClip,
  type SpeedCurvePoint,
  type SpeedPresetId,
} from '../types/editor';
import { evaluateSpeedCurve } from '../utils/canvasRenderer';

interface SpeedRampPanelProps {
  clip: EditorClip;
  clipProgress: number; // 0..1 playhead inside clip
  onUpdateUniformSpeed: (speed: number) => void;
  onUpdateSpeedCurve: (points: SpeedCurvePoint[], preset: SpeedPresetId) => void;
}

const MAX_SPEED = 5;
const MIN_SPEED = 0.1;

function speedToY(speed: number, height: number): number {
  const clamped = Math.max(MIN_SPEED, Math.min(MAX_SPEED, speed));
  const norm = (clamped - MIN_SPEED) / (MAX_SPEED - MIN_SPEED);
  return height - norm * (height - 20) - 10;
}

function yToSpeed(y: number, height: number): number {
  const norm = Math.max(0, Math.min(1, (height - 10 - y) / (height - 20)));
  return +(MIN_SPEED + norm * (MAX_SPEED - MIN_SPEED)).toFixed(2);
}

function buildCurvePath(points: SpeedCurvePoint[], w: number, h: number): string {
  const sorted = [...points].sort((a, b) => a.t - b.t);
  if (sorted.length === 0) return '';
  let d = `M ${sorted[0].t * w} ${speedToY(sorted[0].speed, h)}`;
  for (let i = 0; i < sorted.length - 1; i++) {
    const p0 = sorted[i];
    const p1 = sorted[i + 1];
    const x0 = p0.t * w;
    const y0 = speedToY(p0.speed, h);
    const x1 = p1.t * w;
    const y1 = speedToY(p1.speed, h);
    const cx = (x0 + x1) / 2;
    d += ` C ${cx} ${y0}, ${cx} ${y1}, ${x1} ${y1}`;
  }
  return d;
}

export function SpeedRampPanel({
  clip,
  clipProgress,
  onUpdateUniformSpeed,
  onUpdateSpeedCurve,
}: SpeedRampPanelProps) {
  const hasCurve = Boolean(clip.speedCurve && clip.speedCurve.length >= 2);
  const [mode, setMode] = useState<'uniform' | 'ramp'>(hasCurve ? 'ramp' : 'uniform');
  const [activePointIdx, setActivePointIdx] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const curvePoints: SpeedCurvePoint[] =
    clip.speedCurve && clip.speedCurve.length >= 2
      ? clip.speedCurve
      : SPEED_PRESETS[0].points;

  const liveSpeed =
    mode === 'ramp'
      ? evaluateSpeedCurve(curvePoints, clipProgress, clip.speed ?? 1)
      : clip.speed ?? 1;

  const handlePointerDownPoint = (idx: number, e: React.PointerEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setActivePointIdx(idx);

    const onMove = (evt: PointerEvent) => {
      if (!svgRef.current) return;
      const rect = svgRef.current.getBoundingClientRect();
      const relX = (evt.clientX - rect.left) / rect.width;
      const relY = evt.clientY - rect.top;
      const nextSpeed = yToSpeed(relY, rect.height);

      const copy = [...curvePoints];
      const isEdge = idx === 0 || idx === copy.length - 1;
      copy[idx] = {
        t: isEdge ? (idx === 0 ? 0 : 1) : +Math.max(0.05, Math.min(0.95, relX)).toFixed(3),
        speed: nextSpeed,
      };
      onUpdateSpeedCurve(copy.sort((a, b) => a.t - b.t), 'none');
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleAddPoint = () => {
    const t = +Math.max(0.08, Math.min(0.92, clipProgress || 0.5)).toFixed(2);
    const speed = +evaluateSpeedCurve(curvePoints, t, 1).toFixed(2);
    const next = [...curvePoints, { t, speed }].sort((a, b) => a.t - b.t);
    onUpdateSpeedCurve(next, 'none');
  };

  const handleDeletePoint = () => {
    if (activePointIdx === null || curvePoints.length <= 2) return;
    if (activePointIdx === 0 || activePointIdx === curvePoints.length - 1) return;
    const next = curvePoints.filter((_, i) => i !== activePointIdx);
    setActivePointIdx(null);
    onUpdateSpeedCurve(next, 'none');
  };

  const graphW = 320;
  const graphH = 136;
  const pathD = buildCurvePath(curvePoints, graphW, graphH);

  return (
    <div className="space-y-4">
      {/* Mode Switcher */}
      <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-black/40 border border-white/[0.08]">
        <button
          type="button"
          onClick={() => {
            setMode('uniform');
            onUpdateSpeedCurve([], 'none');
          }}
          className={`py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
            mode === 'uniform'
              ? 'bg-amber-500 text-zinc-950 font-semibold'
              : 'text-zinc-400 hover:text-zinc-100'
          }`}
        >
          Sabit Hız
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('ramp');
            if (!clip.speedCurve || clip.speedCurve.length < 2) {
              const preset = SPEED_PRESETS[1];
              onUpdateSpeedCurve(preset.points, preset.id);
            }
          }}
          className={`py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
            mode === 'ramp'
              ? 'bg-teal-400 text-zinc-950 font-semibold'
              : 'text-zinc-400 hover:text-zinc-100'
          }`}
        >
          Hız Eğrisi
        </button>
      </div>

      {clip.kind !== 'video' && (
        <p className="text-[11px] text-zinc-400 leading-relaxed">
          Görsel kliplerde oynatma süresi doğrudan zaman çizelgesi kenarlarından ayarlanır; hız
          eğrisi video kliplerde canlı uygulanır.
        </p>
      )}

      {mode === 'uniform' ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="text-zinc-400">Hız Katsayısı</span>
            <span className="font-mono text-zinc-100 tabular-nums">{clip.speed ?? 1}×</span>
          </div>
          <input
            type="range"
            min={0.25}
            max={4}
            step={0.05}
            value={clip.speed ?? 1}
            disabled={clip.kind !== 'video'}
            onChange={(e) => onUpdateUniformSpeed(Number(e.target.value))}
            className="w-full studio-slider disabled:opacity-40"
            style={{ ['--slider-accent' as string]: '#2dd4bf' }}
          />
          <div className="grid grid-cols-5 gap-1">
            {([0.5, 1, 1.25, 1.5, 2] as const).map((spd) => {
              const active = Math.abs((clip.speed ?? 1) - spd) < 0.01;
              return (
                <button
                  key={spd}
                  type="button"
                  disabled={clip.kind !== 'video'}
                  onClick={() => onUpdateUniformSpeed(spd)}
                  className={`py-1.5 rounded text-[11px] font-mono tabular-nums border transition-colors whitespace-nowrap cursor-pointer disabled:opacity-40 ${
                    active
                      ? 'bg-teal-400/20 border-teal-400 text-teal-200'
                      : 'bg-white/[0.03] border-white/[0.08] text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  {spd}×
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Curve Presets */}
          <div className="grid grid-cols-3 gap-1.5">
            {SPEED_PRESETS.map((preset) => {
              const active = clip.speedPreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onUpdateSpeedCurve(preset.points, preset.id)}
                  className={`p-2 rounded-md border flex flex-col items-center gap-1.5 transition-colors cursor-pointer ${
                    active
                      ? 'bg-teal-500/15 border-teal-400 text-teal-200'
                      : 'bg-white/[0.02] border-white/[0.08] text-zinc-400 hover:border-white/25 hover:text-zinc-200'
                  }`}
                >
                  <svg viewBox="0 0 60 26" className="w-12 h-5 overflow-visible">
                    <path
                      d={buildCurvePath(preset.points, 60, 26)}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                    />
                  </svg>
                  <span className="text-[10px] leading-none whitespace-nowrap">{preset.label}</span>
                </button>
              );
            })}
          </div>

          {/* Interactive SVG Speed Curve Graph */}
          <div className="rounded-lg bg-[#090B0E] border border-white/[0.1] p-2 space-y-2">
            <div className="flex items-center justify-between text-[10px] text-zinc-400 px-1">
              <span>Noktaları sürükleyerek eğriyi şekillendir</span>
              <span className="font-mono text-teal-300 tabular-nums">{liveSpeed.toFixed(2)}×</span>
            </div>

            <div className="flex items-stretch gap-1.5">
              <div className="flex flex-col justify-between text-[9px] font-mono text-zinc-500 tabular-nums py-1">
                <span>5.0×</span>
                <span>2.5×</span>
                <span>1.0×</span>
                <span>0.1×</span>
              </div>

              <svg
                ref={svgRef}
                viewBox={`0 0 ${graphW} ${graphH}`}
                className="flex-1 h-[136px] bg-[#0D1014] rounded border border-white/[0.06] select-none touch-none overflow-visible"
              >
                {/* Horizontal guide lines */}
                {[0.1, 1, 2.5, 5].map((spd) => {
                  const y = speedToY(spd, graphH);
                  return (
                    <line
                      key={spd}
                      x1={0}
                      y1={y}
                      x2={graphW}
                      y2={y}
                      stroke="rgba(255,255,255,0.08)"
                      strokeDasharray={spd === 1 ? '4 4' : '2 3'}
                    />
                  );
                })}

                {/* Smooth curve path */}
                <path
                  d={pathD}
                  fill="none"
                  stroke="#5eead4"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />

                {/* Playhead line */}
                <line
                  x1={Math.max(0, Math.min(1, clipProgress)) * graphW}
                  y1={0}
                  x2={Math.max(0, Math.min(1, clipProgress)) * graphW}
                  y2={graphH}
                  stroke="#f43f5e"
                  strokeWidth="1.5"
                />

                {/* Draggable control points */}
                {curvePoints.map((pt, idx) => {
                  const cx = pt.t * graphW;
                  const cy = speedToY(pt.speed, graphH);
                  const selected = activePointIdx === idx;
                  return (
                    <circle
                      key={`${idx}-${pt.t}`}
                      cx={cx}
                      cy={cy}
                      r={selected ? 6.5 : 5}
                      fill={selected ? '#2dd4bf' : '#ffffff'}
                      stroke="#090B0E"
                      strokeWidth="2"
                      className="cursor-ns-resize"
                      onPointerDown={(e) => handlePointerDownPoint(idx, e)}
                    />
                  );
                })}
              </svg>
            </div>

            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleAddPoint}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] bg-white/[0.06] border border-white/[0.08] text-zinc-200 hover:border-teal-400/60 cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  Nokta Ekle
                </button>
                <button
                  type="button"
                  disabled={
                    activePointIdx === null ||
                    activePointIdx === 0 ||
                    activePointIdx === curvePoints.length - 1
                  }
                  onClick={handleDeletePoint}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] bg-white/[0.04] border border-white/[0.08] text-zinc-400 hover:text-rose-300 disabled:opacity-30 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  Sil
                </button>
              </div>

              <button
                type="button"
                onClick={() => onUpdateSpeedCurve(SPEED_PRESETS[0].points, 'none')}
                className="inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-zinc-100 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Sıfırla
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
