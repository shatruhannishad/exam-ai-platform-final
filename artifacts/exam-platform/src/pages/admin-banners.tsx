import { useState } from "react";
import { useListBanners, useCreateBanner, useUpdateBanner, useDeleteBanner } from "@workspace/api-client-react";
import AdminShell from "@/components/AdminShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Megaphone, Plus, Pencil, Trash2, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";

type BannerForm = {
  title: string;
  message: string;
  colour: string;
  ctaUrl: string;
  ctaLabel: string;
  startsAt: string;
  endsAt: string;
  isActive: boolean;
};

const EMPTY_FORM: BannerForm = {
  title: "",
  message: "",
  colour: "blue",
  ctaUrl: "",
  ctaLabel: "",
  startsAt: "",
  endsAt: "",
  isActive: true,
};

const COLOUR_OPTS = ["blue", "green", "amber", "red", "violet", "slate"];

const COLOUR_CLASS: Record<string, string> = {
  blue: "bg-blue-500/10 text-blue-400 border-blue-500/30",
  green: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30",
  amber: "bg-amber-500/10 text-amber-400 border-amber-500/30",
  red: "bg-red-500/10 text-red-400 border-red-500/30",
  violet: "bg-violet-500/10 text-violet-400 border-violet-500/30",
  slate: "bg-muted/20 text-muted-foreground border-border",
};

export default function AdminBanners() {
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<BannerForm>(EMPTY_FORM);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const { toast } = useToast();

  const { data: banners, isLoading, refetch } = useListBanners();
  const { mutateAsync: createBanner, isPending: creating } = useCreateBanner();
  const { mutateAsync: updateBanner, isPending: updating } = useUpdateBanner();
  const { mutateAsync: deleteBanner, isPending: deleting } = useDeleteBanner();

  const openCreate = () => { setEditId(null); setForm(EMPTY_FORM); setOpen(true); };
  const openEdit = (b: NonNullable<typeof banners>[number]) => {
    setEditId(b.id);
    setForm({
      title: b.title,
      message: b.message,
      colour: b.colour,
      ctaUrl: b.ctaUrl ?? "",
      ctaLabel: b.ctaLabel ?? "",
      startsAt: b.startsAt ? b.startsAt.slice(0, 16) : "",
      endsAt: b.endsAt ? b.endsAt.slice(0, 16) : "",
      isActive: b.isActive,
    });
    setOpen(true);
  };

  const handleSave = async () => {
    if (!form.title.trim() || !form.message.trim()) {
      toast({ title: "Required fields missing", variant: "destructive" });
      return;
    }
    const payload = {
      title: form.title,
      message: form.message,
      colour: form.colour,
      ctaUrl: form.ctaUrl || undefined,
      ctaLabel: form.ctaLabel || undefined,
      startsAt: form.startsAt || null,
      endsAt: form.endsAt || null,
      isActive: form.isActive,
    };
    try {
      if (editId) {
        await updateBanner({ id: editId, data: payload });
        toast({ title: "Banner updated" });
      } else {
        await createBanner({ data: payload });
        toast({ title: "Banner created" });
      }
      setOpen(false);
      refetch();
    } catch {
      toast({ title: "Error saving banner", variant: "destructive" });
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteBanner({ id: deleteId });
      toast({ title: "Banner deleted" });
      setDeleteId(null);
      refetch();
    } catch {
      toast({ title: "Error deleting banner", variant: "destructive" });
    }
  };

  return (
    <AdminShell>
      <div className="container max-w-screen-xl py-8 space-y-6">
        <div className="flex items-start justify-between">
          <div>
            <Badge variant="outline" className="mb-3 uppercase tracking-widest font-bold text-[10px] border-primary/30 text-primary bg-primary/5 px-3 py-1">Admin</Badge>
            <h1 className="text-3xl font-extrabold tracking-tight font-mono uppercase">Announcements</h1>
            <p className="text-muted-foreground font-medium mt-1">Create and manage site-wide announcement banners shown to all users.</p>
          </div>
          <Button onClick={openCreate} className="gap-2 shrink-0">
            <Plus className="h-4 w-4" /> New Banner
          </Button>
        </div>

        <Card className="glass-card border-border/50">
          <CardHeader className="bg-muted/5 border-b border-border/30">
            <CardTitle className="text-xs font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
              <Megaphone className="h-4 w-4" /> All Banners
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-6 space-y-3">
                {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-lg" />)}
              </div>
            ) : banners && banners.length > 0 ? (
              <div className="divide-y divide-border/30">
                {banners.map(b => (
                  <motion.div
                    key={b.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-center justify-between gap-4 p-5 hover:bg-muted/10 transition-colors"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-1">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-widest border ${COLOUR_CLASS[b.colour] ?? COLOUR_CLASS.slate}`}>
                          {b.colour}
                        </span>
                        {b.isActive ? (
                          <Badge className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 text-[10px] font-bold uppercase tracking-widest">Active</Badge>
                        ) : (
                          <Badge variant="secondary" className="text-[10px] font-bold uppercase tracking-widest">Inactive</Badge>
                        )}
                        {b.startsAt && <span className="text-xs text-muted-foreground">from {new Date(b.startsAt).toLocaleDateString()}</span>}
                        {b.endsAt && <span className="text-xs text-muted-foreground">to {new Date(b.endsAt).toLocaleDateString()}</span>}
                      </div>
                      <p className="font-bold text-sm truncate">{b.title}</p>
                      <p className="text-xs text-muted-foreground truncate mt-0.5">{b.message}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Button size="sm" variant="outline" className="h-8 w-8 p-0" onClick={() => openEdit(b)}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button size="sm" variant="outline" className="h-8 w-8 p-0 text-red-400 border-red-500/30 hover:bg-red-500/10" onClick={() => setDeleteId(b.id)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="p-12 text-center">
                <AlertCircle className="h-8 w-8 mx-auto mb-2 text-muted-foreground/40" />
                <p className="text-sm text-muted-foreground font-medium">No banners yet. Create one to announce something to your users.</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-mono uppercase tracking-tight">{editId ? "Edit Banner" : "New Banner"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Title</Label>
              <Input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="e.g. Platform Maintenance" />
            </div>
            <div className="space-y-1.5">
              <Label>Message</Label>
              <Textarea value={form.message} onChange={e => setForm(f => ({ ...f, message: e.target.value }))} placeholder="Describe the announcement..." rows={3} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Colour</Label>
                <Select value={form.colour} onValueChange={v => setForm(f => ({ ...f, colour: v }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {COLOUR_OPTS.map(c => <SelectItem key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5 flex items-end pb-0.5">
                <div className="flex items-center gap-2">
                  <Switch checked={form.isActive} onCheckedChange={v => setForm(f => ({ ...f, isActive: v }))} />
                  <Label className="text-sm font-medium">Active</Label>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>CTA Label</Label>
                <Input value={form.ctaLabel} onChange={e => setForm(f => ({ ...f, ctaLabel: e.target.value }))} placeholder="e.g. Learn More" />
              </div>
              <div className="space-y-1.5">
                <Label>CTA URL</Label>
                <Input value={form.ctaUrl} onChange={e => setForm(f => ({ ...f, ctaUrl: e.target.value }))} placeholder="/pricing" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Starts At (optional)</Label>
                <Input type="datetime-local" value={form.startsAt} onChange={e => setForm(f => ({ ...f, startsAt: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Ends At (optional)</Label>
                <Input type="datetime-local" value={form.endsAt} onChange={e => setForm(f => ({ ...f, endsAt: e.target.value }))} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={creating || updating}>
              {creating || updating ? "Saving..." : editId ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleteId} onOpenChange={open => !open && setDeleteId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-mono uppercase tracking-tight">Delete Banner</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">This will permanently remove the banner. This action cannot be undone.</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
              {deleting ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminShell>
  );
}
