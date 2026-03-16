/**
 * Historical Data Seeder
 *
 * Fetches CANDLE_COUNT daily candles from Twelve Data for all configured pairs.
 * With a paid plan (Grow/Pro), CANDLE_COUNT=5000 gives ~20 years of daily history.
 *
 * Usage: npm run seed
 */
const pool = require("../db/pool");
const config = require("../config");
const { fetchCandles } = require("./providers");
const { analyzeAll } = require("./signalEngine");

const CANDLE_COUNT = config.candleCount;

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

async function seedPair(pair) {
  console.log(`[SEED] Fetching ${CANDLE_COUNT} ${config.candleInterval} candles for ${pair}...`);

  const candles = await fetchCandles(pair, CANDLE_COUNT);
  let count = 0;

  for (const c of candles) {
    await pool.query(UPSERT_SQL, [c.time, pair, c.open, c.high, c.low, c.close, c.volume]);
    count++;
  }

  console.log(`[SEED] ${pair}: loaded ${count} candles`);
}

async function seed() {
  console.log(`[SEED] Starting historical data seed (${config.candleInterval} candles, count=${CANDLE_COUNT})...\n`);

  for (const pair of config.currencyPairs) {
    await seedPair(pair);
    await new Promise((r) => setTimeout(r, 1500));
  }

  console.log("\n[SEED] Data loaded. Running signal analysis...\n");

  const signals = await analyzeAll(config.currencyPairs);

  if (signals.length > 0) {
    console.log(`\n[SEED] Generated ${signals.length} signal(s):`);
    for (const s of signals) {
      console.log(`  ${s.pair} ${s.direction} @ ${s.price.toFixed(5)} | RSI=${s.rsi.toFixed(1)} STR=${s.strength}`);
    }
  } else {
    console.log("\n[SEED] No confluence signals found in historical data (normal — strategy is selective).");
  }

  await pool.end();
  console.log("\n[SEED] Done.");
}

seed().catch((err) => {
  console.error("[SEED] Fatal:", err);
  process.exit(1);
});
