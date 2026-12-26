import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  LayoutGrid,
  Users,
  Contact2,
  KanbanSquare,
  StickyNote,
  CalendarCheck,
  Settings,
  Moon,
  Sun,
  LogOut,
  CornerDownLeft,
} from "lucide-react";
import { cn } from "../../lib/utils";
import { useTheme } from "../../lib/theme";
import { useAuth } from "../../context/AuthContext";

/* Ctrl/⌘ + K command palette: jump to any page or run a quick action. */
export function CommandPalette({ open, onClose }) {
  const navigate = useNavigate();
  const { theme, toggle } = useTheme();
  const { logout } = useAuth();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef(null);

  const items = useMemo(() => {
    const go = (to) => () => navigate(to);
    return [
      { label: "Dashboard", group: "Pages", icon: LayoutGrid, run: go("/") },
      { label: "Leads", group: "Pages", icon: Users, run: go("/leads") },
      { label: "Contacts", group: "Pages", icon: Contact2, run: go("/contacts") },
      { label: "Pipeline", group: "Pages", icon: KanbanSquare, run: go("/pipeline") },
      { label: "Notes", group: "Pages", icon: StickyNote, run: go("/notes") },
      { label: "Follow-ups", group: "Pages", icon: CalendarCheck, run: go("/tasks") },
      { label: "Settings", group: "Pages", icon: Settings, run: go("/settings") },
      {
        label: theme === "dark" ? "Switch to light mode" : "Switch to dark mode",
        group: "Actions",
        icon: theme === "dark" ? Sun : Moon,
        run: toggle,
      },
      { label: "Log out", group: "Actions", icon: LogOut, run: logout },
    ];
  }, [navigate, theme, toggle, logout]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? items.filter((i) => i.label.toLowerCase().includes(q)) : items;
  }, [items, query]);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActive(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => setActive(0), [query]);

  if (!open) return null;

  const run = (item) => {
    onClose();
    item?.run();
  };

  const onKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => (results.length ? (a + 1) % results.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (results.length ? (a - 1 + results.length) % results.length : 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      run(results[active]);
    } else if (e.key === "Escape") {
      onClose();
    }
  };

  let lastGroup = null;
  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center px-4 pt-[14vh]">
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-label="Command palette"
        onKeyDown={onKeyDown}
        className="glass-strong relative w-full max-w-xl animate-pop overflow-hidden rounded-3xl shadow-[var(--shadow-pop)]"
      >
        <div className="flex items-center gap-3 border-b border-line px-5">
          <Search className="h-[18px] w-[18px] text-ink-soft" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search pages and actions…"
            className="h-14 flex-1 border-0 bg-transparent text-[15px] text-ink outline-none placeholder:text-ink-soft/60 focus:shadow-none"
          />
          <kbd className="rounded-md border border-line px-1.5 py-0.5 text-[11px] text-ink-soft">
            Esc
          </kbd>
        </div>

        <ul className="max-h-80 overflow-y-auto p-2">
          {results.length === 0 && (
            <li className="px-4 py-8 text-center text-sm text-ink-soft">
              No results for “{query}”
            </li>
          )}
          {results.map((item, i) => {
            const showGroup = item.group !== lastGroup;
            lastGroup = item.group;
            const Icon = item.icon;
            return (
              <li key={item.label}>
                {showGroup && (
                  <p className="px-3 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wider text-ink-soft/70">
                    {item.group}
                  </p>
                )}
                <button
                  onMouseEnter={() => setActive(i)}
                  onClick={() => run(item)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition",
                    i === active
                      ? "brand-gradient text-white shadow-[var(--shadow-glow)]"
                      : "text-ink hover:bg-surface-muted"
                  )}
                >
                  <Icon className="h-[18px] w-[18px]" />
                  <span className="flex-1">{item.label}</span>
                  {i === active && <CornerDownLeft className="h-4 w-4 opacity-80" />}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
