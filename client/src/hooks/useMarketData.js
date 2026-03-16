import { useState, useEffect, useCallback } from "react";
import { fetchCandles, fetchSignals } from "../services/api";

const POLL_MS = 300_000; // 5 minutes — stays within free API daily limits

export function useMarketData(pair, range = "1d") {
  const [candles, setCandles] = useState([]);
  const [signals, setSignals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    try {
      const [c, s] = await Promise.all([
        fetchCandles(pair, range),
        fetchSignals(pair, 200),
      ]);
      setCandles(c);
      setSignals(s);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [pair, range]);

  useEffect(() => {
    setLoading(true);
    load();
    const id = setInterval(load, POLL_MS);
    return () => clearInterval(id);
  }, [load]);

  return { candles, signals, loading, error, refresh: load };
}
