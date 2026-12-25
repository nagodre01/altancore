# AltanCore · BC01 V13.0.0

**Teknik restorasyon ve yayın otomasyonu — 25 Aralık 2026**

Hedef depo: [nagodre01/altancore](https://github.com/nagodre01/altancore)  
Hedef alan adı: [altancore.com](https://altancore.com/)

Bu arşiv, önceki karartılmış V12 kamuya açık yayın paketinin eksiksiz kaynak ağını temel alır.
AltanCore üst/alt marka kimliği, AltanAI geliştirme sayfası, sıralı JS başlatma, eksik veri için görünür hata durumu, kaynak okuyucusu, sürüm doğrulama ve sayaç geçişi içerir.

## Klasörler

- **public/** — Tek yayın kökü. Yalnızca bu klasör Cloudflare'a sunulur. HTML, CSS, JS, veri, PDF, videolar, sayfa önizlemeleri, AltanAI ve 404.
- **scripts/** — Yerel geliştirme sunucusu, dosya bütünlüğü, DOM-benzeri çalışma zamanı testi, sayaç SQL testi, HTTP testi, gerçek Chromium testi ve canlı sürüm denetimi.
- **ops/** — Windows Git hazırlayıcısı, var olan sayaç Worker kodu ve D1 şeması. Yayın kökünün dışında kalmalıdır.
- **docs/** — Doğrulama ve yayın rehberi.
- **release-manifest.json** — V13 yayın dosyalarının SHA-256 ve bayt boyutu. Eksik, fazla, değişmiş veya 25 MiB sınırını aşan dosya ile yayın yapılmamalı.
- **v12-source-lock.json** — 348 orijinal V12 veri/medya/belge dosyasının bütünlük kilidi.
- **.github/workflows/** — Her gönderimde ve PR'da verileri, kaynakları, HTTP dağıtımını ve Chromium arayüzünü kontrol eder.

## Windows'ta tek seferlik geçiş

1. Bu ZIP'i tamamen çıkarın. ZIP'i GitHub web arayüzüne yüklemeyin; içerideki klasörler korunmalı.
2. [GitHub Desktop](https://desktop.github.com/) ile GitHub hesabınıza güvenli oturum açın; mevcut `nagodre01/altancore` deposunu yerel bilgisayara klonlayın. [Node.js](https://nodejs.org/) 24 LTS kurulu olmalı.
3. Mevcut Git deponuzun temiz bir çalışma kopyasında **restore/v13** adlı yeni dal açın. Bu paketin bütün kök dosya ve klasörlerini (gizli .github, .gitignore, .gitattributes dahil) depoya kopyalayın; mevcut `public/` varsa içeriğini önce yedekleyip yeni `public/` ile değiştirin. Eski depo dosyalarını veya Git geçmişini silmeyin.
4. Terminalde depo kökünde `npm run build` çalıştırın. Başarısızsa commit/push yapmayın.
5. GitHub Desktop'ta bütün V13 dosyalarını **tek commit** ile kaydedin ve **Publish branch** seçin. `main` dalına hemen birleştirmeyin. 25 MiB tarayıcı yükleme sınırı nedeniyle dosyaları bölmeye gerek yoktur.
6. İsterseniz aynı hazırlığı **ops/Prepare-GitHub.ps1** ile yapabilirsiniz. PowerShell'de `./ops/Prepare-GitHub.ps1 -RepoFolder "C:\\GitHub\\altancore"` komutu hedefi kontrol eder, temiz dal oluşturur, dosyaları aktarır, doğrular ve commit eder. Varsayılan olarak push etmez. `-Push` eklenirse yalnızca yeni dalı gönderir. GitHub Desktop/terminal oturum açma akışını kullanın; anahtarları dosyalara koymayın.

## Mevcut GitHub Pages yayını — doğrulanmış 25 Aralık 2026

Depo geçmişinde `main` dalından başarılı `pages build and deployment` çalışması ve mevcut `CNAME` kaydı doğrulandı. Eski dosyaların ana dizine düzleştirilmesi canlı site sorunlarının kök nedenidir. V13 bu dosyaları doğru `public/assets/`, `public/data/`, `public/ozel/`, `public/sayfa/` dizinlerine taşır; kaynak dosyaların içerikleri değişmez.

**Canlıya geçiş için önce Pages kaynağı ayarlanmalıdır:**

1. V13 restorasyon dalındaki GitHub Actions doğrulama çalışmasının başarılı olduğunu kontrol edin.
2. GitHub → Settings → Pages → Build and deployment → Source: **GitHub Actions**. Mevcut custom domain `altancore.com` ve HTTPS ayarları aynen kalmalı; DNS değiştirilmemeli. Dal tabanlı mevcut kaynakta V13 birleştirildiğinde site kökü yanlış olacağından bu geçiş önceden doğrulanmalıdır.
3. PR onayından sonra main dalına birleştirin. `.github/workflows/altancore-pages.yml` otomatik olarak tam doğrulama ve Chromium testleri yapar; yalnızca `public/` içeriğini paketler ve Pages'e yayımlar. Başarısız testler yayını engeller.
4. Deployment başarılı olunca `npm run verify:live -- https://altancore.com/` ve canlı tarayıcı kontrolüyle yeni sürümü onaylayın.
5. Github Pages `_headers` dosyasındaki Cloudflare HTTP başlıklarını uygulamaz. Cloudflare DNS/proxy kullanılıyorsa gereken güvenlik ve X-Robots-Tag başlıkları Cloudflare panelinden ayrıca doğrulanmalıdır. Mevcut D1 sayaç Worker'ı hâlâ ayrı olarak güncellenmelidir.

Resmî GitHub Pages belgeleri: https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

## Cloudflare Workers veya Pages'e alternatif geçiş (yalnızca istenirse)

Önce Cloudflare hesabınızda altancore.com alan adına bağlı gerçek projenin adını ve ürün türünü (Workers veya Pages) doğrulayın. Mevcut domain/DNS kayıtlarını değiştirmeyin. Önceki çalışan dağıtımı geri dönüş için not edin.

**Workers (önerilen, mevcut Workers projesi varsa):**
- Workers & Pages → mevcut site Worker'ı → Settings / Builds → Git repository: `nagodre01/altancore`.
- Dikkat: `wrangler.jsonc` içindeki **name** varsayılan öneri `altancore`; paneldeki gerçek mevcut Worker adından farklıysa sadece name'i güncelleyin. Bu ayar kullanıcı tarafından doğrulanmadan production deploy yapılmamalıdır.
- Root directory: depo kökü. Build ortamında Node 24 kullanın (gerekirse NODE_VERSION=24). Build command: `npm run build`. Deploy command: `npx wrangler@4 deploy`.
- Production branch: mevcut production dalı (genellikle main). Preview builds: açık. Yeni restore dalını preview olarak kontrol edin.
- Domain zaten doğru Worker'a bağlı ise aynen kalsın. Ek DNS veya custom-domain kaydı oluşturmayın.
- GitHub doğrulama işini zorunlu PR kontrolü olarak ayarlayabilirsiniz; üretim birleştirmesi yalnızca kontroller geçtikten sonra.

**Pages ise:**
- Var olan Pages projesinin Git bağlantısını koruyun/doğrulayın.
- Build command: `npm run build`; Build output directory: **public**; Root: depo kökü; Node: 24.
- Worker yapılandırması bu seçenekte kullanılmaz. Önizleme dalını test edin.
- Var olan proje Direct Upload ise Git bağlantısına dönüştürme seçeneğini panelden kontrol edin; yoksa yeni önizleme projesi oluşturup doğrulama sonrası kontrollü geçiş gerekecektir. Domaini taşımadan önce eski yayın yedeği ve açık onay alın.

Cloudflare resmi belgeleri:
- https://developers.cloudflare.com/workers/ci-cd/builds/configuration/
- https://developers.cloudflare.com/workers/static-assets/
- https://developers.cloudflare.com/pages/get-started/git-integration/

## Sayaç: eski toplamı koruyarak düzeltme

Önceki V9/V12 sayaç kodu CORS Origin değerini yalnızca eski workers.dev adresine sabitliyordu.
V13 için **var olan ziyaretci-sayaci Worker'ının** kodunu `ops/counter-worker.js` ile değiştirin. Mevcut D1 veritabanı (`belgeler-ziyaret`) ve `DB` binding'i aynen korunmalı. Yeni D1 oluşturmayın, tabloyu silmeyin, toplamı sıfırlamayın.
`ops/counter-schema.sql` yalnızca eksik şema varsa kullanılmalıdır; mevcut değerleri değiştirmez. Kod, altancore.com ve www alt alan adını ve önceki Worker adresini güvenli allowlist ile destekler. Önizleme ve yerel testler sayımı artırmaz.

## Kontroller ve sonrası

- `npm start` → http://127.0.0.1:4173/ (yerel).
- `npm run build` → manifest, veri bağlantıları, JS sentaks, çalışma zamanı/fail-soft, D1 sayım ve HTTP dosya testleri.
- Gerçek tarayıcı testi: `npm install --no-save --ignore-scripts playwright@1.62.1`, `npx playwright install chromium`, `npm run test:browser`. GitHub Action da aynı testi yürütür.
- Yayın sonrası: `npm run verify:live -- https://altancore.com/`. 362 sunulan dosyayı SHA-256 ile karşılaştırır, eksik dosyada 404 ve temel MIME tiplerini denetler. Bir kez yaklaşık 147 MB indirme yapar. `_headers` Cloudflare yapılandırma dosyasıdır, ziyaretçiye servis edilmemelidir.
- AltanAI bağlantısı: `/altanai/`. Hizmet yayınlandığında bu adresin içindeki sayfa veya yönlendirme güncellenebilir. Başka bir proje/online AI hizmeti şimdilik kurulmamıştır.

## Geri dönüş ve sonraki sürümler

Üretim dalına V13 birleştirilmeden önce önizlemeyi ve sayaç toplamını doğrulayın. Hata varsa önizleme dalına düzeltme commit'i gönderin.
Üretimde hata görülürse Cloudflare Deployments / Versions ekranında önceki doğrulanmış dağıtıma geri dönün; DNS'i silmeyin. GitHub'da V13 merge commit'ini normal revert commit'iyle geri alın; force push kullanmayın.
Sonraki sürümde değişiklikler GitHub Desktop ile tek commit, PR ve doğrulama üzerinden gönderilir. Meşru içerik değişikliğinde `npm run manifest` ile yeni sürüm manifestini bilinçli olarak üretin (V12 kaynak kilidi yalnızca yeni, gözden geçirilmiş kaynak sürümü oluşturulduğunda değiştirilmelidir).

## Yayın ilkesi ve sınırlamalar

V13 veri, PDF ve video kaynaklarını önceki karartılmış V12 paketinden byte seviyesinde korur; yeni kişisel veri veya iddia eklenmemiştir. Belge metin katmanlarında temel desen taraması tam kapsamlı OCR/karartma kontrolü değildir. Hassas yeni dosyalar eklenmeden önce görülür katman ve metin katmanı ayrıca incelenmelidir.
Bu pakette şifre, API tokeni veya hesap anahtarı yoktur. Hesap bağlantısı kurulmadan gerçek Cloudflare yayını, GitHub commit'i ve gerçek sayaç toplamı doğrulanmış sayılmaz.
