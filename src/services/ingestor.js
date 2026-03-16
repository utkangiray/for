/**
 * Data Ingestor Service
 *
 * For 4h candles: polls every 4 hours, fetches the last 5 candles per pair
 * (covers current + recent gaps). Runs signal analysis after each cycle.
 */
const cron = require("node-cron");
const pool = require("../db/pool");
const config = require("../config");
const { fetchCandles } = require("./providers");
const { analyzeAll } = require("./signalEngine");

const UPSERT_SQL = `
  INSERT INTO ohlcv (time, pair, open, high, low, close, volume)
  VALUES ($1, $2, $3, $4, $5, $6, $7)
  ON CONFLICT (pair, time) DO UPDATE SET
    open   = EXCLUDED.open,
    high   = EXCLUDED.high,
    low    = EXCLUDED.low,
    close  = EXCLUDED.close,
    volume = EXCLUDED.volume;
`;

// For daily candles, fetch 3 to cover today + possible gaps (weekends)
const INGEST_CANDLE_COUNT = config.candleInterval === "1day" ? 3 : 5;

async function ingestPair(pair) {
  try {
    const candles = await fetchCandles(pair, INGEST_CANDLE_COUNT);
    let inserted = 0;

    for (const c of candles) {
      await pool.query(UPSERT_SQL, [c.time, pair, c.open, c.high, c.low, c.close, c.volume]);
      inserted++;
    }

    console.log(`[INGEST] ${pair}: upserted ${inserted} candle(s)`);
  } catch (err) {
    console.error(`[INGEST] ${pair} failed:`, err.message);
  }
}

async function ingestAll() {
  console.log(`[INGEST] Cycle started at ${new Date().toISOString()}`);

  for (const pair of config.currencyPairs) {
    await ingestPair(pair);
    await new Promise((r) => setTimeout(r, 500));
  }

  console.log(`[INGEST] Cycle complete. Running signal analysis...`);

  const signals = await analyzeAll(config.currencyPairs);
  if (signals.length > 0) {
    console.log(`[INGEST] ${signals.length} new signal(s) generated.`);
  }
}

function startIngestor() {
  const sec = config.pollIntervalSec;
  const cronExpr = sec >= 60 ? `*/${Math.floor(sec / 60)} * * * *` : `*/${sec} * * * * *`;

  console.log(
    `[INGEST] Starting ingestor — interval=${config.candleInterval}, polling every ${sec}s for: ${config.currencyPairs.join(", ")}`
  );

  ingestAll();
  cron.schedule(cronExpr, () => { ingestAll(); });
}

if (require.main === module) {
  startIngestor();
}

module.exports = { startIngestor, ingestAll, ingestPair };
