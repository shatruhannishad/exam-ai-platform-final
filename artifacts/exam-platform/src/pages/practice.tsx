import { useGetPracticeQuestions } from "@workspace/api-client-react";
import { PageMeta } from "@/components/PageMeta";
import { useState, useCallback } from "react";
import { useParams, useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, XCircle, ChevronRight, ChevronLeft, RotateCcw, Dumbbell, Activity } from "lucide-react";

type DifficultyOption = "easy" | "medium" | "hard" | "all";

export default function Practice() {
  const { category } = useParams<{ category: string }>();
  const [, setLocation] = useLocation();

  const [difficulty, setDifficulty] = useState<DifficultyOption>("all");
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [correct, setCorrect] = useState(0);
  const [incorrect, setIncorrect] = useState(0);
  const [skipped, setSkipped] = useState(0);
  const [finished, setFinished] = useState(false);

  const { data: questions, isLoading, refetch } = useGetPracticeQuestions({
    category: category || "",
    difficulty: difficulty !== "all" ? difficulty : undefined,
    limit: 20,
  });

  const total = questions?.length ?? 0;
  const currentQ = questions?.[currentIdx];
  const progress = total > 0 ? ((currentIdx) / total) * 100 : 0;

  const handleReveal = useCallback(() => {
    if (selectedAnswer === null || revealed) return;
    setRevealed(true);
    if (selectedAnswer === currentQ?.correctAnswer) {
      setCorrect(c => c + 1);
    } else {
      setIncorrect(c => c + 1);
    }
  }, [selectedAnswer, revealed, currentQ]);

  const handleNext = useCallback(() => {
    if (currentIdx + 1 >= total) {
      setFinished(true);
      return;
    }
    setCurrentIdx(i => i + 1);
    setSelectedAnswer(null);
    setRevealed(false);
  }, [currentIdx, total]);

  const handleSkip = useCallback(() => {
    setSkipped(s => s + 1);
    if (currentIdx + 1 >= total) {
      setFinished(true);
      return;
    }
    setCurrentIdx(i => i + 1);
    setSelectedAnswer(null);
    setRevealed(false);
  }, [currentIdx, total]);

  const handleRestart = useCallback(() => {
    setCurrentIdx(0);
    setSelectedAnswer(null);
    setRevealed(false);
    setCorrect(0);
    setIncorrect(0);
    setSkipped(0);
    setFinished(false);
    refetch();
  }, [refetch]);

  if (finished) {
    const accuracy = (correct + incorrect) > 0 ? Math.round((correct / (correct + incorrect)) * 100) : 0;
    return (
      <div className="container max-w-xl py-16">
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
          <Card className="glass-card border-border/50 shadow-xl">
            <CardHeader className="text-center pb-4 border-b border-border/30">
              <div className="h-16 w-16 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto mb-4">
                <Dumbbell className="h-8 w-8 text-primary" />
              </div>
              <CardTitle className="text-2xl font-extrabold tracking-tight">Session Complete</CardTitle>
              <p className="text-sm text-muted-foreground mt-1 uppercase tracking-widest font-bold">{category?.replace(/-/g, " ").toUpperCase()} — Practice Report</p>
            </CardHeader>
            <CardContent className="py-8 space-y-6">
              <div className="grid grid-cols-3 gap-4 text-center">
                <div className="space-y-1">
                  <div className="text-3xl font-black text-emerald-500">{correct}</div>
                  <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Correct</div>
                </div>
                <div className="space-y-1">
                  <div className="text-3xl font-black text-red-500">{incorrect}</div>
                  <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Wrong</div>
                </div>
                <div className="space-y-1">
                  <div className="text-3xl font-black text-muted-foreground">{skipped}</div>
                  <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Skipped</div>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-sm font-bold">
                  <span className="text-muted-foreground">Accuracy</span>
                  <span className={accuracy >= 70 ? "text-emerald-500" : accuracy >= 50 ? "text-amber-500" : "text-red-500"}>{accuracy}%</span>
                </div>
                <Progress value={accuracy} className="h-2" />
              </div>
            </CardContent>
            <CardFooter className="border-t border-border/30 gap-3 flex-col sm:flex-row">
              <Button onClick={handleRestart} variant="outline" className="w-full font-bold uppercase tracking-wider text-xs">
                <RotateCcw className="h-3.5 w-3.5 mr-2" /> Practice Again
              </Button>
              <Button onClick={() => setLocation(`/mock-tests?category=${category}`)} className="w-full font-bold uppercase tracking-wider text-xs">
                Take Mock Test
              </Button>
            </CardFooter>
          </Card>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="container max-w-2xl py-10 space-y-6">
      <PageMeta
        title="Practice Questions"
        description="Practice individual MCQ questions at your own pace on ExamAI. Filter by category, subject, and difficulty level."
      />
      {/* Header */}
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <Dumbbell className="h-5 w-5 text-primary" />
          <h1 className="text-2xl font-extrabold tracking-tight">Practice Mode</h1>
          <Badge variant="outline" className="uppercase text-[10px] tracking-widest font-bold border-primary/30 text-primary bg-primary/5 ml-2">
            {category?.replace(/-/g, " ")}
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground">Instant feedback on every answer — no timer, no pressure.</p>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap gap-3 items-center">
        <Select value={difficulty} onValueChange={(v) => { setDifficulty(v as DifficultyOption); handleRestart(); }}>
          <SelectTrigger className="w-40 h-9 bg-card/50 text-xs font-bold uppercase tracking-wider">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Levels</SelectItem>
            <SelectItem value="easy">Easy</SelectItem>
            <SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="hard">Hard</SelectItem>
          </SelectContent>
        </Select>
        <div className="flex items-center gap-3 ml-auto text-xs font-bold uppercase tracking-widest text-muted-foreground">
          <span className="text-emerald-500">{correct}C</span>
          <span className="text-red-500">{incorrect}W</span>
          <span>{skipped}S</span>
          {total > 0 && <span className="text-foreground">{currentIdx + 1}/{total}</span>}
        </div>
      </div>

      {/* Progress */}
      {total > 0 && <Progress value={progress} className="h-1.5" />}

      {/* Question Card */}
      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-64 w-full rounded-xl glass-card" />
        </div>
      ) : !currentQ ? (
        <div className="py-24 text-center border rounded-xl border-dashed border-border/50 bg-muted/10">
          <Activity className="h-8 w-8 text-muted-foreground/30 mx-auto mb-3" />
          <p className="font-semibold text-muted-foreground">No questions found for this filter.</p>
          <Button onClick={() => { setDifficulty("all"); handleRestart(); }} variant="outline" size="sm" className="mt-4 font-bold uppercase tracking-wider text-xs">
            Reset Filters
          </Button>
        </div>
      ) : (
        <AnimatePresence mode="wait">
          <motion.div
            key={currentIdx}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.18 }}
          >
            <Card className="glass-card border-border/50 shadow-lg">
              <CardHeader className="border-b border-border/30 bg-muted/5">
                <div className="flex items-center gap-2 mb-3">
                  <Badge variant="outline" className={`uppercase text-[10px] tracking-wider font-bold ${currentQ.difficulty === 'hard' ? 'border-red-500/30 text-red-500 bg-red-500/10' : currentQ.difficulty === 'medium' ? 'border-blue-500/30 text-blue-500 bg-blue-500/10' : 'border-emerald-500/30 text-emerald-500 bg-emerald-500/10'}`}>
                    {currentQ.difficulty}
                  </Badge>
                  {currentQ.subject && (
                    <Badge variant="outline" className="text-[10px] tracking-wider font-bold uppercase bg-muted/30 border-border/50">
                      {currentQ.subject}
                    </Badge>
                  )}
                </div>
                <CardTitle className="text-lg md:text-xl font-semibold leading-relaxed">{currentQ?.text ?? ""}</CardTitle>
              </CardHeader>
              <CardContent className="py-6">
                <RadioGroup
                  value={selectedAnswer?.toString() ?? ""}
                  onValueChange={(v) => { if (!revealed) setSelectedAnswer(parseInt(v, 10)); }}
                  className="space-y-3"
                >
                  {currentQ.options.map((opt, i) => {
                    const isSelected = selectedAnswer === i;
                    const isCorrectAnswer = currentQ.correctAnswer === i;

                    let borderClass = "border-border/50 bg-card hover:bg-muted/30 hover:border-border";
                    if (revealed) {
                      if (isCorrectAnswer) borderClass = "border-emerald-500 bg-emerald-500/10";
                      else if (isSelected && !isCorrectAnswer) borderClass = "border-red-500 bg-red-500/10";
                      else borderClass = "border-border/30 bg-muted/10 opacity-60";
                    } else if (isSelected) {
                      borderClass = "border-primary bg-primary/5 shadow-sm";
                    }

                    return (
                      <div key={i} className={`flex items-center gap-4 rounded-xl border-2 p-4 transition-all duration-150 ${!revealed ? 'cursor-pointer' : 'cursor-default'} ${borderClass}`}>
                        <RadioGroupItem value={i.toString()} id={`p${i}`} className="w-4 h-4 shrink-0" disabled={revealed} />
                        <Label htmlFor={`p${i}`} className={`flex-1 text-base font-medium leading-snug ${!revealed ? 'cursor-pointer' : 'cursor-default'}`}>{opt}</Label>
                        {revealed && isCorrectAnswer && <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0" />}
                        {revealed && isSelected && !isCorrectAnswer && <XCircle className="h-5 w-5 text-red-500 shrink-0" />}
                      </div>
                    );
                  })}
                </RadioGroup>

                {/* Explanation */}
                {revealed && currentQ.explanation && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
                    className="mt-4 p-4 rounded-xl bg-muted/30 border border-border/30"
                  >
                    <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">Explanation</p>
                    <p className="text-sm text-foreground leading-relaxed">{currentQ.explanation}</p>
                  </motion.div>
                )}
              </CardContent>
              <CardFooter className="border-t border-border/30 bg-muted/5 gap-3 flex-wrap">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentIdx(i => Math.max(0, i - 1))}
                  disabled={currentIdx === 0}
                  className="font-bold uppercase tracking-wider text-xs"
                >
                  <ChevronLeft className="h-3.5 w-3.5 mr-1" /> Back
                </Button>
                {!revealed ? (
                  <>
                    <Button
                      onClick={handleReveal}
                      disabled={selectedAnswer === null}
                      size="sm"
                      className="font-bold uppercase tracking-wider text-xs flex-1 sm:flex-none"
                    >
                      Check Answer
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleSkip}
                      className="font-bold uppercase tracking-wider text-xs text-muted-foreground hover:text-foreground"
                    >
                      Skip
                    </Button>
                  </>
                ) : (
                  <Button
                    onClick={handleNext}
                    size="sm"
                    className="font-bold uppercase tracking-wider text-xs flex-1 sm:flex-none"
                  >
                    {currentIdx + 1 >= total ? "Finish Session" : "Next Question"} <ChevronRight className="h-3.5 w-3.5 ml-1" />
                  </Button>
                )}
              </CardFooter>
            </Card>
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
}
