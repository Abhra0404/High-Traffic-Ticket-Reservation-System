import { useCallback, useEffect, useState } from "react";
import { ArrowRight, CalendarDays, CheckCircle2, Database, RefreshCw, Ticket, Timer, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { PieChart, Pie, Cell, ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from "recharts";
import Skeleton from "../components/ui/Skeleton.jsx";
import StatusBadge from "../components/ui/StatusBadge.jsx";
import { getEvents, getEventSeats, getHealth } from "../services/api.js";
import { useApp } from "../context/AppContext.jsx";

export default function OverviewPage() {
  const { reservations, addToast } = useApp();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [events, setEvents] = useState([]);
  const [inventory, setInventory] = useState({ available: 0, held: 0, sold: 0 });
  const [health, setHealth] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [eventData, healthData] = await Promise.all([getEvents(), getHealth().catch(() => null)]);
      setEvents(eventData);
      setHealth(healthData);
      const seatLists = await Promise.all(eventData.map((event) => getEventSeats(event.id).catch(() => [])));
      const totals = seatLists.flat().reduce((acc, seat) => {
        const key = seat.status?.toLowerCase();
        if (key === "available" || key === "held" || key === "sold") acc[key] += 1;
        return acc;
      }, { available: 0, held: 0, sold: 0 });
      setInventory(totals);
    } catch (err) {
      setError(err?.response?.data?.error || err?.userMessage || "Unable to load overview");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const pieData = [
    { name: "Available", value: inventory.available, color: "#3b82f6" },
    { name: "Held", value: inventory.held, color: "#f59e0b" },
    { name: "Sold", value: inventory.sold, color: "#64748b" },
  ];
  const activityData = reservations.slice(0, 8).reverse().map((item, index) => ({
    name: `R${index + 1}`,
    reservations: index + 1,
  }));

  const cards = [
    { label: "Total events", value: events.length, icon: CalendarDays },
    { label: "Available seats", value: inventory.available, icon: Ticket },
    { label: "Held seats", value: inventory.held, icon: Timer },
    { label: "Sold seats", value: inventory.sold, icon: CheckCircle2 },
  ];

  return (
    <div className="page">
      <header className="page-header">
        <div><p className="eyebrow">Operations</p><h1>Overview</h1></div>
        <button className="icon-button" onClick={load} aria-label="Refresh overview"><RefreshCw size={17} /></button>
      </header>
      {loading ? (
        <div className="metric-grid">{[1,2,3,4].map((item) => <Skeleton key={item} className="metric-skeleton" />)}</div>
      ) : error ? (
        <div className="error-state"><h3>Overview unavailable</h3><p>{error}</p><button className="button button-secondary" onClick={load}>Try again</button></div>
      ) : (
        <>
          <div className="metric-grid">
            {cards.map(({ label, value, icon: Icon }) => (
              <article className="metric-card" key={label}>
                <div><Icon size={17} /><span>{label}</span></div>
                <strong>{value}</strong>
              </article>
            ))}
          </div>
          <div className="dependency-strip">
            <div><span>API</span><StatusBadge status={health?.live?.status === "ok" ? "OK" : "Unavailable"} /></div>
            <div><Database size={15} /><span>PostgreSQL</span><StatusBadge status={health?.ready?.dependencies?.postgres === "ok" ? "OK" : "Unavailable"} /></div>
            <div><Users size={15} /><span>Redis</span><StatusBadge status={health?.ready?.dependencies?.redis === "ok" ? "OK" : "Unavailable"} /></div>
            <div><Ticket size={15} /><span>Active in browser</span><strong>{reservations.filter((item) => item.status === "PENDING").length}</strong></div>
          </div>
          <div className="overview-grid">
            <section className="panel chart-panel">
              <div className="panel-head"><div><p className="panel-kicker">Browser session</p><h2>Reservation activity</h2></div></div>
              {activityData.length ? (
                <ResponsiveContainer width="100%" height={220}>
                  <AreaChart data={activityData}>
                    <defs><linearGradient id="activity" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#3b82f6" stopOpacity={0.35}/><stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/></linearGradient></defs>
                    <XAxis dataKey="name" stroke="#657084" fontSize={11} tickLine={false} axisLine={false}/>
                    <YAxis stroke="#657084" fontSize={11} tickLine={false} axisLine={false}/>
                    <Tooltip contentStyle={{ background: "#151923", border: "1px solid #262b37", borderRadius: 8 }}/>
                    <Area type="monotone" dataKey="reservations" stroke="#3b82f6" fill="url(#activity)" strokeWidth={2}/>
                  </AreaChart>
                </ResponsiveContainer>
              ) : <div className="chart-empty">No successful reservations in this browser session.</div>}
            </section>
            <section className="panel chart-panel">
              <div className="panel-head"><div><p className="panel-kicker">Live inventory</p><h2>Seat distribution</h2></div></div>
              <div className="pie-wrap">
                <ResponsiveContainer width="55%" height={220}>
                  <PieChart><Pie data={pieData} dataKey="value" innerRadius={58} outerRadius={82} paddingAngle={3} stroke="none">{pieData.map((entry) => <Cell key={entry.name} fill={entry.color}/>)}</Pie><Tooltip contentStyle={{ background: "#151923", border: "1px solid #262b37", borderRadius: 8 }}/></PieChart>
                </ResponsiveContainer>
                <div className="pie-legend">{pieData.map((item) => <div key={item.name}><span><i style={{ background: item.color }}/>{item.name}</span><strong>{item.value}</strong></div>)}</div>
              </div>
            </section>
          </div>
          <div className="overview-bottom">
            <section className="panel activity-panel">
              <div className="panel-head"><div><p className="panel-kicker">Session feed</p><h2>Recent activity</h2></div></div>
              {reservations.length ? reservations.slice(0, 5).map((item) => (
                <div className="activity-row" key={item.id}><div className="activity-dot" /><div><strong>{item.status === "PENDING" ? "Reservation held" : `Reservation ${item.status?.toLowerCase()}`}</strong><span>{item.eventName || "Event"} · Seat {item.seatLabel || "—"}</span></div></div>
              )) : <div className="chart-empty">No reservation activity recorded in this browser.</div>}
            </section>
            <section className="panel quick-actions">
              <div className="panel-head"><div><p className="panel-kicker">Shortcuts</p><h2>Quick actions</h2></div></div>
              <Link className="quick-action" to="/events"><span><CalendarDays size={17}/>Browse events</span><ArrowRight size={16}/></Link>
              <Link className="quick-action" to="/playground"><span><Ticket size={17}/>Open playground</span><ArrowRight size={16}/></Link>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
