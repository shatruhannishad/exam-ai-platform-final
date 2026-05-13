import { useState } from "react";
import {
  useGetExamCategories,
  useCreateCategory,
  useUpdateCategory,
  useDeleteCategory,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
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
import { Plus, Pencil, Trash2, FolderOpen } from "lucide-react";
import { motion } from "framer-motion";
import AdminShell from "@/components/AdminShell";

type Category = {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  color?: string;
  questionsCount: number;
  testsCount: number;
  isDraft?: boolean;
  isFeatured?: boolean;
};

const empty = { name: "", slug: "", description: "", icon: "BookOpen", color: "#6366f1", isDraft: false, isFeatured: false };

export default function AdminCategories() {
  const { data: cats, isLoading, refetch } = useGetExamCategories();
  const createMut = useCreateCategory();
  const updateMut = useUpdateCategory();
  const deleteMut = useDeleteCategory();

  const [dialog, setDialog] = useState<{ open: boolean; cat: Category | null }>({ open: false, cat: null });
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);

  function openCreate() {
    setForm(empty);
    setDialog({ open: true, cat: null });
  }

  function openEdit(cat: Category) {
    setForm({
      name: cat.name, slug: cat.slug, description: cat.description,
      icon: cat.icon, color: cat.color ?? "#6366f1",
      isDraft: cat.isDraft ?? false, isFeatured: cat.isFeatured ?? false,
    });
    setDialog({ open: true, cat });
  }

  async function handleSave() {
    setSaving(true);
    try {
      if (dialog.cat) {
        await updateMut.mutateAsync({ id: dialog.cat.id, data: form });
      } else {
        await createMut.mutateAsync({ data: form });
      }
      refetch();
      setDialog({ open: false, cat: null });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    await deleteMut.mutateAsync({ id: deleteTarget.id });
    refetch();
    setDeleteTarget(null);
  }

  return (
    <AdminShell>
      <div className="container max-w-screen-xl py-8 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <Badge variant="outline" className="mb-2 uppercase tracking-widest font-bold text-[10px] border-primary/30 text-primary bg-primary/5 px-3 py-1">Admin</Badge>
            <h1 className="text-2xl font-extrabold tracking-tight font-mono uppercase">Exam Categories</h1>
          </div>
          <Button onClick={openCreate} className="gap-2">
            <Plus className="h-4 w-4" /> New Category
          </Button>
        </div>

        <Card className="glass-card border-border/50">
          <CardHeader className="border-b border-border/30 pb-4">
            <CardTitle className="text-xs uppercase tracking-widest text-muted-foreground">
              {cats?.length ?? 0} categories
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="divide-y divide-border/30">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-4 p-4">
                    <Skeleton className="h-10 w-10 rounded-xl" />
                    <div className="flex-1 space-y-1.5">
                      <Skeleton className="h-4 w-40" />
                      <Skeleton className="h-3 w-60" />
                    </div>
                    <Skeleton className="h-8 w-20" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="divide-y divide-border/30">
                {(cats as Category[] | undefined)?.map(cat => (
                  <motion.div
                    key={cat.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex items-center gap-4 p-4 hover:bg-muted/10 transition-colors"
                  >
                    <div
                      className="h-10 w-10 rounded-xl flex items-center justify-center text-lg font-bold text-white shrink-0"
                      style={{ background: cat.color ?? "#6366f1" }}
                    >
                      {cat.icon?.[0] ?? "E"}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm">{cat.name}</span>
                        {cat.isFeatured && <Badge className="text-[10px] px-1.5 py-0 bg-amber-500/15 text-amber-400 border-amber-500/30">Featured</Badge>}
                        {cat.isDraft && <Badge variant="outline" className="text-[10px] px-1.5 py-0 text-muted-foreground">Draft</Badge>}
                      </div>
                      <p className="text-xs text-muted-foreground truncate">{cat.description}</p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs text-muted-foreground font-mono hidden sm:block">
                        {cat.questionsCount}Q · {cat.testsCount}T
                      </span>
                      <Button size="sm" variant="ghost" className="h-8 w-8 p-0" onClick={() => openEdit(cat)}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button size="sm" variant="ghost" className="h-8 w-8 p-0 text-destructive hover:text-destructive" onClick={() => setDeleteTarget(cat)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </motion.div>
                ))}
                {(!cats || cats.length === 0) && (
                  <div className="p-12 text-center text-muted-foreground">
                    <FolderOpen className="h-10 w-10 mx-auto mb-3 opacity-30" />
                    <p className="font-bold uppercase tracking-widest text-xs">No categories yet</p>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Create/Edit Dialog */}
      <Dialog open={dialog.open} onOpenChange={v => !v && setDialog({ open: false, cat: null })}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{dialog.cat ? "Edit Category" : "New Category"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Name</Label>
                <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="SSC CGL" />
              </div>
              <div className="space-y-1.5">
                <Label>Slug</Label>
                <Input value={form.slug} onChange={e => setForm(f => ({ ...f, slug: e.target.value }))} placeholder="ssc-cgl" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Input value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Short description" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Icon (emoji/name)</Label>
                <Input value={form.icon} onChange={e => setForm(f => ({ ...f, icon: e.target.value }))} placeholder="BookOpen" />
              </div>
              <div className="space-y-1.5">
                <Label>Color</Label>
                <Input type="color" value={form.color} onChange={e => setForm(f => ({ ...f, color: e.target.value }))} className="h-9 px-2" />
              </div>
            </div>
            <div className="flex items-center gap-8">
              <div className="flex items-center gap-2">
                <Switch checked={form.isDraft} onCheckedChange={v => setForm(f => ({ ...f, isDraft: v }))} id="isDraft" />
                <Label htmlFor="isDraft" className="text-sm font-medium cursor-pointer">Draft</Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch checked={form.isFeatured} onCheckedChange={v => setForm(f => ({ ...f, isFeatured: v }))} id="isFeatured" />
                <Label htmlFor="isFeatured" className="text-sm font-medium cursor-pointer">Featured</Label>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialog({ open: false, cat: null })}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving || !form.name || !form.slug}>
              {saving ? "Saving..." : dialog.cat ? "Save Changes" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <AlertDialog open={!!deleteTarget} onOpenChange={v => !v && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Category</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete <strong>{deleteTarget?.name}</strong>? This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminShell>
  );
}
