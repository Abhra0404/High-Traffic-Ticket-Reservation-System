import { seatLabel } from "../../utils/format.js";

export default function SeatMap({ seats, selectedIds, onToggle }) {
  const grouped = seats.reduce((groups, seat) => {
    const row = seat.row || `Row ${seat.rowIndex || "?"}`;
    groups[row] = groups[row] || [];
    groups[row].push(seat);
    return groups;
  }, {});

  const rows = Object.entries(grouped).sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }));

  return (
    <div className="seat-map" role="group" aria-label="Interactive seat map">
      <div className="stage"><span>STAGE</span></div>
      <div className="seat-rows">
        {rows.map(([rowName, rowSeats]) => (
          <div className="seat-row" key={rowName}>
            <span className="row-label">{rowName}</span>
            <div className="seat-row-seats">
              {rowSeats.sort((a, b) => (a.seatNumber || 0) - (b.seatNumber || 0)).map((seat) => {
                const available = seat.status === "AVAILABLE";
                const selected = selectedIds.includes(seat.id);
                return (
                  <button
                    key={seat.id}
                    type="button"
                    className={`seat seat-${seat.status?.toLowerCase()} ${selected ? "seat-selected" : ""}`}
                    disabled={!available}
                    aria-pressed={selected}
                    aria-label={`${seatLabel(seat)}, ${seat.status}, ${seat.price} rupees`}
                    title={`${seatLabel(seat)} · ${seat.status}`}
                    onClick={() => onToggle(seat)}
                  >
                    {seat.seatNumber || ""}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
