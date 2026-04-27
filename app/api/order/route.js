// app/api/order/route.js
import { getServerSession } from "next-auth";
import { placeOrder, BROKER } from "@/lib/broker";
import { STOCKS } from "@/lib/stocks";

const MAX_ORDER_VALUE = parseInt(process.env.MAX_ORDER_VALUE || "50000");

export async function POST(req) {
  const session = await getServerSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { symbol, qty, type, variety, price } = body;

  // Basic validation
  if (!symbol || !qty || !type) {
    return Response.json({ error: "Missing required fields: symbol, qty, type" }, { status: 400 });
  }
  if (!["BUY", "SELL"].includes(type)) {
    return Response.json({ error: "type must be BUY or SELL" }, { status: 400 });
  }
  if (qty < 1 || qty > 10000) {
    return Response.json({ error: "qty must be between 1 and 10000" }, { status: 400 });
  }

  // Safety: max order value check
  if (price && qty * price > MAX_ORDER_VALUE) {
    return Response.json(
      { error: `Order value ₹${(qty * price).toLocaleString()} exceeds max allowed ₹${MAX_ORDER_VALUE.toLocaleString()}` },
      { status: 400 }
    );
  }

  const stock = STOCKS.find((s) => s.sym === symbol);
  if (!stock) return Response.json({ error: `Unknown symbol: ${symbol}` }, { status: 400 });

  // Simulate if no broker configured
  const hasToken =
    process.env.UPSTOX_ACCESS_TOKEN && process.env.UPSTOX_ACCESS_TOKEN !== "your_upstox_access_token";

  if (!hasToken) {
    const { addSimulatedOrder } = await import("@/lib/simulatedDB");
    const { mockQuote } = await import("@/lib/stocks");
    const execPrice = parseFloat(price) || mockQuote(stock).ltp;
    addSimulatedOrder(symbol, stock.name, parseInt(qty), execPrice, type, stock.sector);
    
    const orderId = "SIM" + Date.now().toString().slice(-8);
    return Response.json({
      success: true,
      orderId,
      status: "simulated",
      message: `Simulated ${type} ${qty}x ${symbol}. Connect a broker in .env to execute real orders.`,
    });
  }

  try {
    const params = {
      symbol: BROKER === "angelone" ? stock.sym : stock.upstoxKey,
      token: stock.angelToken,
      exchange: "NSE",
      qty: parseInt(qty),
      type,
      variety: variety || "MARKET",
      price: parseFloat(price || 0),
    };

    const result = await placeOrder(params);
    const orderId = result?.data?.order_id || result?.data?.orderid || "unknown";

    return Response.json({
      success: true,
      orderId,
      status: "placed",
      broker: BROKER,
      raw: result,
    });
  } catch (err) {
    console.error("Order error:", err.message);
    return Response.json({ error: err.message }, { status: 500 });
  }
}
