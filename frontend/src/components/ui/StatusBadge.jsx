export default function StatusBadge({ status }) {
  const normalized = String(status || "UNKNOWN").toUpperCase();
  const tones = {
    AVAILABLE: "success",
    HELD: "warning",
    SOLD: "neutral",
    PENDING: "warning",
    CONFIRMED: "success",
    CANCELLED: "neutral",
    EXPIRED: "danger",
    OK: "success",
    READY: "success",
  };
  const tone = tones[normalized] || "neutral";
  return <span className={`status-badge status-${tone}`}><span />{normalized}</span>;
}
