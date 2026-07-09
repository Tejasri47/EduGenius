import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { ArrowLeft, Loader2, Search, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { deleteBookmark, listBookmarks } from "@/lib/user.functions";

export const Route = createFileRoute("/_authenticated/bookmarks")({
  head: () => ({ meta: [{ title: "Bookmarks — EduGenie" }, { name: "robots", content: "noindex" }] }),
  component: BookmarksPage,
});

function BookmarksPage() {
  const qc = useQueryClient();
  const list = useServerFn(listBookmarks);
  const del = useServerFn(deleteBookmark);
  const [q, setQ] = useState("");
  const { data = [], isLoading } = useQuery({ queryKey: ["bookmarks"], queryFn: () => list() });

  const filtered = useMemo(() => {
    const s = q.toLowerCase().trim();
    if (!s) return data;
    return data.filter(
      (b) =>
        b.title.toLowerCase().includes(s) ||
        b.prompt.toLowerCase().includes(s) ||
        b.feature.toLowerCase().includes(s),
    );
  }, [q, data]);

  const delMut = useMutation({
    mutationFn: (id: string) => del({ data: { id } }),
    onSuccess: () => {
      toast.success("Bookmark removed");
      qc.invalidateQueries({ queryKey: ["bookmarks"] });
    },
  });

  return (
    <div className="min-h-screen bg-background px-4 py-8 md:px-10">
      <Toaster position="top-right" richColors />
      <div className="mx-auto max-w-4xl">
        <Link to="/dashboard" className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back to dashboard
        </Link>
        <h1 className="text-3xl font-bold tracking-tight">Bookmarks</h1>
        <p className="mt-1 text-sm text-muted-foreground">Your saved AI answers, quizzes, summaries, and roadmaps.</p>

        <div className="mt-6 relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search bookmarks…" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" />
        </div>

        {isLoading ? (
          <div className="mt-8 flex items-center gap-2 text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Loading…</div>
        ) : filtered.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-border p-10 text-center text-muted-foreground">
            No bookmarks yet. Star an answer from the dashboard to save it here.
          </div>
        ) : (
          <ul className="mt-6 space-y-3">
            {filtered.map((b) => (
              <li key={b.id} className="rounded-xl border border-border bg-card p-4 shadow-soft">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-medium uppercase tracking-wider text-primary">{b.feature}</div>
                    <div className="mt-1 truncate font-medium">{b.title}</div>
                    <div className="mt-1 truncate text-sm text-muted-foreground">{b.prompt}</div>
                    <div className="mt-1 text-xs text-muted-foreground">{new Date(b.created_at).toLocaleString()}</div>
                  </div>
                  <Button size="icon" variant="ghost" onClick={() => delMut.mutate(b.id)} aria-label="Remove bookmark">
                    <Star className="h-4 w-4 fill-primary text-primary" />
                  </Button>
                </div>
                <pre className="mt-3 max-h-40 overflow-auto rounded-lg bg-muted p-3 text-xs">
{JSON.stringify(b.response, null, 2)}
                </pre>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
