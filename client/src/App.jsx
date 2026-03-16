import { useState } from "react";
import CandlestickChart from "./components/CandlestickChart";
import PairSelector from "./components/PairSelector";
import SignalPanel from "./components/SignalPanel";
import OverviewDashboard from "./components/OverviewDashboard";
import { useMarketData } from "./hooks/useMarketData";
import "./App.css";

const PAIRS = ["XAG/USD","XAU/USD","NDX","DJI","DAX30","EUR/USD","GBP/USD","USD/JPY"];

function App() {
  const [pair, setPair] = useState(PAIRS[0]);
  const [range, setRange] = useState("1m");
  const { candles, signals, loading, error } = useMarketData(pair, range);

  const currentPrice = candles.length > 0 ? parseFloat(candles[candles.length - 1].close) : null;

  return (
    <div className="app">
      <header className="app-header">
        <h1>Forex Signal Engine</h1>
        <span className="status-dot" title="Live" />
      </header>

      <PairSelector
        pairs={PAIRS}
        activePair={pair}
        onPairChange={setPair}
        activeRange={range}
        onRangeChange={setRange}
      />

      {error && <div className="error-banner">Error: {error}</div>}

      <div className="dashboard">
        <div className="chart-container">
          {loading && candles.length === 0 ? (
            <div className="chart-placeholder">Loading chart...</div>
          ) : (
            <CandlestickChart candles={candles} signals={signals} />
          )}
        </div>
        <SignalPanel signals={signals} loading={loading} currentPrice={currentPrice} />
      </div>

      <OverviewDashboard onPairSelect={setPair} />
    </div>
  );
}

export default App;
