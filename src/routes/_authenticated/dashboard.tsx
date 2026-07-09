import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Brain,
  BookOpen,
  ListChecks,
  FileText,
  Map as MapIcon,
  History as HistoryIcon,
  Settings as SettingsIcon,
  GraduationCap,
  Copy,
  Volume2,
  Mic,
  Download,
  Trash2,
  Sun,
  Moon,
  Loader2,
  Sparkles,
  Star,
  ArrowLeft,
  Timer,
  RotateCcw,
} from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  answerQuestion,
  explainConcept,
  generateQuiz,
  summarize,
  generateRoadmap,
} from "@/lib/edugenie.functions";
import { addBookmark, deleteBookmark, saveHistory } from "@/lib/user.functions";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { User as UserIcon, LogOut, Bookmark } from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — EduGenie" },
      { name: "description", content: "Your AI study workspace: Q&A, concepts, quizzes, summaries, and roadmaps." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Dashboard,
});

type FeatureKey = "qa" | "concept" | "quiz" | "summary" | "roadmap" | "history" | "settings";

interface HistoryItem {
  id: string;
  feature: Exclude<FeatureKey, "history" | "settings">;
  input: string;
  output: unknown;
  ts: number;
  bookmarked?: boolean;
}

const NAV: { key: FeatureKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: "qa", label: "Question Answering", icon: Brain },
  { key: "concept", label: "Concept Explanation", icon: BookOpen },
  { key: "quiz", label: "Quiz Generator", icon: ListChecks },
  { key: "summary", label: "Text Summarizer", icon: FileText },
  { key: "roadmap", label: "Learning Roadmap", icon: MapIcon },
  { key: "history", label: "History", icon: HistoryIcon },
  { key: "settings", label: "Settings", icon: SettingsIcon },
];

/* ------------------------------ helpers ------------------------------ */

function useLocalStorage<T>(key: string, initial: T): [T, (v: T | ((p: T) => T)) => void] {
  const [val, setVal] = useState<T>(initial);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) setVal(JSON.parse(raw) as T);
    } catch {
      /* ignore */
    }
  }, [key]);
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch {
      /* ignore */
    }
  }, [key, val]);
  return [val, setVal];
}

function speak(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    toast.error("Speech synthesis not supported");
    return;
  }
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.rate = 1;
  window.speechSynthesis.speak(u);
}

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard");
  } catch {
    toast.error("Copy failed");
  }
}

function downloadText(filename: string, text: string) {
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function downloadPDF(filename: string, html: string) {
  const w = window.open("", "_blank");
  if (!w) return;
  w.document.write(`<!doctype html><html><head><title>${filename}</title>
    <style>body{font-family:Inter,system-ui,sans-serif;padding:40px;color:#222;line-height:1.6}
    h1{color:#5b21b6}h2{color:#1e40af;margin-top:24px}li{margin:4px 0}</style>
    </head><body>${html}<script>window.onload=()=>{window.print();}</script></body></html>`);
  w.document.close();
}

/* ------------------------------ dashboard ------------------------------ */

function Dashboard() {
  const [active, setActive] = useState<FeatureKey>("qa");
  const [dark, setDark] = useLocalStorage<boolean>("edu.dark", false);
  const [history, setHistory] = useLocalStorage<HistoryItem[]>("edu.history", []);
  const { user } = useAuth();
  const saveHistoryFn = useServerFn(saveHistory);
  const addBookmarkFn = useServerFn(addBookmark);
  const deleteBookmarkFn = useServerFn(deleteBookmark);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  const displayName =
    (user?.user_metadata?.name as string | undefined) ??
    (user?.user_metadata?.full_name as string | undefined) ??
    user?.email?.split("@")[0] ??
    "there";
  const avatarUrl = (user?.user_metadata?.avatar_url as string | undefined) ?? "";

  const pushHistory = (item: Omit<HistoryItem, "id" | "ts">) => {
    setHistory((prev) => [{ ...item, id: crypto.randomUUID(), ts: Date.now() }, ...prev].slice(0, 100));
    // Mirror to cloud DB (fire-and-forget)
    saveHistoryFn({
      data: { feature: item.feature, prompt: item.input, response: item.output as unknown },
    }).catch(() => {});
  };

  const clearHistory = () => setHistory([]);
  const toggleBookmark = (id: string) => {
    setHistory((prev) => {
      const target = prev.find((h) => h.id === id);
      const next = prev.map((h) => (h.id === id ? { ...h, bookmarked: !h.bookmarked } : h));
      if (target) {
        const nowBookmarked = !target.bookmarked;
        if (nowBookmarked) {
          addBookmarkFn({
            data: {
              feature: target.feature,
              title: target.input.slice(0, 120),
              prompt: target.input,
              response: target.output as unknown,
            },
          })
            .then(() => toast.success("Bookmarked"))
            .catch(() => {});
        } else {
          // best-effort: no server id tracked locally; silently ignore
          void deleteBookmarkFn;
        }
      }
      return next;
    });
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    window.location.href = "/";
  };

  return (
    <div className="flex min-h-screen bg-background">
      <Toaster position="top-right" richColors />

      {/* Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-72 shrink-0 flex-col border-r border-sidebar-border bg-sidebar p-4 md:flex">
        <Link to="/" className="mb-6 flex items-center gap-2 px-2">
          <div className="grid h-9 w-9 place-items-center rounded-xl gradient-brand text-white">
            <GraduationCap className="h-5 w-5" />
          </div>
          <span className="text-lg font-bold tracking-tight">EduGenie</span>
        </Link>
        <nav className="flex-1 space-y-1">
          {NAV.map((item) => {
            const Icon = item.icon;
            const isActive = active === item.key;
            return (
              <button
                key={item.key}
                onClick={() => setActive(item.key)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? "gradient-brand text-white shadow-soft"
                    : "text-sidebar-foreground hover:bg-sidebar-accent"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </nav>
        <div className="mt-4 space-y-1 border-t border-sidebar-border pt-3">
          <Link to="/profile" className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-sidebar-foreground hover:bg-sidebar-accent">
            <UserIcon className="h-4 w-4" /> Profile
          </Link>
          <Link to="/history" className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-sidebar-foreground hover:bg-sidebar-accent">
            <HistoryIcon className="h-4 w-4" /> Cloud history
          </Link>
          <Link to="/bookmarks" className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-sidebar-foreground hover:bg-sidebar-accent">
            <Bookmark className="h-4 w-4" /> Bookmarks
          </Link>
          <button onClick={signOut} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-sidebar-foreground hover:bg-sidebar-accent">
            <LogOut className="h-4 w-4" /> Sign out
          </button>
          <Link to="/" className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-sidebar-foreground hover:bg-sidebar-accent">
            <ArrowLeft className="h-4 w-4" /> Back home
          </Link>
        </div>
      </aside>

      {/* Mobile top nav */}
      <div className="fixed inset-x-0 top-0 z-40 flex items-center gap-2 overflow-x-auto border-b border-border bg-card/90 px-3 py-2 backdrop-blur md:hidden">
        {NAV.map((n) => (
          <button
            key={n.key}
            onClick={() => setActive(n.key)}
            className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium ${
              active === n.key ? "gradient-brand text-white" : "bg-muted text-muted-foreground"
            }`}
          >
            {n.label}
          </button>
        ))}
      </div>

      {/* Main */}
      <main className="flex-1 px-4 pb-16 pt-16 md:px-10 md:pt-8">
        <div className="mx-auto max-w-5xl">
          <div className="mb-6 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-full gradient-brand text-white">
                {avatarUrl ? (
                  <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                  <UserIcon className="h-5 w-5" />
                )}
              </div>
              <div className="min-w-0">
                <h1 className="truncate text-2xl font-bold tracking-tight md:text-3xl">
                  Welcome back, {displayName} 👋
                </h1>
                <p className="mt-0.5 truncate text-sm text-muted-foreground">
                  {NAV.find((n) => n.key === active)?.label} • Powered by{" "}
                  <span className="gradient-text font-semibold">EduGenie AI</span>
                </p>
              </div>
            </div>
            <Button variant="outline" size="icon" onClick={() => setDark(!dark)} aria-label="Toggle theme">
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
          </div>

          {active === "qa" && <QAPanel onDone={pushHistory} />}
          {active === "concept" && <ConceptPanel onDone={pushHistory} />}
          {active === "quiz" && <QuizPanel onDone={pushHistory} />}
          {active === "summary" && <SummaryPanel onDone={pushHistory} />}
          {active === "roadmap" && <RoadmapPanel onDone={pushHistory} />}
          {active === "history" && (
            <HistoryPanel history={history} onClear={clearHistory} onBookmark={toggleBookmark} />
          )}
          {active === "settings" && <SettingsPanel dark={dark} setDark={setDark} onClear={clearHistory} />}
        </div>
      </main>
    </div>
  );
}

/* ------------------------------ shared UI ------------------------------ */

function GlassCard({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-border bg-card p-6 shadow-soft ${className}`}>
      {children}
    </div>
  );
}

function ActionBar({ text, filename }: { text: string; filename: string }) {
  return (
    <div className="mt-4 flex flex-wrap gap-2">
      <Button size="sm" variant="outline" onClick={() => copyText(text)}>
        <Copy className="mr-1.5 h-3.5 w-3.5" /> Copy
      </Button>
      <Button size="sm" variant="outline" onClick={() => speak(text)}>
        <Volume2 className="mr-1.5 h-3.5 w-3.5" /> Speak
      </Button>
      <Button size="sm" variant="outline" onClick={() => downloadText(filename + ".txt", text)}>
        <Download className="mr-1.5 h-3.5 w-3.5" /> Download
      </Button>
      <Button
        size="sm"
        variant="outline"
        onClick={() => downloadPDF(filename, `<h1>${filename}</h1><pre style="white-space:pre-wrap;font-family:inherit">${text}</pre>`)}
      >
        <Download className="mr-1.5 h-3.5 w-3.5" /> PDF
      </Button>
    </div>
  );
}

function useVoiceInput(onResult: (t: string) => void) {
  const recRef = useRef<{ stop: () => void } | null>(null);
  const [listening, setListening] = useState(false);
  const start = () => {
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) {
      toast.error("Speech recognition not supported in this browser");
      return;
    }
    const r = new Ctor();
    r.lang = "en-US";
    r.interimResults = false;
    r.onresult = (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => {
      const t = e.results[0][0].transcript;
      onResult(t);
    };
    r.onend = () => setListening(false);
    r.start();
    recRef.current = r;
    setListening(true);
  };
  const stop = () => recRef.current?.stop();
  return { listening, start, stop };
}
interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
  onend: () => void;
  start: () => void;
  stop: () => void;
}

/* ------------------------------ Q&A ------------------------------ */

interface QAResp {
  answer?: string;
  explanation?: string;
  fact?: string;
  example?: string;
  related_topics?: string[];
  difficulty?: string;
  reading_time_min?: number;
}

function QAPanel({ onDone }: { onDone: (h: Omit<HistoryItem, "id" | "ts">) => void }) {
  const fn = useServerFn(answerQuestion);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<QAResp | null>(null);
  const voice = useVoiceInput((t) => setQ((prev) => (prev ? prev + " " + t : t)));

  const submit = async () => {
    if (q.trim().length < 3) return toast.error("Please enter a longer question");
    setLoading(true);
    try {
      const r = (await fn({ data: { question: q.trim() } })) as QAResp;
      setResult(r);
      onDone({ feature: "qa", input: q.trim(), output: r });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <GlassCard>
        <Label htmlFor="qa-input">Your question</Label>
        <Textarea
          id="qa-input"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="e.g., Which is the largest ocean?"
          className="mt-2 min-h-32 resize-none"
          maxLength={2000}
        />
        <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
          <span>{q.length}/2000</span>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={voice.listening ? voice.stop : voice.start}>
              <Mic className={`mr-1.5 h-3.5 w-3.5 ${voice.listening ? "text-destructive" : ""}`} />
              {voice.listening ? "Stop" : "Voice"}
            </Button>
            <Button onClick={submit} disabled={loading} className="gradient-brand text-white">
              {loading ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Sparkles className="mr-1.5 h-4 w-4" />}
              Ask EduGenie
            </Button>
          </div>
        </div>
      </GlassCard>

      {result && (
        <GlassCard className="animate-fade-up">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            {result.difficulty && <Badge variant="secondary">{result.difficulty}</Badge>}
            {result.reading_time_min && (
              <Badge variant="outline">~{result.reading_time_min} min read</Badge>
            )}
          </div>
          <h3 className="text-xl font-semibold">Answer</h3>
          <p className="mt-2 leading-relaxed text-foreground/90">{result.answer}</p>

          {result.explanation && (
            <>
              <h4 className="mt-6 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Explanation</h4>
              <p className="mt-2 leading-relaxed">{result.explanation}</p>
            </>
          )}
          {result.example && (
            <>
              <h4 className="mt-6 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Example</h4>
              <p className="mt-2 leading-relaxed">{result.example}</p>
            </>
          )}
          {result.fact && (
            <div className="mt-6 rounded-xl border border-primary/20 bg-primary/5 p-4">
              <div className="text-xs font-semibold uppercase tracking-wide text-primary">Did you know?</div>
              <p className="mt-1 text-sm">{result.fact}</p>
            </div>
          )}
          {result.related_topics && result.related_topics.length > 0 && (
            <div className="mt-6">
              <h4 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Related</h4>
              <div className="mt-2 flex flex-wrap gap-2">
                {result.related_topics.map((t) => (
                  <Badge key={t} variant="secondary">{t}</Badge>
                ))}
              </div>
            </div>
          )}
          <ActionBar
            text={`Q: ${q}\n\nAnswer: ${result.answer ?? ""}\n\nExplanation: ${result.explanation ?? ""}\n\nExample: ${result.example ?? ""}\n\nFact: ${result.fact ?? ""}`}
            filename="edugenie-answer"
          />
        </GlassCard>
      )}
    </div>
  );
}

/* ------------------------------ Concept ------------------------------ */

interface ConceptResp {
  definition?: string;
  simple_explanation?: string;
  formula?: string;
  example?: string;
  real_life?: string;
  common_mistakes?: string[];
  summary?: string;
}

function ConceptPanel({ onDone }: { onDone: (h: Omit<HistoryItem, "id" | "ts">) => void }) {
  const fn = useServerFn(explainConcept);
  const [c, setC] = useState("");
  const [loading, setLoading] = useState(false);
  const [r, setR] = useState<ConceptResp | null>(null);

  const submit = async () => {
    if (c.trim().length < 2) return toast.error("Enter a concept");
    setLoading(true);
    try {
      const res = (await fn({ data: { concept: c.trim() } })) as ConceptResp;
      setR(res);
      onDone({ feature: "concept", input: c.trim(), output: res });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <GlassCard>
        <Label htmlFor="concept">Concept</Label>
        <Input
          id="concept"
          value={c}
          onChange={(e) => setC(e.target.value)}
          placeholder="e.g., Pythagoras Theorem"
          className="mt-2"
        />
        <div className="mt-3 flex justify-end">
          <Button onClick={submit} disabled={loading} className="gradient-brand text-white">
            {loading ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <BookOpen className="mr-1.5 h-4 w-4" />}
            Explain
          </Button>
        </div>
      </GlassCard>

      {r && (
        <div className="grid gap-4 md:grid-cols-2">
          {r.definition && (
            <GlassCard>
              <h4 className="text-xs font-bold uppercase tracking-wide text-primary">Definition</h4>
              <p className="mt-2 leading-relaxed">{r.definition}</p>
            </GlassCard>
          )}
          {r.simple_explanation && (
            <GlassCard>
              <h4 className="text-xs font-bold uppercase tracking-wide text-primary">Simple explanation</h4>
              <p className="mt-2 leading-relaxed">{r.simple_explanation}</p>
            </GlassCard>
          )}
          {r.formula && (
            <GlassCard>
              <h4 className="text-xs font-bold uppercase tracking-wide text-primary">Formula</h4>
              <pre className="mt-2 overflow-x-auto rounded-lg bg-muted p-3 font-mono text-sm">{r.formula}</pre>
            </GlassCard>
          )}
          {r.example && (
            <GlassCard>
              <h4 className="text-xs font-bold uppercase tracking-wide text-primary">Example</h4>
              <p className="mt-2 leading-relaxed">{r.example}</p>
            </GlassCard>
          )}
          {r.real_life && (
            <GlassCard>
              <h4 className="text-xs font-bold uppercase tracking-wide text-primary">Real-life use</h4>
              <p className="mt-2 leading-relaxed">{r.real_life}</p>
            </GlassCard>
          )}
          {r.common_mistakes && r.common_mistakes.length > 0 && (
            <GlassCard>
              <h4 className="text-xs font-bold uppercase tracking-wide text-primary">Common mistakes</h4>
              <ul className="mt-2 list-inside list-disc space-y-1">
                {r.common_mistakes.map((m, i) => <li key={i}>{m}</li>)}
              </ul>
            </GlassCard>
          )}
          {r.summary && (
            <GlassCard className="md:col-span-2">
              <h4 className="text-xs font-bold uppercase tracking-wide text-primary">Summary</h4>
              <p className="mt-2 leading-relaxed">{r.summary}</p>
              <ActionBar text={JSON.stringify(r, null, 2)} filename={`edugenie-${c}`} />
            </GlassCard>
          )}
        </div>
      )}
    </div>
  );
}

/* ------------------------------ Quiz ------------------------------ */

interface QuizResp {
  topic: string;
  difficulty: string;
  questions: {
    question: string;
    options: string[];
    correct_index: number;
    explanation: string;
  }[];
}

function QuizPanel({ onDone }: { onDone: (h: Omit<HistoryItem, "id" | "ts">) => void }) {
  const fn = useServerFn(generateQuiz);
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState<"Easy" | "Medium" | "Hard">("Medium");
  const [count, setCount] = useState<5 | 10 | 15>(5);
  const [loading, setLoading] = useState(false);
  const [quiz, setQuiz] = useState<QuizResp | null>(null);
  const [answers, setAnswers] = useState<number[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (quiz && !submitted) {
      timerRef.current = setInterval(() => setSeconds((s) => s + 1), 1000);
      return () => {
        if (timerRef.current) clearInterval(timerRef.current);
      };
    }
  }, [quiz, submitted]);

  const submit = async () => {
    if (topic.trim().length < 2) return toast.error("Enter a topic");
    setLoading(true);
    setQuiz(null);
    setSubmitted(false);
    setSeconds(0);
    try {
      const r = (await fn({ data: { topic: topic.trim(), difficulty, count } })) as unknown as QuizResp;
      if (!r?.questions?.length) throw new Error("Invalid quiz response");
      setQuiz(r);
      setAnswers(new Array(r.questions.length).fill(-1));
      onDone({ feature: "quiz", input: `${topic} (${difficulty}, ${count})`, output: r });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    } finally {
      setLoading(false);
    }
  };

  const score = useMemo(() => {
    if (!quiz) return 0;
    return quiz.questions.reduce((n, q, i) => n + (answers[i] === q.correct_index ? 1 : 0), 0);
  }, [quiz, answers]);

  const answered = answers.filter((a) => a >= 0).length;
  const progress = quiz ? (answered / quiz.questions.length) * 100 : 0;

  const retry = () => {
    if (!quiz) return;
    setAnswers(new Array(quiz.questions.length).fill(-1));
    setSubmitted(false);
    setSeconds(0);
  };

  const downloadQuiz = () => {
    if (!quiz) return;
    const text = quiz.questions
      .map(
        (q, i) =>
          `${i + 1}. ${q.question}\n${q.options.map((o, j) => `   ${String.fromCharCode(65 + j)}) ${o}`).join("\n")}\n   Answer: ${String.fromCharCode(65 + q.correct_index)}\n   ${q.explanation}`,
      )
      .join("\n\n");
    downloadText(`quiz-${topic}.txt`, text);
  };

  return (
    <div className="space-y-6">
      <GlassCard>
        <div className="grid gap-4 md:grid-cols-4">
          <div className="md:col-span-2">
            <Label>Topic</Label>
            <Input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="e.g., Photosynthesis" className="mt-2" />
          </div>
          <div>
            <Label>Difficulty</Label>
            <Select value={difficulty} onValueChange={(v) => setDifficulty(v as typeof difficulty)}>
              <SelectTrigger className="mt-2"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="Easy">Easy</SelectItem>
                <SelectItem value="Medium">Medium</SelectItem>
                <SelectItem value="Hard">Hard</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label># Questions</Label>
            <Select value={String(count)} onValueChange={(v) => setCount(Number(v) as 5 | 10 | 15)}>
              <SelectTrigger className="mt-2"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="5">5</SelectItem>
                <SelectItem value="10">10</SelectItem>
                <SelectItem value="15">15</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="mt-4 flex justify-end">
          <Button onClick={submit} disabled={loading} className="gradient-brand text-white">
            {loading ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <ListChecks className="mr-1.5 h-4 w-4" />}
            Generate Quiz
          </Button>
        </div>
      </GlassCard>

      {quiz && (
        <GlassCard className="animate-fade-up">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-xl font-semibold">{quiz.topic}</h3>
              <p className="text-xs text-muted-foreground">{quiz.difficulty} • {quiz.questions.length} questions</p>
            </div>
            <div className="flex items-center gap-3">
              <Badge variant="outline" className="gap-1">
                <Timer className="h-3 w-3" />
                {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
              </Badge>
              <Button size="sm" variant="outline" onClick={downloadQuiz}>
                <Download className="mr-1.5 h-3.5 w-3.5" /> Download
              </Button>
            </div>
          </div>
          <Progress value={progress} className="mb-6" />

          <div className="space-y-5">
            {quiz.questions.map((q, i) => (
              <div key={i} className="rounded-xl border border-border p-4">
                <div className="mb-3 font-medium">
                  {i + 1}. {q.question}
                </div>
                <div className="grid gap-2">
                  {q.options.map((opt, j) => {
                    const chosen = answers[i] === j;
                    const isCorrect = submitted && j === q.correct_index;
                    const isWrong = submitted && chosen && j !== q.correct_index;
                    return (
                      <button
                        key={j}
                        disabled={submitted}
                        onClick={() =>
                          setAnswers((prev) => prev.map((v, k) => (k === i ? j : v)))
                        }
                        className={`rounded-lg border px-3 py-2 text-left text-sm transition-all ${
                          isCorrect
                            ? "border-green-500 bg-green-500/10"
                            : isWrong
                              ? "border-destructive bg-destructive/10"
                              : chosen
                                ? "border-primary bg-primary/10"
                                : "border-border hover:bg-muted"
                        }`}
                      >
                        <span className="mr-2 font-semibold">{String.fromCharCode(65 + j)}.</span>
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {submitted && (
                  <p className="mt-3 rounded-lg bg-muted p-3 text-xs text-muted-foreground">
                    {q.explanation}
                  </p>
                )}
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            {!submitted ? (
              <Button
                className="gradient-brand text-white"
                disabled={answered < quiz.questions.length}
                onClick={() => setSubmitted(true)}
              >
                Submit Quiz
              </Button>
            ) : (
              <div className="flex items-center gap-3">
                <div className="text-xl font-bold">
                  Score: <span className="gradient-text">{score}/{quiz.questions.length}</span>
                </div>
                <Button variant="outline" onClick={retry}>
                  <RotateCcw className="mr-1.5 h-4 w-4" /> Retry
                </Button>
              </div>
            )}
          </div>
        </GlassCard>
      )}
    </div>
  );
}

/* ------------------------------ Summary ------------------------------ */

interface SummaryResp {
  short_summary?: string;
  key_points?: string[];
  definitions?: { term: string; meaning: string }[];
  formulae?: string[];
  exam_tips?: string[];
  word_count?: number;
  reading_time_min?: number;
}

function SummaryPanel({ onDone }: { onDone: (h: Omit<HistoryItem, "id" | "ts">) => void }) {
  const fn = useServerFn(summarize);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [r, setR] = useState<SummaryResp | null>(null);

  const submit = async () => {
    if (text.trim().length < 30) return toast.error("Paste at least 30 characters");
    setLoading(true);
    try {
      const res = (await fn({ data: { text: text.trim() } })) as SummaryResp;
      setR(res);
      onDone({ feature: "summary", input: text.slice(0, 100) + "…", output: res });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <GlassCard>
        <Label>Paste educational content</Label>
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="mt-2 min-h-52 resize-none"
          placeholder="Paste a paragraph, lecture notes, or article..."
          maxLength={15000}
        />
        <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
          <span>{text.length}/15000</span>
          <Button onClick={submit} disabled={loading} className="gradient-brand text-white">
            {loading ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <FileText className="mr-1.5 h-4 w-4" />}
            Summarize
          </Button>
        </div>
      </GlassCard>

      {r && (
        <GlassCard className="animate-fade-up space-y-5">
          <div className="flex flex-wrap gap-2">
            {r.word_count !== undefined && <Badge variant="outline">{r.word_count} words</Badge>}
            {r.reading_time_min && <Badge variant="outline">~{r.reading_time_min} min read</Badge>}
          </div>
          {r.short_summary && (
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wide text-primary">Short summary</h4>
              <p className="mt-2 leading-relaxed">{r.short_summary}</p>
            </div>
          )}
          {r.key_points && (
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wide text-primary">Key points</h4>
              <ul className="mt-2 list-inside list-disc space-y-1">
                {r.key_points.map((k, i) => <li key={i}>{k}</li>)}
              </ul>
            </div>
          )}
          {r.definitions && r.definitions.length > 0 && (
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wide text-primary">Definitions</h4>
              <div className="mt-2 space-y-2">
                {r.definitions.map((d, i) => (
                  <div key={i} className="rounded-lg border border-border p-3">
                    <span className="font-semibold">{d.term}:</span> {d.meaning}
                  </div>
                ))}
              </div>
            </div>
          )}
          {r.formulae && r.formulae.length > 0 && (
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wide text-primary">Formulae</h4>
              <ul className="mt-2 space-y-1">
                {r.formulae.map((f, i) => (
                  <li key={i}><code className="rounded bg-muted px-2 py-1 text-sm">{f}</code></li>
                ))}
              </ul>
            </div>
          )}
          {r.exam_tips && (
            <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
              <h4 className="text-xs font-bold uppercase tracking-wide text-primary">Exam tips</h4>
              <ul className="mt-2 list-inside list-disc space-y-1 text-sm">
                {r.exam_tips.map((t, i) => <li key={i}>{t}</li>)}
              </ul>
            </div>
          )}
          <ActionBar text={JSON.stringify(r, null, 2)} filename="edugenie-summary" />
        </GlassCard>
      )}
    </div>
  );
}

/* ------------------------------ Roadmap ------------------------------ */

interface RoadmapResp {
  topic?: string;
  estimated_duration?: string;
  beginner?: string[];
  intermediate?: string[];
  advanced?: string[];
  projects?: string[];
  books?: string[];
  courses?: string[];
  practice_sites?: string[];
  careers?: string[];
}

function RoadmapPanel({ onDone }: { onDone: (h: Omit<HistoryItem, "id" | "ts">) => void }) {
  const fn = useServerFn(generateRoadmap);
  const [topic, setTopic] = useState("");
  const [loading, setLoading] = useState(false);
  const [r, setR] = useState<RoadmapResp | null>(null);

  const submit = async () => {
    if (topic.trim().length < 2) return toast.error("Enter a topic");
    setLoading(true);
    try {
      const res = (await fn({ data: { topic: topic.trim() } })) as RoadmapResp;
      setR(res);
      onDone({ feature: "roadmap", input: topic.trim(), output: res });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    } finally {
      setLoading(false);
    }
  };

  const stages: [string, string[] | undefined][] = r
    ? [
        ["Beginner", r.beginner],
        ["Intermediate", r.intermediate],
        ["Advanced", r.advanced],
      ]
    : [];

  return (
    <div className="space-y-6">
      <GlassCard>
        <Label>Topic to master</Label>
        <Input
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="e.g., Machine Learning"
          className="mt-2"
        />
        <div className="mt-3 flex justify-end">
          <Button onClick={submit} disabled={loading} className="gradient-brand text-white">
            {loading ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <MapIcon className="mr-1.5 h-4 w-4" />}
            Generate Roadmap
          </Button>
        </div>
      </GlassCard>

      {r && (
        <div className="animate-fade-up space-y-5">
          <GlassCard>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-2xl font-bold">
                <span className="gradient-text">{r.topic}</span>
              </h3>
              {r.estimated_duration && <Badge variant="outline">{r.estimated_duration}</Badge>}
            </div>
          </GlassCard>

          <div className="relative space-y-4 pl-6 before:absolute before:left-2 before:top-2 before:h-[calc(100%-1rem)] before:w-0.5 before:gradient-brand">
            {stages.map(([label, items]) =>
              items && items.length > 0 ? (
                <div key={label} className="relative">
                  <div className="absolute -left-6 top-4 h-4 w-4 rounded-full gradient-brand ring-4 ring-background" />
                  <GlassCard>
                    <h4 className="text-sm font-bold uppercase tracking-wide text-primary">{label}</h4>
                    <ul className="mt-2 grid gap-1 md:grid-cols-2">
                      {items.map((t, i) => (
                        <li key={i} className="text-sm">• {t}</li>
                      ))}
                    </ul>
                  </GlassCard>
                </div>
              ) : null,
            )}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {r.projects && (
              <GlassCard>
                <h4 className="text-xs font-bold uppercase tracking-wide text-primary">Projects</h4>
                <ul className="mt-2 list-inside list-disc space-y-1 text-sm">{r.projects.map((p, i) => <li key={i}>{p}</li>)}</ul>
              </GlassCard>
            )}
            {r.courses && (
              <GlassCard>
                <h4 className="text-xs font-bold uppercase tracking-wide text-primary">Courses</h4>
                <ul className="mt-2 list-inside list-disc space-y-1 text-sm">{r.courses.map((c, i) => <li key={i}>{c}</li>)}</ul>
              </GlassCard>
            )}
            {r.books && (
              <GlassCard>
                <h4 className="text-xs font-bold uppercase tracking-wide text-primary">Books</h4>
                <ul className="mt-2 list-inside list-disc space-y-1 text-sm">{r.books.map((b, i) => <li key={i}>{b}</li>)}</ul>
              </GlassCard>
            )}
            {r.practice_sites && (
              <GlassCard>
                <h4 className="text-xs font-bold uppercase tracking-wide text-primary">Practice sites</h4>
                <ul className="mt-2 list-inside list-disc space-y-1 text-sm">{r.practice_sites.map((s, i) => <li key={i}>{s}</li>)}</ul>
              </GlassCard>
            )}
            {r.careers && (
              <GlassCard className="md:col-span-2">
                <h4 className="text-xs font-bold uppercase tracking-wide text-primary">Career opportunities</h4>
                <div className="mt-2 flex flex-wrap gap-2">
                  {r.careers.map((c) => <Badge key={c} variant="secondary">{c}</Badge>)}
                </div>
              </GlassCard>
            )}
          </div>
          <ActionBar text={JSON.stringify(r, null, 2)} filename={`roadmap-${topic}`} />
        </div>
      )}
    </div>
  );
}

/* ------------------------------ History ------------------------------ */

function HistoryPanel({
  history,
  onClear,
  onBookmark,
}: {
  history: HistoryItem[];
  onClear: () => void;
  onBookmark: (id: string) => void;
}) {
  const [filter, setFilter] = useState<"all" | "bookmarks">("all");
  const items = filter === "bookmarks" ? history.filter((h) => h.bookmarked) : history;

  if (history.length === 0) {
    return (
      <GlassCard>
        <div className="py-10 text-center text-muted-foreground">
          <HistoryIcon className="mx-auto mb-3 h-10 w-10 opacity-40" />
          <p>No history yet. Start using EduGenie!</p>
        </div>
      </GlassCard>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          <Button size="sm" variant={filter === "all" ? "default" : "outline"} onClick={() => setFilter("all")}>All</Button>
          <Button size="sm" variant={filter === "bookmarks" ? "default" : "outline"} onClick={() => setFilter("bookmarks")}>
            <Star className="mr-1.5 h-3.5 w-3.5" /> Bookmarks
          </Button>
        </div>
        <Button size="sm" variant="outline" onClick={onClear}>
          <Trash2 className="mr-1.5 h-3.5 w-3.5" /> Clear
        </Button>
      </div>
      <div className="space-y-3">
        {items.map((h) => (
          <GlassCard key={h.id}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="uppercase">{h.feature}</Badge>
                  <span className="text-xs text-muted-foreground">{new Date(h.ts).toLocaleString()}</span>
                </div>
                <p className="mt-2 truncate text-sm font-medium">{h.input}</p>
              </div>
              <Button size="icon" variant="ghost" onClick={() => onBookmark(h.id)}>
                <Star className={`h-4 w-4 ${h.bookmarked ? "fill-primary text-primary" : ""}`} />
              </Button>
            </div>
          </GlassCard>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------ Settings ------------------------------ */

function SettingsPanel({
  dark,
  setDark,
  onClear,
}: {
  dark: boolean;
  setDark: (v: boolean) => void;
  onClear: () => void;
}) {
  return (
    <div className="space-y-4">
      <GlassCard>
        <h3 className="text-lg font-semibold">Appearance</h3>
        <div className="mt-4 flex items-center justify-between">
          <div>
            <div className="font-medium">Dark mode</div>
            <div className="text-xs text-muted-foreground">Switch between light and dark theme.</div>
          </div>
          <Button variant="outline" onClick={() => setDark(!dark)}>
            {dark ? <><Sun className="mr-1.5 h-4 w-4" /> Light</> : <><Moon className="mr-1.5 h-4 w-4" /> Dark</>}
          </Button>
        </div>
      </GlassCard>
      <GlassCard>
        <h3 className="text-lg font-semibold">Data</h3>
        <div className="mt-4 flex items-center justify-between">
          <div>
            <div className="font-medium">Clear history & bookmarks</div>
            <div className="text-xs text-muted-foreground">All local data will be permanently removed.</div>
          </div>
          <Button variant="destructive" onClick={onClear}>
            <Trash2 className="mr-1.5 h-4 w-4" /> Clear all
          </Button>
        </div>
      </GlassCard>
      <GlassCard>
        <h3 className="text-lg font-semibold">About</h3>
        <p className="mt-2 text-sm text-muted-foreground">
          EduGenie is an AI-powered educational assistant. All history is stored locally in your browser.
        </p>
      </GlassCard>
    </div>
  );
}
