import {
  useGetExamCategories,
  useGetSubcategories, getGetSubcategoriesQueryKey,
  useGetMockTests, getGetMockTestsQueryKey,
  useGetNotes, getGetNotesQueryKey,
} from "@workspace/api-client-react";
import { useParams } from "wouter";
import { Link } from "wouter";
import { PageMeta } from "@/components/PageMeta";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";
import {
  ChevronRight, Clock, FileText, Lock, Download,
  BookOpen, Activity, Layers, Dumbbell
} from "lucide-react";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.05 } }
};
const itemVariants = { hidden: { opacity: 0, y: 16 }, visible: { opacity: 1, y: 0 } };

export default function CategoryPage() {
  const { slug } = useParams<{ slug: string }>();

  const { data: allCategories } = useGetExamCategories();
  const subcatParams = { parentSlug: slug || "" };
  const { data: subcategories, isLoading: subsLoading } = useGetSubcategories(
    subcatParams,
    { query: { enabled: !!slug, queryKey: getGetSubcategoriesQueryKey(subcatParams) } }
  );
  const testParams = { category: slug || "" };
  const { data: tests, isLoading: testsLoading } = useGetMockTests(
    testParams,
    { query: { enabled: !!slug, queryKey: getGetMockTestsQueryKey(testParams) } }
  );
  const notesParams = { category: slug || "" };
  const { data: notes, isLoading: notesLoading } = useGetNotes(
    notesParams,
    { query: { enabled: !!slug, queryKey: getGetNotesQueryKey(notesParams) } }
  );

  const category = allCategories?.find(c => c.slug === slug);

  if (!category && allCategories) {
    return (
      <div className="container max-w-screen-2xl py-24 text-center">
        <Activity className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
        <h1 className="text-2xl font-extrabold">Category Not Found</h1>
        <p className="text-muted-foreground mt-2 mb-6">The exam category you are looking for does not exist.</p>
        <Link href="/exams"><Button>View All Exams</Button></Link>
      </div>
    );
  }

  const hasSubcategories = (subcategories?.length ?? 0) > 0;

  const SITE_URL = (import.meta.env.VITE_SITE_URL as string | undefined) ?? "https://examai.in";
  const categorySchema: Record<string, unknown> | undefined = category
    ? {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        "name": `${category.name} Exam Preparation`,
        "description": category.description ?? `Prepare for ${category.name} with mock tests, notes, and practice questions.`,
        "url": `${SITE_URL}/category/${category.slug}`,
        "isPartOf": { "@type": "WebSite", "name": "ExamAI", "url": SITE_URL },
      }
    : undefined;

  return (
    <div className="container max-w-screen-2xl py-12 space-y-16">
      <PageMeta
        title={category ? `${category.name} Exam Preparation` : "Exam Category"}
        description={category?.description ?? `Prepare for ${category?.name ?? "this"} exam with mock tests, notes, and practice questions on ExamAI.`}
        ogTitle={category ? `${category.name} — ExamAI` : undefined}
        keywords={category ? `${category.name} preparation, ${category.name} mock test, ${category.name} notes, ${category.name} exam tips` : undefined}
        canonical={category ? `/category/${category.slug}` : undefined}
        schema={categorySchema}
      />
      {/* Hero */}
      <div className="space-y-6">
        <Link href="/exams" className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary transition-colors">
          <ChevronRight className="h-3.5 w-3.5 rotate-180" /> All Exams
        </Link>
        {!category ? (
          <div className="space-y-3">
            <Skeleton className="h-12 w-72" />
            <Skeleton className="h-5 w-96" />
          </div>
        ) : (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 rounded-xl bg-primary/10 flex items-center justify-center text-primary text-2xl font-black shrink-0 border border-primary/20">
                {category.icon || category.name.charAt(0)}
              </div>
              <div>
                <h1 className="text-4xl font-extrabold tracking-tight">{category.name}</h1>
                <p className="text-lg text-muted-foreground mt-1">{category.description}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-4 text-sm font-semibold border-t border-border/30 pt-4">
              <span className="bg-muted/40 px-3 py-1.5 rounded-lg text-muted-foreground">{category.testsCount} Mock Tests</span>
              <span className="bg-muted/40 px-3 py-1.5 rounded-lg text-muted-foreground">{category.questionsCount} Questions</span>
              <Link href={`/practice/${slug}`}>
                <Button size="sm" variant="outline" className="font-bold uppercase tracking-wider text-xs border-primary/30 text-primary hover:bg-primary/10 hover:border-primary">
                  <Dumbbell className="h-3.5 w-3.5 mr-2" /> Practice Mode
                </Button>
              </Link>
            </div>
          </motion.div>
        )}
      </div>

      {/* Subcategories */}
      {hasSubcategories && (
        <section className="space-y-6">
          <div className="flex items-center gap-3">
            <Layers className="h-5 w-5 text-primary" />
            <h2 className="text-2xl font-extrabold tracking-tight">Subcategories</h2>
          </div>
          {subsLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-32 rounded-xl glass-card" />
              ))}
            </div>
          ) : (
            <motion.div
              variants={containerVariants} initial="hidden" animate="visible"
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
            >
              {subcategories!.map((sub) => (
                <motion.div key={sub.id} variants={itemVariants}>
                  <Link href={`/mock-tests?category=${sub.slug}`}>
                    <Card className="group hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 cursor-pointer glass-card border-border/50 hover:border-primary/50 h-full">
                      <CardHeader className="pb-2">
                        <div className="flex justify-between items-start">
                          <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-bold text-sm shrink-0">
                            {sub.icon || sub.name.charAt(0)}
                          </div>
                          <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                        </div>
                        <CardTitle className="text-base tracking-tight mt-2">{sub.name}</CardTitle>
                        {sub.description && (
                          <CardDescription className="text-xs line-clamp-2 mt-1">{sub.description}</CardDescription>
                        )}
                      </CardHeader>
                      <CardContent className="pt-0">
                        <div className="flex gap-4 text-xs font-bold text-muted-foreground border-t border-border/20 pt-3">
                          <span>{sub.testsCount} Tests</span>
                          <span>{sub.questionsCount} Qs</span>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                </motion.div>
              ))}
            </motion.div>
          )}
        </section>
      )}

      {/* Mock Tests */}
      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BookOpen className="h-5 w-5 text-primary" />
            <h2 className="text-2xl font-extrabold tracking-tight">Mock Tests</h2>
          </div>
          <Link href={`/mock-tests?category=${slug}`}>
            <Button variant="ghost" size="sm" className="font-bold uppercase tracking-wider text-xs text-muted-foreground hover:text-primary">
              View All <ChevronRight className="h-3.5 w-3.5 ml-1" />
            </Button>
          </Link>
        </div>

        {testsLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-[240px] rounded-xl glass-card" />
            ))}
          </div>
        ) : tests && tests.length > 0 ? (
          <motion.div
            variants={containerVariants} initial="hidden" animate="visible"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
          >
            {tests.slice(0, 8).map((test) => (
              <motion.div key={test.id} variants={itemVariants}>
                <Card className="flex flex-col h-full group hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 glass-card border-border/50 hover:border-primary/50">
                  <CardHeader>
                    <div className="flex justify-between items-start mb-2 gap-2">
                      <Badge variant="outline" className={`uppercase text-[10px] tracking-wider font-semibold ${test.difficulty === 'hard' ? 'border-red-500/30 text-red-500 bg-red-500/10' : test.difficulty === 'medium' ? 'border-blue-500/30 text-blue-500 bg-blue-500/10' : 'border-emerald-500/30 text-emerald-500 bg-emerald-500/10'}`}>
                        {test.difficulty}
                      </Badge>
                      {test.isPremium && <Badge variant="outline" className="bg-amber-500/10 text-amber-500 border-amber-500/20 text-[10px] uppercase font-bold tracking-wider"><Lock className="h-3 w-3 mr-1" /> PRO</Badge>}
                    </div>
                    <CardTitle className="line-clamp-2 text-base leading-tight">{test.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="flex-1 pb-3">
                    <div className="flex items-center gap-4 text-xs font-medium text-muted-foreground border-t border-border/30 pt-3">
                      <div className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 text-primary/70" /><span>{test.duration}m</span></div>
                      <div className="flex items-center gap-1.5"><FileText className="h-3.5 w-3.5 text-primary/70" /><span>{test.totalQuestions} Qs</span></div>
                    </div>
                  </CardContent>
                  <CardFooter className="pt-0">
                    <Link href={`/exam/${test.id}`} className="w-full">
                      <Button className="w-full font-bold text-xs" variant={test.isPremium ? "secondary" : "default"} size="sm">
                        {test.isPremium ? "Unlock" : "Start Test"}
                      </Button>
                    </Link>
                  </CardFooter>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        ) : (
          <div className="py-16 text-center border rounded-xl border-dashed border-border/50 bg-muted/10">
            <Activity className="h-8 w-8 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-sm font-semibold text-muted-foreground">No mock tests available yet for this category.</p>
          </div>
        )}
      </section>

      {/* Notes */}
      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <FileText className="h-5 w-5 text-primary" />
            <h2 className="text-2xl font-extrabold tracking-tight">Study Material</h2>
          </div>
          <Link href={`/notes?category=${slug}`}>
            <Button variant="ghost" size="sm" className="font-bold uppercase tracking-wider text-xs text-muted-foreground hover:text-primary">
              View All <ChevronRight className="h-3.5 w-3.5 ml-1" />
            </Button>
          </Link>
        </div>

        {notesLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-[200px] rounded-xl glass-card" />
            ))}
          </div>
        ) : notes && notes.length > 0 ? (
          <motion.div
            variants={containerVariants} initial="hidden" animate="visible"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
          >
            {notes.slice(0, 8).map((note) => (
              <motion.div key={note.id} variants={itemVariants}>
                <Card className="flex flex-col h-full group hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 glass-card border-border/50 hover:border-primary/50">
                  <CardHeader>
                    <div className="flex justify-between items-start mb-2 gap-2">
                      <Badge variant="outline" className="uppercase text-[10px] tracking-wider font-semibold border-border/50 bg-muted/30">
                        {note.fileType}
                      </Badge>
                      {note.isPremium && (
                        <Badge variant="outline" className="bg-amber-500/10 text-amber-500 border-amber-500/20 text-[10px] uppercase font-bold tracking-wider">
                          <Lock className="h-3 w-3 mr-1" />
                          {note.price ? `₹${note.price}` : "PRO"}
                        </Badge>
                      )}
                    </div>
                    <CardTitle className="line-clamp-2 text-base leading-tight">{note.title}</CardTitle>
                    <CardDescription className="line-clamp-2 text-xs mt-1">{note.description}</CardDescription>
                  </CardHeader>
                  <CardFooter className="mt-auto pt-0">
                    <Button className="w-full font-bold text-xs" variant={note.isPremium ? "secondary" : "default"} size="sm">
                      {note.isPremium ? <><Lock className="h-3.5 w-3.5 mr-1.5" /> {note.price ? `Buy ₹${note.price}` : "Unlock"}</> : <><Download className="h-3.5 w-3.5 mr-1.5" /> Download</>}
                    </Button>
                  </CardFooter>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        ) : (
          <div className="py-16 text-center border rounded-xl border-dashed border-border/50 bg-muted/10">
            <FileText className="h-8 w-8 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-sm font-semibold text-muted-foreground">No study material available yet for this category.</p>
          </div>
        )}
      </section>
    </div>
  );
}
