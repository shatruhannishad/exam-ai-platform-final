import {
  useGetNotes,
  useGetExamCategories,
  useCreateNote,
  useUpdateNote,
  useDeleteNote,
} from "@workspace/api-client-react";
import AdminShell from "@/components/AdminShell";
import { useState } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Plus, Search, Edit, Trash2, MoreVertical, FileText, ShieldAlert, File, HardDrive, Eye } from "lucide-react";
import PdfUploader from "@/components/PdfUploader";
import type { PdfMetadata } from "@/lib/cloudinary-storage";

type NoteFormData = {
  title: string;
  description: string;
  fileURL: string;
  fileType: string;
  category: string;
  subject: string;
  isPremium: boolean;
  price: string;
  fileSizeKb: number | null;
  pageCount: number | null;
  fileName: string | null;
};

const emptyForm: NoteFormData = {
  title: "",
  description: "",
  fileURL: "",
  fileType: "pdf",
  category: "",
  subject: "",
  isPremium: false,
  price: "",
  fileSizeKb: null,
  pageCount: null,
  fileName: null,
};

export default function AdminNotes() {
  const { toast } = useToast();
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<NoteFormData>(emptyForm);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  // Track the previous file URL so we can delete it from Storage on replace
  const [prevFileURL, setPrevFileURL] = useState<string | null>(null);

  const { data: categories } = useGetExamCategories();
  const { data: notes, isLoading, refetch } = useGetNotes({
    category: categoryFilter !== "all" ? categoryFilter : undefined,
    search: search || undefined,
  });

  const createNote = useCreateNote();
  const updateNote = useUpdateNote();
  const deleteNote = useDeleteNote();

  const handleOpenCreate = () => {
    setEditingId(null);
    setPrevFileURL(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const handleOpenEdit = (note: NonNullable<typeof notes>[0]) => {
    setEditingId(note.id);
    setPrevFileURL(note.fileURL ?? null);
    setForm({
      title: note.title,
      description: note.description ?? "",
      fileURL: note.fileURL ?? "",
      fileType: note.fileType,
      category: note.category,
      subject: note.subject ?? "",
      isPremium: note.isPremium,
      price: note.price != null ? String(note.price) : "",
      fileSizeKb: note.fileSizeKb ?? null,
      pageCount: note.pageCount ?? null,
      fileName: null,
    });
    setDialogOpen(true);
  };

  const handleUploaded = (url: string, meta: PdfMetadata) => {
    setForm(f => ({
      ...f,
      fileURL: url,
      fileSizeKb: meta.fileSizeKb,
      pageCount: meta.pageCount ?? f.pageCount,
      fileName: meta.fileName,
    }));
    toast({ title: "Upload Complete", description: `${meta.fileName} (${Math.round(meta.fileSizeKb / 1024 * 10) / 10} MB${meta.pageCount ? `, ${meta.pageCount} pages` : ""})` });
  };

  const handleFileDeleted = () => {
    setForm(f => ({ ...f, fileURL: "", fileSizeKb: null, pageCount: null, fileName: null }));
  };

  const handleSave = async () => {
    if (!form.title || !form.category) {
      toast({ variant: "destructive", title: "Validation Error", description: "Title and Category are required." });
      return;
    }
    if (!form.fileURL) {
      toast({ variant: "destructive", title: "Validation Error", description: "Please upload a PDF file before saving." });
      return;
    }

    const payload = {
      title: form.title,
      description: form.description || undefined,
      fileURL: form.fileURL,
      fileType: form.fileType,
      category: form.category,
      subject: form.subject || undefined,
      isPremium: form.isPremium,
      price: form.price ? Number(form.price) : undefined,
      fileSizeKb: form.fileSizeKb ?? undefined,
      pageCount: form.pageCount ?? undefined,
    };

    try {
      if (editingId) {
        await updateNote.mutateAsync({ id: editingId, data: payload });
        toast({ title: "Material Updated", description: `"${form.title}" has been updated.` });
      } else {
        await createNote.mutateAsync({ data: payload });
        toast({ title: "Material Created", description: `"${form.title}" has been added.` });
      }
      setDialogOpen(false);
      refetch();
    } catch (err: unknown) {
      toast({ variant: "destructive", title: "Save Failed", description: err instanceof Error ? err.message : "Unknown error" });
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteNote.mutateAsync({ id: deleteId });
      toast({ title: "Material Deleted" });
      setDeleteId(null);
      refetch();
    } catch (err: unknown) {
      toast({ variant: "destructive", title: "Delete Failed", description: err instanceof Error ? err.message : "Unknown error" });
    }
  };

  const isSaving = createNote.isPending || updateNote.isPending;

  const fmtSize = (kb: number | null | undefined) => {
    if (kb == null) return "—";
    if (kb < 1024) return `${kb} KB`;
    return `${(kb / 1024).toFixed(1)} MB`;
  };

  return (
    <AdminShell>
    <div className="container max-w-screen-xl py-8 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <Badge variant="outline" className="mb-3 uppercase tracking-widest font-bold text-[10px] border-primary/30 text-primary bg-primary/5 px-3 py-1">Admin Tool</Badge>
          <h1 className="text-3xl font-extrabold tracking-tight font-mono uppercase">Notes & PDFs</h1>
          <p className="text-muted-foreground font-medium mt-1">Upload and manage study materials via Firebase Storage.</p>
        </div>
        <Button className="font-bold tracking-widest uppercase text-xs h-10 shadow-sm" onClick={handleOpenCreate} data-testid="btn-add-note">
          <Plus className="h-4 w-4 mr-2" /> Upload Material
        </Button>
      </div>

      <Card className="glass-card border-border/50 shadow-md">
        <CardHeader className="pb-4 bg-muted/5 border-b border-border/30">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search materials..."
                className="pl-9 bg-card/50 backdrop-blur-sm h-10"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                data-testid="input-search-notes-admin"
              />
            </div>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-full sm:w-[250px] h-10 bg-card/50" data-testid="select-filter-category-notes">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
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
                  <TableHead className="w-[30%] text-xs font-bold uppercase tracking-widest py-4">Title</TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-widest py-4">Category</TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-widest py-4">File</TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-widest py-4">Access</TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-widest py-4">Price</TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-widest py-4">Views</TableHead>
                  <TableHead className="text-right text-xs font-bold uppercase tracking-widest py-4">Controls</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i} className="border-border/30">
                      <TableCell><Skeleton className="h-5 w-full" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-20" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-12" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-10" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-8 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : notes && notes.length > 0 ? (
                  notes.map(note => (
                    <TableRow key={note.id} className="border-border/30 hover:bg-muted/10 transition-colors" data-testid={`row-note-${note.id}`}>
                      <TableCell>
                        <div>
                          <p className="font-semibold text-sm">{note.title}</p>
                          {note.fileSizeKb != null && (
                            <span className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5">
                              <HardDrive className="h-3 w-3" />
                              {fmtSize(note.fileSizeKb)}
                              {note.pageCount != null && <span>· {note.pageCount} pages</span>}
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell><Badge variant="outline" className="bg-card font-mono text-[10px]">{note.category}</Badge></TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          {note.fileURL ? (
                            <a
                              href={note.fileURL}
                              target="_blank"
                              rel="noreferrer"
                              className="flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-primary hover:underline"
                            >
                              <File className="h-3 w-3" />
                              {note.fileType.toUpperCase()}
                            </a>
                          ) : (
                            <span className="text-xs text-muted-foreground flex items-center gap-1">
                              <FileText className="h-3 w-3" /> {note.fileType.toUpperCase()}
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {note.isPremium ? (
                          <span className="text-[10px] uppercase font-bold tracking-wider text-amber-500 bg-amber-500/10 px-2 py-1 rounded-md">PRO</span>
                        ) : (
                          <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground bg-muted px-2 py-1 rounded-md">Free</span>
                        )}
                      </TableCell>
                      <TableCell className="font-mono text-sm">{note.price != null ? `₹${note.price}` : "—"}</TableCell>
                      <TableCell>
                        <span className="flex items-center gap-1 text-xs text-muted-foreground font-mono">
                          <Eye className="h-3 w-3" />
                          {note.downloadCount ?? 0}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground" data-testid={`btn-options-note-${note.id}`}>
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="glass-card border-border/50">
                            <DropdownMenuItem className="cursor-pointer text-xs font-bold uppercase tracking-wider py-2" onClick={() => handleOpenEdit(note)}>
                              <Edit className="mr-2 h-4 w-4" /> Edit
                            </DropdownMenuItem>
                            {note.fileURL && (
                              <DropdownMenuItem className="cursor-pointer text-xs font-bold uppercase tracking-wider py-2" asChild>
                                <a href={note.fileURL} target="_blank" rel="noreferrer">
                                  <FileText className="mr-2 h-4 w-4" /> Preview PDF
                                </a>
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem className="cursor-pointer text-xs font-bold uppercase tracking-wider py-2 text-destructive focus:text-destructive focus:bg-destructive/10" onClick={() => setDeleteId(note.id)}>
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
                        <span className="text-xs font-bold uppercase tracking-widest">No materials found</span>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Create / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="glass-card border-border/50 max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-extrabold tracking-tight uppercase font-mono">
              {editingId ? "Edit Material" : "Upload New Material"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-5 py-2">
            {/* PDF Upload */}
            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase tracking-widest">PDF File *</Label>
              <PdfUploader
                noteId={editingId ?? undefined}
                currentUrl={form.fileURL || null}
                onUploaded={handleUploaded}
                onDeleted={handleFileDeleted}
              />
              {/* Auto-filled metadata display */}
              {(form.fileSizeKb != null || form.pageCount != null) && (
                <div className="flex items-center gap-3 px-3 py-2 rounded-lg bg-muted/20 border border-border/30">
                  <HardDrive className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <span className="text-xs text-muted-foreground">
                    Auto-detected:
                    {form.fileSizeKb != null && <> <span className="text-foreground font-semibold">{fmtSize(form.fileSizeKb)}</span></>}
                    {form.pageCount != null && <> · <span className="text-foreground font-semibold">{form.pageCount} pages</span></>}
                  </span>
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase tracking-widest">Title *</Label>
              <Input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="e.g. Child Development Notes" className="bg-card/50" />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold uppercase tracking-widest">Description</Label>
              <Textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Brief description..." className="bg-card/50 resize-none" rows={2} />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase tracking-widest">Category *</Label>
                <Select value={form.category} onValueChange={v => setForm(f => ({ ...f, category: v }))}>
                  <SelectTrigger className="bg-card/50"><SelectValue placeholder="Select..." /></SelectTrigger>
                  <SelectContent>
                    {categories?.map(c => <SelectItem key={c.id} value={c.slug}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase tracking-widest">Subject</Label>
                <Input value={form.subject} onChange={e => setForm(f => ({ ...f, subject: e.target.value }))} placeholder="e.g. Mathematics" className="bg-card/50" />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase tracking-widest">File Type</Label>
                <Select value={form.fileType} onValueChange={v => setForm(f => ({ ...f, fileType: v }))}>
                  <SelectTrigger className="bg-card/50"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pdf">PDF</SelectItem>
                    <SelectItem value="video">Video</SelectItem>
                    <SelectItem value="doc">Doc</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase tracking-widest">Size (KB)</Label>
                <Input
                  type="number"
                  value={form.fileSizeKb ?? ""}
                  onChange={e => setForm(f => ({ ...f, fileSizeKb: e.target.value ? Number(e.target.value) : null }))}
                  placeholder="Auto"
                  className="bg-card/50"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase tracking-widest">Pages</Label>
                <Input
                  type="number"
                  value={form.pageCount ?? ""}
                  onChange={e => setForm(f => ({ ...f, pageCount: e.target.value ? Number(e.target.value) : null }))}
                  placeholder="Auto"
                  className="bg-card/50"
                />
              </div>
            </div>

            <div className="flex items-center justify-between p-4 rounded-xl border border-border/40 bg-muted/10">
              <div>
                <p className="text-sm font-bold">Premium Content</p>
                <p className="text-xs text-muted-foreground">Require purchase or plan to access</p>
              </div>
              <Switch checked={form.isPremium} onCheckedChange={v => setForm(f => ({ ...f, isPremium: v, price: v ? f.price : "" }))} />
            </div>

            {form.isPremium && (
              <div className="space-y-1.5">
                <Label className="text-xs font-bold uppercase tracking-widest">Price (INR)</Label>
                <Input type="number" value={form.price} onChange={e => setForm(f => ({ ...f, price: e.target.value }))} placeholder="e.g. 149" className="bg-card/50" />
              </div>
            )}
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setDialogOpen(false)} className="font-bold uppercase tracking-wider text-xs">Cancel</Button>
            <Button onClick={handleSave} disabled={isSaving} className="font-bold uppercase tracking-wider text-xs">
              {isSaving ? "Saving..." : editingId ? "Save Changes" : "Create Material"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <AlertDialog open={!!deleteId} onOpenChange={(open) => { if (!open) setDeleteId(null); }}>
        <AlertDialogContent className="glass-card border-border/50">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-extrabold tracking-tight">Delete Material?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove the note record. The PDF file in Firebase Storage must be deleted separately if needed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="font-bold uppercase tracking-wider text-xs">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="font-bold uppercase tracking-wider text-xs bg-destructive hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
    </AdminShell>
  );
}
