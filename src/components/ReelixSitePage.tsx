import { useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  Download,
  Globe,
  Laptop,
  Mail,
  RefreshCw,
} from 'lucide-react';
import { MEDIA_ASSETS } from '../data/concepts';
import { MediaFrame } from './MediaFrame';
import { PWAInstallButton } from './PWAInstallButton';

type PlatformTab = 'windows' | 'web' | 'updates';

interface ReelixSitePageProps {
  brandName: string;
  onOpenStudio: () => void;
}

// Doğrudan .exe kurulum dosyası bağlantısı (GitHub sayfası açmaz, direkt dosyayı indirir)
// Google Drive / harici direkt .exe bağlantısını buraya yazabilir veya dosyayı
// public/downloads/ klasörüne koyabilirsin.
const DIRECT_SETUP_URL = '';
const LOCAL_SETUP_CANDIDATES = [
  { url: '/downloads/Reelix-Editor-Setup.exe', fileName: 'Reelix-Editor-Setup.exe' },
  {
    url: '/downloads/Kesit%20Video%20Studiyo%20Setup%200.0.0.exe',
    fileName: 'Kesit Video Studiyo Setup 0.0.0.exe',
  },
];
const SETUP_FILE_NAME = 'Reelix-Editor-Setup.exe';
const SUPPORT_EMAIL = 'yilmszberatbeyy@gmail.com';

const CAPABILITIES = [
  {
    index: '01',
    title: 'Çok kanallı zaman çizelgesi',
    desc: 'Video, altyazı ve ses kanallarını tek ekranda yönetin. İmleçte bölme, kenarlardan kırpma ve geri alma/yineleme anında çalışır.',
  },
  {
    index: '02',
    title: 'Sahne geçişleri ve hız kontrolü',
    desc: 'Çapraz erime, siyaha iniş ve kaydırmalı geçişlerle sahneleri bağlayın; video kliplerini 0.5× ile 2× arasında hızlandırın veya yavaşlatın.',
  },
  {
    index: '03',
    title: 'Gerçek ses dalga formu',
    desc: 'MP3 ve WAV müzik dosyaları zaman çizelgesinde gerçek genlik çizgileriyle görünür; dışa aktarmada sesle görüntü birlikte kaydedilir.',
  },
  {
    index: '04',
    title: 'Türkçe altyazı ve proje kaydı',
    desc: 'Üç farklı altyazı stiliyle canlı önizleme yapın, .SRT altyazı indirin veya tüm kurgunuzu .reelix.json olarak saklayıp yeniden açın.',
  },
];

const FAQ_ITEMS = [
  {
    q: 'Reelix Editor ücretli mi veya hesap gerekiyor mu?',
    a: 'Hayır. Tüm kurgu, renk ayarı, altyazı ve video dışa aktarma işlemleri doğrudan kendi bilgisayarınızda veya tarayıcınızda çalışır; hesap oluşturmanız gerekmez.',
  },
  {
    q: 'Hangi dosya formatlarını destekliyor?',
    a: 'MP4, WebM ve MOV video; PNG ve JPG görsel; MP3 ve WAV ses dosyalarını sürükle bırak ile projeye ekleyebilirsiniz.',
  },
  {
    q: 'Güncellemeleri nasıl alabilirim?',
    a: 'Web sürümü her açılışta otomatik güncel gelir. Windows masaüstü kurulumunda yeni sürümler GitHub yayın sayfasından indirilebilir.',
  },
];

export function ReelixSitePage({ brandName, onOpenStudio }: ReelixSitePageProps) {
  const name = brandName.trim() || 'Reelix Editor';
  const [platform, setPlatform] = useState<PlatformTab>('windows');
  const [openFaq, setOpenFaq] = useState<number>(0);
  const [copiedEmail, setCopiedEmail] = useState<boolean>(false);
  const [downloadNote, setDownloadNote] = useState<string | null>(null);
  const [checkingSetup, setCheckingSetup] = useState<boolean>(false);

  const handleCopyEmail = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(SUPPORT_EMAIL).catch(() => {});
    }
    setCopiedEmail(true);
    window.setTimeout(() => setCopiedEmail(false), 2200);
  };

  const triggerBrowserDownload = (url: string, fileName: string) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDirectSetupDownload = async () => {
    setDownloadNote(null);

    if (/^https?:\/\//i.test(DIRECT_SETUP_URL)) {
      triggerBrowserDownload(DIRECT_SETUP_URL, SETUP_FILE_NAME);
      return;
    }

    setCheckingSetup(true);
    try {
      for (const candidate of LOCAL_SETUP_CANDIDATES) {
        const res = await fetch(candidate.url, { method: 'HEAD' });
        const contentType = res.headers.get('content-type') || '';
        if (res.ok && !contentType.includes('text/html')) {
          triggerBrowserDownload(candidate.url, candidate.fileName);
          return;
        }
      }
      setDownloadNote(
        'Bilgisayarındaki "Kesit Video Studiyo Setup 0.0.0.exe" dosyası bu bulut projesinin içinde yok. Google Drive\'a yükleyip paylaşım bağlantısını sohbete atarsan anında bu düğmeye doğrudan indirme olarak bağlarım.',
      );
    } catch {
      setDownloadNote(
        'Setup dosyası henüz bağlı değil. Google Drive paylaşım bağlantısını sohbete gönderdiğinde bu düğme doğrudan indirmeyi başlatır.',
      );
    } finally {
      setCheckingSetup(false);
    }
  };

  return (
    <main className="flex-1 bg-[#111318] text-zinc-100">
      {/* Full-width Widescreen Cover Hero (Concept 03) */}
      <section className="relative h-[400px] sm:h-[460px] overflow-hidden border-b border-white/[0.08]">
        <MediaFrame
          src={MEDIA_ASSETS.siteHeroDesk}
          alt="Reelix Editor video kurgu çalışma alanı"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#111318] via-[#111318]/65 to-black/35" />

        <div className="absolute inset-x-0 bottom-0 px-6 sm:px-10 lg:px-12 pb-10 sm:pb-14">
          <div className="max-w-[1120px] mx-auto space-y-4">
            <p className="text-xs font-medium text-amber-300 tracking-wide">
              Windows Masaüstü · Web Tarayıcı
            </p>
            <h1 className="font-display text-[clamp(2.25rem,4.5vw,3.75rem)] font-semibold tracking-tight leading-[1.06] text-white [text-wrap:balance]">
              {name}
            </h1>
            <p className="text-sm sm:text-base text-zinc-200/90 leading-relaxed max-w-xl">
              Hesap gerektirmeden çalışan, hızlı ve sade video kurgu stüdyosu. Kes, geçiş ekle,
              rengi dengele ve doğrudan dışa aktar.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={onOpenStudio}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-amber-500 text-zinc-950 text-sm font-semibold hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Stüdyoyu Aç
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href="#indir"
                onClick={() => setPlatform('windows')}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-200 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-4 h-4" />
                Windows için İndir
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Download & Platform Switcher */}
      <section
        id="indir"
        className="max-w-[1120px] mx-auto px-6 sm:px-10 lg:px-12 py-14 space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white">
              İndir ve kullanmaya başla
            </h2>
            <p className="text-sm text-zinc-400">
              İster bilgisayarına kur, ister tarayıcıdan kurulumsuz aç.
            </p>
          </div>

          <div
            className="flex items-center gap-1 p-1 rounded-lg bg-black/40 border border-white/[0.08] w-fit overflow-x-auto"
            role="tablist"
            aria-label="Platform seçenekleri"
          >
            {(
              [
                ['windows', 'Windows .EXE', Laptop],
                ['web', 'Tarayıcı (PWA)', Globe],
                ['updates', 'Sürüm Notları', RefreshCw],
              ] as const
            ).map(([tabKey, tabLabel, Icon]) => {
              const active = platform === tabKey;
              return (
                <button
                  key={tabKey}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setPlatform(tabKey)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-amber-500 text-zinc-950 font-semibold'
                      : 'text-zinc-300 hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tabLabel}
                </button>
              );
            })}
          </div>
        </div>

        {platform === 'windows' && (
          <div className="p-6 sm:p-8 rounded-xl border border-white/[0.08] bg-[#171A21] space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-2 max-w-xl">
                <h3 className="font-display text-xl font-semibold text-white">
                  Windows 10 / 11 Kurulum Paketi
                </h3>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  Tek tıklamalık kurulum paketiyle {name} masaüstünüze yerleşir. Video işleme tamamen
                  kendi cihazınızda yapıldığı için çevrimdışı da çalışır.
                </p>
                <p className="text-xs font-mono text-zinc-500 tabular-nums">
                  Dosya: {SETUP_FILE_NAME} · Mimari: x64 · Sürüm: 2.0
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  type="button"
                  disabled={checkingSetup}
                  onClick={handleDirectSetupDownload}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-amber-500 text-zinc-950 text-sm font-semibold hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                >
                  <Download className="w-4 h-4" />
                  {checkingSetup ? 'Hazırlanıyor...' : 'Setup İndir (.exe)'}
                </button>
              </div>
            </div>
            {downloadNote && (
              <p className="text-xs text-amber-200/90 pt-3 border-t border-white/[0.07] leading-relaxed">
                {downloadNote}
              </p>
            )}
          </div>
        )}

        {platform === 'web' && (
          <div className="p-6 sm:p-8 rounded-xl border border-white/[0.08] bg-[#171A21] flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <h3 className="font-display text-xl font-semibold text-white">
                Kurulumsuz Tarayıcı Stüdyosu
              </h3>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Chrome veya Edge üzerinden anında başlatın. Dilerseniz masaüstü kısayolu olarak
                sabitleyerek ayrı pencerede kullanabilirsiniz.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={onOpenStudio}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-amber-500 text-zinc-950 text-sm font-semibold hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Globe className="w-4 h-4" />
                Stüdyoyu Aç
              </button>
              <PWAInstallButton />
            </div>
          </div>
        )}

        {platform === 'updates' && (
          <div
            id="surumler"
            className="p-6 sm:p-8 rounded-xl border border-white/[0.08] bg-[#171A21] divide-y divide-white/[0.07]"
          >
            <div className="pb-5 space-y-1.5">
              <div className="text-xs font-mono text-amber-400 tabular-nums">
                Sürüm 2.0 · Güncel
              </div>
              <p className="text-sm text-zinc-200 leading-relaxed">
                Reelix Editor markası ve yeni web sayfası yayında. Gerçek sahne geçişleri (çapraz
                erime, siyaha iniş, kaydır), video hız ayarı (0.5×–2×), gerçek ses dalga formu ve
                proje kaydet/aç (.reelix.json) özellikleri eklendi.
              </p>
            </div>
            <div className="pt-5 space-y-1.5">
              <div className="text-xs font-mono text-zinc-500 tabular-nums">Sürüm 1.0</div>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Çok kanallı zaman çizelgesi, canlı renk ayarları, Türkçe altyazı ve .SRT dışa
                aktarma, Windows masaüstü kurulum paketi tamamlandı.
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Visual Showcase + Capabilities */}
      <section
        id="ozellikler"
        className="max-w-[1120px] mx-auto px-6 sm:px-10 lg:px-12 py-14 border-t border-white/[0.08] space-y-10"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-6 rounded-xl overflow-hidden border border-white/[0.08] bg-black min-h-[280px]">
            <MediaFrame
              src={MEDIA_ASSETS.siteMobileCreator}
              alt="Gün batımında çekim yapan içerik üreticisi"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-6 divide-y divide-white/[0.07] flex flex-col justify-between">
            {CAPABILITIES.map((cap) => (
              <div key={cap.index} className="py-4 first:pt-0 last:pb-0 flex gap-4 items-baseline">
                <span className="font-mono text-xs text-amber-400 tabular-nums shrink-0">
                  {cap.index}
                </span>
                <div className="space-y-1">
                  <h3 className="font-display text-base font-semibold text-white">{cap.title}</h3>
                  <p className="text-sm text-zinc-400 leading-relaxed">{cap.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Supported Formats & FAQ */}
      <section className="max-w-[1120px] mx-auto px-6 sm:px-10 lg:px-12 py-14 border-t border-white/[0.08] grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5 space-y-4">
          <h2 className="font-display text-xl font-semibold text-white">Desteklenen biçimler</h2>
          <div className="divide-y divide-white/[0.07] text-sm">
            <div className="py-2.5 flex justify-between gap-4">
              <span className="text-zinc-400">Video</span>
              <span className="font-mono text-zinc-200">MP4, WebM, MOV</span>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <span className="text-zinc-400">Görsel</span>
              <span className="font-mono text-zinc-200">PNG, JPG</span>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <span className="text-zinc-400">Ses</span>
              <span className="font-mono text-zinc-200">MP3, WAV</span>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <span className="text-zinc-400">Altyazı / Proje</span>
              <span className="font-mono text-zinc-200">.SRT, .reelix.json</span>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <span className="text-zinc-400">Kadraj oranları</span>
              <span className="font-mono text-zinc-200 tabular-nums">16:9 · 9:16 · 4:5 · 1:1</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-display text-xl font-semibold text-white">Sık sorulan sorular</h2>
          <div className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="w-full py-4 flex items-center justify-between gap-4 text-left text-sm font-medium text-zinc-100 hover:text-amber-300 transition-colors cursor-pointer"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-zinc-400 shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="pb-4 text-sm text-zinc-400 leading-relaxed">{item.a}</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-white/[0.08] bg-[#0C0E13] px-6 sm:px-10 lg:px-12 py-8">
        <div className="max-w-[1120px] mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-zinc-400">
          <div className="flex items-center gap-3">
            <span className="font-display text-sm font-semibold text-zinc-100">{name}</span>
            <span className="text-zinc-600">·</span>
            <span>© 2026 {name}</span>
          </div>
          <button
            type="button"
            onClick={handleCopyEmail}
            className="inline-flex items-center gap-2 text-zinc-300 hover:text-amber-300 transition-colors cursor-pointer"
          >
            {copiedEmail ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Mail className="w-3.5 h-3.5" />
            )}
            <span className="font-mono">{SUPPORT_EMAIL}</span>
          </button>
        </div>
      </footer>
    </main>
  );
}
