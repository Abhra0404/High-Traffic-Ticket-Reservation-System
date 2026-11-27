import { NavLink } from "react-router-dom";
import {
  Activity,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  Menu,
  TicketCheck,
  Wrench,
  X,
} from "lucide-react";
import { useState } from "react";
import { useApp } from "../../context/AppContext.jsx";

const links = [
  { to: "/", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/events", label: "Events", icon: CalendarDays },
  { to: "/reservations", label: "My Reservations", icon: TicketCheck },
  { to: "/playground", label: "System Playground", icon: Wrench },
  { to: "/monitor", label: "System Monitor", icon: Activity },
];

export default function Sidebar() {
  const { sidebarCollapsed, setSidebarCollapsed, demoUserId, setDemoUserId } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const content = (
    <>
      <div className="sidebar-brand">
        <div className="brand-mark"><TicketCheck size={18} /></div>
        {!sidebarCollapsed && <span>TicketFlow</span>}
        <button className="mobile-close icon-button" onClick={() => setMobileOpen(false)} aria-label="Close navigation"><X size={18} /></button>
      </div>
      <nav className="sidebar-nav" aria-label="Primary navigation">
        {links.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} onClick={() => setMobileOpen(false)} title={sidebarCollapsed ? label : undefined}>
            <Icon size={18} />
            {!sidebarCollapsed && <span>{label}</span>}
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-footer">
        {!sidebarCollapsed && (
          <label className="demo-user">
            <span>Demo user ID</span>
            <input
              value={demoUserId}
              onChange={(event) => setDemoUserId(event.target.value)}
              placeholder="Paste UUID"
              spellCheck="false"
            />
          </label>
        )}
        <button className="collapse-button" onClick={() => setSidebarCollapsed(!sidebarCollapsed)} aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}>
          {sidebarCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>
    </>
  );

  return (
    <>
      <button className="mobile-menu icon-button" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><Menu size={20} /></button>
      <aside className={`sidebar ${sidebarCollapsed ? "sidebar-collapsed" : ""}`}>{content}</aside>
      {mobileOpen && <div className="mobile-nav-backdrop" onMouseDown={() => setMobileOpen(false)}>
        <aside className="mobile-sidebar" onMouseDown={(event) => event.stopPropagation()}>{content}</aside>
      </div>}
    </>
  );
}
