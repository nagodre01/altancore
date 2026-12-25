# V13.0.0 test ve teslim raporu

**25 Aralık 2026**

| Kontrol | Sonuç |
|---|---|
| Orijinal V12 ZIP bütünlüğü | Başarılı |
| V12 kaynak kilidi | 348 dosyanın SHA-256 ve boyutu birebir korundu |
| V13 arşiv manifesti | 363 yayın dosyası; 362 HTTP ile sunulabilir dosya, 1 Cloudflare _headers ayarı |
| İçerik tutarlılığı | 6 kronoloji, 9 vaka, 22 belge kaydı, 59 belge bağlantısı, 7 kurum düğümü |
| Kaynaklar | 302 sayfa önizlemesi; tüm referans dosyaları mevcut |
| Senaryo: araştırma verisi eksik | Geçti (DOM benzeri VM testi, belge ağı ve paylaşım bağımsız kalır) |
| Senaryo: belge ağı verisi eksik | Geçti (araştırma ve paylaşım bağımsız kalır) |
| Normal JS başlatma | Geçti (DOM benzeri VM testi; bütün bölümlerin içerik üretimi doğrulandı) |
| Sayaç | Geçti (geçici SQLite veritabanı; önceki toplam + bir yeni token; tekrar sayılmıyor; iki yeni origin ve eski origin; yabancı origin reddedildi) |
| HTTP | Geçti (362 dosyanın her birinde SHA-256 ve boyut; JS/PDF/MP4 MIME; iki video Range 206; eksik 404; /altanai/) |
| Video medyası | ffprobe: 6:26 ve 13:23, H.264 video + AAC ses |
| PDF kaynakları | 20 PDF, 302 PDF sayfası; 73 sayfada çıkarılabilir metin; Türk kimlik no/IBAN doğrulama ve temel telefon deseni taramasında eşleşme bulunmadı |
| Gerçek masaüstü/mobil Chromium testi | Bu ortamda Chromium yürütülebilir dosyası bulunmadığı için çalıştırılamadı. CI ve yerel test komutu pakette hazır; gerçek test geçmeden üretime birleştirilmemeli |
| GitHub ve Cloudflare production | Hesap/depoya yazma bağlantısı henüz doğrulanmadı; canlı domain değiştirilmedi |
| Sayaç production | Mevcut Worker'ın kodu yeni allowlist ile henüz değiştirilmedi; gerçek sayaç toplamı doğrulanmadı |

**Not:** PDF metin deseni taraması tam karartma incelemesi/OCR yerine geçmez. V12'nin kamuya açık kaynakları değiştirilmeden kullanılmıştır. Test sırasında gerçek ziyaretçi veritabanı kullanılmamış ve gerçek sayaç artırılmamıştır.

## Kabul koşulu

Cloudflare önizleme, gerçek Chromium CI testi, canlı tüm-dosya doğrulama ve sayaç bağlantısı başarılı olmalıdır. Bu kontroller geçmeden V13'ün canlıda tamamlandığı ileri sürülmemelidir.
