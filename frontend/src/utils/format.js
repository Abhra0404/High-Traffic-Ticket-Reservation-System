export function formatDate(value) {
  if (!value) return "Date unavailable";
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function formatCurrency(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value || 0);
}

export function seatLabel(seat) {
  if (!seat) return "";
  return `${seat.row || ""}-${seat.seatNumber || ""}`.replace(/^-/, "");
}

export function idempotencyKey(prefix = "demo") {
  return `${prefix}-${crypto.randomUUID()}`;
}
