import { useGetPlatformStats, useGetExamCategories } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Users, FileText, HelpCircle, TrendingUp } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

export default function AdminOverview() {
  const { data: stats, isLoading } = useGetPlatformStats();
  const { data: categories } = useGetExamCategories();

  return (
    <div className="container max-w-screen-2xl py-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Admin Dashboard</h1>
        <p className="text-muted-foreground">Platform overview and management.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {isLoading ? (
          Array.from({length: 4}).map((_, i) => <Skeleton key={i} className="h-32 rounded-xl" />)
        ) : stats ? (
          <>
            <StatCard title="Total Users" value={stats.totalUsers.toLocaleString()} icon={<Users className="h-5 w-5 text-blue-500" />} />
            <StatCard title="Premium Users" value={stats.totalPremiumUsers.toLocaleString()} icon={<TrendingUp className="h-5 w-5 text-amber-500" />} />
            <StatCard title="Mock Tests" value={stats.totalTests.toLocaleString()} icon={<FileText className="h-5 w-5 text-emerald-500" />} />
            <StatCard title="Questions Bank" value={stats.totalQuestions.toLocaleString()} icon={<HelpCircle className="h-5 w-5 text-purple-500" />} />
          </>
        ) : null}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Management Links</CardTitle>
            <CardDescription>Quick access to admin modules</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Link href="/admin/questions">
              <div className="p-6 rounded-xl border border-border/50 bg-card hover:bg-muted/50 cursor-pointer transition-colors hover:border-primary/50 flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-lg">Questions Bank</h3>
                  <p className="text-sm text-muted-foreground">Manage all questions</p>
                </div>
                <HelpCircle className="h-6 w-6 text-muted-foreground" />
              </div>
            </Link>
            <Link href="/admin/mock-tests">
              <div className="p-6 rounded-xl border border-border/50 bg-card hover:bg-muted/50 cursor-pointer transition-colors hover:border-primary/50 flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-lg">Mock Tests</h3>
                  <p className="text-sm text-muted-foreground">Create & edit tests</p>
                </div>
                <FileText className="h-6 w-6 text-muted-foreground" />
              </div>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Categories</CardTitle>
            <CardDescription>Active exam categories</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {categories?.map(cat => (
                <div key={cat.id} className="flex justify-between items-center text-sm">
                  <span className="font-medium">{cat.name}</span>
                  <span className="text-muted-foreground bg-muted px-2 py-0.5 rounded-full text-xs">
                    {cat.testsCount} tests
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon }: { title: string, value: string, icon: React.ReactNode }) {
  return (
    <Card>
      <CardContent className="p-6 flex flex-col justify-between h-full space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          <div className="p-2 bg-muted/50 rounded-md">
            {icon}
          </div>
        </div>
        <div className="text-3xl font-bold tracking-tight">{value}</div>
      </CardContent>
    </Card>
  );
}