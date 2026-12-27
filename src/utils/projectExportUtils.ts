import type { EditorClip, LutProfile, SubtitleSegment } from '../types/editor';

function formatVttTime(sec: number): string {
  const safe = Math.max(0, sec);
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = Math.floor(safe % 60);
  const ms = Math.round((safe % 1) * 1000);
  const pad = (n: number, len = 2) => String(n).padStart(len, '0');
  return `${pad(h)}:${pad(m)}:${pad(s)}.${pad(ms, 3)}`;
}

function formatEdlTime(sec: number, fps = 30): string {
  const safe = Math.max(0, sec);
  const totalFrames = Math.floor(safe * fps);
  const ff = totalFrames % fps;
  const s = Math.floor(safe) % 60;
  const m = Math.floor(safe / 60) % 60;
  const h = Math.floor(safe / 3600);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(h)}:${pad(m)}:${pad(s)}:${pad(ff)}`;
}

export function generateVttContent(segments: SubtitleSegment[]): string {
  const body = segments
    .slice()
    .sort((a, b) => a.startSec - b.startSec)
    .map(
      (seg, idx) =>
        `${idx + 1}\n${formatVttTime(seg.startSec)} --> ${formatVttTime(seg.endSec)}\n${seg.text.trim()}\n`,
    )
    .join('\n');
  return `WEBVTT\n\n${body}`;
}

export function generateEdlContent(projectTitle: string, clips: EditorClip[], fps = 30): string {
  const lines = [`TITLE: ${projectTitle || 'REELIX_PROJECT'}`, 'FCM: NON-DROP FRAME', ''];
  clips.forEach((clip, idx) => {
    const num = String(idx + 1).padStart(3, '0');
    const srcIn = formatEdlTime(clip.sourceStartSec, fps);
    const srcOut = formatEdlTime(clip.sourceStartSec + clip.durationSec, fps);
    const recIn = formatEdlTime(clip.startSec, fps);
    const recOut = formatEdlTime(clip.startSec + clip.durationSec, fps);
    const kindCode = clip.kind === 'video' ? 'V' : 'V';
    const transCode = clip.transitionIn && clip.transitionIn !== 'cut' ? 'D' : 'C';
    lines.push(`${num}  AX       ${kindCode}     ${transCode}        ${srcIn} ${srcOut} ${recIn} ${recOut}`);
    lines.push(`* FROM CLIP NAME: ${clip.fileName}`);
    lines.push('');
  });
  return lines.join('\n');
}

export function generateFcpxmlContent(
  projectTitle: string,
  clips: EditorClip[],
  width: number,
  height: number,
  fps = 30,
): string {
  const totalSec = clips.reduce((acc, c) => Math.max(acc, c.startSec + c.durationSec), 0);
  const clipNodes = clips
    .map(
      (c, i) =>
        `            <clip name="${c.label.replace(/[<>&"]/g, '')}" offset="${c.startSec.toFixed(2)}s" duration="${c.durationSec.toFixed(2)}s" start="${c.sourceStartSec.toFixed(2)}s" lane="0">
              <video name="clip_${i + 1}" offset="0s" duration="${c.sourceDurationSec.toFixed(2)}s" />
            </clip>`,
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<fcpxml version="1.9">
  <resources>
    <format id="r1" width="${width}" height="${height}" frameDuration="1/${fps}s" />
  </resources>
  <library>
    <event name="${projectTitle.replace(/[<>&"]/g, '')}">
      <project name="${projectTitle.replace(/[<>&"]/g, '')}">
        <sequence format="r1" duration="${totalSec.toFixed(2)}s">
          <spine>
${clipNodes}
          </spine>
        </sequence>
      </project>
    </event>
  </library>
</fcpxml>`;
}

export function parseCubeLut(raw: string, fileName: string): LutProfile | null {
  const lines = raw.split(/\r?\n/);
  let count = 0;
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let darkSum = 0;
  let darkCount = 0;
  let brightSum = 0;
  let brightCount = 0;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#') || /^[A-Z_]+/i.test(trimmed)) continue;
    const parts = trimmed.split(/\s+/).map(Number);
    if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) continue;
    const [r, g, b] = parts;
    sumR += r;
    sumG += g;
    sumB += b;
    count++;
    const lum = r * 0.299 + g * 0.587 + b * 0.114;
    if (lum < 0.35) {
      darkSum += lum;
      darkCount++;
    } else if (lum > 0.65) {
      brightSum += lum;
      brightCount++;
    }
  }
  if (count < 8) return null;

  const avgR = sumR / count;
  const avgG = sumG / count;
  const avgB = sumB / count;
  const avgLum = avgR * 0.299 + avgG * 0.587 + avgB * 0.114;
  const darkAvg = darkCount ? darkSum / darkCount : 0.2;
  const brightAvg = brightCount ? brightSum / brightCount : 0.8;
  const dynamicSpread = Math.max(0.4, Math.min(1.5, (brightAvg - darkAvg) / 0.62));
  const warmth = (avgR - avgB) * 90;
  const tint = (avgG - (avgR + avgB) * 0.5) * 65;

  return {
    name: fileName.replace(/\.cube$/i, ''),
    exposureMul: Math.max(0.7, Math.min(1.3, avgLum / 0.5)),
    contrastMul: dynamicSpread,
    saturationMul: Math.max(0.4, Math.min(1.6, 1 + Math.abs(avgR - avgB) * 0.9)),
    warmthShift: Math.max(-35, Math.min(40, warmth)),
    tintShift: Math.max(-35, Math.min(35, tint)),
  };
}
