'use strict';
/* =====================================================================
   IR Currency / ایران ارز
   ===================================================================== */
const CONFIG = {
  // Deploy worker.js to Cloudflare Workers and paste its URL here.
  WORKER_URL: 'https://ir-currency-proxy.kheradmanderfan12.workers.dev',
  REFRESH_MS: 30000
};
const DEFAULT_IDS = ['usd', 'eur', 'gbp', 'aed', 'usdt', 'btc', 'eth', 'sekee', 'sekeb', 'nim', 'rob', 'geram18'];
const TGJU_DIRECT = 'https://call5.tgju.org/ajax.json';

/* ---------------- catalog ---------------- */
const GOLD = [
  { id: 'sekeb', en: 'Bahar Azadi Coin', fa: 'سکه تمام بهار آزادی', sym: 'SEKEB', keys: ['sekeb'], v: 'coin' },
  { id: 'sekee', en: 'Emami Coin', fa: 'سکه امامی', sym: 'EMAMI', keys: ['sekee'], v: 'coin' },
  { id: 'nim', en: 'Half Coin', fa: 'نیم‌سکه', sym: 'NIM', keys: ['nim'], v: 'coin' },
  { id: 'rob', en: 'Quarter Coin', fa: 'ربع‌سکه', sym: 'ROB', keys: ['rob'], v: 'coin' },
  { id: 'gerami', en: 'Gerami Coin', fa: 'سکه گرمی', sym: 'GERAMI', keys: ['gerami'], v: 'coin' },
  { id: 'geram18', en: 'Gold 18K', fa: 'طلای ۱۸ عیار', sym: 'GERAM18', keys: ['geram18'], v: 'bar' },
  { id: 'geram24', en: 'Gold 24K', fa: 'طلای ۲۴ عیار', sym: 'GERAM24', keys: ['geram24'], v: 'bar' },
  { id: 'ons', en: 'Gold Ounce', fa: 'اونس طلا', sym: 'XAU', keys: ['ons'], v: 'bar', usdq: true },
  { id: 'silver', en: 'Silver (gram)', fa: 'نقره (گرم)', sym: 'XAG', keys: ['silver_999'], v: 'silver' }
];
// [id, flag, English, Persian, tgju key (optional)]
const FIAT = [
  ['usd', 'us', 'US Dollar', 'دلار آمریکا', 'price_dollar_rl'], ['eur', 'eu', 'Euro', 'یورو', 'price_eur'],
  ['gbp', 'gb', 'British Pound', 'پوند انگلیس', 'price_gbp'], ['aed', 'ae', 'UAE Dirham', 'درهم امارات', 'price_aed'],
  ['try', 'tr', 'Turkish Lira', 'لیر ترکیه', 'price_try'], ['cny', 'cn', 'Chinese Yuan', 'یوان چین', 'price_cny'],
  ['iqd', 'iq', 'Iraqi Dinar', 'دینار عراق'], ['afn', 'af', 'Afghan Afghani', 'افغانی افغانستان'],
  ['jpy', 'jp', 'Japanese Yen', 'ین ژاپن'], ['cad', 'ca', 'Canadian Dollar', 'دلار کانادا'],
  ['aud', 'au', 'Australian Dollar', 'دلار استرالیا'], ['chf', 'ch', 'Swiss Franc', 'فرانک سوئیس'],
  ['sek', 'se', 'Swedish Krona', 'کرون سوئد'], ['nok', 'no', 'Norwegian Krone', 'کرون نروژ'],
  ['dkk', 'dk', 'Danish Krone', 'کرون دانمارک'], ['inr', 'in', 'Indian Rupee', 'روپیه هند'],
  ['pkr', 'pk', 'Pakistani Rupee', 'روپیه پاکستان'], ['rub', 'ru', 'Russian Ruble', 'روبل روسیه'],
  ['sar', 'sa', 'Saudi Riyal', 'ریال عربستان'], ['kwd', 'kw', 'Kuwaiti Dinar', 'دینار کویت'],
  ['qar', 'qa', 'Qatari Riyal', 'ریال قطر'], ['omr', 'om', 'Omani Rial', 'ریال عمان'],
  ['bhd', 'bh', 'Bahraini Dinar', 'دینار بحرین'], ['amd', 'am', 'Armenian Dram', 'درام ارمنستان'],
  ['azn', 'az', 'Azerbaijani Manat', 'منات آذربایجان'], ['gel', 'ge', 'Georgian Lari', 'لاری گرجستان'],
  ['kzt', 'kz', 'Kazakh Tenge', 'تنگه قزاقستان'], ['myr', 'my', 'Malaysian Ringgit', 'رینگیت مالزی'],
  ['sgd', 'sg', 'Singapore Dollar', 'دلار سنگاپور'], ['thb', 'th', 'Thai Baht', 'بات تایلند'],
  ['hkd', 'hk', 'Hong Kong Dollar', 'دلار هنگ‌کنگ'], ['krw', 'kr', 'South Korean Won', 'وون کره جنوبی'],
  ['nzd', 'nz', 'New Zealand Dollar', 'دلار نیوزیلند'], ['egp', 'eg', 'Egyptian Pound', 'پوند مصر']
];
// [id, symbol, English, Persian, CoinGecko id, color, glyph]
const CRYPTO = [
  ['btc', 'BTC', 'Bitcoin', 'بیت‌کوین', 'bitcoin', '#f7931a', '₿'], ['eth', 'ETH', 'Ethereum', 'اتریوم', 'ethereum', '#627eea', 'Ξ'],
  ['usdt', 'USDT', 'Tether', 'تتر', 'tether', '#26a17b', '₮'], ['usdc', 'USDC', 'USD Coin', 'یو‌اس‌دی‌کوین', 'usd-coin', '#2775ca', '$'],
  ['bnb', 'BNB', 'BNB', 'بایننس کوین', 'binancecoin', '#d9a514', 'B'], ['sol', 'SOL', 'Solana', 'سولانا', 'solana', '#7c4dff', 'S'],
  ['xrp', 'XRP', 'XRP', 'ریپل', 'ripple', '#23292f', 'X'], ['ada', 'ADA', 'Cardano', 'کاردانو', 'cardano', '#0033ad', 'A'],
  ['trx', 'TRX', 'TRON', 'ترون', 'tron', '#e50914', 'T'], ['ton', 'TON', 'Toncoin', 'تون‌کوین', 'the-open-network', '#0098ea', 'T'],
  ['avax', 'AVAX', 'Avalanche', 'آوالانچ', 'avalanche-2', '#e84142', 'A'], ['dot', 'DOT', 'Polkadot', 'پولکادات', 'polkadot', '#e6007a', 'D'],
  ['ltc', 'LTC', 'Litecoin', 'لایت‌کوین', 'litecoin', '#345d9d', 'Ł'], ['link', 'LINK', 'Chainlink', 'چین‌لینک', 'chainlink', '#2a5ada', 'L'],
  ['doge', 'DOGE', 'Dogecoin', 'دوج‌کوین', 'dogecoin', '#c2a633', 'Ð'], ['shib', 'SHIB', 'Shiba Inu', 'شیبا', 'shiba-inu', '#e8590c', 'S'],
  ['pepe', 'PEPE', 'Pepe', 'پپه', 'pepe', '#3f8f3f', 'P'], ['bonk', 'BONK', 'Bonk', 'بونک', 'bonk', '#f39c12', 'B'],
  ['floki', 'FLOKI', 'Floki', 'فلوکی', 'floki', '#d98c1f', 'F'], ['wif', 'WIF', 'dogwifhat', 'داگ‌ویف‌هت', 'dogwifcoin', '#a1704b', 'W'],
  ['not', 'NOT', 'Notcoin', 'نات‌کوین', 'notcoin', '#222', 'N']
];
// ArzDigital slugs (arzdigital.com/coins/<slug>/)
const AZ = { btc: 'bitcoin', eth: 'ethereum', usdt: 'tether', usdc: 'usd-coin', bnb: 'bnb', sol: 'solana', xrp: 'xrp', ada: 'cardano', trx: 'tron', ton: 'toncoin', avax: 'avalanche', dot: 'polkadot-new', ltc: 'litecoin', link: 'chainlink', doge: 'dogecoin', shib: 'shiba-inu', pepe: 'pepe', wif: 'dogwifhat', bonk: 'bonk', floki: 'floki-inu', not: 'notcoin' };
const ASSETS = [];
GOLD.push({ id: 'mesghal', en: 'Mesghal Gold', fa: 'مثقال طلا', sym: 'MESGHAL', keys: ['mesghal'], v: 'bar' },
  { id: 'xpt', en: 'Platinum Ounce', fa: 'اونس پلاتین', sym: 'XPT', keys: [], v: 'silver', metal: 'XPT' },
  { id: 'xpd', en: 'Palladium Ounce', fa: 'اونس پالادیوم', sym: 'XPD', keys: [], v: 'silver', metal: 'XPD' });
// every other circulating ISO currency (names come from Intl)
const dn = l => new Intl.DisplayNames([l], { type: 'currency' }), dnEn = dn('en'), dnFa = dn('fa');
const MORE_FX = 'ALL ANG AOA ARS AWG BAM BBD BDT BGN BIF BMD BND BOB BRL BSD BTN BWP BYN BZD CDF CLP COP CRC CUP CVE CZK DJF DOP DZD ERN ETB FJD FKP GGP GHS GIP GMD GNF GTQ GYD HNL HTG HUF IDR ILS IMP ISK JEP JMD JOD KES KGS KHR KMF KYD LAK LBP LKR LRD LSL LYD MAD MDL MGA MKD MMK MNT MOP MRU MUR MVR MWK MXN MZN NAD NGN NIO NPR PAB PEN PGK PHP PLN PYG RON RSD RWF SBD SCR SDG SHP SLE SOS SRD SSP STN SYP SZL TJS TMT TND TOP TTD TWD TZS UAH UGX UYU UZS VES VND VUV WST XAF XCD XOF XPF YER ZAR ZMW'.split(' ');
const CC = { ANG: 'cw', XAF: 'cm', XCD: 'ag', XOF: 'sn', XPF: 'pf' };
MORE_FX.forEach(c => FIAT.push([c.toLowerCase(), CC[c] || c.slice(0, 2).toLowerCase(), dnEn.of(c), dnFa.of(c)]));
('BCH:بیت‌کوین کش,XLM:استلار,SUI:سویی,HBAR:هدرا,UNI:یونی‌سواپ,NEAR:نیر,APT:اپتوس,ICP:اینترنت کامپیوتر,ETC:اتریوم کلاسیک,POL:پالیگان,ARB:آربیتروم,OP:آپتیمیزم,ATOM:کازماس,FIL:فایل‌کوین,VET:وی‌چین,ALGO:الگوراند,AAVE:آوه,RENDER:رندر,INJ:اینجکتیو,TIA:سلستیا,SEI:سی,STX:استکس,IMX:ایمیوتبل,GRT:گراف,SAND:سندباکس,MANA:مانا,AXS:اکسی,THETA:تتا,XTZ:تزوس,EGLD:مالتیورس‌ایکس,FLOW:فلو,CHZ:چیلیز,CRV:کرو,LDO:لیدو,SKY:اسکای,SNX:سینتتیکس,COMP:کامپاند,ENJ:انجین,ZEC:زی‌کش,DASH:دش,NEO:نئو,IOTA:آیوتا,KAVA:کاوا,RUNE:تورچین,GALA:گالا,APE:ایپ‌کوین,DYDX:دی‌وای‌دی‌ایکس,ENS:ای‌ان‌اس,CAKE:پنکیک‌سواپ,1INCH:وان‌اینچ,FET:فچ,JUP:ژوپیتر,PYTH:پایث,WLD:ورلدکوین,ONDO:اوندو,ENA:اتنا,PENDLE:پندل,TAO:بیت‌تنسور,STRK:استارک‌نت,ZK:زی‌کی‌سینک,ETHFI:اترفای,JTO:جیتو,MINA:مینا,ROSE:اوسیس,ZIL:زیلیکا,BAT:بت,QTUM:کوانتوم,ONE:هارمونی,CELO:سلو,ANKR:انکر,LRC:لوپرینگ,YFI:یرن,SUSHI:سوشی,GMX:جی‌ام‌ایکس,AR:آرویو,KSM:کوساما,HNT:هلیوم,PENGU:پنگو,TRUMP:ترامپ,NEIRO:نیرو,TURBO:توربو,MEME:میم‌کوین,DOGS:داگز,HMSTR:همستر,CATI:کتیزن,PNUT:پینات,PAXG:پکس گلد').split(',').forEach((x, i) => { const [sym, fa] = x.split(':'); CRYPTO.push([sym.toLowerCase(), sym, sym, fa, '', `hsl(${i * 47 % 360} 55% 45%)`, sym[0]]); });
GOLD.forEach(g => ASSETS.push({ ...g, type: 'gold' }));
FIAT.forEach(([id, cc, en, fa, key]) => ASSETS.push({ id, type: 'fiat', cc, en, fa, sym: id.toUpperCase(), keys: key ? [key] : [] }));
CRYPTO.forEach(([id, sym, en, fa, gk, color, glyph]) => ASSETS.push({ id, type: 'crypto', sym, en, fa, gk, color, glyph, keys: id === 'usdt' ? ['crypto-tether-irr', 'tether'] : [] }));
const byId = Object.fromEntries(ASSETS.map(a => [a.id, a]));

/* ---------------- i18n ---------------- */
const T = {
  en: { off: 'Turn on the internet', offw: 'Offline', offn: 'You are offline. Turn on the internet to see rates.', title: 'IR Currency', now: 'moments ago', add: 'Add assets', conv: 'Converter', set: 'Settings', look: 'Appearance', light: 'Light', dark: 'Dark', layout: 'Layout', list: 'List', grid: 'Grid', lang: 'Language', search: 'Search', all: 'All', fiat: 'Currencies', crypto: 'Crypto', gold: 'Gold & coins', toman: 'Toman', amount: 'Amount', swap: 'Swap', hi: 'H', lo: 'L', r1D: '1D', r1W: '1W', r1M: '1M', r1Y: '1Y', hist: 'Not enough history yet. This chart fills in as you keep the app open.', loading: 'Loading…', err: 'Live rates are unavailable right now. Showing the last saved rates.', setup: 'Live rates need the proxy. Deploy worker.js and set WORKER_URL in app.js (see README).', empty: 'Nothing here yet. Tap + to add assets.', na: 'No price', close: 'Close', refresh: 'Refresh' },
  fa: { off: 'اینترنت را روشن کنید', offw: 'آفلاین', offn: 'اینترنت خاموش است. برای دیدن نرخ‌ها اینترنت را روشن کنید.', title: 'ایران ارز', now: 'لحظاتی پیش', add: 'افزودن دارایی', conv: 'مبدل', set: 'تنظیمات', look: 'ظاهر', light: 'روشن', dark: 'تاریک', layout: 'نمایش', list: 'لیست', grid: 'شبکه‌ای', lang: 'زبان', search: 'جستجو', all: 'همه', fiat: 'ارزها', crypto: 'رمزارزها', gold: 'طلا و سکه', toman: 'تومان', amount: 'مقدار', swap: 'جابه‌جایی', hi: 'بیشترین', lo: 'کمترین', r1D: 'روز', r1W: 'هفته', r1M: 'ماه', r1Y: 'سال', hist: 'سابقه کافی نیست. با باز نگه داشتن برنامه، این نمودار کامل می‌شود.', loading: 'در حال بارگذاری…', err: 'نرخ‌های زنده در دسترس نیست. آخرین نرخ ذخیره‌شده نمایش داده می‌شود.', setup: 'برای نرخ زنده به پراکسی نیاز است. فایل worker.js را دیپلوی و WORKER_URL را در app.js تنظیم کنید (راهنما در README).', empty: 'هنوز چیزی اضافه نشده. با + دارایی اضافه کنید.', na: 'بدون قیمت', close: 'بستن', refresh: 'بروزرسانی' }
};
const $ = (s, r = document) => r.querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const t = k => T[state.lang][k];
const store = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem('irc.' + k)); return v == null ? d : v; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('irc.' + k, JSON.stringify(v)); } catch { /* quota */ } }
};
const state = {
  theme: store.get('theme', matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'),
  view: store.get('view', 'grid'),
  lang: store.get('lang', 'fa'),
  ids: store.get('ids', DEFAULT_IDS).filter(id => byId[id]),
  prices: store.get('prices', {}),
  updated: store.get('updated', 0),
  snaps: store.get('snaps', {}),
  offline: !navigator.onLine, openId: null, loading: false, status: 'ok', tgjuKeys: []
};

/* ---------------- formatting ---------------- */
const loc = () => (state.lang === 'fa' ? 'fa-IR' : 'en-US');
const nf = o => new Intl.NumberFormat(loc(), o);
const fmt = v => {
  if (!isFinite(v)) return '—';
  const a = Math.abs(v);
  return nf(a >= 1000 ? { maximumFractionDigits: 0 } : a >= 1 ? { maximumFractionDigits: 2 } : { maximumSignificantDigits: 3 }).format(v);
};
const UNITS = { en: ['', 'K', 'M', 'B', 'T'], fa: ['', 'هزار', 'میلیون', 'میلیارد', 'تریلیون'] };
function compact(v) {
  const a = Math.abs(v);
  if (!isFinite(v) || a < 1000) return { n: fmt(v), u: '' };
  const i = Math.min(4, Math.floor(Math.log10(a) / 3));
  return { n: nf({ maximumFractionDigits: 3 }).format(Number((v / 1000 ** i).toPrecision(5))), u: UNITS[state.lang][i] };
}
const toAscii = s => String(s).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[٬,\s]/g, '').replace('٫', '.');
function chgText(c) {
  if (!isFinite(c)) c = 0;
  const a = Math.abs(c);
  const s = a >= 1e6 ? (x => x.n + x.u)(compact(a)) : fmt(a);
  return `${c > 0 ? '↑' : c < 0 ? '↓' : '↑'} ${c < 0 ? '-' : ''}${s}`;
}
const chgCls = c => (c < 0 ? 'dn' : 'up');
function stampText(ts) {
  if (!ts) return '—';
  const o = state.lang === 'fa' ? { calendar: 'persian', numberingSystem: 'arab' } : {};
  const d = new Intl.DateTimeFormat(loc() + (state.lang === 'fa' ? '-u-ca-persian' : ''), { year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).format(ts);
  return d.replace(',', '');
}
function agoText() {
  if (state.offline) return t('offw');
  if (!state.updated) return '—';
  const s = (Date.now() - state.updated) / 1000;
  if (s < 30) return t('now');
  const r = new Intl.RelativeTimeFormat(loc(), { numeric: 'auto' });
  return s < 3600 ? r.format(-Math.round(s / 60), 'minute') : r.format(-Math.round(s / 3600), 'hour');
}

/* ---------------- network ---------------- */
const route = store.get('route', {}), timing = {};   // route: key -> 'x' (via proxy) | 'd' (direct), remembered between visits; timing: per-source diagnostics
function hedged(key, via) {
  // the remembered route starts at once, the other joins after 1.2 s (at once on a first visit or after a failure); the first answer wins
  const names = Object.keys(via), first = via[route[key]] ? route[key] : names[0], second = names.find(k => k !== first), t0 = Date.now();
  return new Promise((resolve, reject) => {
    let done = false, started = 0, fails = 0, timer = 0;
    const go = k => {
      started++;
      via[k]().then(j => {
        if (done) return; done = true; clearTimeout(timer);
        timing[key] = { ok: 1, via: k, ms: Date.now() - t0 };
        if (route[key] !== k) { route[key] = k; store.set('route', route); }
        resolve(j);
      }, e => {
        if (done) return; fails++;
        if (started < 2 && second) { clearTimeout(timer); go(second); }
        else if (fails >= started) { done = true; timing[key] = { ok: 0, ms: Date.now() - t0, err: String((e && e.message) || e) }; reject(e); }
      });
    };
    go(first);
    if (second) { if (route[key]) timer = setTimeout(() => { if (!done && started < 2) go(second); }, 1200); else go(second); }
  });
}
async function getJSON(url, ms = 8000) {
  if (!CONFIG.WORKER_URL || url.startsWith(CONFIG.WORKER_URL)) return rawJSON(url, ms);
  return hedged(new URL(url).host, { x: () => rawJSON(`${base()}/x?u=${encodeURIComponent(url)}`, ms), d: () => rawJSON(url, ms) });
}
async function rawJSON(url, ms) {
  const c = new AbortController();
  const timer = setTimeout(() => c.abort(), ms);
  try {
    const r = await fetch(url, { signal: c.signal, cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } finally { clearTimeout(timer); }
}
const base = () => CONFIG.WORKER_URL.replace(/\/$/, '');
const num = s => (s == null ? NaN : parseFloat(toAscii(s)));
const BN = 'https://data-api.binance.vision/api/v3/', FX = 'https://api.frankfurter.dev/v2/rates?base=USD';
const day = ms => new Date(ms).toISOString().slice(0, 10);
let bnAll = Date.now() - store.get('bnAllAt', 0) < 864e5;   // set once the filtered request fails (remembered for a day), so it is not retried every 30s
async function binance() {
  const want = CRYPTO.filter(c => c[1] !== 'USDT').map(c => c[1] + 'USDT');
  let list;
  if (!bnAll) try { list = await getJSON(BN + 'ticker/24hr?type=MINI&symbols=' + encodeURIComponent(JSON.stringify(want))); } catch { bnAll = true; store.set('bnAllAt', Date.now()); }
  if (!list) list = await getJSON(BN + 'ticker/24hr?type=MINI');   // one delisted symbol fails the filtered call
  return Object.fromEntries(list.filter(x => x.closeTime > Date.now() - 36e5).map(x => [x.symbol, x]));
}
const fxMap = list => Object.fromEntries(list.map(x => [x.quote, x.rate]));
const SOURCES = {
  az: async () => (CONFIG.WORKER_URL ? rawJSON(base() + '/crypto', 8000) : {}),   // last-resort crypto fallback
  tg: async () => { const d = () => rawJSON(TGJU_DIRECT, 7000), j = await hedged('tg', CONFIG.WORKER_URL ? { x: () => rawJSON(base() + '/rates', 7000), d } : { d }); return j.current || j; },
  nb: async () => (await getJSON('https://apiv2.nobitex.ir/market/stats?srcCurrency=usdt&dstCurrency=rls')).stats['usdt-rls'],
  cb: async () => (await getJSON('https://api.coinbase.com/v2/exchange-rates?currency=USD')).data.rates,
  bn: binance,
  fx: async () => fxMap(await getJSON(FX)),
  fxp: async () => fxMap(await getJSON(FX + '&date=' + day(Date.now() - 864e5))),
  mt: async () => Object.fromEntries(await Promise.all(['XAU', 'XPT', 'XPD', 'XAG'].map(async m => [m, (await getJSON('https://api.gold-api.com/price/' + m).catch(() => ({}))).price])))
};
const raw = {}, failed = {}, fresh = {};   // per-refresh outcome of each source
function apply(before) {
  const { tg = {}, nb, cb = {}, bn = {}, fx = {}, fxp = {}, mt = {}, az = {} } = raw, prevAll = state.prices;
  const pick = a => { for (const k of a.keys || []) { const r = tg[k]; if (r && num(r.p) > 0) return [k, r]; } return null; };
  const fromTg = (a, mul) => {
    const hit = pick(a); if (!hit) return null;
    const [k, r] = hit, d = num(r.d), sign = r.dt === 'low' ? -1 : r.dt === 'high' ? 1 : Math.sign(d) || 1;
    return { p: num(r.p) * mul, ch: isFinite(d) ? Math.abs(d) * mul * sign : null, h: num(r.h) * mul, l: num(r.l) * mul, hist: k };
  };
  const u = fromTg(byId.usd, 0.1), tether = nb && +nb.latest / 10;
  const usd = u ? u.p : (failed.tg && tether) || (prevAll.usd || {}).p;
  if (!usd) return;   // no dollar rate yet: keep what is on screen
  const uch = u && u.ch || 0, next = { ...prevAll };
  for (const a of ASSETS) {
    let rec = null;
    if (a.id === 'usd') rec = u || { p: usd };
    else if (a.type === 'fiat') {   // international cross rate x free-market dollar
      const c = +cb[a.sym], rate = c > 0 && !(fx[a.sym] && Math.abs(c / fx[a.sym] - 1) > 0.1) ? c : fx[a.sym];
      if (rate > 0) { const k = fx[a.sym] && fxp[a.sym] ? fx[a.sym] / fxp[a.sym] : 1; rec = { p: usd / rate, ch: usd / rate - (usd - uch) * k / rate }; }
      else rec = fromTg(a, 0.1);
    } else if (a.type === 'crypto') {
      const b = bn[a.sym + 'USDT'];
      if (a.id === 'usdt') rec = tether ? { p: tether, ch: tether * nb.dayChange / (100 + +nb.dayChange), h: nb.dayHigh / 10, l: nb.dayLow / 10, hist: (pick(a) || [])[0] } : fromTg(a, 0.1);
      else if (b) rec = { p: b.lastPrice * usd, ch: (b.lastPrice - b.openPrice) * usd, h: b.highPrice * usd, l: b.lowPrice * usd };
      else if (+cb[a.sym] > 0) rec = { p: usd / cb[a.sym] };
      else { const z = az[AZ[a.id]]; if (z) rec = { p: z.usd > 0 ? z.usd * usd : z.toman }; }
    } else {
      const m = a.id === 'ons' ? 'XAU' : a.metal;
      if (m) { const q = mt[m] || (+cb[m] > 0 ? 1 / cb[m] : 0); if (q) { const t_ = a.id === 'ons' && fromTg(a, usd); rec = { p: q * usd, ch: t_ ? t_.ch : null, hist: t_ ? t_.hist : undefined }; } }
      if (!rec) rec = fromTg(a, a.usdq ? usd : 0.1);
    }
    if (!rec || !(rec.p > 0)) continue;
    const prev = before[a.id];
    if (!isFinite(rec.h)) { delete rec.h; delete rec.l; }
    if (rec.ch == null || !isFinite(rec.ch)) rec.ch = prev ? rec.p - prev.p : 0;
    rec.p = +rec.p.toPrecision(8); rec.ch = +rec.ch.toPrecision(6);
    next[a.id] = rec;
  }
  state.prices = next;
  if (fresh.tg || (failed.tg && fresh.nb)) state.updated = Date.now();
}
async function loadRates() {
  let ok = 0, paint = 0;
  const before = state.prices;
  for (const k in SOURCES) { delete failed[k]; delete fresh[k]; }
  const run = async (k, f) => {
    try { raw[k] = await f(); fresh[k] = true; ok++; }
    catch { delete raw[k]; failed[k] = true; }   // never present an old answer as live
    apply(before);
    if (!paint) paint = requestAnimationFrame(() => { paint = 0; if (fresh.tg && navigator.onLine) state.offline = false; patchCards(); });
  };
  // every source paints as soon as it answers; the ArzDigital scrape is only a last resort for coins nobody else prices
  await Promise.allSettled(Object.entries(SOURCES).filter(([k]) => k !== 'az').map(([k, f]) => run(k, f)));
  const gap = state.ids.some(id => { const a = byId[id]; return a.type === 'crypto' && a.id !== 'usdt' && !(raw.bn && raw.bn[a.sym + 'USDT']) && !(raw.cb && +raw.cb[a.sym] > 0); });
  if (gap) await run('az', SOURCES.az);
  if (!ok) throw new Error('offline');
  state.status = raw.tg ? 'ok' : 'partial';
  snapshot(); store.set('prices', state.prices); store.set('updated', state.updated);
}
function snapshot() {
  const now = Date.now(), cut = now - 2 * 864e5;
  const keep = new Set([...state.ids, 'usd']);
  for (const id in state.snaps) if (!keep.has(id)) delete state.snaps[id];
  for (const id of keep) {
    const r = state.prices[id]; if (!r) continue;
    const s = (state.snaps[id] = (state.snaps[id] || []).filter(x => x[0] > cut));
    if (!s.length || now - s[s.length - 1][0] > 15 * 6e4) s.push([now, r.p]);
  }
  store.set('snaps', state.snaps);
}

/* ---------------- history ---------------- */
const RANGE_DAYS = { '1D': 1, '1W': 7, '1M': 30, '1Y': 365 };
const RANGE_TTL = { '1D': 3 * 60e3, '1W': 20 * 60e3, '1M': 3 * 36e5, '1Y': 6 * 36e5 };
const histCache = new Map();   // slug -> { t, p }
const HIST_TTL = 15 * 60e3;
function tgjuHistory(slug) {
  const hit = histCache.get(slug);
  if (hit && Date.now() - hit.t < HIST_TTL) return hit.p;
  const p = (async () => {
    const d = () => rawJSON(`https://api.tgju.org/v1/market/indicator/summary-table-data/${slug}`, 10000);
    const j = await hedged('tgh', CONFIG.WORKER_URL ? { x: () => rawJSON(`${base()}/history?slug=${encodeURIComponent(slug)}`, 10000), d } : { d });
    const out = [];
    for (const r of j.data || j) {
      const arr = Array.isArray(r) ? r : Object.values(r);
      const close = num(arr[3]);
      const ds = arr.find(x => typeof x === 'string' && /^\d{4}\/\d{2}\/\d{2}$/.test(x.trim()) && +x.slice(0, 4) > 1800);
      if (!(close > 0) || !ds) continue;
      out.push([Date.parse(ds.trim().replace(/\//g, '-') + 'T12:00:00Z'), close / 10]);
    }
    const sorted = out.sort((x, y) => x[0] - y[0]);
    if (slug === 'price_dollar_rl' && sorted.length) store.set('usdh', sorted.slice(-400));   // lets later charts convert at once
    return sorted;
  })();
  const rec = { t: Date.now(), p };
  histCache.set(slug, rec);
  p.catch(() => { if (histCache.get(slug) === rec) histCache.delete(slug); });
  return p;
}
// chart series survive reloads, so charts open instantly and refresh quietly in the background
const chartCache = {
  get(id, r) { const e = store.get(`ch2.${id}.${r}`, null); return e && e.p ? { t: e.t, pts: e.p.map(x => [x[0] * 1000, x[1]]) } : null; },
  set(id, r, pts, at = Date.now()) {
    const key = `${id}.${r}`, idx = store.get('ch2.idx', []).filter(k => k !== key);
    idx.push(key);
    while (idx.length > 36) { try { localStorage.removeItem('irc.ch2.' + idx.shift()); } catch { /* ignore */ } }
    store.set('ch2.' + key, { t: at, p: pts.map(x => [Math.round(x[0] / 1000), +x[1].toPrecision(7)]) });
    store.set('ch2.idx', idx);
  }
};
// Make a history series consistent with the live price. Rejects series that belong to a different scale/instrument
// (this is what used to produce jumbled charts). exact=true also joins the end of the series to the live price.
function fit(pts, cur, exact) {
  if (!pts || pts.length < 2) return null;
  const last = pts[pts.length - 1][1];
  if (!(last > 0) || !(cur > 0)) return null;
  const r = cur / last;
  for (const k of [1, 10, 0.1]) {
    const q = r / k;
    if (q > 0.65 && q < 1.55) { const m = exact ? r : k; return m === 1 ? pts : pts.map(([ts, v]) => [ts, v * m]); }
  }
  return null;
}
let usdHistOk = false;
async function usdSeriesToToman(pts, days) {
  let h = null;   // never let the dollar history delay a chart by more than 600ms
  if (days > 1) h = await Promise.race([tgjuHistory('price_dollar_rl').catch(() => null), new Promise(r => setTimeout(r, 600, null))]);
  if (days > 1) { if (!(h && h.length)) h = store.get('usdh', null); usdHistOk = !!(h && h.length); }
  const cur = (state.prices.usd || {}).p || 0; let i = 0;
  return pts.map(([ts, v]) => {
    let r = cur;
    if (h && h.length) { while (i + 1 < h.length && h[i + 1][0] <= ts) i++; r = h[i][1]; }
    return [ts, v * r];
  });
}
async function cryptoSeries(a, range, days) {
  const [iv, n] = { '1D': ['15m', 96], '1W': ['1h', 168], '1M': ['4h', 180], '1Y': ['1d', 365] }[range];
  let k;
  try { k = (await getJSON(`${BN}klines?symbol=${a.sym}USDT&interval=${iv}&limit=${n}`, 5000)).map(x => [x[0], +x[4]]); }
  catch (e) { if (!a.gk) throw e; k = (await getJSON(`https://api.coingecko.com/api/v3/coins/${a.gk}/market_chart?vs_currency=usd&days=${days}`, 8000)).prices; }
  return usdSeriesToToman(k, days);
}
async function fiatSeries(a, days, from) {
  const code = a.metal || a.sym;
  const j = await getJSON(`${FX}&quotes=${code}&from=${day(from)}`);
  return usdSeriesToToman(j.map(x => [Date.parse(x.date + 'T12:00:00Z'), 1 / x.rate]), days);
}
async function getSeries(a, range) {
  const days = RANGE_DAYS[range], now = Date.now(), from = now - days * 864e5;
  const pr = state.prices[a.id] || {}, cur = pr.p;
  let pts = null;
  try {
    if (a.type === 'crypto' && a.id !== 'usdt') pts = fit(await cryptoSeries(a, range, days), cur, true);
    else if (pr.hist && days > 1) {
      pts = (await tgjuHistory(pr.hist)).filter(p => p[0] >= from - 864e5);
      if (a.id === 'ons') pts = await usdSeriesToToman(pts.map(p => [p[0], p[1] * 10]), days);
      pts = fit(pts, cur, false);
    } else if ((a.type === 'fiat' || a.metal) && days > 1 && a.id !== 'usd') pts = fit(await fiatSeries(a, days, from), cur, true);
  } catch { pts = null; }
  if (!pts || pts.length < 2) { pts = (state.snaps[a.id] || []).filter(p => p[0] >= from); if (pts.length < 3) pts = days === 1 && pr.ch ? [[from, cur - pr.ch]] : []; }
  if (cur) pts = pts.filter(p => p[0] < now - 6e4).concat([[now, cur]]);
  const step = Math.ceil(pts.length / 140);
  return pts.filter((_, i) => i % step === 0 || i === pts.length - 1);
}
const pending = new Map();
function prefetch(a, r = '1W') {   // shared by warm-up, press and chart: one request per series
  const key = a.id + r, c = chartCache.get(a.id, r);
  if (c && Date.now() - c.t < RANGE_TTL[r]) return Promise.resolve(c.pts);
  if (!pending.has(key)) pending.set(key, getSeries(a, r).then(p => {
    if (p.length > 2) chartCache.set(a.id, r, p, r !== '1D' && !usdHistOk ? Date.now() - RANGE_TTL[r] + 60e3 : Date.now());   // provisional: retry in 1 min
    return p; }).finally(() => pending.delete(key)));
  return pending.get(key);
}

/* ---------------- smart note (rule based, from real series) ---------------- */
const COIN_GOLD = { sekee: 7.32, sekeb: 7.32, nim: 3.66, rob: 1.83, gerami: 0.91, geram18: 0.75, geram24: 0.999 };   // pure grams
const esc = x => String(x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const NEWS_Q = { usd: 'قیمت دلار', usdt: 'قیمت تتر', sekee: 'قیمت سکه', sekeb: 'قیمت سکه', nim: 'قیمت سکه', rob: 'قیمت سکه', gerami: 'قیمت سکه', geram18: 'قیمت طلا', geram24: 'قیمت طلا', mesghal: 'قیمت طلا', ons: 'اونس جهانی طلا', silver: 'قیمت نقره', btc: 'قیمت بیت کوین', eth: 'قیمت اتریوم' };
const newsQuery = (a, fa) => (fa ? NEWS_Q[a.id] || (a.type === 'crypto' ? `${a.fa} ارز دیجیتال` : `قیمت ${a.fa}`)
  : a.type === 'fiat' ? `${a.en} exchange rate` : a.type === 'gold' && !['ons', 'silver', 'xpt', 'xpd'].includes(a.id) ? 'Iran gold coin price' : `${a.en} price`);
const newsCache = new Map();
function getNews(a) {   // headlines come through the worker (/news), cached 5 min and shared by assets with the same query
  if (!CONFIG.WORKER_URL) return Promise.resolve([]);
  const fa = state.lang === 'fa', q = newsQuery(a, fa), key = (fa ? 'f:' : 'e:') + q, hit = newsCache.get(key);
  if (hit && Date.now() - hit.t < 5 * 60e3) return hit.p;
  const p = rawJSON(`${base()}/news?lang=${fa ? 'fa' : 'en'}&q=${encodeURIComponent(q)}`, 10000)
    .then(j => (j.items || []).filter(x => x.t && x.d)).catch(() => { newsCache.delete(key); return []; });
  newsCache.set(key, { t: Date.now(), p });
  return p;
}
const NORM = x => String(x).replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/[\u200c\u200e\u200f]/g, '').toLowerCase();
const UPW = ['افزایش', 'صعود', 'رشد', 'جهش', 'گران', 'رکورد', 'اوج', 'بالا رفت', 'بالاتر', 'rise', 'surge', 'jump', 'gain', 'rall', 'climb', 'soar', 'record', ' high'];
const DNW = ['کاهش', 'نزول', 'ریزش', 'افت', 'ارزان', 'سقوط', 'پایین', 'fall', 'drop', 'slump', 'plunge', 'declin', 'slide', 'tumble', 'dip', ' low'];
function agoShort(ms) {
  const s = Math.max(0, (Date.now() - ms) / 1000), r = new Intl.RelativeTimeFormat(loc(), { numeric: 'auto' });
  return s < 3600 ? r.format(-Math.max(1, Math.round(s / 60)), 'minute') : s < 864e2 ? r.format(-Math.round(s / 3600), 'hour') : r.format(-Math.round(s / 864e2), 'day');
}
async function newsRead(a) {
  const fa = state.lang === 'fa', L = (f, e) => (fa ? f : e), all = (await getNews(a)).slice().sort((x, y) => y.d - x.d), age = x => Date.now() - x.d;
  if (!all.length) return null;
  const win = [[36e5, L('اخبار ساعت اخیر', 'News from the past hour')], [6 * 36e5, L('اخبار چند ساعت اخیر', 'News from the past few hours')], [864e5, L('اخبار امروز', 'Today’s news')], [Infinity, L('آخرین اخبار', 'Latest news')]].find(w => age(all[0]) <= w[0]);
  const list = all.filter(x => age(x) <= win[0]).slice(0, 4);
  let up = 0, dn = 0;
  list.forEach(x => { const h = NORM(x.t), u = UPW.filter(w => h.includes(w)).length, d = DNW.filter(w => h.includes(w)).length; if (u > d) up++; else if (d > u) dn++; });
  const n0 = v => nf({ maximumFractionDigits: 0 }).format(v);
  const verdict = up > dn ? L('گرایش تیترها به افزایش قیمت است', 'headlines lean towards higher prices') : dn > up ? L('گرایش تیترها به کاهش قیمت است', 'headlines lean towards lower prices') : L('تیترها خنثی یا متناقض‌اند', 'headlines are neutral or mixed');
  const tone = L(`از ${n0(list.length)} تیتر: ${n0(up)} صعودی، ${n0(dn)} نزولی؛ ${verdict}.`, `Of ${n0(list.length)} headlines: ${n0(up)} bullish, ${n0(dn)} bearish; ${verdict}.`);
  const li = list.map(x => `<li><a href="${esc(x.u)}" target="_blank" rel="noopener noreferrer">${esc(x.t)}</a><small>${esc(x.s || '')}${x.s ? ' · ' : ''}${agoShort(x.d)}</small></li>`).join('');
  return `<b>${win[1]}</b><p>${tone}</p><ul class="news">${li}</ul>`;
}
async function statsRead(a) {   // the old rule-based read of the monthly series; silently absent when there is no series
  const fa = state.lang === 'fa', L = (f, e) => (fa ? f : e);
  const pts = await prefetch(a, '1M').catch(() => []);
  const v = [...new Map(pts.map(p => [day(p[0]), p[1]])).values()], cur = (state.prices[a.id] || {}).p;
  if (v.length < 12 || !cur) return null;
  v[v.length - 1] = cur;
  const avg = x => x.reduce((s, y) => s + y, 0) / x.length, pc = d => (cur / (pts.filter(p => p[0] <= Date.now() - d * 864e5).pop() || pts[0])[1] - 1) * 100;
  let up = 0, dn = 0;
  v.slice(-15).forEach((x, i, s) => { if (i) { const d = x - s[i - 1]; if (d > 0) up += d; else dn -= d; } });
  const rsi = up + dn ? 100 * up / (up + dn) : 50, lo = Math.min(...v), hi = Math.max(...v), pos = (cur - lo) / (hi - lo || 1) * 100;
  const trend = (avg(v.slice(-7)) / avg(v) - 1) * 100, week = pc(7), month = pc(30);
  let score = (rsi < 35 ? 2 : rsi > 68 ? -2 : 0) + (pos < 25 ? 1 : pos > 85 ? -1 : 0) + (trend > 0.7 ? 1 : trend < -0.7 ? -1 : 0);
  const f = n => nf({ style: 'percent', maximumFractionDigits: 1, signDisplay: 'exceptZero' }).format(n / 100), r0 = n => nf({ maximumFractionDigits: 0 }).format(n);
  let bubble = '';
  const g = COIN_GOLD[a.id], ons = (state.prices.ons || {}).p;
  if (g && ons) {
    const b = (cur / (ons / 31.1035 * g) - 1) * 100;
    score += b > 20 ? -2 : b > 10 ? -1 : b < 5 ? 1 : 0;
    bubble = L(` فاصله قیمت از ارزش طلای خالص آن (حباب) حدود ${f(b)} است.`, ` Premium over its pure gold value is about ${f(b)}.`);
  }
  const [cls, head] = score >= 2 ? ['buy', L('نشانه‌های آماری به نفع خرید پله‌ای است', 'Statistics lean towards buying in steps')]
    : score <= -2 ? ['sell', L('از نظر آماری گران است؛ نشانه‌ها به نفع فروش', 'Statistically stretched: signals lean towards selling')]
      : ['wait', L('از نظر آماری فعلاً صبر؛ سیگنال روشنی نیست', 'Statistically: wait, no clear signal')];
  const body = L(`تغییر هفته ${f(week)} و ماه ${f(month)}. قیمت در ${r0(pos)}٪ بازه ماه اخیر قرار دارد و شاخص قدرت (RSI) ${r0(rsi)} است؛ روند کوتاه‌مدت ${trend > 0.7 ? 'صعودی' : trend < -0.7 ? 'نزولی' : 'خنثی'}.`,
    `Week ${f(week)}, month ${f(month)}. Price sits at ${r0(pos)}% of its monthly range, RSI ${r0(rsi)}, short trend ${trend > 0.7 ? 'up' : trend < -0.7 ? 'down' : 'flat'}.`);
  return { cls, html: `<p><b>${head}</b><br>${body}${bubble}</p>` };
}
async function insight(a, node) {   // the news paints first; the statistics join when (and if) a series is available
  const fa = state.lang === 'fa', L = (f, e) => (fa ? f : e), my = (node._k = (node._k || 0) + 1), st = {};
  if (!node.firstChild) { node.className = 'tip'; node.textContent = L('در حال بررسی اخبار این ساعت…', 'Checking this hour’s news…'); }
  const paint = () => {
    if (node._k !== my || !node.isConnected) return;
    const nw = st.news, sr = st.stats;
    if ((nw === undefined || sr === undefined) && !nw && !sr) return;   // still waiting and nothing to show yet
    const body = (nw || '') + (sr ? sr.html : '') || `<p>${L('خبر تازه‌ای برای این دارایی پیدا نشد.', 'No fresh news found for this asset.')}</p>`;
    const html = `${body}<small>${L('خلاصه خودکار از تیتر خبرها و آمار؛ توصیه مالی یا پیش‌بینی قطعی نیست.', 'Automated summary of headlines and statistics; not financial advice or a forecast.')}</small>`;
    node.className = 'tip ' + (sr ? sr.cls : 'wait');
    if (node._h !== html) node.innerHTML = node._h = html;
  };
  newsRead(a).catch(() => null).then(h => { st.news = h; paint(); });
  statsRead(a).catch(() => null).then(r => { st.stats = r; paint(); });
}

/* ---------------- first visit: cards assemble, text types ---------------- */
function intro() {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const blocks = [...document.querySelectorAll('.brand, .stamp time, #cards .card, #ago, .about, .credit')];
  blocks.filter(b => b.matches('.card')).forEach((c, i) => c.animate(
    [{ opacity: 0, transform: 'translateY(46px) scale(.82)' }, { opacity: 1, transform: 'none' }],
    { duration: 700, delay: Math.min(i, 16) * 90, easing: 'cubic-bezier(.2,1.25,.4,1)', fill: 'backwards' }));
  if (!window.Highlight || !CSS.highlights) return;
  const hl = new Highlight(); CSS.highlights.set('tw', hl);
  const t0 = performance.now(); let card = 0;
  const delays = blocks.map(b => (b.matches('.card') ? 150 + Math.min(card++, 16) * 90 : b.matches('.about,.credit') ? 900 : 0));
  const items = blocks.map((b, i) => {   // text nodes and ranges are collected once; each frame only moves the start of the ones still typing
    const nodes = [], w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT); let off = 0;
    for (let node; (node = w.nextNode());) {
      if (!node.data.trim()) continue;
      const r = new Range(); r.selectNodeContents(node); hl.add(r);
      nodes.push({ node, r, off }); off += node.length;
    }
    return { nodes, total: off, per: b.matches('.about') ? 5 : 32, delay: delays[i], n: 0, done: !nodes.length };
  });
  const frame = now => {
    let left = false;
    for (const it of items) {
      if (it.done) continue;
      const n = Math.max(0, Math.floor((now - t0 - it.delay) / it.per));
      if (n !== it.n) {
        it.n = n;
        for (const x of it.nodes) { const k = n - x.off; if (k >= x.node.length) hl.delete(x.r); else if (k > 0) x.r.setStart(x.node, k); }
      }
      if (n >= it.total) it.done = true; else left = true;
    }
    if (left && now - t0 < 7000) requestAnimationFrame(frame); else CSS.highlights.delete('tw');
  };
  frame(t0);
}

let warmed = false;
async function warmUp() {   // 4 parallel workers pre-load the weekly charts
  if (warmed) return; warmed = true;
  const q = state.ids.slice(0, 24).filter(id => state.prices[id]);
  await Promise.all([0, 1, 2, 3].map(async () => { while (q.length && !document.hidden) await prefetch(byId[q.shift()]).catch(() => {}); }));
}

/* ---------------- chart ---------------- */
function smooth(p) {
  if (p.length < 3) return 'M' + p.map(q => q.join(' ')).join('L');
  let d = `M${p[0][0]} ${p[0][1]}`;
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[i - 1] || p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] || p2;
    d += `C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d;
}
function seg(opts, val, onChange) {
  const s = el('div', 'seg');
  s.style.setProperty('--n', opts.length);
  const set = v => { s.style.setProperty('--i', Math.max(0, opts.findIndex(o => o[0] === v))); [...s.children].forEach(b => b.classList.toggle('on', b.dataset.v === v)); };
  opts.forEach(([v, label]) => { const b = el('button', '', label); b.dataset.v = v; b.type = 'button'; b.onclick = () => { set(v); onChange(v); }; s.append(b); });
  set(val);
  return s;
}
function tickLabel(range, ts) {
  const l = state.lang === 'fa' ? 'fa-IR-u-ca-persian' : 'en-US';
  const f = o => new Intl.DateTimeFormat(l, o).format(ts);
  return range === '1D' ? f({ hour: '2-digit', hour12: false }) : range === '1W' ? f({ weekday: 'narrow' }) : range === '1M' ? f({ day: 'numeric' }) : f({ month: 'narrow' });
}
function mountChart(box, a) {
  let range = '1W';
  const root = el('div', 'chart');
  root.innerHTML = '<span class="c-hl"></span><div class="c-plot loading"><svg viewBox="0 0 1000 400" preserveAspectRatio="none"></svg><div class="c-cur"></div><div class="c-dot"></div><div class="c-tip"></div><div class="c-msg"></div></div><div class="c-x"></div>';
  const tabs = seg([['1D', t('r1D')], ['1W', t('r1W')], ['1M', t('r1M')], ['1Y', t('r1Y')]], range, r => { range = r; load(); });
  root.append(tabs); box.append(root);
  const plot = $('.c-plot', root), svg = $('svg', root), msg = $('.c-msg', root);
  let token = 0;
  const withLive = pts => { const c = (state.prices[a.id] || {}).p, now = Date.now(); return c ? pts.filter(p => p[0] < now - 6e4).concat([[now, c]]) : pts; };
  async function load(quiet) {
    const my = ++token, r = range;
    const cached = chartCache.get(a.id, r);
    if (cached) {
      draw(withLive(cached.pts), !quiet);
      if (Date.now() - cached.t < RANGE_TTL[r]) return;
    } else if (!quiet) { plot.classList.add('loading'); msg.textContent = t('loading'); }
    const pts = await prefetch(a, r);
    if (my !== token || !root.isConnected) return;
    draw(pts, !cached && !quiet);
  }
  root.live = () => load(true);
  function draw(pts, animate) {
    plot.classList.toggle('still', !animate);
    plot.classList.remove('loading');
    $('.c-x', root).innerHTML = '';
    if (pts.length < 2) { svg.innerHTML = ''; msg.textContent = t('hist'); $('.c-hl', root).textContent = ''; return; }
    msg.textContent = '';
    const ts = pts.map(p => p[0]), vs = pts.map(p => p[1]);
    const t0 = ts[0], t1 = ts[ts.length - 1];
    const lo = Math.min(...vs), hi = Math.max(...vs), span = hi - lo || hi * 0.01 || 1;
    const X = ts_ => ((ts_ - t0) / (t1 - t0 || 1)) * 1000;
    const Y = v => 360 - ((v - lo) / span) * 320;
    const xy = pts.map(p => [X(p[0]), Y(p[1])]);
    const d = smooth(xy);
    const up = vs[vs.length - 1] >= vs[0];
    plot.style.setProperty('--k', up ? 'var(--up)' : 'var(--down)');
    svg.innerHTML = `<defs><linearGradient id="ga${a.id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--k)" stop-opacity=".38"/><stop offset="1" stop-color="var(--k)" stop-opacity="0"/></linearGradient></defs><path class="c-area" d="${d}L1000 400L0 400Z" fill="url(#ga${a.id})"/><path class="c-line" pathLength="1" d="${d}"/>`;
    $('.c-hl', root).textContent = `${t('hi')}: ${fmt(hi)}   ${t('lo')}: ${fmt(lo)}`;
    const n = { '1D': 6, '1W': 8, '1M': 6, '1Y': 12 }[range], x = $('.c-x', root);
    for (let i = 0; i < n; i++) x.append(el('span', '', tickLabel(range, t0 + (t1 - t0) * (i / (n - 1)))));
    const cur = $('.c-cur', root), dot = $('.c-dot', root), tip = $('.c-tip', root);
    const dtf = new Intl.DateTimeFormat(state.lang === 'fa' ? 'fa-IR-u-ca-persian' : 'en-US', range === '1D' ? { hour: '2-digit', minute: '2-digit', hour12: false } : { month: 'short', day: 'numeric', hour: range === '1W' ? '2-digit' : undefined, minute: range === '1W' ? '2-digit' : undefined, hour12: false });
    const move = e => {
      const r = plot.getBoundingClientRect();
      let f = (e.clientX - r.left) / r.width;
      f = Math.min(1, Math.max(0, f));
      const target = t0 + f * (t1 - t0);
      let k = 0; for (let i = 0; i < ts.length; i++) if (Math.abs(ts[i] - target) < Math.abs(ts[k] - target)) k = i;
      const px = (xy[k][0] / 1000) * 100, py = (xy[k][1] / 400) * 100;
      cur.style.left = dot.style.left = tip.style.left = px + '%'; dot.style.top = py + '%';
      tip.style.left = Math.min(88, Math.max(12, px)) + '%';
      tip.textContent = `${fmt(vs[k])} · ${dtf.format(ts[k])}`;
      plot.classList.add('scrub');
    };
    plot.onpointermove = move; plot.onpointerdown = move;
    plot.onpointerleave = plot.onpointerup = plot.onpointercancel = () => plot.classList.remove('scrub');
  }
  load();
}

/* ---------------- icons & cards ---------------- */
function icon(a) {
  if (a.type === 'fiat') return `<span class="ic"><img src="https://flagcdn.com/w80/${a.cc}.png" alt="" loading="lazy" decoding="async" onerror="this.remove()"></span>`;
  if (a.type === 'crypto') return `<span class="ic" style="--c:${a.color}">${a.glyph}</span>`;
  return `<span class="ic gold ${a.v === 'bar' ? 'bar' : ''} ${a.v === 'silver' ? 'silver' : ''}"></span>`;
}
const nameOf = a => a[state.lang];
function priceHTML(p, big) {
  if (!p) return '<div class="skel"></div>';
  if (state.view === 'grid' && !big) { const c = compact(p.p); return `${c.n}${c.u ? `<small>${c.u}</small>` : ''}`; }
  return fmt(p.p);
}
function bodyHTML(p) {
  if (state.offline) return `<div class="off">${t('off')}</div>`;
  return `<div class="chg ${p ? chgCls(p.ch) : ''}">${p ? chgText(p.ch) : ''}</div>
    <div class="px">${priceHTML(p)}</div>
    ${p && isFinite(p.h) ? `<div class="hl"><span>${t('hi')}: ${fmt(p.h)}</span><span>${t('lo')}: ${fmt(p.l)}</span></div>` : '<div class="hl">&nbsp;</div>'}`;
}
function patchCards() {   // update prices in place: no re-render, so open charts / popups are never disturbed
  const cards = [...document.querySelectorAll('#cards .card')];
  if (cards.length !== state.ids.length || cards.some((c, i) => c.dataset.id !== state.ids[i])) return render();
  cards.forEach(c => { const b = $('.body', c), h = bodyHTML(state.prices[c.dataset.id]); if (b._h !== h) { if (b._h) b.animate([{ opacity: .35 }, { opacity: 1 }], 500); b.innerHTML = b._h = h; } });
  document.querySelectorAll('.pop, .card.open').forEach(box => {   // live-update whatever is open
    const a = byId[box.dataset.id], p = a && state.prices[a.id]; if (!p) return;
    if (box.matches('.pop')) { $('.px', box).textContent = fmt(p.p); const c = $('.chg', box); c.textContent = chgText(p.ch); c.className = 'chg ' + chgCls(p.ch); }
    const T = Date.now(); if (box._lt && T - box._lt < 1e4) return; box._lt = T;
    const ch = $('.chart', box); if (ch) ch.live();
    insight(a, $('.tip', box));
  });
  updateChrome();
}
function cardEl(a) {
  const p = state.prices[a.id];
  const c = el('article', 'card' + (state.view === 'list' && state.openId === a.id ? ' open' : ''));
  c.dataset.id = a.id; c.tabIndex = 0; c.setAttribute('role', 'button');
  c.innerHTML = `<div class="c-head">${icon(a)}<div class="nm"><b>${nameOf(a)}</b><span>${a.sym}</span></div></div>
    <div class="body">${bodyHTML(p)}</div>
    <div class="ext"><div></div></div>`;
  const open = () => { if (!state.offline) (state.view === 'grid' ? openPop(c, a) : toggleExpand(c, a)); };
  c.onpointerdown = () => { if (!state.offline) prefetch(a).catch(() => {}); };
  c.onclick = e => { if (e.target.closest('.chart, .tip')) return; open(); };
  c.onkeydown = e => { if (e.key === 'Enter' && e.target === c) open(); };
  if (c.classList.contains('open')) mountDetail($('.ext > div', c), a);
  return c;
}
function mountDetail(box, a) { mountChart(box, a); const n = el('div', 'tip'); box.append(n); insight(a, n); }
function toggleExpand(c, a) {
  holdBusy(800);
  const was = c.classList.contains('open');
  document.querySelectorAll('.card.open').forEach(o => o.classList.remove('open'));
  state.openId = was ? null : a.id;
  if (!was) { const box = $('.ext > div', c); if (!box.firstChild) mountDetail(box, a); c.classList.add('open'); setTimeout(() => c.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 580); }
}
function render() {
  const root = $('#cards');
  root.className = 'cards ' + state.view;
  root.innerHTML = '';
  if (!state.ids.length) root.append(el('div', 'empty', t('empty')));
  state.ids.forEach(id => root.append(cardEl(byId[id])));
  updateChrome();
}
function updateChrome() {
  $('#title').textContent = t('title');
  $('#stamp').textContent = state.offline ? '—' : stampText(state.updated);
  $('#ago').textContent = agoText();
  const note = $('#note');
  const stale = !state.updated || Date.now() - state.updated > 3 * 60e3;
  const msgKey = (state.status === 'partial' || state.status === 'fail') && stale ? (CONFIG.WORKER_URL ? 'err' : 'setup') : '';
  const key = state.offline ? 'offn' : msgKey;
  note.hidden = !key; if (key) note.textContent = t(key) + (note.dataset.d ? '  ·  ' + Object.entries(timing).map(([k, v]) => `${k}: ${v.ok ? v.via + ' ' + v.ms + 'ms' : 'FAIL ' + (v.err || '')}`).join('  ·  ') : '');
  $('#btnAdd').setAttribute('aria-label', t('add')); $('#btnConv').setAttribute('aria-label', t('conv')); $('#btnMenu').setAttribute('aria-label', t('set')); $('#refresh').setAttribute('aria-label', t('refresh'));
}

/* ---------------- popup chart (grid) ---------------- */
function openPop(card, a) {
  const p = state.prices[a.id];
  const ov = el('div', 'ov pop-ov'), pop = el('section', 'pop');
  pop.innerHTML = `<div class="c-head">${icon(a)}<div class="nm"><b>${nameOf(a)}</b><span>${a.sym}</span></div></div>
    <div class="chg ${p ? chgCls(p.ch) : ''}">${p ? chgText(p.ch) : ''}</div><div class="px">${p ? fmt(p.p) : '—'}</div>`;
  pop.dataset.id = a.id;
  const box = el('div'); pop.append(box); ov.append(pop); document.body.append(ov);
  mountDetail(box, a);
  const small = (r, full) => {
    const s = Math.max(r.width / full.width, r.height / full.height);
    const x = Math.max(0, (full.width - r.width / s) / 2), y = Math.max(0, (full.height - r.height / s) / 2);
    return { transform: `translate(${r.left + r.width / 2 - full.left - full.width / 2}px,${r.top + r.height / 2 - full.top - full.height / 2}px) scale(${s})`, clipPath: `inset(${y}px ${x}px round ${28 / s}px)` };
  };
  const big = { transform: 'none', clipPath: 'inset(0px 0px round 32px)' };
  const ease = 'cubic-bezier(.22,1,.36,1)';
  const from = card.getBoundingClientRect(), full = pop.getBoundingClientRect();
  card.style.visibility = 'hidden';
  ov.classList.add('in');
  pop.animate([small(from, full), big], { duration: 520, easing: ease });
  [...pop.children].forEach(k => k.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 90, fill: 'backwards' }));
  let closing = false;
  const close = () => {
    if (closing) return; closing = true;
    document.removeEventListener('keydown', esc);
    const live = document.querySelector(`.card[data-id="${a.id}"]`) || card;
    ov.classList.remove('in');
    [...pop.children].forEach(k => k.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' }));
    pop.animate([big, small(live.getBoundingClientRect(), pop.getBoundingClientRect())], { duration: 440, easing: ease, fill: 'forwards' })
      .onfinish = () => { live.style.visibility = card.style.visibility = ''; ov.remove(); };
  };
  const esc = e => e.key === 'Escape' && close();
  document.addEventListener('keydown', esc);
  ov.onclick = e => { if (e.target === ov) close(); };
}

/* ---------------- sheets ---------------- */
function openSheet(title, build) {
  const ov = el('div', 'ov'), sh = el('section', 'sheet');
  const head = el('div', 'sh-head', `<h2>${title}</h2>`);
  const x = el('button', 'icon-btn', '<svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>');
  x.setAttribute('aria-label', t('close'));
  head.append(x); sh.append(head); ov.append(sh); document.body.append(ov);
  const close = () => { ov.classList.remove('in'); setTimeout(() => ov.remove(), 500); };
  x.onclick = close; ov.onclick = e => { if (e.target === ov) close(); };
  build(sh, close);
  requestAnimationFrame(() => requestAnimationFrame(() => ov.classList.add('in')));
}
function openAdd() {
  openSheet(t('add'), sh => {
    const q = el('input', 'inp'); q.type = 'search'; q.placeholder = t('search');
    let cat = 'all';
    const chips = el('div', 'chips'), list = el('div');
    [['all', 'all'], ['fiat', 'fiat'], ['crypto', 'crypto'], ['gold', 'gold']].forEach(([k, l]) => {
      const b = el('button', 'chip' + (k === 'all' ? ' on' : ''), t(l)); b.onclick = () => { cat = k; [...chips.children].forEach(c => c.classList.toggle('on', c === b)); fill(); }; chips.append(b);
    });
    const fill = () => {
      const s = q.value.trim().toLowerCase(); list.innerHTML = '';
      ASSETS.filter(a => (cat === 'all' || a.type === cat) && (!s || (a.en + a.fa + a.sym).toLowerCase().includes(s))).forEach(a => {
        const on = state.ids.includes(a.id), p = state.offline ? null : state.prices[a.id];
        const r = el('div', 'row', `${icon(a)}<div class="nm"><b>${nameOf(a)}</b><span>${a.sym}${p ? ' · ' + fmt(p.p) : ''}</span></div>`);
        const b = el('button', 'tg' + (on ? ' on' : ''), on ? '✓' : '+');
        b.disabled = !state.offline && !p && state.updated > 0 && !on;
        b.onclick = () => {
          const i = state.ids.indexOf(a.id);
          if (i < 0) state.ids.push(a.id); else state.ids.splice(i, 1);
          store.set('ids', state.ids); b.classList.toggle('on', i < 0); b.textContent = i < 0 ? '✓' : '+';
          render();
        };
        r.append(b); list.append(r);
      });
    };
    const all = el('button', 'chip', state.lang === 'fa' ? 'افزودن همه این دسته' : 'Add all in this group');
    all.onclick = () => { const add = ASSETS.filter(a => (cat === 'all' || a.type === cat) && state.prices[a.id] && !state.ids.includes(a.id)).map(a => a.id); state.ids.push(...add); store.set('ids', state.ids); render(); fill(); };
    q.oninput = fill; sh.append(q, chips, all, list); fill();
  });
}
function openConverter() {
  if (state.offline) return openSheet(t('conv'), sh => sh.append(el('div', 'empty', t('off'))));
  openSheet(t('conv'), sh => {
    const opts = [{ id: 'irt', name: t('toman'), p: 1 }].concat(ASSETS.filter(a => state.prices[a.id]).map(a => ({ id: a.id, name: `${nameOf(a)} (${a.sym})`, p: state.prices[a.id].p })));
    const mk = (sel) => { const s = el('select', 'inp sel'); opts.forEach(o => { const op = el('option', '', o.name); op.value = o.id; s.append(op); }); s.value = sel; return s; };
    const a1 = el('input', 'inp'); a1.inputMode = 'decimal'; a1.value = '1'; a1.placeholder = t('amount');
    const s1 = mk(opts.some(o => o.id === 'usd') ? 'usd' : 'irt'), s2 = mk('irt');
    const out = el('div', 'cv-out', '<b>—</b><span></span>');
    const swap = el('button', 'cv-swap', '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4"/></svg>');
    swap.setAttribute('aria-label', t('swap'));
    const P = id => opts.find(o => o.id === id).p;
    const calc = () => {
      const v = parseFloat(toAscii(a1.value)); const rate = P(s1.value) / P(s2.value);
      const r = v * rate, a = Math.abs(r);
      $('b', out).textContent = isFinite(r) ? nf(a >= 1000 ? { maximumFractionDigits: 0 } : a >= 1 ? { maximumFractionDigits: 2 } : { maximumSignificantDigits: 6 }).format(r) : '—';
      $('span', out).textContent = `1 ${s1.selectedOptions[0].text.split('(').pop().replace(')', '')} = ${nf({ maximumSignificantDigits: 6 }).format(rate)} ${s2.selectedOptions[0].text.split('(').pop().replace(')', '')}`;
    };
    swap.onclick = () => { const x = s1.value; s1.value = s2.value; s2.value = x; swap.style.transform = `rotate(${(swap._r = (swap._r || 0) + 180)}deg)`; calc(); };
    [a1, s1, s2].forEach(e => e.addEventListener('input', calc));
    const r1 = el('div', 'cv-row'); r1.append(a1, s1);
    s2.style.flex = '1';
    const cv = el('div', 'cv'); cv.append(r1, swap, s2, out); sh.append(cv); calc();
  });
}

/* ---------------- settings menu ---------------- */
function buildMenu() {
  const m = $('#menu'); m.innerHTML = '';
  const row = (label, s) => { const d = el('div'); d.append(el('label', '', label), s); m.append(d); };
  row(t('look'), seg([['light', t('light')], ['dark', t('dark')]], state.theme, v => { state.theme = v; store.set('theme', v); applyTheme(); }));
  row(t('layout'), seg([['list', t('list')], ['grid', t('grid')]], state.view, v => { state.view = v; state.openId = null; store.set('view', v); transition(render); }));
  row(t('lang'), seg([['en', 'English'], ['fa', 'فارسی']], state.lang, v => { state.lang = v; store.set('lang', v); applyLang(); transition(() => { render(); buildMenu(); }); }));
}
const transition = fn => (document.startViewTransition ? document.startViewTransition(fn) : fn());
function applyTheme() { document.documentElement.dataset.theme = state.theme; $('meta[name=theme-color]').content = state.theme === 'dark' ? '#000000' : '#f2f2f7'; }
function applyLang() { const h = document.documentElement; h.lang = state.lang; h.dir = state.lang === 'fa' ? 'rtl' : 'ltr'; document.title = 'IR Currency | ایران ارز'; }
function toggleMenu(force) {
  const m = $('#menu'), open = force != null ? force : !m.classList.contains('open');
  m.classList.toggle('open', open); m.setAttribute('aria-hidden', !open); $('#btnMenu').setAttribute('aria-expanded', open); syncBusy();
}

/* ---------------- refresh & boot ---------------- */
let busy = false, retryT = 0, retryN = 0, busyUntil = 0;
function syncBusy() { document.documentElement.classList.toggle('busy', !!document.querySelector('.ov, .menu.open') || Date.now() < busyUntil); }   // only pauses the slow ambient glow
function holdBusy(ms) { busyUntil = Date.now() + ms; syncBusy(); setTimeout(syncBusy, ms + 30); }
function initFaq() {   // FAQ answers open and close with a smooth height + fade
  const ease = 'cubic-bezier(.32,.72,0,1)', still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  document.querySelectorAll('.about details').forEach(d => {
    const sum = d.querySelector('summary'), ans = el('div', 'ans');
    [...d.childNodes].forEach(n => { if (n !== sum) ans.append(n); });
    d.append(ans);
    let anim = null;
    sum.addEventListener('click', e => {
      e.preventDefault();
      const opening = !d.open || d.dataset.closing === '1';
      const from = anim ? ans.getBoundingClientRect().height : (d.open ? ans.offsetHeight : 0);
      const fromO = anim ? +getComputedStyle(ans).opacity : (d.open ? 1 : 0);
      if (anim) anim.cancel();
      d.dataset.closing = opening ? '' : '1';
      if (opening) d.open = true;
      const to = opening ? ans.scrollHeight : 0;
      const a = anim = ans.animate([{ height: from + 'px', opacity: fromO }, { height: to + 'px', opacity: opening ? 1 : 0 }], { duration: still ? 0 : opening ? 460 : 380, easing: ease, fill: 'forwards' });
      a.onfinish = () => { if (anim === a) anim = null; if (!opening) d.open = false; delete d.dataset.closing; a.cancel(); };
    });
  });
}
function setOffline(off) {
  if (state.offline === off) return;
  state.offline = off;
  if (off) { document.querySelectorAll('.ov').forEach(o => o.remove()); state.openId = null; render(); }   // nothing stale stays on screen
  else patchCards();
}
async function refresh() {
  if (!navigator.onLine) return setOffline(true);
  if (busy) return; busy = true;
  $('#refresh').classList.add('spin');
  try { await loadRates(); setOffline(!navigator.onLine); }
  catch (e) {
    if (e.message === 'offline') setOffline(true);   // connected, but no source is reachable
    else state.status = Object.keys(state.prices).length ? 'partial' : 'fail';
  }
  busy = false; $('#refresh').classList.remove('spin');
  patchCards();
  if (state.updated && !state.offline) warmUp();
  if (state.status === 'ok') retryN = 0;
  else if (navigator.onLine && !retryT) { retryN = Math.min(retryN + 1, 4); retryT = setTimeout(() => { retryT = 0; if (!document.hidden) refresh(); }, retryN * 5000); }   // retry soon instead of waiting 30 s
}
(function boot() {
  const ua = navigator.userAgent;
  if (/Chrom/.test(ua) && !/iPhone|iPad|Android.*Firefox/.test(ua)) document.documentElement.classList.add('refract');
  applyTheme(); applyLang(); buildMenu(); render(); initFaq(); intro();
  $('#refresh').onclick = refresh;
  $('#note').onclick = () => { const n = $('#note'); n.dataset.d = n.dataset.d ? '' : '1'; updateChrome(); };   // tap the note: per-source diagnostics
  new MutationObserver(syncBusy).observe(document.body, { childList: true });
  $('#btnAdd').onclick = openAdd;
  $('#btnConv').onclick = openConverter;
  $('#btnMenu').onclick = e => { e.stopPropagation(); toggleMenu(); };
  document.addEventListener('click', e => { if (!e.target.closest('#menu')) toggleMenu(false); });
  setInterval(() => { $('#ago').textContent = agoText(); }, 20000);
  setInterval(() => { if (!document.hidden) refresh(); }, CONFIG.REFRESH_MS);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - state.updated > CONFIG.REFRESH_MS) refresh(); });
  addEventListener('offline', () => setOffline(true));
  addEventListener('online', refresh);
  setInterval(() => { if (state.offline && navigator.onLine && !document.hidden) refresh(); }, 5000);   // recover quickly
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
    navigator.serviceWorker.ready.then(async () => {   // keep the flags of the chosen currencies for offline use
      const cache = await caches.open('irc-assets');
      for (const id of state.ids) {
        const a = byId[id]; if (a.type !== 'fiat') continue;
        const u = `https://flagcdn.com/w80/${a.cc}.png`;
        if (!(await cache.match(u))) cache.add(u).catch(() => {});
      }
    });
  }
  refresh();
  setTimeout(warmUp, 1500);   // charts of the saved prices start loading right away
  tgjuHistory('price_dollar_rl').catch(() => {});
  window.IRC = { state, ASSETS, keys: () => state.tgjuKeys, timing }; // debugging: IRC.keys() lists tgju keys
})();