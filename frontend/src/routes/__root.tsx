import { Outlet, createRootRoute, HeadContent, Scripts } from "@tanstack/react-router";
import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/sonner";
import { AppShell } from "@/components/AppShell";

import appCss from "../styles.css?url";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "UrbanFlow — Mobilité Casablanca" },
      { name: "description", content: "Plateforme d'analyse de mobilité urbaine pour Casablanca : réseau de transport, congestion, isochrones et accessibilité." },
    ],
    links: [{ rel: "stylesheet", href: appCss }],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: () => (
    <AppShell>
      <div className="flex-1 grid place-items-center p-8">
        <div className="text-center">
          <h1 className="text-6xl font-bold">404</h1>
          <p className="mt-2 text-muted-foreground">Page introuvable</p>
        </div>
      </div>
    </AppShell>
  ),
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <head><HeadContent /></head>
      <body>{children}<Scripts /></body>
    </html>
  );
}

function RootComponent() {
  const [qc] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 60_000, refetchOnWindowFocus: false } } }));
  return (
    <QueryClientProvider client={qc}>
      <Outlet />
      <Toaster />
    </QueryClientProvider>
  );
}
