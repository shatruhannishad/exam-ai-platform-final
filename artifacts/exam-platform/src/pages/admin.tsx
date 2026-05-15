import { useGetPlatformStats, useGetExamCategories, useGetAdminMonthlyRevenue, useGetAdminUserGrowth, useGetAdminActivity } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, FileText, HelpCircle, TrendingUp, ShieldAlert, Activity, Command, Tag, UserPlus, ClipboardCheck, Banknote, RefreshCw } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import AdminShell from "@/components/AdminShell";
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0 }
};

const EVENT_ICON: Record<string, React.ReactNode> = {
  signup: <UserPlus className="h-4 w-4 text-blue-400" />,
  test_submitted: <ClipboardCheck className="h-4 w-4 text-emerald-400" />,
  payment_received: <Banknote className="h-4 w-4 text-amber-400" />,
};

const EVENT_BADGE: Record<string, string> = {
  signup: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  test_submitted: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  payment_received: "bg-amber-500/10 text-amber-400 border-amber-500/20",
};

function timeAgo(iso: string) {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

export default function AdminOverview() {
  const { data: stats, isLoading } = useGetPlatformStats();
  const { data: categories } = useGetExamCategories();
  const { data: monthlyRevenue, isLoading: revLoading } = useGetAdminMonthlyRevenue();
  const { data: userGrowth, isLoading: growthLoading } = useGetAdminUserGrowth();
  const { data: activity, isLoading: actLoading, refetch: refetchActivity } = useGetAdminActivity();

  const qc = useQueryClient();
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    intervalRef.current = setInterval(() => {
      refetchActivity();
    }, 30000);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [refetchActivity]);

  return (
    <AdminShell>
    <div className="container max-w-screen-xl py-8 space-y-8">
      <div>
        <Badge variant="outline" className="mb-3 uppercase tracking-widest font-bold text-[10px] border-primary/30 text-primary bg-primary/5 px-3 py-1">Admin Privilege</Badge>
        <h1 className="text-3xl font-extrabold tracking-tight font-mono uppercase">System Oversight</h1>
        <p className="text-muted-foreground font-medium mt-1">Platform telemetry and parameter management.</p>
      </div>

      <motion.div variants={containerVariants} initial="hidden" animate="visible" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {isLoading ? (
          Array.from({length: 4}).map((_, i) => <Skeleton key={i} className="h-[140px] rounded-xl glass-card" data-testid={`skeleton-admin-stat-${i}`} />)
        ) : stats ? (
          <>
            <motion.div variants={itemVariants}><StatCard title="Active Operatives" value={stats.totalUsers.toLocaleString()} icon={<Users className="h-6 w-6 text-blue-500" />} /></motion.div>
            <motion.div variants={itemVariants}><StatCard title="Pro Subscriptions" value={stats.totalPremiumUsers.toLocaleString()} icon={<TrendingUp className="h-6 w-6 text-amber-500" />} /></motion.div>
            <motion.div variants={itemVariants}><StatCard title="Mock Operations" value={stats.totalTests.toLocaleString()} icon={<FileText className="h-6 w-6 text-emerald-500" />} /></motion.div>
            <motion.div variants={itemVariants}><StatCard title="Target Repository" value={stats.totalQuestions.toLocaleString()} icon={<Command className="h-6 w-6 text-primary" />} /></motion.div>
          </>
        ) : null}
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="glass-card border-border/50 shadow-md">
          <CardHeader className="bg-muted/5 border-b border-border/30">
            <CardTitle className="text-xs font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
              <Banknote className="h-4 w-4" /> Monthly Revenue
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            {revLoading ? (
              <Skeleton className="h-48 rounded-lg" />
            ) : monthlyRevenue && monthlyRevenue.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={monthlyRevenue} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#94a3b8" }} />
                  <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} tickFormatter={v => `₹${v}`} />
                  <Tooltip
                    contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }}
                    formatter={(v: number) => [`₹${v.toLocaleString()}`, "Revenue"]}
                  />
                  <Bar dataKey="revenue" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-48 flex items-center justify-center text-sm text-muted-foreground">No revenue data yet</div>
            )}
          </CardContent>
        </Card>

        <Card className="glass-card border-border/50 shadow-md">
          <CardHeader className="bg-muted/5 border-b border-border/30">
            <CardTitle className="text-xs font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
              <UserPlus className="h-4 w-4" /> User Growth
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            {growthLoading ? (
              <Skeleton className="h-48 rounded-lg" />
            ) : userGrowth && userGrowth.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={userGrowth} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#94a3b8" }} />
                  <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} />
                  <Tooltip
                    contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 }}
                  />
                  <Line dataKey="totalUsers" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} name="Total Users" />
                  <Line dataKey="newUsers" stroke="#22c55e" strokeWidth={2} dot={false} name="New Users" />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-48 flex items-center justify-center text-sm text-muted-foreground">No user data yet</div>
            )}
          </CardContent>
        </Card>
      </div>

      <motion.div variants={containerVariants} initial="hidden" animate="visible" className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <motion.div variants={itemVariants} className="lg:col-span-2">
          <Card className="glass-card border-border/50 shadow-md h-full">
            <CardHeader className="bg-muted/5 border-b border-border/30">
              <CardTitle className="text-xs font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2"><Command className="h-4 w-4" /> Control Modules</CardTitle>
            </CardHeader>
            <CardContent className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Link href="/admin/users">
                <div className="p-6 rounded-xl border border-border/50 bg-card hover:bg-blue-500/5 cursor-pointer transition-all duration-200 hover:border-blue-500/50 hover:shadow-md flex items-center justify-between group" data-testid="link-admin-users">
                  <div>
                    <div className="h-10 w-10 rounded-lg bg-blue-500/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                      <Users className="h-5 w-5 text-blue-500" />
                    </div>
                    <h3 className="font-bold text-lg tracking-tight">Users</h3>
                    <p className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground mt-1">Manage Accounts</p>
                  </div>
                </div>
              </Link>
              <Link href="/admin/banners">
                <div className="p-6 rounded-xl border border-border/50 bg-card hover:bg-violet-500/5 cursor-pointer transition-all duration-200 hover:border-violet-500/50 hover:shadow-md flex items-center justify-between group" data-testid="link-admin-banners">
                  <div>
                    <div className="h-10 w-10 rounded-lg bg-violet-500/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                      <Activity className="h-5 w-5 text-violet-500" />
                    </div>
                    <h3 className="font-bold text-lg tracking-tight">Banners</h3>
                    <p className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground mt-1">Announcements</p>
                  </div>
                </div>
              </Link>
              <Link href="/admin/tickets">
                <div className="p-6 rounded-xl border border-border/50 bg-card hover:bg-primary/5 cursor-pointer transition-all duration-200 hover:border-primary/50 hover:shadow-md flex items-center justify-between group" data-testid="link-admin-tickets">
                  <div>
                    <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                      <HelpCircle className="h-5 w-5 text-primary" />
                    </div>
                    <h3 className="font-bold text-lg tracking-tight">Support</h3>
                    <p className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground mt-1">Tickets Inbox</p>
                  </div>
                </div>
              </Link>
              <Link href="/admin/coupons">
                <div className="p-6 rounded-xl border border-border/50 bg-card hover:bg-amber-500/5 cursor-pointer transition-all duration-200 hover:border-amber-500/50 hover:shadow-md flex items-center justify-between group" data-testid="link-admin-coupons">
                  <div>
                    <div className="h-10 w-10 rounded-lg bg-amber-500/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                      <Tag className="h-5 w-5 text-amber-500" />
                    </div>
                    <h3 className="font-bold text-lg tracking-tight">Coupons</h3>
                    <p className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground mt-1">Discount Codes</p>
                  </div>
                </div>
              </Link>
              <Link href="/admin/questions">
                <div className="p-6 rounded-xl border border-border/50 bg-card hover:bg-primary/5 cursor-pointer transition-all duration-200 hover:border-primary/50 hover:shadow-md flex items-center justify-between group" data-testid="link-admin-questions">
                  <div>
                    <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                      <HelpCircle className="h-5 w-5 text-primary" />
                    </div>
                    <h3 className="font-bold text-lg tracking-tight">Question Bank</h3>
                    <p className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground mt-1">Manage Repository</p>
                  </div>
                </div>
              </Link>
              <Link href="/admin/mock-tests">
                <div className="p-6 rounded-xl border border-border/50 bg-card hover:bg-emerald-500/5 cursor-pointer transition-all duration-200 hover:border-emerald-500/50 hover:shadow-md flex items-center justify-between group" data-testid="link-admin-tests">
                  <div>
                    <div className="h-10 w-10 rounded-lg bg-emerald-500/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                      <FileText className="h-5 w-5 text-emerald-500" />
                    </div>
                    <h3 className="font-bold text-lg tracking-tight">Mock Tests</h3>
                    <p className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground mt-1">Configure Operations</p>
                  </div>
                </div>
              </Link>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={itemVariants} className="space-y-6">
          <Card className="glass-card border-border/50 shadow-md">
            <CardHeader className="bg-muted/5 border-b border-border/30">
              <CardTitle className="text-xs font-bold uppercase tracking-widest text-muted-foreground flex items-center justify-between">
                <span className="flex items-center gap-2"><Activity className="h-4 w-4" /> Live Activity</span>
                <Button variant="ghost" size="sm" className="h-6 w-6 p-0 text-muted-foreground" onClick={() => refetchActivity()}>
                  <RefreshCw className="h-3.5 w-3.5" />
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0 max-h-80 overflow-y-auto">
              {actLoading ? (
                <div className="p-4 space-y-2">
                  {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 rounded" />)}
                </div>
              ) : activity && activity.length > 0 ? (
                <div className="divide-y divide-border/20">
                  {activity.map(evt => (
                    <div key={evt.id} className="flex items-start gap-3 p-3 hover:bg-muted/10 transition-colors">
                      <div className="mt-0.5 shrink-0">{EVENT_ICON[evt.type] ?? <Activity className="h-4 w-4 text-muted-foreground" />}</div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium truncate">{evt.description}</p>
                        {evt.userEmail && <p className="text-[11px] text-muted-foreground truncate">{evt.userEmail}</p>}
                      </div>
                      <span className="text-[10px] text-muted-foreground shrink-0">{timeAgo(evt.createdAt)}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-6 text-center text-xs text-muted-foreground">No recent activity</div>
              )}
            </CardContent>
          </Card>

          <Card className="glass-card border-border/50 shadow-md">
            <CardHeader className="bg-muted/5 border-b border-border/30">
              <CardTitle className="text-xs font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2"><Activity className="h-4 w-4" /> Active Sectors</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-border/30">
                {categories?.slice(0, 6).map(cat => (
                  <div key={cat.id} className="flex justify-between items-center p-4 hover:bg-muted/10 transition-colors">
                    <span className="font-bold text-sm">{cat.name}</span>
                    <Badge variant="secondary" className="font-mono text-xs">{cat.testsCount} tests</Badge>
                  </div>
                ))}
                {(!categories || categories.length === 0) && (
                  <div className="p-8 text-center text-muted-foreground">
                    <ShieldAlert className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p className="text-xs font-bold uppercase tracking-widest">No sectors active</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>
    </div>
    </AdminShell>
  );
}

function StatCard({ title, value, icon }: { title: string, value: string, icon: React.ReactNode }) {
  return (
    <Card className="glass-card border-border/50 shadow-sm relative overflow-hidden group">
      <div className="absolute right-0 top-0 h-full w-1/2 bg-gradient-to-l from-muted/30 to-transparent pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity" />
      <CardContent className="p-6">
        <div className="flex items-center justify-between space-y-0 pb-4">
          <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">{title}</p>
          <div className="h-10 w-10 rounded-xl bg-card border border-border/50 flex items-center justify-center shadow-sm">
            {icon}
          </div>
        </div>
        <div>
          <div className="text-3xl font-black tracking-tight font-mono">{value}</div>
        </div>
      </CardContent>
    </Card>
  );
}
