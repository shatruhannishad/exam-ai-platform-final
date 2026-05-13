import { useGetExamCategories } from "@workspace/api-client-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Link } from "wouter";
import { Search, ChevronRight, Activity } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useState, useMemo } from "react";
import { motion } from "framer-motion";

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
      <div className="space-y-4 max-w-3xl">
        <h1 className="text-4xl font-extrabold tracking-tight">Exam Directory</h1>
        <p className="text-xl text-muted-foreground">
          Browse our comprehensive collection of preparation material for all major competitive exams.
        </p>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
        <Input 
          placeholder="Search exams..." 
          className="pl-10 h-14 bg-card/50 backdrop-blur-sm border-border/50 text-base"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          data-testid="input-search-exams"
        />
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({length: 6}).map((_, i) => (
            <Skeleton key={i} className="h-48 w-full rounded-xl glass-card" data-testid={`skeleton-exam-${i}`} />
          ))}
        </div>
      ) : filtered.length > 0 ? (
        <motion.div 
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {filtered.map((cat) => (
            <motion.div key={cat.id} variants={itemVariants}>
              <Link href={`/mock-tests?category=${cat.slug}`}>
                <Card className="group hover:shadow-lg transition-all duration-200 hover:-translate-y-0.5 cursor-pointer h-full glass-card border-border/50 flex flex-col hover:border-primary/50" data-testid={`card-exam-${cat.slug}`}>
                  <CardHeader>
                    <div className="flex justify-between items-start mb-4">
                      <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center text-primary text-xl font-bold shrink-0">
                        {cat.icon || cat.name.charAt(0)}
                      </div>
                      <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
                    </div>
                    <CardTitle className="text-xl tracking-tight">{cat.name}</CardTitle>
                    <CardDescription className="line-clamp-2 text-sm leading-relaxed">{cat.description}</CardDescription>
                  </CardHeader>
                  <CardContent className="mt-auto pt-4 flex gap-6 text-sm font-semibold border-t border-border/20 bg-muted/10">
                    <div className="flex flex-col">
                      <span className="text-foreground text-lg">{cat.testsCount}</span>
                      <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Mock Tests</span>
                    </div>
                    <div className="w-px bg-border/50" />
                    <div className="flex flex-col">
                      <span className="text-foreground text-lg">{cat.questionsCount}</span>
                      <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Questions</span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            </motion.div>
          ))}
        </motion.div>
      ) : (
        <div className="col-span-full py-24 text-center border rounded-xl border-dashed border-border/50 bg-muted/10">
          <Activity className="h-10 w-10 text-muted-foreground/30 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-foreground">No exams found</h3>
          <p className="text-sm text-muted-foreground mt-1">We couldn't find any exams matching "{search}".</p>
        </div>
      )}
    </div>
  );
}
