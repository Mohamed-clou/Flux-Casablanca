import { useEffect, useState } from "react";
import { getApiMode, onApiModeChange } from "@/lib/api";
import { Database } from "lucide-react";

export function MockBanner() {
  const [mode, setMode] = useState(getApiMode());
  useEffect(() => onApiModeChange(setMode) as any, []);
  if (mode !== "mock") return null;
  return (
    <div className="flex items-center gap-2 border-b border-warning/30 bg-warning/10 px-4 py-1.5 text-xs text-warning">
      <Database className="h-3.5 w-3.5" />
      <span>Mock Data Mode — backend not connected. Set <code className="rounded bg-warning/20 px-1">VITE_API_BASE</code> to connect FastAPI.</span>
    </div>
  );
}
