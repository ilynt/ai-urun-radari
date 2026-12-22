# AI Ürün Radarı

Yeni AI ürünlerini her iş günü akşamı Türkçe özetleyen ücretsiz bir e-posta bülteni. Bot 39 kaynağı tarar, rehberleri, söylentileri ve yatırım haberlerini eler, kalan gelişmeleri kaynağını okuyarak Türkçe yazar ve gönderir.

Site ve kayıt: [radar.ilyntlabs.com](https://radar.ilyntlabs.com)

| Klasör | İçerik |
|---|---|
| [`bot/`](bot) | Bülteni hazırlayıp gönderen Google Apps Script projesi ve testleri |
| [`web/`](web) | Kayıt formu ve bülten arşivi: Next.js 15, Tailwind, Vercel |
| [`docs/KURULUM.md`](docs/KURULUM.md) | Sıfırdan kurulum |
| [`docs/MIMARI.md`](docs/MIMARI.md) | Botun nasıl çalıştığı, modüller, sınırlar |

## Nasıl çalışır

```mermaid
flowchart LR
  A[39 kaynak] --> B[Tazelik ve tekrar süzgeci]
  B --> C[Sınıflandırma]
  C --> D[Aynı olayları birleştirme]
  D --> E[Puanlama ve seçim]
  E --> F[Türkçe yazım]
  F --> G[Kaynağa karşı doğrulama]
  G --> H[E-posta]
  G --> I[Site arşivi]
```

Sunucu ya da veritabanı yok. Bot ücretsiz bir Google hesabında çalışır; aboneler ve arşiv bir Google tablosunda durur.

## Geliştirme

Testler ağ, Google hesabı ya da model gerektirmez; Apps Script servisleri Node'da taklit edilir.

```
cd bot
pnpm install
pnpm test        # kaynak modüller
pnpm test:dist   # dist/ dosyalarını üretir ve aynı testleri onlara karşı koşar
```

Siteyi yerel botla birlikte denemek için önce `web/` içinde `npm install`, sonra `bot/` içinde `pnpm site-dev`. Site http://localhost:4310 adresinde açılır; gerçek tabloya ya da aboneye dokunmaz.

## Gizlilik

- Abone adresleri yalnız Google tablosunda durur; modele, siteye ya da günlüğe yazılmaz.
- Tablo kimliği, API anahtarı ve site anahtarı kodda değil, Script Properties ve ortam değişkenlerindedir.

## Lisans

[MIT](LICENSE)
