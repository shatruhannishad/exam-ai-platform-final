import { useGetPlatformStats, useGetExamCategories, useGetLeaderboard, useGetPremiumPlans } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { ArrowRight, Trophy, BookOpen, Target, CheckCircle2, Shield, Activity, Crown } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.05 }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0 }
};

export default function Home() {
  const { data: stats, isLoading: statsLoading } = useGetPlatformStats();
  const { data: categories, isLoading: categoriesLoading } = useGetExamCategories();
  const { data: leaderboard, isLoading: leaderboardLoading } = useGetLeaderboard({ limit: 5 });
  const { data: plans, isLoading: plansLoading } = useGetPremiumPlans();

  return (
    <div className="flex flex-col w-full">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-24 pb-32">
        <div className="absolute inset-0 bg-grid-white/5 bg-[size:32px_32px] [mask-image:linear-gradient(to_bottom,white,transparent)] pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-tr from-primary/10 via-transparent to-transparent pointer-events-none opacity-50" />
        <div className="container relative max-w-screen-2xl text-center">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="mx-auto max-w-[800px] space-y-8"
          >
            <Badge variant="outline" className="px-3 py-1 text-sm border-primary/20 bg-primary/10 text-primary uppercase tracking-widest font-semibold" data-testid="badge-hero">
              Precision Exam Cockpit
            </Badge>
            <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight">
              Execute with <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-blue-400">precision.</span>
            </h1>
            <p className="text-xl text-muted-foreground leading-relaxed">
              The high-stakes study companion for serious Indian exam aspirants. Stop guessing. Start executing.
            </p>
            <div className="flex items-center justify-center gap-4 pt-4">
              <Link href="/register">
                <Button size="lg" className="h-12 px-8 text-base font-semibold shadow-lg shadow-primary/25" data-testid="btn-start-learning">
                  Start Learning Now <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
              <Link href="/exams">
                <Button size="lg" variant="outline" className="h-12 px-8 text-base font-semibold" data-testid="btn-browse-exams">
                  Browse Exams
                </Button>
              </Link>
            </div>
          </motion.div>

          {/* Stats Preview */}
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="mt-20 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto"
          >
            {statsLoading ? (
              Array.from({length: 4}).map((_, i) => (
                <Skeleton key={i} className="h-24 w-full rounded-xl" data-testid={`skeleton-stat-${i}`} />
              ))
            ) : stats ? (
              <>
                <StatCard icon={<Activity className="h-5 w-5 text-blue-500" />} value={stats.totalUsers.toLocaleString()} label="Active Aspirants" />
                <StatCard icon={<Target className="h-5 w-5 text-red-500" />} value={stats.totalTests.toLocaleString()} label="Mock Tests" />
                <StatCard icon={<BookOpen className="h-5 w-5 text-emerald-500" />} value={stats.totalQuestions.toLocaleString()} label="Questions" />
                <StatCard icon={<Shield className="h-5 w-5 text-purple-500" />} value={`${stats.successRate || 94}%`} label="Success Rate" />
              </>
            ) : null}
          </motion.div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="py-24 bg-muted/30 border-y border-border/40">
        <div className="container max-w-screen-2xl">
          <div className="flex justify-between items-end mb-12">
            <div>
              <h2 className="text-3xl font-bold tracking-tight mb-2">Exam Categories</h2>
              <p className="text-muted-foreground text-lg">Targeted preparation material for India's toughest competitive exams.</p>
            </div>
            <Link href="/exams">
              <Button variant="ghost" className="hidden sm:flex" data-testid="btn-view-all-categories">View All <ArrowRight className="ml-2 h-4 w-4" /></Button>
            </Link>
          </div>
          
          <motion.div 
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-100px" }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
          >
            {categoriesLoading ? (
              Array.from({length: 8}).map((_, i) => (
                <Skeleton key={i} className="h-40 w-full rounded-xl" data-testid={`skeleton-category-${i}`} />
              ))
            ) : categories?.slice(0, 8).map((cat, i) => (
              <motion.div key={cat.id} variants={itemVariants}>
                <Link href={`/mock-tests?category=${cat.slug}`}>
                  <Card className="group hover:shadow-lg transition-all duration-200 hover:-translate-y-0.5 cursor-pointer border-border/50 bg-card/50 backdrop-blur-md hover:border-primary/50" data-testid={`card-category-${cat.slug}`}>
                    <CardHeader className="p-6">
                      <div className="flex items-center gap-4">
                        <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center text-primary text-xl font-bold shrink-0">
                          {cat.icon || cat.name.charAt(0)}
                        </div>
                        <div>
                          <CardTitle className="text-lg line-clamp-1">{cat.name}</CardTitle>
                          <CardDescription className="mt-1 flex gap-2 text-xs font-medium">
                            <span>{cat.testsCount} Tests</span>
                            <span className="text-border">•</span>
                            <span>{cat.questionsCount} Qs</span>
                          </CardDescription>
                        </div>
                      </div>
                    </CardHeader>
                  </Card>
                </Link>
              </motion.div>
            ))}
          </motion.div>
          <div className="mt-8 text-center sm:hidden">
            <Link href="/exams">
              <Button variant="outline" className="w-full" data-testid="btn-view-all-categories-mobile">View All Categories</Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Leaderboard Preview */}
      <section className="py-24">
        <div className="container max-w-4xl">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold tracking-tight mb-2 flex items-center justify-center gap-2">
              <Trophy className="h-8 w-8 text-amber-500" /> Global Leaderboard
            </h2>
            <p className="text-muted-foreground text-lg">Top performers executing with maximum precision.</p>
          </div>

          <Card className="border-border/50 bg-card/50 backdrop-blur shadow-xl overflow-hidden">
            <div className="divide-y divide-border/30">
              {leaderboardLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="p-4"><Skeleton className="h-12 w-full" data-testid={`skeleton-leaderboard-${i}`} /></div>
                ))
              ) : leaderboard?.length ? (
                leaderboard.map((entry, idx) => (
                  <div 
                    key={entry.userId} 
                    className={`flex items-center justify-between p-4 transition-colors hover:bg-muted/10 ${idx === 0 ? 'bg-amber-500/5' : ''}`}
                    data-testid={`row-leaderboard-${entry.userId}`}
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-8 text-center font-bold text-lg">
                        {idx === 0 ? <span className="text-amber-500">1</span> : 
                         idx === 1 ? <span className="text-slate-400">2</span> : 
                         idx === 2 ? <span className="text-amber-700">3</span> : 
                         <span className="text-muted-foreground">{entry.rank}</span>}
                      </div>
                      <Avatar className={`h-10 w-10 border-2 ${idx === 0 ? 'border-amber-500' : 'border-transparent'}`}>
                        <AvatarFallback>{entry.displayName?.charAt(0) || 'U'}</AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="font-semibold flex items-center gap-2">
                          {entry.displayName}
                          {entry.isPremium && <Crown className="h-3 w-3 text-amber-500" />}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-primary">{entry.xp.toLocaleString()} XP</div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-12 text-center text-muted-foreground">No data available.</div>
              )}
            </div>
            <div className="p-4 bg-muted/20 border-t border-border/30 text-center">
              <Link href="/leaderboard">
                <Button variant="ghost" className="w-full text-sm font-semibold" data-testid="btn-view-full-leaderboard">View Full Rankings <ArrowRight className="ml-2 h-4 w-4" /></Button>
              </Link>
            </div>
          </Card>
        </div>
      </section>

      {/* Pricing Preview */}
      <section className="py-24 bg-muted/30 border-t border-border/40">
        <div className="container max-w-screen-2xl">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold tracking-tight mb-4">Unlock Premium Arsenal</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto text-lg">Get access to comprehensive mock tests, detailed analytics, and AI-driven insights.</p>
          </div>
          
          <motion.div 
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-100px" }}
            className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto"
          >
            {plansLoading ? (
              Array.from({length: 3}).map((_, i) => (
                <Skeleton key={i} className="h-[400px] w-full rounded-xl" data-testid={`skeleton-plan-${i}`} />
              ))
            ) : plans?.slice(0, 3).map((plan) => (
              <motion.div key={plan.id} variants={itemVariants}>
                <Card className={`group hover:shadow-lg transition-all duration-200 hover:-translate-y-0.5 relative h-full flex flex-col glass-card ${plan.isPopular ? 'border-primary shadow-lg shadow-primary/10' : 'border-border/50'}`} data-testid={`card-plan-${plan.id}`}>
                  {plan.isPopular && (
                    <div className="absolute -top-3 left-0 right-0 flex justify-center">
                      <Badge className="bg-primary text-primary-foreground font-semibold px-3 py-1 shadow-sm uppercase tracking-wider text-[10px]">Most Popular</Badge>
                    </div>
                  )}
                  <CardHeader>
                    <CardTitle className="text-xl">{plan.name}</CardTitle>
                    <CardDescription>{plan.description}</CardDescription>
                  </CardHeader>
                  <CardContent className="flex-1">
                    <div className="mb-6">
                      <span className="text-4xl font-bold">₹{plan.price}</span>
                      {plan.originalPrice && (
                        <span className="text-muted-foreground line-through ml-2">₹{plan.originalPrice}</span>
                      )}
                      <span className="text-sm text-muted-foreground block mt-1 uppercase tracking-wider font-semibold text-[10px]">for {plan.duration} days</span>
                    </div>
                    <ul className="space-y-3">
                      {plan.features.map((feature, j) => (
                        <li key={j} className="flex items-start text-sm font-medium text-muted-foreground">
                          <CheckCircle2 className="h-4 w-4 text-primary mr-2 mt-0.5 shrink-0" />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                  <CardFooter>
                    <Link href="/pricing" className="w-full">
                      <Button className="w-full font-bold" variant={plan.isPopular ? "default" : "secondary"}>
                        Choose Plan
                      </Button>
                    </Link>
                  </CardFooter>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-32 relative overflow-hidden">
        <div className="absolute inset-0 bg-primary/5 pointer-events-none" />
        <div className="container max-w-3xl text-center relative">
          <h2 className="text-4xl font-bold tracking-tight mb-6">Ready to execute?</h2>
          <p className="text-xl text-muted-foreground mb-10">Join thousands of serious aspirants achieving their goals with ExamAI.</p>
          <Link href="/register">
            <Button size="lg" className="h-14 px-10 text-lg font-bold shadow-xl shadow-primary/20" data-testid="btn-final-cta">
              Create Free Account <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}

function StatCard({ icon, value, label }: { icon: React.ReactNode, value: string, label: string }) {
  return (
    <Card className="border-border/50 bg-card/50 backdrop-blur-sm text-center shadow-sm">
      <CardContent className="pt-6 pb-6">
        <div className="mx-auto w-10 h-10 rounded-lg bg-muted flex items-center justify-center mb-4">
          {icon}
        </div>
        <div className="text-2xl font-bold tracking-tight mb-1">{value}</div>
        <div className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">{label}</div>
      </CardContent>
    </Card>
  );
}
