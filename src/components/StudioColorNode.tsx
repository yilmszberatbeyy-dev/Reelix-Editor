import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Download, ImagePlus, RotateCcw, Sliders, Trash2, Upload } from 'lucide-react';
import { MEDIA_ASSETS } from '../data/concepts';

interface StudioColorNodeProps {
  brandName: string;
}

interface WheelPoint {
  x: number; // -1..1
  y: number; // -1..1
}

interface GradeNode {
  id: string;
  label: string;
  role: string;
  enabled: boolean;
}

interface PhotoItem {
  id: string;
  label: string;
  src: string;
  isUser?: boolean;
}

const SAMPLE_STILLS: PhotoItem[] = [
  { id: 'car', label: 'Örnek · Gece Sürüşü', src: MEDIA_ASSETS.nightCar },
  { id: 'coast', label: 'Örnek · Kıyı Gün Batımı', src: MEDIA_ASSETS.droneCoast },
  { id: 'portrait', label: 'Örnek · Röportaj Cilt', src: MEDIA_ASSETS.editorInterview },
  { id: 'wood', label: 'Örnek · Atölye Işığı', src: MEDIA_ASSETS.editorialWood },
];

const LUT_PRESETS = [
  { id: 'rec709', name: 'Doğal Rec.709', exp: 100, sat: 100, con: 100, lift: { x: 0, y: 0 }, gain: { x: 0, y: 0 } },
  { id: 'teal-amber', name: 'Turkuaz & Amber', exp: 100, sat: 118, con: 114, lift: { x: -0.35, y: 0.2 }, gain: { x: 0.35, y: -0.15 } },
  { id: 'kodak', name: 'Kodak 2383', exp: 102, sat: 112, con: 120, lift: { x: -0.12, y: 0.08 }, gain: { x: 0.25, y: -0.08 } },
  { id: 'cold', name: 'Soğuk Gece', exp: 96, sat: 88, con: 116, lift: { x: -0.45, y: 0.1 }, gain: { x: -0.2, y: 0.15 } },
  { id: 'mono', name: 'Gümüş Siyah Beyaz', exp: 100, sat: 0, con: 128, lift: { x: 0, y: 0 }, gain: { x: 0, y: 0 } },
];

const INITIAL_NODES: GradeNode[] = [
  { id: 'src', label: 'Kaynak 01', role: 'Orijinal Fotoğraf', enabled: true },
  { id: 'balance', label: 'Pozlama', role: 'Parlaklık & Kontrast', enabled: true },
  { id: 'wheels', label: 'Renk Tekerleri', role: 'Lift / Gamma / Gain', enabled: true },
  { id: 'lut', label: 'Film Dokusu', role: 'Çıkış LUT', enabled: true },
];

function ColorWheelControl({
  label,
  value,
  onChange,
}: {
  label: string;
  value: WheelPoint;
  onChange: (next: WheelPoint) => void;
}) {
  const wheelRef = useRef<HTMLDivElement>(null);

  const updateFromPointer = (clientX: number, clientY: number) => {
    const el = wheelRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const radius = rect.width / 2 - 8;
    let dx = (clientX - cx) / radius;
    let dy = (clientY - cy) / radius;
    const mag = Math.hypot(dx, dy);
    if (mag > 1) {
      dx /= mag;
      dy /= mag;
    }
    onChange({ x: +dx.toFixed(2), y: +dy.toFixed(2) });
  };

  return (
    <div className="flex flex-col items-center gap-2">
      <div
        ref={wheelRef}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          updateFromPointer(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (e.buttons !== 1) return;
          updateFromPointer(e.clientX, e.clientY);
        }}
        className="w-28 h-28 rounded-full relative cursor-crosshair border border-white/15 touch-none"
        style={{
          background:
            'conic-gradient(from 90deg, #ff5d5d, #ffbe3d, #6de08d, #22b3b8, #4f86ff, #b873ff, #ff5d5d)',
        }}
      >
        <div
          className="absolute inset-0 rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(20,22,28,0.88) 0%, rgba(20,22,28,0.38) 58%, rgba(20,22,28,0.08) 100%)',
          }}
        />
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-full h-[1px] bg-white/10" />
          <div className="h-full w-[1px] bg-white/10 absolute" />
        </div>
        <div
          className="w-3.5 h-3.5 rounded-full bg-white border-2 border-[#0B0C0F] shadow-md absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none"
          style={{
            left: `${50 + value.x * 40}%`,
            top: `${50 + value.y * 40}%`,
          }}
        />
      </div>
      <div className="text-center">
        <div className="text-xs font-medium text-zinc-200">{label}</div>
        <div className="font-mono text-[10px] text-zinc-500 tabular-nums">
          X {value.x.toFixed(2)} · Y {value.y.toFixed(2)}
        </div>
      </div>
    </div>
  );
}

export function StudioColorNode({ brandName }: StudioColorNodeProps) {
  const [userPhotos, setUserPhotos] = useState<PhotoItem[]>([]);
  const [stillIdx, setStillIdx] = useState(0);
  const [compareSplit, setCompareSplit] = useState(50);
  const [nodes, setNodes] = useState<GradeNode[]>(INITIAL_NODES);
  const [selectedNodeId, setSelectedNodeId] = useState('wheels');
  const [isDragging, setIsDragging] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [lift, setLift] = useState<WheelPoint>({ x: -0.22, y: 0.12 });
  const [gamma, setGamma] = useState<WheelPoint>({ x: 0.06, y: -0.04 });
  const [gain, setGain] = useState<WheelPoint>({ x: 0.28, y: -0.1 });
  const [exposure, setExposure] = useState(100);
  const [saturation, setSaturation] = useState(114);
  const [contrast, setContrast] = useState(112);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const createdUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    const urls = createdUrlsRef.current;
    return () => {
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  const hasUserPhotos = userPhotos.length > 0;
  const activeList = hasUserPhotos ? userPhotos : SAMPLE_STILLS;
  const safeIdx = Math.min(stillIdx, Math.max(0, activeList.length - 1));
  const currentStill = activeList[safeIdx] || SAMPLE_STILLS[0];

  const wheelsActive = nodes.find((n) => n.id === 'wheels')?.enabled ?? true;
  const balanceActive = nodes.find((n) => n.id === 'balance')?.enabled ?? true;
  const lutActive = nodes.find((n) => n.id === 'lut')?.enabled ?? true;

  const computedFilter = useMemo(() => {
    const hueShift = wheelsActive ? Math.round((lift.x + gamma.x * 1.4 + gain.x * 1.2) * 28) : 0;
    const brightShift = balanceActive
      ? Math.max(20, Math.round(exposure - gamma.y * 16 - gain.y * 10))
      : 100;
    const conVal = balanceActive ? contrast : 100;
    const satVal = wheelsActive ? saturation : 100;
    const sepiaVal = lutActive ? Math.max(0, Math.round(gain.x * 26)) : 0;
    return `brightness(${brightShift}%) contrast(${conVal}%) saturate(${satVal}%) hue-rotate(${hueShift}deg) sepia(${sepiaVal}%)`;
  }, [wheelsActive, balanceActive, lutActive, exposure, lift, gamma, gain, contrast, saturation]);

  const histogramBars = useMemo(() => {
    const base = [16, 28, 44, 62, 54, 72, 88, 76, 60, 82, 94, 70, 52, 64, 48, 36, 54, 42, 30, 22];
    const expOffset = (exposure - 100) * 0.35;
    return base.map((v, i) => ({
      r: Math.min(100, Math.max(8, Math.round(v + expOffset + gain.x * 28 * (i / 20)))),
      g: Math.min(100, Math.max(8, Math.round(v * 0.92 + expOffset - gamma.y * 18))),
      b: Math.min(100, Math.max(8, Math.round(v + expOffset - lift.x * 30 * (1 - i / 20)))),
    }));
  }, [exposure, lift.x, gamma.y, gain.x]);

  const flashNotice = (msg: string) => {
    setSaveNotice(msg);
    window.setTimeout(() => {
      setSaveNotice((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  const handleFilesSelected = (fileList: FileList | File[]) => {
    const images = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    if (images.length === 0) {
      flashNotice('Lütfen geçerli bir fotoğraf dosyası seç (PNG, JPG, WebP)');
      return;
    }

    const items: PhotoItem[] = images.map((file) => {
      const url = URL.createObjectURL(file);
      createdUrlsRef.current.push(url);
      const cleanName = file.name.replace(/\.[^.]+$/, '') || 'Fotoğraf';
      return {
        id: `usr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        label: cleanName,
        src: url,
        isUser: true,
      };
    });

    setUserPhotos((prev) => {
      const next = [...prev, ...items];
      setStillIdx(prev.length); // Jump straight to the newly chosen photo
      return next;
    });
    flashNotice(
      items.length === 1
        ? `"${items[0].label}" yüklendi`
        : `${items.length} fotoğraf eklendi`,
    );
  };

  const handleRemoveUserPhoto = (id: string) => {
    setUserPhotos((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) URL.revokeObjectURL(target.src);
      const next = prev.filter((p) => p.id !== id);
      setStillIdx((idx) => Math.max(0, Math.min(idx, next.length - 1)));
      return next;
    });
  };

  const handleResetToSamples = () => {
    userPhotos.forEach((p) => URL.revokeObjectURL(p.src));
    setUserPhotos([]);
    setStillIdx(0);
    flashNotice('Örnek fotoğraflara dönüldü');
  };

  const handleSaveGradedImage = async (format: 'png' | 'jpeg') => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Görsel okunamadı'));
        img.src = currentStill.src;
      });

      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth || 1280;
      canvas.height = img.naturalHeight || 720;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas oluşturulamadı');

      if (format === 'jpeg') {
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.filter = computedFilter;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      ctx.filter = 'none';

      const mime = format === 'png' ? 'image/png' : 'image/jpeg';
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, mime, format === 'jpeg' ? 0.94 : undefined),
      );
      if (!blob) throw new Error('Dosya oluşturulamadı');

      const safeName = currentStill.label
        .replace(/^Örnek\s*·\s*/i, '')
        .replace(/[^\p{L}\p{N}_-]+/gu, '_')
        .toLowerCase();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${safeName || 'reelix_renk'}_duzenli.${format === 'jpeg' ? 'jpg' : 'png'}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      flashNotice(`Fotoğraf ${format === 'jpeg' ? 'JPG' : 'PNG'} olarak indirildi`);
    } catch {
      flashNotice('Fotoğraf kaydedilirken hata oluştu');
    } finally {
      setIsSaving(false);
    }
  };

  const toggleNode = (id: string) => {
    if (id === 'src') return;
    setNodes((prev) => prev.map((n) => (n.id === id ? { ...n, enabled: !n.enabled } : n)));
  };

  const applyLut = (lutId: string) => {
    const preset = LUT_PRESETS.find((l) => l.id === lutId);
    if (!preset) return;
    setExposure(preset.exp);
    setSaturation(preset.sat);
    setContrast(preset.con);
    setLift(preset.lift);
    setGain(preset.gain);
    setGamma({ x: 0, y: 0 });
  };

  const resetAll = () => {
    setLift({ x: 0, y: 0 });
    setGamma({ x: 0, y: 0 });
    setGain({ x: 0, y: 0 });
    setExposure(100);
    setSaturation(100);
    setContrast(100);
    setNodes(INITIAL_NODES);
  };

  return (
    <div className="flex flex-col h-full min-h-[700px] bg-[#0B0C0F] text-zinc-100 select-none">
      {/* Hidden file picker */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) handleFilesSelected(e.target.files);
          e.target.value = '';
        }}
      />

      {/* Sub-bar */}
      <div className="min-h-11 px-4 py-2 border-b border-white/[0.08] bg-[#12151B] flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-display font-semibold text-xs text-[#22B3B8] whitespace-nowrap shrink-0">
            {brandName || 'Reelix Editor'}
          </span>
          <span className="text-zinc-600 text-xs">/</span>
          <span className="text-xs text-zinc-200 truncate">Renk & Node Laboratuvarı</span>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-[#22B3B8] text-zinc-950 hover:bg-[#3ccad0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            {hasUserPhotos ? 'Fotoğraf Ekle' : 'Fotoğraf Seç'}
          </button>
          <button
            type="button"
            disabled={isSaving}
            onClick={() => handleSaveGradedImage('png')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-white/[0.07] border border-white/[0.1] text-zinc-100 hover:border-[#22B3B8]/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5 text-[#22B3B8]" />
            PNG Kaydet
          </button>
          <button
            type="button"
            disabled={isSaving}
            onClick={() => handleSaveGradedImage('jpeg')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-white/[0.07] border border-white/[0.1] text-zinc-100 hover:border-[#22B3B8]/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5 text-amber-400" />
            JPG Kaydet
          </button>
          <button
            type="button"
            onClick={resetAll}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-zinc-400 hover:text-[#22B3B8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Sıfırla
          </button>
        </div>
      </div>

      {/* Top Split: Before/After Monitor | Node Graph */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 border-b border-white/[0.08] min-h-[360px]">
        {/* Before/After Comparison Monitor */}
        <section
          className="lg:col-span-7 p-4 bg-[#08090C] flex flex-col justify-between gap-3 border-b lg:border-b-0 lg:border-r border-white/[0.08]"
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            if (e.dataTransfer.files?.length) handleFilesSelected(e.dataTransfer.files);
          }}
        >
          <div className="flex items-center justify-between gap-3 text-xs text-zinc-400">
            <span className="truncate">
              {currentStill.label} · {hasUserPhotos ? 'Kendi fotoğrafın' : 'Örnek görsel'}
            </span>
            <div className="flex items-center gap-3 shrink-0">
              {saveNotice && (
                <span className="text-[11px] text-[#7FE8EC] whitespace-nowrap">{saveNotice}</span>
              )}
              <span className="font-mono tabular-nums text-[#22B3B8]">
                Bölme: {compareSplit}%
              </span>
            </div>
          </div>

          <div className="relative flex-1 min-h-[260px] flex items-center justify-center">
            <div
              className={`relative w-full max-w-[720px] aspect-video rounded-lg overflow-hidden border transition-colors bg-black ${
                isDragging ? 'border-[#22B3B8] ring-2 ring-[#22B3B8]/40' : 'border-white/[0.12]'
              }`}
            >
              {/* Ungraded base */}
              <img
                src={currentStill.src}
                alt="Orijinal fotoğraf"
                className="w-full h-full object-contain bg-black"
              />

              {/* Graded overlay clipped by split */}
              <div
                className="absolute inset-0 overflow-hidden"
                style={{ clipPath: `inset(0 0 0 ${compareSplit}%)` }}
              >
                <img
                  src={currentStill.src}
                  alt="Renklendirilmiş fotoğraf"
                  className="w-full h-full object-contain bg-black"
                  style={{ filter: computedFilter }}
                />
              </div>

              {/* Split divider line */}
              <div
                className="pointer-events-none absolute inset-y-0 w-[2px] bg-[#22B3B8] z-10"
                style={{ left: `${compareSplit}%` }}
              />
              <span className="pointer-events-none absolute top-3 left-3 text-[11px] font-medium text-white bg-black/70 px-2 py-0.5 rounded">
                Orijinal
              </span>
              <span className="pointer-events-none absolute top-3 right-3 text-[11px] font-medium text-[#7FE8EC] bg-black/70 px-2 py-0.5 rounded">
                İşlenmiş
              </span>
              {isDragging && (
                <div className="absolute inset-0 bg-black/75 flex items-center justify-center z-20">
                  <div className="text-sm font-medium text-[#7FE8EC]">
                    Fotoğrafı buraya bırak
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Compare slider + Still switcher */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-zinc-500">Karşılaştırma</span>
              <input
                type="range"
                min={0}
                max={100}
                value={compareSplit}
                onChange={(e) => setCompareSplit(Number(e.target.value))}
                className="w-32 studio-slider"
                style={{ ['--slider-accent' as string]: '#22b3b8' }}
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto studio-scroll max-w-full">
              {activeList.map((st, idx) => (
                <div key={st.id} className="relative group shrink-0">
                  <button
                    type="button"
                    onClick={() => setStillIdx(idx)}
                    className={`w-12 aspect-video rounded overflow-hidden border transition-colors cursor-pointer block ${
                      idx === safeIdx ? 'border-[#22B3B8]' : 'border-white/15 opacity-60 hover:opacity-100'
                    }`}
                    title={st.label}
                  >
                    <img src={st.src} alt={st.label} className="w-full h-full object-cover" />
                  </button>
                  {st.isUser && (
                    <button
                      type="button"
                      onClick={() => handleRemoveUserPhoto(st.id)}
                      aria-label="Fotoğrafı kaldır"
                      className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-zinc-950/90 border border-white/20 flex items-center justify-center text-zinc-400 hover:text-rose-400 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    >
                      <Trash2 className="w-2.5 h-2.5" />
                    </button>
                  )}
                </div>
              ))}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Yeni fotoğraf ekle"
                className="w-12 aspect-video rounded border border-dashed border-white/20 hover:border-[#22B3B8] flex items-center justify-center text-zinc-400 hover:text-[#22B3B8] shrink-0 cursor-pointer"
              >
                <ImagePlus className="w-3.5 h-3.5" />
              </button>
              {hasUserPhotos && (
                <button
                  type="button"
                  onClick={handleResetToSamples}
                  className="ml-1 text-[11px] text-zinc-500 hover:text-zinc-200 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Örneğe dön
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Interactive Node Graph */}
        <aside className="lg:col-span-5 p-5 bg-[#101318] flex flex-col justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-xs font-semibold text-zinc-100">Düğüm Akışı (Node Graph)</h3>
            <p className="text-[11px] text-zinc-500">
              Düğümü seçin veya sağdaki anahtarla geçici olarak devre dışı bırakın.
            </p>
          </div>

          <div className="flex-1 flex flex-col justify-center gap-3 py-2">
            {nodes.map((node, idx) => {
              const selected = selectedNodeId === node.id;
              return (
                <div key={node.id} className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedNodeId(node.id)}
                    className={`flex-1 flex items-center justify-between px-4 py-3 rounded-lg border text-left transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#22B3B8]/12 border-[#22B3B8]'
                        : 'bg-white/[0.03] border-white/[0.08] hover:border-white/[0.2]'
                    } ${!node.enabled ? 'opacity-45' : ''}`}
                  >
                    <div>
                      <div className="text-xs font-semibold text-zinc-100">{node.label}</div>
                      <div className="text-[11px] text-zinc-400">{node.role}</div>
                    </div>
                    <span className="font-mono text-[10px] text-zinc-400 tabular-nums">
                      0{idx + 1}
                    </span>
                  </button>
                  {idx < nodes.length - 1 && (
                    <ArrowRight className="w-3.5 h-3.5 text-[#22B3B8]/70 shrink-0 hidden sm:block" />
                  )}
                  {idx !== 0 ? (
                    <button
                      type="button"
                      onClick={() => toggleNode(node.id)}
                      className={`px-2.5 py-1.5 rounded text-[11px] font-medium border shrink-0 cursor-pointer ${
                        node.enabled
                          ? 'border-[#22B3B8]/50 text-[#7FE8EC] bg-[#22B3B8]/10'
                          : 'border-white/[0.08] text-zinc-500 bg-white/[0.02]'
                      }`}
                    >
                      {node.enabled ? 'Açık' : 'Pasif'}
                    </button>
                  ) : (
                    <span className="px-2.5 py-1.5 text-[11px] text-zinc-500 shrink-0">Giriş</span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Preset LUTs */}
          <div className="space-y-2 pt-3 border-t border-white/[0.07]">
            <div className="text-[11px] text-zinc-400">Hızlı Film LUT Ön Ayarları</div>
            <div className="flex flex-wrap gap-1.5">
              {LUT_PRESETS.map((lut) => (
                <button
                  key={lut.id}
                  type="button"
                  onClick={() => applyLut(lut.id)}
                  className="px-2.5 py-1.5 rounded-md text-[11px] font-medium bg-white/[0.04] border border-white/[0.08] text-zinc-300 hover:border-[#22B3B8]/60 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  {lut.name}
                </button>
              ))}
            </div>
          </div>
        </aside>
      </div>

      {/* Bottom Split: Color Wheels | Master Sliders & RGB Histogram */}
      <div className="grid grid-cols-1 lg:grid-cols-12 bg-[#0E1015] p-5 gap-6 shrink-0">
        <div className="lg:col-span-6 flex flex-wrap items-center justify-around gap-6">
          <ColorWheelControl label="Lift (Gölgeler)" value={lift} onChange={setLift} />
          <ColorWheelControl label="Gamma (Orta Tonlar)" value={gamma} onChange={setGamma} />
          <ColorWheelControl label="Gain (Açık Tonlar)" value={gain} onChange={setGain} />
        </div>

        <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-6 items-center border-t lg:border-t-0 lg:border-l border-white/[0.07] pt-5 lg:pt-0 lg:pl-6">
          <div className="space-y-3.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-200">
              <Sliders className="w-3.5 h-3.5 text-[#22B3B8]" />
              Ana Değerler
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-zinc-400">Pozlama</span>
                <span className="font-mono text-zinc-200 tabular-nums">{exposure}%</span>
              </div>
              <input
                type="range"
                min={50}
                max={160}
                value={exposure}
                onChange={(e) => setExposure(Number(e.target.value))}
                className="w-full studio-slider"
                style={{ ['--slider-accent' as string]: '#22b3b8' }}
              />
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-zinc-400">Kontrast</span>
                <span className="font-mono text-zinc-200 tabular-nums">{contrast}%</span>
              </div>
              <input
                type="range"
                min={60}
                max={150}
                value={contrast}
                onChange={(e) => setContrast(Number(e.target.value))}
                className="w-full studio-slider"
                style={{ ['--slider-accent' as string]: '#22b3b8' }}
              />
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-zinc-400">Doygunluk</span>
                <span className="font-mono text-zinc-200 tabular-nums">{saturation}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={180}
                value={saturation}
                onChange={(e) => setSaturation(Number(e.target.value))}
                className="w-full studio-slider"
                style={{ ['--slider-accent' as string]: '#22b3b8' }}
              />
            </div>
          </div>

          {/* Reactive RGB Scope */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] text-zinc-400">
              <span>RGB Histogram</span>
              <span className="font-mono tabular-nums">Canlı</span>
            </div>
            <div className="h-28 rounded-lg bg-[#08090C] border border-white/[0.08] p-2.5 flex items-end gap-[3px]">
              {histogramBars.map((bar, i) => (
                <div key={i} className="flex-1 h-full flex items-end justify-center relative">
                  <div
                    className="absolute bottom-0 w-full bg-rose-500/40 rounded-t-[1px] transition-all duration-150"
                    style={{ height: `${bar.r}%` }}
                  />
                  <div
                    className="absolute bottom-0 w-full bg-emerald-400/35 rounded-t-[1px] transition-all duration-150"
                    style={{ height: `${bar.g}%` }}
                  />
                  <div
                    className="absolute bottom-0 w-full bg-sky-400/40 rounded-t-[1px] transition-all duration-150"
                    style={{ height: `${bar.b}%` }}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
