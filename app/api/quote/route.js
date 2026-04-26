// app/api/quote/route.js
// Uses free NSE India + Yahoo Finance — zero API keys needed

import { getServerSession } from "next-auth";
import { getEnrichedQuotes, getIndexData, getNifty50Live, getMidcapLive, getSmallcapLive } from "@/lib/marketdata";
import { STOCKS, mockQuote } from "@/lib/stocks";

export const revalidate = 60; // Next.js cache: revalidate every 60s

export async function GET(req) {
  const session = await getServerSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const index = searchParams.get("index") || "all";
  const mode = searchParams.get("mode") || "watchlist"; // watchlist | full

  try {
    // Mode: full — pull live constituents straight from NSE index feed
    if (mode === "full") {
      let quotes = [];
      if (index === "nifty50") quotes = await getNifty50Live();
      else if (index === "midcap") quotes = await getMidcapLive();
      else if (index === "smallcap") quotes = await getSmallcapLive();
      else {
        const [n, m, s] = await Promise.all([getNifty50Live(), getMidcapLive(), getSmallcapLive()]);
        quotes = [
          ...n.map((q) => ({ ...q, index: "nifty50" })),
          ...m.map((q) => ({ ...q, index: "midcap" })),
          ...s.map((q) => ({ ...q, index: "smallcap" })),
        ];
      }
      // Add RSI/score/signal (this makes extra Yahoo calls per stock — use watchlist mode for speed)
      return Response.json({ quotes, source: "NSE-live", indexData: null });
    }

    // Mode: watchlist — enrich only the stocks in lib/stocks.js (faster)
    const watchlist = index === "all" ? STOCKS : STOCKS.filter((s) => s.index === index);
    const symbols = watchlist.map((s) => s.sym);

    // Fetch index headline data in parallel
    const [enriched, indexData] = await Promise.all([
      getEnrichedQuotes(symbols),
      getIndexData(),
    ]);

    // Merge enriched quotes with static stock metadata (name, sector, index tag)
    const quotes = enriched.map((q) => {
      const meta = watchlist.find((s) => s.sym === q.sym) || {};
      return { ...meta, ...q };
    });

    // Add any symbols that failed to fetch (show as stale mock)
    const fetched = new Set(enriched.map((q) => q.sym));
    watchlist.forEach((s) => {
      if (!fetched.has(s.sym)) quotes.push({ ...mockQuote(s), stale: true });
    });

    return Response.json({ quotes, source: "NSE+Yahoo", indexData });
  } catch (err) {
    console.error("Quote route error:", err.message);
    // Full fallback to mock data if all APIs fail
    const watchlist = index === "all" ? STOCKS : STOCKS.filter((s) => s.index === index);
    return Response.json({ quotes: watchlist.map(mockQuote), source: "mock", error: err.message });
  }
}
