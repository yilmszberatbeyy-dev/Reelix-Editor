import { useMemo, useState } from 'react';
import {
  Copy,
  Download,
  Film,
  FolderOpen,
  Grid,
  Home,
  Image as ImageIcon,
  LayoutTemplate,
  List,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { MEDIA_ASSETS, formatShortTime } from '../data/concepts';
import type { AspectPreset, SavedProjectSummary } from '../types/editor';

export type StudioLaunchIntent =
  | { type: 'blank'; id: number }
  | { type: 'thumbnail'; id: number }
  | { type: 'import-media'; id: number }
  | { type: 'open-file'; id: number }
  | { type: 'restore-recovery'; id: number }
  | { type: 'open-project'; title: string; aspect: AspectPreset; id: number }
  | {
      type: 'template';
      name: string;
      aspect: AspectPreset;
      gradeId: string;
      id: number;
    };

type HubSection = 'overview' | 'videos' | 'templates';

interface TemplateCard {
  id: string;
  name: string;
  aspect: AspectPreset;
  gradeId: string;
  gradeLabel: string;
  durationHint: string;
  category: string;
  image: string;
  desc: string;
}

const HUB_TEMPLATES: TemplateCard[] = [
  {
    id: 'tpl-youtube',
    name: 'YouTube Geniş Ekran',
    aspect: '16:9',
    gradeId: 'natural',
    gradeLabel: 'Doğal Ton',
    durationHint: '1080p / 4K',
    category: 'YouTube',
    image: MEDIA_ASSETS.droneCoast,
    desc: 'Çok kanallı ses, temiz alt başlık ve sinematik geniş kadraj.',
  },
  {
    id: 'tpl-reels',
    name: 'Reels & Shorts Dikey',
    aspect: '9:16',
    gradeId: 'cinema',
    gradeLabel: 'Sinematik',
    durationHint: '1080×1920',
    category: 'Sosyal',
    image: MEDIA_ASSETS.verticalBarista,
    desc: 'Güvenli alan kılavuzu ve vurgulu Türkçe altyazı düzeni.',
  },
  {
    id: 'tpl-cinema-night',
    name: 'Gece Vlog & Kurgu',
    aspect: '16:9',
    gradeId: 'teal-orange',
    gradeLabel: 'Teal & Orange',
    durationHint: '24 fps',
    category: 'Sinematik',
    image: MEDIA_ASSETS.nightCar,
    desc: 'Yüksek kontrastlı gece ışıkları ve akıcı geçiş zaman çizelgesi.',
  },
  {
    id: 'tpl-insta',
    name: 'Instagram Akış Postu',
    aspect: '4:5',
    gradeId: 'portra',
    gradeLabel: 'Sıcak Portra',
    durationHint: '1080×1350',
    category: 'Sosyal',
    image: MEDIA_ASSETS.editorialWood,
    desc: 'Dikey akış için dengeli başlık alanı ve yumuşak cilt tonu.',
  },
  {
    id: 'tpl-podcast',
    name: 'Podcast & Röportaj',
    aspect: '16:9',
    gradeId: 'natural',
    gradeLabel: 'Dengeli',
    durationHint: 'Çoklu Ses',
    category: 'Konuşma',
    image: MEDIA_ASSETS.editorInterview,
    desc: 'A1/A2 ses miksajı, dalga formu ve alt bant isim kartı hazır.',
  },
  {
    id: 'tpl-square',
    name: 'Kare Tanıtım Klibi',
    aspect: '1:1',
    gradeId: 'teal-orange',
    gradeLabel: 'Keskin',
    durationHint: '1080×1080',
    category: 'Reklam',
    image: MEDIA_ASSETS.audioMixer,
    desc: 'Hızlı ritimli ürün veya müzik tanıtımı için kare tuval.',
  },
];

const ASPECT_FILTERS: { id: 'all' | AspectPreset; label: string }[] = [
  { id: 'all', label: 'Tümü' },
  { id: '16:9', label: '16:9' },
  { id: '9:16', label: '9:16' },
  { id: '4:5', label: '4:5' },
  { id: '1:1', label: '1:1' },
];

const THUMB_POOL = [
  MEDIA_ASSETS.nightCar,
  MEDIA_ASSETS.droneCoast,
  MEDIA_ASSETS.editorialWood,
  MEDIA_ASSETS.editorInterview,
  MEDIA_ASSETS.verticalBarista,
  MEDIA_ASSETS.audioMixer,
];

function formatProjectDate(iso: string): string {
  try {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return 'Kayıtlı';
    return date.toLocaleDateString('tr-TR', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'Kayıtlı';
  }
}

interface StudioHomeHubProps {
  brandName: string;
  projects: SavedProjectSummary[];
  hasRecovery: boolean;
  onLaunch: (intent: StudioLaunchIntent) => void;
  onOpenWebsite: () => void;
  onRenameProject: (id: string, newTitle: string) => void;
  onDuplicateProject: (id: string) => void;
  onDeleteProject: (id: string) => void;
}

export function StudioHomeHub({
  brandName,
  projects,
  hasRecovery,
  onLaunch,
  onOpenWebsite,
  onRenameProject,
  onDuplicateProject,
  onDeleteProject,
}: StudioHomeHubProps) {
  const [section, setSection] = useState<HubSection>('overview');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<'date' | 'name'>('date');
  const [aspectFilter, setAspectFilter] = useState<'all' | AspectPreset>('all');
  const [videosLayout, setVideosLayout] = useState<'grid' | 'list'>('grid');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState<string>('');

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = projects.filter((p) => {
      const matchAspect = aspectFilter === 'all' || p.aspect === aspectFilter;
      const matchQuery = !q || p.title.toLowerCase().includes(q);
      return matchAspect && matchQuery;
    });
    return [...list].sort((a, b) =>
      sortBy === 'name'
        ? a.title.localeCompare(b.title, 'tr')
        : b.updatedAt.localeCompare(a.updatedAt),
    );
  }, [projects, searchQuery, aspectFilter, sortBy]);

  const filteredTemplates = useMemo(() => {
    return HUB_TEMPLATES.filter((t) => aspectFilter === 'all' || t.aspect === aspectFilter);
  }, [aspectFilter]);

  const emit = (
    payload: StudioLaunchIntent extends infer U
      ? U extends unknown
        ? Omit<U, 'id'>
        : never
      : never,
  ) => {
    onLaunch({ ...payload, id: Date.now() } as StudioLaunchIntent);
  };

  const commitRename = (id: string) => {
    const clean = draftName.trim();
    if (clean) onRenameProject(id, clean);
    setEditingId(null);
  };

  const sidebarItems: { id: HubSection; label: string; icon: typeof Home }[] = [
    { id: 'overview', label: 'Ana sayfa', icon: Home },
    { id: 'videos', label: 'Videolarım', icon: Film },
    { id: 'templates', label: 'Şablonlar', icon: LayoutTemplate },
  ];

  const recentPreviewProjects = projects.slice(0, 4);

  return (
    <div className="flex-1 flex flex-col lg:flex-row bg-[#0C0D10] text-zinc-100 min-h-[calc(100vh-3.5rem)]">
      {/* Left Sidebar Navigation (Desktop) */}
      <aside className="hidden lg:flex flex-col w-[248px] shrink-0 border-r border-white/[0.08] bg-[#101216] p-4 gap-6">
        <button
          type="button"
          onClick={() => emit({ type: 'blank' })}
          className="w-full h-10 px-4 rounded-lg bg-amber-500 text-zinc-950 hover:bg-amber-400 text-sm font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4 shrink-0" />
          Yeni video oluştur
        </button>

        <nav aria-label="Ana menü" className="flex flex-col gap-1">
          {sidebarItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`w-full h-10 px-3 rounded-lg flex items-center gap-3 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white/[0.08] text-zinc-50'
                    : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04]'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-amber-400' : 'text-zinc-500'}`} />
                <span>{item.label}</span>
                {item.id === 'videos' && projects.length > 0 && (
                  <span className="ml-auto text-xs font-mono text-zinc-500 tabular-nums">
                    {projects.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="mt-auto pt-4 border-t border-white/[0.07] flex flex-col gap-1">
          {hasRecovery && (
            <button
              type="button"
              onClick={() => emit({ type: 'restore-recovery' })}
              className="w-full h-9 px-3 rounded-lg flex items-center gap-2.5 text-xs font-medium text-amber-300 bg-amber-500/10 hover:bg-amber-500/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              Oturumu kurtar
            </button>
          )}
          <button
            type="button"
            onClick={() => emit({ type: 'thumbnail' })}
            className="w-full h-9 px-3 rounded-lg flex items-center gap-2.5 text-xs font-medium text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ImageIcon className="w-3.5 h-3.5 shrink-0" />
            Kapak tasarla
          </button>
          <button
            type="button"
            onClick={() => emit({ type: 'open-file' })}
            className="w-full h-9 px-3 rounded-lg flex items-center gap-2.5 text-xs font-medium text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FolderOpen className="w-3.5 h-3.5 shrink-0" />
            Proje dosyası aç
          </button>
          <button
            type="button"
            onClick={onOpenWebsite}
            className="w-full h-9 px-3 rounded-lg flex items-center gap-2.5 text-xs font-medium text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            Tanıtım ve indirme
          </button>
        </div>
      </aside>

      {/* Mobile Horizontal Sub-Navigation */}
      <div className="flex lg:hidden items-center gap-2 px-4 py-2.5 border-b border-white/[0.08] bg-[#101216] overflow-x-auto studio-scroll shrink-0">
        {sidebarItems.map((item) => {
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                active ? 'bg-white/[0.1] text-zinc-50' : 'text-zinc-400'
              }`}
            >
              {item.label}
            </button>
          );
        })}
        <button
          type="button"
          onClick={onOpenWebsite}
          className="px-3 py-1.5 rounded-md text-xs font-medium text-zinc-400 whitespace-nowrap shrink-0 cursor-pointer"
        >
          İndir
        </button>
      </div>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 overflow-y-auto studio-scroll">
        <div className="max-w-[1160px] mx-auto px-5 sm:px-8 lg:px-10 py-8 lg:py-10 space-y-10">
          {/* ================= OVERVIEW ================= */}
          {section === 'overview' && (
            <>
              {/* Hero Greeting & Primary Launchers */}
              <section className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div className="space-y-1.5">
                    <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-zinc-50 text-balance">
                      Yeni bir kurguya hazır mısın?
                    </h1>
                    <p className="text-sm sm:text-[15px] text-zinc-400 max-w-2xl">
                      {brandName} ile boş proje başlat, ekran veya kamera kaydet ya da kayıtlı
                      videolarına kaldığın yerden devam et.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSection('videos')}
                    className="self-start sm:self-auto text-sm font-medium text-amber-400 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Videolarıma git →
                  </button>
                </div>

                {/* Two Signature Clipchamp-Style Hero Action Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
                  <button
                    type="button"
                    onClick={() => emit({ type: 'blank' })}
                    className="group relative overflow-hidden rounded-xl border border-amber-400/35 bg-amber-500 hover:bg-amber-400 text-zinc-950 p-6 sm:p-7 text-left flex flex-col justify-between min-h-[164px] transition-colors cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="w-11 h-11 rounded-lg bg-zinc-950/12 flex items-center justify-center shrink-0">
                        <Film className="w-5 h-5 text-zinc-950" />
                      </div>
                      <span className="text-xs font-medium text-zinc-900/75 whitespace-nowrap">
                        Boş zaman çizelgesi
                      </span>
                    </div>
                    <div className="space-y-1 pt-6">
                      <div className="font-display text-xl sm:text-2xl font-semibold tracking-tight">
                        Yeni video oluştur
                      </div>
                      <p className="text-sm text-zinc-900/80">
                        Sıfırdan kurgu başlat veya bilgisayarından video, görsel ve ses ekle.
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSection('videos')}
                    className="group rounded-xl border border-white/[0.1] bg-[#14171E] hover:border-amber-400/50 hover:bg-[#191C24] text-zinc-50 p-6 sm:p-7 text-left flex flex-col justify-between min-h-[164px] transition-colors cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="w-11 h-11 rounded-lg bg-white/[0.06] flex items-center justify-center shrink-0">
                        <FolderOpen className="w-5 h-5 text-amber-400" />
                      </div>
                      <span className="text-xs font-mono text-zinc-400 tabular-nums whitespace-nowrap">
                        {projects.length} proje
                      </span>
                    </div>
                    <div className="space-y-1 pt-6">
                      <div className="font-display text-xl sm:text-2xl font-semibold tracking-tight">
                        Videolarım
                      </div>
                      <p className="text-sm text-zinc-400">
                        Kaydettiğin tüm projelerini görüntüle, ara, yeniden adlandır veya aç.
                      </p>
                    </div>
                  </button>
                </div>

                {/* Compact 4-Column Quick Tools Strip */}
                <div className="grid grid-cols-2 lg:grid-cols-4 border border-white/[0.08] rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08] bg-[#111318] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => emit({ type: 'import-media' })}
                    className="p-4 text-left hover:bg-white/[0.04] transition-colors flex items-center gap-3 cursor-pointer"
                  >
                    <Upload className="w-4 h-4 text-zinc-400 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-zinc-100 truncate">
                        Medya yükle
                      </div>
                      <div className="text-xs text-zinc-500 truncate">MP4, görsel, ses</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSection('templates')}
                    className="p-4 text-left hover:bg-white/[0.04] transition-colors flex items-center gap-3 cursor-pointer"
                  >
                    <LayoutTemplate className="w-4 h-4 text-zinc-400 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-zinc-100 truncate">
                        Şablon seç
                      </div>
                      <div className="text-xs text-zinc-500 truncate">Hazır kadraj ve renk</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => emit({ type: 'thumbnail' })}
                    className="p-4 text-left hover:bg-white/[0.04] transition-colors flex items-center gap-3 cursor-pointer"
                  >
                    <ImageIcon className="w-4 h-4 text-zinc-400 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-zinc-100 truncate">
                        Kapak tasarla
                      </div>
                      <div className="text-xs text-zinc-500 truncate">1280×720 PNG / JPG</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => emit({ type: 'open-file' })}
                    className="p-4 text-left hover:bg-white/[0.04] transition-colors flex items-center gap-3 cursor-pointer"
                  >
                    <FolderOpen className="w-4 h-4 text-zinc-400 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-zinc-100 truncate">
                        Dosyadan aç
                      </div>
                      <div className="text-xs text-zinc-500 truncate">Kayıtlı proje JSON</div>
                    </div>
                  </button>
                </div>
              </section>

              {/* Recent Videos Row (Videoların) */}
              <section className="space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <h2 className="font-display text-xl font-semibold tracking-tight text-zinc-50">
                    Videoların
                  </h2>
                  <button
                    type="button"
                    onClick={() => setSection('videos')}
                    className="text-xs font-medium text-zinc-400 hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Tümünü gör ({projects.length})
                  </button>
                </div>

                {recentPreviewProjects.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-white/[0.12] bg-[#101216] p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="text-sm font-medium text-zinc-200">
                        Henüz kaydettiğin bir proje yok
                      </div>
                      <p className="text-xs text-zinc-500 max-w-lg leading-relaxed">
                        Stüdyoda oluşturduğun veya geçmişe kaydettiğin tüm videolar burada
                        listelenir. Başlamak için boş bir proje açıp kendi medyalarını yükleyebilirsin.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => emit({ type: 'blank' })}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] text-zinc-100 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      İlk videoyu oluştur
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {recentPreviewProjects.map((project, idx) => (
                      <div
                        key={project.id}
                        className="group rounded-xl overflow-hidden border border-white/[0.08] bg-[#14171E] hover:border-amber-400/50 transition-colors flex flex-col"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            emit({
                              type: 'open-project',
                              title: project.title,
                              aspect: project.aspect,
                            })
                          }
                          className="relative aspect-video bg-zinc-900 overflow-hidden cursor-pointer"
                        >
                          <img
                            src={THUMB_POOL[idx % THUMB_POOL.length]}
                            alt={project.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                          <span className="absolute bottom-2 right-2.5 font-mono text-[11px] text-zinc-100 tabular-nums">
                            {formatShortTime(project.durationSec)}
                          </span>
                        </button>
                        <div className="p-3.5 flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              emit({
                                type: 'open-project',
                                title: project.title,
                                aspect: project.aspect,
                              })
                            }
                            className="min-w-0 text-left cursor-pointer"
                          >
                            <div className="text-sm font-medium text-zinc-100 truncate">
                              {project.title}
                            </div>
                            <div className="text-xs text-zinc-500 tabular-nums mt-0.5 truncate">
                              {project.aspect} · {project.clipCount} klip
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteProject(project.id)}
                            aria-label="Projeyi sil"
                            className="p-1.5 text-zinc-500 hover:text-rose-400 transition-colors shrink-0 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Starter Templates Strip */}
              <section className="space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <h2 className="font-display text-xl font-semibold tracking-tight text-zinc-50">
                    Bir şablonla başla
                  </h2>
                  <button
                    type="button"
                    onClick={() => setSection('templates')}
                    className="text-xs font-medium text-zinc-400 hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Tüm şablonlar ({HUB_TEMPLATES.length})
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {HUB_TEMPLATES.slice(0, 4).map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() =>
                        emit({
                          type: 'template',
                          name: tpl.name,
                          aspect: tpl.aspect,
                          gradeId: tpl.gradeId,
                        })
                      }
                      className="group rounded-xl overflow-hidden border border-white/[0.08] bg-[#14171E] hover:border-amber-400/50 transition-colors text-left flex flex-col cursor-pointer"
                    >
                      <div className="relative aspect-[16/10] bg-zinc-900 overflow-hidden">
                        <img
                          src={tpl.image}
                          alt={tpl.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                        <div className="absolute bottom-2.5 left-3 right-3 flex items-end justify-between gap-2">
                          <span className="font-display text-sm font-semibold text-white truncate">
                            {tpl.name}
                          </span>
                          <span className="font-mono text-[11px] text-amber-300 tabular-nums shrink-0">
                            {tpl.aspect}
                          </span>
                        </div>
                      </div>
                      <div className="p-3.5 text-xs text-zinc-400 leading-relaxed">
                        {tpl.gradeLabel} · {tpl.durationHint}
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            </>
          )}

          {/* ================= MY VIDEOS ================= */}
          {section === 'videos' && (
            <section className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="space-y-1">
                  <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-50">
                    Videolarım
                  </h1>
                  <p className="text-sm text-zinc-400 tabular-nums">
                    Kayıtlı {projects.length} proje · Tarayıcıda yerel olarak saklanır.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => emit({ type: 'blank' })}
                  className="self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 text-zinc-950 hover:bg-amber-400 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Yeni video
                </button>
              </div>

              {/* Filter & Search Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/[0.08]">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Proje ara..."
                      className="h-9 pl-8 pr-3 rounded-lg bg-[#14171E] border border-white/[0.08] text-xs text-zinc-100 placeholder:text-zinc-500 w-52"
                    />
                  </div>
                  <div className="flex items-center p-0.5 rounded-lg bg-[#14171E] border border-white/[0.08]">
                    {ASPECT_FILTERS.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setAspectFilter(item.id)}
                        className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          aspectFilter === item.id
                            ? 'bg-white/[0.12] text-zinc-50'
                            : 'text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as 'date' | 'name')}
                    aria-label="Sıralama"
                    className="h-9 px-3 rounded-lg bg-[#14171E] border border-white/[0.08] text-xs text-zinc-200"
                  >
                    <option value="date">Tarihe göre</option>
                    <option value="name">İsme göre</option>
                  </select>
                  <div className="flex items-center p-0.5 rounded-lg bg-[#14171E] border border-white/[0.08]">
                    <button
                      type="button"
                      onClick={() => setVideosLayout('grid')}
                      aria-label="Izgara görünümü"
                      className={`p-1.5 rounded cursor-pointer ${
                        videosLayout === 'grid' ? 'bg-white/[0.12] text-white' : 'text-zinc-500'
                      }`}
                    >
                      <Grid className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setVideosLayout('list')}
                      aria-label="Liste görünümü"
                      className={`p-1.5 rounded cursor-pointer ${
                        videosLayout === 'list' ? 'bg-white/[0.12] text-white' : 'text-zinc-500'
                      }`}
                    >
                      <List className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {filteredProjects.length === 0 ? (
                <div className="py-16 text-center space-y-4 border border-dashed border-white/[0.1] rounded-xl bg-[#101216]">
                  <Film className="w-8 h-8 text-zinc-600 mx-auto" />
                  <div className="space-y-1">
                    <div className="text-sm font-medium text-zinc-200">
                      {projects.length === 0
                        ? 'Henüz kayıtlı videon bulunmuyor'
                        : 'Aramana uygun proje bulunamadı'}
                    </div>
                    <p className="text-xs text-zinc-500">
                      {projects.length === 0
                        ? 'Yeni bir video oluşturup kendi medyalarını ekleyebilirsin.'
                        : 'Arama metnini veya en-boy oranı filtresini temizlemeyi dene.'}
                    </p>
                  </div>
                  <div className="flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => emit({ type: 'blank' })}
                      className="px-4 py-2 rounded-lg bg-amber-500 text-zinc-950 text-xs font-semibold hover:bg-amber-400 cursor-pointer"
                    >
                      Yeni video oluştur
                    </button>
                  </div>
                </div>
              ) : videosLayout === 'grid' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {filteredProjects.map((p, idx) => (
                    <div
                      key={p.id}
                      className="rounded-xl overflow-hidden border border-white/[0.08] bg-[#14171E] hover:border-amber-400/50 transition-colors flex flex-col"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          emit({ type: 'open-project', title: p.title, aspect: p.aspect })
                        }
                        className="relative aspect-video bg-zinc-900 overflow-hidden cursor-pointer"
                      >
                        <img
                          src={THUMB_POOL[idx % THUMB_POOL.length]}
                          alt={p.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                        <span className="absolute bottom-2.5 right-3 font-mono text-xs text-zinc-100 tabular-nums">
                          {formatShortTime(p.durationSec)}
                        </span>
                      </button>
                      <div className="p-4 flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          {editingId === p.id ? (
                            <input
                              type="text"
                              autoFocus
                              value={draftName}
                              onChange={(e) => setDraftName(e.target.value)}
                              onBlur={() => commitRename(p.id)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') commitRename(p.id);
                                if (e.key === 'Escape') setEditingId(null);
                              }}
                              className="w-full px-2 py-0.5 rounded bg-black/50 border border-amber-400 text-sm text-white"
                            />
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                emit({ type: 'open-project', title: p.title, aspect: p.aspect })
                              }
                              className="text-sm font-semibold text-zinc-100 hover:text-amber-300 truncate block max-w-full text-left cursor-pointer"
                            >
                              {p.title}
                            </button>
                          )}
                          <div className="text-xs text-zinc-500 tabular-nums mt-1">
                            {p.aspect} · {p.clipCount} klip · {formatProjectDate(p.updatedAt)}
                          </div>
                        </div>
                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(p.id);
                              setDraftName(p.title);
                            }}
                            title="Yeniden adlandır"
                            className="p-1.5 text-zinc-400 hover:text-amber-300 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDuplicateProject(p.id)}
                            title="Kopyala"
                            className="p-1.5 text-zinc-400 hover:text-white cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteProject(p.id)}
                            title="Sil"
                            className="p-1.5 text-zinc-400 hover:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="border-y border-white/[0.08] divide-y divide-white/[0.07]">
                  {filteredProjects.map((p, idx) => (
                    <div
                      key={p.id}
                      className="py-3 px-2 hover:bg-white/[0.03] flex items-center gap-4 text-sm transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          emit({ type: 'open-project', title: p.title, aspect: p.aspect })
                        }
                        className="w-20 aspect-video rounded overflow-hidden bg-zinc-900 shrink-0 cursor-pointer"
                      >
                        <img
                          src={THUMB_POOL[idx % THUMB_POOL.length]}
                          alt={p.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </button>
                      <div className="min-w-0 flex-1">
                        {editingId === p.id ? (
                          <input
                            type="text"
                            autoFocus
                            value={draftName}
                            onChange={(e) => setDraftName(e.target.value)}
                            onBlur={() => commitRename(p.id)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') commitRename(p.id);
                              if (e.key === 'Escape') setEditingId(null);
                            }}
                            className="w-full max-w-xs px-2 py-0.5 rounded bg-black/50 border border-amber-400 text-sm text-white"
                          />
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              emit({ type: 'open-project', title: p.title, aspect: p.aspect })
                            }
                            className="font-medium text-zinc-100 hover:text-amber-300 truncate block cursor-pointer"
                          >
                            {p.title}
                          </button>
                        )}
                        <div className="text-xs text-zinc-500 mt-0.5">
                          {formatProjectDate(p.updatedAt)}
                        </div>
                      </div>
                      <span className="hidden sm:inline font-mono text-xs text-zinc-400 tabular-nums shrink-0">
                        {p.aspect}
                      </span>
                      <span className="hidden sm:inline text-xs text-zinc-400 tabular-nums shrink-0">
                        {p.clipCount} klip
                      </span>
                      <span className="font-mono text-xs text-zinc-300 tabular-nums shrink-0 w-12 text-right">
                        {formatShortTime(p.durationSec)}
                      </span>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(p.id);
                            setDraftName(p.title);
                          }}
                          title="Yeniden adlandır"
                          className="p-1.5 text-zinc-400 hover:text-amber-300 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDuplicateProject(p.id)}
                          title="Kopyala"
                          className="p-1.5 text-zinc-400 hover:text-white cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteProject(p.id)}
                          title="Sil"
                          className="p-1.5 text-zinc-400 hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* ================= TEMPLATES ================= */}
          {section === 'templates' && (
            <section className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="space-y-1">
                  <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-50">
                    Şablonlar
                  </h1>
                  <p className="text-sm text-zinc-400">
                    Formatına uygun tuval ve renk profilini seçip tek tıkla kurguya başla.
                  </p>
                </div>
                <div className="flex items-center p-0.5 rounded-lg bg-[#14171E] border border-white/[0.08] self-start sm:self-auto">
                  {ASPECT_FILTERS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setAspectFilter(item.id)}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        aspectFilter === item.id
                          ? 'bg-white/[0.12] text-zinc-50'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredTemplates.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() =>
                      emit({
                        type: 'template',
                        name: tpl.name,
                        aspect: tpl.aspect,
                        gradeId: tpl.gradeId,
                      })
                    }
                    className="group rounded-xl overflow-hidden border border-white/[0.08] bg-[#14171E] hover:border-amber-400/50 transition-colors text-left flex flex-col cursor-pointer"
                  >
                    <div className="relative aspect-video bg-zinc-900 overflow-hidden">
                      <img
                        src={tpl.image}
                        alt={tpl.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                      <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between gap-2">
                        <span className="text-xs text-zinc-200">{tpl.category}</span>
                        <span className="font-mono text-xs text-amber-300 tabular-nums">
                          {tpl.aspect}
                        </span>
                      </div>
                    </div>
                    <div className="p-4 space-y-1.5 flex-1 flex flex-col">
                      <div className="font-display text-base font-semibold text-zinc-100">
                        {tpl.name}
                      </div>
                      <p className="text-xs text-zinc-400 leading-relaxed flex-1">{tpl.desc}</p>
                      <div className="pt-2 text-xs text-zinc-500">
                        {tpl.gradeLabel} · {tpl.durationHint}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
