import { X } from "lucide-react";

export default function ConfirmDialog({ open, title, description, confirmLabel, onConfirm, onClose, danger }) {
  if (!open) return null;
  return (
    <div className="dialog-backdrop" role="presentation" onMouseDown={onClose}>
      <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title" onMouseDown={(event) => event.stopPropagation()}>
        <div className="dialog-head">
          <h3 id="dialog-title">{title}</h3>
          <button className="icon-button" onClick={onClose} aria-label="Close dialog"><X size={16} /></button>
        </div>
        <p>{description}</p>
        <div className="dialog-actions">
          <button className="button button-secondary" onClick={onClose}>Keep</button>
          <button className={`button ${danger ? "button-danger" : "button-primary"}`} onClick={onConfirm}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}
