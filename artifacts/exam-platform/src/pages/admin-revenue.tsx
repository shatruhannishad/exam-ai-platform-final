import { useState } from "react";
import { useGetAdminRevenue, useGetAdminTopContent } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import { TrendingUp, IndianRupee, ShoppingBag, BookOpen, FileText } from "lucide-react";
import AdminShell from "@/components/AdminShell";
import { getGetAdminRevenueQueryKey } from "@workspace/api-client-react";

const COLORS = ["#6366f1", "#22c55e", "#f59e0b", "#ec4899", "#06b6d4", "#8b5cf6"];

const periodOptions = [7, 14, 30, 90] as const;

export default function AdminRevenuePage() {
  const [days, setDays] = useState<number>(30);

  const { data: revenue, isLoading } = useGetAdminRevenue(
    { days },
    { query: { queryKey: getGetAdminRevenueQueryKey({ days }) } }
  );
  const { data: topContent, isLoading: loadingTop } = useGetAdminTopContent();

  const fmt = (n: number) => `₹${(n / 100).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;

  return (
    <AdminShell>
      <div className="container max-w-screen-xl py-8 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <Badge variant="outline" className="mb-2 uppercase tracking-widest font-bold text-[10px] border-primary/30 text-primary bg-primary/5 px-3 py-1">Admin</Badge>
            <h1 className="text-2xl font-extrabold tracking-tight font-mono uppercase">Revenue Analytics</h1>
          </div>
          <div className="flex items-center gap-2">
            {periodOptions.map(d => (
              <button
                key={d}
                onClick={() => setDays(d)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  days === d
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted/50 text-muted-foreground hover:bg-muted"
                }`}
              >
                {d}d
              </button>
            ))}
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)
          ) : revenue ? (
            <>
              <KpiCard label="Total Revenue" value={fmt(revenue.totalRevenue)} icon={<IndianRupee className="h-5 w-5 text-emerald-500" />} color="emerald" />
              <KpiCard label="Total Purchases" value={revenue.totalPurchases.toString()} icon={<ShoppingBag className="h-5 w-5 text-primary" />} color="primary" />
              <KpiCard label="Avg Order Value" value={fmt(Math.round(revenue.averageOrderValue))} icon={<TrendingUp className="h-5 w-5 text-amber-500" />} color="amber" />
              <KpiCard label="Pending Revenue" value={fmt(revenue.pendingRevenue ?? 0)} icon={<IndianRupee className="h-5 w-5 text-muted-foreground" />} color="muted" />
            </>
          ) : null}
        </div>

        {/* Daily Revenue Chart */}
        <Card className="glass-card border-border/50">
          <CardHeader className="border-b border-border/30 pb-4">
            <CardTitle className="text-xs uppercase tracking-widest text-muted-foreground">Daily Revenue ({days} days)</CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            {isLoading ? <Skeleton className="h-64 w-full rounded-xl" /> : (
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart data={revenue?.dailyRevenue ?? []} margin={{ top: 4, right: 12, left: 0, bottom: 4 }}>
                  <defs>
                    <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#64748b" }} tickFormatter={v => v.slice(5)} />
                  <YAxis tick={{ fontSize: 10, fill: "#64748b" }} tickFormatter={v => `₹${v / 100}`} />
                  <Tooltip
                    contentStyle={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: "8px", fontSize: 12 }}
                    formatter={(v: number) => [fmt(v), "Revenue"]}
                    labelStyle={{ color: "#94a3b8" }}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="#6366f1" fill="url(#revGrad)" strokeWidth={2} dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Revenue by Category */}
          <Card className="glass-card border-border/50">
            <CardHeader className="border-b border-border/30 pb-4">
              <CardTitle className="text-xs uppercase tracking-widest text-muted-foreground">Revenue by Category</CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              {isLoading ? <Skeleton className="h-52 w-full rounded-xl" /> : (
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={revenue?.revenueByCategory ?? []} dataKey="revenue" nameKey="category" cx="50%" cy="50%" outerRadius={80} label={({ category, percent }) => `${category} ${(percent * 100).toFixed(0)}%`} labelLine={false} fontSize={10}>
                      {(revenue?.revenueByCategory ?? []).map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: "8px", fontSize: 12 }} formatter={(v: number) => fmt(v)} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          {/* Top Content */}
          <Card className="glass-card border-border/50">
            <CardHeader className="border-b border-border/30 pb-4">
              <CardTitle className="text-xs uppercase tracking-widest text-muted-foreground">Top Content</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {loadingTop ? (
                <div className="p-4 space-y-3">
                  {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-8 w-full rounded" />)}
                </div>
              ) : (
                <div className="divide-y divide-border/30">
                  <p className="px-4 py-2 text-[10px] uppercase tracking-widest font-bold text-muted-foreground flex items-center gap-2">
                    <BookOpen className="h-3 w-3" /> Top Notes
                  </p>
                  {(topContent?.topNotes ?? []).slice(0, 5).map((n, i) => (
                    <div key={n.id} className="flex items-center gap-3 px-4 py-3">
                      <span className="text-xs font-black text-muted-foreground font-mono w-4">{i + 1}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold truncate">{n.title}</p>
                        <p className="text-[10px] text-muted-foreground">{n.category}</p>
                      </div>
                      <span className="text-xs font-mono text-muted-foreground">{n.count} dl</span>
                    </div>
                  ))}
                  <p className="px-4 py-2 text-[10px] uppercase tracking-widest font-bold text-muted-foreground flex items-center gap-2 border-t border-border/30">
                    <FileText className="h-3 w-3" /> Top Tests
                  </p>
                  {(topContent?.topTests ?? []).slice(0, 5).map((t, i) => (
                    <div key={t.id} className="flex items-center gap-3 px-4 py-3">
                      <span className="text-xs font-black text-muted-foreground font-mono w-4">{i + 1}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold truncate">{t.title}</p>
                        <p className="text-[10px] text-muted-foreground">{t.category}</p>
                      </div>
                      <span className="text-xs font-mono text-muted-foreground">{t.count} att</span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AdminShell>
  );
}

function KpiCard({ label, value, icon, color }: { label: string; value: string; icon: React.ReactNode; color: string }) {
  const colorMap: Record<string, string> = {
    emerald: "from-emerald-500/10 to-transparent border-emerald-500/20",
    primary: "from-primary/10 to-transparent border-primary/20",
    amber: "from-amber-500/10 to-transparent border-amber-500/20",
    muted: "from-muted/20 to-transparent border-border/30",
  };
  return (
    <Card className={`glass-card border bg-gradient-to-br ${colorMap[color] ?? colorMap.muted}`}>
      <CardContent className="p-5">
        <div className="flex items-center justify-between mb-3">
          <p className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground">{label}</p>
          {icon}
        </div>
        <p className="text-2xl font-black font-mono">{value}</p>
      </CardContent>
    </Card>
  );
}
