import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, MapPin, Route as RouteIcon, Bus, TrainFront, X, Loader2 } from "lucide-react";
import { api, type Stop, type Route as RouteT } from "@/lib/api";

type SearchResult = {
  stops: Stop[];
  routes: RouteT[];
};

type Props = {
  placeholder?: string;
  onPickStop?: (s: Stop) => void;
  onPickRoute?: (r: RouteT) => void;
  className?: string;
  width?: string;
};

export function SearchBar({
  placeholder = "Search stops, routes…",
  onPickStop,
  onPickRoute,
  className = "",
  width = "w-80",
}: Props) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);

  const results = useQuery({
    queryKey: ["global-search", q],
    queryFn: () => api.search(q) as Promise<SearchResult>,
    enabled: q.trim().length >= 2,
  });

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  return (
    <div ref={wrap} className={`relative ${width} ${className}`}>
      <div className="flex items-center gap-2 rounded-lg border border-border bg-card/95 px-3 py-2 shadow-lg backdrop-blur">
        <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        <input
          value={q}
          onChange={(e) => { setQ(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          placeholder={placeholder}
          className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
        {results.isFetching && <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-muted-foreground" />}
        {q && (
          <button onClick={() => { setQ(""); setOpen(false); }} className="text-muted-foreground hover:text-foreground">
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
      {open && q.trim().length >= 2 && results.data && (
        <div className="absolute left-0 right-0 top-full z-30 mt-2 max-h-80 overflow-y-auto rounded-lg border border-border bg-card/98 shadow-2xl backdrop-blur">
          {results.data.stops.length === 0 && results.data.routes.length === 0 && (
            <div className="px-3 py-6 text-center text-xs text-muted-foreground">No results</div>
          )}
          {results.data.stops.length > 0 && (
            <div>
              <div className="px-3 pt-2 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Stops</div>
              {results.data.stops.map((s) => (
                <button
                  key={s.id}
                  onClick={() => { onPickStop?.(s); setOpen(false); setQ(""); }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-secondary/60"
                >
                  <MapPin className="h-3.5 w-3.5 text-primary" />
                  <span className="flex-1 truncate">{s.name}</span>
                  <span className="text-[10px] text-muted-foreground">{s.lines.join(", ")}</span>
                </button>
              ))}
            </div>
          )}
          {results.data.routes.length > 0 && (
            <div className="border-t border-border">
              <div className="px-3 pt-2 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Routes</div>
              {results.data.routes.map((r) => (
                <button
                  key={r.id}
                  onClick={() => { onPickRoute?.(r); setOpen(false); setQ(""); }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-secondary/60"
                >
                  {r.type === "tram" ? <TrainFront className="h-3.5 w-3.5" style={{ color: r.color }} /> : <Bus className="h-3.5 w-3.5" style={{ color: r.color }} />}
                  <span className="rounded px-1.5 py-0.5 text-[11px] font-bold" style={{ backgroundColor: r.color + "22", color: r.color }}>{r.short_name}</span>
                  <span className="flex-1 truncate text-muted-foreground">{r.long_name}</span>
                  <RouteIcon className="h-3 w-3 text-muted-foreground" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
