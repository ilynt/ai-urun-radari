// AI Ürün Radarı v5 — elle çalıştırılacak kontrol ve test işlevleri.
// Hiçbiri abonelere mail göndermez; test mailleri yalnız Script Properties'teki TEST_EMAIL adresine gider.

/** 1) Ayarları denetler. Mail göndermez, hiçbir şey yazmaz. */
function radarTestKontrol() { return checkSystem(); }

/** 2) Örnek içerikle tasarım testi (model kullanmaz). */
function radarTestOrnekMail() { return sendTestEmailWithFakeData(); }

/** 3) Bugünün gerçek bültenini yalnız size gönderir (yaklaşık 2 dakika). */
function radarTestGercekMail() { return sendTestEmailWithLiveData(); }

/** 4) Her gün 18:00-19:00 arasında çalışan tetikleyiciyi kurar (varsa yeniler). */
function radarTetikleyiciKur() { return installDailyTrigger(); }

/** 5) Siteyi bağlarken: SITE_SECRET özelliğini oluşturur (varsa değiştirmez). */
function radarSiteAnahtari() { return setupSiteSecret(); }

/** 6) Abone tablosunu düzenler: boş durumlara EVET yazar, "Site Kayıtları" sekmesini biçimlendirir. Mail göndermez. */
function radarTabloDuzenle() { return tidySheetNow(); }
