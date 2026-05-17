import {
  useListQuestions,
  useGetExamCategories,
  useDeleteQuestion,
  useBulkDeleteQuestions,
} from "@workspace/api-client-react";
import type { Question } from "@workspace/api-client-react";
import AdminShell from "@/components/AdminShell";
import QuestionFormSheet from "@/components/QuestionFormSheet";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus, Search, Edit, Trash2, ShieldAlert, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const PAGE_SIZE = 20;

export default function AdminQuestions() {
  const [category, setCategory] = useState<string>("all");
  const [subject, setSubject] = useState<string>("");
  const [difficulty, setDifficulty] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [offset, setOffset] = useState(0);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [questionForEdit, setQuestionForEdit] = useState<Question | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedQuestionId, setSelectedQuestionId] = useState<string | null>(null);
  const [bulkDeleteDialogOpen, setBulkDeleteDialogOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: categories } = useGetExamCategories();
  const { data: page, isLoading } = useListQuestions({
    category: category !== "all" ? category : undefined,
    subject: subject || undefined,
    difficulty: difficulty !== "all" ? difficulty : undefined,
    limit: PAGE_SIZE,
    offset,
  });

  const questions = page?.questions ?? [];
  const total = page?.total ?? 0;
  const totalPages = Math.ceil(total / PAGE_SIZE);
  const currentPage = Math.floor(offset / PAGE_SIZE) + 1;

  const filtered = search
    ? questions.filter(q => (q?.text ?? "").toLowerCase().includes(search.toLowerCase()))
    : questions;

  const allSelected = filtered.length > 0 && filtered.every(q => selectedIds.has(q.id));

  const toggleAll = () => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (allSelected) {
        filtered.forEach(q => next.delete(q.id));
      } else {
        filtered.forEach(q => next.add(q.id));
      }
      return next;
    });
  };

  const toggleOne = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) { next.delete(id); } else { next.add(id); }
      return next;
    });
  };

  const invalidate = () => void queryClient.invalidateQueries({ queryKey: ["/api/exams/questions"] });

  const deleteQ = useDeleteQuestion({
    mutation: {
      onSuccess: () => {
        invalidate();
        toast({ title: "Question deleted" });
        setDeleteDialogOpen(false);
        setSelectedIds(new Set());
      },
      onError: () => toast({ title: "Error", description: "Failed to delete question", variant: "destructive" }),
    },
  });

  const bulkDeleteQ = useBulkDeleteQuestions({
    mutation: {
      onSuccess: (data) => {
        invalidate();
        toast({ title: `${String((data as { deleted?: number }).deleted ?? 0)} questions deleted` });
        setBulkDeleteDialogOpen(false);
        setSelectedIds(new Set());
      },
      onError: () => toast({ title: "Error", description: "Failed to delete questions", variant: "destructive" }),
    },
  });

  const handleAddQuestion = () => { setQuestionForEdit(null); setSheetOpen(true); };
  const handleEditQuestion = (q: Question) => { setQuestionForEdit(q); setSheetOpen(true); };
  const confirmDelete = (id: string) => { setSelectedQuestionId(id); setDeleteDialogOpen(true); };
  const executeDelete = () => {
    if (!selectedQuestionId) return;
    deleteQ.mutate({ id: selectedQuestionId });
  };
  const executeBulkDelete = () => {
    bulkDeleteQ.mutate({ data: { ids: Array.from(selectedIds) } });
  };

  const difficultyColor = (d: string) =>
    d === "hard" ? "border-red-500/30 text-red-500 bg-red-500/5"
    : d === "medium" ? "border-blue-500/30 text-blue-500 bg-blue-500/5"
    : "border-emerald-500/30 text-emerald-500 bg-emerald-500/5";

  return (
    <AdminShell>
      <div className="container max-w-screen-xl py-8 space-y-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
          <div>
            <Badge variant="outline" className="mb-3 uppercase tracking-widest font-bold text-[10px] border-primary/30 text-primary bg-primary/5 px-3 py-1">Admin Tool</Badge>
            <h1 className="text-3xl font-extrabold tracking-tight font-mono uppercase">Question Repository</h1>
            <p className="text-muted-foreground font-medium mt-1">
              {total > 0 ? `${total} questions total` : "Manage global target database."}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {selectedIds.size > 0 && (
              <Button variant="destructive" size="sm" onClick={() => setBulkDeleteDialogOpen(true)} className="font-bold uppercase tracking-wider text-xs h-9">
                <Trash2 className="h-4 w-4 mr-1.5" /> Delete {selectedIds.size}
              </Button>
            )}
            <Button className="font-bold tracking-widest uppercase text-xs h-10 shadow-sm" onClick={handleAddQuestion} data-testid="btn-add-question">
              <Plus className="h-4 w-4 mr-2" /> New Question
            </Button>
          </div>
        </div>

        <Card className="glass-card border-border/50 shadow-md">
          <CardHeader className="pb-4 bg-muted/5 border-b border-border/30">
            <div className="flex flex-col sm:flex-row gap-3 flex-wrap">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search text..."
                  className="pl-9 bg-card/50 backdrop-blur-sm h-10"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  data-testid="input-search-questions"
                />
              </div>
              <Select value={category} onValueChange={v => { setCategory(v); setOffset(0); setSelectedIds(new Set()); }}>
                <SelectTrigger className="w-full sm:w-[200px] h-10 bg-card/50" data-testid="select-filter-category">
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categories?.map(c => <SelectItem key={c.id} value={c.slug}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
              <Input
                placeholder="Subject filter..."
                value={subject}
                onChange={e => { setSubject(e.target.value); setOffset(0); setSelectedIds(new Set()); }}
                className="w-full sm:w-[160px] h-10 bg-card/50"
                data-testid="input-filter-subject"
              />
              <Select value={difficulty} onValueChange={v => { setDifficulty(v); setOffset(0); setSelectedIds(new Set()); }}>
                <SelectTrigger className="w-full sm:w-[140px] h-10 bg-card/50" data-testid="select-filter-difficulty">
                  <SelectValue placeholder="Difficulty" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Difficulties</SelectItem>
                  <SelectItem value="easy">Easy</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="hard">Hard</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/30 hover:bg-muted/30 border-b border-border/50">
                    <TableHead className="w-10 py-4 pl-4">
                      <Checkbox checked={allSelected} onCheckedChange={toggleAll} aria-label="Select all" />
                    </TableHead>
                    <TableHead className="w-[42%] text-xs font-bold uppercase tracking-widest py-4">Question</TableHead>
                    <TableHead className="text-xs font-bold uppercase tracking-widest py-4">Category</TableHead>
                    <TableHead className="text-xs font-bold uppercase tracking-widest py-4">Subject</TableHead>
                    <TableHead className="text-xs font-bold uppercase tracking-widest py-4">Difficulty</TableHead>
                    <TableHead className="text-right text-xs font-bold uppercase tracking-widest py-4 pr-4">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <TableRow key={i} className="border-border/30">
                        <TableCell className="pl-4"><Skeleton className="h-4 w-4" /></TableCell>
                        <TableCell><Skeleton className="h-5 w-full" data-testid={`skeleton-q-row-${i}`} /></TableCell>
                        <TableCell><Skeleton className="h-5 w-20" /></TableCell>
                        <TableCell><Skeleton className="h-5 w-20" /></TableCell>
                        <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                        <TableCell><Skeleton className="h-8 w-16 ml-auto" /></TableCell>
                      </TableRow>
                    ))
                  ) : filtered.length > 0 ? (
                    filtered.map(q => (
                      <TableRow key={q.id} className={`border-border/30 hover:bg-muted/10 transition-colors ${selectedIds.has(q.id) ? "bg-primary/5" : ""}`} data-testid={`row-question-${q.id}`}>
                        <TableCell className="pl-4">
                          <Checkbox checked={selectedIds.has(q.id)} onCheckedChange={() => toggleOne(q.id)} />
                        </TableCell>
                        <TableCell className="font-medium">
                          <div className="line-clamp-2 leading-relaxed text-sm">{q?.text ?? ""}</div>
                        </TableCell>
                        <TableCell><Badge variant="outline" className="bg-card font-mono text-[10px]">{q.category}</Badge></TableCell>
                        <TableCell className="font-medium text-sm text-muted-foreground">{q.subject}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={`uppercase text-[10px] tracking-wider font-bold ${difficultyColor(q.difficulty)}`}>
                            {q.difficulty}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right pr-4">
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary hover:bg-primary/10" onClick={() => handleEditQuestion(q)} data-testid={`btn-edit-${q.id}`}>
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10" onClick={() => confirmDelete(q.id)} data-testid={`btn-delete-${q.id}`}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={6} className="h-32 text-center text-muted-foreground bg-muted/5">
                        <div className="flex flex-col items-center justify-center">
                          <Search className="h-8 w-8 mb-2 opacity-30" />
                          <span className="text-xs font-bold uppercase tracking-widest">No questions found</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>

            {/* Pagination */}
            {total > PAGE_SIZE && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-border/30">
                <span className="text-xs text-muted-foreground font-medium">
                  Page {currentPage} of {totalPages} · {total} total
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    variant="outline" size="sm"
                    onClick={() => { setOffset(Math.max(0, offset - PAGE_SIZE)); setSelectedIds(new Set()); }}
                    disabled={offset === 0}
                    className="h-8 px-3 text-xs font-bold uppercase"
                  >
                    <ChevronLeft className="h-3.5 w-3.5 mr-1" /> Prev
                  </Button>
                  <Button
                    variant="outline" size="sm"
                    onClick={() => { setOffset(offset + PAGE_SIZE); setSelectedIds(new Set()); }}
                    disabled={offset + PAGE_SIZE >= total}
                    className="h-8 px-3 text-xs font-bold uppercase"
                  >
                    Next <ChevronRight className="h-3.5 w-3.5 ml-1" />
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Single delete dialog */}
        <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <AlertDialogContent className="glass-card border-border/50">
            <AlertDialogHeader>
              <AlertDialogTitle className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-destructive">
                <ShieldAlert className="h-6 w-6" /> Delete Question?
              </AlertDialogTitle>
              <AlertDialogDescription className="text-base font-medium mt-2">
                This permanently removes the question from the database and cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="mt-6">
              <AlertDialogCancel className="font-bold uppercase tracking-wider text-xs">Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={executeDelete}
                disabled={deleteQ.isPending}
                className="bg-destructive hover:bg-destructive/90 font-bold uppercase tracking-wider text-xs"
                data-testid="btn-confirm-delete"
              >
                {deleteQ.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Confirm Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Bulk delete dialog */}
        <AlertDialog open={bulkDeleteDialogOpen} onOpenChange={setBulkDeleteDialogOpen}>
          <AlertDialogContent className="glass-card border-border/50">
            <AlertDialogHeader>
              <AlertDialogTitle className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-destructive">
                <ShieldAlert className="h-6 w-6" /> Delete {selectedIds.size} Questions?
              </AlertDialogTitle>
              <AlertDialogDescription className="text-base font-medium mt-2">
                This permanently removes all {selectedIds.size} selected questions. This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="mt-6">
              <AlertDialogCancel className="font-bold uppercase tracking-wider text-xs">Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={executeBulkDelete}
                disabled={bulkDeleteQ.isPending}
                className="bg-destructive hover:bg-destructive/90 font-bold uppercase tracking-wider text-xs"
              >
                {bulkDeleteQ.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Delete All
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      <QuestionFormSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        question={questionForEdit}
      />
    </AdminShell>
  );
}
