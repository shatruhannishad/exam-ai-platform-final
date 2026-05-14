import { useGetLeaderboard, useGetExamCategories } from "@workspace/api-client-react";
import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Trophy, Flame, Target, Crown } from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "wouter";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.05 }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0 }
};

function LeaderboardRowSkeleton() {
  return (
    <div className="grid grid-cols-[60px_1fr_100px_100px_100px] gap-4 p-4 items-center">
      <Skeleton className="h-8 w-8 rounded-full mx-auto" />
      <div className="flex items-center gap-4">
        <Skeleton className="h-12 w-12 rounded-full shrink-0" />
        <div className="space-y-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-3 w-16" />
        </div>
      </div>
      <Skeleton className="h-5 w-16 mx-auto" />
      <Skeleton className="h-5 w-14 mx-auto hidden sm:block" />
      <Skeleton className="h-5 w-10 mx-auto hidden md:block" />
    </div>
  );
}

function EmptyLeaderboard({ isFiltered }: { isFiltered: boolean }) {
  return (
    <div className="p-16 text-center">
      <div className="mx-auto h-16 w-16 rounded-2xl bg-muted/50 flex items-center justify-center mb-5">
        <Trophy className="h-8 w-8 text-muted-foreground/40" />
      </div>
      <h3 className="text-lg font-semibold text-foreground mb-1">
        {isFiltered ? "No rankings in this category yet" : "No rankings yet"}
      </h3>
      <p className="text-sm text-muted-foreground max-w-xs mx-auto">
        {isFiltered
          ? "Be the first to complete a mock test in this category and claim the top spot."
          : "Complete your first mock test to appear on the global leaderboard."}
      </p>
      <Link href="/mock-tests">
        <Button variant="outline" className="mt-6">
          Take a Mock Test
        </Button>
      </Link>
    </div>
  );
}

export default function Leaderboard() {
  const [category, setCategory] = useState<string>("global");
  const { data: categories } = useGetExamCategories();

  const queryParams = category === "global" ? { limit: 50 } : { examCategory: category, limit: 50 };
  const { data: leaderboard, isLoading } = useGetLeaderboard(queryParams);

  return (
    <div className="container max-w-screen-xl py-12 space-y-8">
      <div className="text-center max-w-2xl mx-auto space-y-4">
        <h1 className="text-4xl font-extrabold tracking-tight flex items-center justify-center gap-3">
          <Trophy className="h-10 w-10 text-amber-500" /> Hall of Fame
        </h1>
        <p className="text-lg text-muted-foreground">
          Top performers across all categories. Consistency and accuracy are rewarded.
        </p>
      </div>

      <Tabs defaultValue="global" onValueChange={setCategory} className="w-full" data-testid="tabs-leaderboard">
        <div className="flex justify-center mb-8 overflow-x-auto pb-2">
          <TabsList className="h-12 bg-card/50 backdrop-blur-sm border border-border/50 p-1">
            <TabsTrigger value="global" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground font-semibold px-6">
              Global
            </TabsTrigger>
            {categories?.map(cat => (
              <TabsTrigger
                key={cat.id}
                value={cat.slug}
                className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground font-semibold px-6"
              >
                {cat.name}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        <TabsContent value={category} className="mt-0">
          <div className="rounded-xl border border-border/50 bg-card/40 backdrop-blur-md overflow-hidden shadow-2xl glass-card">
            <div className="grid grid-cols-[60px_1fr_100px_100px_100px] gap-4 p-4 text-xs font-bold text-muted-foreground uppercase tracking-widest border-b border-border/50 bg-muted/30">
              <div className="text-center">Rank</div>
              <div>Aspirant</div>
              <div className="text-center">XP</div>
              <div className="text-center hidden sm:block">Accuracy</div>
              <div className="text-center hidden md:block">Streak</div>
            </div>

            <div className="divide-y divide-border/30">
              {isLoading ? (
                Array.from({ length: 10 }).map((_, i) => (
                  <LeaderboardRowSkeleton key={i} data-testid={`skeleton-leaderboard-row-${i}`} />
                ))
              ) : leaderboard?.length ? (
                <motion.div variants={containerVariants} initial="hidden" animate="visible">
                  {leaderboard.map((entry, idx) => (
                    <motion.div
                      variants={itemVariants}
                      key={entry.userId}
                      className={`grid grid-cols-[60px_1fr_100px_100px_100px] gap-4 p-4 items-center transition-colors hover:bg-muted/20 ${idx === 0 ? 'bg-amber-500/5' : idx === 1 ? 'bg-slate-400/5' : idx === 2 ? 'bg-amber-700/5' : ''}`}
                      data-testid={`row-leaderboard-${entry.userId}`}
                    >
                      <div className="text-center font-black text-xl">
                        {idx === 0 ? <span className="text-amber-500 drop-shadow-sm">1</span> :
                         idx === 1 ? <span className="text-slate-400 drop-shadow-sm">2</span> :
                         idx === 2 ? <span className="text-amber-700 drop-shadow-sm">3</span> :
                         <span className="text-muted-foreground text-base">{entry.rank}</span>}
                      </div>

                      <div className="flex items-center gap-4">
                        <Avatar className={`h-12 w-12 border-2 shadow-sm ${idx === 0 ? 'border-amber-500' : idx === 1 ? 'border-slate-400' : idx === 2 ? 'border-amber-700' : 'border-border/50'}`}>
                          <AvatarImage src={entry.photoURL || ''} />
                          <AvatarFallback className="font-bold bg-muted text-foreground">{entry.displayName?.charAt(0).toUpperCase() || 'U'}</AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="font-bold text-base flex items-center gap-2">
                            {entry.displayName}
                            {entry.isPremium && <Crown className="h-4 w-4 text-amber-500 fill-amber-500" />}
                          </div>
                          <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{entry.testsAttempted} tests</div>
                        </div>
                      </div>

                      <div className="text-center font-bold text-primary text-lg font-mono">
                        {entry.xp.toLocaleString()}
                      </div>

                      <div className="text-center hidden sm:flex justify-center items-center gap-1.5 font-bold">
                        <Target className="h-4 w-4 text-blue-500" />
                        {Number(entry.accuracy).toFixed(1)}%
                      </div>

                      <div className="text-center hidden md:flex justify-center items-center gap-1.5 font-bold">
                        <Flame className={`h-4 w-4 ${entry.streak && entry.streak >= 3 ? 'text-orange-500 fill-orange-500/20' : 'text-muted-foreground'}`} />
                        {entry.streak || 0}
                      </div>
                    </motion.div>
                  ))}
                </motion.div>
              ) : (
                <EmptyLeaderboard isFiltered={category !== "global"} />
              )}
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
