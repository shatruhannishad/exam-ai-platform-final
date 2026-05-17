import { useState, useCallback, useRef } from "react";
import { useAuth } from "@/lib/auth-context";
import AdminShell from "@/components/AdminShell";
import { PageMeta } from "@/components/PageMeta";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles, X, Plus, Loader2, CheckCircle2, AlertCircle,
  Download, Save, Trash2, ChevronDown, ChevronUp,
} from "lucide-react";

// ─── Types ───────────────────────────────────────────────────────────────────

interface FormState {
  subject: string;
  topic: string;
  category: string;
  examName: string;
  difficulty: "easy" | "medium" | "hard";
  language: "en" | "hi";
  count: number;
  tags: string[];
}

interface PreviewQuestion {
  _id: string;
  text: string;
  options: [string, string, string, string];
  correctAnswer: number;
  subject: string;
  topic: string;
  difficulty: string;
  language: string;
  tags: string[];
  explanation: string;
  removed: boolean;
  saved?: "ok" | "err";
}

interface RawQuestion {
  text: string;
  options: string[];
  correctAnswer: number;
  subject: string;
  topic?: string | null;
  difficulty: string;
  language: string;
  tags?: string[];
  explanation?: string | null;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function nanoid() {
  return Math.random().toString(36).slice(2, 10);
}

function toPreview(q: RawQuestion, category: string, form: FormState): PreviewQuestion {
  const opts = q.options.slice(0, 4) as [string, string, string, string];
  while (opts.length < 4) opts.push("");
  return {
    _id: nanoid(),
    text: q.text ?? "",
    options: opts,
    correctAnswer: Math.min(Math.max(q.correctAnswer ?? 0, 0), 3),
    subject: q.subject || form.subject,
    topic: q.topic ?? form.topic,
    difficulty: q.difficulty || form.difficulty,
    language: q.language || form.language,
    tags: q.tags ?? form.tags,
    explanation: q.explanation ?? "",
    removed: false,
  };
}

function validateQuestion(q: PreviewQuestion): string | null {
    if (!(q?.text ?? "").trim()) return "Question text is empty";
  if (q.options.some(o => !o.trim())) return "All 4 options must be non-empty";
  if (q.correctAnswer < 0 || q.correctAnswer > 3) return "Correct answer index must be 0–3";
  return null;
}

function toCSVRow(q: PreviewQuestion, category: string): string {
  const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
  return [
    esc(q?.text ?? ""), esc(q.options[0]), esc(q.options[1]), esc(q.options[2]), esc(q.options[3]),
    q.correctAnswer, esc(q.explanation), esc(category), esc(q.subject),
    esc(q.topic), esc(q.difficulty), esc(q.language), esc(q.tags.join(",")),
  ].join(",");
}

function downloadFile(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

const DIFF_COLORS: Record<string, string> = {
  hard: "border-red-500/30 text-red-400 bg-red-500/10",
  medium: "border-blue-500/30 text-blue-400 bg-blue-500/10",
  easy: "border-emerald-500/30 text-emerald-400 bg-emerald-500/10",
};

// ─── Tag Chip Input ───────────────────────────────────────────────────────────

function TagChipInput({ tags, onChange }: { tags: string[]; onChange: (t: string[]) => void }) {
  const [input, setInput] = useState("");

  const add = () => {
    const v = input.trim();
    if (v && !tags.includes(v)) onChange([...tags, v]);
    setInput("");
  };

  return (
    <div className="flex flex-wrap gap-1.5 p-2 rounded-md border border-border/60 bg-background min-h-[40px] cursor-text"
      onClick={() => document.getElementById("tag-input")?.focus()}>
      {tags.map(t => (
        <span key={t} className="flex items-center gap-1 bg-primary/15 text-primary border border-primary/25 px-2 py-0.5 rounded-md text-xs font-semibold">
          {t}
          <button onClick={(e) => { e.stopPropagation(); onChange(tags.filter(x => x !== t)); }}
            className="opacity-60 hover:opacity-100 ml-0.5">
            <X className="h-3 w-3" />
          </button>
        </span>
      ))}
      <input
        id="tag-input"
        value={input}
        onChange={e => setInput(e.target.value)}
        onKeyDown={e => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); add(); } }}
        placeholder={tags.length === 0 ? "Type a tag and press Enter..." : ""}
        className="flex-1 min-w-[120px] bg-transparent text-sm outline-none placeholder:text-muted-foreground/50"
      />
    </div>
  );
}

// ─── Question Preview Card ────────────────────────────────────────────────────

function QuestionCard({
  q, index, category, onChange, onRemove,
}: {
  q: PreviewQuestion;
  index: number;
  category: string;
  onChange: (updated: PreviewQuestion) => void;
  onRemove: () => void;
}) {
  const [expanded, setExpanded] = useState(true);
  const [tagInput, setTagInput] = useState("");
  const validationError = validateQuestion(q);
  const isHindi = q.language === "hi";
  const langClass = isHindi ? "font-devanagari" : "";

  const addTag = (val: string) => {
    const v = val.trim();
    if (v && !q.tags.includes(v)) onChange({ ...q, tags: [...q.tags, v] });
  };

  return (
    <Card className={`glass-card border-border/50 ${validationError ? "border-red-500/30" : q.saved === "ok" ? "border-emerald-500/30" : ""}`}>
      <CardHeader className="pb-2 flex flex-row items-start gap-3">
        <div className="flex items-center gap-2 mt-0.5">
          <span className="text-xs font-bold text-muted-foreground bg-muted/50 rounded-md px-2 py-1 shrink-0">Q{index + 1}</span>
          <Badge variant="outline" className={`text-[10px] uppercase tracking-wider font-bold ${DIFF_COLORS[q.difficulty] ?? DIFF_COLORS.medium}`}>
            {q.difficulty}
          </Badge>
          {isHindi && (
            <Badge variant="outline" className="text-[10px] uppercase tracking-wider font-bold border-violet-500/30 text-violet-400 bg-violet-500/10">HI</Badge>
          )}
          {q.saved === "ok" && <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />}
          {q.saved === "err" && <AlertCircle className="h-4 w-4 text-red-400 shrink-0" />}
          {validationError && !q.saved && (
            <span className="text-[10px] text-red-400 font-semibold">{validationError}</span>
          )}
        </div>
        <div className="flex items-center gap-1 ml-auto shrink-0">
          <button onClick={() => setExpanded(v => !v)} className="p-1 rounded hover:bg-muted/50 text-muted-foreground transition-colors">
            {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
          <button onClick={onRemove} className="p-1 rounded hover:bg-red-500/10 text-muted-foreground hover:text-red-400 transition-colors">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </CardHeader>

      {expanded && (
        <CardContent className="space-y-4 pt-0">
          {/* Question text */}
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Question</Label>
            <Textarea
              value={q?.text ?? ""}
              onChange={e => onChange({ ...q, text: e.target.value })}
              rows={3}
              className={`resize-none text-sm bg-muted/20 ${langClass}`}
              placeholder="Question text..."
            />
          </div>

          {/* Options */}
          <div className="space-y-2">
            <Label className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Options — select the correct answer</Label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {([0, 1, 2, 3] as const).map(i => (
                <div key={i} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name={`correct-${q._id}`}
                    checked={q.correctAnswer === i}
                    onChange={() => onChange({ ...q, correctAnswer: i })}
                    className="accent-primary shrink-0"
                  />
                  <span className="text-xs font-bold text-muted-foreground shrink-0 w-4">{String.fromCharCode(65 + i)}.</span>
                  <Input
                    value={q.options[i]}
                    onChange={e => {
                      const opts = [...q.options] as [string, string, string, string];
                      opts[i] = e.target.value;
                      onChange({ ...q, options: opts });
                    }}
                    className={`h-8 text-sm bg-muted/20 ${q.correctAnswer === i ? "border-emerald-500/40" : ""} ${langClass}`}
                    placeholder={`Option ${String.fromCharCode(65 + i)}`}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Explanation */}
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Explanation</Label>
            <Textarea
              value={q.explanation}
              onChange={e => onChange({ ...q, explanation: e.target.value })}
              rows={2}
              className={`resize-none text-sm bg-muted/20 ${langClass}`}
              placeholder="Explain the correct answer..."
            />
          </div>

          {/* Tags */}
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">Tags</Label>
            <div className="flex flex-wrap gap-1.5 items-center">
              {q.tags.map(t => (
                <span key={t} className="flex items-center gap-1 bg-muted/40 border border-border/50 px-2 py-0.5 rounded text-xs font-medium">
                  {t}
                  <button onClick={() => onChange({ ...q, tags: q.tags.filter(x => x !== t) })} className="opacity-60 hover:opacity-100">
                    <X className="h-2.5 w-2.5" />
                  </button>
                </span>
              ))}
              <input
                value={tagInput}
                onChange={e => setTagInput(e.target.value)}
                onKeyDown={e => {
                  if (e.key === "Enter" || e.key === ",") {
                    e.preventDefault();
                    addTag(tagInput);
                    setTagInput("");
                  }
                }}
                placeholder="Add tag..."
                className="bg-transparent text-xs outline-none w-24 text-muted-foreground placeholder:text-muted-foreground/40"
              />
            </div>
          </div>
        </CardContent>
      )}
    </Card>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function AdminAIGenerator() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [form, setForm] = useState<FormState>({
    subject: "",
    topic: "",
    category: "",
    examName: "",
    difficulty: "medium",
    language: "en",
    count: 5,
    tags: [],
  });

  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [questions, setQuestions] = useState<PreviewQuestion[]>([]);
  const [failedCount, setFailedCount] = useState(0);
  const [saving, setSaving] = useState(false);
  const resultsRef = useRef<HTMLDivElement | null>(null);

  const authFetch = useCallback(
    async (url: string, opts?: RequestInit) => {
      const token = await user?.getIdToken();
      return fetch(url, {
        ...opts,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          ...(opts?.headers ?? {}),
        },
      });
    },
    [user]
  );

  // ── Generate ──────────────────────────────────────────────────────────────
  const handleGenerate = async () => {
    if (!form.subject.trim() || !form.topic.trim() || !form.category.trim()) {
      toast({ title: "Required fields missing", description: "Subject, Topic, and Category are required.", variant: "destructive" });
      return;
    }
    setLoading(true);
    setApiError(null);
    setQuestions([]);
    setFailedCount(0);

    try {
      const resp = await authFetch("/api/admin/ai/generate-questions", {
        method: "POST",
        body: JSON.stringify({
          subject: form.subject.trim(),
          topic: form.topic.trim(),
          category: form.category.trim(),
          examName: form.examName.trim() || undefined,
          difficulty: form.difficulty,
          language: form.language,
          tags: form.tags,
          count: form.count,
        }),
      });

      if (!resp.ok) {
        const body = await resp.json().catch(() => ({ error: "Unknown error" })) as { error?: string };
        throw new Error(body.error ?? `HTTP ${resp.status}`);
      }

      const data = await resp.json() as { questions: RawQuestion[]; failed: number };
      const previews = data.questions.map(q => toPreview(q, form.category, form));
      setQuestions(previews);
      setFailedCount(data.failed ?? 0);

      setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);

      if (previews.length === 0) {
        setApiError("No valid questions were generated. Please refine your prompt and try again.");
      } else {
        toast({ title: `${previews.length} question${previews.length === 1 ? "" : "s"} generated`, description: data.failed > 0 ? `${data.failed} malformed item(s) excluded.` : undefined });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Generation failed";
      setApiError(msg);
      toast({ title: "Generation failed", description: msg, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  // ── Save all ──────────────────────────────────────────────────────────────
  const handleSaveAll = async () => {
    const toSave = questions.filter(q => !q.removed && !validateQuestion(q));
    if (toSave.length === 0) {
      toast({ title: "Nothing to save", description: "Remove invalid or already-saved questions first.", variant: "destructive" });
      return;
    }
    setSaving(true);

    const payload = toSave.map(q => ({
      text: (q?.text ?? "").trim(),
      options: q.options,
      correctAnswer: q.correctAnswer,
      category: form.category.trim(),
      subject: q.subject,
      topic: q.topic || undefined,
      difficulty: q.difficulty,
      language: q.language,
      tags: q.tags,
      explanation: q.explanation || undefined,
    }));

    try {
      const resp = await authFetch("/api/exams/questions/bulk", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      const result = await resp.json() as { inserted: number; failed: number; errors?: string[] };

      const ids = toSave.map(q => q._id);
      setQuestions(prev => prev.map(q => {
        if (!ids.includes(q._id)) return q;
        return { ...q, saved: (result.inserted > 0 && !result.errors?.length) || result.inserted > 0 ? "ok" : "err" };
      }));

      toast({
        title: `${result.inserted} question${result.inserted === 1 ? "" : "s"} saved`,
        description: result.failed > 0 ? `${result.failed} failed — may be duplicates.` : undefined,
      });
    } catch (err) {
      toast({ title: "Save failed", description: err instanceof Error ? err.message : "Unknown error", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  // ── Exports ───────────────────────────────────────────────────────────────
  const exportJSON = () => {
    const data = questions.filter(q => !q.removed).map(q => ({
      text: q?.text ?? "", options: q.options, correctAnswer: q.correctAnswer,
      category: form.category, subject: q.subject, topic: q.topic,
      difficulty: q.difficulty, language: q.language, tags: q.tags, explanation: q.explanation,
    }));
    downloadFile(JSON.stringify(data, null, 2), `ai-questions-${Date.now()}.json`, "application/json");
  };

  const exportCSV = () => {
    const header = "text,optionA,optionB,optionC,optionD,correctAnswer,explanation,category,subject,topic,difficulty,language,tags";
    const rows = questions.filter(q => !q.removed).map(q => toCSVRow(q, form.category));
    downloadFile([header, ...rows].join("\n"), `ai-questions-${Date.now()}.csv`, "text/csv");
  };

  // ── Derived state ─────────────────────────────────────────────────────────
  const visible = questions.filter(q => !q.removed);
  const validCount = visible.filter(q => !validateQuestion(q)).length;
  const hasResults = questions.length > 0;

  return (
    <AdminShell>
      <PageMeta title="AI Question Generator — Admin" />
      <div className="p-4 md:p-8 max-w-4xl mx-auto space-y-8">

        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <Sparkles className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">AI Question Generator</h1>
            <p className="text-sm text-muted-foreground mt-0.5">Generate MCQ questions instantly using Gemini AI, then edit and save to the question bank.</p>
          </div>
        </div>

        {/* Generation Form */}
        <Card className="glass-card border-border/50">
          <CardHeader className="pb-4">
            <CardTitle className="text-base">Generation Parameters</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">

            {/* Row 1: Subject + Topic */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="subject">Subject <span className="text-red-400">*</span></Label>
                <Input id="subject" value={form.subject} onChange={e => setForm(f => ({ ...f, subject: e.target.value }))}
                  placeholder="e.g. Mathematics" className="bg-muted/20" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="topic">Topic <span className="text-red-400">*</span></Label>
                <Input id="topic" value={form.topic} onChange={e => setForm(f => ({ ...f, topic: e.target.value }))}
                  placeholder="e.g. Simple Interest" className="bg-muted/20" />
              </div>
            </div>

            {/* Row 2: Category + Exam Name */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="category">Exam Category Slug <span className="text-red-400">*</span></Label>
                <Input id="category" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                  placeholder="e.g. ssc-cgl, upsc, banking" className="bg-muted/20" />
                <p className="text-[11px] text-muted-foreground">Category slug that questions will be tagged to</p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="examName">Exam Name (optional)</Label>
                <Input id="examName" value={form.examName} onChange={e => setForm(f => ({ ...f, examName: e.target.value }))}
                  placeholder="e.g. SSC CGL 2026" className="bg-muted/20" />
              </div>
            </div>

            {/* Row 3: Difficulty + Language + Count */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label>Difficulty</Label>
                <Select value={form.difficulty} onValueChange={v => setForm(f => ({ ...f, difficulty: v as FormState["difficulty"] }))}>
                  <SelectTrigger className="bg-muted/20"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="easy">Easy</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="hard">Hard</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Language</Label>
                <div className="flex rounded-md border border-border/60 overflow-hidden h-9">
                  {(["en", "hi"] as const).map(lang => (
                    <button
                      key={lang}
                      onClick={() => setForm(f => ({ ...f, language: lang }))}
                      className={`flex-1 text-sm font-bold transition-colors ${form.language === lang ? "bg-primary text-primary-foreground" : "bg-muted/20 text-muted-foreground hover:bg-muted/40"}`}
                    >
                      {lang === "en" ? "EN" : "HI"}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="count">Count (1–20)</Label>
                <Input
                  id="count"
                  type="number"
                  min={1} max={20}
                  value={form.count}
                  onChange={e => setForm(f => ({ ...f, count: Math.min(20, Math.max(1, Number(e.target.value))) }))}
                  className="bg-muted/20"
                />
              </div>
            </div>

            {/* Tags */}
            <div className="space-y-1.5">
              <Label>Topic Tags</Label>
              <TagChipInput tags={form.tags} onChange={tags => setForm(f => ({ ...f, tags }))} />
              <p className="text-[11px] text-muted-foreground">Tags help the AI generate more targeted questions and are stored with each question.</p>
            </div>

            {/* Generate Button */}
            <div className="pt-1">
              <Button
                onClick={handleGenerate}
                disabled={loading}
                size="lg"
                className="w-full sm:w-auto font-bold"
              >
                {loading ? (
                  <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Generating...</>
                ) : (
                  <><Sparkles className="h-4 w-4 mr-2" />Generate Questions</>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Results */}
        <div ref={resultsRef}>
          <AnimatePresence mode="wait">
            {apiError && (
              <motion.div key="error" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <Card className="border-red-500/30 bg-red-500/5 glass-card">
                  <CardContent className="flex items-start gap-3 py-4">
                    <AlertCircle className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-red-400 text-sm">Generation failed</p>
                      <p className="text-sm text-muted-foreground mt-0.5">{apiError}</p>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {hasResults && (
              <motion.div key="results" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
                {/* Stats + Actions bar */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-3 justify-between p-4 rounded-xl border border-border/50 bg-card/30 backdrop-blur-sm">
                  <div className="flex items-center gap-4 text-sm flex-wrap">
                    <span className="font-bold">{visible.length} question{visible.length !== 1 ? "s" : ""}</span>
                    <span className="text-muted-foreground">
                      <span className="text-emerald-400 font-semibold">{validCount}</span> valid
                    </span>
                    {failedCount > 0 && (
                      <span className="text-muted-foreground">
                        <span className="text-red-400 font-semibold">{failedCount}</span> malformed (excluded)
                      </span>
                    )}
                    {questions.filter(q => q.removed).length > 0 && (
                      <span className="text-muted-foreground">
                        <span className="text-amber-400 font-semibold">{questions.filter(q => q.removed).length}</span> removed
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <Button size="sm" variant="outline" onClick={exportJSON} className="font-bold text-xs gap-1.5">
                      <Download className="h-3.5 w-3.5" /> JSON
                    </Button>
                    <Button size="sm" variant="outline" onClick={exportCSV} className="font-bold text-xs gap-1.5">
                      <Download className="h-3.5 w-3.5" /> CSV
                    </Button>
                    <Button size="sm" onClick={handleSaveAll} disabled={saving || validCount === 0} className="font-bold text-xs gap-1.5">
                      {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                      Save All to Question Bank
                    </Button>
                  </div>
                </div>

                {/* Question Cards */}
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                  {questions.filter(q => !q.removed).map((q, i) => (
                    <motion.div key={q._id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                      <QuestionCard
                        q={q}
                        index={i}
                        category={form.category}
                        onChange={updated => setQuestions(prev => prev.map(x => x._id === q._id ? updated : x))}
                        onRemove={() => setQuestions(prev => prev.map(x => x._id === q._id ? { ...x, removed: true } : x))}
                      />
                    </motion.div>
                  ))}
                </div>

                {/* Re-generate prompt */}
                <div className="text-center pt-2">
                  <Button variant="outline" onClick={handleGenerate} disabled={loading} className="font-bold gap-2">
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                    Generate More
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </AdminShell>
  );
}
