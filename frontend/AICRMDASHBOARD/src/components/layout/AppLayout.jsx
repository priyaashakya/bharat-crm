import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { IconRail } from "./IconRail";
import { TopNav } from "./TopNav";
import { Sidebar } from "./Sidebar";
import { CommandPalette } from "./CommandPalette";

/**
 * Authenticated app shell matching the reference fintech dashboard:
 *  - a floating icon-only rail on the left (desktop)
 *  - a labelled slide-in drawer on mobile
 *  - a floating top nav (brand + centered link pill + actions)
 *  - an airy, scrollable content region.
 */
export function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const { pathname } = useLocation();

  /* Ctrl/⌘ + K toggles the command palette */
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="app-bg relative flex h-screen overflow-hidden">
      <div className="animate-float pointer-events-none absolute -left-24 top-1/3 h-72 w-72 rounded-full bg-brand-300/20 blur-3xl" />
      <div className="animate-float-slow pointer-events-none absolute -right-24 bottom-0 h-80 w-80 rounded-full bg-emerald-300/15 blur-3xl" />
      {/* Desktop icon rail */}
      <div className="hidden shrink-0 pl-3 lg:flex">
        <IconRail />
      </div>

      {/* Mobile sidebar drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="absolute left-0 top-0 h-full animate-[slidein_.25s_ease]">
            <Sidebar onNavigate={() => setMobileOpen(false)} />
          </div>
        </div>
      )}

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />

      {/* Main column */}
      <div className="flex flex-1 flex-col overflow-hidden">
        <div className="px-4 pt-4 md:px-6 md:pt-5">
          <TopNav
            onMenuClick={() => setMobileOpen(true)}
            onSearchClick={() => setPaletteOpen(true)}
          />
        </div>
        <main className="flex-1 overflow-y-auto px-4 py-6 md:px-6">
          <div key={pathname} className="stagger mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
