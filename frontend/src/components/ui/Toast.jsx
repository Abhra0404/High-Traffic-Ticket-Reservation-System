import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { useApp } from "../../context/AppContext.jsx";

export default function Toasts() {
  const { toasts, dismissToast } = useApp();
  return (
    <div className="toast-stack" aria-live="polite">
      {toasts.map((toast) => (
        <div className={`toast toast-${toast.tone}`} key={toast.id}>
          {toast.tone === "success" ? <CheckCircle2 size={17} /> :
            toast.tone === "error" ? <AlertCircle size={17} /> : <Info size={17} />}
          <span>{toast.message}</span>
          <button onClick={() => dismissToast(toast.id)} aria-label="Dismiss notification">
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
