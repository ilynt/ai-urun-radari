import { CONTACT_EMAIL, SOURCE_COUNT } from "./constants";

export const SSS = [
  { s: "Bülten ne zaman geliyor?", c: "AI Ürün Radarı pazartesiden cumaya, Türkiye saatiyle 18:00 ile 19:00 arasında. Hafta sonu gönderilmez. Bültene girecek bir gelişme çıkmazsa o gün e-posta göndermiyoruz." },
  { s: "Ücretli mi?", c: "Hayır. AI Ürün Radarı ücretsiz ve reklamsız." },
  { s: "Hangi kaynaklar taranıyor?", c: `OpenAI, Google, Anthropic, Meta, Microsoft, AWS, Mistral, xAI, NVIDIA ve Apple gibi şirketlerin duyuru sayfalarıyla TechCrunch, The Verge ve Ars Technica gibi yayınlar dahil ${SOURCE_COUNT} kaynak.` },
  { s: "AI Ürün Radarı'nı kim yayımlıyor?", c: "Ilynt Labs adına Bilal Abiç geliştirip yayımlıyor. Ilynt Labs'in eski adı Sinyra Labs." },
  { s: "Haberleri kim yazıyor?", c: "Haberleri yapay zekâ seçiyor, kaynağını okuyup Türkçe yazıyor ve yazdığını ikinci kez kaynakla karşılaştırıyor. Yine de hata olabilir; önemli bir karar vermeden önce haberin kaynağına bakın." },
  { s: "Kaydoldum, ilk bülten ne zaman gelir?", c: "Kayıtları elle onaylıyoruz. Onaydan sonraki ilk iş günü akşamı bülteni alırsınız. Gelmediyse spam klasörüne bakın, orada da yoksa bize yazın." },
  { s: "Etki puanı ne demek?", c: "Haberin ne kadar kişiyi ne ölçüde etkileyebileceğine dair 100 üzerinden bir tahmin. Haberleri sıralamak için kullanılıyor, kesin bir ölçü değil." },
  { s: "Listeden nasıl çıkarım?", c: `Bültenin altındaki "listeden çıkın" bağlantısını kullanın ya da ${CONTACT_EMAIL} adresine yazın.` },
];
