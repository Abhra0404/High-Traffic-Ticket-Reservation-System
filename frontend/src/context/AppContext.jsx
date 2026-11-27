import { createContext, useContext, useEffect, useMemo, useState } from "react";

const AppContext = createContext(null);
const USER_KEY = "ticketflow.demoUserId";
const RESERVATIONS_KEY = "ticketflow.reservations";

export function AppProvider({ children }) {
  const [demoUserId, setDemoUserIdState] = useState(
    () => localStorage.getItem(USER_KEY) || "",
  );
  const [reservations, setReservations] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(RESERVATIONS_KEY) || "[]");
    } catch {
      return [];
    }
  });
  const [toasts, setToasts] = useState([]);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    localStorage.setItem(USER_KEY, demoUserId);
  }, [demoUserId]);

  useEffect(() => {
    localStorage.setItem(RESERVATIONS_KEY, JSON.stringify(reservations));
  }, [reservations]);

  const setDemoUserId = (value) => setDemoUserIdState(value.trim());

  const addToast = (message, tone = "info") => {
    const id = crypto.randomUUID();
    setToasts((current) => [...current, { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id));
    }, 4200);
  };

  const dismissToast = (id) =>
    setToasts((current) => current.filter((toast) => toast.id !== id));

  const addReservation = (reservation) => {
    setReservations((current) => [
      reservation,
      ...current.filter((item) => item.id !== reservation.id),
    ]);
  };

  const updateReservation = (reservationId, patch) => {
    setReservations((current) =>
      current.map((item) =>
        item.id === reservationId ? { ...item, ...patch } : item,
      ),
    );
  };

  const removeReservation = (reservationId) => {
    setReservations((current) =>
      current.filter((item) => item.id !== reservationId),
    );
  };

  const value = useMemo(
    () => ({
      demoUserId,
      setDemoUserId,
      reservations,
      addReservation,
      updateReservation,
      removeReservation,
      toasts,
      addToast,
      dismissToast,
      sidebarCollapsed,
      setSidebarCollapsed,
    }),
    [demoUserId, reservations, toasts, sidebarCollapsed],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp must be used within AppProvider");
  return context;
}
