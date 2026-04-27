// lib/ai.js
// Multi-provider AI — set AI_PROVIDER in your .env to switch
// Supported: gemini (default, free) | grok | groq

const PROVIDER = process.env.AI_PROVIDER || "gemini";

const SYSTEM_PROMPT = `You are BharatScreen AI, an expert Indian stock market analyst specialising in NSE/BSE equities.
You give concise, actionable buy/hold/sell advice grounded in technical analysis (RSI, MACD, moving averages),
fundamentals (P/E, EPS growth, promoter holding, debt), and macro factors (RBI policy, FII/DII flows, sector rotation).
Always mention: signal strength, key risk, and a stop-loss % suggestion.
Keep responses under 180 words. Use ₹ for Indian prices. Be direct and specific.`;

// ── Gemini (Google AI Studio — completely free) ────────────────────────────
async function callGemini(prompt) {
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { maxOutputTokens: 1500, temperature: 0.4 },
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Gemini error ${res.status}: ${err}`);
  }
  const data = await res.json();
  return data.candidates?.[0]?.content?.parts?.map(p => p.text).join("\\n") || "No response from Gemini.";
}

// ── Grok (xAI — $25 free credits on signup) ───────────────────────────────
async function callGrok(prompt) {
  const model = process.env.GROK_MODEL || "grok-3-mini";
  const res = await fetch("https://api.x.ai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.GROK_API_KEY}`,
    },
    body: JSON.stringify({
      model,
      max_tokens: 500,
      temperature: 0.4,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: prompt },
      ],
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Grok error ${res.status}: ${err}`);
  }
  const data = await res.json();
  return data.choices?.[0]?.message?.content || "No response from Grok.";
}

// ── Groq (free, very fast — Llama/Mixtral models) ─────────────────────────
async function callGroq(prompt) {
  const model = process.env.GROQ_MODEL || "llama-3.1-70b-versatile";
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model,
      max_tokens: 500,
      temperature: 0.4,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: prompt },
      ],
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Groq error ${res.status}: ${err}`);
  }
  const data = await res.json();
  return data.choices?.[0]?.message?.content || "No response from Groq.";
}

// ── Router ─────────────────────────────────────────────────────────────────
async function callAI(prompt) {
  switch (PROVIDER) {
    case "grok":  return callGrok(prompt);
    case "groq":  return callGroq(prompt);
    case "gemini":
    default:      return callGemini(prompt);
  }
}

// ── Public API ─────────────────────────────────────────────────────────────
export async function analyzeStock({ symbol, name, price, change, rsi, score, signal, sector }) {
  const prompt = `Analyse ${symbol} (${name}): LTP ₹${price}, change ${change}%, RSI ${rsi}, AI score ${score}/100, sector ${sector}. Current signal: ${signal}. Should I buy, hold or sell? Give brief technical + fundamental reasoning and key risk.`;
  return callAI(prompt);
}

export async function marketOverview({ buySignals, sellSignals, holdSignals }) {
  const prompt = `Today's screener results — BUY signals: ${buySignals?.join(", ") || "none"}; HOLD: ${holdSignals?.join(", ") || "none"}; SELL: ${sellSignals?.join(", ") || "none"}.
Give me: (1) overall market read for Indian equities today, (2) strongest opportunity, (3) biggest risk to watch.`;
  return callAI(prompt);
}
