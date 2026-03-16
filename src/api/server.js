const fastify = require("fastify");
const cors = require("@fastify/cors");
const config = require("../config");
const pool = require("../db/pool");

// Range filters for 4h candles
const RANGE_INTERVALS = {
  "1w":  "7 days",
  "1m":  "30 days",
  "3m":  "90 days",
  "6m":  "180 days",
  "all": null,
};

function buildServer() {
  const app = fastify({ logger: true });

  app.register(cors, {
    origin: ["http://127.0.0.1:5173", "http://localhost:5173"],
  });

  app.get("/api/pairs", async () => config.currencyPairs);

  app.get("/api/candles", async (req, reply) => {
    const { pair, range = "3m" } = req.query;
    if (!pair) return reply.code(400).send({ error: "pair is required" });

    const interval = RANGE_INTERVALS[range] ?? RANGE_INTERVALS["3m"];

    let query, params;
    if (interval === null) {
      query = `SELECT EXTRACT(EPOCH FROM time)::bigint AS time, open, high, low, close, volume
               FROM ohlcv WHERE pair = $1 ORDER BY time ASC`;
      params = [pair];
    } else {
      query = `SELECT EXTRACT(EPOCH FROM time)::bigint AS time, open, high, low, close, volume
               FROM ohlcv WHERE pair = $1 AND time >= NOW() - $2::interval ORDER BY time ASC`;
      params = [pair, interval];
    }

    const { rows } = await pool.query(query, params);
    return rows;
  });

  app.get("/api/signals", async (req, reply) => {
    const { pair, limit = "50" } = req.query;
    if (!pair) return reply.code(400).send({ error: "pair is required" });

    const { rows } = await pool.query(
      `SELECT id, EXTRACT(EPOCH FROM time)::bigint AS time,
         direction, price, ema200, macd_line, macd_signal, rsi,
         atr, stop_loss, take_profit, strength
       FROM signals WHERE pair = $1 ORDER BY time DESC LIMIT $2`,
      [pair, parseInt(limit, 10)]
    );
    return rows;
  });

  app.get("/api/latest-signals", async () => {
    const { rows } = await pool.query(
      `SELECT DISTINCT ON (pair) id, pair,
         EXTRACT(EPOCH FROM time)::bigint AS time,
         direction, price, ema200, macd_line, macd_signal, rsi,
         atr, stop_loss, take_profit, strength
       FROM signals ORDER BY pair, time DESC`
    );
    return rows;
  });

  app.get("/api/current-prices", async () => {
    const { rows } = await pool.query(
      `SELECT DISTINCT ON (pair) pair,
         EXTRACT(EPOCH FROM time)::bigint AS time,
         close AS price
       FROM ohlcv ORDER BY pair, time DESC`
    );
    return rows;
  });

  return app;
}

module.exports = { buildServer };
