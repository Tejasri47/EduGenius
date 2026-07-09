import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Sparkles,
  Brain,
  BookOpen,
  ListChecks,
  FileText,
  Map,
  ArrowRight,
  Github,
  Linkedin,
  GraduationCap,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  component: Landing,
});

const features = [
  {
    icon: Brain,
    title: "Intelligent Q&A",
    desc: "Ask any academic question and get a direct answer, explanation, fun fact, and real-world example.",
  },
  {
    icon: BookOpen,
    title: "Concept Explanation",
    desc: "Understand any concept the way a great teacher would explain it — with formulas and examples.",
  },
  {
    icon: ListChecks,
    title: "Quiz Generator",
    desc: "Generate MCQ quizzes on any topic with your chosen difficulty, timer, and instant scoring.",
  },
  {
    icon: FileText,
    title: "Educational Summarizer",
    desc: "Turn long notes into short summaries with key points, definitions, and exam tips.",
  },
  {
    icon: Map,
    title: "Learning Roadmap",
    desc: "Get a structured beginner → advanced roadmap with projects, books, courses, and careers.",
  },
];

const steps = [
  { n: "01", title: "Pick a feature", desc: "Choose from Q&A, concepts, quizzes, summaries, or roadmaps." },
  { n: "02", title: "Enter your topic", desc: "Type a question, paste notes, or name a subject." },
  { n: "03", title: "Learn smarter", desc: "Get structured, AI-generated insights in seconds." },
];

function Landing() {
  return (
    <div className="min-h-screen">
      {/* Nav */}
      <header className="fixed top-0 z-50 w-full">
        <div className="mx-auto mt-4 flex max-w-6xl items-center justify-between rounded-2xl glass px-5 py-3 shadow-soft">
          <Link to="/" className="flex items-center gap-2">
            <div className="grid h-9 w-9 place-items-center rounded-xl gradient-brand text-white">
              <GraduationCap className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-tight">EduGenie</span>
          </Link>
          <nav className="hidden items-center gap-7 text-sm font-medium text-muted-foreground md:flex">
            <a href="#home" className="hover:text-foreground">Home</a>
            <a href="#features" className="hover:text-foreground">Features</a>
            <a href="#how" className="hover:text-foreground">How It Works</a>
            <a href="#about" className="hover:text-foreground">About</a>
            <a href="#contact" className="hover:text-foreground">Contact</a>
          </nav>
          <Link to="/dashboard">
            <Button size="sm" className="gradient-brand text-white shadow-soft hover:opacity-95">
              Launch App
            </Button>
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section id="home" className="hero-bg relative overflow-hidden pb-24 pt-40">
        <div className="mx-auto max-w-6xl px-6 text-center">
          <div className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-4 py-1.5 text-xs font-medium text-muted-foreground backdrop-blur animate-fade-up">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            Powered by Generative AI
          </div>
          <h1 className="animate-fade-up text-5xl font-bold leading-[1.05] tracking-tight md:text-7xl">
            <span className="gradient-text">EduGenie</span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl animate-fade-up text-xl font-medium text-foreground/80 md:text-2xl">
            AI-Powered Educational Assistant
          </p>
          <p className="mx-auto mt-5 max-w-2xl animate-fade-up text-base leading-relaxed text-muted-foreground md:text-lg">
            Learn smarter using Generative AI. Ask questions, understand concepts,
            generate quizzes, summarize notes, and receive personalized learning roadmaps.
          </p>
          <div className="mt-9 flex animate-fade-up flex-wrap items-center justify-center gap-3">
            <Link to="/dashboard">
              <Button size="lg" className="gradient-brand h-12 rounded-xl px-7 text-white shadow-glass hover:opacity-95">
                Start Learning
                <ArrowRight className="ml-1 h-4 w-4" />
              </Button>
            </Link>
            <a href="#features">
              <Button size="lg" variant="outline" className="h-12 rounded-xl px-7">
                Explore Features
              </Button>
            </a>
          </div>

          {/* floating cards */}
          <div className="pointer-events-none mx-auto mt-16 grid max-w-4xl grid-cols-2 gap-4 md:grid-cols-4">
            {[Brain, BookOpen, ListChecks, Map].map((Icon, i) => (
              <div
                key={i}
                className="glass animate-float rounded-2xl p-5 shadow-soft"
                style={{ animationDelay: `${i * 0.4}s` }}
              >
                <Icon className="mx-auto h-8 w-8 text-primary" />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-24">
        <div className="mx-auto max-w-6xl px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-4xl font-bold tracking-tight md:text-5xl">
              Everything you need to <span className="gradient-text">learn better</span>
            </h2>
            <p className="mt-4 text-muted-foreground">
              Five focused tools to help you study, understand, practice, and plan.
            </p>
          </div>
          <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <div
                key={f.title}
                className="group rounded-2xl border border-border bg-card p-7 shadow-soft transition-all hover:-translate-y-1 hover:shadow-glass"
              >
                <div className="mb-5 grid h-12 w-12 place-items-center rounded-xl gradient-brand text-white transition-transform group-hover:scale-110">
                  <f.icon className="h-6 w-6" />
                </div>
                <h3 className="text-lg font-semibold">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="border-t border-border py-24">
        <div className="mx-auto max-w-6xl px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-4xl font-bold tracking-tight md:text-5xl">How it works</h2>
            <p className="mt-4 text-muted-foreground">Three steps between you and smarter studying.</p>
          </div>
          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {steps.map((s) => (
              <div key={s.n} className="rounded-2xl border border-border bg-card p-8 shadow-soft">
                <div className="gradient-text text-4xl font-bold">{s.n}</div>
                <h3 className="mt-4 text-lg font-semibold">{s.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* About */}
      <section id="about" className="py-24">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-6 md:grid-cols-2">
          <div>
            <h2 className="text-4xl font-bold tracking-tight md:text-5xl">
              Built for students, educators & self-learners
            </h2>
            <p className="mt-5 text-muted-foreground">
              EduGenie combines the best of generative AI with focused, distraction-free study
              tools. Whether you're preparing for exams, learning a new skill, or teaching, it
              adapts to how you learn.
            </p>
          </div>
          <div className="rounded-3xl gradient-brand p-1 shadow-glass">
            <div className="rounded-[calc(1.5rem-4px)] bg-card p-8">
              <div className="grid grid-cols-2 gap-6 text-center">
                <div>
                  <div className="gradient-text text-4xl font-bold">5</div>
                  <div className="mt-1 text-xs text-muted-foreground">AI Study Tools</div>
                </div>
                <div>
                  <div className="gradient-text text-4xl font-bold">∞</div>
                  <div className="mt-1 text-xs text-muted-foreground">Topics Supported</div>
                </div>
                <div>
                  <div className="gradient-text text-4xl font-bold">24/7</div>
                  <div className="mt-1 text-xs text-muted-foreground">Always Available</div>
                </div>
                <div>
                  <div className="gradient-text text-4xl font-bold">1s</div>
                  <div className="mt-1 text-xs text-muted-foreground">Setup Time</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Contact / CTA */}
      <section id="contact" className="pb-24">
        <div className="mx-auto max-w-4xl px-6">
          <div className="rounded-3xl gradient-brand p-10 text-center text-white shadow-glass md:p-16">
            <h2 className="text-3xl font-bold md:text-4xl">Ready to learn smarter?</h2>
            <p className="mx-auto mt-3 max-w-xl text-white/90">
              Jump into your AI study companion — no signup required.
            </p>
            <Link to="/dashboard" className="mt-7 inline-block">
              <Button size="lg" variant="secondary" className="h-12 rounded-xl px-7 font-semibold">
                Start Learning Now
                <ArrowRight className="ml-1 h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 md:flex-row">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <GraduationCap className="h-4 w-4 text-primary" />
            © {new Date().getFullYear()} EduGenie. All rights reserved.
          </div>
          <div className="flex items-center gap-4 text-muted-foreground">
            <a href="#" aria-label="GitHub" className="hover:text-foreground"><Github className="h-4 w-4" /></a>
            <a href="#" aria-label="LinkedIn" className="hover:text-foreground"><Linkedin className="h-4 w-4" /></a>
          </div>
        </div>
      </footer>
    </div>
  );
}
