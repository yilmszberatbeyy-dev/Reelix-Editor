# Windows (.exe) Masaüstü Kurulum Rehberi

Bu proje iki farklı şekilde harici masaüstü programı olarak kullanılabilir:

## Yöntem 1: Hızlı Kurulum (Tarayıcısız Pencere — Önerilen)
1. Uygulamayı **Publish** ile yayınlayın.
2. Chrome veya Microsoft Edge ile yayınlanan linki açın.
3. Uygulama içi üst çubuktaki **Bilgisayara Kur** düğmesine (veya adres çubuğundaki yükleme simgesine) tıklayın.
4. Program Windows Başlat Menüsü ve Masaüstüne eklenir; tarayıcı sekmeleri olmadan ayrı bir masaüstü penceresinde ve çevrimdışı (offline) açılır.

## Yöntem 2: Gerçek Windows `.exe` Kurulum Dosyası Üretme (Electron)
1. Sağ üstteki **GitHub** bağlantısıyla projeyi kendi GitHub deponuza aktarın ve bilgisayarınıza indirin (`git clone`).
2. Bilgisayarınızda Node.js kurulu olduğundan emin olun ve proje klasöründe şu komutları çalıştırın:

```bash
npm install
npm install -D electron electron-builder
npm run build
npx electron-builder --win --x64 --config.appId=com.reelix.editor --config.productName="Reelix Editor" --config.directories.output=release --config.files="dist/**/*" --config.files="electron/**/*" --config.extraMetadata.main=electron/main.cjs
```

Not: `vite.config.ts` içinde `base: './'` kullanmak yerel `dist/index.html` yüklemesinde yolların sorunsuz çözülmesini sağlar.

3. İşlem bittiğinde `release/` klasörü içinde doğrudan kurulabilir **`.exe`** dosyanız hazır olur.
