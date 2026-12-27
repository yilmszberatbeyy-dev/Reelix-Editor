import type { MediaLibraryItem } from '../types/editor';

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => {
      const retry = new Image();
      retry.onload = () => resolve(retry);
      retry.onerror = (err) => reject(err);
      retry.src = src;
    };
    img.src = src;
  });
}

function generateVideoThumbnail(videoUrl: string): Promise<{
  duration: number;
  width: number;
  height: number;
  thumbnail: string;
}> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;
    video.src = videoUrl;

    const timeout = window.setTimeout(() => {
      reject(new Error('Video yükleme zaman aşımına uğradı.'));
    }, 12000);

    video.onloadedmetadata = () => {
      const targetTime = Math.min(0.4, Math.max(0, video.duration * 0.1));
      video.currentTime = targetTime;
    };

    video.onseeked = () => {
      window.clearTimeout(timeout);
      try {
        const w = video.videoWidth || 640;
        const h = video.videoHeight || 360;
        const thumbW = 320;
        const thumbH = Math.max(180, Math.round((h / w) * thumbW));
        const canvas = document.createElement('canvas');
        canvas.width = thumbW;
        canvas.height = thumbH;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(video, 0, 0, thumbW, thumbH);
        }
        resolve({
          duration: Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 5,
          width: w,
          height: h,
          thumbnail: canvas.toDataURL('image/jpeg', 0.78),
        });
      } catch {
        resolve({
          duration: Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 5,
          width: video.videoWidth || 1280,
          height: video.videoHeight || 720,
          thumbnail: '',
        });
      }
    };

    video.onerror = () => {
      window.clearTimeout(timeout);
      reject(new Error('Desteklenmeyen video formatı.'));
    };
  });
}

function getAudioDuration(audioUrl: string): Promise<number> {
  return new Promise((resolve) => {
    const audio = document.createElement('audio');
    audio.preload = 'metadata';
    audio.src = audioUrl;
    audio.onloadedmetadata = () => {
      resolve(Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 10);
    };
    audio.onerror = () => resolve(10);
  });
}

export async function extractAudioPeaks(file: File, barCount = 56): Promise<number[]> {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return [];
    const ctx = new AudioCtx();
    const arrayBuf = await file.arrayBuffer();
    const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
    const channelData = decoded.getChannelData(0);
    const blockSize = Math.max(1, Math.floor(channelData.length / barCount));
    const rawPeaks: number[] = [];

    for (let i = 0; i < barCount; i++) {
      const start = i * blockSize;
      let sum = 0;
      const step = Math.max(1, Math.floor(blockSize / 64));
      let count = 0;
      for (let j = start; j < start + blockSize && j < channelData.length; j += step) {
        sum += Math.abs(channelData[j]);
        count++;
      }
      rawPeaks.push(count > 0 ? sum / count : 0);
    }

    const maxPeak = Math.max(0.01, ...rawPeaks);
    await ctx.close().catch(() => {});
    return rawPeaks.map((p) => Math.max(12, Math.round((p / maxPeak) * 96)));
  } catch {
    return [];
  }
}

export async function importMediaFile(file: File): Promise<MediaLibraryItem & { peaks?: number[] }> {
  const objectUrl = URL.createObjectURL(file);
  const cleanName = file.name.replace(/\.[^/.]+$/, '');
  const id = `media-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  if (file.type.startsWith('video/')) {
    const meta = await generateVideoThumbnail(objectUrl);
    return {
      id,
      label: cleanName,
      fileName: file.name,
      kind: 'video',
      src: objectUrl,
      thumbnail: meta.thumbnail,
      durationSec: +meta.duration.toFixed(2),
      width: meta.width,
      height: meta.height,
      fps: '30 fps',
      codec: file.type.replace('video/', '').toUpperCase() || 'VIDEO',
    };
  }

  if (file.type.startsWith('audio/')) {
    const [duration, peaks] = await Promise.all([
      getAudioDuration(objectUrl),
      extractAudioPeaks(file),
    ]);
    return {
      id,
      label: cleanName,
      fileName: file.name,
      kind: 'audio',
      src: objectUrl,
      thumbnail: '',
      durationSec: +duration.toFixed(2),
      width: 0,
      height: 0,
      fps: '48 kHz',
      codec: file.type.replace('audio/', '').toUpperCase() || 'AUDIO',
      peaks,
    };
  }

  // Image clip (default 5s duration)
  const img = await loadImageElement(objectUrl);
  return {
    id,
    label: cleanName,
    fileName: file.name,
    kind: 'image',
    src: objectUrl,
    thumbnail: objectUrl,
    durationSec: 5,
    width: img.naturalWidth || 1280,
    height: img.naturalHeight || 720,
    fps: 'Sabit',
    codec: file.type.replace('image/', '').toUpperCase() || 'IMAGE',
  };
}
