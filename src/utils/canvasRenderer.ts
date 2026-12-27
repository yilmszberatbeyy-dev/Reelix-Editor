import type {
  ActiveEffect,
  AspectPreset,
  BlendModeType,
  CaptionStyle,
  ChromaKeyConfig,
  ColorGrade,
  CropConfig,
  FitMode,
  KeyframePoint,
  MaskConfig,
  OverlayItem,
  ScopeMode,
  SpeedCurvePoint,
  SubtitleSegment,
  SubtitleStyleConfig,
} from '../types/editor';

export function getCanvasDimensions(
  aspect: AspectPreset,
  scaleResolution: '480p' | '720p' | '1080p' | '1440p' | '4k' = '720p',
): { width: number; height: number } {
  const baseShort =
    scaleResolution === '4k'
      ? 2160
      : scaleResolution === '1440p'
      ? 1440
      : scaleResolution === '1080p'
      ? 1080
      : scaleResolution === '480p'
      ? 480
      : 720;

  switch (aspect) {
    case '9:16':
      return { width: baseShort, height: Math.round((baseShort * 16) / 9) };
    case '4:5':
      return { width: baseShort, height: Math.round((baseShort * 5) / 4) };
    case '1:1':
      return { width: baseShort, height: baseShort };
    case '16:9':
    default:
      return { width: Math.round((baseShort * 16) / 9), height: baseShort };
  }
}

export function evaluateKeyframes(
  keyframes: KeyframePoint[] | undefined,
  tNorm: number,
  defaults: { scale: number; opacity: number; rotation: number; offsetX: number; offsetY: number },
): { scale: number; opacity: number; rotation: number; offsetX: number; offsetY: number } {
  if (!keyframes || keyframes.length === 0) return defaults;
  const sorted = [...keyframes].sort((a, b) => a.timeNorm - b.timeNorm);
  const t = Math.max(0, Math.min(1, tNorm));
  if (t <= sorted[0].timeNorm) {
    const p = sorted[0];
    return { scale: p.scale, opacity: p.opacity, rotation: p.rotation, offsetX: p.offsetX, offsetY: p.offsetY };
  }
  const last = sorted[sorted.length - 1];
  if (t >= last.timeNorm) {
    return { scale: last.scale, opacity: last.opacity, rotation: last.rotation, offsetX: last.offsetX, offsetY: last.offsetY };
  }
  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (t >= a.timeNorm && t <= b.timeNorm) {
      let u = (t - a.timeNorm) / Math.max(0.0001, b.timeNorm - a.timeNorm);
      if (a.easing === 'ease-in') u = u * u;
      else if (a.easing === 'ease-out') u = 1 - (1 - u) * (1 - u);
      else if (a.easing === 'ease-in-out') u = u * u * (3 - 2 * u);
      return {
        scale: a.scale + (b.scale - a.scale) * u,
        opacity: a.opacity + (b.opacity - a.opacity) * u,
        rotation: a.rotation + (b.rotation - a.rotation) * u,
        offsetX: a.offsetX + (b.offsetX - a.offsetX) * u,
        offsetY: a.offsetY + (b.offsetY - a.offsetY) * u,
      };
    }
  }
  return defaults;
}

export function evaluateSpeedCurve(
  points: SpeedCurvePoint[] | undefined,
  tNorm: number,
  fallbackSpeed = 1,
): number {
  if (!points || points.length === 0) return fallbackSpeed;
  const clampedT = Math.max(0, Math.min(1, tNorm));
  const sorted = [...points].sort((a, b) => a.t - b.t);
  if (clampedT <= sorted[0].t) return sorted[0].speed;
  if (clampedT >= sorted[sorted.length - 1].t) return sorted[sorted.length - 1].speed;

  for (let i = 0; i < sorted.length - 1; i++) {
    const p0 = sorted[i];
    const p1 = sorted[i + 1];
    if (clampedT >= p0.t && clampedT <= p1.t) {
      const span = Math.max(0.0001, p1.t - p0.t);
      const local = (clampedT - p0.t) / span;
      const eased = local * local * (3 - 2 * local);
      return p0.speed + (p1.speed - p0.speed) * eased;
    }
  }
  return fallbackSpeed;
}

export function buildFilterString(
  grade: ColorGrade,
  effects: ActiveEffect[] = [],
  extraBlurPx = 0,
): string {
  const monoFx = effects.find((e) => e.enabled && e.type === 'mono');
  const vintageFx = effects.find((e) => e.enabled && e.type === 'vintage');
  const sharpenFx = effects.find((e) => e.enabled && e.type === 'sharpen');
  const blurFx = effects.find((e) => e.enabled && e.type === 'blur');
  const vhsFx = effects.find((e) => e.enabled && e.type === 'vhs');
  const glowFx = effects.find((e) => e.enabled && e.type === 'glow');
  const invertFx = effects.find((e) => e.enabled && e.type === 'color-invert');
  const neonFx = effects.find((e) => e.enabled && e.type === 'neon');

  const brightFromExp =
    grade.exposure *
    ((grade.brightness ?? 100) / 100) *
    (1 + (grade.highlights ?? 0) * 0.002 + (grade.shadows ?? 0) * 0.002) *
    (glowFx ? 1 + (glowFx.intensity / 100) * 0.14 : 1) *
    (neonFx ? 1 + (neonFx.intensity / 100) * 0.1 : 1);

  const contrastTotal =
    grade.contrast +
    (sharpenFx ? (sharpenFx.intensity / 100) * 28 : 0) +
    (neonFx ? (neonFx.intensity / 100) * 32 : 0) -
    (vhsFx ? (vhsFx.intensity / 100) * 8 : 0);

  const satTotal = monoFx
    ? Math.max(0, grade.saturation * (1 - monoFx.intensity / 100))
    : grade.saturation +
      (vhsFx ? (vhsFx.intensity / 100) * 18 : 0) +
      (neonFx ? (neonFx.intensity / 100) * 95 : 0);

  const sepia =
    Math.max(0, grade.warmth) +
    (vintageFx ? (vintageFx.intensity / 100) * 52 : 0) +
    (vhsFx ? (vhsFx.intensity / 100) * 14 : 0);

  const hueRotate = (grade.warmth < 0 ? grade.warmth * 1.6 : 0) + (grade.tint ?? 0);
  const totalBlur =
    grade.blur + extraBlurPx + (blurFx ? (blurFx.intensity / 100) * 8 : 0);

  const blurPart = totalBlur > 0.05 ? ` blur(${totalBlur.toFixed(1)}px)` : '';
  const invertPart = invertFx ? ` invert(${Math.min(100, invertFx.intensity)}%)` : '';
  return `brightness(${brightFromExp.toFixed(1)}%) contrast(${Math.max(40, contrastTotal).toFixed(
    1,
  )}%) saturate(${Math.max(0, satTotal).toFixed(1)}%) sepia(${Math.min(100, sepia).toFixed(
    1,
  )}%) hue-rotate(${hueRotate.toFixed(1)}deg)${blurPart}${invertPart}`;
}

export interface DrawMediaOptions {
  alpha?: number;
  offsetXFrac?: number;
  offsetYFrac?: number;
  extraScale?: number;
  rotationDeg?: number;
  flipX?: boolean;
  flipY?: boolean;
  scaleX?: number;
  blendMode?: BlendModeType;
  mask?: MaskConfig;
  crop?: CropConfig;
  extraBlurPx?: number;
  effects?: ActiveEffect[];
  timeSec?: number;
  chromaKey?: ChromaKeyConfig;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0');
  const num = parseInt(full, 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

let chromaCanvas: HTMLCanvasElement | null = null;

function applyChromaKeyToCanvas(
  source: HTMLVideoElement | HTMLImageElement,
  w: number,
  h: number,
  config: ChromaKeyConfig,
): HTMLCanvasElement | null {
  try {
    if (!chromaCanvas) chromaCanvas = document.createElement('canvas');
    const maxW = 640;
    const scale = w > maxW ? maxW / w : 1;
    const cw = Math.max(1, Math.round(w * scale));
    const ch = Math.max(1, Math.round(h * scale));
    if (chromaCanvas.width !== cw || chromaCanvas.height !== ch) {
      chromaCanvas.width = cw;
      chromaCanvas.height = ch;
    }
    const cctx = chromaCanvas.getContext('2d', { willReadFrequently: true });
    if (!cctx) return null;
    cctx.clearRect(0, 0, cw, ch);
    cctx.drawImage(source, 0, 0, cw, ch);
    const imgData = cctx.getImageData(0, 0, cw, ch);
    const data = imgData.data;
    const key = hexToRgb(config.color);
    const tolSq = config.tolerance * config.tolerance * 3;
    for (let i = 0; i < data.length; i += 4) {
      const dr = data[i] - key.r;
      const dg = data[i + 1] - key.g;
      const db = data[i + 2] - key.b;
      const distSq = dr * dr + dg * dg + db * db;
      if (distSq < tolSq) {
        data[i + 3] = 0;
      } else if (distSq < tolSq * 1.45) {
        const edge = (distSq - tolSq) / (tolSq * 0.45);
        data[i + 3] = Math.round(data[i + 3] * edge);
      }
    }
    cctx.putImageData(imgData, 0, 0);
    return chromaCanvas;
  } catch {
    return null;
  }
}

export function drawMediaFrame(
  ctx: CanvasRenderingContext2D,
  source: HTMLVideoElement | HTMLImageElement,
  canvasWidth: number,
  canvasHeight: number,
  grade: ColorGrade,
  scalePct: number,
  fitMode: FitMode,
  optionsOrAlpha: DrawMediaOptions | number = 1,
  legacyOffsetXFrac = 0,
): void {
  const opts: DrawMediaOptions =
    typeof optionsOrAlpha === 'number'
      ? { alpha: optionsOrAlpha, offsetXFrac: legacyOffsetXFrac }
      : optionsOrAlpha;

  const alpha = opts.alpha ?? 1;
  const offsetXFrac = opts.offsetXFrac ?? 0;
  const offsetYFrac = opts.offsetYFrac ?? 0;
  const extraScale = opts.extraScale ?? 1;
  const rotationDeg = opts.rotationDeg ?? 0;
  const flipX = Boolean(opts.flipX);
  const flipY = Boolean(opts.flipY);
  const scaleXMod = opts.scaleX ?? 1;
  const effects = opts.effects ?? [];
  const timeSec = opts.timeSec ?? 0;

  const srcWidth =
    source instanceof HTMLVideoElement ? source.videoWidth : source.naturalWidth;
  const srcHeight =
    source instanceof HTMLVideoElement ? source.videoHeight : source.naturalHeight;

  ctx.save();
  if (alpha >= 0.99 && offsetXFrac === 0 && offsetYFrac === 0 && !opts.chromaKey?.enabled && (!opts.mask || opts.mask.shape === 'none')) {
    ctx.fillStyle = '#050608';
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);
  }

  if (!srcWidth || !srcHeight) {
    ctx.restore();
    return;
  }

  // Optional shape mask clip
  if (opts.mask && opts.mask.shape !== 'none') {
    const ms = Math.max(0.25, Math.min(1.4, (opts.mask.scale ?? 85) / 100));
    ctx.beginPath();
    if (opts.mask.invert) {
      ctx.rect(0, 0, canvasWidth, canvasHeight);
    }
    if (opts.mask.shape === 'circle') {
      const r = Math.min(canvasWidth, canvasHeight) * 0.45 * ms;
      ctx.arc(canvasWidth / 2, canvasHeight / 2, r, 0, Math.PI * 2, opts.mask.invert);
    } else if (opts.mask.shape === 'ellipse') {
      ctx.ellipse(
        canvasWidth / 2,
        canvasHeight / 2,
        canvasWidth * 0.44 * ms,
        canvasHeight * 0.42 * ms,
        0,
        0,
        Math.PI * 2,
        opts.mask.invert,
      );
    } else {
      const rw = canvasWidth * ms;
      const rh = canvasHeight * ms;
      ctx.rect((canvasWidth - rw) / 2, (canvasHeight - rh) / 2, rw, rh);
    }
    ctx.clip(opts.mask.invert ? 'evenodd' : 'nonzero');
  }

  // Optional crop clip
  if (opts.crop) {
    const ct = Math.max(0, Math.min(40, opts.crop.top)) / 100;
    const cr = Math.max(0, Math.min(40, opts.crop.right)) / 100;
    const cb = Math.max(0, Math.min(40, opts.crop.bottom)) / 100;
    const cl = Math.max(0, Math.min(40, opts.crop.left)) / 100;
    if (ct > 0 || cr > 0 || cb > 0 || cl > 0) {
      ctx.beginPath();
      ctx.rect(
        canvasWidth * cl,
        canvasHeight * ct,
        Math.max(10, canvasWidth * (1 - cl - cr)),
        Math.max(10, canvasHeight * (1 - ct - cb)),
      );
      ctx.clip();
    }
  }

  // Dynamic motion effects
  const shakeFx = effects.find((e) => e.enabled && e.type === 'shake');
  const zoomPulseFx = effects.find((e) => e.enabled && e.type === 'zoom-pulse');
  const glitchFx = effects.find((e) => e.enabled && e.type === 'glitch');
  const pixelFx = effects.find((e) => e.enabled && e.type === 'pixelate');
  const mirrorFx = effects.find((e) => e.enabled && e.type === 'mirror');
  const kaleidoFx = effects.find((e) => e.enabled && e.type === 'kaleidoscope');

  let shakeX = 0;
  let shakeY = 0;
  if (shakeFx) {
    const amp = (shakeFx.intensity / 100) * 14;
    shakeX = Math.sin(timeSec * 31.4) * amp;
    shakeY = Math.cos(timeSec * 27.1) * amp * 0.7;
  }

  let pulseScale = 1;
  if (zoomPulseFx) {
    pulseScale = 1 + (Math.sin(timeSec * 3.8) * 0.5 + 0.5) * (zoomPulseFx.intensity / 100) * 0.1;
  }

  const canvasRatio = canvasWidth / canvasHeight;
  const srcRatio = srcWidth / srcHeight;

  let drawW = canvasWidth;
  let drawH = canvasHeight;

  if (fitMode === 'cover') {
    if (srcRatio > canvasRatio) {
      drawH = canvasHeight;
      drawW = drawH * srcRatio;
    } else {
      drawW = canvasWidth;
      drawH = drawW / srcRatio;
    }
  } else {
    if (srcRatio > canvasRatio) {
      drawW = canvasWidth;
      drawH = drawW / srcRatio;
    } else {
      drawH = canvasHeight;
      drawW = drawH * srcRatio;
    }
  }

  const scale = Math.max(0.4, scalePct / 100) * extraScale * pulseScale;
  drawW *= scale;
  drawH *= scale;

  let drawable: CanvasImageSource =
    opts.chromaKey?.enabled
      ? applyChromaKeyToCanvas(source, srcWidth, srcHeight, opts.chromaKey) || source
      : source;

  // Real pixelate downscale-upscale pass
  if (pixelFx && pixelFx.intensity > 0) {
    try {
      const pCanvas = document.createElement('canvas');
      const blockFactor = Math.max(0.03, 0.24 - (pixelFx.intensity / 100) * 0.2);
      pCanvas.width = Math.max(12, Math.round(canvasWidth * blockFactor));
      pCanvas.height = Math.max(8, Math.round(canvasHeight * blockFactor));
      const pctx = pCanvas.getContext('2d');
      if (pctx) {
        pctx.drawImage(drawable, 0, 0, pCanvas.width, pCanvas.height);
        ctx.imageSmoothingEnabled = false;
        drawable = pCanvas;
      }
    } catch {
      // ignore fallback
    }
  }

  if (opts.blendMode && opts.blendMode !== 'source-over') {
    ctx.globalCompositeOperation = opts.blendMode;
  }

  // Center transform for rotation / flip / shake
  ctx.translate(
    canvasWidth / 2 + offsetXFrac * canvasWidth + shakeX,
    canvasHeight / 2 + offsetYFrac * canvasHeight + shakeY,
  );
  if (rotationDeg !== 0) {
    ctx.rotate((rotationDeg * Math.PI) / 180);
  }
  ctx.scale((flipX ? -1 : 1) * scaleXMod, flipY ? -1 : 1);

  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.filter = buildFilterString(grade, effects, opts.extraBlurPx ?? 0);

  if (kaleidoFx) {
    const hw = drawW / 2;
    const hh = drawH / 2;
    ctx.drawImage(drawable, -hw, -hh, hw, hh);
    ctx.save();
    ctx.scale(-1, 1);
    ctx.drawImage(drawable, -hw, -hh, hw, hh);
    ctx.restore();
    ctx.save();
    ctx.scale(1, -1);
    ctx.drawImage(drawable, -hw, -hh, hw, hh);
    ctx.restore();
    ctx.save();
    ctx.scale(-1, -1);
    ctx.drawImage(drawable, -hw, -hh, hw, hh);
    ctx.restore();
  } else if (mirrorFx) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(-drawW / 2, -drawH / 2, drawW / 2, drawH);
    ctx.clip();
    ctx.drawImage(drawable, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
    ctx.save();
    ctx.scale(-1, 1);
    ctx.beginPath();
    ctx.rect(-drawW / 2, -drawH / 2, drawW / 2, drawH);
    ctx.clip();
    ctx.drawImage(drawable, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
  } else if (glitchFx && Math.sin(timeSec * 19.7) > 0.25) {
    const shift = (glitchFx.intensity / 100) * 18;
    ctx.drawImage(drawable, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.globalAlpha = 0.45 * alpha;
    ctx.drawImage(drawable, -drawW / 2 + shift, -drawH / 2, drawW, drawH * 0.35);
    ctx.drawImage(drawable, -drawW / 2 - shift * 0.8, -drawH / 2 + drawH * 0.35, drawW, drawH * 0.35);
  } else {
    ctx.drawImage(drawable, -drawW / 2, -drawH / 2, drawW, drawH);
  }

  ctx.restore();
}

export function drawPostEffectsOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  grade: ColorGrade,
  effects: ActiveEffect[],
  timeSec: number,
): void {
  // 1. RGB Split / Chromatic aberration edge lines
  const rgbFx = effects.find((e) => e.enabled && e.type === 'rgb-split');
  if (rgbFx && rgbFx.intensity > 0) {
    const amt = (rgbFx.intensity / 100) * 0.14;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const rGrad = ctx.createLinearGradient(0, 0, width * 0.18, 0);
    rGrad.addColorStop(0, `rgba(255,40,40,${amt.toFixed(2)})`);
    rGrad.addColorStop(1, 'rgba(255,40,40,0)');
    ctx.fillStyle = rGrad;
    ctx.fillRect(0, 0, width * 0.18, height);

    const bGrad = ctx.createLinearGradient(width, 0, width * 0.82, 0);
    bGrad.addColorStop(0, `rgba(40,140,255,${amt.toFixed(2)})`);
    bGrad.addColorStop(1, 'rgba(40,140,255,0)');
    ctx.fillStyle = bGrad;
    ctx.fillRect(width * 0.82, 0, width * 0.18, height);
    ctx.restore();
  }

  // 2. Light leak / warm bloom
  const leakFx = effects.find((e) => e.enabled && e.type === 'light-leak');
  if (leakFx && leakFx.intensity > 0) {
    const alpha = (leakFx.intensity / 100) * 0.42;
    const xPos = width * (0.2 + 0.18 * Math.sin(timeSec * 0.9));
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const rad = ctx.createRadialGradient(xPos, height * 0.15, 0, xPos, height * 0.15, width * 0.65);
    rad.addColorStop(0, `rgba(255, 165, 65, ${alpha.toFixed(2)})`);
    rad.addColorStop(0.5, `rgba(255, 85, 45, ${(alpha * 0.4).toFixed(2)})`);
    rad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  // 3. Soft glow bloom
  const glowFx = effects.find((e) => e.enabled && e.type === 'glow');
  if (glowFx && glowFx.intensity > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = `rgba(255, 240, 210, ${((glowFx.intensity / 100) * 0.14).toFixed(2)})`;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  // 4. VHS scanlines & subtle static bar
  const vhsFx = effects.find((e) => e.enabled && e.type === 'vhs');
  if (vhsFx && vhsFx.intensity > 0) {
    const alpha = (vhsFx.intensity / 100) * 0.24;
    ctx.save();
    ctx.fillStyle = `rgba(0,0,0,${alpha.toFixed(2)})`;
    for (let y = 0; y < height; y += 5) {
      ctx.fillRect(0, y, width, 2);
    }
    const barY = ((timeSec * 90) % (height + 80)) - 40;
    ctx.fillStyle = `rgba(255,255,255,${(alpha * 0.45).toFixed(2)})`;
    ctx.fillRect(0, barY, width, 16);
    ctx.restore();
  }

  // 5. Film Grain (deterministic pseudo-random speckles per frame)
  const grainFx = effects.find((e) => e.enabled && e.type === 'grain');
  if (grainFx && grainFx.intensity > 0) {
    const count = Math.round((grainFx.intensity / 100) * 260);
    const seedBase = Math.floor(timeSec * 24) * 97 + 13;
    ctx.save();
    for (let i = 0; i < count; i++) {
      const rx = ((Math.sin(seedBase + i * 12.9898) * 43758.5453) % 1 + 1) % 1;
      const ry = ((Math.sin(seedBase + i * 78.233) * 24634.6345) % 1 + 1) % 1;
      const lum = i % 2 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.22)';
      ctx.fillStyle = lum;
      ctx.fillRect(rx * width, ry * height, 2, 2);
    }
    ctx.restore();
  }

  // 6. Neon dual-tint edge wash
  const neonFx = effects.find((e) => e.enabled && e.type === 'neon');
  if (neonFx && neonFx.intensity > 0) {
    const amt = (neonFx.intensity / 100) * 0.28;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, `rgba(236, 72, 153, ${amt.toFixed(2)})`);
    grad.addColorStop(1, `rgba(34, 211, 238, ${amt.toFixed(2)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  // 7. Film Burn edge flicker
  const burnFx = effects.find((e) => e.enabled && e.type === 'film-burn');
  if (burnFx && burnFx.intensity > 0) {
    const pulse = 0.65 + 0.35 * Math.sin(timeSec * 3.1);
    const amt = (burnFx.intensity / 100) * 0.55 * pulse;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const rad = ctx.createRadialGradient(width * 0.92, height * 0.12, 0, width * 0.92, height * 0.12, width * 0.7);
    rad.addColorStop(0, `rgba(255, 220, 120, ${amt.toFixed(2)})`);
    rad.addColorStop(0.35, `rgba(255, 95, 30, ${(amt * 0.65).toFixed(2)})`);
    rad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  // 8. Lens Flare streak
  const flareFx = effects.find((e) => e.enabled && e.type === 'lens-flare');
  if (flareFx && flareFx.intensity > 0) {
    const amt = (flareFx.intensity / 100) * 0.6;
    const fx = width * (0.28 + 0.08 * Math.sin(timeSec * 0.7));
    const fy = height * 0.24;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const core = ctx.createRadialGradient(fx, fy, 0, fx, fy, width * 0.28);
    core.addColorStop(0, `rgba(255,255,240,${amt.toFixed(2)})`);
    core.addColorStop(0.4, `rgba(251,191,36,${(amt * 0.35).toFixed(2)})`);
    core.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = core;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = `rgba(186,230,253,${(amt * 0.32).toFixed(2)})`;
    ctx.fillRect(0, fy - 2, width, 4);
    ctx.restore();
  }

  // 9. Vignette (from either ColorGrade or active Vignette effect)
  const vigFx = effects.find((e) => e.enabled && e.type === 'vignette');
  const vigStrength = Math.max(grade.vignette ?? 0, vigFx ? vigFx.intensity : 0);
  if (vigStrength > 0) {
    const alpha = Math.min(0.85, (vigStrength / 100) * 0.78);
    ctx.save();
    const grad = ctx.createRadialGradient(
      width / 2,
      height / 2,
      Math.min(width, height) * 0.28,
      width / 2,
      height / 2,
      Math.max(width, height) * 0.72,
    );
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, `rgba(0,0,0,${alpha.toFixed(2)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
}

export function drawOverlays(
  ctx: CanvasRenderingContext2D,
  overlays: OverlayItem[],
  timeSec: number,
  width: number,
  height: number,
): void {
  const active = overlays.filter((o) => timeSec >= o.startSec && timeSec <= o.endSec);
  active.forEach((item) => {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, item.opacity));
    const px = (item.x / 100) * width;
    const py = (item.y / 100) * height;
    const sz = (item.size / 720) * Math.min(width, height);
    ctx.translate(px, py);
    if (item.rotation) ctx.rotate((item.rotation * Math.PI) / 180);

    if (item.kind === 'emoji') {
      ctx.font = `${Math.round(sz)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(item.content, 0, 0);
    } else if (item.kind === 'shape') {
      ctx.fillStyle = item.color;
      ctx.strokeStyle = item.color;
      ctx.lineWidth = Math.max(3, sz * 0.08);
      if (item.content === 'circle') {
        ctx.beginPath();
        ctx.arc(0, 0, sz * 0.45, 0, Math.PI * 2);
        ctx.stroke();
      } else if (item.content === 'rect') {
        ctx.strokeRect(-sz * 0.55, -sz * 0.35, sz * 1.1, sz * 0.7);
      } else if (item.content === 'triangle') {
        ctx.beginPath();
        ctx.moveTo(0, -sz * 0.45);
        ctx.lineTo(sz * 0.48, sz * 0.4);
        ctx.lineTo(-sz * 0.48, sz * 0.4);
        ctx.closePath();
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(-sz * 0.65, 0);
        ctx.lineTo(sz * 0.65, 0);
        ctx.stroke();
      }
    } else if (item.kind === 'arrow') {
      ctx.strokeStyle = item.color;
      ctx.fillStyle = item.color;
      ctx.lineWidth = Math.max(4, sz * 0.09);
      ctx.beginPath();
      ctx.moveTo(-sz * 0.55, 0);
      ctx.lineTo(sz * 0.35, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(sz * 0.55, 0);
      ctx.lineTo(sz * 0.22, -sz * 0.24);
      ctx.lineTo(sz * 0.22, sz * 0.24);
      ctx.closePath();
      ctx.fill();
    } else if (item.kind === 'badge') {
      ctx.font = `700 ${Math.round(sz * 0.36)}px "Bricolage Grotesque", sans-serif`;
      const tw = ctx.measureText(item.content).width;
      const bw = tw + sz * 0.5;
      const bh = sz * 0.7;
      ctx.fillStyle = item.color;
      ctx.fillRect(-bw / 2, -bh / 2, bw, bh);
      ctx.fillStyle = '#0c0d10';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(item.content, 0, 1);
    } else if (item.kind === 'lower-third') {
      const titleFont = Math.round(sz * 0.38);
      const subFont = Math.round(sz * 0.24);
      ctx.font = `700 ${titleFont}px "Bricolage Grotesque", sans-serif`;
      const w1 = ctx.measureText(item.content).width;
      ctx.font = `400 ${subFont}px "DM Sans", sans-serif`;
      const w2 = item.subtext ? ctx.measureText(item.subtext).width : 0;
      const bw = Math.max(w1, w2) + sz * 0.75;
      const bh = sz * (item.subtext ? 1.15 : 0.75);
      ctx.fillStyle = 'rgba(12, 13, 16, 0.86)';
      ctx.fillRect(-bw / 2, -bh / 2, bw, bh);
      ctx.fillStyle = item.color;
      ctx.fillRect(-bw / 2, -bh / 2, 6, bh);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.font = `700 ${titleFont}px "Bricolage Grotesque", sans-serif`;
      ctx.fillText(item.content, -bw / 2 + 18, item.subtext ? -bh * 0.16 : 0);
      if (item.subtext) {
        ctx.fillStyle = 'rgba(212,212,216,0.9)';
        ctx.font = `400 ${subFont}px "DM Sans", sans-serif`;
        ctx.fillText(item.subtext, -bw / 2 + 18, bh * 0.22);
      }
    }
    ctx.restore();
  });
}

export function drawScopeOverlay(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  mode: ScopeMode,
): void {
  if (mode === 'none') return;
  try {
    const w = canvas.width;
    const h = canvas.height;
    const img = ctx.getImageData(0, 0, w, h);
    const data = img.data;
    if (mode === 'zebra') {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          const lum = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
          if (lum > 235 && ((x + y) >> 3) % 2 === 0) {
            data[i] = 245;
            data[i + 1] = 158;
            data[i + 2] = 11;
          }
        }
      }
    } else if (mode === 'false-color') {
      for (let i = 0; i < data.length; i += 4) {
        const lum = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
        if (lum < 32) {
          data[i] = 75; data[i + 1] = 0; data[i + 2] = 130;
        } else if (lum < 75) {
          data[i] = 37; data[i + 1] = 99; data[i + 2] = 235;
        } else if (lum < 140) {
          data[i] = 34; data[i + 1] = 197; data[i + 2] = 94;
        } else if (lum < 205) {
          data[i] = 234; data[i + 1] = 179; data[i + 2] = 8;
        } else {
          data[i] = 239; data[i + 1] = 68; data[i + 2] = 68;
        }
      }
    }
    ctx.putImageData(img, 0, 0);
  } catch {
    // tainted canvas guard
  }
}

export function computeWaveformScope(canvas: HTMLCanvasElement): number[] | null {
  try {
    const cols = 32;
    const sample = document.createElement('canvas');
    sample.width = cols;
    sample.height = 24;
    const sctx = sample.getContext('2d', { willReadFrequently: true });
    if (!sctx) return null;
    sctx.drawImage(canvas, 0, 0, cols, 24);
    const data = sctx.getImageData(0, 0, cols, 24).data;
    const out: number[] = [];
    for (let x = 0; x < cols; x++) {
      let sum = 0;
      for (let y = 0; y < 24; y++) {
        const i = (y * cols + x) * 4;
        sum += data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
      }
      out.push(Math.round((sum / 24 / 255) * 100));
    }
    return out;
  } catch {
    return null;
  }
}

export function computeRgbHistogram(
  canvas: HTMLCanvasElement,
): { r: number[]; g: number[]; b: number[] } | null {
  try {
    const bins = 24;
    const r = new Array(bins).fill(0);
    const g = new Array(bins).fill(0);
    const b = new Array(bins).fill(0);

    const sample = document.createElement('canvas');
    sample.width = 96;
    sample.height = 54;
    const sctx = sample.getContext('2d', { willReadFrequently: true });
    if (!sctx) return null;
    sctx.drawImage(canvas, 0, 0, sample.width, sample.height);
    const data = sctx.getImageData(0, 0, sample.width, sample.height).data;
    for (let i = 0; i < data.length; i += 4) {
      r[Math.min(bins - 1, Math.floor((data[i] / 256) * bins))]++;
      g[Math.min(bins - 1, Math.floor((data[i + 1] / 256) * bins))]++;
      b[Math.min(bins - 1, Math.floor((data[i + 2] / 256) * bins))]++;
    }
    const maxVal = Math.max(1, ...r, ...g, ...b);
    return {
      r: r.map((v) => Math.round((v / maxVal) * 100)),
      g: g.map((v) => Math.round((v / maxVal) * 100)),
      b: b.map((v) => Math.round((v / maxVal) * 100)),
    };
  } catch {
    return null;
  }
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function drawSubtitleOverlay(
  ctx: CanvasRenderingContext2D,
  text: string,
  canvasWidth: number,
  canvasHeight: number,
  style: CaptionStyle,
  isVertical: boolean,
  custom?: SubtitleStyleConfig,
  elapsedInSubSec = 1,
): void {
  let clean = text.trim();
  if (!clean) return;

  // Typewriter reveal animation
  if (custom?.animation === 'typewriter') {
    const chars = Math.max(1, Math.floor(elapsedInSubSec * 22));
    clean = clean.slice(0, chars);
  }

  let animAlpha = 1;
  let animOffsetY = 0;
  if (custom?.animation === 'fade' && elapsedInSubSec < 0.25) {
    animAlpha = Math.max(0.15, elapsedInSubSec / 0.25);
  } else if (custom?.animation === 'slide-up' && elapsedInSubSec < 0.28) {
    const p = elapsedInSubSec / 0.28;
    animAlpha = Math.max(0.15, p);
    animOffsetY = (1 - p) * 20;
  }

  ctx.save();
  ctx.globalAlpha = animAlpha;

  // Subtle legibility scrim at bottom
  const scrimH = canvasHeight * (isVertical ? 0.34 : 0.28);
  const grad = ctx.createLinearGradient(0, canvasHeight - scrimH, 0, canvasHeight);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(0,0,0,0.68)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, canvasHeight - scrimH, canvasWidth, scrimH);

  const scaleFactor = custom?.fontSizeScale ?? 1;
  const baseFont = isVertical
    ? Math.round(canvasWidth * 0.048)
    : Math.round(canvasHeight * 0.046);
  const fontSize = Math.round(baseFont * scaleFactor);
  const lineHeight = Math.round(fontSize * 1.32);
  const maxTextW = canvasWidth * (isVertical ? 0.8 : 0.72);
  const chosenFamily = custom?.fontFamily || (style === 'bold' ? 'Bricolage Grotesque' : 'DM Sans');
  const weight = custom?.bold !== undefined ? (custom.bold ? 700 : 400) : style === 'bold' ? 700 : 500;
  const italicPart = custom?.italic ? 'italic ' : '';
  const align = custom?.align || 'center';

  ctx.font = `${italicPart}${weight} ${fontSize}px "${chosenFamily}", "DM Sans", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';

  const lines = wrapTextLines(ctx, clean, maxTextW);
  const totalTextH = lines.length * lineHeight;
  const vPos = custom?.verticalPos || 'bottom';
  const bottomOffset = isVertical ? canvasHeight * 0.14 : canvasHeight * 0.09;
  const startY =
    vPos === 'top'
      ? Math.round(canvasHeight * 0.12) + animOffsetY
      : vPos === 'middle'
      ? Math.round(canvasHeight / 2 - totalTextH / 2 + lineHeight / 2) + animOffsetY
      : canvasHeight - bottomOffset - totalTextH + lineHeight / 2 + animOffsetY;
  const anchorX =
    align === 'left'
      ? Math.round(canvasWidth * 0.08)
      : align === 'right'
      ? Math.round(canvasWidth * 0.92)
      : canvasWidth / 2;

  const textColor = custom?.color || (style === 'cinematic' ? '#FEF3C7' : '#FFFFFF');
  const bgOpacity = custom?.bgOpacity ?? (style === 'bold' ? 0.78 : style === 'cinematic' ? 0.52 : 0);
  const strokeWidth = custom?.strokeWidth ?? 0;

  if (custom?.rotation) {
    ctx.translate(canvasWidth / 2, startY + totalTextH / 2);
    ctx.rotate((custom.rotation * Math.PI) / 180);
    ctx.translate(-canvasWidth / 2, -(startY + totalTextH / 2));
  }

  lines.forEach((line, i) => {
    const y = startY + i * lineHeight;
    const x = anchorX;
    const measured = ctx.measureText(line).width;
    const boxLeft = align === 'left' ? x : align === 'right' ? x - measured : x - measured / 2;

    if (style === 'bold' || (style === 'minimal' && bgOpacity > 0.05)) {
      const padX = Math.round(fontSize * 0.42);
      const padY = Math.round(fontSize * 0.22);
      const boxX = boxLeft - padX;
      const boxY = y - lineHeight / 2 - padY * 0.25;
      const boxW = measured + padX * 2;
      const boxH = lineHeight + padY * 0.5;

      ctx.fillStyle = `rgba(0, 0, 0, ${bgOpacity.toFixed(2)})`;
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(boxX, boxY, boxW, boxH, 8);
      } else {
        ctx.rect(boxX, boxY, boxW, boxH);
      }
      ctx.fill();
    } else if (style === 'cinematic') {
      const padX = Math.round(fontSize * 0.5);
      const boxX = boxLeft - padX;
      const boxY = y - lineHeight / 2;
      ctx.fillStyle = `rgba(0, 0, 0, ${bgOpacity.toFixed(2)})`;
      ctx.fillRect(boxX, boxY, measured + padX * 2, lineHeight);
    } else {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.92)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 2;
    }

    if (strokeWidth > 0) {
      ctx.lineWidth = strokeWidth;
      ctx.strokeStyle = 'rgba(0,0,0,0.9)';
      ctx.strokeText(line, x, y);
    }
    ctx.fillStyle = textColor;
    ctx.fillText(line, x, y);

    if (custom?.underline) {
      ctx.fillRect(boxLeft, y + fontSize * 0.52, measured, Math.max(2, Math.round(fontSize * 0.07)));
    }
  });

  ctx.restore();
}

export function drawWatermarkOverlay(
  ctx: CanvasRenderingContext2D,
  label: string,
  canvasWidth: number,
  canvasHeight: number,
): void {
  const clean = label.trim();
  if (!clean) return;

  ctx.save();
  const size = Math.round(Math.min(canvasWidth, canvasHeight) * 0.032);
  ctx.font = `600 ${size}px "Bricolage Grotesque", sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = 'rgba(255,255,255,0.68)';
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 6;
  ctx.fillText(clean, Math.round(canvasWidth * 0.04), Math.round(canvasHeight * 0.04));
  ctx.restore();
}

function formatSrtTime(sec: number): string {
  const safe = Math.max(0, sec);
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = Math.floor(safe % 60);
  const ms = Math.round((safe % 1) * 1000);
  const pad = (n: number, len = 2) => String(n).padStart(len, '0');
  return `${pad(h)}:${pad(m)}:${pad(s)},${pad(ms, 3)}`;
}

function parseSrtTimestamp(ts: string): number {
  const m = ts.trim().match(/(\d+):(\d+):(\d+)[,.](\d+)/);
  if (!m) return 0;
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) + Number(m[4]) / 1000;
}

export function parseSrtContent(raw: string): SubtitleSegment[] {
  const blocks = raw.replace(/\r\n/g, '\n').trim().split(/\n\s*\n/);
  const result: SubtitleSegment[] = [];
  blocks.forEach((block, idx) => {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    const timeLineIdx = lines.findIndex((l) => l.includes('-->'));
    if (timeLineIdx === -1) return;
    const [startStr, endStr] = lines[timeLineIdx].split('-->');
    const text = lines.slice(timeLineIdx + 1).join(' ').trim();
    if (!text) return;
    const startSec = +parseSrtTimestamp(startStr).toFixed(2);
    const endSec = +Math.max(startSec + 0.5, parseSrtTimestamp(endStr)).toFixed(2);
    result.push({
      id: `srt-${Date.now()}-${idx}`,
      startSec,
      endSec,
      speaker: 'Altyazı',
      text,
    });
  });
  return result;
}

export function generateSrtContent(segments: SubtitleSegment[]): string {
  return segments
    .slice()
    .sort((a, b) => a.startSec - b.startSec)
    .map(
      (seg, idx) =>
        `${idx + 1}\n${formatSrtTime(seg.startSec)} --> ${formatSrtTime(seg.endSec)}\n${seg.text.trim()}\n`,
    )
    .join('\n');
}

export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
