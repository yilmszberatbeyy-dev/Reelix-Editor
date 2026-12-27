/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { CookieBanner } from './components/CookieBanner';
import { GalleryView } from './components/GalleryView';
import { HybridEditorApp } from './components/HybridEditorApp';
import { ReelixSitePage } from './components/ReelixSitePage';
import { StudioColorNode } from './components/StudioColorNode';
import { StudioEditorialLight } from './components/StudioEditorialLight';
import { StudioHomeHub, type StudioLaunchIntent } from './components/StudioHomeHub';
import { StudioProNLE } from './components/StudioProNLE';
import { StudioVerticalSocial } from './components/StudioVerticalSocial';
import type { StudioView } from './data/concepts';
import type { SavedProjectSummary } from './types/editor';

const NAV_ITEMS: { id: StudioView; label: string }[] = [
  { id: 'home', label: 'Ana Sayfa' },
  { id: 'website', label: 'Tanıtım' },
  { id: 'gallery', label: 'Konseptler' },
  { id: 'color-node', label: 'Renk & Node' },
];

function readSavedProjects(): SavedProjectSummary[] {
  try {
    const raw = localStorage.getItem('reelix_saved_projects');
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<StudioView>('home');
  const [exportOpen, setExportOpen] = useState<boolean>(false);
  const [cookieSettingsOpen, setCookieSettingsOpen] = useState<boolean>(false);
  const [launchIntent, setLaunchIntent] = useState<StudioLaunchIntent | null>(null);
  const [savedProjects, setSavedProjects] = useState<SavedProjectSummary[]>(readSavedProjects);
  const [hasRecovery, setHasRecovery] = useState<boolean>(() => {
    try {
      return Boolean(localStorage.getItem('reelix_recovery_v1'));
    } catch {
      return false;
    }
  });
  const [brandName, setBrandName] = useState<string>(() => {
    try {
      return localStorage.getItem('reelix_brand_name') || 'Reelix Editor';
    } catch {
      return 'Reelix Editor';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('reelix_brand_name', brandName);
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }, [brandName]);

  // Persist project edits performed from the Home Hub
  useEffect(() => {
    try {
      localStorage.setItem('reelix_saved_projects', JSON.stringify(savedProjects.slice(0, 12)));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedProjects]);

  const handleSelectView = (view: StudioView) => {
    setActiveView(view);
    if (view === 'home') {
      setSavedProjects(readSavedProjects());
      try {
        setHasRecovery(Boolean(localStorage.getItem('reelix_recovery_v1')));
      } catch {
        setHasRecovery(false);
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLaunchFromHome = (intent: StudioLaunchIntent) => {
    setLaunchIntent(intent);
    setActiveView('hybrid');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLaunchIntentHandled = useCallback(() => {
    setLaunchIntent(null);
  }, []);

  const handleProjectsChange = useCallback((projects: SavedProjectSummary[]) => {
    setSavedProjects(projects);
  }, []);

  const handleRenameProject = (id: string, newTitle: string) => {
    setSavedProjects((prev) => prev.map((p) => (p.id === id ? { ...p, title: newTitle } : p)));
  };

  const handleDuplicateProject = (id: string) => {
    setSavedProjects((prev) => {
      const found = prev.find((p) => p.id === id);
      if (!found) return prev;
      return [
        {
          ...found,
          id: `proj-${Date.now()}`,
          title: `${found.title} (Kopya)`,
          updatedAt: new Date().toISOString(),
        },
        ...prev,
      ];
    });
  };

  const handleDeleteProject = (id: string) => {
    setSavedProjects((prev) => prev.filter((p) => p.id !== id));
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0C0D10] text-zinc-100">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-40 h-14 px-6 border-b border-white/[0.08] bg-[#0C0D10]/95 backdrop-blur-sm flex items-center justify-between gap-8 shrink-0">
        <button
          type="button"
          onClick={() => handleSelectView('home')}
          className="font-display text-base font-semibold tracking-tight text-zinc-50 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {brandName || 'Reelix Editor'}
        </button>

        <nav
          aria-label="Çalışma alanları"
          className="hidden md:flex items-center gap-6 text-sm font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectView(item.id)}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'text-zinc-50 border-amber-400'
                    : 'text-zinc-400 border-transparent hover:text-zinc-100'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={() => {
            if (activeView === 'hybrid') {
              setExportOpen(true);
            } else {
              handleLaunchFromHome({ type: 'blank', id: Date.now() });
            }
          }}
          className="px-4 py-2 rounded-lg text-xs font-semibold bg-amber-500 text-zinc-950 hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {activeView === 'hybrid' ? 'Dışa Aktar' : 'Yeni Video'}
        </button>
      </header>

      {/* Compact mobile switcher row */}
      <nav
        aria-label="Mobil alan seçici"
        className="flex md:hidden items-center gap-4 px-4 h-10 border-b border-white/[0.07] bg-[#101216] overflow-x-auto studio-scroll shrink-0"
      >
        {NAV_ITEMS.map((item) => {
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectView(item.id)}
              className={`text-xs font-medium py-1 border-b-2 whitespace-nowrap shrink-0 cursor-pointer ${
                active ? 'text-amber-300 border-amber-400' : 'text-zinc-400 border-transparent'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Active View */}
      {activeView === 'home' && (
        <StudioHomeHub
          brandName={brandName}
          projects={savedProjects}
          hasRecovery={hasRecovery}
          onLaunch={handleLaunchFromHome}
          onOpenWebsite={() => handleSelectView('website')}
          onRenameProject={handleRenameProject}
          onDuplicateProject={handleDuplicateProject}
          onDeleteProject={handleDeleteProject}
        />
      )}

      {activeView === 'website' && (
        <ReelixSitePage
          brandName={brandName}
          onOpenStudio={() => handleSelectView('hybrid')}
        />
      )}

      {activeView === 'hybrid' && (
        <HybridEditorApp
          brandName={brandName}
          onBrandNameChange={setBrandName}
          exportOpen={exportOpen}
          onExportOpenChange={setExportOpen}
          launchIntent={launchIntent}
          onLaunchIntentHandled={handleLaunchIntentHandled}
          onProjectsChange={handleProjectsChange}
        />
      )}

      {activeView === 'gallery' && (
        <GalleryView
          brandName={brandName}
          onSelectConcept={(view) => handleSelectView(view)}
        />
      )}

      {activeView === 'pro-nle' && (
        <div className="flex-1 flex flex-col">
          <StudioProNLE brandName={brandName} />
        </div>
      )}

      {activeView === 'vertical' && (
        <div className="flex-1 flex flex-col">
          <StudioVerticalSocial brandName={brandName} />
        </div>
      )}

      {activeView === 'editorial' && (
        <div className="flex-1 flex flex-col">
          <StudioEditorialLight brandName={brandName} />
        </div>
      )}

      {activeView === 'color-node' && (
        <div className="flex-1 flex flex-col">
          <StudioColorNode brandName={brandName} />
        </div>
      )}

      {/* Site Footer */}
      <footer className="border-t border-white/[0.07] bg-[#0B0C0F] mt-auto shrink-0">
        <div className="max-w-[1360px] mx-auto px-5 sm:px-6 lg:px-10 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-zinc-400">
          <span>
            Bu stüdyo <strong className="font-medium text-zinc-200">Berat Yılmaz</strong> Tarafından
            Tasarlanıp Geliştirilmiştir.
          </span>
          <div className="flex items-center gap-4 text-zinc-500">
            <button
              type="button"
              onClick={() => setCookieSettingsOpen(true)}
              className="hover:text-zinc-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Çerez ve Gizlilik
            </button>
            <span aria-hidden="true">·</span>
            <span className="whitespace-nowrap shrink-0">{brandName || 'Reelix Editor'}</span>
          </div>
        </div>
      </footer>

      <CookieBanner
        settingsOpen={cookieSettingsOpen}
        onSettingsOpenChange={setCookieSettingsOpen}
      />
    </div>
  );
}
