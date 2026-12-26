import { NavLink } from "react-router-dom";
import {
  LayoutGrid,
  Users,
  Contact2,
  KanbanSquare,
  StickyNote,
  CalendarCheck,
  Settings,
  LogOut,
} from "lucide-react";
import { cn } from "../../lib/utils";
import { useAuth } from "../../context/AuthContext";

/* Primary nav as an icon-only rail (reference style): a floating rounded
   column, active item rendered as a solid green circle, with settings /
   logout pinned to the bottom. */
const NAV = [
  { to: "/", label: "Dashboard", icon: LayoutGrid, end: true },
  { to: "/leads", label: "Leads", icon: Users },
  { to: "/contacts", label: "Contacts", icon: Contact2 },
  { to: "/pipeline", label: "Pipeline", icon: KanbanSquare },
  { to: "/notes", label: "Notes", icon: StickyNote },
  { to: "/tasks", label: "Follow-ups", icon: CalendarCheck },
];

function RailLink({ to, label, icon: Icon, end }) {
  return (
    <NavLink
      to={to}
      end={end}
      title={label}
      className={({ isActive }) =>
        cn(
          "group relative flex h-11 w-11 items-center justify-center rounded-2xl transition-all duration-200 hover:scale-105",
          isActive
            ? "brand-gradient glow text-white"
            : "text-ink-soft hover:bg-surface-muted hover:text-ink"
        )
      }
    >
      <Icon className="h-5 w-5 transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110" />
      {/* Tooltip on hover */}
      <span className="pointer-events-none absolute left-full ml-3 hidden whitespace-nowrap rounded-lg bg-ink px-2.5 py-1 text-xs font-medium text-canvas shadow-lg opacity-0 transition group-hover:opacity-100 lg:block">
        {label}
      </span>
    </NavLink>
  );
}

export function IconRail() {
  const { logout } = useAuth();

  return (
    <aside className="glass relative z-10 my-4 flex h-fit flex-col items-center gap-2 self-center rounded-[2rem] px-2.5 py-5">
      {/* Primary nav */}
      <nav className="flex flex-col items-center gap-2">
        {NAV.map((item) => (
          <RailLink key={item.to} {...item} />
        ))}
      </nav>

      {/* Divider then settings + logout — kept within the vertically centered group */}
      <div className="my-1 h-px w-6 bg-line" />
      <RailLink to="/settings" label="Settings" icon={Settings} />
      <button
        onClick={logout}
        title="Log out"
        className="flex h-11 w-11 items-center justify-center rounded-2xl text-ink-soft transition hover:bg-rose-50 hover:text-rose-600"
      >
        <LogOut className="h-5 w-5" />
      </button>
    </aside>
  );
}
