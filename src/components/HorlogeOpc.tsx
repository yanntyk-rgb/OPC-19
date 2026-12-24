import { useEffect, useState } from "react";
import { formatHorlogeParis } from "../lib/dateOpc";

export function HorlogeOpc() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="inline-flex items-center gap-2 rounded-lg border border-slate-800 bg-[#0B121B] px-2.5 py-1 text-[11px] text-slate-300">
      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
      <span className="font-mono text-cyan-300">{formatHorlogeParis(now)}</span>
      <span className="text-slate-500">FR</span>
    </div>
  );
}
