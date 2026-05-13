import { useGetExamCategories } from "@workspace/api-client-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Link } from "wouter";
import { Search, ChevronRight } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useState, useMemo } from "react";

export default function Exams() {
  const { data: categories, isLoading } = useGetExamCategories();
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    if (!categories) return [];
    if (!search) return categories;
    return categories.filter(c => 
      c.name.toLowerCase().includes(search.toLowerCase()) || 
      c.description.toLowerCase().includes(search.toLowerCase())
    );
  }, [categories, search]);

  return (
    <div className="container max-w-screen-2xl py-12 space-y-12">
      <div className="space-y-4">
        <h1 className="text-4xl font-extrabold tracking-tight">Exam Categories</h1>
        <p className="text-xl text-muted-foreground max-w-3xl">
          Browse our comprehensive collection of preparation material for all major competitive exams.
        </p>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input 
          placeholder="Search exams..." 
          className="pl-10 h-12"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isLoading ? (
          Array.from({length: 6}).map((_, i) => (
            <Skeleton key={i} className="h-48 w-full rounded-xl" />
          ))
        ) : filtered.length > 0 ? (
          filtered.map((cat) => (
            <Link key={cat.id} href={`/mock-tests?category=${cat.slug}`}>
              <Card className="hover-elevate cursor-pointer h-full border-border/60 transition-colors hover:border-primary/50 flex flex-col group">
                <CardHeader>
                  <div className="flex justify-between items-start mb-2">
                    <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center text-primary text-xl font-bold">
                      {cat.icon || cat.name.charAt(0)}
                    </div>
                    <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
                  </div>
                  <CardTitle className="text-xl">{cat.name}</CardTitle>
                  <CardDescription className="line-clamp-2">{cat.description}</CardDescription>
                </CardHeader>
                <CardContent className="mt-auto pt-4 flex gap-4 text-sm font-medium text-muted-foreground border-t border-border/40">
                  <div className="flex flex-col">
                    <span className="text-foreground">{cat.testsCount}</span>
                    <span className="text-xs uppercase tracking-wider opacity-70">Mock Tests</span>
                  </div>
                  <div className="w-px bg-border" />
                  <div className="flex flex-col">
                    <span className="text-foreground">{cat.questionsCount}</span>
                    <span className="text-xs uppercase tracking-wider opacity-70">Questions</span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))
        ) : (
          <div className="col-span-full py-12 text-center text-muted-foreground">
            No exams found matching "{search}".
          </div>
        )}
      </div>
    </div>
  );
}