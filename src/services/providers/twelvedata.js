const axios = require("axios");
const config = require("../../config");

const BASE_URL = "https://api.twelvedata.com";

/**
 * Fetch the most recent N OHLCV candles for a given pair.
 * Interval is driven by config.candleInterval (default: "1day").
 *
 * Twelve Data daily datetime format: "YYYY-MM-DD"
 * Intraday format: "YYYY-MM-DD HH:mm:ss"
 */
async function fetchCandles(pair, count = 1, interval = null) {
  const useInterval = interval || config.candleInterval || "1day";

  const { data } = await axios.get(`${BASE_URL}/time_series`, {
    params: {
      symbol: pair,
      interval: useInterval,
      outputsize: count,
      apikey: config.twelveDataApiKey,
      format: "JSON",
    },
    timeout: 30000,
  });

  if (data.status === "error") {
    throw new Error(`Twelve Data API error: ${data.message}`);
  }

  const values = data.values || [];

  return values.map((v) => ({
    time: v.datetime, // "YYYY-MM-DD" for daily, "YYYY-MM-DD HH:mm:ss" for intraday
    open: parseFloat(v.open),
    high: parseFloat(v.high),
    low: parseFloat(v.low),
    close: parseFloat(v.close),
    volume: parseFloat(v.volume || 0),
  }));
}

module.exports = { fetchCandles };
