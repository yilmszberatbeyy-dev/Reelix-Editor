import { useState } from 'react';
import { MonitorDown, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium bg-white/[0.05] border border-white/[0.1] text-zinc-200 hover:border-amber-400/60 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        title="Masaüstü programı olarak kur"
      >
        <MonitorDown className="w-3.5 h-3.5 text-amber-400" />
        <span className="hidden md:inline">Masaüstüne Kur</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl bg-[#15171D] border border-white/[0.12] p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-zinc-50">
                Bilgisayara / Telefona Kurulum
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1 text-zinc-400 hover:text-white cursor-pointer"
                aria-label="Kapat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <p className="text-sm text-zinc-300 leading-relaxed">
                Safari alt çubuğundaki <strong>Paylaş</strong> düğmesine dokunun ve{' '}
                <strong>Ana Ekrana Ekle</strong> seçeneğini işaretleyin.
              </p>
            ) : (
              <div className="space-y-2.5 text-xs text-zinc-300 leading-relaxed">
                <p>
                  <strong className="text-zinc-100">1. Tarayıcısız masaüstü uygulaması (Hızlı):</strong>{' '}
                  Uygulama yayınlandıktan sonra Chrome veya Edge adres çubuğunun sağındaki{' '}
                  <strong>Yükle</strong> simgesine tıklayın; Windows Başlat Menüsüne ayrı bir pencere
                  programı olarak eklenir ve çevrimdışı açılır.
                </p>
                <p>
                  <strong className="text-zinc-100">2. Bağımsız Windows `.exe` dosyası:</strong>{' '}
                  Projeyi GitHub&apos;a aktarıp klasördeki{' '}
                  <code className="font-mono text-amber-300">DESKTOP_EXE_KURULUM.md</code>{' '}
                  rehberindeki tek komutla yerel `.exe` kurulum paketi üretebilirsiniz.
                </p>
              </div>
            )}

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-amber-500 text-zinc-950 hover:bg-amber-400 cursor-pointer"
              >
                Anladım
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
