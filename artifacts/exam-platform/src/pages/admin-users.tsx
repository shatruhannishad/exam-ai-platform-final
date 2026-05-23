import { useState } from "react";
import {
  useListAdminUsers,
  useUpdateAdminUser,
} from "@workspace/api-client-react";
import AdminShell from "@/components/AdminShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Users,
  Search,
  ShieldBan,
  ShieldCheck,
  Crown,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";

const PAGE_SIZE = 20;

type ConfirmAction = {
  userId: string;
  userEmail: string;
  action: "ban" | "unban" | "grant_premium" | "revoke_premium";
};

export default function AdminUsers() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(0);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(
    null,
  );
  const { toast } = useToast();

  const { data, isLoading, refetch } = useListAdminUsers({
    search: debouncedSearch || undefined,
    limit: PAGE_SIZE,
    offset: page * PAGE_SIZE,
  });

  const { mutateAsync: updateUser, isPending } = useUpdateAdminUser();

  const handleSearchChange = (val: string) => {
    setSearch(val);
    setPage(0);
    const timer = setTimeout(() => setDebouncedSearch(val), 400);
    return () => clearTimeout(timer);
  };
  const updateRole = async (id: string, role: string | null) => {
    await updateUser({
      id,
      data: {
        adminRole: role,
      },
    });

    refetch();
  };
  const confirmAndExecute = async () => {
    if (!confirmAction) return;
    const { userId, action } = confirmAction;
    try {
      let body: Record<string, unknown> = {};
      if (action === "ban") body = { isBanned: true };
      else if (action === "unban") body = { isBanned: false };
      else if (action === "grant_premium")
        body = { isPremium: true, premiumPlan: "Admin Grant" };
      else if (action === "revoke_premium")
        body = { isPremium: false, premiumPlan: null };

      await updateUser({ id: userId, data: body });
      toast({
        title: "User updated",
        description: "Changes applied successfully.",
      });
      setConfirmAction(null);
      refetch();
    } catch {
      toast({
        title: "Error",
        description: "Failed to update user.",
        variant: "destructive",
      });
    }
  };

  const totalPages = data ? Math.ceil(data.total / PAGE_SIZE) : 0;

  return (
    <AdminShell>
      <div className="container max-w-screen-xl py-8 space-y-6">
        <div>
          <Badge
            variant="outline"
            className="mb-3 uppercase tracking-widest font-bold text-[10px] border-primary/30 text-primary bg-primary/5 px-3 py-1"
          >
            Admin
          </Badge>
          <h1 className="text-3xl font-extrabold tracking-tight font-mono uppercase">
            User Management
          </h1>
          <p className="text-muted-foreground font-medium mt-1">
            Search, view, ban/unban, and manage premium access for all users.
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name or email..."
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="pl-10"
            />
          </div>
          {data && (
            <span className="text-sm text-muted-foreground font-medium">
              {data.total.toLocaleString()} total users
            </span>
          )}
        </div>

        <Card className="glass-card border-border/50">
          <CardHeader className="bg-muted/5 border-b border-border/30">
            <CardTitle className="text-xs font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
              <Users className="h-4 w-4" /> Registered Users
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-6 space-y-3">
                {Array.from({ length: 8 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 rounded-lg" />
                ))}
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="border-border/30 hover:bg-transparent">
                    <TableHead className="text-xs uppercase tracking-widest text-muted-foreground font-bold">
                      User
                    </TableHead>
                    <TableHead className="text-xs uppercase tracking-widest text-muted-foreground font-bold">
                      Role
                    </TableHead>
                    <TableHead className="text-xs uppercase tracking-widest text-muted-foreground font-bold">
                      Premium
                    </TableHead>
                    <TableHead className="text-xs uppercase tracking-widest text-muted-foreground font-bold">
                      XP
                    </TableHead>
                    <TableHead className="text-xs uppercase tracking-widest text-muted-foreground font-bold">
                      Tests
                    </TableHead>
                    <TableHead className="text-xs uppercase tracking-widest text-muted-foreground font-bold">
                      Status
                    </TableHead>
                    <TableHead className="text-xs uppercase tracking-widest text-muted-foreground font-bold">
                      Joined
                    </TableHead>
                    <TableHead className="text-xs uppercase tracking-widest text-muted-foreground font-bold text-right">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data?.users.map((user) => (
                    <motion.tr
                      key={user.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="border-border/20 hover:bg-muted/10 transition-colors"
                    >
                      <TableCell>
                        <div>
                          <p className="font-semibold text-sm">
                            {user.displayName || "—"}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {user.email}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <select
                          value={user.role}
                          onChange={(e) => updateRole(user.id, e.target.value)}
                          className="bg-[#111827] border border-border rounded px-2 py-1 text-xs uppercase"
                        >
                          <option value="student">Student</option>
                          <option value="teacher">Teacher</option>
                          <option value="moderator">Moderator</option>
                          <option value="staff">Staff</option>
                          <option value="admin">Admin</option>
                        </select>
                      </TableCell>
                      <TableCell>
                        {user.isPremium ? (
                          <Badge className="bg-amber-500/10 text-amber-400 border-amber-500/30 text-[10px] font-bold">
                            Premium
                          </Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            Free
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="font-mono text-sm">
                        {(user.xp ?? 0).toLocaleString()}
                      </TableCell>
                      <TableCell className="font-mono text-sm">
                        {user.testsAttempted ?? 0}
                      </TableCell>
                      <TableCell>
                        {user.isBanned ? (
                          <Badge
                            variant="destructive"
                            className="text-[10px] font-bold uppercase tracking-widest"
                          >
                            Banned
                          </Badge>
                        ) : (
                          <Badge
                            variant="secondary"
                            className="text-[10px] font-bold uppercase tracking-widest bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                          >
                            Active
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {new Date(user.createdAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end gap-2">
                          {user.isBanned ? (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 px-2 text-xs gap-1 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/10"
                              onClick={() =>
                                setConfirmAction({
                                  userId: user.id,
                                  userEmail: user.email,
                                  action: "unban",
                                })
                              }
                            >
                              <ShieldCheck className="h-3 w-3" /> Unban
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 px-2 text-xs gap-1 text-red-400 border-red-500/30 hover:bg-red-500/10"
                              onClick={() =>
                                setConfirmAction({
                                  userId: user.id,
                                  userEmail: user.email,
                                  action: "ban",
                                })
                              }
                            >
                              <ShieldBan className="h-3 w-3" /> Ban
                            </Button>
                          )}
                          {user.isPremium ? (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 px-2 text-xs gap-1 text-muted-foreground hover:bg-muted/20"
                              onClick={() =>
                                setConfirmAction({
                                  userId: user.id,
                                  userEmail: user.email,
                                  action: "revoke_premium",
                                })
                              }
                            >
                              <Crown className="h-3 w-3 opacity-40" /> Revoke
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 px-2 text-xs gap-1 text-amber-400 border-amber-500/30 hover:bg-amber-500/10"
                              onClick={() =>
                                setConfirmAction({
                                  userId: user.id,
                                  userEmail: user.email,
                                  action: "grant_premium",
                                })
                              }
                            >
                              <Crown className="h-3 w-3" /> Grant
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </motion.tr>
                  ))}
                  {(!data?.users || data.users.length === 0) && (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-12">
                        <ShieldAlert className="h-8 w-8 mx-auto mb-2 text-muted-foreground/40" />
                        <p className="text-sm text-muted-foreground font-medium">
                          No users found
                        </p>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {totalPages > 1 && (
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">
              Page {page + 1} of {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => p - 1)}
                disabled={page === 0}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => p + 1)}
                disabled={page >= totalPages - 1}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </div>

      <Dialog
        open={!!confirmAction}
        onOpenChange={(open) => !open && setConfirmAction(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-mono uppercase tracking-tight">
              {confirmAction?.action === "ban" && "Ban User"}
              {confirmAction?.action === "unban" && "Unban User"}
              {confirmAction?.action === "grant_premium" &&
                "Grant Premium Access"}
              {confirmAction?.action === "revoke_premium" &&
                "Revoke Premium Access"}
            </DialogTitle>
            <DialogDescription>
              {confirmAction?.action === "ban" &&
                `This will prevent ${confirmAction.userEmail} from accessing the platform.`}
              {confirmAction?.action === "unban" &&
                `This will restore access for ${confirmAction?.userEmail}.`}
              {confirmAction?.action === "grant_premium" &&
                `This will grant premium access to ${confirmAction?.userEmail}.`}
              {confirmAction?.action === "revoke_premium" &&
                `This will remove premium access from ${confirmAction?.userEmail}.`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmAction(null)}>
              Cancel
            </Button>
            <Button
              onClick={confirmAndExecute}
              disabled={isPending}
              variant={
                confirmAction?.action === "ban" ||
                confirmAction?.action === "revoke_premium"
                  ? "destructive"
                  : "default"
              }
            >
              {isPending ? "Processing..." : "Confirm"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminShell>
  );
}
