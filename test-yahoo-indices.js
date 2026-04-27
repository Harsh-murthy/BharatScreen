import yahooFinance from 'yahoo-finance2';
async function test() {
  const data = await yahooFinance.quote(['^NSEI', '^CRSLDX', '^CNXSC']);
  console.log(data.map(d => `${d.symbol}: ${d.regularMarketPrice}`));
}
test();
