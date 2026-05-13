import { useState } from "react";
import { useGetNotes, useUpdateNote } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { Label } from "@/components/ui/label";
import { Pencil, Tag, BookOpen, IndianRupee, Star } from "lucide-react";
import { motion } from "framer-motion";
import AdminShell from "@/components/AdminShell";

type Note = {
  id: string;
  title: string;
  category: string;
  price: number;
  originalPrice?: number | null;
  salePrice?: number | null;
  isDraft?: boolean;
  isFeatured?: boolean;
  isPremium: boolean;
  downloadCount?: number;
};

export default function AdminPricing() {
  const { data: notes, isLoading, refetch } = useGetNotes({});
  const updateMut = useUpdateNote();

  const [editing, setEditing] = useState<Note | null>(null);
  const [form, setForm] = useState({ price: 0, originalPrice: "", salePrice: "", isDraft: false, isFeatured: false });
  const [saving, setSaving] = useState(false);

  function openEdit(n: Note) {
    setEditing(n);
    setForm({
      price: n.price,
      originalPrice: n.originalPrice != null ? String(n.originalPrice) : "",
      salePrice: n.salePrice != null ? String(n.salePrice) : "",
      isDraft: n.isDraft ?? false,
      isFeatured: n.isFeatured ?? false,
    });
  }

  async function handleSave() {
    if (!editing) return;
    setSaving(true);
    try {
      await updateMut.mutateAsync({
        id: editing.id,
        data: {
          title: editing.title,
          category: editing.category,
          isPremium: editing.isPremium,
          fileType: "pdf",
          price: form.price,
          originalPrice: form.originalPrice ? Number(form.originalPrice) : undefined,
          salePrice: form.salePrice ? Number(form.salePrice) : undefined,
          isDraft: form.isDraft,
          isFeatured: form.isFeatured,
        },
      });
      refetch();
      setEditing(null);
    } finally {
      setSaving(false);
    }
  }

  function discount(note: Note) {
    if (note.originalPrice && note.originalPrice > note.price) {
      return Math.round((1 - note.price / note.originalPrice) * 100);
    }
    return null;
  }

  const noteList = (notes as Note[] | undefined) ?? [];

  return (
    <AdminShell>
      <div className="container max-w-screen-xl py-8 space-y-6">
        <div>
          <Badge variant="outline" className="mb-2 uppercase tracking-widest font-bold text-[10px] border-primary/30 text-primary bg-primary/5 px-3 py-1">Admin</Badge>
          <h1 className="text-2xl font-extrabold tracking-tight font-mono uppercase">Pricing Control</h1>
          <p className="text-sm text-muted-foreground mt-1">Set prices, discounts, drafts and featured flags for all PDFs and notes.</p>
        </div>

        <Card className="glass-card border-border/50">
          <CardHeader className="border-b border-border/30 pb-4">
            <CardTitle className="text-xs uppercase tracking-widest text-muted-foreground flex items-center gap-2">
              <Tag className="h-3.5 w-3.5" /> {noteList.length} notes
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="divide-y divide-border/30">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-4 p-4">
                    <Skeleton className="h-9 w-9 rounded-lg" />
                    <div className="flex-1 space-y-1">
                      <Skeleton className="h-4 w-48" />
                      <Skeleton className="h-3 w-24" />
                    </div>
                    <Skeleton className="h-8 w-24" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="divide-y divide-border/30">
                {noteList.map(note => {
                  const disc = discount(note);
                  return (
                    <motion.div key={note.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-4 p-4 hover:bg-muted/10 transition-colors">
                      <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                        <BookOpen className="h-4 w-4 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-sm truncate">{note.title}</span>
                          {note.isFeatured && <Star className="h-3 w-3 text-amber-400 fill-amber-400" />}
                          {note.isDraft && <Badge variant="outline" className="text-[10px] px-1.5 py-0 text-muted-foreground">Draft</Badge>}
                          {disc && <Badge className="text-[10px] px-1.5 py-0 bg-emerald-500/15 text-emerald-400 border-emerald-500/30">{disc}% off</Badge>}
                        </div>
                        <p className="text-[10px] text-muted-foreground">{note.category}</p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-right">
                          <div className="flex items-center gap-1">
                            <IndianRupee className="h-3 w-3 text-muted-foreground" />
                            <span className="font-bold text-sm font-mono">{(note.price / 100).toFixed(0)}</span>
                          </div>
                          {note.originalPrice && (
                            <p className="text-[10px] line-through text-muted-foreground font-mono">
                              {(note.originalPrice / 100).toFixed(0)}
                            </p>
                          )}
                        </div>
                        <Button size="sm" variant="ghost" className="h-8 w-8 p-0" onClick={() => openEdit(note)}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </motion.div>
                  );
                })}
                {noteList.length === 0 && (
                  <div className="p-12 text-center text-muted-foreground">
                    <Tag className="h-10 w-10 mx-auto mb-3 opacity-30" />
                    <p className="font-bold uppercase tracking-widest text-xs">No notes found</p>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={!!editing} onOpenChange={v => !v && setEditing(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="truncate">Pricing: {editing?.title}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>Sale Price (paise)</Label>
                <Input type="number" value={form.price} onChange={e => setForm(f => ({ ...f, price: Number(e.target.value) }))} placeholder="e.g. 9900" />
                <p className="text-[10px] text-muted-foreground">= ₹{(form.price / 100).toFixed(0)}</p>
              </div>
              <div className="space-y-1.5">
                <Label>Original (paise)</Label>
                <Input type="number" value={form.originalPrice} onChange={e => setForm(f => ({ ...f, originalPrice: e.target.value }))} placeholder="e.g. 19900" />
              </div>
              <div className="space-y-1.5">
                <Label>Override Sale</Label>
                <Input type="number" value={form.salePrice} onChange={e => setForm(f => ({ ...f, salePrice: e.target.value }))} placeholder="optional" />
              </div>
            </div>
            {form.originalPrice && Number(form.originalPrice) > 0 && form.price > 0 && (
              <p className="text-xs text-emerald-400 font-semibold">
                Discount: {Math.round((1 - form.price / Number(form.originalPrice)) * 100)}% off
              </p>
            )}
            <div className="flex items-center gap-8">
              <div className="flex items-center gap-2">
                <Switch checked={form.isDraft} onCheckedChange={v => setForm(f => ({ ...f, isDraft: v }))} id="p-isDraft" />
                <Label htmlFor="p-isDraft" className="text-sm cursor-pointer">Draft</Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch checked={form.isFeatured} onCheckedChange={v => setForm(f => ({ ...f, isFeatured: v }))} id="p-isFeatured" />
                <Label htmlFor="p-isFeatured" className="text-sm cursor-pointer">Featured</Label>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving}>{saving ? "Saving..." : "Save"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminShell>
  );
}
