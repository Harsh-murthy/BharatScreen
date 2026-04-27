// lib/simulatedDB.js
// Stores simulated portfolio state in memory during local dev

if (!global.simulatedPortfolio) {
  global.simulatedPortfolio = [
    { sym: "RELIANCE", name: "Reliance Industries", qty: 10, avg: 2720, ltp: 2891.5, sector: "Energy" },
    { sym: "HDFCBANK", name: "HDFC Bank", qty: 15, avg: 1540, ltp: 1612.3, sector: "Banking" },
    { sym: "TCS", name: "Tata Consultancy Services", qty: 5, avg: 3810, ltp: 3742, sector: "IT" },
    { sym: "SUNPHARMA", name: "Sun Pharmaceutical", qty: 20, avg: 1620, ltp: 1743.8, sector: "Pharma" },
    { sym: "INFY", name: "Infosys", qty: 12, avg: 1550, ltp: 1478.6, sector: "IT" },
  ];
}

export function getSimulatedPortfolio() {
  return global.simulatedPortfolio;
}

export function addSimulatedOrder(symbol, name, qty, price, type, sector = "—") {
  const portfolio = global.simulatedPortfolio;
  const existingIndex = portfolio.findIndex(h => h.sym === symbol);

  if (type === "BUY") {
    if (existingIndex >= 0) {
      // Update average price and qty
      const holding = portfolio[existingIndex];
      const totalCost = (holding.qty * holding.avg) + (qty * price);
      holding.qty += qty;
      holding.avg = totalCost / holding.qty;
      holding.ltp = price; // update latest price
    } else {
      portfolio.push({ sym: symbol, name: name || symbol, qty, avg: price, ltp: price, sector });
    }
  } else if (type === "SELL") {
    if (existingIndex >= 0) {
      const holding = portfolio[existingIndex];
      holding.qty -= qty;
      if (holding.qty <= 0) {
        // Remove from portfolio
        portfolio.splice(existingIndex, 1);
      }
    }
  }
}
