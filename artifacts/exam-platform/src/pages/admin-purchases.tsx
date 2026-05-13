import { useState } from "react";
import { useGetAllPurchases } from "@workspace/api-client-react";
import { getGetAllPurchasesQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ShoppingBag, ChevronLeft, ChevronRight, Search, IndianRupee } from "lucide-react";
import AdminShell from "@/components/AdminShell";

const PAGE_SIZE = 20;

const STATUS_COLORS: Record<string, string> = {
  paid: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  pending: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  failed: "bg-destructive/15 text-destructive border-destructive/30",
};

export default function AdminPurchasesPage() {
  const [page, setPage] = useState(0);
  const [status, setStatus] = useState<string>("all");
  const [search, setSearch] = useState("");

  const { data, isLoading } = useGetAllPurchases(
    {
      limit: PAGE_SIZE,
      offset: page * PAGE_SIZE,
      status: status === "all" ? undefined : status,
    },
    {
      query: {
        queryKey: getGetAllPurchasesQueryKey({ limit: PAGE_SIZE, offset: page * PAGE_SIZE, status: status === "all" ? undefined : status }),
      },
    }
  );

  const purchases = data?.purchases ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / PAGE_SIZE);

  const filtered = search
    ? purchases.filter(p =>
        p.userId.toLowerCase().includes(search.toLowerCase()) ||
        (p.noteTitle ?? "").toLowerCase().includes(search.toLowerCase()) ||
        (p.razorpayOrderId ?? "").toLowerCase().includes(search.toLowerCase())
      )
    : purchases;

  return (
    <AdminShell>
      <div className="container max-w-screen-xl py-8 space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <Badge variant="outline" className="mb-2 uppercase tracking-widest font-bold text-[10px] border-primary/30 text-primary bg-primary/5 px-3 py-1">Admin</Badge>
            <h1 className="text-2xl font-extrabold tracking-tight font-mono uppercase">Purchases</h1>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search user, note, order..."
                className="pl-8 w-56 h-9 text-sm"
              />
            </div>
            <Select value={status} onValueChange={v => { setStatus(v); setPage(0); }}>
              <SelectTrigger className="w-32 h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="paid">Paid</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="failed">Failed</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <Card className="glass-card border-border/50">
          <CardHeader className="border-b border-border/30 pb-4">
            <CardTitle className="text-xs uppercase tracking-widest text-muted-foreground flex items-center gap-2">
              <ShoppingBag className="h-3.5 w-3.5" />
              {total} total purchases
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {/* Table header */}
            <div className="grid grid-cols-[1fr_1.5fr_auto_auto_auto] gap-2 px-4 py-2 text-[10px] uppercase tracking-widest font-bold text-muted-foreground border-b border-border/30">
              <span>User</span>
              <span>Note</span>
              <span className="text-right">Amount</span>
              <span>Status</span>
              <span>Date</span>
            </div>
            {isLoading ? (
              <div className="divide-y divide-border/30">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="grid grid-cols-[1fr_1.5fr_auto_auto_auto] gap-2 px-4 py-3">
                    <Skeleton className="h-4 w-28" />
                    <Skeleton className="h-4 w-40" />
                    <Skeleton className="h-4 w-12" />
                    <Skeleton className="h-5 w-16 rounded-full" />
                    <Skeleton className="h-4 w-20" />
                  </div>
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="p-12 text-center text-muted-foreground">
                <ShoppingBag className="h-10 w-10 mx-auto mb-3 opacity-30" />
                <p className="font-bold uppercase tracking-widest text-xs">No purchases found</p>
              </div>
            ) : (
              <div className="divide-y divide-border/30">
                {filtered.map(p => (
                  <div key={p.id} className="grid grid-cols-[1fr_1.5fr_auto_auto_auto] gap-2 items-center px-4 py-3 hover:bg-muted/10 transition-colors">
                    <span className="text-xs font-mono text-muted-foreground truncate" title={p.userId}>
                      {p.userId.slice(0, 12)}…
                    </span>
                    <span className="text-sm font-semibold truncate">{p.noteTitle ?? p.noteId}</span>
                    <span className="text-sm font-bold font-mono text-right flex items-center gap-0.5">
                      <IndianRupee className="h-3 w-3" />{(p.amount / 100).toFixed(0)}
                    </span>
                    <Badge
                      variant="outline"
                      className={`text-[10px] px-2 py-0.5 capitalize font-bold ${STATUS_COLORS[p.status] ?? ""}`}
                    >
                      {p.status}
                    </Badge>
                    <span className="text-[11px] text-muted-foreground font-mono whitespace-nowrap">
                      {new Date(p.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-border/30">
                <p className="text-xs text-muted-foreground">
                  Page {page + 1} of {totalPages}
                </p>
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="outline" onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0} className="h-8 px-3">
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setPage(p => p + 1)} disabled={page >= totalPages - 1} className="h-8 px-3">
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminShell>
  );
}
