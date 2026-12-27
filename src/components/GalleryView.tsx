import { ArrowRight } from 'lucide-react';
import { CONCEPT_CARDS, type ConceptCardInfo, type StudioView } from '../data/concepts';
import { MediaFrame } from './MediaFrame';

interface GalleryViewProps {
  brandName: string;
  onSelectConcept: (view: Exclude<StudioView, 'gallery'>) => void;
}

function MiniatureChrome({
  card,
  brandName,
}: {
  card: ConceptCardInfo;
  brandName: string;
}) {
  const isLight = Boolean(card.isLight);
  const bg = isLight ? 'bg-[#F4F3EF]' : card.id === 'color-node' ? 'bg-[#0B0C0F]' : 'bg-[#0E0F12]';
  const panel = isLight
    ? 'bg-white border-zinc-200/90'
    : 'bg-white/[0.04] border-white/[0.07]';
  const textMain = isLight ? 'text-zinc-900' : 'text-zinc-100';
  const textMuted = isLight ? 'text-zinc-500' : 'text-zinc-400';

  return (
    <div className={`w-full aspect-[16/10] ${bg} p-3 flex flex-col gap-2 select-none overflow-hidden`}>
      {/* Mini app title bar */}
      <div className={`flex items-center justify-between px-2.5 py-1.5 rounded border ${panel}`}>
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="w-2 h-2 rounded-[2px] shrink-0"
            style={{ backgroundColor: card.accentHex }}
          />
          <span className={`font-display text-[11px] font-semibold truncate ${textMain}`}>
            {brandName || 'Reelix Editor'}
          </span>
        </div>
        <span className={`font-mono text-[9px] tabular-nums shrink-0 ${textMuted}`}>
          {card.id === 'vertical' ? '9:16 · 1080×1920' : '16:9 · 4K 24fps'}
        </span>
      </div>

      {/* Layout-specific miniature wireframe */}
      {card.id === 'pro-nle' && (
        <div className="flex-1 flex flex-col gap-2 min-h-0">
          <div className="flex-1 grid grid-cols-12 gap-2 min-h-0">
            <div className={`col-span-3 rounded border ${panel} p-1.5 flex flex-col gap-1`}>
              <div className="h-1.5 w-10 rounded bg-white/15" />
              <div className="grid grid-cols-2 gap-1 mt-0.5 flex-1">
                <div className="rounded-[2px] bg-white/10" />
                <div className="rounded-[2px] bg-white/10" />
                <div className="rounded-[2px] bg-white/10" />
                <div className="rounded-[2px] bg-white/10" />
              </div>
            </div>
            <div className="col-span-6 rounded overflow-hidden border border-white/10 relative bg-black">
              <MediaFrame src={card.previewImage} alt={card.title} className="w-full h-full" />
            </div>
            <div className={`col-span-3 rounded border ${panel} p-1.5 flex flex-col justify-center gap-2`}>
              <div className="space-y-1">
                <div className="h-1 w-8 rounded bg-white/20" />
                <div className="h-1 w-full rounded bg-white/10 relative">
                  <div className="absolute left-0 top-0 h-1 w-3/5 rounded bg-[#E89D24]" />
                </div>
              </div>
              <div className="space-y-1">
                <div className="h-1 w-10 rounded bg-white/20" />
                <div className="h-1 w-full rounded bg-white/10 relative">
                  <div className="absolute left-0 top-0 h-1 w-2/5 rounded bg-[#E89D24]" />
                </div>
              </div>
              <div className="space-y-1">
                <div className="h-1 w-7 rounded bg-white/20" />
                <div className="h-1 w-full rounded bg-white/10 relative">
                  <div className="absolute left-0 top-0 h-1 w-4/5 rounded bg-[#E89D24]" />
                </div>
              </div>
            </div>
          </div>
          {/* Multi-track timeline mini */}
          <div className={`h-11 rounded border ${panel} p-1.5 flex flex-col justify-between relative overflow-hidden`}>
            <div className="flex gap-1 h-2.5">
              <div className="w-2/5 rounded-[2px] bg-[#3B6E8C]/85" />
              <div className="w-1/4 rounded-[2px] bg-[#8C6239]/85" />
              <div className="w-1/3 rounded-[2px] bg-[#4E6B50]/85" />
            </div>
            <div className="flex gap-1 h-2">
              <div className="w-3/5 rounded-[2px] bg-emerald-500/45" />
              <div className="w-2/5 rounded-[2px] bg-emerald-500/30" />
            </div>
            <div className="flex gap-1 h-1.5">
              <div className="w-1/3 rounded-[2px] bg-amber-400/50" />
              <div className="w-1/4 rounded-[2px] bg-amber-400/40 ml-4" />
            </div>
            <div className="absolute top-0 bottom-0 left-[38%] w-[1.5px] bg-[#E89D24]" />
          </div>
        </div>
      )}

      {card.id === 'vertical' && (
        <div className="flex-1 flex flex-col gap-2 min-h-0">
          <div className="flex-1 grid grid-cols-12 gap-2 min-h-0">
            <div className={`col-span-4 rounded border ${panel} p-2 flex flex-col gap-1.5 justify-center`}>
              <div className="h-1.5 w-full rounded bg-[#EF533A]/80" />
              <div className="h-1.5 w-5/6 rounded bg-white/25" />
              <div className="h-1.5 w-full rounded bg-white/12 mt-1" />
              <div className="h-1.5 w-4/5 rounded bg-white/12" />
              <div className="h-1.5 w-3/4 rounded bg-white/12 mt-1" />
            </div>
            <div className="col-span-4 flex items-center justify-center min-h-0">
              <div className="h-full aspect-[9/16] rounded-md overflow-hidden border border-white/15 relative bg-black shadow-lg">
                <MediaFrame src={card.previewImage} alt={card.title} className="w-full h-full" />
                <div className="absolute inset-x-1.5 bottom-3 text-center">
                  <span className="inline-block bg-black/70 text-white text-[7px] font-semibold px-1.5 py-0.5 rounded-[2px]">
                    Son beş saniye
                  </span>
                </div>
              </div>
            </div>
            <div className={`col-span-4 rounded border ${panel} p-2 flex flex-col gap-1.5`}>
              <div className="grid grid-cols-2 gap-1 flex-1">
                <div className="rounded-[3px] bg-white/10" />
                <div className="rounded-[3px] bg-[#EF533A]/30 border border-[#EF533A]/60" />
                <div className="rounded-[3px] bg-white/10" />
                <div className="rounded-[3px] bg-white/10" />
              </div>
              <div className="h-1.5 w-full rounded bg-white/15" />
            </div>
          </div>
          <div className={`h-8 rounded border ${panel} p-1.5 flex items-center gap-1 relative`}>
            <div className="h-full w-1/4 rounded-[2px] bg-[#EF533A]/70" />
            <div className="h-full w-1/4 rounded-[2px] bg-zinc-500/50" />
            <div className="h-full w-1/4 rounded-[2px] bg-zinc-600/50" />
            <div className="h-full w-1/4 rounded-[2px] bg-zinc-700/50" />
            <div className="absolute top-0 bottom-0 left-[22%] w-[1.5px] bg-white" />
          </div>
        </div>
      )}

      {card.id === 'editorial' && (
        <div className="flex-1 flex flex-col gap-2 min-h-0">
          <div className="flex-1 grid grid-cols-12 gap-2.5 min-h-0">
            <div className={`col-span-3 rounded border ${panel} p-2 flex flex-col gap-1.5`}>
              <div className="h-1.5 w-3/4 rounded bg-[#1D4ED8]/80" />
              <div className="h-1 w-full rounded bg-zinc-200" />
              <div className="h-1.5 w-4/5 rounded bg-zinc-300 mt-1" />
              <div className="h-1 w-full rounded bg-zinc-200" />
              <div className="h-1.5 w-2/3 rounded bg-zinc-300 mt-1" />
            </div>
            <div className="col-span-6 rounded-md overflow-hidden border border-zinc-300/80 bg-white p-1">
              <MediaFrame src={card.previewImage} alt={card.title} className="w-full h-full rounded-[3px]" />
            </div>
            <div className={`col-span-3 rounded border ${panel} p-2 flex flex-col gap-2 justify-center`}>
              <div className="h-1.5 w-10 rounded bg-zinc-300" />
              <div className="h-5 w-full rounded border border-zinc-200 bg-zinc-50" />
              <div className="h-1 w-full rounded bg-zinc-200 relative">
                <div className="absolute left-0 top-0 h-1 w-2/3 rounded bg-[#1D4ED8]" />
              </div>
              <div className="h-1 w-full rounded bg-zinc-200 relative">
                <div className="absolute left-0 top-0 h-1 w-1/2 rounded bg-[#1D4ED8]" />
              </div>
            </div>
          </div>
          <div className={`h-8 rounded border ${panel} px-2 py-1.5 flex items-center gap-1.5 relative`}>
            <div className="h-full flex-1 rounded-[2px] bg-zinc-200/90 border border-zinc-300" />
            <div className="h-full flex-1 rounded-[2px] bg-[#1D4ED8]/15 border border-[#1D4ED8]/40" />
            <div className="h-full flex-1 rounded-[2px] bg-zinc-200/90 border border-zinc-300" />
            <div className="h-full flex-1 rounded-[2px] bg-zinc-200/90 border border-zinc-300" />
            <div className="absolute top-0 bottom-0 left-[41%] w-[1.5px] bg-[#1D4ED8]" />
          </div>
        </div>
      )}

      {card.id === 'color-node' && (
        <div className="flex-1 flex flex-col gap-2 min-h-0">
          <div className="flex-1 grid grid-cols-12 gap-2 min-h-0">
            <div className="col-span-7 rounded overflow-hidden border border-white/10 relative bg-black">
              <MediaFrame src={card.previewImage} alt={card.title} className="w-full h-full" />
              <div className="absolute inset-y-0 left-1/2 w-[1px] bg-[#22B3B8]" />
            </div>
            <div className={`col-span-5 rounded border ${panel} p-2 flex flex-col justify-center gap-2`}>
              <div className="flex items-center justify-between gap-1">
                <div className="h-4 flex-1 rounded-[2px] border border-white/20 bg-white/5" />
                <div className="h-[1px] w-2 bg-[#22B3B8]" />
                <div className="h-4 flex-1 rounded-[2px] border border-[#22B3B8]/80 bg-[#22B3B8]/15" />
              </div>
              <div className="flex items-center justify-between gap-1">
                <div className="h-4 flex-1 rounded-[2px] border border-white/20 bg-white/5" />
                <div className="h-[1px] w-2 bg-white/30" />
                <div className="h-4 flex-1 rounded-[2px] border border-white/20 bg-white/5" />
              </div>
            </div>
          </div>
          {/* Color wheels mini */}
          <div className={`h-14 rounded border ${panel} px-3 flex items-center justify-between gap-3`}>
            <div className="flex items-center gap-3">
              {[0, 1, 2].map((w) => (
                <div
                  key={w}
                  className="w-9 h-9 rounded-full border border-white/15 relative"
                  style={{
                    background:
                      'conic-gradient(from 0deg, #ff5f5f, #ffd166, #06d6a0, #22b3b8, #4d79ff, #c77dff, #ff5f5f)',
                  }}
                >
                  <div className="absolute inset-1 rounded-full bg-[#12151B]/80" />
                  <div className="w-1.5 h-1.5 rounded-full bg-white absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                </div>
              ))}
            </div>
            <div className="flex-1 h-8 flex items-end gap-[2px] opacity-80">
              {[25, 42, 65, 50, 78, 92, 68, 54, 40, 72, 85, 62, 48, 35, 58, 44].map((h, i) => (
                <div
                  key={i}
                  className="flex-1 rounded-t-[1px]"
                  style={{
                    height: `${h}%`,
                    backgroundColor: i % 3 === 0 ? '#22B3B8' : i % 3 === 1 ? '#E89D24' : '#EF533A',
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function GalleryView({
  brandName,
  onSelectConcept,
}: GalleryViewProps) {
  return (
    <main className="max-w-[1360px] mx-auto px-6 lg:px-10 py-10 lg:py-14 space-y-14">
      {/* Intro */}
      <section className="pb-8 border-b border-white/[0.08]">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-medium text-amber-400 tracking-wide">
            Dört farklı arayüz konsepti · Tamamı etkileşimli
          </p>
          <h1
            className="font-display text-3xl sm:text-4xl lg:text-[42px] font-semibold tracking-tight text-zinc-50 leading-[1.12]"
            style={{ textWrap: 'balance' }}
          >
            {brandName || 'Reelix Editor'} için dört ayrı çalışma düzeni
          </h1>
          <p className="text-sm sm:text-base text-zinc-400 leading-relaxed max-w-xl">
            Herhangi bir kartı açıp zaman çizelgesini kaydırabilir, klipleri kesebilir ve renk ayarlarını doğrudan test edebilirsiniz.
          </p>
        </div>
      </section>

      {/* 2×2 Interactive Concept Cards */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
        {CONCEPT_CARDS.map((card) => (
          <article
            key={card.id}
            className="group flex flex-col rounded-xl bg-[#13151A] border border-white/[0.08] overflow-hidden transition-colors duration-200 hover:border-white/[0.18]"
          >
            <button
              type="button"
              onClick={() => onSelectConcept(card.id)}
              className="text-left w-full border-b border-white/[0.06] cursor-pointer block focus-visible:outline-offset-[-2px]"
              aria-label={`${card.title} arayüzünü aç`}
            >
              <MiniatureChrome card={card} brandName={brandName} />
            </button>

            <div className="p-6 flex flex-col flex-1 justify-between gap-5">
              <div className="space-y-2.5">
                <div className="flex items-center gap-2 text-xs text-zinc-400">
                  <span className="font-mono tabular-nums text-zinc-300">{card.index}.</span>
                  <span>{card.subtitle}</span>
                  <span aria-hidden="true">·</span>
                  <span>{card.mood}</span>
                </div>
                <h2 className="font-display text-xl font-semibold text-zinc-50 tracking-tight">
                  {card.title}
                </h2>
                <p className="text-sm text-zinc-400 leading-relaxed">{card.description}</p>
              </div>

              <div className="flex items-center justify-between gap-4 pt-4 border-t border-white/[0.06]">
                <span className="text-xs text-zinc-400 truncate">
                  {card.targetUser}
                </span>
                <button
                  type="button"
                  onClick={() => onSelectConcept(card.id)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-zinc-950 transition-transform duration-150 active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
                  style={{ backgroundColor: card.accentHex }}
                >
                  Arayüzü İncele
                  <ArrowRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
                </button>
              </div>
            </div>
          </article>
        ))}
      </section>

      {/* Clean Comparison Table */}
      <section className="space-y-4 pt-2">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
          <h2 className="font-display text-xl font-semibold text-zinc-100">
            Mimari karşılaştırma
          </h2>
          <p className="text-xs text-zinc-500">
            Bir düzeni temel alıp diğerlerinden panel karıştırmak da mümkündür.
          </p>
        </div>

        <div className="overflow-x-auto border-t border-b border-white/[0.08]">
          <table className="w-full text-left border-collapse min-w-[720px]">
            <thead>
              <tr className="border-b border-white/[0.08] text-xs font-medium text-zinc-400">
                <th className="py-3.5 pr-4 w-[24%]">Konsept</th>
                <th className="py-3.5 px-4 w-[20%]">Odak Alanı</th>
                <th className="py-3.5 px-4 w-[22%]">Zaman Çizelgesi</th>
                <th className="py-3.5 px-4 w-[18%]">Öne Çıkan Panel</th>
                <th className="py-3.5 pl-4 text-right w-[16%]">Tema</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-sm">
              {CONCEPT_CARDS.map((card) => (
                <tr
                  key={card.id}
                  onClick={() => onSelectConcept(card.id)}
                  className="hover:bg-white/[0.03] transition-colors cursor-pointer"
                >
                  <td className="py-4 pr-4 font-medium text-zinc-100">
                    <span className="font-mono text-xs text-zinc-500 tabular-nums mr-2.5">
                      {card.index}
                    </span>
                    {card.title}
                  </td>
                  <td className="py-4 px-4 text-zinc-300 text-xs">{card.focus}</td>
                  <td className="py-4 px-4 text-zinc-300 text-xs">{card.timelineStyle}</td>
                  <td className="py-4 px-4 text-zinc-300 text-xs">{card.keyPanel}</td>
                  <td className="py-4 pl-4 text-right font-mono text-xs text-zinc-400 tabular-nums">
                    {card.themeLabel}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
