// app/api/ai/route.js
import { getServerSession } from "next-auth";
import { analyzeStock, marketOverview } from "@/lib/ai";

export async function POST(req) {
  const session = await getServerSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { type, ...params } = body;

  try {
    let result;
    if (type === "stock") {
      result = await analyzeStock(params);
    } else if (type === "overview") {
      result = await marketOverview(params);
    } else {
      return Response.json({ error: "type must be stock or overview" }, { status: 400 });
    }
    return Response.json({ result });
  } catch (err) {
    console.error("AI error:", err.message);
    return Response.json({ error: err.message }, { status: 500 });
  }
}
