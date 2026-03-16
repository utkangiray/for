/**
 * Provider Router
 * Uses Yahoo Finance for commodities/indices, Twelve Data for forex pairs.
 */
const twelvedata  = require("./twelvedata");
const yahoofinance = require("./yahoofinance");

const YAHOO_PAIRS = new Set(Object.keys(yahoofinance.SYMBOL_MAP));

function fetchCandles(pair, count = 1, interval = null) {
  if (YAHOO_PAIRS.has(pair)) {
    return yahoofinance.fetchCandles(pair, count);
  }
  return twelvedata.fetchCandles(pair, count, interval);
}

module.exports = { fetchCandles };
