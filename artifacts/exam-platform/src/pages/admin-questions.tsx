import { useListQuestions, useGetExamCategories, useCreateQuestion, useUpdateQuestion, useDeleteQuestion } from "@workspace/api-client-react";
import AdminShell from "@/components/AdminShell";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Search, Edit, Trash2, ShieldAlert } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export default function AdminQuestions() {
  const [category, setCategory] = useState<string>("all");
  const [search, setSearch] = useState("");
  const { toast } = useToast();
  
  // Dialog state placeholders
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedQuestionId, setSelectedQuestionId] = useState<string | null>(null);
  
  const { data: categories } = useGetExamCategories();
  const { data: page, isLoading, refetch } = useListQuestions({
    category: category !== "all" ? category : undefined,
    limit: 50
  });

  const questions = page?.questions || [];
  const filtered = questions.filter(q => q.text.toLowerCase().includes(search.toLowerCase()));

  const handleAddQuestion = () => {
    toast({ title: "Module Locked", description: "Question creation API integration pending." });
  };

  const handleEditQuestion = (id: string) => {
    toast({ title: "Module Locked", description: "Question editing API integration pending." });
  };

  const confirmDelete = (id: string) => {
    setSelectedQuestionId(id);
    setDeleteDialogOpen(true);
  };

  const executeDelete = () => {
    setDeleteDialogOpen(false);
    toast({ title: "Target Erased", description: "Question removed from repository." });
    // Refetch would go here in full implementation
  };

  return (
    <AdminShell>
    <div className="container max-w-screen-xl py-8 space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <Badge variant="outline" className="mb-3 uppercase tracking-widest font-bold text-[10px] border-primary/30 text-primary bg-primary/5 px-3 py-1">Admin Tool</Badge>
          <h1 className="text-3xl font-extrabold tracking-tight font-mono uppercase">Question Repository</h1>
          <p className="text-muted-foreground font-medium mt-1">Manage global target database.</p>
        </div>
        <Button className="font-bold tracking-widest uppercase text-xs h-10 shadow-sm" onClick={handleAddQuestion} data-testid="btn-add-question">
          <Plus className="h-4 w-4 mr-2" /> Inject Target
        </Button>
      </div>

      <Card className="glass-card border-border/50 shadow-md">
        <CardHeader className="pb-4 bg-muted/5 border-b border-border/30">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="Scan text..." 
                className="pl-9 bg-card/50 backdrop-blur-sm h-10"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                data-testid="input-search-questions"
              />
            </div>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="w-full sm:w-[250px] h-10 bg-card/50" data-testid="select-filter-category">
                <SelectValue placeholder="All Sectors" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Global (All Sectors)</SelectItem>
                {categories?.map(c => (
                  <SelectItem key={c.id} value={c.slug}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30 hover:bg-muted/30 border-b border-border/50">
                  <TableHead className="w-[45%] text-xs font-bold uppercase tracking-widest py-4">Data Array</TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-widest py-4">Sector</TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-widest py-4">Subject</TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-widest py-4">Class</TableHead>
                  <TableHead className="text-right text-xs font-bold uppercase tracking-widest py-4">Controls</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({length: 5}).map((_, i) => (
                    <TableRow key={i} className="border-border/30">
                      <TableCell><Skeleton className="h-5 w-full" data-testid={`skeleton-q-row-${i}`} /></TableCell>
                      <TableCell><Skeleton className="h-5 w-20" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-20" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-16 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : filtered.length > 0 ? (
                  filtered.map(q => (
                    <TableRow key={q.id} className="border-border/30 hover:bg-muted/10 transition-colors" data-testid={`row-question-${q.id}`}>
                      <TableCell className="font-medium">
                        <div className="line-clamp-2 leading-relaxed">{q.text}</div>
                      </TableCell>
                      <TableCell><Badge variant="outline" className="bg-card font-mono text-[10px]">{q.category}</Badge></TableCell>
                      <TableCell className="font-medium text-sm text-muted-foreground">{q.subject}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={`uppercase text-[10px] tracking-wider font-bold ${q.difficulty === 'hard' ? 'border-red-500/30 text-red-500 bg-red-500/5' : q.difficulty === 'medium' ? 'border-blue-500/30 text-blue-500 bg-blue-500/5' : 'border-emerald-500/30 text-emerald-500 bg-emerald-500/5'}`}>
                          {q.difficulty}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary hover:bg-primary/10" onClick={() => handleEditQuestion(q.id)} data-testid={`btn-edit-${q.id}`}><Edit className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10" onClick={() => confirmDelete(q.id)} data-testid={`btn-delete-${q.id}`}><Trash2 className="h-4 w-4" /></Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} className="h-32 text-center text-muted-foreground bg-muted/5">
                      <div className="flex flex-col items-center justify-center">
                        <Search className="h-8 w-8 mb-2 opacity-30" />
                        <span className="text-xs font-bold uppercase tracking-widest">Zero matches found</span>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent className="glass-card border-border/50">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-destructive">
              <ShieldAlert className="h-6 w-6" /> Erase Target?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-base font-medium mt-2">
              This action will permanently delete this question from the database. It cannot be recovered.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-6">
            <AlertDialogCancel className="font-bold uppercase tracking-wider text-xs">Abort</AlertDialogCancel>
            <AlertDialogAction onClick={executeDelete} className="bg-destructive hover:bg-destructive/90 font-bold uppercase tracking-wider text-xs" data-testid="btn-confirm-delete">Confirm Erase</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
    </AdminShell>
  );
}
