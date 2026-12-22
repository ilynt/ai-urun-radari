import type { Metadata } from "next";
import { Baslik } from "@/components/baslik";
import { KayitFormu } from "@/components/kayit-formu";
import { adresler } from "@/lib/bicim";
import { feedbackMail, LAB_NAME, LAB_URL, SOURCE_COUNT } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Nasıl çalışır",
  description: `AI Ürün Radarı ${SOURCE_COUNT} kaynağı nasıl tarıyor, haberleri nasıl seçiyor, Türkçe metni nasıl yazıp denetliyor?`,
  alternates: adresler("/nasil-calisir"),
};

const ADIMLAR = [
  { b: "Topla", m: `Her iş günü ${SOURCE_COUNT} kaynaktan son haberleri topluyoruz. Önceliğimiz OpenAI, Google, Anthropic, Meta ve Microsoft gibi şirketlerin kendi duyuruları; bunları TechCrunch, The Verge ve Ars Technica gibi yayınlarla tamamlıyoruz.` },
  { b: "Ele", m: "Her haberi okuyup sınıflandırıyoruz. Ürün, sürüm, özellik, fiyat ya da erişim değişikliği içermeyenler bu aşamada eleniyor." },
  { b: "Birleştir", m: "Aynı duyuruyu anlatan haberleri tek başlıkta topluyoruz. Son 45 günde gönderdiğimiz bir gelişmeyi yeniden göndermiyoruz." },
  { b: "Sırala", m: "Yeniliğine, kaç kişiyi etkilediğine ve kullanıma açık olup olmadığına bakarak her gelişmeye bir etki puanı veriyoruz. En çok 12 gelişme seçiyoruz." },
  { b: "Yaz ve denetle", m: "Haberi, kaynak sayfasını okuyarak Türkçe yazıyoruz. İkinci bir denetimde metin kaynakla karşılaştırılıyor; desteklenmeyen bilgi düzeltiliyor, doğrulanamayan haber çıkarılıyor." },
  { b: "Gönder", m: "Bülteni pazartesiden cumaya, Türkiye saatiyle 18:00 ile 19:00 arasında gönderiyor, aynı anda bu sitede yayımlıyoruz." },
];

export default function NasilCalisir() {
  const satir = "grid gap-x-10 gap-y-1.5 border-b border-cizgi py-6 sm:grid-cols-[15rem_1fr]";
  return (
    <>
      <Baslik giris="Her gün çok sayıda AI haberi çıkıyor ama çoğunda yeni bir ürün yok. AI Ürün Radarı gerçekten değişen şeyi bulmak için her iş günü altı adımdan geçiyor. Bu adımları yapay zekâ ile otomatik yürütüyoruz.">Yüzlerce haberden birkaç dakikalık bültene</Baslik>
      <div className="sayfa pb-16 pt-6 sm:pb-24">
        <ol>
          {ADIMLAR.map((a, i) => (
            <li key={a.b} className={satir}>
              <h2 className="text-2xl">
                {i + 1}. {a.b}
              </h2>
              <p className="max-w-metin">{a.m}</p>
            </li>
          ))}
        </ol>
        <section className={`${satir} mt-10 border-t-2 border-t-murekkep`}>
          <h2 className="text-2xl">Nerede yanılabilir?</h2>
          <p className="max-w-metin">
            Seçimi ve yazımı yapay zekâ yaptığı için hata tamamen sıfırlanmıyor. Her haberin kaynağını veriyoruz; önemli bir karar vermeden önce oraya bakın. Etki puanı da bir tahmin. Yanlış bir bilgi görürseniz{" "}
            <a href={feedbackMail} className="baglanti">
              bize yazın
            </a>
            .
          </p>
        </section>
        <section className={satir}>
          <h2 className="text-2xl">Kim yapıyor?</h2>
          <p className="max-w-metin">
            AI Ürün Radarı&apos;nı{" "}
            <a href={LAB_URL} className="baglanti">
              {LAB_NAME}
            </a>{" "}
            adına Bilal Abiç geliştiriyor. Ilynt Labs&apos;in eski adı Sinyra Labs.
          </p>
        </section>
        <section className="mt-14 rounded-lg bg-sis p-6 sm:p-9">
          <h2 className="mb-4 text-2xl">Her iş günü akşamı gelen kutunuzda olsun</h2>
          <KayitFormu satir />
        </section>
      </div>
    </>
  );
}
