import { useState, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useCreateQuestion,
  useUpdateQuestion,
  useGetExamCategories,
} from "@workspace/api-client-react";
import type { Question } from "@workspace/api-client-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetFooter,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  question?: Question | null;
}

const DEFAULTS = {
  text: "",
  options: ["", "", "", ""] as string[],
  correctAnswer: 0,
  explanation: "",
  subject: "",
  category: "",
  difficulty: "medium",
  tags: "",
  topic: "",
  language: "en",
  marks: 1,
  negativeMarks: 0,
  isPremium: false,
  publishStatus: "published",
};

type FormState = typeof DEFAULTS;

function fromQuestion(q: Question): FormState {
  const opts = Array.isArray(q.options) ? q.options : [];
  return {
    text: q?.text ?? "",
    options: [
      ...opts.slice(0, 4),
      ...Array(Math.max(0, 4 - opts.length)).fill(""),
    ] as string[],
    correctAnswer: q.correctAnswer,
    explanation: q.explanation ?? "",
    subject: q.subject,
    category: q.category,
    difficulty: q.difficulty,
    tags: (q.tags ?? []).join(", "),
    topic: q.topic ?? "",
    language: q.language ?? "en",
    marks: q.marks ?? 1,
    negativeMarks: q.negativeMarks ?? 0,
    isPremium: q.isPremium ?? false,
    publishStatus: q.publishStatus ?? "published",
  };
}

export default function QuestionFormSheet({
  open,
  onOpenChange,
  question,
}: Props) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: categories } = useGetExamCategories();
  const [form, setForm] = useState<FormState>(DEFAULTS);

  useEffect(() => {
    setForm(question ? fromQuestion(question) : DEFAULTS);
  }, [question, open]);

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["/api/exams/questions"] });
  };

  const createQ = useCreateQuestion({
    mutation: {
      onSuccess: () => {
        invalidate();
        toast({ title: "Question created" });
        onOpenChange(false);
      },
      onError: () =>
        toast({
          title: "Error",
          description: "Failed to create question",
          variant: "destructive",
        }),
    },
  });

  const updateQ = useUpdateQuestion({
    mutation: {
      onSuccess: () => {
        invalidate();
        toast({ title: "Question updated" });
        onOpenChange(false);
      },
      onError: () =>
        toast({
          title: "Error",
          description: "Failed to update question",
          variant: "destructive",
        }),
    },
  });

  const isPending = createQ.isPending || updateQ.isPending;

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const setOption = (idx: number, val: string) =>
    setForm((f) => {
      const opts = [...f.options];
      opts[idx] = val;
      return { ...f, options: opts };
    });

  const handleSubmit = (e?: React.FormEvent | React.MouseEvent) => {
    e?.preventDefault();
    const tags = form.tags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    const payload = {
      text: form?.text ?? "",
      options: form.options,
      correctAnswer: form.correctAnswer,
      explanation: form.explanation || undefined,
      subject: form.subject,
      category: form.category,
      difficulty: form.difficulty,
      tags,
      topic: form.topic || undefined,
      language: form.language,
      marks: form.marks,
      negativeMarks: form.negativeMarks,
      isPremium: form.isPremium,
      publishStatus: form.publishStatus,
    };
    if (question) {
      updateQ.mutate({ id: question.id, data: payload });
    } else {
      createQ.mutate({ data: payload });
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-2xl overflow-y-auto"
      >
        <SheetHeader className="pb-4 border-b border-border/50">
          <SheetTitle className="font-mono uppercase text-lg tracking-tight">
            {question ? "Edit Question" : "Create Question"}
          </SheetTitle>
        </SheetHeader>

        <form onSubmit={handleSubmit} className="py-6 space-y-6">
          {/* Meta row */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Category
              </Label>
              <Select
                value={form.category}
                onValueChange={(v) => setField("category", v)}
              >
                <SelectTrigger className="h-9 bg-muted/20">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categories?.map((c) => (
                    <SelectItem key={c.id} value={c.slug}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Subject
              </Label>
              <Input
                value={form.subject}
                onChange={(e) => setField("subject", e.target.value)}
                placeholder="e.g. Mathematics"
                className="h-9 bg-muted/20"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Difficulty
              </Label>
              <Select
                value={form.difficulty}
                onValueChange={(v) => setField("difficulty", v)}
              >
                <SelectTrigger className="h-9 bg-muted/20">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="easy">Easy</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="hard">Hard</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Language
              </Label>
              <Select
                value={form.language}
                onValueChange={(v) => setField("language", v)}
              >
                <SelectTrigger className="h-9 bg-muted/20">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="en">English</SelectItem>
                  <SelectItem value="hi">Hindi</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Topic (optional)
            </Label>
            <Input
              value={form.topic}
              onChange={(e) => setField("topic", e.target.value)}
              placeholder="e.g. Algebra"
              className="h-9 bg-muted/20"
            />
          </div>

          <Separator className="border-border/40" />

          {/* Question text */}
          <div className="space-y-1.5">
            <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Question Text
            </Label>
            <Textarea
              value={form?.text ?? ""}
              onChange={(e) => setField("text", e.target.value)}
              placeholder="Enter the question..."
              rows={3}
              className="bg-muted/20 resize-none"
              required
            />
          </div>

          {/* Options */}
          <div className="space-y-2">
            <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Options
            </Label>
            {form.options.map((opt, i) => (
              <div key={i} className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setField("correctAnswer", i)}
                  className={`shrink-0 w-7 h-7 rounded-full border-2 text-xs font-bold transition-colors ${form.correctAnswer === i ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:border-primary/50"}`}
                >
                  {String.fromCharCode(65 + i)}
                </button>
                <Input
                  value={opt}
                  onChange={(e) => setOption(i, e.target.value)}
                  placeholder={`Option ${String.fromCharCode(65 + i)}`}
                  className="h-9 bg-muted/20"
                  required
                />
              </div>
            ))}
            <p className="text-[11px] text-muted-foreground">
              Click a letter to set it as the correct answer.
            </p>
          </div>

          {/* Explanation */}
          <div className="space-y-1.5">
            <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Explanation (optional)
            </Label>
            <Textarea
              value={form.explanation}
              onChange={(e) => setField("explanation", e.target.value)}
              placeholder="Explain the correct answer..."
              rows={2}
              className="bg-muted/20 resize-none"
            />
          </div>

          <Separator className="border-border/40" />

          {/* Settings */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Marks
              </Label>
              <Input
                type="number"
                value={form.marks}
                min={1}
                onChange={(e) => setField("marks", Number(e.target.value))}
                className="h-9 bg-muted/20"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Negative Marks
              </Label>
              <Input
                type="number"
                value={form.negativeMarks}
                min={0}
                step={0.25}
                onChange={(e) =>
                  setField("negativeMarks", Number(e.target.value))
                }
                className="h-9 bg-muted/20"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Tags (comma-separated)
            </Label>
            <Input
              value={form.tags}
              onChange={(e) => setField("tags", e.target.value)}
              placeholder="e.g. algebra, ncert, class10"
              className="h-9 bg-muted/20"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Publish Status
              </Label>
              <Select
                value={form.publishStatus}
                onValueChange={(v) => setField("publishStatus", v)}
              >
                <SelectTrigger className="h-9 bg-muted/20">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="published">Published</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end gap-3 pb-1">
              <Switch
                checked={form.isPremium}
                onCheckedChange={(v) => setField("isPremium", v)}
                id="qf-premium"
              />
              <Label
                htmlFor="qf-premium"
                className="text-sm font-semibold cursor-pointer"
              >
                Premium only
              </Label>
            </div>
          </div>
        </form>

        <SheetFooter className="border-t border-border/50 pt-4 gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isPending}
            className="font-bold uppercase tracking-wider text-xs"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={isPending}
            className="font-bold uppercase tracking-wider text-xs"
          >
            {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {question ? "Save Changes" : "Create Question"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
