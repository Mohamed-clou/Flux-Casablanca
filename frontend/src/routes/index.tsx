import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import maplibregl from "maplibre-gl";
import {
  Activity, Navigation, Compass, ArrowRight, Bus, TrainFront, Github,
  Sparkles, MapPin, Radar,
} from "lucide-react";
import { MockBanner } from "@/components/mock-banner";
import { mockRoutes, mockStops, CASA_CENTER } from "@/lib/mock-data";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Transport Flux Casablanca — Smart Public Transport" },
      { name: "description", content: "Track trams and buses in real time, plan journeys, and explore Casablanca's public transport network." },
    ],
  }),
  component: Landing,
});

function Landing() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <MockBanner />
      <Header />
      <Hero />
      <Stats />
      <Features />
      <CTA />
      <Footer />
    </div>
  );
}

function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-6">
        <Link to="/" className="flex items-center gap-2">
          <div className="grid h-8 w-8 place-items-center rounded-md bg-gradient-to-br from-primary to-accent text-primary-foreground">
            <Bus className="h-4 w-4" />
          </div>
          <span className="text-sm font-semibold tracking-tight">Transport Flux</span>
        </Link>
        <div className="flex items-center gap-2">
          <Link to="/admin" className="hidden rounded-md px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground md:inline">Admin</Link>
          <Link to="/app/live-map" className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3.5 py-1.5 text-xs font-medium text-primary-foreground hover:opacity-90">
            Open app <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(80%_60%_at_50%_0%,oklch(0.4_0.15_220/0.35),transparent_70%)]" />
      <div className="absolute inset-0 -z-10 [background-image:linear-gradient(to_right,oklch(1_0_0/0.03)_1px,transparent_1px),linear-gradient(to_bottom,oklch(1_0_0/0.03)_1px,transparent_1px)] [background-size:40px_40px] [mask-image:radial-gradient(ellipse_at_top,black,transparent_75%)]" />
      <div className="mx-auto flex max-w-4xl flex-col items-center px-6 py-28 text-center md:py-40">
        <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs text-primary">
          <Sparkles className="h-3 w-3" /> Real-time · GTFS powered
        </div>
        <h1 className="mt-6 max-w-3xl text-5xl font-bold leading-[1.05] tracking-tight md:text-7xl">
          Casablanca's transit, <span className="bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent">in motion</span>.
        </h1>
        <p className="mt-6 max-w-xl text-base text-muted-foreground md:text-lg">
          A modern mobility platform to track trams and buses live, plan trips, and explore the network — all from one map.
        </p>
        <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
          <Link to="/app/live-map" className="inline-flex items-center gap-2 rounded-md bg-primary px-6 py-3 text-sm font-medium text-primary-foreground shadow-lg shadow-primary/20 hover:opacity-90">
            Launch live map <ArrowRight className="h-4 w-4" />
          </Link>
          <Link to="/app/journey" className="inline-flex items-center gap-2 rounded-md border border-border bg-card/40 px-6 py-3 text-sm hover:bg-card">
            Plan a journey
          </Link>
        </div>
        <div className="mt-16 w-full max-w-4xl">
          <HeroMap />
        </div>
      </div>
    </section>
  );
}

function HeroMap() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    const map = new maplibregl.Map({
      container: ref.current,
      style: "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json",
      center: CASA_CENTER, zoom: 11.4, interactive: false, attributionControl: false,
    });
    map.on("load", () => {
      map.addSource("routes", {
        type: "geojson",
        data: {
          type: "FeatureCollection", features: mockRoutes.map((r) => ({
            type: "Feature", properties: { color: r.color },
            geometry: { type: "LineString", coordinates: r.geometry },
          })),
        },
      });
      map.addLayer({ id: "rt-glow", type: "line", source: "routes", paint: { "line-color": ["get", "color"], "line-width": 8, "line-opacity": 0.3, "line-blur": 5 } });
      map.addLayer({ id: "rt-line", type: "line", source: "routes", paint: { "line-color": ["get", "color"], "line-width": 2.5 } });
      map.addSource("stops", {
        type: "geojson",
        data: { type: "FeatureCollection", features: mockStops.map((s) => ({ type: "Feature", properties: {}, geometry: { type: "Point", coordinates: [s.lon, s.lat] } })) },
      });
      map.addLayer({ id: "st-dot", type: "circle", source: "stops", paint: { "circle-radius": 2.5, "circle-color": "#fff", "circle-opacity": 0.7 } });
    });
    return () => map.remove();
  }, []);
  return (
    <div className="relative overflow-hidden rounded-2xl border border-border bg-card shadow-2xl shadow-primary/10">
      <div ref={ref} className="aspect-[16/9] w-full" />
      <div className="pointer-events-none absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-md bg-background/80 px-2.5 py-1 text-xs backdrop-blur">
        <span className="relative flex h-1.5 w-1.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-75" />
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-success" />
        </span>
        Live preview
      </div>
    </div>
  );
}

function Stats() {
  const items = [
    { n: "412K", l: "Daily riders" },
    { n: "32+", l: "Network stops" },
    { n: "5", l: "Active lines" },
    { n: "<5s", l: "Refresh rate" },
  ];
  return (
    <section className="border-y border-border/60 bg-card/30 py-14">
      <div className="mx-auto grid max-w-5xl grid-cols-2 gap-8 px-6 md:grid-cols-4">
        {items.map((it) => (
          <div key={it.l} className="text-center">
            <div className="bg-gradient-to-b from-foreground to-foreground/50 bg-clip-text text-4xl font-semibold tracking-tight text-transparent md:text-5xl">{it.n}</div>
            <div className="mt-2 text-xs uppercase tracking-wider text-muted-foreground">{it.l}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

function Features() {
  const items = [
    { icon: Activity, t: "Live tracking", d: "Every tram and bus, refreshed in seconds, with bearing-aware vehicle markers." },
    { icon: Navigation, t: "Journey planning", d: "Multimodal routing with walking, transfers, and per-leg travel times." },
    { icon: Compass, t: "Coverage maps", d: "Isochrones reveal where you can reach in 10, 20, or 30 minutes." },
    { icon: Radar, t: "Nearby stops", d: "Geolocate the closest stops and see walking time at a glance." },
    { icon: MapPin, t: "Smart stops", d: "Search any stop, see real-time arrivals and which lines pass through." },
    { icon: TrainFront, t: "Full network", d: "Trams, buses, and interchanges — one unified map for the whole city." },
  ];
  return (
    <section className="py-24">
      <div className="mx-auto max-w-6xl px-6">
        <div className="mx-auto max-w-2xl text-center">
          <div className="text-xs uppercase tracking-[0.2em] text-primary">Capabilities</div>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight md:text-4xl">Everything you need to move through Casablanca</h2>
        </div>
        <div className="mt-14 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {items.map((it) => (
            <div key={it.t} className="group rounded-xl border border-border bg-card/40 p-6 transition-colors hover:border-primary/40 hover:bg-card">
              <div className="grid h-10 w-10 place-items-center rounded-md bg-primary/10 text-primary">
                <it.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-5 text-base font-semibold">{it.t}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{it.d}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function CTA() {
  return (
    <section className="border-t border-border/60 py-24">
      <div className="relative mx-auto max-w-3xl overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-card via-card to-primary/10 p-12 text-center">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(60%_60%_at_50%_0%,oklch(0.5_0.18_220/0.25),transparent_70%)]" />
        <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">Start exploring the network</h2>
        <p className="mt-3 text-muted-foreground">Open the live map and watch Casablanca's transit move in real time.</p>
        <Link to="/app/live-map" className="mt-7 inline-flex items-center gap-2 rounded-md bg-primary px-6 py-3 text-sm font-medium text-primary-foreground shadow-lg shadow-primary/20 hover:opacity-90">
          Launch live map <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-border/60 py-10 text-sm text-muted-foreground">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 md:flex-row">
        <div className="flex items-center gap-2">
          <div className="grid h-6 w-6 place-items-center rounded bg-gradient-to-br from-primary to-accent text-primary-foreground">
            <Bus className="h-3 w-3" />
          </div>
          <span>© {new Date().getFullYear()} Transport Flux Casablanca</span>
        </div>
        <div className="flex items-center gap-5">
          <a href="#" className="hover:text-foreground">About</a>
          <a href="#" className="hover:text-foreground">API</a>
          <Link to="/admin" className="hover:text-foreground">Admin</Link>
          <a href="#" className="hover:text-foreground" aria-label="GitHub"><Github className="h-4 w-4" /></a>
        </div>
      </div>
    </footer>
  );
}
