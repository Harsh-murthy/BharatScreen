import yahooFinance from 'yahoo-finance2';
async function test() {
  const data = await yahooFinance.quote('RELIANCE.NS');
  console.log(data.regularMarketPrice);
}
test();
