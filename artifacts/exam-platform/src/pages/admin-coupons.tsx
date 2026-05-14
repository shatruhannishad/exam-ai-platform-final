import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Tag, Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";
import { useAuth } from "@/lib/auth-context";

interface Coupon {
  id: string;
  code: string;
  discountPercent: number;
  maxUses: number;
  usedCount: number;
  expiresAt: string | null;
  isActive: boolean;
  createdAt: string;
}

export default function AdminCoupons() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();

  const { data: coupons, isLoading } = useQuery({
    queryKey: ["admin-coupons"],
    queryFn: async (): Promise<Coupon[]> => {
      const token = await user?.getIdToken();
      if (!token) throw new Error("Not authenticated");
      const res = await fetch("/api/admin/coupons", {
        headers: { "Authorization": `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed to fetch coupons");
      return res.json() as Promise<Coupon[]>;
    },
    enabled: !!user,
  });

  const createMutation = useMutation({
    mutationFn: async (data: { code: string; discountPercent: number; maxUses: number; expiresAt: string | null }): Promise<Coupon> => {
      const token = await user?.getIdToken();
      if (!token) throw new Error("Not authenticated");
      const res = await fetch("/api/admin/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const err = await res.json() as { error?: string };
        throw new Error(err.error ?? "Failed to create coupon");
      }
      return res.json() as Promise<Coupon>;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin-coupons"] });
      toast({ title: "Coupon created" });
      setDialogOpen(false);
      resetForm();
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message, variant: "destructive" }),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: { isActive?: boolean } }): Promise<Coupon> => {
      const token = await user?.getIdToken();
      if (!token) throw new Error("Not authenticated");
      const res = await fetch(`/api/admin/coupons/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to update coupon");
      return res.json() as Promise<Coupon>;
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["admin-coupons"] }),
    onError: () => toast({ title: "Error", description: "Failed to update coupon", variant: "destructive" }),
  });

  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({ code: "", discountPercent: "20", maxUses: "100", expiresAt: "" });

  function resetForm() {
    setForm({ code: "", discountPercent: "20", maxUses: "100", expiresAt: "" });
  }

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    createMutation.mutate({
      code: form.code.toUpperCase().trim(),
      discountPercent: Number(form.discountPercent),
      maxUses: Number(form.maxUses),
      expiresAt: form.expiresAt || null,
    });
  }

  return (
    <div className="container max-w-screen-lg py-10 space-y-8">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Coupon Codes</h1>
          <p className="text-sm text-muted-foreground mt-1">Create and manage discount coupons for subscriptions.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/admin">
            <Button variant="outline" size="sm" className="font-semibold">Back to Admin</Button>
          </Link>
          <Button size="sm" className="font-bold gap-1.5" onClick={() => setDialogOpen(true)}>
            <Plus className="h-4 w-4" /> New Coupon
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-16 rounded-lg" />
          ))}
        </div>
      ) : !coupons?.length ? (
        <Card className="glass-card border-dashed">
          <CardContent className="pt-10 pb-10 flex flex-col items-center gap-3 text-center">
            <Tag className="h-8 w-8 text-muted-foreground/40" />
            <p className="text-muted-foreground font-medium">No coupon codes yet.</p>
            <Button size="sm" onClick={() => setDialogOpen(true)} className="font-bold">
              Create your first coupon
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card className="glass-card">
          <CardHeader className="pb-0">
            <CardTitle className="text-base font-bold">{coupons.length} coupon{coupons.length !== 1 ? "s" : ""}</CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="space-y-2">
              {coupons.map((coupon) => {
                const isExpired = coupon.expiresAt ? new Date(coupon.expiresAt) < new Date() : false;
                const isFull = coupon.usedCount >= coupon.maxUses;

                return (
                  <div
                    key={coupon.id}
                    className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-lg border border-border/40 bg-card/30 px-4 py-3"
                  >
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <Tag className="h-4 w-4 text-primary shrink-0" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono font-bold text-sm text-foreground">{coupon.code}</span>
                          <Badge variant="outline" className="text-[10px] font-bold border-primary/30 text-primary">
                            {coupon.discountPercent}% off
                          </Badge>
                          {!coupon.isActive && (
                            <Badge variant="secondary" className="text-[10px] font-bold">Inactive</Badge>
                          )}
                          {isExpired && (
                            <Badge variant="destructive" className="text-[10px] font-bold">Expired</Badge>
                          )}
                          {isFull && (
                            <Badge variant="secondary" className="text-[10px] font-bold">Limit reached</Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {coupon.usedCount}/{coupon.maxUses} uses
                          {coupon.expiresAt && ` · Expires ${new Date(coupon.expiresAt).toLocaleDateString("en-IN")}`}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs text-muted-foreground">{coupon.isActive ? "Active" : "Inactive"}</span>
                      <Switch
                        checked={coupon.isActive}
                        onCheckedChange={(checked) =>
                          updateMutation.mutate({ id: coupon.id, data: { isActive: checked } })
                        }
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="glass-card max-w-md">
          <DialogHeader>
            <DialogTitle className="font-bold">Create Coupon Code</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="code" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Code</Label>
              <Input
                id="code"
                className="font-mono uppercase"
                placeholder="e.g. EXAM20"
                value={form.code}
                onChange={(e) => setForm(f => ({ ...f, code: e.target.value.toUpperCase() }))}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="discount" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Discount %</Label>
                <Input
                  id="discount"
                  type="number"
                  min="1"
                  max="100"
                  value={form.discountPercent}
                  onChange={(e) => setForm(f => ({ ...f, discountPercent: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="maxUses" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Max Uses</Label>
                <Input
                  id="maxUses"
                  type="number"
                  min="1"
                  value={form.maxUses}
                  onChange={(e) => setForm(f => ({ ...f, maxUses: e.target.value }))}
                  required
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="expiresAt" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Expires At <span className="font-normal normal-case">(optional)</span>
              </Label>
              <Input
                id="expiresAt"
                type="datetime-local"
                value={form.expiresAt}
                onChange={(e) => setForm(f => ({ ...f, expiresAt: e.target.value }))}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => { setDialogOpen(false); resetForm(); }}>
                Cancel
              </Button>
              <Button type="submit" className="font-bold" disabled={createMutation.isPending}>
                {createMutation.isPending ? "Creating..." : "Create Coupon"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
