import { useCallback } from "react";
import { RefreshCw } from "lucide-react";
import EventCard from "../components/events/EventCard.jsx";
import Skeleton from "../components/ui/Skeleton.jsx";
import { getEvents } from "../services/api.js";
import { useApi } from "../hooks/useApi.js";

export default function EventsPage() {
  const request = useCallback(() => getEvents(), []);
  const { data: events, loading, error, refresh } = useApi(request);
  return (
    <div className="page">
      <header className="page-header">
        <div><p className="eyebrow">Inventory</p><h1>Events</h1></div>
        <button className="icon-button" onClick={refresh} aria-label="Refresh events"><RefreshCw size={17} /></button>
      </header>
      {loading && <div className="event-grid">{[1,2,3].map((item) => <Skeleton key={item} className="event-card-skeleton" />)}</div>}
      {!loading && error && <div className="error-state"><h3>Could not load events</h3><p>{error}</p><button className="button button-secondary" onClick={refresh}>Try again</button></div>}
      {!loading && !error && events?.length === 0 && <div className="empty-state"><h3>No events found</h3><p>The backend returned an empty event inventory.</p></div>}
      {!loading && !error && events?.length > 0 && <div className="event-grid">{events.map((event) => <EventCard event={event} key={event.id} />)}</div>}
    </div>
  );
}
