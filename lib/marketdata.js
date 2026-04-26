// lib/marketdata.js
// Free Indian stock market data — zero signup, zero API keys
// Sources: NSE India → Yahoo Finance (fallback) → Groww (fallback)

// NSE requires browser-like headers to avoid 401
const NSE_HEADERS = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  "Accept": "application/json, text/plain, */*",
  "Accept-Language": "en-US,en;q=0.9",
  "Accept-Encoding": "gzip, deflate, br",
  "Referer": "https://www.nseindia.com/",
  "Origin": "https://www.nseindia.com",
  "Connection": "keep-alive",
};

// ── NSE India (no auth, ~1 min delay) ────────────────────────────────────────
// NSE requires a session cookie — we get it by first hitting the homepage
let nseSession = { cookie: "", expires: 0 };

async function getNSECookie() {
  if (Date.now() < nseSession.expires) return nseSession.cookie;
  try {
    const res = await fetch("https://www.nseindia.com/", {
      headers: NSE_HEADERS,
      signal: AbortSignal.timeout(5000),
    });
    const cookies = res.headers.get("set-cookie") || "";
    // Extract the key session cookies NSE needs
    const relevant = cookies
      .split(",")
      .map((c) => c.split(";")[0].trim())
      .filter((c) => c.includes("=") && !c.startsWith("Path") && !c.startsWith("Domain"))
      .join("; ");
    nseSession = { cookie: relevant, expires: Date.now() + 5 * 60 * 1000 }; // 5 min TTL
    return relevant;
  } catch {
    return "";
  }
}

async function fetchNSEQuote(symbol) {
  const cookie = await getNSECookie();
  const url = `https://www.nseindia.com/api/quote-equity?symbol=${encodeURIComponent(symbol)}`;
  const res = await fetch(url, {
    headers: { ...NSE_HEADERS, Cookie: cookie },
    signal: AbortSignal.timeout(6000),
  });
  if (!res.ok) throw new Error(`NSE ${symbol}: ${res.status}`);
  const data = await res.json();
  const pd = data.priceInfo;
  return {
    sym: symbol,
    ltp: pd.lastPrice,
    open: pd.open,
    high: pd.intraDayHighLow?.max || pd.weekHighLow?.max,
    low: pd.intraDayHighLow?.min || pd.weekHighLow?.min,
    prev: pd.previousClose,
    chg: pd.change,
    chgPct: pd.pChange,
    vol: data.marketDeptOrderBook?.totalTradedVolume || 0,
    source: "NSE",
  };
}

async function fetchNSEIndex(indexName) {
  // indexName: "NIFTY 50" | "NIFTY MIDCAP 100" | "NIFTY SMLCAP 100"
  const cookie = await getNSECookie();
  const url = `https://www.nseindia.com/api/allIndices`;
  const res = await fetch(url, {
    headers: { ...NSE_HEADERS, Cookie: cookie },
    signal: AbortSignal.timeout(6000),
  });
  if (!res.ok) throw new Error(`NSE indices: ${res.status}`);
  const data = await res.json();
  return (data.data || []).find((i) => i.index === indexName) || null;
}

// Get all Nifty 50 constituents with live quotes from NSE
async function fetchNSEIndexQuotes(indexSymbol) {
  // indexSymbol: "NIFTY 50" | "NIFTY MIDCAP 100" | "NIFTY SMLCAP 100"
  const cookie = await getNSECookie();
  const encoded = encodeURIComponent(indexSymbol);
  const url = `https://www.nseindia.com/api/equity-stockIndices?index=${encoded}`;
  const res = await fetch(url, {
    headers: { ...NSE_HEADERS, Cookie: cookie },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`NSE index quotes: ${res.status}`);
  const data = await res.json();
  return (data.data || [])
    .filter((s) => s.symbol !== indexSymbol) // remove the index row itself
    .map((s) => ({
      sym: s.symbol,
      ltp: s.lastPrice,
      open: s.open,
      high: s.dayHigh,
      low: s.dayLow,
      prev: s.previousClose,
      chg: s.change,
      chgPct: s.pChange,
      vol: s.totalTradedVolume,
      yearHigh: s.yearHigh,
      yearLow: s.yearLow,
      source: "NSE",
    }));
}

// ── Yahoo Finance (no auth, ~15 min delay) ────────────────────────────────────
async function fetchYahooQuotes(symbols) {
  // Yahoo uses ".NS" suffix for NSE stocks
  const tickers = symbols.map((s) => s + ".NS").join(",");
  const url = `https://query1.finance.yahoo.com/v7/finance/quote?symbols=${tickers}&fields=regularMarketPrice,regularMarketChange,regularMarketChangePercent,regularMarketVolume,regularMarketOpen,regularMarketDayHigh,regularMarketDayLow,regularMarketPreviousClose`;
  const res = await fetch(url, {
    headers: { "User-Agent": "Mozilla/5.0" },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`Yahoo Finance: ${res.status}`);
  const data = await res.json();
  return (data.quoteResponse?.result || []).map((q) => ({
    sym: q.symbol.replace(".NS", ""),
    ltp: q.regularMarketPrice,
    open: q.regularMarketOpen,
    high: q.regularMarketDayHigh,
    low: q.regularMarketDayLow,
    prev: q.regularMarketPreviousClose,
    chg: q.regularMarketChange,
    chgPct: q.regularMarketChangePercent,
    vol: q.regularMarketVolume,
    source: "Yahoo",
  }));
}

// Yahoo historical OHLC (for RSI/MACD calculation)
async function fetchYahooHistory(symbol, days = 30) {
  const to = Math.floor(Date.now() / 1000);
  const from = to - days * 86400;
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${symbol}.NS?period1=${from}&period2=${to}&interval=1d`;
  const res = await fetch(url, {
    headers: { "User-Agent": "Mozilla/5.0" },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`Yahoo history ${symbol}: ${res.status}`);
  const data = await res.json();
  const timestamps = data.chart?.result?.[0]?.timestamp || [];
  const closes = data.chart?.result?.[0]?.indicators?.quote?.[0]?.close || [];
  return timestamps.map((t, i) => ({ date: new Date(t * 1000).toISOString().slice(0, 10), close: closes[i] })).filter((d) => d.close !== null);
}

// ── Technical indicators ──────────────────────────────────────────────────────
function calcRSI(closes, period = 14) {
  if (closes.length < period + 1) return 50;
  let gains = 0, losses = 0;
  for (let i = closes.length - period; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff > 0) gains += diff;
    else losses -= diff;
  }
  const avgGain = gains / period;
  const avgLoss = losses / period;
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return Math.round(100 - 100 / (1 + rs));
}

function calcSMA(closes, period) {
  if (closes.length < period) return null;
  return closes.slice(-period).reduce((a, b) => a + b, 0) / period;
}

function calcAIScore({ rsi, chgPct, sma20, sma50, ltp }) {
  let score = 50;
  // RSI contribution
  if (rsi < 30) score += 20;
  else if (rsi < 45) score += 10;
  else if (rsi > 70) score -= 20;
  else if (rsi > 60) score -= 5;
  // Momentum
  if (chgPct > 2) score += 10;
  else if (chgPct > 0.5) score += 5;
  else if (chgPct < -2) score -= 10;
  else if (chgPct < -0.5) score -= 5;
  // Price vs moving averages
  if (sma20 && ltp > sma20) score += 8;
  if (sma50 && ltp > sma50) score += 7;
  if (sma20 && ltp < sma20) score -= 8;
  if (sma50 && ltp < sma50) score -= 7;
  return Math.max(0, Math.min(100, Math.round(score)));
}

function calcSignal(score, rsi) {
  if (score >= 68 && rsi < 72) return "BUY";
  if (score <= 40 || rsi > 78) return "SELL";
  return "HOLD";
}

// ── Main export: get enriched quotes for a list of symbols ────────────────────
export async function getEnrichedQuotes(symbols) {
  const results = [];

  // Try NSE first for each symbol; fall back to Yahoo batch
  let yahooNeeded = [];
  const nseResults = {};

  await Promise.allSettled(
    symbols.map(async (sym) => {
      try {
        const q = await fetchNSEQuote(sym);
        nseResults[sym] = q;
      } catch {
        yahooNeeded.push(sym);
      }
    })
  );

  // Yahoo batch for anything NSE missed
  let yahooResults = {};
  if (yahooNeeded.length > 0) {
    try {
      const yq = await fetchYahooQuotes(yahooNeeded);
      yq.forEach((q) => (yahooResults[q.sym] = q));
    } catch (e) {
      console.error("Yahoo fallback failed:", e.message);
    }
  }

  // For each symbol, fetch history to compute RSI/SMA (Yahoo is fine for this)
  await Promise.allSettled(
    symbols.map(async (sym) => {
      const base = nseResults[sym] || yahooResults[sym];
      if (!base) return;
      let rsi = 50, sma20 = null, sma50 = null;
      try {
        const history = await fetchYahooHistory(sym, 60);
        const closes = history.map((d) => d.close);
        rsi = calcRSI(closes);
        sma20 = calcSMA(closes, 20);
        sma50 = calcSMA(closes, 50);
      } catch { /* keep defaults */ }
      const score = calcAIScore({ rsi, chgPct: base.chgPct, sma20, sma50, ltp: base.ltp });
      results.push({ ...base, rsi, sma20: sma20 ? +sma20.toFixed(2) : null, sma50: sma50 ? +sma50.toFixed(2) : null, score, signal: calcSignal(score, rsi) });
    })
  );

  return results;
}

// Get index-level data (Nifty 50, Midcap, Smallcap headline numbers)
export async function getIndexData() {
  try {
    const [n50, mid, sml] = await Promise.all([
      fetchNSEIndex("NIFTY 50"),
      fetchNSEIndex("NIFTY MIDCAP 100"),
      fetchNSEIndex("NIFTY SMLCAP 100"),
    ]);
    return {
      nifty50: { value: n50?.last, chg: n50?.variation, chgPct: n50?.percentChange },
      midcap: { value: mid?.last, chg: mid?.variation, chgPct: mid?.percentChange },
      smallcap: { value: sml?.last, chg: sml?.variation, chgPct: sml?.percentChange },
    };
  } catch (e) {
    console.error("Index data error:", e.message);
    return null;
  }
}

// Get full Nifty 50 constituents live from NSE (replaces the static stock list)
export async function getNifty50Live() {
  return fetchNSEIndexQuotes("NIFTY 50");
}

export async function getMidcapLive() {
  return fetchNSEIndexQuotes("NIFTY MIDCAP 100");
}

export async function getSmallcapLive() {
  return fetchNSEIndexQuotes("NIFTY SMLCAP 100");
}

export { fetchYahooHistory, calcRSI, calcSMA, calcAIScore, calcSignal };
