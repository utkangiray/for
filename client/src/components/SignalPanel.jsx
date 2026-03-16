function Stars({ count }) {
  return (
    <span className="signal-stars">
      {"★".repeat(count)}{"☆".repeat(5 - count)}
    </span>
  );
}

export default function SignalPanel({ signals, loading, currentPrice }) {
  if (loading) return <div className="signal-panel">Loading signals...</div>;
  if (signals.length === 0)
    return <div className="signal-panel muted">No signals yet.</div>;

  const recent = signals.slice(0, 20);

  return (
    <div className="signal-panel">
      <h3>Recent Signals</h3>
      <div className="signal-list">
        {recent.map((s, i) => {
          const price = Number(s.price);
          const cur = currentPrice ?? null;
          let pnl = null;
          if (cur !== null) {
            pnl = s.direction === "BUY" ? cur - price : price - cur;
          }
          const pnlPips = pnl !== null ? Math.round(pnl * 10000) : null;

          return (
            <div key={s.id || i} className={`signal-row ${s.direction.toLowerCase()}`}>
              <div className="signal-row-top">
                <span className="signal-arrow">{s.direction === "BUY" ? "▲" : "▼"}</span>
                <span className="signal-dir">{s.direction}</span>
                <span className="signal-price">{price.toFixed(5)}</span>
                {pnlPips !== null && (
                  <span className={`signal-pnl ${pnlPips >= 0 ? "pos" : "neg"}`}>
                    {pnlPips >= 0 ? "+" : ""}{pnlPips} pips
                  </span>
                )}
              </div>
              <Stars count={s.strength || 1} />
              <div className="signal-meta">
                RSI {Number(s.rsi).toFixed(1)} · MACD {Number(s.macd_line).toFixed(5)}
              </div>
              {s.stop_loss && s.take_profit && (
                <div className="signal-levels">
                  <span className="sl">SL {Number(s.stop_loss).toFixed(5)}</span>
                  <span className="tp">TP {Number(s.take_profit).toFixed(5)}</span>
                </div>
              )}
              <div className="signal-time">
                {new Date(s.time * 1000).toLocaleString("tr-TR", { timeZone: "Europe/Istanbul" })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
