import { useState } from "react";
import { useListAdminTickets, useUpdateAdminTicket } from "@workspace/api-client-react";
import AdminShell from "@/components/AdminShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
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
import { Inbox, CheckCircle2, CircleDot, ChevronLeft, ChevronRight, MessageSquare } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";

const PAGE_SIZE = 20;

type TicketView = {
  id: string;
  userId: string;
  userEmail?: string | null;
  subject: string;
  message: string;
  status: string;
  adminNote?: string | null;
  createdAt: string;
  updatedAt: string;
};

export default function AdminTickets() {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<TicketView | null>(null);
  const [adminNote, setAdminNote] = useState("");
  const [resolving, setResolving] = useState(false);
  const { toast } = useToast();

  const { data, isLoading, refetch } = useListAdminTickets({
    status: statusFilter !== "all" ? statusFilter : undefined,
    limit: PAGE_SIZE,
    offset: page * PAGE_SIZE,
  });

  const { mutateAsync: updateTicket, isPending } = useUpdateAdminTicket();

  const openTicket = (t: TicketView) => {
    setSelected(t);
    setAdminNote(t.adminNote ?? "");
    setResolving(false);
  };

  const handleUpdate = async (newStatus?: string) => {
    if (!selected) return;
    try {
      await updateTicket({
        id: selected.id,
        data: {
          status: (newStatus ?? selected.status) as "open" | "resolved",
          adminNote: adminNote || null,
        },
      });
      toast({ title: "Ticket updated" });
      setSelected(null);
      refetch();
    } catch {
      toast({ title: "Error updating ticket", variant: "destructive" });
    }
  };

  const totalPages = data ? Math.ceil(data.total / PAGE_SIZE) : 0;

  return (
    <AdminShell>
      <div className="container max-w-screen-xl py-8 space-y-6">
        <div>
          <Badge variant="outline" className="mb-3 uppercase tracking-widest font-bold text-[10px] border-primary/30 text-primary bg-primary/5 px-3 py-1">Admin</Badge>
          <h1 className="text-3xl font-extrabold tracking-tight font-mono uppercase">Support Tickets</h1>
          <p className="text-muted-foreground font-medium mt-1">View user-submitted support requests, add notes, and mark as resolved.</p>
        </div>

        <div className="flex items-center gap-4">
          <Select value={statusFilter} onValueChange={v => { setStatusFilter(v); setPage(0); }}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Tickets</SelectItem>
              <SelectItem value="open">Open</SelectItem>
              <SelectItem value="resolved">Resolved</SelectItem>
            </SelectContent>
          </Select>
          {data && (
            <span className="text-sm text-muted-foreground font-medium">{data.total} {statusFilter !== "all" ? statusFilter : ""} tickets</span>
          )}
        </div>

        <Card className="glass-card border-border/50">
          <CardHeader className="bg-muted/5 border-b border-border/30">
            <CardTitle className="text-xs font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
              <Inbox className="h-4 w-4" /> Ticket Inbox
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-6 space-y-3">
                {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-lg" />)}
              </div>
            ) : data?.tickets && data.tickets.length > 0 ? (
              <div className="divide-y divide-border/30">
                {data.tickets.map(t => (
                  <motion.div
                    key={t.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex items-start justify-between gap-4 p-5 hover:bg-muted/10 transition-colors cursor-pointer"
                    onClick={() => openTicket(t)}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-1">
                        {t.status === "resolved" ? (
                          <Badge className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 text-[10px] font-bold uppercase tracking-widest gap-1">
                            <CheckCircle2 className="h-3 w-3" /> Resolved
                          </Badge>
                        ) : (
                          <Badge className="bg-primary/10 text-primary border-primary/20 text-[10px] font-bold uppercase tracking-widest gap-1">
                            <CircleDot className="h-3 w-3" /> Open
                          </Badge>
                        )}
                        <span className="text-xs text-muted-foreground">{t.userEmail ?? t.userId}</span>
                        <span className="text-xs text-muted-foreground ml-auto">{new Date(t.createdAt).toLocaleDateString()}</span>
                      </div>
                      <p className="font-bold text-sm truncate">{t.subject}</p>
                      <p className="text-xs text-muted-foreground truncate mt-0.5">{t.message}</p>
                    </div>
                    <MessageSquare className="h-4 w-4 text-muted-foreground/40 shrink-0 mt-1" />
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="p-12 text-center">
                <Inbox className="h-8 w-8 mx-auto mb-2 text-muted-foreground/40" />
                <p className="text-sm text-muted-foreground font-medium">No tickets found</p>
              </div>
            )}
          </CardContent>
        </Card>

        {totalPages > 1 && (
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Page {page + 1} of {totalPages}</span>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => setPage(p => p - 1)} disabled={page === 0}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="sm" onClick={() => setPage(p => p + 1)} disabled={page >= totalPages - 1}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </div>

      <Dialog open={!!selected} onOpenChange={open => !open && setSelected(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-mono uppercase tracking-tight">{selected?.subject}</DialogTitle>
          </DialogHeader>
          {selected && (
            <div className="space-y-4">
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span>{selected.userEmail ?? selected.userId}</span>
                <span>•</span>
                <span>{new Date(selected.createdAt).toLocaleString()}</span>
                <span>•</span>
                {selected.status === "resolved" ? (
                  <Badge className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 text-[10px] font-bold uppercase tracking-widest">Resolved</Badge>
                ) : (
                  <Badge className="bg-primary/10 text-primary border-primary/20 text-[10px] font-bold uppercase tracking-widest">Open</Badge>
                )}
              </div>
              <div className="p-4 rounded-lg bg-muted/10 border border-border/30">
                <p className="text-sm leading-relaxed">{selected.message}</p>
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-semibold">Admin Note / Reply</label>
                <Textarea
                  value={adminNote}
                  onChange={e => setAdminNote(e.target.value)}
                  placeholder="Add a note or response for internal tracking..."
                  rows={4}
                />
              </div>
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setSelected(null)}>Cancel</Button>
            <Button variant="outline" onClick={() => handleUpdate()} disabled={isPending}>
              Save Note
            </Button>
            {selected?.status === "open" && (
              <Button onClick={() => handleUpdate("resolved")} disabled={isPending} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                {isPending ? "Saving..." : "Mark Resolved"}
              </Button>
            )}
            {selected?.status === "resolved" && (
              <Button onClick={() => handleUpdate("open")} disabled={isPending} variant="outline">
                Reopen
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminShell>
  );
}
