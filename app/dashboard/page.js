"use client";
import { useSession, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useRef, useCallback } from "react";
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid
} from "recharts";

// ── helpers ──────────────────────────────────────────────────────────────────
const fmt = (n) => Number(n).toLocaleString("en-IN", { maximumFractionDigits: 2 });
const fmtCr = (n) => `₹${(n / 100000).toFixed(2)}L`;

function Badge({ signal }) {
  const cls = { BUY: "badge-buy", HOLD: "badge-hold", SELL: "badge-sell" }[signal] || "badge-hold";
  return <span className={`${cls} text-xs font-medium px-2 py-0.5 rounded-full`}>{signal}</span>;
}

function Pill({ children, active, onClick }) {
  return (
    <button onClick={onClick} className={`px-4 py-1.5 rounded-full text-xs font-medium border transition-colors ${active ? "bg-[#1a7f5a] border-[#1a7f5a] text-white" : "border-white/10 text-white/50 hover:border-white/30"}`}>
      {children}
    </button>
  );
}

const TABS = ["Screener", "Portfolio", "Orders", "Broker"];

// ── main component ────────────────────────────────────────────────────────────
export default function Dashboard() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [tab, setTab] = useState("Screener");
  const [stocks, setStocks] = useState([]);
  const [filter, setFilter] = useState("all");
  const [sigFilter, setSigFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [polling, setPolling] = useState(false);
  const [pollInterval, setPollInterval] = useState(15000);
  const [dataSource, setDataSource] = useState("—");
  const [lastPoll, setLastPoll] = useState(null);
  const [pollCount, setPollCount] = useState(0);
  const pollRef = useRef(null);

  const [portfolio, setPortfolio] = useState([]);
  const [orders, setOrders] = useState([]);
  const [aiMsg, setAiMsg] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [orderForm, setOrderForm] = useState({ symbol: "", qty: 1, type: "BUY", variety: "MARKET", price: "" });
  const [orderMsg, setOrderMsg] = useState("");
  const [brokerStatus, setBrokerStatus] = useState("Not configured");
  const [pfHistory] = useState([
    { day: "20 Apr", value: 520000 }, { day: "21 Apr", value: 528000 },
    { day: "22 Apr", value: 524000 }, { day: "23 Apr", value: 551000 },
    { day: "24 Apr", value: 563000 }, { day: "25 Apr", value: 572000 },
    { day: "26 Apr", value: 584230 },
  ]);

  // redirect if not logged in
  useEffect(() => {
    if (status === "unauthenticated") router.push("/login");
  }, [status, router]);

  const fetchQuotes = useCallback(async () => {
    try {
      const res = await fetch(`/api/quote?index=${filter}`);
      const data = await res.json();
      if (data.quotes) {
        setStocks(data.quotes);
        setDataSource(data.source === "live" ? `Live · ${data.broker}` : "Simulated");
        setLastPoll(new Date().toTimeString().slice(0, 8));
        setPollCount((c) => c + 1);
      }
    } catch (e) { console.error(e); }
  }, [filter]);

  const fetchPortfolio = useCallback(async () => {
    try {
      const res = await fetch("/api/portfolio");
      const data = await res.json();
      if (data.holdings) setPortfolio(data.holdings);
    } catch (e) { console.error(e); }
  }, []);

  useEffect(() => { fetchQuotes(); fetchPortfolio(); }, [filter]);

  const startPolling = () => {
    if (polling) return;
    setPolling(true);
    fetchQuotes();
    pollRef.current = setInterval(fetchQuotes, pollInterval);
  };

  const stopPolling = () => {
    setPolling(false);
    clearInterval(pollRef.current);
  };

  useEffect(() => {
    if (polling) { clearInterval(pollRef.current); pollRef.current = setInterval(fetchQuotes, pollInterval); }
  }, [pollInterval, fetchQuotes]);

  useEffect(() => () => clearInterval(pollRef.current), []);

  const runAI = async (type, params) => {
    setAiLoading(true); setAiMsg("");
    try {
      const res = await fetch("/api/ai", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type, ...params }) });
      const data = await res.json();
      setAiMsg(data.result || data.error || "No response");
    } catch (e) { setAiMsg("AI error: " + e.message); }
    setAiLoading(false);
  };

  const placeOrder = async () => {
    const { symbol, qty, type, variety, price } = orderForm;
    if (!symbol) { setOrderMsg("Select a symbol"); return; }
    setOrderMsg("Placing order…");
    try {
      const res = await fetch("/api/order", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ symbol, qty: parseInt(qty), type, variety, price: parseFloat(price) || 0 }) });
      const data = await res.json();
      if (data.success) {
        const stock = stocks.find((s) => s.sym === symbol);
        setOrders((prev) => [{ time: new Date().toTimeString().slice(0, 8), symbol, type, qty, price: stock?.ltp || price, status: data.status, orderId: data.orderId }, ...prev]);
        setOrderMsg(`✓ ${data.status === "simulated" ? "Simulated" : "Executed"} — ${data.orderId}`);
        fetchPortfolio();
      } else {
        setOrderMsg(`✗ ${data.error}`);
      }
    } catch (e) { setOrderMsg("Error: " + e.message); }
  };

  // derived
  const visibleStocks = stocks.filter((s) => {
    if (sigFilter !== "all" && s.signal !== sigFilter) return false;
    if (search && !s.sym.toLowerCase().includes(search.toLowerCase()) && !s.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const pfTotal = portfolio.reduce((s, h) => s + (h.ltp || h.avg) * h.qty, 0);
  const pfInvested = portfolio.reduce((s, h) => s + h.avg * h.qty, 0);
  const pfPnl = pfTotal - pfInvested;
  const buyCount = stocks.filter((s) => s.signal === "BUY").length;

  if (status === "loading") return <div className="min-h-screen bg-[#0a0d0f] flex items-center justify-center text-white/40 text-sm">Loading…</div>;
  if (!session) return null;

  return (
    <div className="min-h-screen bg-[#0a0d0f] font-sans">

      {/* Topbar */}
      <header className="border-b border-white/8 px-6 py-3 flex items-center gap-4">
        <div className="flex items-center gap-2 mr-4">
          <div className="w-6 h-6 rounded bg-[#1a7f5a] flex items-center justify-center">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
              <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" /><polyline points="16 7 22 7 22 13" />
            </svg>
          </div>
          <span className="font-semibold text-sm tracking-tight">BharatScreen</span>
        </div>

        <nav className="flex gap-1">
          {TABS.map((t) => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-4 py-1.5 rounded-lg text-sm transition-colors ${tab === t ? "bg-white/10 text-white font-medium" : "text-white/40 hover:text-white/70"}`}>{t}</button>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs">
            <span className={`w-1.5 h-1.5 rounded-full ${polling ? "bg-[#1a7f5a] pulse-dot" : "bg-white/20"}`} />
            <span className="text-white/40">{polling ? `Live · ${dataSource}` : "Paused"}</span>
            {lastPoll && <span className="text-white/20">· {lastPoll}</span>}
          </div>
          {session?.user?.image && <img src={session.user.image} alt="" className="w-7 h-7 rounded-full opacity-80" />}
          <span className="text-xs text-white/30">{session?.user?.name || "User"}</span>
          <button onClick={() => signOut()} className="ml-2 px-2 py-1 text-[10px] bg-red-900/40 text-red-400 rounded hover:bg-red-900/60 transition-colors">Logout</button>
        </div>
      </header>

      {/* Ticker */}
      <div className="border-b border-white/5 bg-white/2 overflow-hidden py-2">
        <div className="ticker-anim flex gap-8 whitespace-nowrap" style={{ width: "max-content" }}>
          {[...stocks, ...stocks].map((s, i) => (
            <span key={i} className="flex items-center gap-2 text-xs">
              <span className="font-medium text-white/70">{s.sym}</span>
              <span className="text-white/40">₹{fmt(s.ltp)}</span>
              <span className={s.chg >= 0 ? "text-[#4ade80]" : "text-red-400"}>{s.chg >= 0 ? "▲" : "▼"}{Math.abs(s.chg).toFixed(2)}%</span>
            </span>
          ))}
        </div>
      </div>

      <main className="p-6 max-w-[1400px] mx-auto">

        {/* ── SCREENER TAB ── */}
        {tab === "Screener" && (
          <div className="fade-in">
            {/* Metric cards */}
            <div className="grid grid-cols-4 gap-3 mb-6">
              {[
                { label: "Nifty 50", value: "24,117", sub: "▲ 143.2 (0.6%)", up: true },
                { label: "Midcap 100", value: "51,832", sub: "▼ 88.4 (0.17%)", up: false },
                { label: "Smallcap", value: "17,205", sub: "▲ 52.1 (0.3%)", up: true },
                { label: "AI Buy signals", value: buyCount, sub: `of ${stocks.length} screened`, up: null },
              ].map((m) => (
                <div key={m.label} className="glass rounded-xl p-4">
                  <div className="text-xs text-white/40 mb-1 uppercase tracking-wider">{m.label}</div>
                  <div className="text-2xl font-medium">{m.value}</div>
                  <div className={`text-xs mt-1 ${m.up === true ? "text-[#4ade80]" : m.up === false ? "text-red-400" : "text-white/40"}`}>{m.sub}</div>
                </div>
              ))}
            </div>

            {/* Filters */}
            <div className="flex items-center gap-3 mb-4 flex-wrap">
              <div className="flex gap-1">
                {["all", "nifty50", "midcap", "smallcap"].map((f) => (
                  <Pill key={f} active={filter === f} onClick={() => setFilter(f)}>
                    {{ all: "All", nifty50: "Nifty 50", midcap: "Midcap", smallcap: "Smallcap" }[f]}
                  </Pill>
                ))}
              </div>
              <div className="w-px h-5 bg-white/10" />
              <div className="flex gap-1">
                {["all", "BUY", "HOLD", "SELL"].map((s) => (
                  <Pill key={s} active={sigFilter === s} onClick={() => setSigFilter(s)}>{s === "all" ? "All signals" : s}</Pill>
                ))}
              </div>
              <input value={search} onChange={(e) => setSearch(e.target.value)}
                placeholder="Search symbol…"
                className="ml-auto bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-sm text-white placeholder-white/30 outline-none focus:border-white/30 w-44" />
              <div className="flex items-center gap-2">
                <select value={pollInterval} onChange={(e) => setPollInterval(Number(e.target.value))}
                  className="bg-white/5 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white/60 outline-none">
                  <option value={5000}>5s</option><option value={15000}>15s</option><option value={30000}>30s</option><option value={60000}>1m</option>
                </select>
                <button onClick={polling ? stopPolling : startPolling}
                  className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-colors ${polling ? "bg-red-500/20 text-red-400 border border-red-500/30" : "bg-[#1a7f5a] text-white"}`}>
                  {polling ? "Stop" : "Start live"}
                </button>
              </div>
            </div>

            {/* Table */}
            <div className="glass rounded-xl overflow-hidden mb-6">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/8">
                    {["Symbol", "Price (₹)", "Change", "AI Score", "Signal", "RSI", "Volume", "Sector", "Index", ""].map((h) => (
                      <th key={h} className="text-left px-4 py-3 text-xs text-white/30 font-medium uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visibleStocks.map((s) => (
                    <tr key={s.sym} className="border-b border-white/5 hover:bg-white/3 transition-colors">
                      <td className="px-4 py-3">
                        <div className="font-medium text-white">{s.sym}</div>
                        <div className="text-xs text-white/30 mt-0.5">{s.name}</div>
                      </td>
                      <td className="px-4 py-3 font-medium font-mono text-sm">₹{fmt(s.ltp)}</td>
                      <td className={`px-4 py-3 text-sm ${s.chg >= 0 ? "text-[#4ade80]" : "text-red-400"}`}>
                        {s.chg >= 0 ? "▲" : "▼"}{Math.abs(s.chg).toFixed(2)}%
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-16 h-1.5 bg-white/10 rounded-full overflow-hidden">
                            <div className="h-full rounded-full" style={{ width: `${s.score}%`, background: s.score >= 70 ? "#1a7f5a" : s.score >= 50 ? "#d97706" : "#c0392b" }} />
                          </div>
                          <span className="text-xs font-mono text-white/60">{s.score}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3"><Badge signal={s.signal} /></td>
                      <td className={`px-4 py-3 text-sm font-mono ${s.rsi > 70 ? "text-red-400" : s.rsi < 30 ? "text-[#4ade80]" : "text-white/60"}`}>{s.rsi}</td>
                      <td className="px-4 py-3 text-xs text-white/40">{s.vol}</td>
                      <td className="px-4 py-3 text-xs text-white/40">{s.sector}</td>
                      <td className="px-4 py-3">
                        <span className={`text-xs px-2 py-0.5 rounded border ${s.index === "nifty50" ? "border-blue-500/30 text-blue-400" : s.index === "midcap" ? "border-purple-500/30 text-purple-400" : "border-amber-500/30 text-amber-400"}`}>
                          {s.index === "nifty50" ? "N50" : s.index === "midcap" ? "MID" : "SML"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <button onClick={() => runAI("stock", { symbol: s.sym, name: s.name, price: s.ltp, change: s.chg, rsi: s.rsi, score: s.score, signal: s.signal, sector: s.sector })}
                          className="text-xs text-white/40 hover:text-white border border-white/10 hover:border-white/30 px-2 py-1 rounded transition-colors">
                          Analyse ↗
                        </button>
                      </td>
                    </tr>
                  ))}
                  {!visibleStocks.length && (
                    <tr><td colSpan={10} className="text-center py-12 text-white/30 text-sm">No stocks match your filters</td></tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* AI Panel */}
            <div className="glass rounded-xl p-5">
              <div className="flex items-center gap-2 mb-4">
                <span className="w-2 h-2 rounded-full bg-[#1a7f5a] pulse-dot" />
                <span className="text-sm font-medium">AI Market Intelligence</span>
                <span className="text-xs text-white/30 ml-1">· Claude</span>
                <button onClick={() => runAI("overview", { buySignals: stocks.filter((s) => s.signal === "BUY").map((s) => s.sym), sellSignals: stocks.filter((s) => s.signal === "SELL").map((s) => s.sym), holdSignals: stocks.filter((s) => s.signal === "HOLD").map((s) => s.sym) })}
                  className="ml-auto bg-[#1a7f5a] text-white text-xs px-4 py-1.5 rounded-lg font-medium hover:bg-[#155f44] transition-colors">
                  Run market overview ↗
                </button>
              </div>
              <div className="min-h-[60px] text-sm text-white/70 leading-relaxed">
                {aiLoading ? <span className="text-white/30 italic">AI is analysing Indian market conditions…</span>
                  : aiMsg || <span className="text-white/30">Click "Analyse ↗" on any stock or run a market overview.</span>}
              </div>
              <div className="flex gap-2 mt-4 flex-wrap">
                {["Top buy signals today", "Which stocks to sell?", "Sector rotation this week", "FII/DII activity"].map((q) => (
                  <button key={q} onClick={() => runAI("overview", { buySignals: [], sellSignals: [], holdSignals: [], question: q })}
                    className="text-xs text-white/40 border border-white/10 hover:border-white/30 px-3 py-1 rounded-full transition-colors">{q} ↗</button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── PORTFOLIO TAB ── */}
        {tab === "Portfolio" && (
          <div className="fade-in">
            <div className="grid grid-cols-4 gap-3 mb-6">
              {[
                { label: "Total value", value: fmtCr(pfTotal || 584230), sub: "Current market value" },
                { label: "Invested", value: fmtCr(pfInvested || 510000), sub: "Cost basis" },
                { label: "Total P&L", value: (pfPnl >= 0 ? "+" : "") + fmtCr(Math.abs(pfPnl || 74230)), sub: `${((pfPnl / (pfInvested || 1)) * 100).toFixed(2)}% overall`, up: pfPnl >= 0 },
                { label: "Day P&L", value: "+₹12,430", sub: "+2.17% today", up: true },
              ].map((m) => (
                <div key={m.label} className="glass rounded-xl p-4">
                  <div className="text-xs text-white/40 mb-1 uppercase tracking-wider">{m.label}</div>
                  <div className={`text-2xl font-medium ${m.up === true ? "text-[#4ade80]" : m.up === false ? "text-red-400" : ""}`}>{m.value}</div>
                  <div className="text-xs text-white/40 mt-1">{m.sub}</div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-6">
              <div className="col-span-2">
                <div className="text-sm font-medium text-white/60 mb-3">Holdings</div>
                <div className="glass rounded-xl overflow-hidden">
                  <table className="w-full text-sm">
                    <thead><tr className="border-b border-white/8">
                      {["Stock", "Qty", "Avg ₹", "LTP ₹", "P&L", "Signal"].map((h) => (
                        <th key={h} className="text-left px-4 py-3 text-xs text-white/30 font-medium uppercase tracking-wider">{h}</th>
                      ))}
                    </tr></thead>
                    <tbody>
                      {portfolio.map((h) => {
                        const pnl = ((h.ltp || h.avg) - h.avg) * h.qty;
                        const pct = ((h.ltp || h.avg) - h.avg) / h.avg * 100;
                        const sig = stocks.find((s) => s.sym === h.sym)?.signal || "HOLD";
                        return (
                          <tr key={h.sym} className="border-b border-white/5 hover:bg-white/3">
                            <td className="px-4 py-3"><div className="font-medium">{h.sym}</div><div className="text-xs text-white/30">{h.name}</div></td>
                            <td className="px-4 py-3 font-mono text-white/60">{h.qty}</td>
                            <td className="px-4 py-3 font-mono text-white/60">₹{fmt(h.avg)}</td>
                            <td className="px-4 py-3 font-mono font-medium">₹{fmt(h.ltp || h.avg)}</td>
                            <td className={`px-4 py-3 text-sm ${pnl >= 0 ? "text-[#4ade80]" : "text-red-400"}`}>
                              {pnl >= 0 ? "+" : ""}₹{fmt(Math.abs(pnl))}<br />
                              <span className="text-xs">{pct >= 0 ? "+" : ""}{pct.toFixed(2)}%</span>
                            </td>
                            <td className="px-4 py-3"><Badge signal={sig} /></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div>
                <div className="text-sm font-medium text-white/60 mb-3">7-day performance</div>
                <div className="glass rounded-xl p-4 h-[200px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={pfHistory}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                      <XAxis dataKey="day" tick={{ fontSize: 10, fill: "rgba(255,255,255,0.3)" }} axisLine={false} tickLine={false} />
                      <YAxis tickFormatter={(v) => `₹${(v / 100000).toFixed(1)}L`} tick={{ fontSize: 10, fill: "rgba(255,255,255,0.3)" }} axisLine={false} tickLine={false} width={50} />
                      <Tooltip formatter={(v) => [`₹${v.toLocaleString("en-IN")}`, "Value"]} contentStyle={{ background: "#1a1d20", border: "0.5px solid rgba(255,255,255,0.1)", borderRadius: 8, fontSize: 12 }} />
                      <Line type="monotone" dataKey="value" stroke="#1a7f5a" strokeWidth={2} dot={{ fill: "#1a7f5a", r: 3 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── ORDERS TAB ── */}
        {tab === "Orders" && (
          <div className="fade-in">
            <div className="glass rounded-xl p-5 mb-6">
              <div className="text-sm font-medium text-white/60 mb-4">Place order</div>
              <div className="flex flex-wrap gap-3 items-end">
                <div>
                  <div className="text-xs text-white/40 mb-1">Symbol</div>
                  <select value={orderForm.symbol} onChange={(e) => setOrderForm((f) => ({ ...f, symbol: e.target.value }))}
                    className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-white/30">
                    <option value="">Select…</option>
                    {stocks.map((s) => <option key={s.sym} value={s.sym}>{s.sym}</option>)}
                  </select>
                </div>
                <div>
                  <div className="text-xs text-white/40 mb-1">Type</div>
                  <select value={orderForm.type} onChange={(e) => setOrderForm((f) => ({ ...f, type: e.target.value }))}
                    className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white outline-none">
                    <option value="BUY">BUY</option><option value="SELL">SELL</option>
                  </select>
                </div>
                <div>
                  <div className="text-xs text-white/40 mb-1">Qty</div>
                  <input type="number" min={1} value={orderForm.qty} onChange={(e) => setOrderForm((f) => ({ ...f, qty: e.target.value }))}
                    className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white w-20 outline-none focus:border-white/30" />
                </div>
                <div>
                  <div className="text-xs text-white/40 mb-1">Order type</div>
                  <select value={orderForm.variety} onChange={(e) => setOrderForm((f) => ({ ...f, variety: e.target.value }))}
                    className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white outline-none">
                    <option value="MARKET">Market</option><option value="LIMIT">Limit</option>
                  </select>
                </div>
                {orderForm.variety === "LIMIT" && (
                  <div>
                    <div className="text-xs text-white/40 mb-1">Price ₹</div>
                    <input type="number" value={orderForm.price} onChange={(e) => setOrderForm((f) => ({ ...f, price: e.target.value }))}
                      className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white w-28 outline-none focus:border-white/30" />
                  </div>
                )}
                <button onClick={placeOrder} className="bg-[#1a7f5a] text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-[#155f44] transition-colors">Place order</button>
              </div>
              {orderMsg && <div className={`mt-3 text-sm ${orderMsg.startsWith("✓") ? "text-[#4ade80]" : "text-red-400"}`}>{orderMsg}</div>}
            </div>

            <div className="text-sm font-medium text-white/60 mb-3">Order book</div>
            <div className="glass rounded-xl overflow-hidden">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-white/8">
                  {["Time", "Symbol", "Type", "Qty", "Price ₹", "Status", "Order ID"].map((h) => (
                    <th key={h} className="text-left px-4 py-3 text-xs text-white/30 font-medium uppercase tracking-wider">{h}</th>
                  ))}
                </tr></thead>
                <tbody>
                  {orders.map((o, i) => (
                    <tr key={i} className="border-b border-white/5">
                      <td className="px-4 py-3 text-xs text-white/40 font-mono">{o.time}</td>
                      <td className="px-4 py-3 font-medium">{o.symbol}</td>
                      <td className={`px-4 py-3 font-medium ${o.type === "BUY" ? "text-[#4ade80]" : "text-red-400"}`}>{o.type}</td>
                      <td className="px-4 py-3 font-mono text-white/60">{o.qty}</td>
                      <td className="px-4 py-3 font-mono">₹{fmt(o.price)}</td>
                      <td className="px-4 py-3"><span className="badge-buy text-xs px-2 py-0.5 rounded-full">{o.status}</span></td>
                      <td className="px-4 py-3 text-xs text-white/30 font-mono">{o.orderId}</td>
                    </tr>
                  ))}
                  {!orders.length && <tr><td colSpan={7} className="text-center py-12 text-white/30 text-sm">No orders placed yet</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── BROKER TAB ── */}
        {tab === "Broker" && (
          <div className="fade-in max-w-xl">
            <div className="glass rounded-xl p-6 mb-4">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-8 h-8 rounded-lg bg-blue-500/20 flex items-center justify-center text-xs font-bold text-blue-400">UP</div>
                <div>
                  <div className="font-medium text-sm">Upstox API v2</div>
                  <div className="text-xs text-white/40">Free · Orders, live quotes, portfolio</div>
                </div>
                <span className="ml-auto badge-hold text-xs px-2 py-0.5 rounded-full">Configured via .env</span>
              </div>
              <div className="space-y-2 text-sm text-white/50 leading-relaxed">
                <div>1. Register at <a href="https://developer.upstox.com" target="_blank" className="text-[#4ade80] hover:underline">developer.upstox.com</a> → create an app</div>
                <div>2. Copy <code className="bg-white/10 px-1.5 rounded text-white/70 font-mono text-xs">API Key</code> + <code className="bg-white/10 px-1.5 rounded text-white/70 font-mono text-xs">API Secret</code></div>
                <div>3. Complete OAuth2 login flow to get <code className="bg-white/10 px-1.5 rounded text-white/70 font-mono text-xs">access_token</code></div>
                <div>4. Add to Vercel: <code className="bg-white/10 px-1.5 rounded text-white/70 font-mono text-xs">UPSTOX_ACCESS_TOKEN</code></div>
              </div>
            </div>

            <div className="glass rounded-xl p-6 mb-4">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-8 h-8 rounded-lg bg-orange-500/20 flex items-center justify-center text-xs font-bold text-orange-400">AO</div>
                <div>
                  <div className="font-medium text-sm">Angel One SmartAPI</div>
                  <div className="text-xs text-white/40">Free · Orders, OHLC, options chain</div>
                </div>
                <span className="ml-auto badge-hold text-xs px-2 py-0.5 rounded-full">Configured via .env</span>
              </div>
              <div className="space-y-2 text-sm text-white/50 leading-relaxed">
                <div>1. Login at <a href="https://smartapi.angelbroking.com" target="_blank" className="text-[#4ade80] hover:underline">smartapi.angelbroking.com</a> → create app</div>
                <div>2. Copy <code className="bg-white/10 px-1.5 rounded text-white/70 font-mono text-xs">API Key</code> from My Apps</div>
                <div>3. Enable TOTP in Angel One profile → save the secret</div>
                <div>4. Add to Vercel: <code className="bg-white/10 px-1.5 rounded text-white/70 font-mono text-xs">ANGEL_API_KEY</code> + <code className="bg-white/10 px-1.5 rounded text-white/70 font-mono text-xs">ANGEL_JWT_TOKEN</code></div>
              </div>
            </div>

            <div className="glass rounded-xl p-6">
              <div className="text-sm font-medium mb-3">Environment variables reference</div>
              <div className="bg-black/40 rounded-lg p-4 font-mono text-xs text-white/60 space-y-1 leading-relaxed">
                <div><span className="text-[#4ade80]">NEXTAUTH_SECRET</span>=your_32_char_random_string</div>
                <div><span className="text-[#4ade80]">NEXTAUTH_URL</span>=https://yourdomain.vercel.app</div>
                <div><span className="text-[#4ade80]">GOOGLE_CLIENT_ID</span>=your_google_oauth_id</div>
                <div><span className="text-[#4ade80]">GOOGLE_CLIENT_SECRET</span>=your_google_oauth_secret</div>
                <div><span className="text-[#4ade80]">ALLOWED_EMAILS</span>=you@gmail.com</div>
                <div><span className="text-white/20">─────</span></div>
                <div><span className="text-blue-400">UPSTOX_ACCESS_TOKEN</span>=your_token</div>
                <div><span className="text-orange-400">ANGEL_API_KEY</span>=your_key</div>
                <div><span className="text-orange-400">ANGEL_JWT_TOKEN</span>=your_token</div>
                <div><span className="text-white/20">─────</span></div>
                <div><span className="text-purple-400">ANTHROPIC_API_KEY</span>=sk-ant-...</div>
                <div><span className="text-purple-400">ACTIVE_BROKER</span>=upstox</div>
              </div>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}
