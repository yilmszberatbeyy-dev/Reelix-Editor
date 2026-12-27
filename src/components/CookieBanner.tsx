import { useState } from 'react';
import { Cookie, ShieldCheck, X } from 'lucide-react';

export interface CookieConsentState {
  necessary: true;
  preferences: boolean;
  analytics: boolean;
  updatedAt: string;
}

const STORAGE_KEY = 'reelix_cookie_consent_v1';

export function readCookieConsent(): CookieConsentState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CookieConsentState>;
    if (typeof parsed.preferences !== 'boolean' || typeof parsed.analytics !== 'boolean') {
      return null;
    }
    return {
      necessary: true,
      preferences: parsed.preferences,
      analytics: parsed.analytics,
      updatedAt: parsed.updatedAt || new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

function writeCookieConsent(next: CookieConsentState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore private mode / storage quota errors
  }
}

interface CookieBannerProps {
  settingsOpen: boolean;
  onSettingsOpenChange: (open: boolean) => void;
}

export function CookieBanner({ settingsOpen, onSettingsOpenChange }: CookieBannerProps) {
  const [consent, setConsent] = useState<CookieConsentState | null>(() => readCookieConsent());
  const [prefToggle, setPrefToggle] = useState<boolean>(() => consent?.preferences ?? true);
  const [analyticsToggle, setAnalyticsToggle] = useState<boolean>(
    () => consent?.analytics ?? false,
  );
  const [policyTab, setPolicyTab] = useState<'cookies' | 'privacy'>('cookies');

  const saveConsent = (preferences: boolean, analytics: boolean) => {
    const next: CookieConsentState = {
      necessary: true,
      preferences,
      analytics,
      updatedAt: new Date().toISOString(),
    };
    writeCookieConsent(next);
    setConsent(next);
    setPrefToggle(preferences);
    setAnalyticsToggle(analytics);
    onSettingsOpenChange(false);
  };

  const openModal = (tab: 'cookies' | 'privacy') => {
    setPolicyTab(tab);
    setPrefToggle(consent?.preferences ?? true);
    setAnalyticsToggle(consent?.analytics ?? false);
    onSettingsOpenChange(true);
  };

  return (
    <>
      {/* Compact bottom cookie notice (shown until user makes a choice) */}
      {!consent && !settingsOpen && (
        <div
          role="region"
          aria-label="Çerez bildirimi"
          className="fixed bottom-3 inset-x-3 sm:inset-x-auto sm:right-4 sm:left-4 lg:left-auto lg:max-w-[520px] z-50 rounded-xl bg-[#13151B]/95 backdrop-blur-md border border-white/[0.12] px-4 py-3.5 shadow-2xl"
        >
          <div className="flex items-start gap-3">
            <Cookie className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-2.5 min-w-0 flex-1">
              <div className="space-y-0.5">
                <div className="text-xs font-semibold text-zinc-100">Çerez ve gizlilik bildirimi</div>
                <p className="text-[11px] text-zinc-400 leading-relaxed">
                  Projelerini ve editör ayarlarını cihazında saklamak için zorunlu yerel depolama
                  kullanılır. İsteğe bağlı tercihleri yönetebilir veya tek tıkla kabul edebilirsin.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => saveConsent(true, false)}
                  className="px-3 py-1.5 rounded-md bg-amber-500 text-zinc-950 hover:bg-amber-400 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Tümünü kabul et
                </button>
                <button
                  type="button"
                  onClick={() => saveConsent(false, false)}
                  className="px-3 py-1.5 rounded-md bg-white/[0.06] border border-white/[0.1] text-zinc-200 hover:bg-white/[0.12] text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Sadece zorunlu
                </button>
                <button
                  type="button"
                  onClick={() => openModal('cookies')}
                  className="px-2 py-1.5 text-[11px] text-zinc-400 hover:text-zinc-100 underline underline-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Tercihler
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cookie Preferences & Privacy Policy Modal */}
      {settingsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Çerez tercihleri ve gizlilik"
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-lg rounded-xl bg-[#13151B] border border-white/[0.12] shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
            <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
                <h2 className="font-display text-base font-semibold text-zinc-50">
                  Çerezler ve Gizlilik
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onSettingsOpenChange(false)}
                aria-label="Kapat"
                className="p-1 text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 pt-3 flex items-center gap-4 border-b border-white/[0.07]">
              <button
                type="button"
                onClick={() => setPolicyTab('cookies')}
                className={`pb-2.5 text-xs font-medium border-b-2 transition-colors cursor-pointer ${
                  policyTab === 'cookies'
                    ? 'text-amber-300 border-amber-400'
                    : 'text-zinc-400 border-transparent hover:text-zinc-200'
                }`}
              >
                Çerez Tercihleri
              </button>
              <button
                type="button"
                onClick={() => setPolicyTab('privacy')}
                className={`pb-2.5 text-xs font-medium border-b-2 transition-colors cursor-pointer ${
                  policyTab === 'privacy'
                    ? 'text-amber-300 border-amber-400'
                    : 'text-zinc-400 border-transparent hover:text-zinc-200'
                }`}
              >
                Gizlilik Politikası
              </button>
            </div>

            <div className="p-5 overflow-y-auto studio-scroll space-y-4 text-xs text-zinc-300">
              {policyTab === 'cookies' ? (
                <>
                  <div className="p-3.5 rounded-lg bg-white/[0.03] border border-white/[0.07] flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="font-medium text-zinc-100">Zorunlu depolama</div>
                      <p className="text-[11px] text-zinc-400 leading-relaxed">
                        Çerez tercihlerini, uygulama oturumunu ve temel düzenleyici işlevlerini
                        korumak için gereklidir. Kapatılamaz.
                      </p>
                    </div>
                    <span className="text-[11px] font-medium text-amber-300 shrink-0 pt-0.5">
                      Her zaman açık
                    </span>
                  </div>

                  <label className="p-3.5 rounded-lg bg-white/[0.03] border border-white/[0.07] flex items-start justify-between gap-4 cursor-pointer">
                    <div className="space-y-1">
                      <div className="font-medium text-zinc-100">Tercih ve proje kaydı</div>
                      <p className="text-[11px] text-zinc-400 leading-relaxed">
                        Son projelerini, seçtiğin tuval oranını ve altyazı stilini tarayıcında
                        hatırlamayı sağlar.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={prefToggle}
                      onChange={(e) => setPrefToggle(e.target.checked)}
                      className="mt-1 accent-amber-500 w-4 h-4 shrink-0 cursor-pointer"
                    />
                  </label>

                  <label className="p-3.5 rounded-lg bg-white/[0.03] border border-white/[0.07] flex items-start justify-between gap-4 cursor-pointer">
                    <div className="space-y-1">
                      <div className="font-medium text-zinc-100">Performans ölçümü</div>
                      <p className="text-[11px] text-zinc-400 leading-relaxed">
                        Şu anda üçüncü taraf takip veya reklam çerezi kullanılmamaktadır. Bu ayar
                        ileride yalnızca anonim performans ölçümleri için ayrılmıştır.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={analyticsToggle}
                      onChange={(e) => setAnalyticsToggle(e.target.checked)}
                      className="mt-1 accent-amber-500 w-4 h-4 shrink-0 cursor-pointer"
                    />
                  </label>
                </>
              ) : (
                <div className="space-y-3 text-[12px] text-zinc-300 leading-relaxed">
                  <p>
                    <strong className="text-zinc-100">Veri güvenliği:</strong> Reelix Editor
                    üzerinde yüklediğin videolar, fotoğraflar ve ses dosyaları doğrudan kendi
                    tarayıcında işlenir; hiçbir sunucuya yüklenmez.
                  </p>
                  <p>
                    <strong className="text-zinc-100">Yerel kayıt:</strong> Kaydettiğin projeler,
                    altyazı tercihleri ve çerez seçimin yalnızca cihazının tarayıcı hafızasında
                    (<span className="font-mono text-zinc-200">localStorage</span>) tutulur.
                    Tarayıcı geçmişini temizlediğinde bu veriler de silinir.
                  </p>
                  <p>
                    <strong className="text-zinc-100">Üçüncü taraf paylaşımı:</strong> Kişisel
                    verilerin reklam ağları veya üçüncü taraflarla paylaşılmaz.
                  </p>
                </div>
              )}
            </div>

            <div className="px-5 py-3.5 border-t border-white/[0.08] bg-[#0F1116] flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => saveConsent(false, false)}
                className="px-3.5 py-2 rounded-lg bg-white/[0.06] border border-white/[0.1] text-zinc-200 hover:bg-white/[0.12] text-xs font-medium cursor-pointer"
              >
                Sadece zorunlu
              </button>
              <button
                type="button"
                onClick={() => saveConsent(prefToggle, analyticsToggle)}
                className="px-4 py-2 rounded-lg bg-amber-500 text-zinc-950 hover:bg-amber-400 text-xs font-semibold cursor-pointer"
              >
                Seçimi kaydet
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
