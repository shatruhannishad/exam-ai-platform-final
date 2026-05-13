import { useGetLeaderboard, useGetExamCategories } from "@workspace/api-client-react";
import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Trophy, Flame, Target } from "lucide-react";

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

      <Tabs defaultValue="global" onValueChange={setCategory} className="w-full">
        <div className="flex justify-center mb-8 overflow-x-auto pb-2">
          <TabsList className="h-12 bg-card border border-border/50">
            <TabsTrigger value="global" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              Global
            </TabsTrigger>
            {categories?.map(cat => (
              <TabsTrigger 
                key={cat.id} 
                value={cat.slug}
                className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
              >
                {cat.name}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        <TabsContent value={category} className="mt-0">
          <div className="rounded-xl border border-border/50 bg-card/50 overflow-hidden shadow-lg shadow-black/5">
            <div className="grid grid-cols-[80px_1fr_100px_100px_100px] gap-4 p-4 text-sm font-semibold text-muted-foreground uppercase tracking-wider border-b border-border/50 bg-muted/20">
              <div className="text-center">Rank</div>
              <div>Student</div>
              <div className="text-center">XP</div>
              <div className="text-center hidden sm:block">Accuracy</div>
              <div className="text-center hidden md:block">Streak</div>
            </div>

            <div className="divide-y divide-border/30">
              {isLoading ? (
                Array.from({ length: 10 }).map((_, i) => (
                  <div key={i} className="p-4"><Skeleton className="h-12 w-full" /></div>
                ))
              ) : leaderboard?.length ? (
                leaderboard.map((entry, idx) => (
                  <div 
                    key={entry.userId} 
                    className={`grid grid-cols-[80px_1fr_100px_100px_100px] gap-4 p-4 items-center transition-colors hover:bg-muted/10 ${idx < 3 ? 'bg-primary/5' : ''}`}
                  >
                    <div className="text-center font-bold text-lg">
                      {idx === 0 ? <span className="text-amber-500">1</span> : 
                       idx === 1 ? <span className="text-slate-400">2</span> : 
                       idx === 2 ? <span className="text-amber-700">3</span> : 
                       <span className="text-muted-foreground">{entry.rank}</span>}
                    </div>
                    
                    <div className="flex items-center gap-3">
                      <Avatar className={`h-10 w-10 border-2 ${idx === 0 ? 'border-amber-500' : idx === 1 ? 'border-slate-400' : idx === 2 ? 'border-amber-700' : 'border-transparent'}`}>
                        <AvatarImage src={entry.photoURL || ''} />
                        <AvatarFallback>{entry.displayName?.charAt(0) || 'U'}</AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="font-semibold flex items-center gap-2">
                          {entry.displayName}
                          {entry.isPremium && <Badge variant="outline" className="h-5 px-1 bg-amber-500/10 text-amber-500 border-amber-500/20 text-[10px] uppercase">PRO</Badge>}
                        </div>
                        <div className="text-xs text-muted-foreground">{entry.testsAttempted} tests taken</div>
                      </div>
                    </div>

                    <div className="text-center font-bold text-primary">
                      {entry.xp.toLocaleString()}
                    </div>

                    <div className="text-center hidden sm:flex justify-center items-center gap-1 font-medium">
                      <Target className="h-3.5 w-3.5 text-blue-500" />
                      {entry.accuracy}%
                    </div>

                    <div className="text-center hidden md:flex justify-center items-center gap-1 font-medium">
                      <Flame className={`h-3.5 w-3.5 ${entry.streak && entry.streak >= 3 ? 'text-orange-500' : 'text-muted-foreground'}`} />
                      {entry.streak || 0}
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-12 text-center text-muted-foreground">
                  No leaderboard data available for this category yet.
                </div>
              )}
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}