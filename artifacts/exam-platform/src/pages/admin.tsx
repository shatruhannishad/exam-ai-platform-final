import { useGetPlatformStats, useGetExamCategories } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, FileText, HelpCircle, TrendingUp, ShieldAlert, Activity, Command, Tag } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";
import AdminShell from "@/components/AdminShell";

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

export default function AdminOverview() {
  const { data: stats, isLoading } = useGetPlatformStats();
  const { data: categories } = useGetExamCategories();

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

      <motion.div variants={containerVariants} initial="hidden" animate="visible" className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <motion.div variants={itemVariants} className="lg:col-span-2">
          <Card className="glass-card border-border/50 shadow-md h-full">
            <CardHeader className="bg-muted/5 border-b border-border/30">
              <CardTitle className="text-xs font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2"><Command className="h-4 w-4" /> Control Modules</CardTitle>
            </CardHeader>
            <CardContent className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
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

        <motion.div variants={itemVariants}>
          <Card className="glass-card border-border/50 shadow-md h-full">
            <CardHeader className="bg-muted/5 border-b border-border/30">
              <CardTitle className="text-xs font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2"><Activity className="h-4 w-4" /> Active Sectors</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-border/30">
                {categories?.map(cat => (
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
