import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import StatusBadge from "../components/ui/StatusBadge.jsx";
import Skeleton from "../components/ui/Skeleton.jsx";
import { getHealth, getMetrics } from "../services/api.js";

function parsePrometheus(text) {
  const values = {};
  for (const line of text.split("\n")) {
    if (!line || line.startsWith("#")) continue;
    const match = line.match(/^([a-zA-Z_:][a-zA-Z0-9_:]*)(?:\{[^}]*\})?\s+([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?)$/i);
    if (match) {
      const name = match[1];
      values[name] = (values[name] || 0) + Number(match[2]);
    }
  }
  return values;
}

export default function MonitorPage() {
  const [intervalSeconds, setIntervalSeconds] = useState(10);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [health, setHealth] = useState(null);
  const [metrics, setMetrics] = useState({});
  const [history, setHistory] = useState([]);
  const [lastUpdated, setLastUpdated] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [healthValue, metricsText] = await Promise.all([
        getHealth().catch(() => null),
        getMetrics().catch(() => null),
      ]);
      setHealth(healthValue);
      const parsed = metricsText ? parsePrometheus(metricsText) : {};
      setMetrics(parsed);
      setLastUpdated(new Date());
      setHistory((current) => [
        ...current,
        {
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
          requests: parsed.http_requests_total || 0,
          conflicts: parsed.reservation_conflicts_total || 0,
        },
      ].slice(-30));
    } catch (err) {
      setError(err?.response?.data?.error || "Unable to load monitoring data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (!intervalSeconds) return;
    const timer = window.setInterval(load, intervalSeconds * 1000);
    return () => window.clearInterval(timer);
  }, [intervalSeconds, load]);

  const cards = useMemo(() => [
    { label: "API availability", value: health?.live?.status === "ok" ? "Live" : "Unavailable" },
    { label: "PostgreSQL", value: health?.ready?.dependencies?.postgres === "ok" ? "Ready" : "Unavailable" },
    { label: "Redis", value: health?.ready?.dependencies?.redis === "ok" ? "Ready" : "Unavailable" },
    { label: "HTTP requests", value: metrics.http_requests_total ?? "Unavailable" },
    { label: "Reservation success", value: metrics.reservation_success_total ?? "Unavailable" },
    { label: "Reservation conflicts", value: metrics.reservation_conflicts_total ?? "Unavailable" },
    { label: "Idempotent replays", value: metrics.reservation_idempotent_replays_total ?? "Unavailable" },
  ], [health, metrics]);

  return (
    <div className="page">
      <header className="page-header">
        <div><p className="eyebrow">Observability</p><h1>System Monitor</h1></div>
        <div className="monitor-controls">
          <label>Polling
            <select value={intervalSeconds} onChange={(event) => setIntervalSeconds(Number(event.target.value))}>
              <option value="5">5 seconds</option>
              <option value="10">10 seconds</option>
              <option value="30">30 seconds</option>
              <option value="0">Paused</option>
            </select>
          </label>
          <button className="icon-button" onClick={load} aria-label="Refresh metrics"><RefreshCw size={17} /></button>
        </div>
      </header>
      {loading && !lastUpdated ? (
        <div className="metric-grid">{[1,2,3,4].map((item) => <Skeleton key={item} className="metric-skeleton" />)}</div>
      ) : error ? (
        <div className="error-state"><h3>Monitoring unavailable</h3><p>{error}</p></div>
      ) : (
        <>
          <div className="monitor-grid">
            {cards.map((card) => (
              <article className="metric-card" key={card.label}>
                <div><span>{card.label}</span></div>
                {typeof card.value === "string" && ["Live","Ready","Unavailable"].includes(card.value) ?
                  <StatusBadge status={card.value === "Unavailable" ? "Unavailable" : "OK"} /> :
                  <strong>{card.value}</strong>}
              </article>
            ))}
          </div>
          <section className="panel chart-panel monitor-chart">
            <div className="panel-head">
              <div><p className="panel-kicker">Prometheus counters</p><h2>Request and conflict trend</h2></div>
              <span className="muted">{lastUpdated ? `Updated ${lastUpdated.toLocaleTimeString()}` : "Waiting"}</span>
            </div>
            {history.length > 1 ? (
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={history}>
                  <defs>
                    <linearGradient id="requests" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#3b82f6" stopOpacity={0.35}/><stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/></linearGradient>
                  </defs>
                  <XAxis dataKey="time" stroke="#657084" fontSize={11} tickLine={false} axisLine={false}/>
                  <YAxis stroke="#657084" fontSize={11} tickLine={false} axisLine={false}/>
                  <Tooltip contentStyle={{ background: "#151923", border: "1px solid #262b37", borderRadius: 8 }}/>
                  <Area type="monotone" dataKey="requests" stroke="#3b82f6" fill="url(#requests)" strokeWidth={2}/>
                  <Area type="monotone" dataKey="conflicts" stroke="#ef4444" fillOpacity={0} strokeWidth={2}/>
                </AreaChart>
              </ResponsiveContainer>
            ) : <div className="chart-empty">Collecting the first metrics sample.</div>}
          </section>
        </>
      )}
    </div>
  );
}
