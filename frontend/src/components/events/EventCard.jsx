import { ArrowUpRight, CalendarDays, MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import { formatDate } from "../../utils/format.js";

export default function EventCard({ event }) {
  return (
    <article className="event-card">
      <div className="event-card-accent" />
      <div className="event-card-head">
        <div className="event-icon"><CalendarDays size={20} /></div>
        <span className="live-label"><span />Live inventory</span>
      </div>
      <h3>{event.name}</h3>
      <div className="event-meta">
        <span><MapPin size={14} />{event.venue}</span>
        <span><CalendarDays size={14} />{formatDate(event.startsAt)}</span>
      </div>
      <Link className="button button-secondary event-action" to={`/events/${event.id}`}>
        View seats <ArrowUpRight size={15} />
      </Link>
    </article>
  );
}
