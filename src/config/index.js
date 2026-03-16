require("dotenv").config();

const config = {
  db: {
    host: process.env.DB_HOST || "localhost",
    port: parseInt(process.env.DB_PORT, 10) || 5432,
    user: process.env.DB_USER || "forex_user",
    password: process.env.DB_PASSWORD || "forex_pass",
    database: process.env.DB_NAME || "forex_engine",
  },

  dataProvider: process.env.DATA_PROVIDER || "twelvedata",
  twelveDataApiKey: process.env.TWELVE_DATA_API_KEY,

  pollIntervalSec: parseInt(process.env.POLL_INTERVAL_SEC, 10) || 60,
  candleInterval: process.env.CANDLE_INTERVAL || "1day",
  candleCount: parseInt(process.env.CANDLE_COUNT, 10) || 500,

  currencyPairs: (process.env.CURRENCY_PAIRS || "EUR/USD,GBP/USD,USD/TRY")
    .split(",")
    .map((p) => p.trim()),

  server: {
    port: parseInt(process.env.PORT, 10) || 3000,
    host: process.env.HOST || "127.0.0.1",
  },
};

module.exports = config;
