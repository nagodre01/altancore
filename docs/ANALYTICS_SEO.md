# AltanCore V13.1.1 — Analytics & SEO kurulum notu

## Hesap bağlantısı ve güvenli etkinleştirme

Bu sürüm, web akışı sahibi tarafından sağlanan GA4 ölçüm kimliği ile izinli analitiği etkinleştirir. Hesap sahibi doğru veri akışını ve gelişmiş ölçüm, Google Signals ve reklam kişiselleştirme ayarlarının kapalı olduğunu onaylamıştır. Gerçek zamanlı GA4 raporunda veri alımı ve Search Console mülk doğrulaması ayrıca tamamlanmalıdır. GTM kapsayıcısı eklenmemiştir; site yalnızca doğrudan, onaya bağlı GA4 etiketi kullanır.

### Analytics

1. https://analytics.google.com/ → Yönetici → Hesap/Mülk oluştur veya doğru mülkü seç → Veri akışları → Web → https://altancore.com/ → Ölçüm Kimliği (G-...).
2. Web akışında **Gelişmiş Ölçüm / Enhanced Measurement kapalı** olmalıdır: otomatik arama metni, çıkış bağlantısı, dosya adı ve geçmiş durumlarına bağlı page_view olayları toplanmamalıdır. Kod kontrollü olayları kendisi gönderir. Otomatik ölçümlerin kapalı olduğu Google yönetim panelinde ayrıca denetlenmelidir.
3. Google Signals, reklam kişiselleştirme, kullanıcı kimliği, reklam bağlantıları ve gerekli olmayan veri paylaşımı kapalı tutulmalıdır. Veri saklama süresi en kısa uygun seçenek olarak seçilmeli, veri akışı yalnızca bu site için kullanılmalıdır.
4. Veri sorumlusunun kimliği/başvuru yolu, işleme şartları, hukuki yükümlülükler, uygun yurt dışı veri aktarımı mekanizmaları ve gizlilik/çerez metni hesap sahibi tarafından doğrulanmadan analitik etkinleştirilmemelidir. Mevcut sayfa genel teknik bilgilendirmedir; kendiliğinden eksiksiz KVKK uyumluluğu sağlamaz.
5. Halka açık G-... ölçüm kimliği ve etkinleştirme durumu public/analytics-config.js dosyasında doğrulanır. Şifre, API secret, özel anahtar, hizmet hesabı veya OAuth tokeni asla depoya konmaz. Etkinleştirme sonrası manifest yeniden üretilir, testler ve GitHub Pages yayını başarılı olmalıdır.
6. Gerçek zamanlı raporda yalnızca kullanıcının izin verdiği örnek oturum doğrulanır. Google panelinden gelen veri olmadan gerçek ziyaretçi sayısı raporlanamaz. Reddedenler ve engelleyiciler nedeniyle sayımlar eksik olabilir.

### Search Console

- https://search.google.com/search-console/ → Mülk ekle → URL ön eki: https://altancore.com/
- HTML etiketi doğrulamasında Google'ın gösterdiği meta etiketi (google-site-verification) ya da HTML dosyası kullanılır. Alan adı mülkü seçilirse DNS TXT kaydı gerekir; bu paket DNS değiştirmez.
- Kimlik eklendikten sonra GitHub üzerinden yeniden yayımlanır ve Google Search Console üzerinden **Doğrula** seçilir.
- Site Haritaları → https://altancore.com/sitemap.xml; ana adres URL denetimi. Gerekirse indeksleme isteği.
- AltanAI geliştirme ve gizlilik sayfaları noindex olarak bırakılır. GitHub Pages özel X-Robots-Tag başlığı sağlayamadığından PDF/dosya seviyesinde indekslemeyi kesin engelleme vaadi yoktur.

## İstatistikler ve olay sözlüğü

Olaylar ancak analitik açık, geçerli kimlik tanımlı ve ziyaretçi izinli olduğunda gönderilir. Arama metni, belge kimliği, dosya URL'si, derin bağlantı parametresi, kişi bilgisi veya serbest metin gönderilmez. Kaynak/referrer bilinen platformların kök adresleriyle sınırlandırılır. Olay parametreleri sınırlı kategorilerdir.

| Olay | Anlam |
|---|---|
| page_view | Ana sayfa veya AltanAI sayfası görüntüleme |
| section_view | Site içi ana bölüm bağlantısına tıklama (section) |
| document_open | Belge açma kontrolüne tıklama; içerik veya kimlik gönderilmez |
| case_open | Vaka açma kontrolüne tıklama |
| pdf_open / pdf_download | PDF aç/indir bağlantısına tıklama; transfer başarısını ölçmez |
| archive_search | Aramada ilk giriş; sorgu metni gönderilmez |
| video_start / video_progress / video_complete | Oynatma başlatma; yaklaşık biriken oynatma süresi yüzdesi 25/50/75; oynatıcının sona ulaşması. Tam izleme garantisi değildir. |
| altanai_open | AltanAI bağlantısına tıklama |

Kampanya örneği:
https://altancore.com/?utm_source=x&utm_medium=social&utm_campaign=bc01_belgesel

YouTube için utm_source=youtube. İzin verilen sabit kampanya adları: bc01_belgesel, bc01, altancore, altanai. Yeni bir kampanya adı kullanılacaksa kodda bilinçli olarak izin listesine eklenir.

Google panelinde özel boyutlar tercih edilirse section, media ve percent olay parametreleri tanımlanır. Trafik, erişim kaynağı, oturumlar, cihaz, yaklaşık konum ve ilgili etkileşimler Google'ın yöneticiye açık raporlarında incelenebilir.

## Teknik güvenlik

Basic Consent Mode; onaydan önce Google etiketi yüklenmez. Ret ve geri alma, etiketi çalıştırmaz; yüklenmiş oturumda geri alma sayfayı yeniden yükleyerek sonraki ölçümü engeller. Consent tercihleri 180 gün saklanır. GPC/DNT açıkça etkinse analitik başlatılmaz. İzinler ve ölçüm kimliği olmadan önizleme veya testler Google'a veri göndermez. Testler sahte kimlik ve ağ taklidiyle gerçekleştirilir.

Google Analytics ve Search Console hizmetlerinin teknik özelliklerine dair resmi kaynaklar:
- https://developers.google.com/tag-platform/security/concepts/consent-mode
- https://developers.google.com/analytics/devguides/collection/ga4/reference/config
- https://developers.google.com/tag-platform/security/guides/csp
- https://support.google.com/webmasters/answer/9008080
