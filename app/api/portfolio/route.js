// app/api/portfolio/route.js
import { getServerSession } from "next-auth";
import { getPortfolio, BROKER } from "@/lib/broker";

export async function GET() {
  const session = await getServerSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const hasToken =
    process.env.UPSTOX_ACCESS_TOKEN && process.env.UPSTOX_ACCESS_TOKEN !== "your_upstox_access_token";

  if (!hasToken) {
    // Return sample portfolio for demo
    return Response.json({
      source: "demo",
      holdings: [
        { sym: "RELIANCE", name: "Reliance Industries", qty: 10, avg: 2720, ltp: 2891.5, sector: "Energy" },
        { sym: "HDFCBANK", name: "HDFC Bank", qty: 15, avg: 1540, ltp: 1612.3, sector: "Banking" },
        { sym: "TCS", name: "Tata Consultancy Services", qty: 5, avg: 3810, ltp: 3742, sector: "IT" },
        { sym: "SUNPHARMA", name: "Sun Pharmaceutical", qty: 20, avg: 1620, ltp: 1743.8, sector: "Pharma" },
        { sym: "INFY", name: "Infosys", qty: 12, avg: 1550, ltp: 1478.6, sector: "IT" },
      ],
    });
  }

  try {
    const data = await getPortfolio();
    let holdings = [];

    if (BROKER === "upstox") {
      holdings = (data?.data || []).map((h) => ({
        sym: h.tradingsymbol,
        name: h.company_name || h.tradingsymbol,
        qty: h.quantity,
        avg: h.average_price,
        ltp: h.last_price,
        sector: "—",
        pnl: h.pnl,
      }));
    } else if (BROKER === "angelone") {
      holdings = (data?.data || []).map((h) => ({
        sym: h.tradingsymbol,
        name: h.symbolname || h.tradingsymbol,
        qty: h.quantity,
        avg: h.averageprice,
        ltp: h.ltp,
        sector: "—",
        pnl: h.profitandloss,
      }));
    }

    return Response.json({ source: "live", broker: BROKER, holdings });
  } catch (err) {
    console.error("Portfolio error:", err.message);
    return Response.json({ error: err.message }, { status: 500 });
  }
}
