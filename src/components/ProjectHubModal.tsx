import { useMemo, useState } from 'react';
import { Copy, FilePlus2, FolderOpen, Pencil, Plus, RotateCcw, Search, Trash2, X } from 'lucide-react';
import {
  PROJECT_TEMPLATES,
  type AppLang,
  type AspectPreset,
  type SavedProjectSummary,
} from '../types/editor';
import { formatShortTime } from '../data/concepts';

interface ProjectHubModalProps {
  open: boolean;
  onClose: () => void;
  lang: AppLang;
  onChangeLang: (lang: AppLang) => void;
  projects: SavedProjectSummary[];
  hasRecovery?: boolean;
  onRestoreRecovery?: () => void;
  onCreateBlank?: () => void;
  onCreateFromTemplate: (name: string, aspect: AspectPreset, gradeId: string) => void;
  onOpenProjectFile: () => void;
  onDuplicateProject: (id: string) => void;
  onRenameProject?: (id: string, newTitle: string) => void;
  onDeleteProject: (id: string) => void;
  onSaveCurrentSnapshot: () => void;
}

export function ProjectHubModal({
  open,
  onClose,
  lang,
  onChangeLang,
  projects,
  hasRecovery,
  onRestoreRecovery,
  onCreateBlank,
  onCreateFromTemplate,
  onOpenProjectFile,
  onDuplicateProject,
  onRenameProject,
  onDeleteProject,
  onSaveCurrentSnapshot,
}: ProjectHubModalProps) {
  const [query, setQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<'date' | 'name'>('date');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState<string>('');

  const visibleProjects = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q ? projects.filter((p) => p.title.toLowerCase().includes(q)) : projects;
    return [...filtered].sort((a, b) =>
      sortBy === 'name'
        ? a.title.localeCompare(b.title, 'tr')
        : b.updatedAt.localeCompare(a.updatedAt),
    );
  }, [projects, query, sortBy]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-3xl max-h-[88vh] rounded-xl bg-[#13151B] border border-white/[0.12] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between gap-4">
          <div className="space-y-0.5">
            <h2 className="font-display text-lg font-semibold text-white">
              {lang === 'tr' ? 'Proje Merkezi & Şablonlar' : 'Project Hub & Templates'}
            </h2>
            <p className="text-xs text-zinc-400">
              {lang === 'tr'
                ? 'Boş veya şablonlu proje başlatın, geçmiş projelerinizi arayın ve yönetin.'
                : 'Start blank or from a template, search and manage your saved projects.'}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center p-0.5 rounded bg-black/40 border border-white/[0.08]">
              {(['tr', 'en'] as AppLang[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => onChangeLang(code)}
                  className={`px-2 py-1 rounded text-[11px] font-mono uppercase cursor-pointer ${
                    lang === code ? 'bg-amber-500 text-zinc-950 font-semibold' : 'text-zinc-400'
                  }`}
                >
                  {code}
                </button>
              ))}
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
        </div>

        {/* Content */}
        <div className="p-6 space-y-5 overflow-y-auto studio-scroll">
          {/* Crash Recovery Banner */}
          {hasRecovery && onRestoreRecovery && (
            <div className="p-3 rounded-lg bg-amber-500/12 border border-amber-400/40 flex items-center justify-between gap-3 text-xs">
              <span className="text-amber-100">
                {lang === 'tr'
                  ? 'Otomatik kaydedilmiş bir oturum kurtarma yedeği bulundu.'
                  : 'An autosaved recovery backup was found.'}
              </span>
              <button
                type="button"
                onClick={() => {
                  onRestoreRecovery();
                  onClose();
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-amber-500 text-zinc-950 font-semibold cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3" />
                {lang === 'tr' ? 'Kurtar' : 'Restore'}
              </button>
            </div>
          )}

          {/* Quick Actions */}
          <div className="flex flex-wrap items-center gap-2">
            {onCreateBlank && (
              <button
                type="button"
                onClick={() => {
                  onCreateBlank();
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/[0.06] border border-white/[0.1] text-zinc-100 text-xs font-medium hover:border-amber-400/60 cursor-pointer"
              >
                <FilePlus2 className="w-3.5 h-3.5 text-teal-400" />
                {lang === 'tr' ? 'Boş Proje' : 'Blank Project'}
              </button>
            )}
            <button
              type="button"
              onClick={onSaveCurrentSnapshot}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-500 text-zinc-950 text-xs font-semibold hover:bg-amber-400 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {lang === 'tr' ? 'Geçmişe Kaydet' : 'Save Snapshot'}
            </button>
            <button
              type="button"
              onClick={() => {
                onOpenProjectFile();
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/[0.06] border border-white/[0.1] text-zinc-100 text-xs font-medium hover:border-amber-400/60 cursor-pointer"
            >
              <FolderOpen className="w-3.5 h-3.5 text-amber-400" />
              {lang === 'tr' ? 'Dosyadan Aç' : 'Open File'}
            </button>
          </div>

          {/* Starter Templates */}
          <div className="space-y-3">
            <h3 className="text-xs font-medium text-zinc-300">
              {lang === 'tr' ? 'Hazır Proje Şablonları' : 'Starter Project Templates'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {PROJECT_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => {
                    onCreateFromTemplate(tpl.name, tpl.aspect, tpl.defaultGradeId);
                    onClose();
                  }}
                  className="p-4 rounded-lg bg-[#191C24] border border-white/[0.08] hover:border-amber-400/60 text-left space-y-1.5 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-sm font-semibold text-zinc-100">
                      {tpl.name}
                    </span>
                    <span className="font-mono text-[11px] text-amber-300 tabular-nums">
                      {tpl.aspect}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400 leading-relaxed">{tpl.desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Recent Projects History with Search & Sort */}
          <div className="space-y-3 pt-2 border-t border-white/[0.07]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-medium text-zinc-300">
                {lang === 'tr' ? 'Son Kaydedilen Projeler' : 'Recent Saved Projects'}
              </h3>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="w-3 h-3 text-zinc-500 absolute left-2 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={lang === 'tr' ? 'Proje ara...' : 'Search...'}
                    className="pl-6 pr-2 py-1 rounded bg-black/40 border border-white/[0.08] text-[11px] text-zinc-200 w-36"
                  />
                </div>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as 'date' | 'name')}
                  className="px-2 py-1 rounded bg-black/40 border border-white/[0.08] text-[11px] text-zinc-200"
                >
                  <option value="date">{lang === 'tr' ? 'Tarihe göre' : 'By date'}</option>
                  <option value="name">{lang === 'tr' ? 'İsme göre' : 'By name'}</option>
                </select>
              </div>
            </div>
            {visibleProjects.length === 0 ? (
              <p className="text-xs text-zinc-500 py-3">
                {lang === 'tr'
                  ? 'Eşleşen kayıtlı proje yok.'
                  : 'No matching saved projects.'}
              </p>
            ) : (
              <div className="divide-y divide-white/[0.07] border-y border-white/[0.07]">
                {visibleProjects.map((p) => (
                  <div
                    key={p.id}
                    className="py-3 flex items-center justify-between gap-4 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      {editingId === p.id ? (
                        <input
                          type="text"
                          autoFocus
                          value={draftName}
                          onChange={(e) => setDraftName(e.target.value)}
                          onBlur={() => {
                            if (draftName.trim() && onRenameProject) {
                              onRenameProject(p.id, draftName.trim());
                            }
                            setEditingId(null);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              if (draftName.trim() && onRenameProject) {
                                onRenameProject(p.id, draftName.trim());
                              }
                              setEditingId(null);
                            }
                          }}
                          className="w-full max-w-xs px-2 py-0.5 rounded bg-black/50 border border-amber-400 text-zinc-100 text-xs"
                        />
                      ) : (
                        <div className="font-medium text-zinc-100 truncate">{p.title}</div>
                      )}
                      <div className="text-[11px] text-zinc-500 font-mono tabular-nums">
                        {p.aspect} · {p.clipCount} klip · {formatShortTime(p.durationSec)}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {onRenameProject && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(p.id);
                            setDraftName(p.title);
                          }}
                          title={lang === 'tr' ? 'Yeniden Adlandır' : 'Rename'}
                          className="p-1.5 rounded text-zinc-400 hover:text-amber-300 hover:bg-white/[0.06] cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onDuplicateProject(p.id)}
                        title={lang === 'tr' ? 'Kopyala' : 'Duplicate'}
                        className="p-1.5 rounded text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06] cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteProject(p.id)}
                        title={lang === 'tr' ? 'Sil' : 'Delete'}
                        className="p-1.5 rounded text-zinc-400 hover:text-rose-400 hover:bg-white/[0.06] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
