import { useRef, useState } from 'react';
import { Copy, ClipboardPaste, RotateCcw, SlidersHorizontal, Sparkles, Upload } from 'lucide-react';
import {
  DEFAULT_GRADE,
  LOOK_PRESETS,
  type ColorGrade,
  type ScopeMode,
} from '../types/editor';
import { parseCubeLut } from '../utils/projectExportUtils';

interface ColorLabPanelProps {
  grade: ColorGrade;
  onChangeGrade: (next: ColorGrade) => void;
  compareEnabled: boolean;
  compareSplit: number;
  onToggleCompare: () => void;
  onChangeCompareSplit: (pct: number) => void;
  histogram: { r: number[]; g: number[]; b: number[] } | null;
  waveform?: number[] | null;
  scopeMode?: ScopeMode;
  onChangeScopeMode?: (mode: ScopeMode) => void;
}

const SLIDERS: { key: keyof ColorGrade; label: string; min: number; max: number; unit: string }[] = [
  { key: 'exposure', label: 'Pozlama', min: 50, max: 160, unit: '%' },
  { key: 'brightness', label: 'Parlaklık', min: 50, max: 150, unit: '%' },
  { key: 'contrast', label: 'Kontrast', min: 50, max: 180, unit: '%' },
  { key: 'saturation', label: 'Doygunluk', min: 0, max: 200, unit: '%' },
  { key: 'warmth', label: 'Sıcaklık', min: -40, max: 50, unit: '' },
  { key: 'tint', label: 'Tint (Ton)', min: -40, max: 40, unit: '°' },
  { key: 'highlights', label: 'Açık Alanlar', min: -50, max: 50, unit: '' },
  { key: 'shadows', label: 'Gölgeler', min: -50, max: 50, unit: '' },
  { key: 'vignette', label: 'Vinyet', min: 0, max: 100, unit: '%' },
  { key: 'blur', label: 'Bulanıklık', min: 0, max: 10, unit: 'px' },
];

export function ColorLabPanel({
  grade,
  onChangeGrade,
  compareEnabled,
  compareSplit,
  onToggleCompare,
  onChangeCompareSplit,
  histogram,
  waveform,
  scopeMode = 'none',
  onChangeScopeMode,
}: ColorLabPanelProps) {
  const [scopeTab, setScopeTab] = useState<'rgb' | 'wave'>('rgb');
  const [copiedGrade, setCopiedGrade] = useState<ColorGrade | null>(null);
  const [lutName, setLutName] = useState<string | null>(null);
  const lutInputRef = useRef<HTMLInputElement>(null);

  const handleAutoColor = () => {
    onChangeGrade({
      ...DEFAULT_GRADE,
      exposure: 104,
      brightness: 102,
      contrast: 112,
      saturation: 110,
      warmth: 4,
      tint: -2,
      highlights: -6,
      shadows: 10,
      vignette: 12,
      blur: 0,
    });
  };

  const handleImportCube = async (file: File) => {
    try {
      const profile = parseCubeLut(await file.text(), file.name);
      if (!profile) return;
      setLutName(profile.name);
      onChangeGrade({
        ...grade,
        exposure: Math.round(Math.max(55, Math.min(155, grade.exposure * profile.exposureMul))),
        contrast: Math.round(Math.max(55, Math.min(175, grade.contrast * profile.contrastMul))),
        saturation: Math.round(Math.max(0, Math.min(195, grade.saturation * profile.saturationMul))),
        warmth: Math.round(Math.max(-40, Math.min(50, grade.warmth + profile.warmthShift))),
        tint: Math.round(Math.max(-40, Math.min(40, grade.tint + profile.tintShift))),
      });
    } catch {
      // ignore malformed cube
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-200">
          <SlidersHorizontal className="w-3.5 h-3.5 text-amber-400" />
          Renk Laboratuvarı
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCopiedGrade({ ...grade })}
            title="Renk ayarını kopyala"
            className="p-1 text-zinc-400 hover:text-zinc-100 cursor-pointer"
          >
            <Copy className="w-3 h-3" />
          </button>
          <button
            type="button"
            disabled={!copiedGrade}
            onClick={() => copiedGrade && onChangeGrade(copiedGrade)}
            title="Renk ayarını yapıştır"
            className="p-1 text-zinc-400 hover:text-amber-300 disabled:opacity-30 cursor-pointer"
          >
            <ClipboardPaste className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={handleAutoColor}
            className="inline-flex items-center gap-1 text-[11px] text-amber-300 hover:text-amber-200 cursor-pointer"
            title="Otomatik renk dengesi"
          >
            <Sparkles className="w-3 h-3" />
            Oto
          </button>
          <button
            type="button"
            onClick={() => {
              setLutName(null);
              onChangeGrade(DEFAULT_GRADE);
            }}
            className="inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-zinc-100 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Real-time RGB Histogram & Waveform Scope */}
      {(histogram || waveform) && (
        <div className="rounded-lg bg-[#090B0E] border border-white/[0.08] p-2 space-y-1.5">
          <div className="flex items-center justify-between text-[10px]">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setScopeTab('rgb')}
                className={`cursor-pointer ${scopeTab === 'rgb' ? 'text-amber-300 font-medium' : 'text-zinc-500'}`}
              >
                RGB Histogram
              </button>
              <button
                type="button"
                onClick={() => setScopeTab('wave')}
                className={`cursor-pointer ${scopeTab === 'wave' ? 'text-teal-300 font-medium' : 'text-zinc-500'}`}
              >
                Waveform
              </button>
            </div>
            <span className="font-mono text-zinc-600">{scopeTab === 'rgb' ? 'R·G·B' : 'LUMA'}</span>
          </div>
          {scopeTab === 'rgb' && histogram ? (
            <div className="h-12 flex items-end gap-[2px] overflow-hidden">
              {histogram.r.map((rv, i) => {
                const gv = histogram.g[i] || 0;
                const bv = histogram.b[i] || 0;
                return (
                  <div key={i} className="flex-1 h-full relative flex items-end">
                    <div className="w-full absolute bottom-0 bg-rose-500/45" style={{ height: `${rv}%` }} />
                    <div className="w-full absolute bottom-0 bg-emerald-400/45" style={{ height: `${gv}%` }} />
                    <div className="w-full absolute bottom-0 bg-sky-400/45" style={{ height: `${bv}%` }} />
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="h-12 flex items-end gap-[2px] overflow-hidden">
              {(waveform || []).map((val, i) => (
                <div key={i} className="flex-1 h-full relative flex items-end">
                  <div
                    className="w-full rounded-t-[1px] bg-teal-400/70"
                    style={{ height: `${Math.max(4, val)}%` }}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Exposure Scopes: Zebra & False Color + .CUBE LUT */}
      <div className="space-y-2 pb-2 border-b border-white/[0.07]">
        {onChangeScopeMode && (
          <div className="grid grid-cols-3 gap-1">
            {(
              [
                ['none', 'Normal'],
                ['zebra', 'Zebra'],
                ['false-color', 'False Color'],
              ] as const
            ).map(([m, lbl]) => (
              <button
                key={m}
                type="button"
                onClick={() => onChangeScopeMode(m)}
                className={`py-1 rounded text-[10px] border cursor-pointer ${
                  scopeMode === m
                    ? 'bg-teal-500/20 border-teal-400 text-teal-200'
                    : 'bg-black/30 border-white/[0.08] text-zinc-400 hover:text-white'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between gap-2">
          <input
            ref={lutInputRef}
            type="file"
            accept=".cube"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleImportCube(f);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => lutInputRef.current?.click()}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 rounded bg-white/[0.04] border border-white/[0.08] hover:border-amber-400/60 text-[11px] text-zinc-200 cursor-pointer"
          >
            <Upload className="w-3 h-3 text-amber-400" />
            {lutName ? `LUT: ${lutName}` : '.CUBE LUT İçe Aktar'}
          </button>
        </div>

        <label className="flex items-center justify-between text-xs text-zinc-300 cursor-pointer pt-0.5">
          <span>Öncesi / Sonrası Karşılaştır</span>
          <input
            type="checkbox"
            checked={compareEnabled}
            onChange={onToggleCompare}
            className="accent-amber-500 w-4 h-4"
          />
        </label>
        {compareEnabled && (
          <input
            type="range"
            min={5}
            max={95}
            value={compareSplit}
            onChange={(e) => onChangeCompareSplit(Number(e.target.value))}
            className="w-full studio-slider"
            style={{ ['--slider-accent' as string]: '#e89d24' }}
          />
        )}
      </div>

      {/* Look Presets */}
      <div className="grid grid-cols-2 gap-1.5">
        {LOOK_PRESETS.map((look) => (
          <button
            key={look.id}
            type="button"
            onClick={() => onChangeGrade(look.grade)}
            className="px-2 py-1.5 rounded text-[11px] bg-white/[0.03] border border-white/[0.08] text-zinc-300 hover:border-amber-400/60 hover:text-amber-200 transition-colors truncate cursor-pointer"
          >
            {look.name}
          </button>
        ))}
      </div>

      {/* Sliders */}
      <div className="space-y-3 pt-1">
        {SLIDERS.map((ctrl) => (
          <div key={ctrl.key} className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-zinc-400">{ctrl.label}</span>
              <span className="font-mono text-zinc-200 tabular-nums">
                {grade[ctrl.key]}
                {ctrl.unit}
              </span>
            </div>
            <input
              type="range"
              min={ctrl.min}
              max={ctrl.max}
              value={grade[ctrl.key]}
              onChange={(e) => onChangeGrade({ ...grade, [ctrl.key]: Number(e.target.value) })}
              className="w-full studio-slider"
              style={{ ['--slider-accent' as string]: '#e89d24' }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
