// lib/stocks.js
// Master list of tracked stocks with NSE instrument keys and Angel One tokens

export const STOCKS = [
  // ── Nifty 50 ──────────────────────────────────────────────────────────────
  { sym: "RELIANCE",    name: "Reliance Industries",          upstoxKey: "NSE_EQ|INE002A01018", angelToken: "2885",  sector: "Energy",   index: "nifty50" },
  { sym: "TCS",         name: "Tata Consultancy Services",    upstoxKey: "NSE_EQ|INE467B01029", angelToken: "11536", sector: "IT",       index: "nifty50" },
  { sym: "HDFCBANK",    name: "HDFC Bank",                    upstoxKey: "NSE_EQ|INE040A01034", angelToken: "1333",  sector: "Banking",  index: "nifty50" },
  { sym: "INFY",        name: "Infosys",                      upstoxKey: "NSE_EQ|INE009A01021", angelToken: "1594",  sector: "IT",       index: "nifty50" },
  { sym: "ICICIBANK",   name: "ICICI Bank",                   upstoxKey: "NSE_EQ|INE090A01021", angelToken: "4963",  sector: "Banking",  index: "nifty50" },
  { sym: "BHARTIARTL",  name: "Bharti Airtel",                upstoxKey: "NSE_EQ|INE397D01024", angelToken: "10604", sector: "Telecom",  index: "nifty50" },
  { sym: "WIPRO",       name: "Wipro",                        upstoxKey: "NSE_EQ|INE075A01022", angelToken: "3787",  sector: "IT",       index: "nifty50" },
  { sym: "MARUTI",      name: "Maruti Suzuki",                upstoxKey: "NSE_EQ|INE585B01010", angelToken: "10999", sector: "Auto",     index: "nifty50" },
  { sym: "SUNPHARMA",   name: "Sun Pharmaceutical",           upstoxKey: "NSE_EQ|INE044A01036", angelToken: "3351",  sector: "Pharma",   index: "nifty50" },
  { sym: "HINDUNILVR",  name: "Hindustan Unilever",           upstoxKey: "NSE_EQ|INE030A01027", angelToken: "1394",  sector: "FMCG",     index: "nifty50" },
  { sym: "LT",          name: "Larsen & Toubro",              upstoxKey: "NSE_EQ|INE018A01030", angelToken: "11483", sector: "Infra",    index: "nifty50" },
  { sym: "KOTAKBANK",   name: "Kotak Mahindra Bank",          upstoxKey: "NSE_EQ|INE237A01028", angelToken: "1922",  sector: "Banking",  index: "nifty50" },
  { sym: "AXISBANK",    name: "Axis Bank",                    upstoxKey: "NSE_EQ|INE238A01034", angelToken: "5900",  sector: "Banking",  index: "nifty50" },
  { sym: "BAJFINANCE",  name: "Bajaj Finance",                upstoxKey: "NSE_EQ|INE296A01024", angelToken: "317",   sector: "Finance",  index: "nifty50" },
  { sym: "TITAN",       name: "Titan Company",                upstoxKey: "NSE_EQ|INE280A01028", angelToken: "3506",  sector: "Consumer", index: "nifty50" },
  // ── Midcap ────────────────────────────────────────────────────────────────
  { sym: "PERSISTENT",  name: "Persistent Systems",           upstoxKey: "NSE_EQ|INE262H01021", angelToken: "18365", sector: "IT",       index: "midcap"  },
  { sym: "KALYANKJIL",  name: "Kalyan Jewellers",             upstoxKey: "NSE_EQ|INE303R01014", angelToken: "20740", sector: "Consumer", index: "midcap"  },
  { sym: "DIXON",       name: "Dixon Technologies",           upstoxKey: "NSE_EQ|INE935N01020", angelToken: "20070", sector: "Electronics", index: "midcap" },
  { sym: "BRIGADE",     name: "Brigade Enterprises",          upstoxKey: "NSE_EQ|INE791I01019", angelToken: "3496",  sector: "Realty",   index: "midcap"  },
  { sym: "ABCAPITAL",   name: "Aditya Birla Capital",         upstoxKey: "NSE_EQ|INE674K01013", angelToken: "18462", sector: "Finance",  index: "midcap"  },
  // ── Smallcap ──────────────────────────────────────────────────────────────
  { sym: "RAILVIKAS",   name: "Rail Vikas Nigam",             upstoxKey: "NSE_EQ|INE415G01027", angelToken: "19234", sector: "Infra",    index: "smallcap" },
  { sym: "IRFC",        name: "Indian Railway Finance Corp",  upstoxKey: "NSE_EQ|INE053F01010", angelToken: "19260", sector: "Finance",  index: "smallcap" },
  { sym: "HFCL",        name: "HFCL Limited",                 upstoxKey: "NSE_EQ|INE158A01026", angelToken: "1632",  sector: "Telecom",  index: "smallcap" },
  { sym: "ASTRAZEN",    name: "AstraZeneca Pharma India",     upstoxKey: "NSE_EQ|INE203A01020", angelToken: "524",   sector: "Pharma",   index: "smallcap" },
  { sym: "PNCINFRA",    name: "PNC Infratech",                upstoxKey: "NSE_EQ|INE195J01029", angelToken: "17487", sector: "Infra",    index: "smallcap" },
];

// Calculate AI signal based on simulated technical indicators
// In production replace with real RSI/MACD calculations from OHLC data
export function computeSignal({ rsi, change, score }) {
  if (score >= 70 && rsi < 70) return "BUY";
  if (score < 45 || rsi > 75) return "SELL";
  return "HOLD";
}

export function mockQuote(stock) {
  const base = { RELIANCE: 2891.5, TCS: 3742, HDFCBANK: 1612.3, INFY: 1478.6, ICICIBANK: 1223.4, BHARTIARTL: 1689, WIPRO: 487.2, MARUTI: 11842, SUNPHARMA: 1743.8, HINDUNILVR: 2241, LT: 3621, KOTAKBANK: 1812, AXISBANK: 1122, BAJFINANCE: 7214, TITAN: 3342, PERSISTENT: 5621, KALYANKJIL: 512.4, DIXON: 13422, BRIGADE: 1122, ABCAPITAL: 183.6, RAILVIKAS: 488.5, IRFC: 211.3, HFCL: 67.3, ASTRAZEN: 7841, PNCINFRA: 342.8 };
  const ltp = base[stock.sym] || 1000;
  const chg = parseFloat(((Math.random() - 0.48) * 3).toFixed(2));
  const rsi = Math.round(30 + Math.random() * 45);
  const score = Math.round(30 + Math.random() * 60);
  return { ...stock, ltp: parseFloat((ltp * (1 + chg / 100)).toFixed(2)), chg, rsi, score, signal: computeSignal({ rsi, change: chg, score }), vol: (Math.random() * 50 + 5).toFixed(1) + "L" };
}
