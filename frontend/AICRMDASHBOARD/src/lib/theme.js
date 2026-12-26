import { useCallback, useEffect, useState } from "react";

/* Light / dark theme — stored in localStorage and applied as
   <html data-theme="dark|light">. index.html sets it before first paint. */
const KEY = "bharat-crm-theme";

export function getTheme() {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

export function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    /* storage unavailable — ignore */
  }
  window.dispatchEvent(new Event("themechange"));
}

export function useTheme() {
  const [theme, set] = useState(getTheme);
  useEffect(() => {
    const sync = () => set(getTheme());
    window.addEventListener("themechange", sync);
    return () => window.removeEventListener("themechange", sync);
  }, []);
  const toggle = useCallback(() => setTheme(getTheme() === "dark" ? "light" : "dark"), []);
  return { theme, toggle };
}
