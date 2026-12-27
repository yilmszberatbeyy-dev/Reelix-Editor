import { useState } from 'react';
import { Play, Plus, Trash2, Upload, Volume2 } from 'lucide-react';
import type { AudioMixerConfig, AudioTrackClip } from '../types/editor';
import { formatShortTime } from '../data/concepts';
import { SYNTH_SOUND_LIBRARY, synthesizePresetAudio } from '../utils/studioAudio';

interface AudioStudioPanelProps {
  audioClips: AudioTrackClip[];
  audioMixer: AudioMixerConfig;
  onChangeMixer: (updater: (prev: AudioMixerConfig) => AudioMixerConfig) => void;
  onUploadAudio: () => void;
  onAddSynthPreset: (presetId: string) => void;
  onDeleteAudioClip: (id: string) => void;
}

export function AudioStudioPanel({
  audioClips,
  audioMixer,
  onChangeMixer,
  onUploadAudio,
  onAddSynthPreset,
  onDeleteAudioClip,
}: AudioStudioPanelProps) {
  const [sfxFilter, setSfxFilter] = useState<'all' | 'sfx' | 'music' | 'ambient'>('all');
  const [ttsText, setTtsText] = useState<string>('Reelix Editor ile profesyonel kurgu.');
  const [ttsRate, setTtsRate] = useState<number>(1.0);

  const visibleSounds = SYNTH_SOUND_LIBRARY.filter(
    (s) => sfxFilter === 'all' || s.category === sfxFilter,
  );

  const handlePreviewSynth = (presetId: string) => {
    const out = synthesizePresetAudio(presetId);
    const a = new Audio(out.url);
    a.volume = 0.7;
    a.play().catch(() => {});
    a.onended = () => URL.revokeObjectURL(out.url);
  };

  const handleSpeakTts = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || !ttsText.trim()) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(ttsText.trim());
    utter.lang = 'tr-TR';
    utter.rate = ttsRate;
    window.speechSynthesis.speak(utter);
  };

  return (
    <div className="flex-1 flex flex-col p-3 gap-3 overflow-y-auto studio-scroll text-xs">
      {/* Upload Audio */}
      <button
        type="button"
        onClick={onUploadAudio}
        className="w-full py-2 px-3 rounded-lg border border-dashed border-white/[0.16] hover:border-sky-400/60 text-[11px] text-zinc-200 flex items-center justify-center gap-1.5 cursor-pointer"
      >
        <Upload className="w-3.5 h-3.5 text-sky-400" />
        Ses Dosyası Yükle
      </button>

      {/* Real Web Audio EQ & Pan Mixer */}
      <div className="p-2.5 rounded-lg bg-black/25 border border-white/[0.07] space-y-2">
        <div className="text-[11px] font-medium text-zinc-300">Canlı Ses Mikseri & EQ</div>
        <div className="space-y-0.5">
          <div className="flex justify-between text-[10px]">
            <span className="text-zinc-400">Ana Ses</span>
            <span className="font-mono text-zinc-200 tabular-nums">
              {Math.round(audioMixer.masterVolume * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={1.5}
            step={0.05}
            value={audioMixer.masterVolume}
            onChange={(e) => onChangeMixer((m) => ({ ...m, masterVolume: Number(e.target.value) }))}
            className="w-full studio-slider"
            style={{ ['--slider-accent' as string]: '#38bdf8' }}
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <label className="space-y-0.5">
            <div className="flex justify-between text-[10px]">
              <span className="text-zinc-400">Bas</span>
              <span className="font-mono text-zinc-200 tabular-nums">+{audioMixer.bassBoost}dB</span>
            </div>
            <input
              type="range"
              min={0}
              max={15}
              value={audioMixer.bassBoost}
              onChange={(e) => onChangeMixer((m) => ({ ...m, bassBoost: Number(e.target.value) }))}
              className="w-full studio-slider"
              style={{ ['--slider-accent' as string]: '#38bdf8' }}
            />
          </label>
          <label className="space-y-0.5">
            <div className="flex justify-between text-[10px]">
              <span className="text-zinc-400">Tiz</span>
              <span className="font-mono text-zinc-200 tabular-nums">
                {audioMixer.trebleBoost > 0 ? `+${audioMixer.trebleBoost}` : audioMixer.trebleBoost}dB
              </span>
            </div>
            <input
              type="range"
              min={-10}
              max={12}
              value={audioMixer.trebleBoost}
              onChange={(e) => onChangeMixer((m) => ({ ...m, trebleBoost: Number(e.target.value) }))}
              className="w-full studio-slider"
              style={{ ['--slider-accent' as string]: '#38bdf8' }}
            />
          </label>
        </div>
        <div className="space-y-0.5">
          <div className="flex justify-between text-[10px]">
            <span className="text-zinc-400">Sol / Sağ Denge (Pan)</span>
            <span className="font-mono text-zinc-200 tabular-nums">
              {audioMixer.pan === 0 ? 'Merkez' : audioMixer.pan < 0 ? `L ${Math.round(-audioMixer.pan * 100)}` : `R ${Math.round(audioMixer.pan * 100)}`}
            </span>
          </div>
          <input
            type="range"
            min={-1}
            max={1}
            step={0.1}
            value={audioMixer.pan}
            onChange={(e) => onChangeMixer((m) => ({ ...m, pan: Number(e.target.value) }))}
            className="w-full studio-slider"
            style={{ ['--slider-accent' as string]: '#38bdf8' }}
          />
        </div>
        <label className="flex items-center justify-between text-[11px] text-zinc-300 cursor-pointer pt-0.5">
          <span>Mono Çıkış</span>
          <input
            type="checkbox"
            checked={audioMixer.mono}
            onChange={(e) => onChangeMixer((m) => ({ ...m, mono: e.target.checked }))}
            className="accent-sky-400 w-3.5 h-3.5"
          />
        </label>
      </div>

      {/* Built-in Synthesized SFX & Music Library */}
      <div className="space-y-1.5 pt-2 border-t border-white/[0.07]">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-medium text-zinc-300">Hazır Ses & Müzik</span>
          <div className="flex items-center gap-1">
            {(['all', 'sfx', 'music', 'ambient'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSfxFilter(cat)}
                className={`px-1.5 py-0.5 rounded text-[10px] cursor-pointer ${
                  sfxFilter === cat ? 'bg-sky-500/25 text-sky-200' : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                {cat === 'all' ? 'Tümü' : cat === 'sfx' ? 'Efekt' : cat === 'music' ? 'Müzik' : 'Ortam'}
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-1">
          {visibleSounds.map((preset) => (
            <div
              key={preset.id}
              className="p-2 rounded bg-white/[0.03] border border-white/[0.07] flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="text-[11px] text-zinc-100 truncate">{preset.label}</div>
                <div className="text-[10px] text-zinc-500 truncate">{preset.durationSec.toFixed(1)}s · {preset.desc}</div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  title="Önizle"
                  onClick={() => handlePreviewSynth(preset.id)}
                  className="p-1 rounded bg-white/[0.05] text-zinc-300 hover:text-white cursor-pointer"
                >
                  <Play className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  title="A2 Kanalına Ekle"
                  onClick={() => onAddSynthPreset(preset.id)}
                  className="p-1 rounded bg-sky-500/20 text-sky-200 hover:bg-sky-500/35 cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Text-to-Speech Preview (Web Speech API) */}
      <div className="p-2.5 rounded-lg bg-black/25 border border-white/[0.07] space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-medium text-zinc-300 inline-flex items-center gap-1">
            <Volume2 className="w-3 h-3 text-amber-400" />
            Metinden Sese (Seslendirme)
          </span>
          <span className="font-mono text-[10px] text-zinc-400 tabular-nums">{ttsRate.toFixed(1)}×</span>
        </div>
        <textarea
          rows={2}
          value={ttsText}
          onChange={(e) => setTtsText(e.target.value)}
          className="w-full px-2 py-1.5 rounded bg-black/40 border border-white/[0.08] text-[11px] text-zinc-100 resize-none"
        />
        <div className="flex items-center justify-between gap-2">
          <input
            type="range"
            min={0.7}
            max={1.4}
            step={0.1}
            value={ttsRate}
            onChange={(e) => setTtsRate(Number(e.target.value))}
            className="flex-1 studio-slider"
            style={{ ['--slider-accent' as string]: '#e89d24' }}
          />
          <button
            type="button"
            onClick={handleSpeakTts}
            className="px-2.5 py-1 rounded bg-amber-500/20 border border-amber-400/50 text-[11px] text-amber-200 hover:bg-amber-500/30 whitespace-nowrap cursor-pointer"
          >
            Seslendir
          </button>
        </div>
      </div>

      {/* Active A2 Clips */}
      {audioClips.length > 0 && (
        <div className="space-y-1.5 pt-2 border-t border-white/[0.07]">
          <div className="text-[11px] text-zinc-400">Zaman Çizelgesindeki Sesler</div>
          {audioClips.map((aud) => (
            <div
              key={aud.id}
              className="p-2 rounded bg-sky-950/35 border border-sky-400/25 flex items-center justify-between gap-2 text-xs"
            >
              <div className="min-w-0">
                <div className="text-sky-100 truncate">{aud.label}</div>
                <div className="font-mono text-[10px] text-sky-300/70 tabular-nums">
                  {formatShortTime(aud.durationSec)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onDeleteAudioClip(aud.id)}
                className="p-1 text-zinc-500 hover:text-rose-400 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
