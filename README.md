# AltanCore · BC01 V13.1.1

**GitHub Pages — tek yayın altyapısı.** [Canlı site](https://altancore.com/) · [GitHub](https://github.com/nagodre01/altancore)

V13 restorasyonu, önceki kamuya açık ve maskelenmiş V12 veri, görsel, PDF ve video kaynaklarını byte seviyesinde korur. V13.0.1 eski ziyaretçi sayacı istemcisini kaldırır: site artık arka planda harici sayaç veya Worker isteği yapmaz. AltanCore ve AltanAI marka kimlikleri korunur.

## Yayın mimarisi

- `public/`: tek yayın kökü; HTML, CSS, JS, veri, belgeler, medya ve AltanAI.
- `scripts/`: dosya/bütünlük, çalışma zamanı, HTTP, gerçek Chromium ve canlı sürüm doğrulama testleri.
- `release-manifest.json`: dosyaların SHA-256 ve boyut manifesti.
- `v12-source-lock.json`: 348 orijinal V12 varlığının sabit bütünlük kilidi.
- `.github/workflows/altancore-v13-validate.yml`: gönderim ve PR doğrulaması.
- `.github/workflows/altancore-pages.yml`: sadece main dalından, testler geçtikten sonra otomatik yayın.
- `ops/`: Windows Git hazırlama aracı; geçmiş ziyaretçi sayacı Worker ve D1 şeması yalnızca arşivdir, yayınlanmaz.

## Güncelleme

GitHub Desktop veya Git üzerinden depoyu klonlayın; ayrı dalda çalışın. Node.js 24 ile `npm run manifest` (yalnızca bilinçli güncellemelerden sonra) ve `npm run build` çalıştırın. Değişiklikleri tek commit olarak gönderin, PR açın. Testler başarılı olunca main dalına birleştirin. GitHub Actions, yalnızca public/ paketini otomatik yayınlar. Manuel parça yükleme gerekmez.

GitHub Settings → Pages → Source: **GitHub Actions**. Mevcut altancore.com özel alan adı ve HTTPS ayarı korunmalıdır. DNS kayıtlarına, varsa mevcut DNS sağlayıcısına ve alan adı kaydına dokunulmamıştır.

## Ziyaretçi sayacı

GitHub Pages statik bir yayın hizmetidir. Ortak ve doğru ziyaret sayısı bir sunucu ve kalıcı depolama gerektirir. V13.0.1'de çalışmayan sayaç kaldırılmıştır; sahte ya da cihaz başına toplam gösterilmez. Eski Cloudflare veritabanı ve toplamı değiştirilmemiştir; bu hizmet yeni site için bir bağımlılık değildir. Geçmiş kaynak kodu `ops/counter-worker.js`, şema `ops/counter-schema.sql` ve izole test `npm run test:counter` olarak korunur.

## Doğrulama ve sorun giderme

- `npm start`: yerel önizleme.
- `npm run build`: manifest, kaynak bağlantıları, JS ve HTTP testleri.
- `npm run test:browser`: Playwright ve Chromium kurulduktan sonra tarayıcı testi. GitHub Actions otomatik çalıştırır.
- `npm run verify:live -- https://altancore.com/`: canlı dosya hash ve HTTP denetimi (yaklaşık 137 MB indirme).
- `/altanai/`: geliştirme sayfası; AI hizmeti hazır olduğunda aynı adres kullanılır.
- Sorun olursa doğrulanmış sürüme normal Git revert ile dönün; force push veya DNS değişikliği yapmayın.

GitHub Pages özel HTTP başlıklarını yapılandıran bir sunucu değildir. Kamuya açık dosyaların görünür ve metin katmanlarında kişisel bilgiler yayımlanmadan önce kontrol edilmelidir. V12 kaynakları değiştirilmemiştir; bu işlem yeni karartma denetimi değildir. Yeni hassas dosyaları eklemeden önce ayrıca inceleyin.


## V13.1 Analytics & SEO

Analytics is opt-in and **disabled by default**. The site never loads Google tags until a valid owner-provided GA4 measurement ID is configured, analytics is enabled, and a visitor grants explicit consent. The analytics preference expires after 180 days; rejecting and withdrawing consent keep the full site usable. Google Ads and Google Signals are intentionally disabled in the tag. Browser tests exercise the consent paths with a synthetic tag; they do not send real traffic.

Ayrıntılı kurulum ve doğrulama: [docs/ANALYTICS_SEO.md](docs/ANALYTICS_SEO.md). Google Search Console için yalnızca hesap sahibinin verdiği doğrulama etiketi/dosyası kullanılabilir. AltanAI ve gizlilik sayfası noindex olarak kalır; sitemap yalnızca ana yayın sayfasını içerir. DNS ve GitHub Pages ayarları değiştirilmez.
