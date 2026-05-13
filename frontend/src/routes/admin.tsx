import { createFileRoute } from "@tanstack/react-router";
import { useState, useRef } from "react";
import { AppShell } from "@/components/AppShell";
import { Header } from "@/components/Header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Upload, FileCheck2, Loader2, Database, CheckCircle2, XCircle } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/admin")({ component: AdminPage });

interface LogEntry { time: string; level: "info" | "ok" | "error"; msg: string; }

function AdminPage() {
  const [file, setFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [logs, setLogs] = useState<LogEntry[]>([
    { time: now(), level: "info", msg: "Système prêt — en attente d'un fichier GTFS." },
  ]);
  const inputRef = useRef<HTMLInputElement>(null);

  function appendLog(level: LogEntry["level"], msg: string) {
    setLogs((l) => [...l, { time: now(), level, msg }]);
  }

  async function handleImport() {
    if (!file) { toast.error("Veuillez sélectionner un fichier GTFS"); return; }
    setImporting(true);
    setProgress(0);
    appendLog("info", `Début import : ${file.name} (${(file.size / 1024).toFixed(1)} Ko)`);
    const steps = [
      "Validation du fichier .zip",
      "Lecture de stops.txt",
      "Lecture de routes.txt",
      "Lecture de trips.txt",
      "Lecture de stop_times.txt",
      "Indexation spatiale",
      "Mise à jour de la base",
    ];
    for (let i = 0; i < steps.length; i++) {
      await new Promise((r) => setTimeout(r, 450));
      appendLog("ok", steps[i]);
      setProgress(Math.round(((i + 1) / steps.length) * 100));
    }
    appendLog("ok", "Import terminé avec succès.");
    toast.success("Données GTFS importées");
    setImporting(false);
  }

  return (
    <AppShell>
      <Header title="Administration" subtitle="Gestion des données GTFS" />
      <main className="flex-1 overflow-auto p-6 bg-muted/30">
        <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Upload card */}
          <Card className="p-6">
            <div className="flex items-center gap-2 mb-4">
              <div className="size-9 rounded-md bg-primary grid place-items-center text-primary-foreground">
                <Database className="size-4" />
              </div>
              <div>
                <div className="text-sm font-semibold">Import GTFS</div>
                <div className="text-xs text-muted-foreground">Fichier .zip au format General Transit Feed Specification</div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="w-full border-2 border-dashed border-border rounded-lg p-8 text-center hover:bg-accent/40 transition-colors"
            >
              {file ? (
                <div className="flex items-center justify-center gap-3">
                  <FileCheck2 className="size-6 text-access" />
                  <div className="text-left">
                    <div className="text-sm font-medium">{file.name}</div>
                    <div className="text-xs text-muted-foreground">{(file.size / 1024).toFixed(1)} Ko · cliquez pour changer</div>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2">
                  <Upload className="size-7 text-muted-foreground" />
                  <div className="text-sm font-medium">Sélectionner un fichier GTFS</div>
                  <div className="text-xs text-muted-foreground">.zip — max 50 Mo</div>
                </div>
              )}
            </button>
            <input
              ref={inputRef}
              type="file"
              accept=".zip"
              className="hidden"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />

            {importing && (
              <div className="mt-4">
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-muted-foreground">Import en cours…</span>
                  <span className="tabular-nums">{progress}%</span>
                </div>
                <div className="h-2 rounded-full bg-muted overflow-hidden">
                  <div className="h-full bg-primary transition-all" style={{ width: `${progress}%` }} />
                </div>
              </div>
            )}

            <div className="mt-5 flex gap-2">
              <Button onClick={handleImport} disabled={!file || importing} className="flex-1">
                {importing ? <><Loader2 className="size-4 mr-2 animate-spin" /> Import…</> : "Importer les données"}
              </Button>
              <Button variant="outline" disabled={importing} onClick={() => { setFile(null); setProgress(0); }}>
                Réinitialiser
              </Button>
            </div>
          </Card>

          {/* Status card */}
          <Card className="p-6">
            <div className="text-sm font-semibold mb-4">Statut du système</div>
            <ul className="space-y-3 text-sm">
              <StatusRow ok label="API Backend" detail="connectée" />
              <StatusRow ok label="Base de données" detail="opérationnelle" />
              <StatusRow ok label="Cache spatial" detail="indexé" />
              <StatusRow ok={false} label="Dernière synchro GTFS" detail="il y a 3 jours" warn />
            </ul>
            <div className="mt-5 grid grid-cols-3 gap-3 pt-4 border-t">
              <Mini label="Arrêts" value="1 248" />
              <Mini label="Lignes" value="84" />
              <Mini label="Trips/j" value="12 410" />
            </div>
          </Card>

          {/* Logs */}
          <Card className="p-6 lg:col-span-2">
            <div className="flex items-center justify-between mb-3">
              <div className="text-sm font-semibold">Logs système</div>
              <Button variant="ghost" size="sm" onClick={() => setLogs([])}>Vider</Button>
            </div>
            <div className="rounded-md bg-foreground/95 text-background font-mono text-xs p-4 max-h-[280px] overflow-auto">
              {logs.length === 0 ? (
                <div className="text-background/50">Aucun log.</div>
              ) : logs.map((l, i) => (
                <div key={i} className="flex gap-3 py-0.5">
                  <span className="text-background/50 shrink-0">{l.time}</span>
                  <span className={l.level === "error" ? "text-red-400" : l.level === "ok" ? "text-emerald-400" : "text-sky-400"}>
                    [{l.level.toUpperCase()}]
                  </span>
                  <span>{l.msg}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </main>
    </AppShell>
  );
}

function StatusRow({ ok, warn, label, detail }: { ok: boolean; warn?: boolean; label: string; detail: string }) {
  return (
    <li className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        {ok ? <CheckCircle2 className="size-4 text-access" /> : <XCircle className={`size-4 ${warn ? "text-warning" : "text-destructive"}`} />}
        <span>{label}</span>
      </div>
      <span className="text-xs text-muted-foreground">{detail}</span>
    </li>
  );
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div className="text-center">
      <div className="text-lg font-bold tabular-nums">{value}</div>
      <div className="text-[11px] text-muted-foreground uppercase tracking-wider">{label}</div>
    </div>
  );
}

function now() {
  return new Date().toLocaleTimeString("fr-FR", { hour12: false });
}
