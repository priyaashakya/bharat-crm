import { useEffect, useRef, useState } from "react";

/**
 * Animated number: counts up from 0 to the number inside a formatted value,
 * keeping prefix/suffix/format, e.g. "₹74,50,000", "₹12.5Cr", "24", "62%".
 * Non-numeric values (or JSX) are rendered as-is.
 */
const NUM = /(\d[\d,]*)(\.\d+)?/;

export function CountUp({ value, duration = 1100 }) {
  const text = typeof value === "number" ? String(value) : value;
  const match = typeof text === "string" ? text.match(NUM) : null;
  const target = match ? parseFloat(match[0].replace(/,/g, "")) : null;
  const [shown, setShown] = useState(0);
  const raf = useRef(0);

  useEffect(() => {
    if (target == null) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setShown(target);
      return;
    }
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(2, -10 * t); // easeOutExpo
      setShown(target * (t === 1 ? 1 : eased));
      if (t < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [target, duration]);

  if (target == null) return <>{value}</>;

  const decimals = match[2] ? match[2].length - 1 : 0;
  const hasCommas = match[1].includes(",");
  const formatted = hasCommas
    ? new Intl.NumberFormat("en-IN", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      }).format(shown)
    : shown.toFixed(decimals);

  return <>{text.replace(NUM, formatted)}</>;
}
