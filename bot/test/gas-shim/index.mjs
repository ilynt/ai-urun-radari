// Google Apps Script çalışma ortamının Node taklidi.
// Apps Script'e giden .gs dosyaları DEĞİŞTİRİLMEDEN tek bir vm bağlamına yüklenir;
// tüm .gs dosyaları Apps Script'teki gibi aynı global kapsamı paylaşır.
//
//   import { loadGas } from '../gas-shim/index.mjs';
//   const gas = loadGas(['apps-script/Kod.gs'], { fetch: (req) => ({ status: 200, body: '...' }) });
//   gas.ctx.impactLabel(80); gas.mail; gas.logs; gas.props; gas.fetches
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { createHash, randomUUID, createHmac } from 'node:crypto';
import { DOMParser } from '@xmldom/xmldom';

const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** Java SimpleDateFormat alt kümesi (Apps Script varsayılan yerel ayarı: İngilizce). */
export function formatDate(date, timeZone, pattern) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
    second: '2-digit', hourCycle: 'h23', weekday: 'long'
  }).formatToParts(date).map((p) => [p.type, p.value]));
  const tokens = {
    yyyy: parts.year, yy: parts.year.slice(2), MMMM: MONTHS_EN[Number(parts.month) - 1],
    MMM: MONTHS_EN[Number(parts.month) - 1].slice(0, 3), MM: parts.month, M: String(Number(parts.month)),
    dd: parts.day, d: String(Number(parts.day)), HH: parts.hour, H: String(Number(parts.hour)),
    mm: parts.minute, ss: parts.second, EEEE: parts.weekday, EEE: parts.weekday.slice(0, 3)
  };
  let out = '', i = 0;
  while (i < pattern.length) {
    if (pattern[i] === "'") { const j = pattern.indexOf("'", i + 1); out += pattern.slice(i + 1, j < 0 ? undefined : j); i = j < 0 ? pattern.length : j + 1; continue; }
    const tok = Object.keys(tokens).sort((a, b) => b.length - a.length).find((t) => pattern.startsWith(t, i));
    if (tok) { out += tokens[tok]; i += tok.length; } else { out += pattern[i++]; }
  }
  return out;
}

const toSignedBytes = (buf) => Array.from(buf, (b) => (b > 127 ? b - 256 : b));
const utf8Bytes = (s) => toSignedBytes(Buffer.from(String(s), 'utf8'));

function makeBlob(data, contentType, name) {
  const buf = Array.isArray(data) ? Buffer.from(data.map((b) => b & 255)) : Buffer.from(String(data ?? ''), 'utf8');
  return {
    getBytes: () => toSignedBytes(buf), getDataAsString: () => buf.toString('utf8'),
    getContentType: () => contentType || 'text/plain', getName: () => name || null,
    setName(n) { name = n; return this; }, _buffer: buf
  };
}

// ---- XmlService (xmldom üzerine ince sarmalayıcı) ----
function wrapElement(el) {
  if (!el) return null;
  const matches = (c, name, ns) => c.nodeType === 1 && (name == null || c.localName === name) &&
    (ns ? c.namespaceURI === ns.getURI() : !c.namespaceURI);
  const kids = () => Array.from(el.childNodes || []);
  const self = {
    getName: () => el.localName,
    getNamespace: () => ({ getURI: () => el.namespaceURI || '', getPrefix: () => el.prefix || '' }),
    getChild: (name, ns) => wrapElement(kids().find((c) => matches(c, name, ns))),
    getChildren: (name, ns) => kids().filter((c) => matches(c, name ?? null, ns)).map(wrapElement),
    getChildText: (name, ns) => { const c = self.getChild(name, ns); return c ? c.getText() : null; },
    getText: () => kids().filter((c) => c.nodeType === 3 || c.nodeType === 4).map((c) => c.data).join(''),
    getValue: () => el.textContent,
    getAttribute: (name, ns) => {
      const a = ns ? el.getAttributeNodeNS(ns.getURI(), name) : el.getAttributeNode(name);
      return a ? { getValue: () => a.value, getName: () => a.localName } : null;
    },
    _node: el
  };
  return self;
}
const XmlService = {
  parse(xml) {
    const errors = [];
    const doc = new DOMParser({ onError: (level, msg) => { if (level !== 'warning') errors.push(msg); } })
      .parseFromString(String(xml), 'text/xml');
    if (errors.length || !doc.documentElement) throw new Error('Exception: XML parse hatası: ' + (errors[0] || 'boş belge'));
    return { getRootElement: () => wrapElement(doc.documentElement) };
  },
  getNamespace(prefixOrUri, uri) { const u = uri ?? prefixOrUri; return { getURI: () => u, getPrefix: () => (uri ? prefixOrUri : '') }; }
};

/**
 * @param {string[]} files  .gs dosya yolları (sırayla yüklenir)
 * @param {object} [opts]
 * @param {(req:{url:string,method:string,headers:object,payload:any,muteHttpExceptions:boolean})=>({status?:number,body?:string,headers?:object}|undefined)} [opts.fetch]
 * @param {Record<string,string>} [opts.properties]  başlangıç Script Properties
 * @param {Record<string,Record<string,any[][]>>} [opts.sheets]  {spreadsheetId: {sekmeAdı: satırlar}}
 * @param {string|number|Date} [opts.now]  sabit saat (Date taklidi)
 * @param {string} [opts.timeZone]  Session.getScriptTimeZone() (varsayılan Europe/Istanbul)
 * @param {number} [opts.mailQuota]  MailApp.getRemainingDailyQuota() (varsayılan 100)
 * @param {boolean} [opts.lockAvailable]  LockService.tryLock sonucu (varsayılan true)
 * @param {boolean} [opts.enforceQuotas]  Properties boyut sınırlarını uygula (varsayılan true)
 */
export function loadGas(files, opts = {}) {
  const logs = [], mail = [], fetches = [], sleeps = [], triggers = [], driveFiles = [];
  const props = new Map(Object.entries(opts.properties || {}));
  const enforce = opts.enforceQuotas !== false;
  const timeZone = opts.timeZone || 'Europe/Istanbul';
  let mailQuota = opts.mailQuota ?? 100;

  // Apps Script sınırı aşan yazımı hiç uygulamaz: önce aday durum doğrulanır, sonra yazılır.
  const commit = (next) => {
    if (enforce) {
      let total = 0;
      for (const [k, v] of next) {
        if (Buffer.byteLength(v) > 9 * 1024) throw new Error(`Exception: Argument too large: value (${k})`);
        total += Buffer.byteLength(k) + Buffer.byteLength(v);
      }
      if (total > 500 * 1024) throw new Error('Exception: You have exceeded the property storage quota.');
    }
    props.clear();
    for (const [k, v] of next) props.set(k, v);
  };
  const scriptProps = {
    getProperty: (k) => (props.has(k) ? props.get(k) : null),
    setProperty(k, v) { const n = new Map(props); n.set(String(k), String(v)); commit(n); return scriptProps; },
    setProperties(obj, deleteAllOthers) {
      const n = deleteAllOthers ? new Map() : new Map(props);
      for (const [k, v] of Object.entries(obj)) n.set(k, String(v));
      commit(n); return scriptProps;
    },
    getProperties: () => Object.fromEntries(props),
    getKeys: () => [...props.keys()],
    deleteProperty(k) { props.delete(k); return scriptProps; },
    deleteAllProperties() { props.clear(); return scriptProps; }
  };

  const httpResponse = (r, req) => {
    const status = r?.status ?? 200, body = r?.body ?? '', headers = r?.headers || {};
    if (status >= 400 && !req.muteHttpExceptions)
      throw new Error(`Exception: Request failed for ${req.url} returned code ${status}. Truncated server response: ${String(body).slice(0, 100)}`);
    return { getResponseCode: () => status, getContentText: () => String(body), getHeaders: () => headers,
      getAllHeaders: () => headers, getBlob: () => makeBlob(body) };
  };
  const toReq = (url, params = {}) => ({ url, method: (params.method || 'get').toLowerCase(), headers: params.headers || {},
      payload: params.payload, contentType: params.contentType, muteHttpExceptions: !!params.muteHttpExceptions });
  const doFetch = (url, params = {}) => {
    const req = toReq(url, params);
    fetches.push(req);
    if (!opts.fetch) throw new Error(`Exception: Ağ erişimi yok (taklitte fetch tanımlı değil): ${url}`);
    const r = opts.fetch(req);
    if (r instanceof Error) throw r;
    return httpResponse(r, req);
  };

  const styled = {}; // sekme adı → yapılan biçim çağrıları
  const CELL_STYLE = ['setFontFamily', 'setFontSize', 'setFontColor', 'setVerticalAlignment', 'setHorizontalAlignment', 'setWrapStrategy', 'setBackground', 'setFontWeight', 'setNumberFormat', 'setDataValidation'];
  const chain = (names, log, extra = {}) => { const o = { ...extra }; for (const n of names) o[n] = (...a) => { log?.push([n, ...a]); return o; }; return o; };

  const sheetFor = (id) => {
    const book = opts.sheets?.[id];
    if (!book) throw new Error(`Exception: Unexpected error while getting the method or property openById on object SpreadsheetApp. (${id})`);
    return {
      getId: () => id,
      insertSheet: (name) => { if (book[name]) throw new Error('Exception: sheet exists'); book[name] = [['']]; return sheetFor(id).getSheetByName(name); },
      getSheetByName: (name) => {
        if (!book[name]) return null;
        const rows = book[name], log = (styled[name] ||= []);
        return {
          getName: () => name,
          getDataRange: () => ({ getValues: () => rows.map((r) => [...r]) }),
          getLastRow: () => rows.length,
          appendRow(r) {
            if (r.some((v) => String(v).length > 50000)) throw new Error('Exception: Your input contains more than the maximum of 50000 characters in a single cell.');
            if (rows.length === 1 && rows[0].every((v) => v === '')) rows.length = 0;
            rows.push(r.map((v) => (typeof v === 'string' && v.startsWith("'") ? v.slice(1) : v))); return this;
          },
          getMaxRows: () => 1000, getFrozenRows: () => log.filter((x) => x[0] === 'setFrozenRows').at(-1)?.[1] || 0, getBandings: () => log.filter((x) => x[0] === 'applyRowBanding'),
          ...chain(['setColumnWidth', 'setRowHeight', 'setConditionalFormatRules', 'setTabColor', 'setFrozenRows'], log),
          getRange: (row, col, nr = 1, nc = 1) => ({ ...chain(CELL_STYLE, log), applyRowBanding(...a) { log.push(['applyRowBanding', ...a]); return chain(['setFirstRowColor', 'setSecondRowColor'], log); }, setValues(vals) { for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) (rows[row - 1 + i] ||= [])[col - 1 + j] = vals[i][j]; return this; } })
        };
      }
    };
  };

  // Sabit saat: bağlam içindeki Date'i taklit et.
  const RealDate = Date;
  const clock = typeof opts.now === 'function' ? opts.now : null;
  const fixed = clock ? clock() : opts.now != null ? new RealDate(opts.now).getTime() : null;
  const FakeDate = fixed == null ? RealDate : class extends RealDate {
    constructor(...a) { super(...(a.length ? a : [clock ? clock() : fixed])); }
    static now() { return clock ? clock() : fixed; }
  };

  const ctx = {
    console,
    Date: FakeDate,
    Logger: { log: (...a) => { logs.push(a.map(String).join(' ')); return ctx.Logger; } },
    Session: { getScriptTimeZone: () => timeZone, getEffectiveUser: () => ({ getEmail: () => opts.effectiveUser || 'bot@example.com' }) },
    Utilities: {
      DigestAlgorithm: { MD5: 'md5', SHA_1: 'sha1', SHA_256: 'sha256', SHA_512: 'sha512' },
      Charset: { UTF_8: 'utf8', US_ASCII: 'ascii' },
      computeDigest: (alg, value, charset) => toSignedBytes(createHash(alg).update(
        Array.isArray(value) ? Buffer.from(value.map((b) => b & 255)) : Buffer.from(String(value), charset || 'utf8')).digest()),
      formatDate: (d, tz, pattern) => formatDate(new RealDate(d.getTime()), tz, pattern),
      newBlob: (data, contentType, name) => makeBlob(data, contentType, name),
      getUuid: () => randomUUID(),
      sleep: (ms) => { sleeps.push(ms); },
      base64EncodeWebSafe: (v) => Buffer.from(v.map((b) => b & 255)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_'),
      computeHmacSha256Signature: (value, key) => toSignedBytes(createHmac('sha256', key).update(value, 'utf8').digest()),
      base64Encode: (v) => Buffer.from(Array.isArray(v) ? v.map((b) => b & 255) : String(v)).toString('base64'),
      base64Decode: (s) => toSignedBytes(Buffer.from(s, 'base64')),
      newBlobFromBytes: (b) => makeBlob(b)
    },
    PropertiesService: { getScriptProperties: () => scriptProps, getUserProperties: () => scriptProps, getDocumentProperties: () => null },
    LockService: {
      getScriptLock: () => {
        let held = false;
        return { tryLock: () => (held = opts.lockAvailable !== false), waitLock: () => { held = true; },
          releaseLock: () => { held = false; }, hasLock: () => held };
      },
      getUserLock: () => ({ tryLock: () => opts.userLockAvailable !== false, releaseLock: () => {} })
    },
    UrlFetchApp: {
      fetch: (url, params) => doFetch(url, params),
      fetchAll: (requests) => opts.fetchAll ? opts.fetchAll(requests.map((r) => { const q = toReq(r.url, r); fetches.push(q); return q; })).map((x, i) => { if (x instanceof Error) throw x; return httpResponse(x, requests[i]); }) : requests.map((r) => (typeof r === 'string' ? doFetch(r) : doFetch(r.url, r)))
    },
    XmlService,
    MailApp: {
      sendEmail: (...a) => {
        const msg = typeof a[0] === 'object' ? { ...a[0] } : { to: a[0], subject: a[1], body: a[2], ...(a[3] || {}) };
        if (!msg.to || !String(msg.to).includes('@')) throw new Error('Exception: Invalid argument: recipient');
        if (mailQuota <= 0) throw new Error('Exception: Service invoked too many times for one day: email.');
        mailQuota--; mail.push(msg);
      },
      getRemainingDailyQuota: () => mailQuota
    },
    SpreadsheetApp: { openById: (id) => sheetFor(id), flush: () => {}, WrapStrategy: { WRAP: 'WRAP' }, BandingTheme: { LIGHT_GREY: 'LIGHT_GREY' },
      newDataValidation: () => chain(['requireValueInList', 'setAllowInvalid'], null, { build: () => 'kural' }),
      newConditionalFormatRule: () => chain(['whenTextEqualTo', 'setBackground', 'setFontColor', 'setRanges'], null, { build: () => 'kural' }) },
    ContentService: { MimeType: { JSON: 'application/json' }, createTextOutput: (t) => ({ setMimeType(m) { this.mime = m; return this; }, getContent: () => t }) },
    DriveApp: { createFile: (blob) => { driveFiles.push(blob); return { getId: () => 'drive-file-' + driveFiles.length }; } },
    ScriptApp: {
      getProjectTriggers: () => triggers.slice(),
      deleteTrigger: (t) => { const i = triggers.indexOf(t); if (i >= 0) triggers.splice(i, 1); },
      newTrigger: (fn) => {
        const spec = { fn };
        const b = { timeBased: () => b, atHour: (h) => ((spec.hour = h), b), everyDays: (n) => ((spec.everyDays = n), b),
          inTimezone: (tz) => ((spec.tz = tz), b), nearMinute: (m) => ((spec.minute = m), b), after: (ms) => ((spec.after = ms), b),
          create: () => { const t = { getHandlerFunction: () => fn, spec }; triggers.push(t); return t; } };
        return b;
      }
    }
  };
  vm.createContext(ctx);
  for (const f of files) vm.runInContext(readFileSync(f, 'utf8'), ctx, { filename: f });

  return {
    ctx, logs, mail, fetches, sleeps, triggers, driveFiles,
    props: { get: (k) => (props.has(k) ? props.get(k) : null), all: () => Object.fromEntries(props), map: props },
    /** Bağlam içinde ifade çalıştır (top-level const/let'e erişim için, ör. 'CONFIG'). */
    eval: (code) => vm.runInContext(code, ctx),
    get mailQuota() { return mailQuota; }
  };
}

/** vm bağlamından dönen nesneler farklı realm prototipine sahiptir; deepStrictEqual öncesi düz nesneye çevir. */
export const plain = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));

// ---- Yardımcılar: sahte HTTP yanıtları ----
/** URL desenine göre yanıt veren yönlendirici. routes: [[RegExp|string, (req)=>resp]] */
export function router(routes, fallback = (req) => ({ status: 404, body: 'not mocked: ' + req.url })) {
  return (req) => {
    for (const [pat, h] of routes) {
      if (typeof pat === 'string' ? req.url.includes(pat) : pat.test(req.url)) return typeof h === 'function' ? h(req) : h;
    }
    return fallback(req);
  };
}

/** OpenAI Chat Completions benzeri yanıt üretir. content: string veya nesne (JSON'a çevrilir). */
export function openAIResponse(content, extra = {}) {
  return { status: 200, body: JSON.stringify({
    id: 'chatcmpl-test', object: 'chat.completion', model: extra.model || 'test-model',
    choices: [{ index: 0, finish_reason: extra.finish_reason || 'stop',
      message: { role: 'assistant', content: typeof content === 'string' ? content : JSON.stringify(content), refusal: null } }],
    usage: extra.usage || { prompt_tokens: 100, completion_tokens: 50, total_tokens: 150 }
  }) };
}

export function rssXml(items, { title = 'Test Feed' } = {}) {
  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${esc(title)}</title>` +
    items.map((i) => `<item><title>${esc(i.title)}</title><link>${esc(i.link)}</link>` +
      `<description>${esc(i.description || '')}</description>` +
      (i.pubDate ? `<pubDate>${new Date(i.pubDate).toUTCString()}</pubDate>` : '') +
      (i.categories || []).map((c) => `<category>${esc(c)}</category>`).join('') + '</item>').join('') +
    '</channel></rss>';
}

export function atomXml(entries, { title = 'Test Atom' } = {}) {
  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return `<?xml version="1.0" encoding="UTF-8"?><feed xmlns="http://www.w3.org/2005/Atom"><title>${esc(title)}</title>` +
    entries.map((e) => `<entry><title>${esc(e.title)}</title><link rel="alternate" href="${esc(e.link)}"/>` +
      `<summary>${esc(e.summary || '')}</summary>` + (e.updated ? `<updated>${new Date(e.updated).toISOString()}</updated>` : '') +
      (e.published ? `<published>${new Date(e.published).toISOString()}</published>` : '') + '</entry>').join('') + '</feed>';
}
