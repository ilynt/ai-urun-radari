# Bot mimarisi

Bot, `bot/src/*.gs` modüllerinden oluşur. `pnpm build` bunları Apps Script'e yapıştırılacak iki dosyada birleştirir: `bot/dist/Kod.gs` ve `bot/dist/KisiselTest.gs`. Apps Script'te bütün dosyalar aynı global alanı paylaşır; bu yüzden derleme, yinelenen adları hata sayar.

## Günlük akış

Tetikleyici her gün 18.00-19.00 arasında `runDailyIntelligence` işlevini çağırır. Hafta sonu gönderim yoktur.

1. **Toplama** (`10_sources`, `20_fetch`): RSS/Atom kaynakları ve Google News sorguları paralel çekilir. Son 96 saatin haberleri alınır.
2. **Bellek** (`30_memory`): 14 gün içinde görülmüş haberler elenir. Olay Defteri gönderilen gelişmeleri 45 gün saklar.
3. **Analiz** (`60_analyze`): model her haberi sınıflandırır ve olguları çıkarır: şirket, ürün, erişim durumu, yenilik düzeyi.
4. **Eşleme** (`65_match`): aynı gelişmeyi anlatan haberler birleşir, defterdekiler elenir. Açık durumlara kural, belirsizlere model karar verir.
5. **Puanlama ve seçim**: etki puanını model değil kod hesaplar. Bülten en çok 12 haber, şirket başına kural olarak en çok 3 haber içerir.
6. **Yazım** (`70_language`, `72_write`): model kaynak sayfayı okuyup Türkçe başlık, özet ve "neden önemli" yazar. Aynı terim sözlüğü hem yazımda hem denetimde kullanılır.
7. **Doğrulama** (`72_write`): ikinci bir model çağrısı metni kaynakla karşılaştırır. Kaynağa uymayan haber düzeltilir ya da çıkarılır.
8. **Rapor ve gönderim** (`80_report`, `85_render`, `90_deliver`): konu satırı ve özet yazılır, bülten tek tek gönderilir. Yarıda kesilen gönderim kaldığı yerden sürer; kimseye iki kez gitmez.
9. **Site** (`92_site`): bülten, mail hazırlanmadan hemen önce arşive yazılır ve siteye haber verilir. Böylece maildeki "Sitede oku" bağlantısı gönderim anında çalışır.

## Modüller

| Modül | Sorumluluk |
|---|---|
| `00_config` | Modeller, eşikler, sınırlar |
| `10_sources` | Kaynak listesi |
| `20_fetch` | İndirme, RSS/Atom ayrıştırma, güvenli URL |
| `30_memory`, `31_seed` | Görülen haberler, Olay Defteri ve başlangıç verisi |
| `50_llm` | OpenAI istemcisi: yapılandırılmış çıktı, yeniden deneme, yedek model |
| `60_analyze`, `65_match` | Sınıflandırma, puanlama, olay eşleme |
| `70_language`, `72_write` | Terim sözlüğü, dil denetimi, yazım, doğrulama |
| `80_report`, `85_render` | Günün özeti, HTML ve düz metin mail |
| `90_deliver` | Alıcı listesi, kota, kesintiye dayanıklı gönderim |
| `92_site` | Arşiv, siteden kayıt, listeden çıkma, duyuru kutusu |
| `95_ops`, `99_entry` | Kilit, tetikleyici, uyarı, kontrol işlevleri, giriş noktaları |

## Site ile bağlantı

Site, Apps Script web uygulamasını (`doPost`) yalnız kendi sunucusundan çağırır. İstekler ortak bir anahtarla doğrulanır; anahtar tarayıcıya ulaşmaz.

| `action` | Ne yapar |
|---|---|
| `list`, `issue` | Bülten arşivini okur |
| `signup` | "Site Kayıtları" sekmesine onay bekleyen satır ekler |
| `leave` | Kişiye özel kodla okuru listeden çıkarır |

Yeni bülten yazılınca bot sitenin `/api/yenile` ucunu çağırır. Çağrı ulaşmazsa site bir saat içinde kendisi yenilenir.

## Dayanıklılık

- Çalışma 5 dakikada kendini durdurur (Apps Script sınırı 6 dakika). Hata olursa 20 dakika arayla iki kez daha denenir, sonra sahibine mail gider.
- 5 gün üst üste alınamayan kaynak bildirilir.
- Yayımlanacak haber yoksa abonelere boş mail gitmez.
- Ücretsiz Gmail günde 100 alıcıya gönderir. Sınır aşılırsa bülten sığan kadarına gider ve sahibine haber verilir.
- Site ya da arşiv arızası gönderimi durdurmaz.
