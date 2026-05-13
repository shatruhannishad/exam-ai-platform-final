import { useGetPlatformStats, useGetExamCategories, useGetPremiumPlans } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { ArrowRight, Trophy, BookOpen, Target, CheckCircle2, Shield } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Skeleton } from "@/components/ui/skeleton";

export default function Home() {
  const { data: stats, isLoading: statsLoading } = useGetPlatformStats();
  const { data: categories, isLoading: categoriesLoading } = useGetExamCategories();
  const { data: plans, isLoading: plansLoading } = useGetPremiumPlans();

  return (
    <div className="flex flex-col w-full">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-24 pb-32">
        <div className="absolute inset-0 bg-grid-white/5 bg-[size:32px_32px] [mask-image:linear-gradient(to_bottom,white,transparent)] pointer-events-none" />
        <div className="container relative max-w-screen-2xl text-center">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="mx-auto max-w-[800px] space-y-8"
          >
            <Badge variant="outline" className="px-3 py-1 text-sm border-primary/20 bg-primary/10 text-primary">
              The #1 Platform for Indian Competitive Exams
            </Badge>
            <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight">
              Master your exams with <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-blue-400">precision.</span>
            </h1>
            <p className="text-xl text-muted-foreground leading-relaxed">
              A focused, high-stakes study companion built for serious aspirants. Mock tests, analytics, and study material all in one command center.
            </p>
            <div className="flex items-center justify-center gap-4 pt-4">
              <Link href="/register">
                <Button size="lg" className="h-12 px-8 text-base font-semibold shadow-lg shadow-primary/25">
                  Start Learning Now <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
              <Link href="/exams">
                <Button size="lg" variant="outline" className="h-12 px-8 text-base font-semibold">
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
                <Skeleton key={i} className="h-24 w-full rounded-xl" />
              ))
            ) : stats ? (
              <>
                <StatCard icon={<Trophy className="h-5 w-5 text-amber-500" />} value={stats.totalUsers.toLocaleString()} label="Active Aspirants" />
                <StatCard icon={<Target className="h-5 w-5 text-blue-500" />} value={stats.totalTests.toLocaleString()} label="Mock Tests" />
                <StatCard icon={<BookOpen className="h-5 w-5 text-emerald-500" />} value={stats.totalQuestions.toLocaleString()} label="Questions" />
                <StatCard icon={<Shield className="h-5 w-5 text-purple-500" />} value={`${stats.successRate || 94}%`} label="Success Rate" />
              </>
            ) : null}
          </motion.div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="py-24 bg-muted/30">
        <div className="container max-w-screen-2xl">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold tracking-tight mb-4">Exams We Cover</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto text-lg">Targeted preparation material for India's toughest competitive exams.</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {categoriesLoading ? (
              Array.from({length: 8}).map((_, i) => (
                <Skeleton key={i} className="h-40 w-full rounded-xl" />
              ))
            ) : categories?.slice(0, 8).map((cat, i) => (
              <motion.div
                key={cat.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
              >
                <Link href={`/mock-tests?category=${cat.slug}`}>
                  <Card className="hover-elevate cursor-pointer border-border/50 bg-card/50 backdrop-blur-sm transition-colors hover:border-primary/50">
                    <CardHeader className="p-6">
                      <div className="flex items-center gap-4">
                        <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center text-primary text-xl font-bold">
                          {cat.icon || cat.name.charAt(0)}
                        </div>
                        <div>
                          <CardTitle className="text-lg">{cat.name}</CardTitle>
                          <CardDescription className="mt-1">{cat.testsCount} Tests</CardDescription>
                        </div>
                      </div>
                    </CardHeader>
                  </Card>
                </Link>
              </motion.div>
            ))}
          </div>
          <div className="text-center mt-12">
            <Link href="/exams">
              <Button variant="ghost">View All Categories <ArrowRight className="ml-2 h-4 w-4" /></Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Pricing Preview */}
      <section className="py-24">
        <div className="container max-w-screen-2xl">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold tracking-tight mb-4">Unlock Premium Arsenal</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto text-lg">Get access to comprehensive mock tests, detailed analytics, and AI-driven insights.</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {plansLoading ? (
              Array.from({length: 3}).map((_, i) => (
                <Skeleton key={i} className="h-[400px] w-full rounded-xl" />
              ))
            ) : plans?.slice(0, 3).map((plan, i) => (
              <motion.div
                key={plan.id}
                initial={{ opacity: 0, scale: 0.95 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
              >
                <Card className={`relative h-full flex flex-col ${plan.isPopular ? 'border-primary shadow-lg shadow-primary/10' : 'border-border/50'}`}>
                  {plan.isPopular && (
                    <div className="absolute -top-3 left-0 right-0 flex justify-center">
                      <Badge className="bg-primary text-primary-foreground">Most Popular</Badge>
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
                      <span className="text-sm text-muted-foreground block mt-1">for {plan.duration} days</span>
                    </div>
                    <ul className="space-y-3">
                      {plan.features.map((feature, j) => (
                        <li key={j} className="flex items-start text-sm">
                          <CheckCircle2 className="h-4 w-4 text-emerald-500 mr-2 mt-0.5 shrink-0" />
                          <span className="text-muted-foreground">{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                  <CardFooter>
                    <Button className="w-full" variant={plan.isPopular ? "default" : "outline"}>
                      Choose Plan
                    </Button>
                  </CardFooter>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-24 bg-muted/30">
        <div className="container max-w-3xl">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold tracking-tight mb-4">Frequently Asked Questions</h2>
          </div>
          <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="item-1">
              <AccordionTrigger>How accurate are the mock tests?</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                Our mock tests are designed by industry experts and previous exam toppers to closely match the exact pattern, difficulty, and syllabus of the real exams.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="item-2">
              <AccordionTrigger>Can I access the platform on mobile?</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                Yes, ExamAI is fully responsive and optimized for mobile devices, allowing you to study and take tests anywhere, anytime.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="item-3">
              <AccordionTrigger>How does the AI recommendation work?</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                The platform analyzes your performance across different subjects and topics, identifies your weak areas, and suggests specific mock tests and study materials to improve those weaknesses.
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
      </section>
    </div>
  );
}

function StatCard({ icon, value, label }: { icon: React.ReactNode, value: string, label: string }) {
  return (
    <Card className="border-border/50 bg-card/50 backdrop-blur-sm text-center">
      <CardContent className="pt-6 pb-6">
        <div className="mx-auto w-10 h-10 rounded-full bg-muted flex items-center justify-center mb-4">
          {icon}
        </div>
        <div className="text-2xl font-bold tracking-tight mb-1">{value}</div>
        <div className="text-xs text-muted-foreground uppercase tracking-wider font-medium">{label}</div>
      </CardContent>
    </Card>
  );
}