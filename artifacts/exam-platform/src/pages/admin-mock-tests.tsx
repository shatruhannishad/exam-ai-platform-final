import {
  useGetMockTests,
  useGetExamCategories,
  useUpdateMockTest,
  useDeleteMockTest,
} from "@workspace/api-client-react";
import type { MockTest } from "@workspace/api-client-react";
import AdminShell from "@/components/AdminShell";
import MockTestFormSheet from "@/components/MockTestFormSheet";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Search, Edit, MoreVertical, ShieldCheck, ShieldAlert, Trash2, Loader2, ToggleLeft } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export default function AdminMockTests() {
  const [category, setCategory] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [testForEdit, setTestForEdit] = useState<MockTest | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [testToDelete, setTestToDelete] = useState<MockTest | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: categories } = useGetExamCategories();
  const { data: tests, isLoading } = useGetMockTests({
    category: category !== "all" ? category : undefined,
  });

  const filtered = (tests ?? []).filter(t =>
    !search || t.title.toLowerCase().includes(search.toLowerCase())
  );

  const invalidate = () => void queryClient.invalidateQueries({ queryKey: ["/api/exams/mock-tests"] });

  const updateMT = useUpdateMockTest({
    mutation: {
      onSuccess: () => { invalidate(); toast({ title: "Mock test updated" }); },
      onError: () => toast({ title: "Error", description: "Failed to update mock test", variant: "destructive" }),
    },
  });

  const deleteMT = useDeleteMockTest({
    mutation: {
      onSuccess: () => {
        invalidate();
        toast({ title: "Mock test deleted" });
        setDeleteDialogOpen(false);
        setTestToDelete(null);
      },
      onError: () => toast({ title: "Error", description: "Failed to delete mock test", variant: "destructive" }),
    },
  });

  const handleAddTest = () => { setTestForEdit(null); setSheetOpen(true); };
  const handleEditTest = (t: MockTest) => { setTestForEdit(t); setSheetOpen(true); };
  const handleToggleActive = (t: MockTest) => updateMT.mutate({ id: t.id, data: { isActive: !t.isActive } });
  const confirmDelete = (t: MockTest) => { setTestToDelete(t); setDeleteDialogOpen(true); };
  const executeDelete = () => { if (testToDelete) deleteMT.mutate({ id: testToDelete.id }); };

  return (
    <AdminShell>
      <div className="container max-w-screen-xl py-8 space-y-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
          <div>
            <Badge variant="outline" className="mb-3 uppercase tracking-widest font-bold text-[10px] border-primary/30 text-primary bg-primary/5 px-3 py-1">Admin Tool</Badge>
            <h1 className="text-3xl font-extrabold tracking-tight font-mono uppercase">Mock Operations</h1>
            <p className="text-muted-foreground font-medium mt-1">
              {tests ? `${tests.length} mock tests` : "Configure and deploy test packages."}
            </p>
          </div>
          <Button className="font-bold tracking-widest uppercase text-xs h-10 shadow-sm" onClick={handleAddTest} data-testid="btn-add-test">
            <Plus className="h-4 w-4 mr-2" /> New Mock Test
          </Button>
        </div>

        <Card className="glass-card border-border/50 shadow-md">
          <CardHeader className="pb-4 bg-muted/5 border-b border-border/30">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search mock tests..."
                  className="pl-9 bg-card/50 backdrop-blur-sm h-10"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  data-testid="input-search-tests-admin"
                />
              </div>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger className="w-full sm:w-[220px] h-10 bg-card/50" data-testid="select-filter-category-tests">
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categories?.map(c => <SelectItem key={c.id} value={c.slug}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/30 hover:bg-muted/30 border-b border-border/50">
                    <TableHead className="w-[30%] text-xs font-bold uppercase tracking-widest py-4">Title</TableHead>
                    <TableHead className="text-xs font-bold uppercase tracking-widest py-4">Category</TableHead>
                    <TableHead className="text-xs font-bold uppercase tracking-widest py-4">Questions</TableHead>
                    <TableHead className="text-xs font-bold uppercase tracking-widest py-4">Duration</TableHead>
                    <TableHead className="text-xs font-bold uppercase tracking-widest py-4">Access</TableHead>
                    <TableHead className="text-xs font-bold uppercase tracking-widest py-4">Status</TableHead>
                    <TableHead className="text-right text-xs font-bold uppercase tracking-widest py-4 pr-4">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <TableRow key={i} className="border-border/30">
                        <TableCell><Skeleton className="h-5 w-full" data-testid={`skeleton-test-row-${i}`} /></TableCell>
                        <TableCell><Skeleton className="h-5 w-20" /></TableCell>
                        <TableCell><Skeleton className="h-5 w-10" /></TableCell>
                        <TableCell><Skeleton className="h-5 w-12" /></TableCell>
                        <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                        <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                        <TableCell><Skeleton className="h-8 w-8 ml-auto" /></TableCell>
                      </TableRow>
                    ))
                  ) : filtered.length > 0 ? (
                    filtered.map(test => (
                      <TableRow key={test.id} className="border-border/30 hover:bg-muted/10 transition-colors" data-testid={`row-test-${test.id}`}>
                        <TableCell className="font-bold text-sm">{test.title}</TableCell>
                        <TableCell><Badge variant="outline" className="bg-card font-mono text-[10px]">{test.category}</Badge></TableCell>
                        <TableCell className="font-mono text-sm">{test.totalQuestions}</TableCell>
                        <TableCell className="font-mono text-sm">{test.duration}m</TableCell>
                        <TableCell>
                          {test.isPremium
                            ? <span className="flex items-center text-[10px] uppercase font-bold tracking-wider text-amber-500 bg-amber-500/10 w-fit px-2 py-1 rounded-md"><ShieldCheck className="h-3 w-3 mr-1" /> PRO</span>
                            : <span className="flex items-center text-[10px] uppercase font-bold tracking-wider text-muted-foreground bg-muted w-fit px-2 py-1 rounded-md">STD</span>
                          }
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={`uppercase text-[10px] tracking-wider font-bold ${test.isActive ? "border-emerald-500/30 text-emerald-500 bg-emerald-500/5" : "bg-muted/50 text-muted-foreground border-border/50"}`}>
                            {test.isActive ? "Active" : "Draft"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right pr-4">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground" data-testid={`btn-options-${test.id}`}>
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="glass-card border-border/50">
                              <DropdownMenuItem
                                className="cursor-pointer text-xs font-bold uppercase tracking-wider py-2"
                                onClick={() => handleEditTest(test)}
                              >
                                <Edit className="mr-2 h-4 w-4" /> Edit Config
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="cursor-pointer text-xs font-bold uppercase tracking-wider py-2 text-primary focus:text-primary focus:bg-primary/10"
                                onClick={() => handleToggleActive(test)}
                                disabled={updateMT.isPending}
                              >
                                {updateMT.isPending
                                  ? <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                  : <ToggleLeft className="mr-2 h-4 w-4" />
                                }
                                {test.isActive ? "Unpublish" : "Publish"}
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                className="cursor-pointer text-xs font-bold uppercase tracking-wider py-2 text-destructive focus:text-destructive focus:bg-destructive/10"
                                onClick={() => confirmDelete(test)}
                              >
                                <Trash2 className="mr-2 h-4 w-4" /> Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={7} className="h-32 text-center text-muted-foreground bg-muted/5">
                        <div className="flex flex-col items-center justify-center">
                          <ShieldAlert className="h-8 w-8 mb-2 opacity-30" />
                          <span className="text-xs font-bold uppercase tracking-widest">No mock tests found</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {/* Delete confirmation dialog */}
        <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <AlertDialogContent className="glass-card border-border/50">
            <AlertDialogHeader>
              <AlertDialogTitle className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-destructive">
                <ShieldAlert className="h-6 w-6" /> Delete Mock Test?
              </AlertDialogTitle>
              <AlertDialogDescription className="text-base font-medium mt-2">
                This will permanently delete <strong>{testToDelete?.title}</strong>. All associated data will be removed.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="mt-6">
              <AlertDialogCancel className="font-bold uppercase tracking-wider text-xs">Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={executeDelete}
                disabled={deleteMT.isPending}
                className="bg-destructive hover:bg-destructive/90 font-bold uppercase tracking-wider text-xs"
              >
                {deleteMT.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Confirm Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      <MockTestFormSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        test={testForEdit}
      />
    </AdminShell>
  );
}
