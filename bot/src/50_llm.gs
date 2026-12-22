// OpenAI istemcisi: Structured Outputs, paralel istek, geçici hatada yeniden deneme, yedek model.

function strictObject(fields) { return {type: 'object', properties: fields, required: Object.keys(fields), additionalProperties: false}; }
function enumOf(values) { return {type: 'string', enum: values}; }
function idEnum(count) { return {type: 'integer', enum: Array.from({length: count}, function(_, i) { return i; })}; }

/** job: {name, model, effort, system, input, schema} */
function openAIRequest(job, model) {
  return {url: 'https://api.openai.com/v1/chat/completions', method: 'post', contentType: 'application/json', muteHttpExceptions: true, timeoutSeconds: 90,
    headers: {Authorization: 'Bearer ' + props().getProperty('OPENAI_KEY')},
    payload: JSON.stringify({model: model, reasoning_effort: job.effort || 'none', max_completion_tokens: CONFIG.API_MAX_TOKENS,
      messages: [{role: 'system', content: job.system}, {role: 'user', content: JSON.stringify(job.input)}],
      response_format: {type: 'json_schema', json_schema: {name: job.name, strict: true, schema: job.schema}}})};
}
/** Yanıtı çözer. Başarı: {data}. Hata: {error, wait, permanent, fatal}. */
function readOpenAI(resp) {
  const code = resp.getResponseCode();
  if (code === 200) {
    let result;
    try { result = JSON.parse(resp.getContentText()); } catch (e) { return {error: 'yanıt JSON değil'}; }
    recordUsage(result);
    const choice = result.choices && result.choices[0];
    if (!choice || !choice.message || choice.message.refusal) return {error: 'yanıt reddedildi'};
    if (choice.finish_reason !== 'stop') return {error: 'yanıt yarım kaldı (' + choice.finish_reason + ')'};
    try { return {data: JSON.parse(choice.message.content)}; } catch (e) { return {error: 'içerik JSON değil'}; }
  }
  const info = openAIErrorInfo(resp);
  return {error: 'HTTP ' + code + (info.code ? ' [' + info.code + ']' : '') + '; ' + info.message, wait: retryAfterMs(resp), permanent: info.permanent,
    fatal: ['insufficient_quota', 'invalid_api_key', 'credit_balance_exhausted'].indexOf(info.code) >= 0 || code === 401};
}
/**
 * İşleri paralel çalıştırır. check(data, job) geçersiz yanıtta hata metni döndürür.
 * Dönüş: her iş için {data} ya da {error}. Kalıcı hesap hatasında istisna fırlatır.
 */
function runJobs(jobs, check) {
  if (!props().getProperty('OPENAI_KEY')) throw new Error('OPENAI_KEY ayarlı değil.');
  const results = jobs.map(function() { return null; });
  const models = jobs.map(function(j) { return j.model; });
  let pending = jobs.map(function(_, i) { return i; });
  for (let attempt = 0; attempt < CONFIG.API_ATTEMPTS && pending.length; attempt++) {
    const next = []; let wait = 0;
    for (let o = 0; o < pending.length; o += CONFIG.PARALLEL_CALLS) {
      assertTime(75000);
      const wave = pending.slice(o, o + CONFIG.PARALLEL_CALLS);
      const requests = wave.map(function(i) { return openAIRequest(jobs[i], models[i]); });
      let responses;
      try { responses = UrlFetchApp.fetchAll(requests); } catch (e) { responses = wave.map(function() { return null; }); }
      wave.forEach(function(i, k) {
        const r = responses[k] ? readOpenAI(responses[k]) : {error: 'bağlantı hatası'};
        if (r.fatal) throw new Error('OpenAI: ' + r.error);
        if (r.data) { const problem = check ? check(r.data, jobs[i]) : ''; if (problem) { r.error = problem; delete r.data; } }
        results[i] = r.data ? {data: r.data} : {error: r.error};
        const before = models[i];
        // Model kapanmışsa hemen, geçici hatada son denemede yedek modele geç.
        if (!r.data && (r.permanent || attempt === CONFIG.API_ATTEMPTS - 2)) models[i] = CONFIG.MODEL_FALLBACK[jobs[i].model] || models[i];
        if (r.data) return;
        Logger.log(jobs[i].name + ' denemesi ' + (attempt + 1) + ': ' + r.error);
        // Kalıcı hata ancak başka modele geçildiyse yeniden denenir.
        if (!r.permanent || models[i] !== before) { next.push(i); wait = Math.max(wait, r.wait || 0); }
      });
    }
    pending = next;
    if (pending.length && attempt < CONFIG.API_ATTEMPTS - 1) Utilities.sleep(Math.min(20000, Math.max(wait, 2500 * Math.pow(2, attempt))));
  }
  return results;
}
function runJob(job, check) {
  const r = runJobs([job], check)[0];
  if (!r.data) throw new Error(job.name + ' tamamlanamadı: ' + r.error);
  return r.data;
}
function recordUsage(result) {
  const u = result.usage || {}, m = String(result.model || '?').replace(/-\d{4}-\d{2}-\d{2}$/, '');
  const t = RUN_USAGE[m] || (RUN_USAGE[m] = {calls: 0, input: 0, output: 0});
  t.calls++; t.input += u.prompt_tokens || 0; t.output += u.completion_tokens || 0;
}
function retryAfterMs(resp) {
  const h = resp.getHeaders() || {}, k = Object.keys(h).find(function(x) { return x.toLowerCase() === 'retry-after'; });
  const v = k ? Number(h[k]) : 0;
  return isFinite(v) && v > 0 ? v * 1000 : 0;
}
function openAIErrorInfo(resp) {
  // Yalnız bilinen hata kodları aktarılır; ham mesaj (anahtar parçası içerebilir) günlüğe yazılmaz.
  const messages = {
    insufficient_quota: 'Bakiye veya kullanım kotasını kontrol edin.', credit_balance_exhausted: 'OpenAI API bakiyesi tükenmiş.',
    invalid_api_key: 'OPENAI_KEY geçerli değil veya yetkisiz.', model_not_found: 'Yapılandırılan modele erişilemiyor.',
    context_length_exceeded: 'İstek modelin bağlam sınırını aşıyor.', rate_limit_exceeded: 'Geçici istek sınırına ulaşıldı.',
    server_is_overloaded: 'Model geçici olarak yoğun.', unsupported_parameter: 'Model bu parametreyi desteklemiyor.'
  };
  let error = {};
  try { error = JSON.parse(resp.getContentText()).error || {}; } catch (e) { /* gövde JSON değil */ }
  const code = Object.prototype.hasOwnProperty.call(messages, error.code) ? error.code : error.type === 'insufficient_quota' ? 'insufficient_quota' : '';
  return {code: code, message: code ? messages[code] : 'İstek tamamlanmadı.', permanent: !!code && ['rate_limit_exceeded', 'server_is_overloaded'].indexOf(code) < 0};
}
