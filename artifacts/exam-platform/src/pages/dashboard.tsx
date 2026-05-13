import { useAuth } from "@/lib/auth-context";
import { useGetUserDashboardStats } from "@workspace/api-client-react";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Trophy, Target, Flame, BrainCircuit, Activity, Clock } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Link } from "wouter";

export default function Dashboard() {
  const { user } = useAuth();
  
  // Use user?.uid in a real app, 'demo-user' is placeholder since we don't have a real backend connected to Firebase
  const { data: stats, isLoading } = useGetUserDashboardStats(user?.uid || 'demo-user', {
    query: { enabled: !!user, queryKey: ['getUserDashboardStats', user?.uid || 'demo-user'] }
  });

  if (isLoading || !stats) {
    return (
      <div className="container max-w-screen-2xl py-8 space-y-6">
        <Skeleton className="h-10 w-[200px]" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {Array.from({length: 4}).map((_, i) => <Skeleton key={i} className="h-[120px] rounded-xl" />)}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Skeleton className="h-[400px] md:col-span-2 rounded-xl" />
          <Skeleton className="h-[400px] rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="container max-w-screen-2xl py-8 space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Welcome back, {user?.displayName || 'Aspirant'}</h1>
          <p className="text-muted-foreground">Here's your preparation overview.</p>
        </div>
        {user?.isPremium && (
          <Badge variant="outline" className="bg-amber-500/10 text-amber-500 border-amber-500/20 px-3 py-1">
            Premium Member
          </Badge>
        )}
      </div>

      {/* Top Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard 
          title="Total XP" 
          value={stats.xp.toLocaleString()} 
          icon={<Trophy className="h-5 w-5 text-amber-500" />}
          trend="Top 15% globally"
        />
        <StatCard 
          title="Global Rank" 
          value={`#${stats.rank}`} 
          icon={<Activity className="h-5 w-5 text-blue-500" />}
        />
        <StatCard 
          title="Accuracy" 
          value={`${stats.accuracy}%`} 
          icon={<Target className="h-5 w-5 text-emerald-500" />}
          trend="+2% this week"
        />
        <StatCard 
          title="Current Streak" 
          value={`${stats.streak} Days`} 
          icon={<Flame className="h-5 w-5 text-orange-500" />}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Charts and Activity */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Weekly Activity</CardTitle>
              <CardDescription>Mock tests attempted over the last 7 days</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.weeklyActivity}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{fill: 'hsl(var(--muted-foreground))'}} />
                    <YAxis axisLine={false} tickLine={false} tick={{fill: 'hsl(var(--muted-foreground))'}} />
                    <Tooltip 
                      cursor={{fill: 'hsl(var(--muted)/0.5)'}}
                      contentStyle={{backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px'}}
                    />
                    <Bar dataKey="testsAttempted" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent Results</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {stats.recentResults.length > 0 ? (
                  stats.recentResults.slice(0, 3).map(result => (
                    <div key={result.id} className="flex items-center justify-between p-4 rounded-lg border border-border/50 bg-muted/20">
                      <div>
                        <Link href={`/results/${result.id}`} className="font-medium hover:text-primary transition-colors">
                          {result.mockTestTitle || 'Mock Test'}
                        </Link>
                        <div className="text-sm text-muted-foreground flex items-center gap-2 mt-1">
                          <Clock className="h-3 w-3" /> {new Date(result.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-lg">{result.score} / {result.totalQuestions}</div>
                        <div className={`text-xs font-medium ${result.accuracy >= 70 ? 'text-emerald-500' : result.accuracy >= 50 ? 'text-amber-500' : 'text-destructive'}`}>
                          {result.accuracy}% Accuracy
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-muted-foreground text-sm text-center py-4">No recent test results.</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: AI Insights & Readiness */}
        <div className="space-y-6">
          <Card className="border-primary/20 bg-primary/5">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-primary">
                <BrainCircuit className="h-5 w-5" /> AI Insights
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <div className="flex justify-between text-sm font-medium mb-2">
                  <span>Exam Readiness</span>
                  <span>{stats.examReadiness}%</span>
                </div>
                <Progress value={stats.examReadiness} className="h-2 bg-primary/20" />
              </div>

              {stats.weakAreas && stats.weakAreas.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold mb-3 text-muted-foreground uppercase tracking-wider">Focus Areas</h4>
                  <div className="flex flex-wrap gap-2">
                    {stats.weakAreas.map((area, i) => (
                      <Badge key={i} variant="destructive" className="bg-destructive/10 text-destructive border-destructive/20">{area}</Badge>
                    ))}
                  </div>
                </div>
              )}

              {stats.aiRecommendations && stats.aiRecommendations.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold mb-3 text-muted-foreground uppercase tracking-wider">Recommendations</h4>
                  <ul className="space-y-3">
                    {stats.aiRecommendations.map((rec, i) => (
                      <li key={i} className="text-sm flex items-start gap-2">
                        <div className="h-1.5 w-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
                        <span className="leading-snug">{rec}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Subject Performance</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-5">
                {stats.subjectPerformance.map(subject => (
                  <div key={subject.subject}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="font-medium">{subject.subject}</span>
                      <span className="text-muted-foreground">{subject.accuracy}%</span>
                    </div>
                    <Progress value={subject.accuracy} className="h-1.5" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon, trend }: { title: string, value: string, icon: React.ReactNode, trend?: string }) {
  return (
    <Card className="hover-elevate">
      <CardContent className="p-6">
        <div className="flex items-center justify-between space-y-0 pb-2">
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          <div className="h-8 w-8 rounded-md bg-muted/50 flex items-center justify-center">
            {icon}
          </div>
        </div>
        <div>
          <div className="text-2xl font-bold tracking-tight">{value}</div>
          {trend && <p className="text-xs text-muted-foreground mt-1">{trend}</p>}
        </div>
      </CardContent>
    </Card>
  );
}