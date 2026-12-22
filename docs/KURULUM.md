# Kurulum

Gerekenler: bir Google hesabı, OpenAI API anahtarı ve site isteniyorsa bir Vercel hesabı.

## 1. Abone tablosu
Kayıtları bir Google Form ile toplayan bir Google tablosu açın. Bot, `Form Yanıtları 1` sekmesinde şu sütun sırasını bekler:

| A | B | C | D | E | F | G |
|---|---|---|---|---|---|---|
| Zaman damgası | E-posta | Ad | İlgi alanları | Nereden | Not | AKTİF Mİ? |

G sütunu formda yoktur, tabloya elle eklenir. Boş bırakılan kayıt `EVET` sayılır; birine göndermeyi durdurmak için o adresin bütün satırlarına `HAYIR` yazın. Google hesabınız İngilizceyse sekmenin adı `Form Responses 1` olur. Sekme adı ve form bağlantısı `Kod.gs` başındaki `CONFIG` içinde değiştirilir (`MAIL_LIST_SHEET_NAME`, `SIGNUP_FORM_URL`). Kalıcı olması için aynı değişikliği `bot/src/00_config.gs` dosyasında yapıp `bot/` klasöründe `pnpm build` çalıştırın.

## 2. Apps Script projesi
1. [script.google.com](https://script.google.com) üzerinde yeni proje açın.
2. [`bot/dist/Kod.gs`](../bot/dist/Kod.gs) ve [`bot/dist/KisiselTest.gs`](../bot/dist/KisiselTest.gs) içeriklerini aynı adlı iki dosyaya yapıştırın.
3. Proje Ayarları'nda "appsscript.json" dosyasını görünür yapın ve içeriğini [`bot/dist/appsscript.json`](../bot/dist/appsscript.json) ile değiştirin.
4. Proje Ayarları → Komut Dosyası Özellikleri:

| Özellik | Gerekli mi | Açıklama |
|---|---|---|
| `OPENAI_KEY` | Zorunlu | OpenAI API anahtarı |
| `MAIL_LIST_SHEET_ID` | Zorunlu | Tablo adresinde `/d/` ile `/edit` arasındaki bölüm |
| `CONTACT_EMAIL` | Önerilir | Maildeki iletişim ve yanıt adresi |
| `TEST_EMAIL` | Test için | Test maillerinin gideceği tek adres |
| `OWNER_EMAIL` | İsteğe bağlı | Hata uyarıları; yoksa `CONTACT_EMAIL` |
| `SITE_URL`, `SITE_SECRET` | İsteğe bağlı | Site bağlantısı (4. bölüm) |

`31_seed` bölümü bu bültenin geçmişini içerir. Kendi bülteninizi kuruyorsanız `LEDGER_SEED` listesini boşaltın; `92_site` içindeki `NOTICE` duyurusunu da kendinize göre değiştirin.

## 3. Deneme ve başlatma
`KisiselTest.gs` içindeki işlevleri sırayla çalıştırın. İlk üçü abonelere mail göndermez.

1. `radarTestKontrol`: ayarları denetler.
2. `radarTestOrnekMail`: örnek içerikle tasarım maili.
3. `radarTestGercekMail`: günün gerçek bülteni, yalnız `TEST_EMAIL` adresine.
4. `radarTetikleyiciKur`: günlük gönderimi başlatır.

## 4. Site
1. `radarSiteAnahtari` işlevini çalıştırın. `SITE_SECRET` özelliğini rastgele bir değerle oluşturur; değer günlüğe yazılmaz.
2. **Dağıt → Yeni dağıtım → Web uygulaması**: "Ben olarak yürüt", "Herkes erişebilir".
3. `web/` klasörünü Vercel'e bağlayın (Root Directory: `web`) ve iki ortam değişkeni ekleyin: `RADAR_API_URL` (dağıtımın `/exec` ile biten adresi, `/dev` değil), `RADAR_SECRET` (`SITE_SECRET` değeri). Değişkenler ancak yeniden yayımlayınca (Redeploy) geçerli olur.
4. Site açılınca `SITE_URL` özelliğini yol eklemeden yazın: `https://alanadiniz.com`. `radarTestKontrol` ile denetleyin. `web/lib/constants.ts` ve `web/next.config.ts` içindeki alan adlarını kendinize göre değiştirin.

Siteden gelen kayıtlar aynı tablodaki `Site Kayıtları` sekmesine `EVET` olarak eklenir ve sıradaki bülteni alır. Sekmenin görünümünü yenilemek için `radarTabloDuzenle` çalıştırın.

Kayıtlar onaysız başladığı için biri başkasının adresini yazabilir; her bültende tek tıkla çıkış bağlantısı vardır.

`Kod.gs` değiştiğinde web uygulaması eski sürümde kalır: **Dağıt → Dağıtımları yönet → Düzenle → Yeni sürüm**.
