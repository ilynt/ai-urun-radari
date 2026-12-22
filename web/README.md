# AI Ürün Radarı sitesi

`radar.ilyntlabs.com`: kayıt formu, günlük bülten arşivi ve tanıtım sayfaları. Next.js 15 (App Router) + Tailwind 3, Vercel.

```
npm install
npm run dev
npm run typecheck
npm run build
```

## Veri

Sitenin kendi veritabanı yok. Bülten arşivi ve kayıtlar, bülteni gönderen Apps Script projesinin Google tablosunda durur. Site yalnız sunucudan, `lib/radar.ts` üzerinden o projenin web uygulamasına bağlanır.

| Değişken | Açıklama |
|---|---|
| `RADAR_API_URL` | Apps Script web uygulamasının `/exec` adresi |
| `RADAR_SECRET` | Apps Script'teki `SITE_SECRET` ile aynı değer |

İkisi de yoksa site yine çalışır: ana sayfa örnek bülten gösterir, form Google Form'a yönlendirir.

- `POST /api/kayit`: kayıt formu. Kayıtlar tabloda onay bekler.
- `POST /api/cik`: bültendeki kişiye özel bağlantıyla listeden çıkma (`/cik?k=…`). Sayfayı açmak kimseyi çıkarmaz, düğmeye basmak gerekir.
- `POST /api/yenile`: bot yeni bülteni yazınca çağırır (`Authorization: Bearer <RADAR_SECRET>`), önbellek yenilenir.

## Yayına alma sırası

`next.config.ts` eski alan adlarını (`sinyra.bilalabic.com`, `sinyra-labs.vercel.app`) yeni adrese yönlendirir. Bu yüzden önce `radar.ilyntlabs.com` Vercel projesine eklenip doğrulanmalı, sonra bu sürüm yayımlanmalı.
