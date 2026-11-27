import { useEffect, useState } from "react";
import { Clock3, TicketCheck } from "lucide-react";
import StatusBadge from "../components/ui/StatusBadge.jsx";
import ConfirmDialog from "../components/ui/ConfirmDialog.jsx";
import { useApp } from "../context/AppContext.jsx";
import { confirmReservation, cancelReservation } from "../services/api.js";
import { formatCurrency, formatDate } from "../utils/format.js";

function Countdown({ expiresAt }) {
  const [remaining, setRemaining] = useState("");
  useEffect(() => {
    const update = () => {
      const ms = new Date(expiresAt).getTime() - Date.now();
      if (!Number.isFinite(ms) || ms <= 0) {
        setRemaining("Expired");
        return;
      }
      const minutes = Math.floor(ms / 60000);
      const seconds = Math.floor((ms % 60000) / 1000);
      setRemaining(`${minutes}:${String(seconds).padStart(2, "0")}`);
    };
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [expiresAt]);
  return <span className="countdown"><Clock3 size={14} />{remaining}</span>;
}

export default function ReservationsPage() {
  const { reservations, demoUserId, updateReservation, removeReservation, addToast } = useApp();
  const [dialog, setDialog] = useState(null);
  const [busyId, setBusyId] = useState("");

  const handleConfirm = async (reservation) => {
    if (!demoUserId) return addToast("Set a demo user UUID in the sidebar first.", "error");
    setBusyId(reservation.id);
    try {
      const response = await confirmReservation(reservation.id, demoUserId);
      updateReservation(reservation.id, response.data.data);
      addToast("Reservation confirmed. Seat is now sold.", "success");
    } catch (error) {
      addToast(error.response?.data?.error || "Could not confirm reservation.", "error");
    } finally {
      setBusyId("");
      setDialog(null);
    }
  };

  const handleCancel = async (reservation) => {
    if (!demoUserId) return addToast("Set a demo user UUID in the sidebar first.", "error");
    setBusyId(reservation.id);
    try {
      const response = await cancelReservation(reservation.id, demoUserId);
      updateReservation(reservation.id, response.data.data);
      addToast("Reservation cancelled. Seat was released.", "success");
    } catch (error) {
      addToast(error.response?.data?.error || "Could not cancel reservation.", "error");
    } finally {
      setBusyId("");
      setDialog(null);
    }
  };

  return (
    <div className="page">
      <header className="page-header">
        <div><p className="eyebrow">Wallet</p><h1>My Reservations</h1></div>
      </header>
      {!reservations.length ? (
        <div className="empty-state large-empty">
          <TicketCheck size={28} />
          <h3>No reservations in this browser session</h3>
          <p>Reservations are created after a backend call succeeds. This interface cannot list other users because no reservation-list API exists.</p>
        </div>
      ) : (
        <div className="reservation-list">
          {reservations.map((reservation) => {
            const pending = reservation.status === "PENDING";
            return (
              <article className="reservation-card" key={reservation.id}>
                <div className="reservation-main">
                  <div className="reservation-icon"><TicketCheck size={19} /></div>
                  <div>
                    <div className="reservation-title-row"><h3>{reservation.eventName || "Reserved event"}</h3><StatusBadge status={reservation.status} /></div>
                    <p>{reservation.venue || "Venue unavailable"} · Seat {reservation.seatLabel || "—"}</p>
                  </div>
                </div>
                <div className="reservation-details">
                  <div><span>Reservation ID</span><code>{reservation.id}</code></div>
                  <div><span>Created</span><strong>{formatDate(reservation.createdAt)}</strong></div>
                  <div><span>Price</span><strong>{formatCurrency(reservation.price)}</strong></div>
                  {pending && <div><span>Expires in</span><Countdown expiresAt={reservation.expiresAt} /></div>}
                </div>
                {(pending || reservation.status === "CONFIRMED") && (
                  <div className="reservation-actions">
                    {pending && <button className="button button-primary" disabled={busyId === reservation.id} onClick={() => setDialog({ type: "confirm", reservation })}>Confirm</button>}
                    <button className="button button-secondary" disabled={busyId === reservation.id} onClick={() => setDialog({ type: "cancel", reservation })}>Cancel</button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
      <ConfirmDialog
        open={!!dialog}
        title={dialog?.type === "confirm" ? "Confirm reservation?" : "Cancel reservation?"}
        description={dialog?.type === "confirm" ? "This marks the seat as SOLD and finalizes the booking." : "This releases the seat and marks the reservation as CANCELLED."}
        confirmLabel={dialog?.type === "confirm" ? "Confirm reservation" : "Cancel reservation"}
        danger={dialog?.type === "cancel"}
        onClose={() => setDialog(null)}
        onConfirm={() => dialog?.type === "confirm" ? handleConfirm(dialog.reservation) : handleCancel(dialog.reservation)}
      />
    </div>
  );
}
