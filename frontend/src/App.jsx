import { Navigate, Route, Routes } from "react-router-dom";
import { AppProvider } from "./context/AppContext.jsx";
import Sidebar from "./components/layout/Sidebar.jsx";
import Toasts from "./components/ui/Toast.jsx";
import OverviewPage from "./pages/OverviewPage.jsx";
import EventsPage from "./pages/EventsPage.jsx";
import SeatSelectionPage from "./pages/SeatSelectionPage.jsx";
import ReservationsPage from "./pages/ReservationsPage.jsx";
import PlaygroundPage from "./pages/PlaygroundPage.jsx";
import MonitorPage from "./pages/MonitorPage.jsx";

export default function App() {
  return (
    <AppProvider>
      <div className="app-shell">
        <Sidebar />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<OverviewPage />} />
            <Route path="/events" element={<EventsPage />} />
            <Route path="/events/:eventId" element={<SeatSelectionPage />} />
            <Route path="/reservations" element={<ReservationsPage />} />
            <Route path="/playground" element={<PlaygroundPage />} />
            <Route path="/monitor" element={<MonitorPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <Toasts />
      </div>
    </AppProvider>
  );
}
