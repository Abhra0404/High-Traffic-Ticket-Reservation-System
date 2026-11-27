import { useCallback, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, RefreshCw, ShoppingCart } from "lucide-react";
import SeatMap from "../components/seats/SeatMap.jsx";
import Skeleton from "../components/ui/Skeleton.jsx";
import StatusBadge from "../components/ui/StatusBadge.jsx";
import { getEvent, getEventSeats, createReservation } from "../services/api.js";
import { useApi } from "../hooks/useApi.js";
import { useApp } from "../context/AppContext.jsx";
import { formatCurrency, formatDate, idempotencyKey, seatLabel } from "../utils/format.js";

export default function SeatSelectionPage() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const { demoUserId, addReservation, addToast } = useApp();
  const [selectedIds, setSelectedIds] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const eventRequest = useCallback(() => getEvent(eventId), [eventId]);
  const seatsRequest = useCallback(() => getEventSeats(eventId), [eventId]);
  const eventState = useApi(eventRequest);
  const seatsState = useApi(seatsRequest);

  const selectedSeats = useMemo(
    () => (seatsState.data || []).filter((seat) => selectedIds.includes(seat.id)),
    [seatsState.data, selectedIds],
  );
  const total = selectedSeats.reduce((sum, seat) => sum + (seat.price || 0), 0);

  const toggleSeat = (seat) => {
    if (seat.status !== "AVAILABLE") return;
    setSelectedIds((current) =>
      current.includes(seat.id)
        ? current.filter((id) => id !== seat.id)
        : [...current, seat.id],
    );
  };

  const reserveSelected = async () => {
    if (!demoUserId) {
      addToast("Set a demo user UUID in the sidebar before reserving.", "error");
      return;
    }
    if (!selectedSeats.length) return;
    setSubmitting(true);
    let successCount = 0;
    for (const seat of selectedSeats) {
      try {
        const response = await createReservation({
          userId: demoUserId,
          eventSeatId: seat.id,
          idempotencyKey: idempotencyKey("reserve"),
        });
        const reservation = response.data.data;
        addReservation({
          ...reservation,
          eventName: eventState.data?.name,
          venue: eventState.data?.venue,
          seatLabel: seatLabel(seat),
          price: seat.price,
        });
        successCount += 1;
      } catch (error) {
        const status = error.response?.status;
        if (status === 409) addToast(`Seat ${seatLabel(seat)} conflicted: ${error.response?.data?.error}`, "error");
        else if (status === 429) addToast(`Seat ${seatLabel(seat)} was rate limited.`, "error");
        else if (status === 400) addToast(error.response?.data?.error || "Invalid reservation request.", "error");
        else addToast(`Seat ${seatLabel(seat)}: ${error.userMessage || "Reservation failed."}`, "error");
      }
    }
    setSubmitting(false);
    setSelectedIds([]);
    if (successCount) addToast(`${successCount} reservation${successCount === 1 ? "" : "s"} created.`, "success");
    await seatsState.refresh();
  };

  if (eventState.loading) return <div className="page"><Skeleton className="page-title-skeleton" /><Skeleton className="map-skeleton" /></div>;
  if (eventState.error) return <div className="page"><div className="error-state"><h3>Event unavailable</h3><p>{eventState.error}</p></div></div>;

  return (
    <div className="page seat-page">
      <header className="page-header">
        <div className="header-with-back">
          <button className="icon-button" onClick={() => navigate("/events")} aria-label="Back to events"><ArrowLeft size={17} /></button>
          <div><p className="eyebrow">Seat selection</p><h1>{eventState.data?.name}</h1></div>
        </div>
        <button className="icon-button" onClick={seatsState.refresh} aria-label="Refresh seat availability"><RefreshCw size={17} /></button>
      </header>
      <div className="seat-layout">
        <section className="panel seat-panel">
          <div className="panel-head">
            <div><p className="panel-kicker">{eventState.data?.venue}</p><h2>{formatDate(eventState.data?.startsAt)}</h2></div>
            <div className="seat-legend">
              <span><i className="legend-available" />Available</span>
              <span><i className="legend-held" />Held</span>
              <span><i className="legend-sold" />Sold</span>
              <span><i className="legend-selected" />Selected</span>
            </div>
          </div>
          {seatsState.loading ? <div className="seat-loading">{[1,2,3,4,5].map((n) => <Skeleton key={n} className="seat-row-skeleton" />)}</div> :
            seatsState.error ? <div className="error-state compact"><h3>Could not load seats</h3><p>{seatsState.error}</p></div> :
              !seatsState.data?.length ? <div className="empty-state"><h3>No seats are configured</h3></div> :
                <SeatMap seats={seatsState.data} selectedIds={selectedIds} onToggle={toggleSeat} />}
        </section>
        <aside className="panel booking-panel">
          <div className="panel-head"><div><p className="panel-kicker">Booking summary</p><h2>{selectedSeats.length} selected</h2></div><ShoppingCart size={18} /></div>
          <div className="selected-seat-list">
            {selectedSeats.length ? selectedSeats.map((seat) => (
              <div className="selected-seat" key={seat.id}>
                <div><strong>{seatLabel(seat)}</strong><span>{seat.section || "Main"} section</span></div>
                <span>{formatCurrency(seat.price)}</span>
              </div>
            )) : <p className="muted">Select available seats from the map.</p>}
          </div>
          <div className="booking-total"><span>Total</span><strong>{formatCurrency(total)}</strong></div>
          <button className="button button-primary button-wide" disabled={!selectedSeats.length || submitting} onClick={reserveSelected}>
            {submitting ? "Reserving..." : "Reserve selected seats"}
          </button>
          <p className="booking-note">Seats are held for 10 minutes after a successful reservation.</p>
        </aside>
      </div>
    </div>
  );
}
