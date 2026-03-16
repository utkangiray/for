const pool = require("./pool");

const UP = `
  CREATE EXTENSION IF NOT EXISTS timescaledb;

  CREATE TABLE IF NOT EXISTS ohlcv (
    time        TIMESTAMPTZ NOT NULL,
    pair        TEXT        NOT NULL,
    open        DOUBLE PRECISION NOT NULL,
    high        DOUBLE PRECISION NOT NULL,
    low         DOUBLE PRECISION NOT NULL,
    close       DOUBLE PRECISION NOT NULL,
    volume      DOUBLE PRECISION NOT NULL DEFAULT 0
  );

  SELECT create_hypertable('ohlcv', 'time', if_not_exists => TRUE);

  CREATE UNIQUE INDEX IF NOT EXISTS ohlcv_pair_time_idx ON ohlcv (pair, time);

  CREATE TABLE IF NOT EXISTS signals (
    id          BIGSERIAL PRIMARY KEY,
    time        TIMESTAMPTZ NOT NULL,
    pair        TEXT        NOT NULL,
    direction   TEXT        NOT NULL CHECK (direction IN ('BUY', 'SELL')),
    price       DOUBLE PRECISION NOT NULL,
    ema200      DOUBLE PRECISION,
    macd_line   DOUBLE PRECISION,
    macd_signal DOUBLE PRECISION,
    rsi         DOUBLE PRECISION,
    atr         DOUBLE PRECISION,
    stop_loss   DOUBLE PRECISION,
    take_profit DOUBLE PRECISION,
    strength    INTEGER DEFAULT 1,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );

  CREATE INDEX IF NOT EXISTS signals_pair_time_idx ON signals (pair, time DESC);

  ALTER TABLE signals ADD COLUMN IF NOT EXISTS atr DOUBLE PRECISION;
  ALTER TABLE signals ADD COLUMN IF NOT EXISTS stop_loss DOUBLE PRECISION;
  ALTER TABLE signals ADD COLUMN IF NOT EXISTS take_profit DOUBLE PRECISION;
  ALTER TABLE signals ADD COLUMN IF NOT EXISTS strength INTEGER DEFAULT 1;
`;

async function migrate() {
  console.log("[MIGRATE] Running database migration...");
  try {
    await pool.query(UP);
    console.log("[MIGRATE] Migration completed successfully.");
  } catch (err) {
    console.error("[MIGRATE] Migration failed:", err.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

migrate();
