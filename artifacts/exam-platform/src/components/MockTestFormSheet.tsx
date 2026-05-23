import { useState, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useCreateMockTest,
  useUpdateMockTest,
  useGetExamCategories,
  useListQuestions,
  getListQuestionsQueryKey,
} from "@workspace/api-client-react";
import type { MockTest } from "@workspace/api-client-react";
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
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Search, Loader2, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  test?: MockTest | null;
}

const DEFAULTS = {
  title: "",
  category: "",
  subject: "",
  duration: 60,
  totalQuestions: 30,
  marksPerQuestion: 1,
  negativeMarking: 0.25,
  instructions: "",
  thumbnailUrl: "",
  isPremium: false,
  difficulty: "medium",
  publishStatus: "published" as "published" | "draft",
  questionIds: [] as string[],
};

type FormState = typeof DEFAULTS;

function fromTest(t: MockTest): FormState {
  return {
    title: t.title,
    category: t.category,
    subject: t.subject ?? "",
    duration: t.duration,
    totalQuestions: t.totalQuestions,
    marksPerQuestion: 1,
    negativeMarking:
      typeof (t as { negativeMarking?: number }).negativeMarking === "number"
        ? (t as { negativeMarking?: number }).negativeMarking!
        : 0.25,
    instructions: (t as { instructions?: string | null }).instructions ?? "",
    thumbnailUrl: (t as { thumbnailUrl?: string | null }).thumbnailUrl ?? "",
    isPremium: t.isPremium,
    difficulty: t.difficulty,
    publishStatus: (t.isActive ?? true) ? "published" : "draft",
    questionIds: (t as { questionIds?: string[] }).questionIds ?? [],
  };
}

export default function MockTestFormSheet({ open, onOpenChange, test }: Props) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: categories } = useGetExamCategories();
  const [form, setForm] = useState<FormState>(DEFAULTS);
  const [qSearch, setQSearch] = useState("");
  const [qCategory, setQCategory] = useState<string>("");
  const [qError, setQError] = useState(false);

  const qParams = { category: qCategory || undefined, limit: 50 };
  const { data: qPage } = useListQuestions(qParams, {
    query: { enabled: open, queryKey: getListQuestionsQueryKey(qParams) },
  });

  const questions = qPage?.questions ?? [];
  const filteredQ = qSearch
    ? questions.filter(
        (q) =>
          (q?.text ?? "").toLowerCase().includes(qSearch.toLowerCase()) ||
          q.subject.toLowerCase().includes(qSearch.toLowerCase()),
      )
    : questions;

  const effectiveTotalQuestions =
    form.questionIds.length > 0 ? form.questionIds.length : form.totalQuestions;
  const totalMarks = effectiveTotalQuestions * form.marksPerQuestion;

  useEffect(() => {
    setForm(test ? fromTest(test) : DEFAULTS);
    setQSearch("");
    setQCategory(test?.category ?? "");
    setQError(false);
  }, [test, open]);

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["/api/exams/mock-tests"] });
  };

  const createMT = useCreateMockTest({
    mutation: {
      onSuccess: () => {
        invalidate();
        toast({ title: "Mock test created" });
        onOpenChange(false);
      },
      onError: () =>
        toast({
          title: "Error",
          description: "Failed to create mock test",
          variant: "destructive",
        }),
    },
  });
  const updateMT = useUpdateMockTest({
    mutation: {
      onSuccess: () => {
        invalidate();
        toast({ title: "Mock test updated" });
        onOpenChange(false);
      },
      onError: () =>
        toast({
          title: "Error",
          description: "Failed to update mock test",
          variant: "destructive",
        }),
    },
  });

  const isPending = createMT.isPending || updateMT.isPending;

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const toggleQuestion = (id: string) => {
    setForm((f) => {
      const ids = f.questionIds.includes(id)
        ? f.questionIds.filter((q) => q !== id)
        : [...f.questionIds, id];
      return { ...f, questionIds: ids };
    });
    setQError(false);
  };

  const handleSubmit = (e?: React.FormEvent | React.MouseEvent) => {
    e?.preventDefault();

    if (form.questionIds.length === 0) {
      setQError(true);
      toast({
        title: "No questions selected",
        description: "Select at least 1 question from the question bank.",
        variant: "destructive",
      });
      return;
    }

    const payload = {
      title: form.title,
      category: form.category,
      subject: form.subject || undefined,
      duration: form.duration,
      totalQuestions: form.questionIds.length,
      negativeMarking: form.negativeMarking,
      instructions: form.instructions || undefined,
      thumbnailUrl: form.thumbnailUrl || undefined,
      isPremium: form.isPremium,
      difficulty: form.difficulty,
      isActive: form.publishStatus === "published",
      isDraft: form.publishStatus === "draft",
      questionIds: form.questionIds,
    };
    if (test) {
      updateMT.mutate({ id: test.id, data: payload });
    } else {
      createMT.mutate({ data: payload });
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
            {test ? "Edit Mock Test" : "Create Mock Test"}
          </SheetTitle>
        </SheetHeader>

        <form onSubmit={handleSubmit} className="py-6 space-y-6">
          <div className="space-y-1.5">
            <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Title
            </Label>
            <Input
              value={form.title}
              onChange={(e) => setField("title", e.target.value)}
              placeholder="e.g. SSC CGL Tier-1 Mock 2025"
              className="h-9 bg-muted/20"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Category
              </Label>
              <Select
                value={form.category}
                onValueChange={(v) => {
                  setField("category", v);
                  setQCategory(v);
                }}
              >
                <SelectTrigger className="h-9 bg-muted/20">
                  <SelectValue placeholder="Select" />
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
                Subject (optional)
              </Label>
              <Input
                value={form.subject}
                onChange={(e) => setField("subject", e.target.value)}
                placeholder="e.g. Quantitative Aptitude"
                className="h-9 bg-muted/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Duration (minutes)
              </Label>
              <Input
                type="number"
                value={form.duration}
                min={1}
                onChange={(e) => setField("duration", Number(e.target.value))}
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
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Marks / Question
              </Label>
              <Input
                type="number"
                value={form.marksPerQuestion}
                min={1}
                onChange={(e) =>
                  setField("marksPerQuestion", Number(e.target.value))
                }
                className="h-9 bg-muted/20"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Negative Marking
              </Label>
              <Input
                type="number"
                value={form.negativeMarking}
                min={0}
                step={0.25}
                onChange={(e) =>
                  setField("negativeMarking", Number(e.target.value))
                }
                className="h-9 bg-muted/20"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Total Marks
              </Label>
              <div className="h-9 flex items-center px-3 rounded-md border border-border/40 bg-muted/10 font-mono font-bold text-sm text-primary">
                {totalMarks}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Publish Status
              </Label>
              <Select
                value={form.publishStatus}
                onValueChange={(v) =>
                  setField("publishStatus", v as "published" | "draft")
                }
              >
                <SelectTrigger className="h-9 bg-muted/20">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="published">Published (live)</SelectItem>
                  <SelectItem value="draft">Draft (hidden)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end pb-1">
              <div className="flex items-center gap-2">
                <Switch
                  checked={form.isPremium}
                  onCheckedChange={(v) => setField("isPremium", v)}
                  id="mt-premium"
                />
                <Label
                  htmlFor="mt-premium"
                  className="text-sm font-semibold cursor-pointer"
                >
                  Premium only
                </Label>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Instructions (optional)
            </Label>
            <Textarea
              value={form.instructions}
              onChange={(e) => setField("instructions", e.target.value)}
              placeholder="Test instructions for students..."
              rows={3}
              className="bg-muted/20 resize-none"
            />
            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Thumbnail Image URL
              </Label>

              <Input
                placeholder="https://example.com/image.jpg"
                value={form.thumbnailUrl || ""}
                onChange={(e) => setField("thumbnailUrl", e.target.value)}
                className="bg-muted/20"
              />
            </div>
          </div>

          <Separator className="border-border/40" />

          {/* Question Picker */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label
                  className={`text-xs font-bold uppercase tracking-wider ${qError ? "text-destructive" : "text-muted-foreground"}`}
                >
                  Question Selection{" "}
                  {qError && (
                    <span className="normal-case font-normal">— required</span>
                  )}
                </Label>
                {qError && (
                  <p className="text-[11px] text-destructive flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" /> Select at least 1
                    question to continue
                  </p>
                )}
              </div>
              {form.questionIds.length > 0 && (
                <Badge
                  variant="outline"
                  className={`text-[10px] font-bold ${qError ? "border-destructive/30 text-destructive bg-destructive/5" : "border-primary/30 text-primary bg-primary/5"}`}
                >
                  {form.questionIds.length} selected · {totalMarks} marks
                </Badge>
              )}
            </div>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                value={qSearch}
                onChange={(e) => setQSearch(e.target.value)}
                placeholder="Search questions..."
                className="pl-8 h-8 bg-muted/20 text-sm"
              />
            </div>
            <div
              className={`border rounded-lg max-h-60 overflow-y-auto bg-muted/5 ${qError ? "border-destructive/40" : "border-border/40"}`}
            >
              {filteredQ.length === 0 ? (
                <p className="p-4 text-center text-xs text-muted-foreground">
                  {form.category
                    ? "No questions found for this category."
                    : "Select a category above to browse questions."}
                </p>
              ) : (
                filteredQ.map((q) => (
                  <label
                    key={q.id}
                    className="flex items-start gap-3 px-3 py-2.5 hover:bg-muted/20 cursor-pointer border-b border-border/20 last:border-0"
                  >
                    <Checkbox
                      checked={form.questionIds.includes(q.id)}
                      onCheckedChange={() => toggleQuestion(q.id)}
                      className="mt-0.5 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs leading-relaxed line-clamp-2">
                        {q?.text ?? ""}
                      </p>
                      <p className="text-[10px] text-muted-foreground mt-0.5">
                        {q.subject} · {q.difficulty}
                      </p>
                    </div>
                  </label>
                ))
              )}
            </div>
            {form.questionIds.length > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-xs text-muted-foreground h-7"
                onClick={() => {
                  setField("questionIds", []);
                  setQError(true);
                }}
              >
                Clear selection
              </Button>
            )}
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
            {test ? "Save Changes" : "Create Mock Test"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
