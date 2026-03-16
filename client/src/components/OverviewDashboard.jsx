import { useOverview } from "../hooks/useOverview";

const ALL_PAIRS = [
  "XAG/USD","XAU/USD","NDX","DJI","DAX30","EUR/USD","GBP/USD","USD/JPY",
];

function PnlCell({ signal, currentPrice }) {
  if (!signal || currentPrice == null) return <td className="ov-muted">—</td>;
  const entry = Number(signal.price);
  const pnl = signal.direction === "BUY" ? currentPrice - entry : entry - currentPrice;
  const pips = Math.round(pnl * 10000);
  return (
    <td className={`ov-pnl ${pips >= 0 ? "pos" : "neg"}`}>
      {pips >= 0 ? "+" : ""}{pips}p
    </td>
  );
}

export default function OverviewDashboard({ onPairSelect }) {
  const { signals, prices, loading } = useOverview();

  const sigMap = {};
  for (const s of signals) sigMap[s.pair] = s;

  return (
    <div className="overview-section">
      <h2 className="overview-title">All Pairs Overview</h2>
      <div className="overview-table-wrap">
        <table className="overview-table">
          <thead>
            <tr>
              <th>Pair</th>
              <th>Signal</th>
              <th>Strength</th>
              <th>Entry</th>
              <th>Current</th>
              <th>P&amp;L</th>
              <th>SL</th>
              <th>TP</th>
              <th>RSI</th>
              <th>Time</th>
            </tr>
          </thead>
          <tbody>
            {ALL_PAIRS.map((pair) => {
              const s = sigMap[pair];
              const cur = prices[pair];
              return (
                <tr key={pair} className="ov-row" onClick={() => onPairSelect(pair)}>
                  <td className="ov-pair">{pair}</td>
                  <td>
                    {s ? (
                      <span className={`ov-badge ${s.direction.toLowerCase()}`}>
                        {s.direction === "BUY" ? "▲" : "▼"} {s.direction}
                      </span>
                    ) : (
                      <span className="ov-muted">{loading ? "…" : "—"}</span>
                    )}
                  </td>
                  <td className="ov-stars">
                    {s ? "★".repeat(s.strength || 1) : <span className="ov-muted">—</span>}
                  </td>
                  <td className="ov-mono">{s ? Number(s.price).toFixed(5) : <span className="ov-muted">—</span>}</td>
                  <td className="ov-mono">{cur != null ? cur.toFixed(5) : <span className="ov-muted">—</span>}</td>
                  <PnlCell signal={s} currentPrice={cur} />
                  <td className="ov-mono ov-sl">{s?.stop_loss ? Number(s.stop_loss).toFixed(5) : <span className="ov-muted">—</span>}</td>
                  <td className="ov-mono ov-tp">{s?.take_profit ? Number(s.take_profit).toFixed(5) : <span className="ov-muted">—</span>}</td>
                  <td className="ov-mono">{s ? Number(s.rsi).toFixed(1) : <span className="ov-muted">—</span>}</td>
                  <td className="ov-time">{s ? new Date(s.time * 1000).toLocaleString("tr-TR", { timeZone: "Europe/Istanbul" }) : <span className="ov-muted">—</span>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
