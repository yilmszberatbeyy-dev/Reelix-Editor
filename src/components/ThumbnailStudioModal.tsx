import { useEffect, useRef, useState } from 'react';
import { Download, Image as ImageIcon, Upload, X } from 'lucide-react';
import { downloadBlob } from '../utils/canvasRenderer';

interface ThumbnailStudioModalProps {
  open: boolean;
  onClose: () => void;
  defaultImageUrl: string;
  projectTitle: string;
}

export function ThumbnailStudioModal({
  open,
  onClose,
  defaultImageUrl,
  projectTitle,
}: ThumbnailStudioModalProps) {
  const [bgSrc, setBgSrc] = useState<string>(defaultImageUrl);
  const [headline, setHeadline] = useState<string>('BÜYÜK GÜNCELLEME');
  const [subtitle, setSubtitle] = useState<string>('Profesyonel Kurgu Rehberi');
  const [badgeText, setBadgeText] = useState<string>('YENİ');
  const [textColor, setTextColor] = useState<string>('#FFFFFF');
  const [accentColor, setAccentColor] = useState<string>('#f59e0b');
  const [darken, setDarken] = useState<number>(38);
  const [contrast, setContrast] = useState<number>(112);
  const [fontSize, setFontSize] = useState<number>(92);
  const [align, setAlign] = useState<'left' | 'center'>('left');

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open && defaultImageUrl) setBgSrc(defaultImageUrl);
  }, [open, defaultImageUrl]);

  useEffect(() => {
    if (!open || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const draw = (img: HTMLImageElement | null) => {
      canvas.width = 1280;
      canvas.height = 720;
      ctx.fillStyle = '#0c0d10';
      ctx.fillRect(0, 0, 1280, 720);

      if (img) {
        ctx.save();
        ctx.filter = `contrast(${contrast}%) saturate(112%)`;
        const ir = img.naturalWidth / Math.max(1, img.naturalHeight);
        const cr = 1280 / 720;
        let dw = 1280;
        let dh = 720;
        if (ir > cr) {
          dh = 720;
          dw = dh * ir;
        } else {
          dw = 1280;
          dh = dw / ir;
        }
        ctx.drawImage(img, (1280 - dw) / 2, (720 - dh) / 2, dw, dh);
        ctx.restore();
      }

      // Readability gradient
      const grad = ctx.createLinearGradient(0, 0, align === 'left' ? 980 : 0, 720);
      grad.addColorStop(0, `rgba(0,0,0,${(darken / 100).toFixed(2)})`);
      grad.addColorStop(1, `rgba(0,0,0,${Math.min(0.92, (darken / 100) * 1.25).toFixed(2)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1280, 720);

      const x = align === 'left' ? 76 : 640;
      ctx.textAlign = align;
      ctx.textBaseline = 'middle';

      if (badgeText.trim()) {
        ctx.font = '700 30px "Bricolage Grotesque", sans-serif';
        const bw = ctx.measureText(badgeText.trim()).width + 40;
        const bx = align === 'left' ? x : 640 - bw / 2;
        ctx.fillStyle = accentColor;
        ctx.fillRect(bx, 180, bw, 52);
        ctx.fillStyle = '#0c0d10';
        ctx.textAlign = 'center';
        ctx.fillText(badgeText.trim(), bx + bw / 2, 207);
        ctx.textAlign = align;
      }

      // Headline with crisp stroke
      ctx.font = `800 ${fontSize}px "Bricolage Grotesque", sans-serif`;
      const words = headline.trim().split(/\s+/);
      const lines: string[] = [];
      let cur = '';
      for (const w of words) {
        const t = cur ? `${cur} ${w}` : w;
        if (ctx.measureText(t).width > 980 && cur) {
          lines.push(cur);
          cur = w;
        } else cur = t;
      }
      if (cur) lines.push(cur);

      lines.slice(0, 3).forEach((ln, idx) => {
        const ly = 320 + idx * (fontSize * 1.06);
        ctx.lineWidth = 10;
        ctx.strokeStyle = 'rgba(0,0,0,0.85)';
        ctx.strokeText(ln, x, ly);
        ctx.fillStyle = textColor;
        ctx.fillText(ln, x, ly);
      });

      if (subtitle.trim()) {
        const sy = 320 + Math.min(lines.length, 3) * (fontSize * 1.06) + 22;
        ctx.font = '600 38px "DM Sans", sans-serif';
        ctx.fillStyle = accentColor;
        ctx.fillText(subtitle.trim(), x, sy);
      }

      // Accent border frame strip
      ctx.fillStyle = accentColor;
      ctx.fillRect(0, 708, 1280, 12);
    };

    if (!bgSrc) {
      draw(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => draw(img);
    img.onerror = () => draw(null);
    img.src = bgSrc;
  }, [open, bgSrc, headline, subtitle, badgeText, textColor, accentColor, darken, contrast, fontSize, align]);

  if (!open) return null;

  const exportImage = (format: 'png' | 'jpeg') => {
    canvasRef.current?.toBlob(
      (blob) => {
        if (!blob) return;
        const safe = (projectTitle || 'kapak').replace(/\s+/g, '_').toLowerCase();
        downloadBlob(blob, `${safe}_thumbnail.${format === 'jpeg' ? 'jpg' : 'png'}`);
      },
      format === 'jpeg' ? 'image/jpeg' : 'image/png',
      0.92,
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-4xl rounded-xl bg-[#13151B] border border-white/[0.12] overflow-hidden shadow-2xl">
        <div className="px-5 py-3.5 border-b border-white/[0.08] flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              Thumbnail Studio (1280 × 720 Kapak)
            </h2>
            <p className="text-xs text-zinc-400">
              YouTube, Reels ve tanıtım videoları için anında yüksek çözünürlüklü kapak görseli üretin.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-zinc-400 hover:text-white cursor-pointer"
            aria-label="Kapat"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 space-y-3">
            <div className="aspect-video rounded-lg overflow-hidden border border-white/[0.12] bg-black">
              <canvas ref={canvasRef} className="w-full h-full block" />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) setBgSrc(URL.createObjectURL(f));
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs bg-white/[0.06] border border-white/[0.1] text-zinc-100 hover:border-amber-400/60 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-amber-400" />
                Arka Plan Fotoğrafı Seç
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => exportImage('jpeg')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs bg-white/[0.06] border border-white/[0.1] text-zinc-100 hover:border-amber-400/60 cursor-pointer"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  JPG İndir
                </button>
                <button
                  type="button"
                  onClick={() => exportImage('png')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold bg-amber-500 text-zinc-950 hover:bg-amber-400 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  PNG İndir
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 space-y-3 text-xs">
            <label className="block space-y-1">
              <span className="text-zinc-400">Ana Başlık</span>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded bg-black/40 border border-white/[0.1] text-zinc-100"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-zinc-400">Alt Başlık</span>
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded bg-black/40 border border-white/[0.1] text-zinc-100"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-zinc-400">Etiket (Badge)</span>
              <input
                type="text"
                value={badgeText}
                onChange={(e) => setBadgeText(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded bg-black/40 border border-white/[0.1] text-zinc-100"
              />
            </label>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setAlign('left')}
                className={`py-1.5 rounded border cursor-pointer ${
                  align === 'left' ? 'bg-amber-500/20 border-amber-400 text-amber-200' : 'bg-black/30 border-white/[0.08] text-zinc-400'
                }`}
              >
                Sola Yaslı
              </button>
              <button
                type="button"
                onClick={() => setAlign('center')}
                className={`py-1.5 rounded border cursor-pointer ${
                  align === 'center' ? 'bg-amber-500/20 border-amber-400 text-amber-200' : 'bg-black/30 border-white/[0.08] text-zinc-400'
                }`}
              >
                Ortalanmış
              </button>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between">
                <span className="text-zinc-400">Başlık Boyutu</span>
                <span className="font-mono text-zinc-200 tabular-nums">{fontSize}px</span>
              </div>
              <input
                type="range"
                min={52}
                max={124}
                value={fontSize}
                onChange={(e) => setFontSize(Number(e.target.value))}
                className="w-full studio-slider"
                style={{ ['--slider-accent' as string]: '#e89d24' }}
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between">
                <span className="text-zinc-400">Arka Plan Karartma</span>
                <span className="font-mono text-zinc-200 tabular-nums">{darken}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={85}
                value={darken}
                onChange={(e) => setDarken(Number(e.target.value))}
                className="w-full studio-slider"
                style={{ ['--slider-accent' as string]: '#e89d24' }}
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between">
                <span className="text-zinc-400">Kontrast</span>
                <span className="font-mono text-zinc-200 tabular-nums">{contrast}%</span>
              </div>
              <input
                type="range"
                min={80}
                max={150}
                value={contrast}
                onChange={(e) => setContrast(Number(e.target.value))}
                className="w-full studio-slider"
                style={{ ['--slider-accent' as string]: '#e89d24' }}
              />
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-zinc-400">Yazı Rengi</span>
              <input
                type="color"
                value={textColor}
                onChange={(e) => setTextColor(e.target.value)}
                className="w-8 h-6 rounded border border-white/20 cursor-pointer"
              />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-zinc-400">Vurgu Rengi</span>
              <input
                type="color"
                value={accentColor}
                onChange={(e) => setAccentColor(e.target.value)}
                className="w-8 h-6 rounded border border-white/20 cursor-pointer"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
