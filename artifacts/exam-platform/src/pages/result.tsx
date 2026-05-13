import { useParams, Link } from "wouter";
import { useAuth } from "@/lib/auth-context";
import { useListUserResults } from "@workspace/api-client-react";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { Trophy, Clock, Target, ArrowLeft, BrainCircuit, CheckCircle2, XCircle, MinusCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function Result() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  
  const { data: results, isLoading } = useListUserResults(user?.uid || 'demo-user', undefined, {
    query: { enabled: !!user, queryKey: ['listUserResults', user?.uid || 'demo-user'] }
  });

  const result = results?.find(r => r.id === id);

  if (isLoading || !result) {
    return (
      <div className="container max-w-screen-xl py-12 space-y-6">
        <Skeleton className="h-10 w-[200px]" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Skeleton className="h-[400px] md:col-span-1 rounded-xl" />
          <Skeleton className="h-[400px] md:col-span-2 rounded-xl" />
        </div>
      </div>
    );
  }

  const pieData = [
    { name: 'Correct', value: result.correct, color: 'hsl(var(--chart-2))' },
    { name: 'Wrong', value: result.wrong, color: 'hsl(var(--chart-1))' },
    { name: 'Skipped', value: result.skipped, color: 'hsl(var(--muted-foreground))' },
  ];

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}m ${s}s`;
  };

  return (
    <div className="container max-w-screen-xl py-8 space-y-8">
      <div>
        <Link href="/dashboard" className="text-muted-foreground hover:text-foreground flex items-center gap-1 text-sm font-medium mb-4 w-fit transition-colors">
          <ArrowLeft className="h-4 w-4" /> Back to Dashboard
        </Link>
        <h1 className="text-3xl font-bold tracking-tight">Test Result</h1>
        <p className="text-muted-foreground mt-1">{result.mockTestTitle}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Score Overview */}
        <Card className="flex flex-col border-primary/20 bg-primary/5">
          <CardHeader className="text-center pb-2">
            <CardTitle className="text-primary">Total Score</CardTitle>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col items-center justify-center space-y-6">
            <div className="relative">
              <svg viewBox="0 0 100 100" className="w-48 h-48 drop-shadow-md">
                <circle cx="50" cy="50" r="45" fill="none" stroke="hsl(var(--primary)/0.2)" strokeWidth="10" />
                <circle 
                  cx="50" cy="50" r="45" fill="none" 
                  stroke="hsl(var(--primary))" 
                  strokeWidth="10" 
                  strokeDasharray={`${(result.score / result.totalQuestions) * 283} 283`}
                  strokeLinecap="round"
                  transform="rotate(-90 50 50)"
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center flex-col">
                <span className="text-4xl font-extrabold text-foreground">{result.score}</span>
                <span className="text-sm font-medium text-muted-foreground border-t border-border mt-1 pt-1 px-4">out of {result.totalQuestions}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 w-full pt-4">
              <div className="bg-card rounded-lg p-3 text-center border border-border/50">
                <div className="text-sm text-muted-foreground flex items-center justify-center gap-1 mb-1"><Target className="h-4 w-4 text-blue-500"/> Accuracy</div>
                <div className="text-xl font-bold">{result.accuracy}%</div>
              </div>
              <div className="bg-card rounded-lg p-3 text-center border border-border/50">
                <div className="text-sm text-muted-foreground flex items-center justify-center gap-1 mb-1"><Clock className="h-4 w-4 text-orange-500"/> Time</div>
                <div className="text-xl font-bold">{formatTime(result.timeTaken)}</div>
              </div>
            </div>
            {result.rank && (
              <div className="bg-amber-500/10 text-amber-500 border border-amber-500/20 w-full rounded-lg p-3 text-center flex items-center justify-center gap-2">
                <Trophy className="h-5 w-5" />
                <span className="font-semibold">Rank #{result.rank}</span>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Breakdown & Analysis */}
        <div className="md:col-span-2 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card className="border-emerald-500/20 bg-emerald-500/5">
              <CardContent className="p-6 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Correct</p>
                  <p className="text-3xl font-bold text-emerald-500">{result.correct}</p>
                </div>
                <CheckCircle2 className="h-10 w-10 text-emerald-500/50" />
              </CardContent>
            </Card>
            <Card className="border-destructive/20 bg-destructive/5">
              <CardContent className="p-6 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Wrong</p>
                  <p className="text-3xl font-bold text-destructive">{result.wrong}</p>
                </div>
                <XCircle className="h-10 w-10 text-destructive/50" />
              </CardContent>
            </Card>
            <Card className="border-border/50 bg-muted/20">
              <CardContent className="p-6 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Skipped</p>
                  <p className="text-3xl font-bold">{result.skipped}</p>
                </div>
                <MinusCircle className="h-10 w-10 text-muted-foreground/50" />
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 h-full">
            <Card className="flex flex-col min-h-[300px]">
              <CardHeader>
                <CardTitle className="text-lg">Response Distribution</CardTitle>
              </CardHeader>
              <CardContent className="flex-1 min-h-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px'}}
                      itemStyle={{color: 'hsl(var(--foreground))'}}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className="flex flex-col min-h-[300px]">
              <CardHeader>
                <CardTitle className="text-lg">Subject Wise Performance</CardTitle>
              </CardHeader>
              <CardContent className="flex-1 min-h-0">
                {result.subjectWise && result.subjectWise.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={result.subjectWise} layout="vertical" margin={{top: 5, right: 30, left: 20, bottom: 5}}>
                      <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="hsl(var(--border))" />
                      <XAxis type="number" hide />
                      <YAxis dataKey="subject" type="category" axisLine={false} tickLine={false} width={80} tick={{fill: 'hsl(var(--foreground))', fontSize: 12}} />
                      <Tooltip 
                        cursor={{fill: 'hsl(var(--muted)/0.5)'}}
                        contentStyle={{backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px'}}
                      />
                      <Bar dataKey="accuracy" name="Accuracy %" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} barSize={20} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-muted-foreground text-sm">
                    No subject data available
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {result.weakTopics && result.weakTopics.length > 0 && (
        <Card className="border-amber-500/20 bg-amber-500/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-amber-500">
              <BrainCircuit className="h-5 w-5" /> Topics to Improve
            </CardTitle>
            <CardDescription>Based on your incorrect and skipped questions</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {result.weakTopics.map((topic, i) => (
                <Badge key={i} variant="outline" className="bg-amber-500/10 text-amber-600 border-amber-500/30 text-sm py-1 px-3">
                  {topic}
                </Badge>
              ))}
            </div>
            <div className="mt-6">
              <Link href="/notes">
                <Button variant="outline" className="border-amber-500/30 text-amber-600 hover:bg-amber-500/10">Find Study Material for Weak Areas</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}