// Kaynak listesi. type: official = üreticinin kendi kanalı, mirror = resmî sayfanın topluluk aynası,
// press = basın, aggregator = arama toplayıcısı. aiOnly:true → kaynak geneldir, yalnız AI ile ilgili kayıtlar alınır.
const FEEDS = [
  {name:'OpenAI', url:'https://openai.com/news/rss.xml', company:'OpenAI', type:'official'},
  {name:'Google AI Blog', url:'https://blog.google/technology/ai/rss/', company:'Google', type:'official'},
  {name:'Google DeepMind', url:'https://deepmind.google/blog/rss.xml', company:'Google', type:'official'},
  {name:'Google Research', url:'https://research.google/blog/rss/', company:'Google', type:'official'},
  {name:'Google Cloud AI', url:'https://cloudblog.withgoogle.com/products/ai-machine-learning/rss/', company:'Google', type:'official'},
  {name:'Google Workspace Updates', url:'https://workspaceupdates.googleblog.com/feeds/posts/default', company:'Google', type:'official', aiOnly:true},
  {name:'Anthropic', url:'https://raw.githubusercontent.com/Olshansk/rss-feeds/main/feeds/feed_anthropic_news.xml', company:'Anthropic', type:'mirror'},
  {name:'Claude Blog', url:'https://raw.githubusercontent.com/Olshansk/rss-feeds/main/feeds/feed_claude.xml', company:'Anthropic', type:'mirror'},
  {name:'Microsoft Source', url:'https://news.microsoft.com/source/feed/', company:'Microsoft', type:'official', aiOnly:true},
  {name:'Azure Blog', url:'https://azure.microsoft.com/en-us/blog/feed/', company:'Microsoft', type:'official', aiOnly:true},
  {name:'Microsoft Foundry', url:'https://devblogs.microsoft.com/foundry/feed/', company:'Microsoft', type:'official'},
  {name:'GitHub Changelog', url:'https://github.blog/changelog/feed/', company:'Microsoft', type:'official', aiOnly:true},
  {name:'Meta Newsroom', url:'https://about.fb.com/news/feed/', company:'Meta', type:'official', aiOnly:true},
  {name:'Meta AI', url:'https://raw.githubusercontent.com/Olshansk/rss-feeds/main/feeds/feed_meta_ai.xml', company:'Meta', type:'mirror'},
  {name:'AWS ML Blog', url:'https://aws.amazon.com/blogs/machine-learning/feed/', company:'AWS', type:'official'},
  {name:'AWS What\'s New', url:'https://aws.amazon.com/about-aws/whats-new/recent/feed/', company:'AWS', type:'official', aiOnly:true},
  {name:'Mistral AI', url:'https://mistral.ai/rss.xml', company:'Mistral', type:'official'},
  {name:'xAI', url:'https://raw.githubusercontent.com/Olshansk/rss-feeds/main/feeds/feed_xainews.xml', company:'xAI', type:'mirror'},
  {name:'Apple Newsroom', url:'https://www.apple.com/newsroom/rss-feed.rss', company:'Apple', type:'official', aiOnly:true},
  {name:'NVIDIA Blog', url:'https://blogs.nvidia.com/feed/', company:'NVIDIA', type:'official', aiOnly:true},
  {name:'NVIDIA Developer', url:'https://developer.nvidia.com/blog/feed/', company:'NVIDIA', type:'official'},
  {name:'Hugging Face', url:'https://huggingface.co/blog/feed.xml', company:null, type:'press'},
  {name:'Cohere', url:'https://raw.githubusercontent.com/Olshansk/rss-feeds/main/feeds/feed_cohere.xml', company:'Cohere', type:'mirror'},
  {name:'Perplexity', url:'https://raw.githubusercontent.com/Olshansk/rss-feeds/main/feeds/feed_perplexity_hub.xml', company:'Perplexity', type:'mirror'},
  {name:'Cursor', url:'https://raw.githubusercontent.com/Olshansk/rss-feeds/main/feeds/feed_cursor.xml', company:'Cursor', type:'mirror'},
  {name:'TechCrunch', url:'https://techcrunch.com/category/artificial-intelligence/feed/', company:null, type:'press'},
  {name:'The Verge', url:'https://www.theverge.com/rss/ai-artificial-intelligence/index.xml', company:null, type:'press'},
  {name:'Ars Technica', url:'https://arstechnica.com/ai/feed/', company:null, type:'press'},
  {name:'MIT Technology Review', url:'https://www.technologyreview.com/feed/', company:null, type:'press', aiOnly:true},
  {name:'The Decoder', url:'https://the-decoder.com/feed/', company:null, type:'press'}
];

// Google News: yalnız son 2 günün lansman haberleri. Resmî kaynakların kaçırdığını yakalar.
const NEWS_VERBS = '(launches OR releases OR introduces OR unveils OR "rolls out" OR "now available")';
const NEWS_QUERIES = [
  {q:'(OpenAI OR ChatGPT OR Codex)', company:'OpenAI'},
  {q:'(Anthropic OR Claude)', company:'Anthropic'},
  {q:'("Google Gemini" OR DeepMind OR "Gemini API" OR NotebookLM)', company:'Google'},
  {q:'("Microsoft Copilot" OR "Azure AI Foundry" OR "GitHub Copilot")', company:'Microsoft'},
  {q:'("Meta AI" OR Llama OR "Muse")', company:'Meta'},
  {q:'(xAI OR Grok)', company:'xAI'},
  {q:'("Mistral AI" OR DeepSeek OR Qwen OR Kimi)', company:null},
  {q:'("Apple Intelligence" OR "Siri AI")', company:'Apple'},
  {q:'(Perplexity OR Cursor OR "Hugging Face" OR Cohere)', company:null}
];

/** Tüm kaynakların tek listesi (RSS + Google News sorguları). */
function allSources() {
  return FEEDS.concat(NEWS_QUERIES.map(function(n) {
    return {name:'Google News: ' + n.q, company:n.company, type:'aggregator',
      url:'https://news.google.com/rss/search?q=' + encodeURIComponent(n.q + ' ' + NEWS_VERBS + ' when:2d') + '&hl=en-US&gl=US&ceid=US:en'};
  }));
}
const TRUSTED_RE = /^(?:reuters|bloomberg(?:\.com)?|cnbc|the verge|techcrunch|ars technica|venturebeat|wired|engadget|zdnet|cnet|axios|the information|9to5mac|9to5google|macrumors|android authority|android police|the register|siliconangle|infoq|mashable|pcmag|tom's hardware|blog\.google|about\.fb\.com|openai|anthropic|financial times|the new york times|the wall street journal|wsj|associated press|ap news|bbc|the guardian|fortune|forbes|marktechpost|geekwire|the next web|gizmodo|neowin|windows central|appleinsider)$/i;
const SOURCE_RANK = {official:4, mirror:3, press:2, aggregator:1};

// Genel kaynaklarda AI ilgisi aranır; tek başına "AI şirketi" olmak yetmez.
const AI_RE = /\b(?:ai|a\.i\.|artificial intelligence|genai|llms?|gpt|chatgpt|codex|gemini|gemma|notebooklm|claude|copilot|llama|muse|grok|mistral|qwen|deepseek|kimi|siri|apple intelligence|alexa\+?|bedrock|sagemaker|agentcore|agent(?:s|ic)?|inference|foundation models?|language models?|machine learning|neural|generative|transcription|text-to-speech|speech recognition|embeddings?|fine-tun\w+|mcp|nemotron|nim|amazon q(?: developer)?)\b/i;
function isAiRelated(n) { return AI_RE.test(n.title + ' ' + n.summary); }
