import { useGetMockTests, useGetExamCategories } from "@workspace/api-client-react";
import { useState } from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Lock, Clock, FileText, Search } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";

export default function MockTests() {
  const [category, setCategory] = useState<string>("all");
  const [search, setSearch] = useState("");

  const { data: categories } = useGetExamCategories();
  const { data: tests, isLoading } = useGetMockTests({ category: category !== "all" ? category : undefined });

  const filteredTests = tests?.filter(t => t.title.toLowerCase().includes(search.toLowerCase())) || [];

  return (
    <div className="container max-w-screen-2xl py-12 space-y-8">
      <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Mock Tests</h1>
          <p className="text-muted-foreground mt-1">Practice with high-quality mock tests aligned with the latest exam patterns.</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search tests..." 
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger className="w-full sm:w-[180px]">
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories?.map(c => (
                <SelectItem key={c.id} value={c.slug}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {isLoading ? (
          Array.from({length: 8}).map((_, i) => (
            <Skeleton key={i} className="h-[280px] w-full rounded-xl" />
          ))
        ) : filteredTests.length > 0 ? (
          filteredTests.map((test) => (
            <Card key={test.id} className="flex flex-col h-full hover-elevate transition-colors hover:border-primary/50">
              <CardHeader>
                <div className="flex justify-between items-start mb-2">
                  <Badge variant={test.difficulty === 'hard' ? 'destructive' : test.difficulty === 'medium' ? 'default' : 'secondary'}>
                    {test.difficulty}
                  </Badge>
                  {test.isPremium && <Badge variant="outline" className="bg-amber-500/10 text-amber-500 border-amber-500/20"><Lock className="h-3 w-3 mr-1" /> Premium</Badge>}
                </div>
                <CardTitle className="line-clamp-2">{test.title}</CardTitle>
                <CardDescription>{test.category}</CardDescription>
              </CardHeader>
              <CardContent className="flex-1">
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <div className="flex items-center gap-1.5">
                    <Clock className="h-4 w-4" />
                    <span>{test.duration} mins</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <FileText className="h-4 w-4" />
                    <span>{test.totalQuestions} Qs</span>
                  </div>
                </div>
              </CardContent>
              <CardFooter>
                <Link href={`/exam/${test.id}`} className="w-full">
                  <Button className="w-full" variant={test.isPremium ? "secondary" : "default"}>
                    {test.isPremium ? "Unlock Test" : "Start Test"}
                  </Button>
                </Link>
              </CardFooter>
            </Card>
          ))
        ) : (
          <div className="col-span-full py-20 text-center">
            <h3 className="text-lg font-medium text-muted-foreground">No mock tests found</h3>
            <p className="text-sm text-muted-foreground mt-1">Try adjusting your search or category filters.</p>
          </div>
        )}
      </div>
    </div>
  );
}