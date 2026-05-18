import { useAuth } from "@/lib/auth-context";
import { PageMeta } from "@/components/PageMeta";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Settings, Award, Trophy, Star, Shield, Target, Activity, Flame, LogOut } from "lucide-react";
import { useGetUserDashboardStats, getGetUserDashboardStatsQueryKey } from "@workspace/api-client-react";
import { motion } from "framer-motion";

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

export default function Profile() {
  const { user, logout } = useAuth();
  const { data: stats, isLoading } = useGetUserDashboardStats(user?.uid || 'demo-user', {
    query: { enabled: !!user, queryKey: getGetUserDashboardStatsQueryKey(user?.uid || 'demo-user') }
  });

  if (isLoading || !stats) {
    return (
      <div className="container max-w-screen-xl py-12 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <Skeleton className="h-[500px] md:col-span-1 rounded-xl glass-card" />
          <div className="md:col-span-2 space-y-6">
            <Skeleton className="h-[300px] rounded-xl glass-card" />
            <Skeleton className="h-[200px] rounded-xl glass-card" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container max-w-screen-xl py-12 space-y-8">
      <PageMeta
        title="My Profile"
        description="Manage your ExamAI profile, track your exam preparation journey, and update your account settings."
        noindex={true}
      />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        
        {/* Profile Info */}
        <motion.div variants={containerVariants} initial="hidden" animate="visible" className="md:col-span-1">
          <motion.div variants={itemVariants} className="h-full">
            <Card className="border-border/50 glass-card shadow-xl h-full relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-b from-primary/10 to-transparent h-32 pointer-events-none" />
              <CardContent className="pt-12 flex flex-col items-center text-center space-y-5 relative z-10">
                <div className="relative">
                  <Avatar className="h-32 w-32 border-4 border-background shadow-2xl">
                    <AvatarImage src={user?.photoURL || ''} alt={user?.displayName || 'User'} />
                    <AvatarFallback className="text-5xl font-black bg-muted text-foreground">{user?.email?.charAt(0).toUpperCase() || 'U'}</AvatarFallback>
                  </Avatar>
                  {user?.isPremium && (
                    <div className="absolute -bottom-2 -right-2 bg-amber-500 text-white p-2 rounded-full border-4 border-background shadow-sm" data-testid="icon-premium-star">
                      <Star className="h-5 w-5 fill-current" />
                    </div>
                  )}
                </div>
                
                <div className="space-y-1">
                  <h2 className="text-2xl font-black tracking-tight uppercase" data-testid="text-profile-name">{user?.displayName || 'Operative'}</h2>
                  <p className="text-sm font-medium text-muted-foreground" data-testid="text-profile-email">{user?.email}</p>
                </div>

                <div className="flex gap-2 justify-center w-full pt-2">
                  <Badge variant="secondary" className="uppercase tracking-widest text-[10px] font-bold" data-testid="badge-role">{user?.role}</Badge>
                  {user?.isPremium ? (
                    <Badge className="bg-amber-500 hover:bg-amber-600 uppercase tracking-widest text-[10px] font-bold shadow-sm" data-testid="badge-premium-status">Pro Active</Badge>
                  ) : (
                    <Badge variant="outline" className="uppercase tracking-widest text-[10px] font-bold border-border/50" data-testid="badge-free-status">Standard Tier</Badge>
                  )}
                </div>

                <div className="w-full grid grid-cols-2 gap-4 pt-8 border-t border-border/40">
                  <div className="text-center bg-muted/20 p-3 rounded-lg border border-border/30">
                    <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold mb-1">Global Rank</p>
                    <p className="text-2xl font-black text-primary font-mono" data-testid="text-stat-rank">#{stats.rank || '-'}</p>
                  </div>
                  <div className="text-center bg-muted/20 p-3 rounded-lg border border-border/30">
                    <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold mb-1">Total XP</p>
                    <p className="text-2xl font-black text-amber-500 font-mono" data-testid="text-stat-xp">{stats.xp?.toLocaleString() || 0}</p>
                  </div>
                </div>

                <div className="w-full pt-6 space-y-3">
                  <Button variant="outline" className="w-full font-bold uppercase tracking-wider text-xs h-12 border-border/50" data-testid="btn-edit-profile"><Settings className="mr-2 h-4 w-4" /> Edit Parameters</Button>
                  <Button variant="ghost" className="w-full font-bold uppercase tracking-wider text-xs h-12 text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={logout} data-testid="btn-logout"><LogOut className="mr-2 h-4 w-4" /> Terminate Session</Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </motion.div>

        {/* Achievements & Badges */}
        <div className="md:col-span-2 space-y-6">
          <motion.div variants={containerVariants} initial="hidden" animate="visible" className="space-y-6">
            <motion.div variants={itemVariants}>
              <Card className="glass-card border-border/50 shadow-md overflow-hidden">
                <CardHeader className="bg-muted/5 border-b border-border/30">
                  <CardTitle className="flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-muted-foreground"><Activity className="h-4 w-4 text-primary" /> Tactical Overview</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-border/30">
                    <div className="p-6 text-center hover:bg-muted/10 transition-colors">
                      <div className="mx-auto w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center mb-3">
                        <Target className="h-5 w-5 text-blue-500" />
                      </div>
                      <p className="text-3xl font-black font-mono mb-1 text-foreground" data-testid="text-stat-accuracy">{stats.accuracy}%</p>
                      <p className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground">Hit Rate</p>
                    </div>
                    <div className="p-6 text-center hover:bg-muted/10 transition-colors">
                      <div className="mx-auto w-10 h-10 rounded-full bg-orange-500/10 flex items-center justify-center mb-3">
                        <Flame className="h-5 w-5 text-orange-500" />
                      </div>
                      <p className="text-3xl font-black font-mono mb-1 text-foreground" data-testid="text-stat-streak">{stats.streak}</p>
                      <p className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground">Day Streak</p>
                    </div>
                    <div className="p-6 text-center hover:bg-muted/10 transition-colors">
                      <div className="mx-auto w-10 h-10 rounded-full bg-emerald-500/10 flex items-center justify-center mb-3">
                        <Award className="h-5 w-5 text-emerald-500" />
                      </div>
                      <p className="text-3xl font-black font-mono mb-1 text-foreground" data-testid="text-stat-tests">{stats.testsAttempted}</p>
                      <p className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground">Operations</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div variants={itemVariants}>
              <Card className="glass-card border-border/50 shadow-md relative overflow-hidden">
                <div className="absolute top-0 right-0 p-6 opacity-5 pointer-events-none">
                  <Trophy className="h-32 w-32" />
                </div>
                <CardHeader className="bg-muted/5 border-b border-border/30 relative z-10">
                  <CardTitle className="flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-muted-foreground"><Trophy className="h-4 w-4 text-amber-500" /> Service Medals</CardTitle>
                </CardHeader>
                <CardContent className="p-6 relative z-10">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div className="flex flex-col items-center p-5 border border-border/50 rounded-xl bg-card hover:bg-muted/10 transition-colors hover:border-primary/30 text-center shadow-sm group">
                      <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                        <Trophy className="h-7 w-7 text-primary" />
                      </div>
                      <h4 className="font-bold text-sm tracking-tight">First Blood</h4>
                      <p className="text-[10px] text-muted-foreground mt-2 font-medium uppercase tracking-wider">Initiation complete</p>
                    </div>
                    
                    <div className="flex flex-col items-center p-5 border border-border/50 rounded-xl bg-card hover:bg-muted/10 transition-colors hover:border-orange-500/30 text-center shadow-sm group">
                      <div className="h-14 w-14 rounded-2xl bg-orange-500/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                        <Shield className="h-7 w-7 text-orange-500" />
                      </div>
                      <h4 className="font-bold text-sm tracking-tight">Unbroken</h4>
                      <p className="text-[10px] text-muted-foreground mt-2 font-medium uppercase tracking-wider">7-day active</p>
                    </div>

                    <div className="flex flex-col items-center p-5 border border-border/50 rounded-xl bg-card hover:bg-muted/10 transition-colors hover:border-emerald-500/30 text-center shadow-sm group">
                      <div className="h-14 w-14 rounded-2xl bg-emerald-500/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                        <Target className="h-7 w-7 text-emerald-500" />
                      </div>
                      <h4 className="font-bold text-sm tracking-tight">Sharpshooter</h4>
                      <p className="text-[10px] text-muted-foreground mt-2 font-medium uppercase tracking-wider">90%+ Hit rate</p>
                    </div>

                    <div className="flex flex-col items-center p-5 border border-border/50 rounded-xl bg-muted/20 text-center opacity-60 grayscale hover:grayscale-0 transition-all cursor-not-allowed">
                      <div className="h-14 w-14 rounded-2xl bg-muted flex items-center justify-center mb-4">
                        <Award className="h-7 w-7 text-muted-foreground" />
                      </div>
                      <h4 className="font-bold text-sm tracking-tight">Veteran</h4>
                      <p className="text-[10px] text-muted-foreground mt-2 font-medium uppercase tracking-wider">100 Operations</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
