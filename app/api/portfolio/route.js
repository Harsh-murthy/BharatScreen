// app/api/portfolio/route.js
import { getServerSession } from "next-auth";
import { getPortfolio, BROKER } from "@/lib/broker";

export async function GET() {
  const session = await getServerSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const hasToken =
    process.env.UPSTOX_ACCESS_TOKEN && process.env.UPSTOX_ACCESS_TOKEN !== "your_upstox_access_token";

  if (!hasToken) {
    const { getSimulatedPortfolio } = await import("@/lib/simulatedDB");
    return Response.json({
      source: "demo",
      holdings: getSimulatedPortfolio(),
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
