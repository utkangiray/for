/**
 * Yahoo Finance Provider
 * Supports: XAU/USD (Gold), XAG/USD (Silver), NDX (Nasdaq 100), DJI (Dow Jones)
 * Fetches 1h candles.
 */
const YahooFinance = require("yahoo-finance2").default;
const yahooFinance = new YahooFinance();

// Map internal pair names → Yahoo Finance symbols
const SYMBOL_MAP = {
  "XAU/USD": "GC=F",
  "XAG/USD": "SI=F",
  "NDX":     "^NDX",
  "DJI":     "^DJI",
  "DAX30":   "^GDAXI",
};

async function fetchCandles(pair, count = 1) {
  const symbol = SYMBOL_MAP[pair];
  if (!symbol) throw new Error(`Yahoo Finance: no symbol mapping for ${pair}`);

  // 1h candles — add buffer for weekend/holiday gaps (~16 trading hours/day)
  const daysNeeded = Math.ceil(count / 16) + 14;
  const period1 = new Date(Date.now() - daysNeeded * 24 * 60 * 60 * 1000);

  const result = await yahooFinance.chart(symbol, {
    period1: period1.toISOString().split("T")[0],
    interval: "1h",
  }, { validateResult: false });

  const quotes = (result.quotes || []).filter(
    (q) => q.open != null && q.close != null && q.high != null && q.low != null
  );

  const candles = quotes.map((q) => ({
    time:   new Date(q.date),
    open:   q.open,
    high:   q.high,
    low:    q.low,
    close:  q.close,
    volume: q.volume || 0,
  }));

  return candles.slice(-count);
}

module.exports = { fetchCandles, SYMBOL_MAP };
