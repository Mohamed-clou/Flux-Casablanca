import { usingMock } from "@/lib/api";
import { Badge } from "@/components/ui/badge";

interface Props {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
}

export function Header({ title, subtitle, right }: Props) {
  return (
    <header className="h-16 shrink-0 border-b bg-card/80 backdrop-blur supports-[backdrop-filter]:bg-card/60 px-6 flex items-center justify-between gap-4 z-10">
      <div className="min-w-0">
        <h1 className="text-base md:text-lg font-semibold tracking-tight truncate">{title}</h1>
        {subtitle && <p className="text-xs text-muted-foreground truncate">{subtitle}</p>}
      </div>
      <div className="flex items-center gap-3">
        {right}
        <Badge variant={usingMock ? "secondary" : "default"} className="hidden sm:inline-flex">
          {usingMock ? "Mock data" : "Live API"}
        </Badge>
      </div>
    </header>
  );
}
