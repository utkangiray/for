/**
 * Signal Engine — EMA + MACD + RSI + ATR Confluence Strategy
 *
 * RULES:
 *   BUY  when: price > EMA(200) AND MACD line crosses above Signal line AND 35 < RSI < 65
 *   SELL when: price < EMA(200) AND MACD line crosses below Signal line AND 35 < RSI < 65
 *
 * Extras: ATR(14) for stop-loss/take-profit, signal strength 1-5.
 */
const { EMA, MACD, RSI, ATR } = require("trading-signals");
const pool = require("../db/pool");

const MIN_CANDLES = 210;

const INSERT_SIGNAL_SQL = `
  INSERT INTO signals (time, pair, direction, price, ema200, macd_line, macd_signal, rsi, atr, stop_loss, take_profit, strength)
  VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
`;

async function loadCandles(pair, limit = MIN_CANDLES) {
  const { rows } = await pool.query(
    `SELECT time, open, high, low, close, volume
     FROM ohlcv
     WHERE pair = $1
     ORDER BY time DESC
     LIMIT $2`,
    [pair, limit]
  );
  return rows.reverse();
}

function computeStrength(macdLine, macdSignal, rsi, price, ema200) {
  let score = 1;
  const macdDivergence = Math.abs(macdLine - macdSignal) / price;
  if (macdDivergence > 0.0002) score++;
  if (rsi >= 45 && rsi <= 55) score++;
  const emaDist = Math.abs(price - ema200) / ema200;
  if (emaDist > 0.001) score++;
  if (macdDivergence > 0.0005) score++;
  return Math.min(score, 5);
}

function evaluate(candles) {
  if (candles.length < MIN_CANDLES) return null;

  const ema200 = new EMA(200);
  const macd = new MACD(new EMA(12), new EMA(26), new EMA(9));
  const rsi = new RSI(14);
  const atr = new ATR(14);

  let prevMacdLine = null;
  let prevMacdSignal = null;
  let lastResult = null;

  for (const candle of candles) {
    const close = Number(candle.close);
    const high = Number(candle.high);
    const low = Number(candle.low);

    ema200.update(close);
    macd.update(close);
    rsi.update(close);
    atr.update({ high, low, close });

    if (!ema200.isStable || !macd.isStable || !rsi.isStable || !atr.isStable) continue;

    const currentEma = Number(ema200.getResult());
    const macdResult = macd.getResult();
    const currentMacdLine = Number(macdResult.macd);
    const currentMacdSignal = Number(macdResult.signal);
    const currentRsi = Number(rsi.getResult());
    const currentAtr = Number(atr.getResult());

    if (prevMacdLine !== null) {
      const rsiInRange = currentRsi > 35 && currentRsi < 65;
      const macdCrossUp = prevMacdLine <= prevMacdSignal && currentMacdLine > currentMacdSignal;
      const macdCrossDown = prevMacdLine >= prevMacdSignal && currentMacdLine < currentMacdSignal;

      if (rsiInRange) {
        if (close > currentEma && macdCrossUp) {
          const strength = computeStrength(currentMacdLine, currentMacdSignal, currentRsi, close, currentEma);
          lastResult = {
            time: candle.time,
            direction: "BUY",
            price: close,
            ema200: currentEma,
            macd_line: currentMacdLine,
            macd_signal: currentMacdSignal,
            rsi: currentRsi,
            atr: currentAtr,
            stop_loss: close - 2 * currentAtr,
            take_profit: close + 3 * currentAtr,
            strength,
          };
        } else if (close < currentEma && macdCrossDown) {
          const strength = computeStrength(currentMacdLine, currentMacdSignal, currentRsi, close, currentEma);
          lastResult = {
            time: candle.time,
            direction: "SELL",
            price: close,
            ema200: currentEma,
            macd_line: currentMacdLine,
            macd_signal: currentMacdSignal,
            rsi: currentRsi,
            atr: currentAtr,
            stop_loss: close + 2 * currentAtr,
            take_profit: close - 3 * currentAtr,
            strength,
          };
        }
      }
    }

    prevMacdLine = currentMacdLine;
    prevMacdSignal = currentMacdSignal;
  }

  return lastResult;
}

async function analyzeAndSignal(pair) {
  try {
    const candles = await loadCandles(pair);

    if (candles.length < MIN_CANDLES) {
      console.log(`[SIGNAL] ${pair}: only ${candles.length}/${MIN_CANDLES} candles — skipping`);
      return null;
    }

    const signal = evaluate(candles);

    if (!signal) {
      console.log(`[SIGNAL] ${pair}: no confluence signal at this time`);
      return null;
    }

    const { rows: existing } = await pool.query(
      `SELECT id FROM signals WHERE pair = $1 AND time = $2 AND direction = $3 LIMIT 1`,
      [pair, signal.time, signal.direction]
    );

    if (existing.length > 0) {
      console.log(`[SIGNAL] ${pair}: signal already recorded for this candle`);
      return null;
    }

    await pool.query(INSERT_SIGNAL_SQL, [
      signal.time, pair, signal.direction, signal.price,
      signal.ema200, signal.macd_line, signal.macd_signal, signal.rsi,
      signal.atr, signal.stop_loss, signal.take_profit, signal.strength,
    ]);

    console.log(
      `[SIGNAL] >>> ${pair} ${signal.direction} @ ${signal.price.toFixed(5)} | ` +
      `EMA200=${signal.ema200.toFixed(5)} MACD=${signal.macd_line.toFixed(5)} RSI=${signal.rsi.toFixed(1)} STR=${signal.strength}`
    );

    return signal;
  } catch (err) {
    console.error(`[SIGNAL] ${pair} error:`, err.message);
    return null;
  }
}

async function analyzeAll(pairs) {
  const results = [];
  for (const pair of pairs) {
    const signal = await analyzeAndSignal(pair);
    if (signal) results.push({ pair, ...signal });
  }
  return results;
}

module.exports = { analyzeAndSignal, analyzeAll, evaluate, loadCandles };
