// lib/broker.js
// Central broker abstraction — swap ACTIVE_BROKER env var to switch providers

const BROKER = process.env.ACTIVE_BROKER || "upstox";

// ─── Upstox helpers ──────────────────────────────────────────────────────────

async function upstoxQuote(symbols) {
  // symbols: array of NSE instrument keys e.g. ["NSE_EQ|INE002A01018"]
  const keys = symbols.join(",");
  const res = await fetch(
    `https://api.upstox.com/v2/market-quote/ltp?instrument_key=${keys}`,
    {
      headers: {
        Authorization: `Bearer ${process.env.UPSTOX_ACCESS_TOKEN}`,
        Accept: "application/json",
      },
    }
  );
  if (!res.ok) throw new Error(`Upstox quote failed: ${res.status}`);
  return res.json();
}

async function upstoxPlaceOrder({ symbol, qty, type, variety, price }) {
  const body = {
    quantity: qty,
    product: "D", // D = Delivery (CNC), I = Intraday (MIS)
    validity: "DAY",
    price: variety === "LIMIT" ? price : 0,
    tag: "bharatscreen",
    instrument_token: symbol, // NSE_EQ|ISIN format
    order_type: variety === "LIMIT" ? "LIMIT" : "MARKET",
    transaction_type: type, // BUY or SELL
    disclosed_quantity: 0,
    trigger_price: 0,
    is_amo: false,
  };
  const res = await fetch("https://api.upstox.com/v2/order/place", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.UPSTOX_ACCESS_TOKEN}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Upstox order failed: ${res.status}`);
  return res.json();
}

async function upstoxPortfolio() {
  const res = await fetch("https://api.upstox.com/v2/portfolio/long-term-holdings", {
    headers: {
      Authorization: `Bearer ${process.env.UPSTOX_ACCESS_TOKEN}`,
      Accept: "application/json",
    },
  });
  if (!res.ok) throw new Error(`Upstox portfolio failed: ${res.status}`);
  return res.json();
}

// ─── Angel One helpers ───────────────────────────────────────────────────────

async function angelQuote(tokens) {
  // tokens: { NSE: ["2885", "1594"] } — token numbers per exchange
  const res = await fetch(
    "https://apiconnect.angelbroking.com/rest/secure/angelbroking/market/v1/quote/",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.ANGEL_JWT_TOKEN}`,
        "Content-Type": "application/json",
        Accept: "application/json",
        "X-UserType": "USER",
        "X-SourceID": "WEB",
        "X-ClientLocalIP": "127.0.0.1",
        "X-ClientPublicIP": "127.0.0.1",
        "X-MACAddress": "00:00:00:00:00:00",
        "X-PrivateKey": process.env.ANGEL_API_KEY,
      },
      body: JSON.stringify({ mode: "FULL", exchangeTokens: tokens }),
    }
  );
  if (!res.ok) throw new Error(`Angel One quote failed: ${res.status}`);
  return res.json();
}

async function angelPlaceOrder({ symbol, token, qty, type, variety, price, exchange }) {
  const body = {
    variety: variety === "LIMIT" ? "NORMAL" : "NORMAL",
    tradingsymbol: symbol,
    symboltoken: token,
    transactiontype: type,
    exchange: exchange || "NSE",
    ordertype: variety === "LIMIT" ? "LIMIT" : "MARKET",
    producttype: "DELIVERY",
    duration: "DAY",
    price: variety === "LIMIT" ? String(price) : "0",
    squareoff: "0",
    stoploss: "0",
    quantity: String(qty),
  };
  const res = await fetch(
    "https://apiconnect.angelbroking.com/rest/secure/angelbroking/order/v1/placeOrder",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.ANGEL_JWT_TOKEN}`,
        "Content-Type": "application/json",
        Accept: "application/json",
        "X-PrivateKey": process.env.ANGEL_API_KEY,
        "X-UserType": "USER",
        "X-SourceID": "WEB",
        "X-ClientLocalIP": "127.0.0.1",
        "X-ClientPublicIP": "127.0.0.1",
        "X-MACAddress": "00:00:00:00:00:00",
      },
      body: JSON.stringify(body),
    }
  );
  if (!res.ok) throw new Error(`Angel One order failed: ${res.status}`);
  return res.json();
}

async function angelPortfolio() {
  const res = await fetch(
    "https://apiconnect.angelbroking.com/rest/secure/angelbroking/portfolio/v1/getHolding",
    {
      headers: {
        Authorization: `Bearer ${process.env.ANGEL_JWT_TOKEN}`,
        "Content-Type": "application/json",
        Accept: "application/json",
        "X-PrivateKey": process.env.ANGEL_API_KEY,
        "X-UserType": "USER",
        "X-SourceID": "WEB",
        "X-ClientLocalIP": "127.0.0.1",
        "X-ClientPublicIP": "127.0.0.1",
        "X-MACAddress": "00:00:00:00:00:00",
      },
    }
  );
  if (!res.ok) throw new Error(`Angel One portfolio failed: ${res.status}`);
  return res.json();
}

// ─── Unified exports ─────────────────────────────────────────────────────────

export async function getQuotes(symbols) {
  if (BROKER === "angelone") return angelQuote(symbols);
  return upstoxQuote(symbols);
}

export async function placeOrder(params) {
  if (BROKER === "angelone") return angelPlaceOrder(params);
  return upstoxPlaceOrder(params);
}

export async function getPortfolio() {
  if (BROKER === "angelone") return angelPortfolio();
  return upstoxPortfolio();
}

export { BROKER };
