// 22 Aralık 2026 deneme sayısı: canlı kaynaklardan üretilmiş gerçek içerik. Arşiv boşken veya bağlı değilken ana sayfada gösterilir.
import type { Bulten } from "./radar";

export const denemeSayisi: Bulten = {
  "date": "2026-12-22",
  "subject": "Claude Opus 5.6 yayımlandı, Muse Network sunuldu",
  "summary": "Anthropic, Claude Opus 5.6 ve Claude Sonnet 5.6'yı yayımladı; Sonnet 5.6 ücretsiz planda varsayılan model oldu. Meta, Muse Network'ü kullanıma sundu; Muse ajanları takvim, gezi ve takip işlerini aralarında mesajlaşarak birlikte yürütebiliyor. Proton, Proton Translate'i yayımladı; hizmet 75 dili web'de ücretsiz ve hesapsız çeviriyor.",
  "trends": [
    "Meta Muse Network ve Google Workspace MCP ve CLI, AI ajanlarının başka kullanıcılar ve iş araçlarıyla mesajlaşıp yazma işlemleri yapmasını genişletti."
  ],
  "tip": "",
  "minutes": 4,
  "counts": {
    "sources": 39,
    "sourcesOk": 39,
    "candidates": 223,
    "productNews": 109,
    "events": 37,
    "published": 12
  },
  "items": [
    {
      "title": "Anthropic, Claude Opus 5.6 ve Sonnet 5.6'yı yayımladı",
      "summary": "Opus 5.6, Opus 5.5'e göre özellikle karmaşık kodlama ve 3D tasarımda ilerliyor; Sonnet 5.6 ise claude.ai'deki ücretsiz planın yeni varsayılan modeli oldu ve iki model de önceki sürümlerle aynı fiyatla sunuluyor. Modeller GitHub Copilot ve AWS'de de kullanılabiliyor.",
      "why": "Ücretsiz planda Claude kullanan ekipler, model seçmeden daha güncel Sonnet sürümüne geçiyor.",
      "topic": "model",
      "brief": false,
      "company": "Anthropic",
      "access": "ga",
      "score": 98,
      "link": "https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6",
      "source": "Anthropic +18 kaynak",
      "product": ""
    },
    {
      "title": "Meta, Muse ajanlarını birbirine bağlayan Muse Network'ü sundu",
      "summary": "Muse Network, kullanıcıların Muse ajanlarının takvim karşılaştırma, gezi planlama ve takip işlerini birlikte yürütmesini sağlıyor. Mesajlar kullanıcıların sanal makineleri arasında şifreli gidiyor; her giden mesajı ikinci bir model izinler açısından denetliyor.",
      "why": "Toplantı, gezi ya da aile planlarında karşılıklı mesaj trafiğini ajanlara bırakabilirsiniz.",
      "topic": "agent",
      "brief": false,
      "company": "Meta",
      "access": "ga",
      "score": 85,
      "link": "https://the-decoder.com/your-meta-muse-ai-agent-can-now-talk-directly-to-your-friends-agents-to-sort-out-plans/",
      "source": "The Decoder +9 kaynak",
      "product": ""
    },
    {
      "title": "Earendil, açık kaynak Pi Roam ajan tabanlı işletim sistemini yayımladı",
      "summary": "Pi Roam, birden çok kullanıcının AI ajanları oluşturup paylaşmasına ve çalıştırmasına odaklanıyor; uzun süre çalışan ajanlara uzaktan ve ortaklaşa erişim getiriyor. Earendil aynı gün 25 milyon dolarlık tohum yatırım da duyurdu.",
      "why": "Ekipte aynı ajanı uzaktan devralıp birlikte çalıştırmak, tek kişilik yerel kurulum sınırını kaldırıyor.",
      "topic": "agent",
      "brief": false,
      "company": "Earendil",
      "access": "ga",
      "score": 70,
      "link": "https://techcrunch.com/2026/12/21/earendil-releases-pi-roam-an-open-source-agentic-operating-system/",
      "source": "TechCrunch +1 kaynak",
      "product": ""
    },
    {
      "title": "Microsoft, GPT-Ada'yı Foundry'de özel önizlemeye açtı",
      "summary": "OpenAI'ın GPT-Ada modeli, Microsoft Foundry'de seçili müşteriler için özel önizlemeye geldi. Microsoft'a göre model, büyük kod tabanlarında çok ajanlı hata ayıklama ve etkileşimli 3D sahne kodu üretimi gibi daha zorlu işler için tasarlandı.",
      "why": "Foundry kullanıyorsanız, standart modellerin tıkandığı uzun soluklu problemlerde yeni bir seçenek çıktı.",
      "topic": "model",
      "brief": false,
      "company": "Microsoft",
      "access": "waitlist",
      "score": 78,
      "link": "https://azure.microsoft.com/en-us/blog/gpt-ada-joins-6-3-astra-in-microsoft-foundry-frontier-intelligence-for-the-worlds-hardest-problems-from-the-cloud-customers-trust/",
      "source": "Azure Blog +6 kaynak",
      "product": ""
    },
    {
      "title": "OpenAI, GPT-6.2 Cyber'ı siber güvenlik araştırmaları için tanıttı",
      "summary": "Model, açık araştırması ve ikili tersine mühendislik için Daybreak Red kapsamındaki seçili müşterilere erken erişimle açıldı. OpenAI'a göre ExploitBench Plus'ta %82,7'ye ulaştı; Gemini Titanium'dan beşte birinden az çıktı token'ıyla çalıştı. Amazon Bedrock'ta da kullanılabiliyor.",
      "why": "Kaynak kodu olmayan yazılımlarda açığı doğrulama ve yama önceliklendirme işi daha az elle yönlendirmeyle yürüyebilir.",
      "topic": "model",
      "brief": false,
      "company": "OpenAI",
      "access": "waitlist",
      "score": 78,
      "link": "https://openai.com/index/introducing-gpt-6-2-cyber",
      "source": "OpenAI +5 kaynak",
      "product": ""
    },
    {
      "title": "Anthropic, Claude'a 3D nesne tasarımı ve dışa aktarma ekledi",
      "summary": "Yeni artifact, fotoğraf, eskiz veya CAD dosyasından model oluşturup sohbet içinde düzenliyor; fizik simülasyonu ve gerilim testi de sunuyor. Beta sürüm Claude Pro, Max ve Ultra planlarında.",
      "why": "Basit fiziksel prototipler için ayrı bir CAD aracı öğrenmeden ilk taslağı çıkarabiliyorsunuz.",
      "topic": "app",
      "brief": false,
      "company": "Anthropic",
      "access": "preview",
      "score": 77,
      "link": "https://claude.com/resources/articles/claude-3d-builds",
      "source": "Claude Blog",
      "product": ""
    },
    {
      "title": "Proton, 75 dili destekleyen Proton Translate'i yayımladı",
      "summary": "Hizmet metin, görsel ve PDF, Word, PowerPoint, TXT ile Markdown belgelerini çeviriyor; içerikleri saklamadığını ve AI eğitimi için kullanmadığını söylüyor. Web'de ücretsiz ve hesapsız kullanımda sınır 2.000 karakter, ücretli Proton planlarında 10.000 karakter.",
      "why": "Özel sözleşme veya sağlık kaydı çevirirken veriyi saklamayan bir seçenek arıyorsanız ek bir hizmete geçebilirsiniz.",
      "topic": "app",
      "brief": false,
      "company": "Proton",
      "access": "ga",
      "score": 69,
      "link": "https://techcrunch.com/2026/12/21/proton-takes-on-google-translate-with-a-privacy-focused-translation-service/",
      "source": "TechCrunch",
      "product": ""
    },
    {
      "title": "Gemini Notebook, çizgi roman üretimi ve yeni sesli özetler ekledi",
      "summary": "Sesli özetler için sürükleyici beta formatında müzik, ses efektleri, birden fazla konuşmacı, dil ve aksan seçilebiliyor. Nano Banana 3 destekli çizgi roman oluşturma aracı web ve mobilde notları seçili kaynaklara dayalı görsel anlatılara çeviriyor; iki özellik de 18 yaş üstüne açık.",
      "why": "Yoğun notları yolda dinlemek ya da aynı kaynaktan görsel ders materyali çıkarmak için ayrı araçlara gitmeniz gerekmiyor.",
      "topic": "app",
      "brief": false,
      "company": "Google",
      "access": "preview",
      "score": 65,
      "link": "http://workspaceupdates.googleblog.com/2026/12/more-ways-to-learn-with-immersive-audio-Overviews-and-comics-in-Gemini-Notebook.html",
      "source": "Google Workspace Updates",
      "product": ""
    },
    {
      "title": "Google Workspace, üçüncü taraf AI ajanlarına Tasks ve Chat araçları ekledi",
      "summary": "Workspace MCP ve CLI artık Tasks'ta liste oluşturma, yeniden adlandırma ve görev taşıma; Chat'te tepki ekleme, sohbet açma ve üye yönetimi gibi işlemleri destekliyor. Workspace Studio da üçüncü taraf ajan onay geçmişini gösteriyor ve kaydedilmiş izinleri geri aldırıyor; bu izinler 90 gün sonra yine otomatik sona eriyor.",
      "why": "Kendi ajanınızı kuruyorsanız hangi komutların yazma yaptığı görünür hale geldiği için riskli işlemleri ayrı onaya bağlayabilirsiniz.",
      "topic": "developer",
      "brief": false,
      "company": "Google",
      "access": "ga",
      "score": 65,
      "link": "http://workspaceupdates.googleblog.com/2026/12/new-workspace-mcp-and-cli-updates-and-workspace-studio-approval-controls.html",
      "source": "Google Workspace Updates",
      "product": ""
    },
    {
      "title": "Google, ChatGPT Work için Looker eklentisini tanıttı",
      "summary": "Eklenti, Data agent'ı doğrudan Looker'ın anlam katmanına bağlıyor; doğal dilli sorular LookML ile derlenip mevcut satır düzeyi erişim kurallarıyla çalışıyor. Sonuçlar sohbet penceresinde etkileşimli grafiklere ve panolara dönüştürülebiliyor.",
      "why": "ChatGPT Work kullanıyorsanız ekipleriniz özel SQL yazmadan tutarlı metrik tanımlarıyla soru sorabilir.",
      "topic": "developer",
      "brief": false,
      "company": "Google",
      "access": "ga",
      "score": 65,
      "link": "https://cloud.google.com/blog/products/business-intelligence/looker-governed-metrics-for-the-data-agent-in-chatgpt-work/",
      "source": "Google Cloud AI",
      "product": ""
    },
    {
      "title": "Moonshot AI, 1 milyon bağlamlı Kimi K3.2 Flash'ı çıkardı",
      "summary": "",
      "why": "",
      "topic": "model",
      "brief": true,
      "company": "Moonshot AI",
      "access": "unknown",
      "score": 77,
      "link": "https://news.google.com/rss/articles/CBMimwFBVV95cUxOVmkxcHZ0VWtzYzF6RVFlYmxxMlpPcm1EMXdERDVkazREdk5MMXM5cUlxMXdpYmx1YzlHTXF0OGJXNnVjOWxnMmNLdnJyS09kS2J1bWFIOVdpZTBOalNyaE9DNXR5MUFpc3hGV0pVX2ZKelRVSG9KSGlzUGVNeU0yTDBaeUM5d3NEZXhia1ZfNUM4X0k4OU1BQnc1aw?oc=5",
      "source": "The Information +9 kaynak",
      "product": ""
    },
    {
      "title": "Mistral, Voxtral 3.1 ile çok dilli konuşma ve yazıya dökmeyi getirdi",
      "summary": "",
      "why": "",
      "topic": "model",
      "brief": true,
      "company": "Mistral",
      "access": "unknown",
      "score": 70,
      "link": "https://news.google.com/rss/articles/CBMigwFBVV95cUxPaVhTQUhYX3FrZmFSRkdqclJOVmJyRjYzM3E2SGtKSjdhSERILVA5ZEVCdG5xcGJUUGpKSnhrSzVRUEU5OUNmdE1qc0pHdzhzTC1QT1ZIQ0NIWEFOeHhPUWEwaFdfY0JFR2xob1BVTllsd0hHZURZY3h0S2xhZHM3OXc5cw?oc=5",
      "source": "Crypto Briefing +1 kaynak",
      "product": ""
    }
  ]
};
