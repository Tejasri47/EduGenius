import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { ArrowLeft, Loader2, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { clearAllHistory, deleteHistoryItem, listHistory } from "@/lib/user.functions";

export const Route = createFileRoute("/_authenticated/history")({
  head: () => ({ meta: [{ title: "History — EduGenie" }, { name: "robots", content: "noindex" }] }),
  component: HistoryPage,
});

function HistoryPage() {
  const qc = useQueryClient();
  const list = useServerFn(listHistory);
  const del = useServerFn(deleteHistoryItem);
  const clearAll = useServerFn(clearAllHistory);
  const [q, setQ] = useState("");
  const { data = [], isLoading } = useQuery({ queryKey: ["history"], queryFn: () => list() });

  const filtered = useMemo(() => {
    const s = q.toLowerCase().trim();
    if (!s) return data;
    return data.filter(
      (h) => h.prompt.toLowerCase().includes(s) || h.feature.toLowerCase().includes(s),
    );
  }, [q, data]);

  const delMut = useMutation({
    mutationFn: (id: string) => del({ data: { id } }),
    onSuccess: () => {
      toast.success("Deleted");
      qc.invalidateQueries({ queryKey: ["history"] });
    },
  });
  const clearMut = useMutation({
    mutationFn: () => clearAll(),
    onSuccess: () => {
      toast.success("History cleared");
      qc.invalidateQueries({ queryKey: ["history"] });
    },
  });

  return (
    <div className="min-h-screen bg-background px-4 py-8 md:px-10">
      <Toaster position="top-right" richColors />
      <div className="mx-auto max-w-4xl">
        <Link to="/dashboard" className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back to dashboard
        </Link>
        <div className="flex items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">AI History</h1>
            <p className="mt-1 text-sm text-muted-foreground">Every question, concept, quiz, summary, and roadmap you've generated.</p>
          </div>
          {data.length > 0 && (
            <Button variant="outline" onClick={() => clearMut.mutate()} disabled={clearMut.isPending}>
              <Trash2 className="mr-2 h-4 w-4" /> Clear all
            </Button>
          )}
        </div>

        <div className="mt-6 relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search history…" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" />
        </div>

        {isLoading ? (
          <div className="mt-8 flex items-center gap-2 text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Loading…</div>
        ) : filtered.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-border p-10 text-center text-muted-foreground">
            No history yet. Head back to the dashboard and try a feature.
          </div>
        ) : (
          <ul className="mt-6 space-y-3">
            {filtered.map((h) => (
              <li key={h.id} className="rounded-xl border border-border bg-card p-4 shadow-soft">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-medium uppercase tracking-wider text-primary">{h.feature}</div>
                    <div className="mt-1 truncate font-medium">{h.prompt}</div>
                    <div className="mt-1 text-xs text-muted-foreground">
                      {new Date(h.created_at).toLocaleString()}
                    </div>
                  </div>
                  <Button size="icon" variant="ghost" onClick={() => delMut.mutate(h.id)} aria-label="Delete">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
                <pre className="mt-3 max-h-40 overflow-auto rounded-lg bg-muted p-3 text-xs">
{JSON.stringify(h.response, null, 2)}
                </pre>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
