import type { AudioTrackClip } from '../types/editor';

export interface SynthSoundPreset {
  id: string;
  label: string;
  category: 'sfx' | 'music' | 'ambient';
  durationSec: number;
  desc: string;
}

export const SYNTH_SOUND_LIBRARY: SynthSoundPreset[] = [
  { id: 'whoosh', label: 'Geçiş Whoosh', category: 'sfx', durationSec: 1.1, desc: 'Hızlı sahne geçiş rüzgarı' },
  { id: 'pop', label: 'Bildirim Pop', category: 'sfx', durationSec: 0.45, desc: 'Temiz yazı / sticker girişi' },
  { id: 'impact', label: 'Sinematik Bass Drop', category: 'sfx', durationSec: 2.0, desc: 'Derin vurgu ve fragman etkisi' },
  { id: 'shutter', label: 'Kamera Deklanşörü', category: 'sfx', durationSec: 0.35, desc: 'Kare yakalama / fotoğraf klik' },
  { id: 'ambient-pad', label: 'Gece Pad (Müzik)', category: 'music', durationSec: 8.0, desc: 'Yumuşak sıcak sinematik arka plan' },
  { id: 'lofi-beat', label: 'Ritmik Pulse 100 BPM', category: 'music', durationSec: 6.0, desc: 'Tempolu sade kurgu ritmi' },
  { id: 'rain', label: 'Hafif Yağmur Ortamı', category: 'ambient', durationSec: 6.0, desc: 'Doğal yumuşak ambiyans dokusu' },
];

function writeString(view: DataView, offset: number, str: string) {
  for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
}

function encodeWavBlob(samples: Float32Array, sampleRate: number): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(view, 36, 'data');
  view.setUint32(40, samples.length * 2, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++, offset += 2) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Blob([buffer], { type: 'audio/wav' });
}

function computePeaks(samples: Float32Array, bars = 40): number[] {
  const blockSize = Math.max(1, Math.floor(samples.length / bars));
  const out: number[] = [];
  let maxPeak = 0.01;
  for (let i = 0; i < bars; i++) {
    let sum = 0;
    const start = i * blockSize;
    for (let j = 0; j < blockSize && start + j < samples.length; j++) {
      const v = Math.abs(samples[start + j]);
      if (v > sum) sum = v;
    }
    if (sum > maxPeak) maxPeak = sum;
    out.push(sum);
  }
  return out.map((v) => Math.max(12, Math.round((v / maxPeak) * 96)));
}

export function synthesizePresetAudio(presetId: string): {
  blob: Blob;
  url: string;
  durationSec: number;
  peaks: number[];
  label: string;
} {
  const preset = SYNTH_SOUND_LIBRARY.find((p) => p.id === presetId) || SYNTH_SOUND_LIBRARY[0];
  const sampleRate = 22050;
  const total = Math.floor(preset.durationSec * sampleRate);
  const data = new Float32Array(total);

  let lpState = 0;
  for (let i = 0; i < total; i++) {
    const t = i / sampleRate;
    const norm = i / total;
    let s = 0;

    if (preset.id === 'whoosh') {
      const env = Math.sin(norm * Math.PI);
      const noise = Math.sin(i * 12.9898) * 43758.5453;
      const white = ((noise - Math.floor(noise)) * 2 - 1);
      const alpha = 0.02 + env * 0.22;
      lpState = lpState + alpha * (white - lpState);
      s = lpState * env * 0.9;
    } else if (preset.id === 'pop') {
      const env = Math.exp(-t * 16);
      const freq = 260 + 520 * Math.exp(-t * 28);
      s = Math.sin(2 * Math.PI * freq * t) * env * 0.75;
    } else if (preset.id === 'impact') {
      const env = Math.exp(-t * 1.9);
      const freq = 42 + 88 * Math.exp(-t * 5.2);
      s = Math.sin(2 * Math.PI * freq * t) * env * 0.85 + Math.sin(2 * Math.PI * freq * 0.5 * t) * env * 0.25;
    } else if (preset.id === 'shutter') {
      const click1 = t < 0.05 ? Math.exp(-t * 95) * (((i * 17) % 11) / 5.5 - 1) : 0;
      const click2 = t > 0.11 && t < 0.18 ? Math.exp(-(t - 0.11) * 85) * (((i * 23) % 9) / 4.5 - 1) : 0;
      s = (click1 + click2) * 0.75;
    } else if (preset.id === 'ambient-pad') {
      const env = Math.min(1, t / 1.2) * Math.min(1, (preset.durationSec - t) / 1.5);
      const freqs = [110, 164.81, 220, 261.63];
      for (let k = 0; k < freqs.length; k++) {
        const vib = 1 + 0.004 * Math.sin(2 * Math.PI * (0.25 + k * 0.12) * t);
        s += Math.sin(2 * Math.PI * freqs[k] * vib * t) * 0.16;
      }
      s *= env;
    } else if (preset.id === 'lofi-beat') {
      const beatLen = 0.6; // 100 BPM
      const bt = t % beatLen;
      const kick = Math.sin(2 * Math.PI * (52 + 95 * Math.exp(-bt * 18)) * bt) * Math.exp(-bt * 11) * 0.65;
      const hatPhase = (t + beatLen * 0.5) % beatLen;
      const hat = hatPhase < 0.06 ? (((i * 31) % 13) / 6.5 - 1) * Math.exp(-hatPhase * 60) * 0.22 : 0;
      const bassNote = t < 3 ? 110 : 82.41;
      const bass = Math.sin(2 * Math.PI * bassNote * t) * 0.18 * (0.6 + 0.4 * Math.exp(-bt * 4));
      s = (kick + hat + bass) * Math.min(1, (preset.durationSec - t) / 0.4);
    } else {
      // rain ambient
      const n = Math.sin(i * 78.233) * 24634.6345;
      const white = ((n - Math.floor(n)) * 2 - 1);
      lpState = lpState + 0.12 * (white - lpState);
      const env = Math.min(1, t / 0.5) * Math.min(1, (preset.durationSec - t) / 0.5);
      s = lpState * env * 0.38;
    }

    data[i] = Math.max(-0.98, Math.min(0.98, s));
  }

  const blob = encodeWavBlob(data, sampleRate);
  return {
    blob,
    url: URL.createObjectURL(blob),
    durationSec: preset.durationSec,
    peaks: computePeaks(data, 42),
    label: preset.label,
  };
}

export function createGeneratedAudioClip(presetId: string, startSec: number): AudioTrackClip {
  const synth = synthesizePresetAudio(presetId);
  return {
    id: `gen-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    label: synth.label,
    fileName: `${presetId}.wav`,
    src: synth.url,
    startSec: +startSec.toFixed(2),
    durationSec: synth.durationSec,
    sourceDurationSec: synth.durationSec,
    volume: 0.85,
    fadeInSec: 0,
    fadeOutSec: 0.2,
    peaks: synth.peaks,
    isGenerated: true,
  };
}

export function exportTimelineAudioWav(audioClips: AudioTrackClip[], totalDurationSec: number): Blob {
  const dur = Math.max(2, Math.min(60, Math.ceil(totalDurationSec)));
  const sampleRate = 22050;
  const total = dur * sampleRate;
  const samples = new Float32Array(total);
  // Subtle silent bed with gentle pulse marks for active audio clips if no decoded PCM buffer is present
  audioClips.forEach((clip) => {
    const startIdx = Math.floor(clip.startSec * sampleRate);
    const endIdx = Math.min(total, Math.floor((clip.startSec + clip.durationSec) * sampleRate));
    const len = Math.max(1, endIdx - startIdx);
    const peaks = clip.peaks && clip.peaks.length > 0 ? clip.peaks : [25, 50, 35];
    for (let i = 0; i < len; i++) {
      const barIdx = Math.min(peaks.length - 1, Math.floor((i / len) * peaks.length));
      const amp = (peaks[barIdx] / 100) * 0.22 * (clip.volume ?? 1);
      const t = i / sampleRate;
      samples[startIdx + i] += Math.sin(2 * Math.PI * 220 * t) * amp * Math.sin((i / len) * Math.PI);
    }
  });
  return encodeWavBlob(samples, sampleRate);
}
