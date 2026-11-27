import { useCallback, useEffect, useMemo, useState } from "react";
import { Activity, Braces, DatabaseZap, GitBranch, RefreshCw } from "lucide-react";
import StatusBadge from "../components/ui/StatusBadge.jsx";
import { useApp } from "../context/AppContext.jsx";
import { getEvents, getEventSeats, createReservation, confirmReservation, cancelReservation } from "../services/api.js";
import { idempotencyKey, seatLabel } from "../utils/format.js";

function usePlaygroundInventory() {
  const [events, setEvents] = useState([]);
  const [eventId, setEventId] = useState("");
  const [seats, setSeats] = useState([]);
  const [seatId, setSeatId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getEvents().then((data) => {
      setEvents(data);
      setEventId(data[0]?.id || "");
    }).catch((err) => setError(err?.response?.data?.error || "Could not load events")).finally(() => setLoading(false));
  }, []);

  const refreshSeats = useCallback(async (selectedEventId = eventId) => {
    if (!selectedEventId) return;
    setLoading(true);
    setError("");
    try {
      const data = await getEventSeats(selectedEventId);
      setSeats(data);
      setSeatId((current) => data.some((seat) => seat.id === current) ? current : (data.find((seat) => seat.status === "AVAILABLE")?.id || ""));
    } catch (err) {
      setError(err?.response?.data?.error || "Could not load seats");
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => { if (eventId) refreshSeats(eventId); }, [eventId]);

  return { events, eventId, setEventId, seats, seatId, setSeatId, loading, error, refreshSeats };
}

function ConcurrencyModule({ inventory, userId }) {
  const [count, setCount] = useState(20);
  const [running, setRunning] = useState(false);
  const [results, setResults] = useState([]);
  const [startedAt, setStartedAt] = useState(null);
  const summary = useMemo(() => results.reduce((acc, item) => {
    acc[item.status] = (acc[item.status] || 0) + 1;
    return acc;
  }, {}), [results]);

  const run = async () => {
    if (!inventory.seatId || !userId) return;
    setRunning(true);
    setResults([]);
    setStartedAt(Date.now());
    const requests = Array.from({ length: count }, (_, index) => {
      const start = performance.now();
      return createReservation({
        userId,
        eventSeatId: inventory.seatId,
        idempotencyKey: idempotencyKey(`concurrent-${index}`),
      }).then((response) => ({
        request: index + 1,
        status: response.status,
        duration: Math.round(performance.now() - start),
        reservationId: response.data.data.id,
      })).catch((error) => ({
        request: index + 1,
        status: error.response?.status || 0,
        duration: Math.round(performance.now() - start),
        message: error.response?.data?.error || error.userMessage || "Network error",
      }));
    });
    setResults(await Promise.all(requests));
    setRunning(false);
    await inventory.refreshSeats();
  };

  return (
    <div className="playground-module">
      <div className="module-config">
        <label>Concurrent requests<input type="number" min="1" max="100" value={count} onChange={(event) => setCount(Math.max(1, Math.min(100, Number(event.target.value))))}/></label>
        <button className="button button-primary" disabled={running || !inventory.seatId || !userId} onClick={run}>{running ? "Running..." : "Launch requests"}</button>
      </div>
      {!userId && <p className="inline-warning">Set a demo user UUID in the sidebar before running real requests.</p>}
      <div className="status-summary">
        {[201,409,429,500].map((status) => <div key={status} className={`status-count status-${status}`}><strong>{summary[status] || 0}</strong><span>HTTP {status}</span></div>)}
        <div className="status-count"><strong>{startedAt && results.length ? `${Date.now() - startedAt} ms` : "—"}</strong><span>Duration</span></div>
      </div>
      <div className="activity-table">
        <div className="activity-table-head"><span>Request</span><span>Status</span><span>Duration</span><span>Result</span></div>
        {results.map((item) => <div className="activity-table-row" key={item.request}><span>#{item.request}</span><StatusBadge status={item.status}/><span>{item.duration} ms</span><code>{item.reservationId || item.message}</code></div>)}
        {!results.length && <div className="chart-empty">Launch concurrent requests to populate live backend results.</div>}
      </div>
    </div>
  );
}

function IdempotencyModule({ inventory, userId, addReservation, addToast }) {
  const [key, setKey] = useState(() => idempotencyKey("idempotency"));
  const [history, setHistory] = useState([]);
  const [running, setRunning] = useState(false);
  const [originalId, setOriginalId] = useState("");

  const submit = async (mode) => {
    if (!inventory.seatId || !userId) return;
    setRunning(true);
    const seatId = mode === "different" ? inventory.seats.find((seat) => seat.id !== inventory.seatId && seat.status === "AVAILABLE")?.id : inventory.seatId;
    if (!seatId) {
      addToast("No alternate available seat exists for this test.", "error");
      setRunning(false);
      return;
    }
    const start = performance.now();
    try {
      const response = await createReservation({ userId, eventSeatId: seatId, idempotencyKey: key });
      if (!originalId) setOriginalId(response.data.data.id);
      addReservation({ ...response.data.data, seatLabel: seatLabel(inventory.seats.find((seat) => seat.id === seatId) || {}) });
      setHistory((current) => [{ key, mode, status: response.status, duration: Math.round(performance.now() - start), reservationId: response.data.data.id }, ...current]);
    } catch (error) {
      setHistory((current) => [{ key, mode, status: error.response?.status || 0, duration: Math.round(performance.now() - start), message: error.response?.data?.error || error.userMessage }, ...current]);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="playground-module">
      <div className="module-config idempotency-config">
        <label>Idempotency-Key<input value={key} onChange={(event) => setKey(event.target.value)} spellCheck="false"/></label>
        <button className="icon-button" onClick={() => setKey(idempotencyKey("idempotency"))} aria-label="Generate key"><RefreshCw size={16}/></button>
      </div>
      <div className="button-row">
        <button className="button button-primary" disabled={running} onClick={() => submit("original")}>Submit request</button>
        <button className="button button-secondary" disabled={running} onClick={() => submit("replay")}>Replay exact request</button>
        <button className="button button-danger" disabled={running} onClick={() => submit("different")}>Reuse key, different seat</button>
      </div>
      {originalId && <div className="original-id"><span>Original reservation ID</span><code>{originalId}</code></div>}
      <div className="activity-table">
        <div className="activity-table-head"><span>Mode</span><span>Status</span><span>Duration</span><span>Response</span></div>
        {history.map((item, index) => <div className="activity-table-row" key={index}><span>{item.mode}</span><StatusBadge status={item.status}/><span>{item.duration} ms</span><code>{item.reservationId || item.message}</code></div>)}
        {!history.length && <div className="chart-empty">No idempotency requests yet.</div>}
      </div>
    </div>
  );
}

function CacheModule({ inventory }) {
  const [runs, setRuns] = useState([]);
  const [running, setRunning] = useState(false);
  const fetchSeats = async (label) => {
    if (!inventory.eventId) return;
    setRunning(true);
    const start = performance.now();
    await getEventSeats(inventory.eventId);
    setRuns((current) => [{ label, latency: Math.round(performance.now() - start), status: "Backend response" }, ...current].slice(0, 12));
    setRunning(false);
  };
  const concurrent = async () => {
    if (!inventory.eventId) return;
    setRunning(true);
    const start = performance.now();
    await Promise.all(Array.from({ length: 10 }, () => getEventSeats(inventory.eventId)));
    setRuns((current) => [{ label: "10 concurrent reads", latency: Math.round(performance.now() - start), status: "Backend response" }, ...current].slice(0, 12));
    setRunning(false);
  };
  return (
    <div className="playground-module">
      <div className="button-row">
        <button className="button button-secondary" disabled={running} onClick={() => fetchSeats("Cold / first fetch")}>Fetch availability</button>
        <button className="button button-secondary" disabled={running} onClick={() => fetchSeats("Warm follow-up")}>Fetch again</button>
        <button className="button button-primary" disabled={running} onClick={concurrent}>10 concurrent reads</button>
      </div>
      <div className="cache-note"><DatabaseZap size={17}/><p>Cache HIT/MISS is not exposed by this backend. The endpoint response includes inventory only; latency and stampede behavior must be observed through backend logs or Redis tooling.</p></div>
      <div className="activity-table">
        <div className="activity-table-head"><span>Operation</span><span>Latency</span><span>Cache status</span></div>
        {runs.map((item, index) => <div className="activity-table-row" key={index}><span>{item.label}</span><strong>{item.latency} ms</strong><StatusBadge status="Unavailable"/></div>)}
        {!runs.length && <div className="chart-empty">No availability reads yet.</div>}
      </div>
    </div>
  );
}

function LifecycleModule({ inventory, userId, addReservation, addToast }) {
  const [reservation, setReservation] = useState(null);
  const [busy, setBusy] = useState(false);

  const reserve = async () => {
    if (!inventory.seatId || !userId) return;
    setBusy(true);
    try {
      const response = await createReservation({ userId, eventSeatId: inventory.seatId, idempotencyKey: idempotencyKey("lifecycle") });
      const created = response.data.data;
      setReservation(created);
      addReservation({ ...created, seatLabel: seatLabel(inventory.seats.find((seat) => seat.id === inventory.seatId) || {}) });
      await inventory.refreshSeats();
    } catch (error) {
      addToast(error.response?.data?.error || "Reservation failed.", "error");
    } finally { setBusy(false); }
  };
  const confirm = async () => {
    setBusy(true);
    try {
      const response = await confirmReservation(reservation.id, userId);
      setReservation(response.data.data);
      await inventory.refreshSeats();
    } catch (error) { addToast(error.response?.data?.error || "Confirmation failed.", "error"); }
    finally { setBusy(false); }
  };
  const cancel = async () => {
    setBusy(true);
    try {
      const response = await cancelReservation(reservation.id, userId);
      setReservation(response.data.data);
      await inventory.refreshSeats();
    } catch (error) { addToast(error.response?.data?.error || "Cancellation failed.", "error"); }
    finally { setBusy(false); }
  };
  const current = reservation?.status || "AVAILABLE";
  return (
    <div className="playground-module">
      <div className="lifecycle">
        {["AVAILABLE","HELD","CONFIRMED","SOLD"].map((state, index) => <div className={`lifecycle-node ${current === state || (state === "HELD" && current === "PENDING") ? "active" : ""}`} key={state}><span>{index + 1}</span><strong>{state}</strong></div>)}
      </div>
      <p className="lifecycle-expire">HELD → EXPIRED → AVAILABLE is handled by the backend expiration worker.</p>
      <div className="button-row">
        <button className="button button-primary" disabled={busy || !inventory.seatId || !userId} onClick={reserve}>Reserve real seat</button>
        <button className="button button-primary" disabled={busy || reservation?.status !== "PENDING"} onClick={confirm}>Confirm</button>
        <button className="button button-secondary" disabled={busy || !["PENDING","CONFIRMED"].includes(reservation?.status)} onClick={cancel}>Cancel</button>
      </div>
      {reservation && <div className="original-id"><span>Reservation</span><code>{reservation.id}</code><StatusBadge status={reservation.status}/></div>}
    </div>
  );
}

export default function PlaygroundPage() {
  const { demoUserId, addReservation, addToast } = useApp();
  const inventory = usePlaygroundInventory();
  const [tab, setTab] = useState("concurrency");
  const tabs = [
    { id: "concurrency", label: "Concurrency", icon: Activity },
    { id: "idempotency", label: "Idempotency", icon: Braces },
    { id: "cache", label: "Cache", icon: DatabaseZap },
    { id: "lifecycle", label: "Lifecycle", icon: GitBranch },
  ];
  return (
    <div className="page">
      <header className="page-header"><div><p className="eyebrow">Engineering lab</p><h1>System Playground</h1></div></header>
      <section className="panel playground-selector">
        <label>Event<select value={inventory.eventId} onChange={(event) => inventory.setEventId(event.target.value)}>{inventory.events.map((event) => <option value={event.id} key={event.id}>{event.name}</option>)}</select></label>
        <label>Event seat<select value={inventory.seatId} onChange={(event) => inventory.setSeatId(event.target.value)}><option value="">Select seat</option>{inventory.seats.map((seat) => <option value={seat.id} key={seat.id}>{seatLabel(seat)} · {seat.status}</option>)}</select></label>
        <button className="icon-button" onClick={() => inventory.refreshSeats()} aria-label="Refresh seats"><RefreshCw size={16}/></button>
      </section>
      {inventory.error && <div className="error-state compact"><p>{inventory.error}</p></div>}
      <div className="playground-tabs" role="tablist">
        {tabs.map(({ id, label, icon: Icon }) => <button role="tab" aria-selected={tab === id} className={tab === id ? "active" : ""} key={id} onClick={() => setTab(id)}><Icon size={16}/>{label}</button>)}
      </div>
      {tab === "concurrency" && <ConcurrencyModule inventory={inventory} userId={demoUserId}/>}
      {tab === "idempotency" && <IdempotencyModule inventory={inventory} userId={demoUserId} addReservation={addReservation} addToast={addToast}/>}
      {tab === "cache" && <CacheModule inventory={inventory}/>}
      {tab === "lifecycle" && <LifecycleModule inventory={inventory} userId={demoUserId} addReservation={addReservation} addToast={addToast}/>}
    </div>
  );
}
