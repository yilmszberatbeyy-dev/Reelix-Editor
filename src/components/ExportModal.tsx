import { useState } from 'react';
import { Download, FileCode, FileText, Film, Image as ImageIcon, Loader2, Music, X } from 'lucide-react';
import type { AspectPreset, RenderHistoryItem } from '../types/editor';
import { formatShortTime } from '../data/concepts';

export type ExportResolution = '480p' | '720p' | '1080p' | '1440p' | '4k';

interface ExportModalProps {
  open: boolean;
  onClose: () => void;
  brandName: string;
  projectTitle: string;
  aspect: AspectPreset;
  totalDuration: number;
  isExporting: boolean;
  exportProgress: number;
  exportError: string | null;
  exportedUrl: string | null;
  exportedFileName: string;
  renderHistory?: RenderHistoryItem[];
  onStartExport: (options: {
    bitrateMbps: number;
    fps: number;
    resolution: ExportResolution;
    includeSubtitles: boolean;
    includeWatermark: boolean;
  }) => void;
  onCancelExport: () => void;
  onDownloadSnapshot: () => void;
  onDownloadSrt: () => void;
  onDownloadVtt?: () => void;
  onDownloadEdl?: () => void;
  onDownloadXml?: () => void;
  onDownloadWav?: () => void;
}

const PROFILES: {
  id: string;
  label: string;
  resolution: ExportResolution;
  fps: number;
  bitrateMbps: number;
}[] = [
  { id: 'yt', label: 'YouTube 1080p', resolution: '1080p', fps: 30, bitrateMbps: 8 },
  { id: 'tt', label: 'TikTok / Reels', resolution: '1080p', fps: 60, bitrateMbps: 10 },
  { id: 'ig', label: 'Instagram Hızlı', resolution: '720p', fps: 30, bitrateMbps: 6 },
  { id: '4k', label: '4K Ultra', resolution: '4k', fps: 30, bitrateMbps: 18 },
];

export function ExportModal({
  open,
  onClose,
  brandName,
  projectTitle,
  aspect,
  totalDuration,
  isExporting,
  exportProgress,
  exportError,
  exportedUrl,
  exportedFileName,
  renderHistory = [],
  onStartExport,
  onCancelExport,
  onDownloadSnapshot,
  onDownloadSrt,
  onDownloadVtt,
  onDownloadEdl,
  onDownloadXml,
  onDownloadWav,
}: ExportModalProps) {
  const [resolution, setResolution] = useState<ExportResolution>('1080p');
  const [fps, setFps] = useState<number>(30);
  const [bitrateMbps, setBitrateMbps] = useState<number>(8);
  const [includeSubtitles, setIncludeSubtitles] = useState<boolean>(true);
  const [includeWatermark, setIncludeWatermark] = useState<boolean>(false);

  if (!open) return null;

  const estimatedMb = Math.max(0.2, +((totalDuration * bitrateMbps) / 8).toFixed(1));

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto studio-scroll rounded-xl bg-[#14171D] border border-white/[0.12] shadow-2xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-zinc-50">
              Export Studio — Dışa Aktar
            </h2>
            <p className="text-xs text-zinc-400">
              {projectTitle} · {aspect} · {formatShortTime(totalDuration)}
            </p>
          </div>
          <button
            type="button"
            disabled={isExporting}
            onClick={onClose}
            className="p-1.5 text-zinc-400 hover:text-white disabled:opacity-40 cursor-pointer"
            aria-label="Kapat"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Quick Platform Profiles */}
          <div className="space-y-2">
            <div className="text-xs text-zinc-400">Hazır Platform Profili</div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {PROFILES.map((p) => {
                const active =
                  resolution === p.resolution && fps === p.fps && bitrateMbps === p.bitrateMbps;
                return (
                  <button
                    key={p.id}
                    type="button"
                    disabled={isExporting}
                    onClick={() => {
                      setResolution(p.resolution);
                      setFps(p.fps);
                      setBitrateMbps(p.bitrateMbps);
                    }}
                    className={`px-2 py-2 rounded-md text-[11px] font-medium border transition-colors whitespace-nowrap cursor-pointer disabled:opacity-40 ${
                      active
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                        : 'bg-white/[0.03] border-white/[0.08] text-zinc-300 hover:border-white/25'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Resolution & FPS */}
          <div className="space-y-3">
            <div className="space-y-1.5">
              <div className="text-xs text-zinc-400">Çözünürlük</div>
              <div className="grid grid-cols-5 gap-1">
                {(['480p', '720p', '1080p', '1440p', '4k'] as ExportResolution[]).map((res) => (
                  <button
                    key={res}
                    type="button"
                    disabled={isExporting}
                    onClick={() => setResolution(res)}
                    className={`py-1.5 rounded text-[11px] font-mono border cursor-pointer disabled:opacity-40 ${
                      resolution === res
                        ? 'bg-amber-500 text-zinc-950 font-semibold border-amber-400'
                        : 'bg-black/30 border-white/[0.08] text-zinc-400 hover:text-white'
                    }`}
                  >
                    {res}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs text-zinc-400">Kare Hızı (FPS)</div>
              <div className="grid grid-cols-5 gap-1">
                {[24, 25, 30, 50, 60].map((val) => (
                  <button
                    key={val}
                    type="button"
                    disabled={isExporting}
                    onClick={() => setFps(val)}
                    className={`py-1.5 rounded text-[11px] font-mono tabular-nums border cursor-pointer disabled:opacity-40 ${
                      fps === val
                        ? 'bg-amber-500 text-zinc-950 font-semibold border-amber-400'
                        : 'bg-black/30 border-white/[0.08] text-zinc-400 hover:text-white'
                    }`}
                  >
                    {val}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Bitrate & Estimate */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-zinc-400">Bit Hızı (Kalite)</span>
              <span className="font-mono text-zinc-200 tabular-nums">
                {bitrateMbps} Mbps · ~{estimatedMb} MB
              </span>
            </div>
            <input
              type="range"
              min={3}
              max={24}
              value={bitrateMbps}
              disabled={isExporting}
              onChange={(e) => setBitrateMbps(Number(e.target.value))}
              className="w-full studio-slider"
              style={{ ['--slider-accent' as string]: '#e89d24' }}
            />
          </div>

          {/* Options */}
          <div className="space-y-2 pt-1 border-t border-white/[0.07]">
            <label className="flex items-center justify-between text-xs text-zinc-300 cursor-pointer">
              <span>Altyazıları videoya göm</span>
              <input
                type="checkbox"
                checked={includeSubtitles}
                disabled={isExporting}
                onChange={(e) => setIncludeSubtitles(e.target.checked)}
                className="accent-amber-500 w-4 h-4"
              />
            </label>
            <label className="flex items-center justify-between text-xs text-zinc-300 cursor-pointer">
              <span>Köşe filigranı ekle ({brandName || 'Reelix Editor'})</span>
              <input
                type="checkbox"
                checked={includeWatermark}
                disabled={isExporting}
                onChange={(e) => setIncludeWatermark(e.target.checked)}
                className="accent-amber-500 w-4 h-4"
              />
            </label>
          </div>

          {/* Secondary Formats: PNG / WAV / SRT / VTT / EDL / XML */}
          <div className="space-y-1.5 pt-2 border-t border-white/[0.07]">
            <div className="text-[11px] text-zinc-500">Ek Dışa Aktarma Formatları</div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                disabled={isExporting}
                onClick={onDownloadSnapshot}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-[11px] bg-white/[0.05] border border-white/[0.08] text-zinc-200 hover:border-amber-400/60 cursor-pointer"
              >
                <ImageIcon className="w-3 h-3" />
                PNG Kare
              </button>
              {onDownloadWav && (
                <button
                  type="button"
                  disabled={isExporting}
                  onClick={onDownloadWav}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-[11px] bg-white/[0.05] border border-white/[0.08] text-zinc-200 hover:border-sky-400/60 cursor-pointer"
                >
                  <Music className="w-3 h-3 text-sky-400" />
                  .WAV Ses
                </button>
              )}
              <button
                type="button"
                disabled={isExporting}
                onClick={onDownloadSrt}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-[11px] bg-white/[0.05] border border-white/[0.08] text-zinc-200 hover:border-amber-400/60 cursor-pointer"
              >
                <FileText className="w-3 h-3" />
                .SRT
              </button>
              {onDownloadVtt && (
                <button
                  type="button"
                  disabled={isExporting}
                  onClick={onDownloadVtt}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-[11px] bg-white/[0.05] border border-white/[0.08] text-zinc-200 hover:border-amber-400/60 cursor-pointer"
                >
                  <FileText className="w-3 h-3" />
                  .VTT
                </button>
              )}
              {onDownloadEdl && (
                <button
                  type="button"
                  disabled={isExporting}
                  onClick={onDownloadEdl}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-[11px] bg-white/[0.05] border border-white/[0.08] text-zinc-200 hover:border-teal-400/60 cursor-pointer"
                >
                  <FileCode className="w-3 h-3 text-teal-400" />
                  .EDL
                </button>
              )}
              {onDownloadXml && (
                <button
                  type="button"
                  disabled={isExporting}
                  onClick={onDownloadXml}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-[11px] bg-white/[0.05] border border-white/[0.08] text-zinc-200 hover:border-teal-400/60 cursor-pointer"
                >
                  <FileCode className="w-3 h-3 text-teal-400" />
                  FCPXML
                </button>
              )}
            </div>
          </div>

          {exportError && (
            <div className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-lg px-3 py-2">
              {exportError}
            </div>
          )}

          {/* Progress */}
          {isExporting && (
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 text-amber-300">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Video işleniyor ({resolution} · {fps} FPS)
                </span>
                <span className="font-mono text-zinc-200 tabular-nums">
                  {Math.round(exportProgress)}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-white/[0.08] overflow-hidden">
                <div
                  className="h-full bg-amber-500 transition-all duration-150"
                  style={{ width: `${Math.min(100, exportProgress)}%` }}
                />
              </div>
            </div>
          )}

          {exportedUrl && !isExporting && (
            <div className="flex items-center justify-between gap-3 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs">
              <span className="text-emerald-200 truncate">{exportedFileName} hazır</span>
              <a
                href={exportedUrl}
                download={exportedFileName}
                className="inline-flex items-center gap-1.5 font-medium text-emerald-300 hover:text-emerald-200 whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                Tekrar İndir
              </a>
            </div>
          )}

          {/* Main Action */}
          <div className="flex items-center justify-end gap-3 pt-2 border-t border-white/[0.07]">
            {isExporting ? (
              <button
                type="button"
                onClick={onCancelExport}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-rose-500/20 border border-rose-400/50 text-rose-200 hover:bg-rose-500/30 cursor-pointer"
              >
                İptal Et
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  onStartExport({
                    bitrateMbps,
                    fps,
                    resolution,
                    includeSubtitles,
                    includeWatermark,
                  })
                }
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg text-xs font-semibold bg-amber-500 text-zinc-950 hover:bg-amber-400 transition-colors cursor-pointer"
              >
                <Film className="w-3.5 h-3.5" />
                Videoyu Dışa Aktar
              </button>
            )}
          </div>

          {renderHistory.length > 0 && (
            <div className="pt-2 border-t border-white/[0.07] space-y-1.5">
              <div className="text-[11px] text-zinc-500">Render Geçmişi</div>
              <div className="space-y-1 max-h-24 overflow-y-auto studio-scroll">
                {renderHistory.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between text-[11px] font-mono text-zinc-400 tabular-nums"
                  >
                    <span className="truncate text-zinc-300">{item.fileName}</span>
                    <span className="shrink-0 ml-2">
                      {item.resolution} · {item.fps}fps · {item.sizeLabel}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
