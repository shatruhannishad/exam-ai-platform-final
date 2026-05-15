import { useGetMockTest, useSubmitResult, getGetMockTestQueryKey } from "@workspace/api-client-react";
import { storeAchievementPopup } from "@/components/AchievementPopup";
import { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useLocation } from "wouter";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Clock, Flag, ChevronLeft, ChevronRight, Maximize, Minimize, ShieldAlert, AlertTriangle } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export default function Exam() {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();

  const { data: test, isLoading } = useGetMockTest(id || '', {
    query: { enabled: !!id, queryKey: getGetMockTestQueryKey(id || '') }
  });

  const submitResult = useSubmitResult();

  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [markedForReview, setMarkedForReview] = useState<boolean[]>([]);
  const [visited, setVisited] = useState<boolean[]>([]);
  const [timeLeft, setTimeLeft] = useState(0);
  const [timeTaken, setTimeTaken] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showFullscreenWarning, setShowFullscreenWarning] = useState(false);
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const [initialized, setInitialized] = useState(false);

  const currentQIdxRef = useRef(0);
  const timeSpentRef = useRef<Record<string, number>>({});
  const isSubmittingRef = useRef(false);
  const testRef = useRef(test);
  const userRef = useRef(user);

  useEffect(() => { testRef.current = test; }, [test]);
  useEffect(() => { userRef.current = user; }, [user]);
  useEffect(() => { currentQIdxRef.current = currentQuestionIndex; }, [currentQuestionIndex]);
  useEffect(() => { isSubmittingRef.current = isSubmitting; }, [isSubmitting]);

  useEffect(() => {
    if (test && !initialized) {
      setAnswers(new Array(test.totalQuestions).fill(null));
      setMarkedForReview(new Array(test.totalQuestions).fill(false));
      setVisited(new Array(test.totalQuestions).fill(false));
      setTimeLeft(test.duration * 60);
      const initTimeSpent: Record<string, number> = {};
      test.questions.forEach(q => { initTimeSpent[q.id] = 0; });
      timeSpentRef.current = initTimeSpent;
      setInitialized(true);
    }
  }, [test, initialized]);

  const handleSubmitRef = useRef<(() => Promise<void>) | undefined>(undefined);

  const handleSubmit = useCallback(async () => {
    const t = testRef.current;
    const u = userRef.current;
    if (!t || !u) return;
    setIsSubmitting(true);
    isSubmittingRef.current = true;
    setShowSubmitConfirm(false);

    try {
      const result = await submitResult.mutateAsync({
        data: {
          userId: u.uid,
          mockTestId: t.id,
          answers: answers,
          timeTaken: Math.min(timeTaken, t.duration * 60),
          timeSpentPerQuestion: { ...timeSpentRef.current },
        }
      });
      // Store achievement popup data in sessionStorage before navigating
      if (result.newAchievements && result.newAchievements.length > 0) {
        storeAchievementPopup(result.id, {
          achievements: result.newAchievements,
          xpGained: Math.floor(result.score * 10),
          rank: result.rank,
          score: result.score,
          totalQuestions: result.totalQuestions,
          accuracy: result.accuracy,
        });
      }
      toast({ title: "Operation Concluded", description: "Telemetry data uploaded." });
      setLocation(`/results/${result.id}`);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "Data transmission error.";
      toast({ variant: "destructive", title: "Upload Failed", description: msg });
      setIsSubmitting(false);
      isSubmittingRef.current = false;
    }
  }, [answers, timeTaken, submitResult, toast, setLocation]);

  useEffect(() => { handleSubmitRef.current = handleSubmit; }, [handleSubmit]);

  useEffect(() => {
    if (!initialized || isSubmitting) return;
    const timer = setInterval(() => {
      if (isSubmittingRef.current) { clearInterval(timer); return; }
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          handleSubmitRef.current?.();
          return 0;
        }
        return prev - 1;
      });
      setTimeTaken(prev => prev + 1);
      const t = testRef.current;
      if (t) {
        const q = t.questions[currentQIdxRef.current];
        if (q) {
          timeSpentRef.current[q.id] = (timeSpentRef.current[q.id] || 0) + 1;
        }
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [initialized, isSubmitting]);

  useEffect(() => {
    if (!initialized) return;
    setVisited(prev => {
      const next = [...prev];
      next[currentQuestionIndex] = true;
      return next;
    });
  }, [currentQuestionIndex, initialized]);

  const handleAnswer = (val: string) => {
    const newAnswers = [...answers];
    newAnswers[currentQuestionIndex] = parseInt(val, 10);
    setAnswers(newAnswers);
  };

  const clearAnswer = () => {
    const newAnswers = [...answers];
    newAnswers[currentQuestionIndex] = null;
    setAnswers(newAnswers);
  };

  const toggleReview = useCallback(() => {
    setMarkedForReview(prev => {
      const next = [...prev];
      next[currentQuestionIndex] = !next[currentQuestionIndex];
      return next;
    });
  }, [currentQuestionIndex]);

  const goToQuestion = useCallback((idx: number) => {
    if (!test) return;
    const clamped = Math.max(0, Math.min(test.totalQuestions - 1, idx));
    setCurrentQuestionIndex(clamped);
    if (test.questions[clamped]) {
      setActiveSection(test.questions[clamped].subject);
    }
  }, [test]);

  const skipQuestion = useCallback(() => {
    if (!test) return;
    if (currentQuestionIndex < test.totalQuestions - 1) {
      goToQuestion(currentQuestionIndex + 1);
    }
  }, [test, currentQuestionIndex, goToQuestion]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        goToQuestion(currentQIdxRef.current + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goToQuestion(currentQIdxRef.current - 1);
      } else if (['1', '2', '3', '4'].includes(e.key)) {
        e.preventDefault();
        const optIdx = parseInt(e.key, 10) - 1;
        const t = testRef.current;
        if (t && optIdx < t.questions[currentQIdxRef.current]?.options.length) {
          setAnswers(prev => {
            const next = [...prev];
            next[currentQIdxRef.current] = optIdx;
            return next;
          });
        }
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        setMarkedForReview(prev => {
          const next = [...prev];
          next[currentQIdxRef.current] = !next[currentQIdxRef.current];
          return next;
        });
      } else if (e.key === 's' || e.key === 'S') {
        e.preventDefault();
        skipQuestion();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [goToQuestion, skipQuestion]);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      const isFs = !!document.fullscreenElement;
      setIsFullscreen(isFs);
      if (!isFs && initialized && !isSubmittingRef.current) {
        setShowFullscreenWarning(true);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, [initialized]);

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h > 0 ? h + ':' : ''}${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  if (isLoading || !test || !initialized) {
    return (
      <div className="container max-w-screen-2xl py-8 flex flex-col md:flex-row gap-6 h-[calc(100vh-4rem)]">
        <Skeleton className="flex-1 rounded-xl glass-card" />
        <Skeleton className="w-full md:w-80 rounded-xl glass-card shrink-0" />
      </div>
    );
  }

  const sections = Array.from(new Set(test.questions.map(q => q.subject)));
  const hasMultipleSections = sections.length > 1;
  const effectiveSection = activeSection ?? sections[0] ?? null;

  const filteredIndices = hasMultipleSections && effectiveSection
    ? test.questions.reduce<number[]>((acc, q, i) => { if (q.subject === effectiveSection) acc.push(i); return acc; }, [])
    : test.questions.map((_, i) => i);

  const currentQuestion = test.questions[currentQuestionIndex];
  const isAnswered = answers[currentQuestionIndex] !== null;
  const isMarked = markedForReview[currentQuestionIndex];
  const answeredCount = answers.filter(a => a !== null).length;
  const isTimeCritical = timeLeft < 60;

  return (
    <div className="container max-w-screen-2xl py-6 h-[calc(100vh-4rem)] flex flex-col">
      {/* Fullscreen warning overlay */}
      {showFullscreenWarning && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
          <div className="glass-card border-2 border-destructive/50 rounded-2xl p-10 max-w-md text-center shadow-2xl">
            <AlertTriangle className="h-14 w-14 text-destructive mx-auto mb-4" />
            <h2 className="text-2xl font-extrabold tracking-tight text-destructive mb-2 uppercase">Fullscreen Exited</h2>
            <p className="text-muted-foreground font-medium mb-6">You have exited fullscreen mode. Return to fullscreen to continue the exam without interruption.</p>
            <div className="flex gap-3 justify-center">
              <Button onClick={() => { toggleFullscreen(); setShowFullscreenWarning(false); }} className="font-bold uppercase tracking-widest text-xs h-11 px-6 shadow-md">
                <Maximize className="h-4 w-4 mr-2" /> Re-enter Fullscreen
              </Button>
              <Button variant="outline" onClick={() => setShowFullscreenWarning(false)} className="font-bold uppercase tracking-widest text-xs h-11 border-destructive/30 text-destructive hover:bg-destructive/10">
                Continue Anyway
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-center mb-4 glass-card bg-card/60 border-border/50 rounded-xl p-4 shadow-md shrink-0">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight uppercase line-clamp-1">{test.title}</h1>
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest mt-1">{test.category} • {test.totalQuestions} Targets</p>
        </div>
        <div className="flex items-center gap-3 mt-4 md:mt-0 w-full md:w-auto">
          <div className={`flex items-center gap-2 text-xl font-black px-5 py-2 rounded-lg font-mono border justify-center ${isTimeCritical ? 'bg-destructive/10 text-destructive border-destructive/30 animate-pulse' : 'bg-card border-border/50 text-foreground shadow-inner'}`}>
            <Clock className={`h-5 w-5 ${isTimeCritical ? 'text-destructive' : 'text-muted-foreground'}`} />
            {formatTime(timeLeft)}
          </div>
          <Button variant="outline" size="icon" onClick={toggleFullscreen} className="shrink-0 h-11 w-11 border-border/50" title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}>
            {isFullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
          </Button>
          <Button variant="default" className="font-bold tracking-widest uppercase shrink-0 text-xs" onClick={() => setShowSubmitConfirm(true)} disabled={isSubmitting} data-testid="btn-init-submit">
            Abort & Submit
          </Button>
        </div>
      </div>

      {/* Section tabs */}
      {hasMultipleSections && (
        <div className="flex gap-2 mb-4 overflow-x-auto shrink-0 pb-1">
          {sections.map(section => (
            <button
              key={section}
              onClick={() => {
                setActiveSection(section);
                const firstIdx = test.questions.findIndex(q => q.subject === section);
                if (firstIdx !== -1) setCurrentQuestionIndex(firstIdx);
              }}
              className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-widest border whitespace-nowrap transition-colors ${effectiveSection === section ? 'bg-primary text-primary-foreground border-primary shadow-md' : 'bg-card border-border/50 text-muted-foreground hover:bg-muted/40'}`}
            >
              {section}
              <span className="ml-2 opacity-60">
                ({test.questions.filter(q => q.subject === section && answers[test.questions.indexOf(q)] !== null).length}/
                {test.questions.filter(q => q.subject === section).length})
              </span>
            </button>
          ))}
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-6 flex-1 min-h-0">
        {/* Main Question Area */}
        <Card className="flex-1 flex flex-col min-h-[400px] glass-card border-border/50 shadow-lg">
          <CardHeader className="border-b border-border/40 pb-4 bg-muted/5 shrink-0">
            <div className="flex justify-between items-center">
              <CardTitle className="text-sm font-bold uppercase tracking-widest text-muted-foreground">
                Target <span className="text-foreground text-lg ml-2">{currentQuestionIndex + 1} / {test.totalQuestions}</span>
                {hasMultipleSections && currentQuestion && (
                  <span className="ml-3 text-xs text-primary bg-primary/10 border border-primary/20 px-2 py-0.5 rounded-md">{currentQuestion.subject}</span>
                )}
              </CardTitle>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground hidden sm:block">
                  [←→] Nav  [1-4] Select  [M] Flag  [S] Skip
                </span>
                <Button variant="outline" size="sm" onClick={toggleReview} className={`font-bold tracking-wider uppercase text-[10px] h-8 transition-colors ${isMarked ? 'bg-orange-500/10 text-orange-500 border-orange-500/30 hover:bg-orange-500/20' : 'hover:bg-muted/50'}`} data-testid="btn-mark-review">
                  <Flag className={`h-3.5 w-3.5 mr-2 ${isMarked ? 'fill-orange-500/50' : ''}`} />
                  {isMarked ? 'Flagged' : 'Flag for Review'}
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="flex-1 overflow-y-auto p-6 md:p-10 bg-background/30">
            <div className="text-xl md:text-2xl mb-12 leading-relaxed font-medium text-foreground max-w-4xl">
              {currentQuestion.text}
            </div>

            <RadioGroup
              value={answers[currentQuestionIndex]?.toString() || ""}
              onValueChange={handleAnswer}
              className="space-y-4 max-w-4xl"
            >
              {currentQuestion.options.map((opt, i) => (
                <div key={i} className={`flex items-center space-x-4 rounded-xl border-2 p-5 cursor-pointer transition-all duration-200 ${answers[currentQuestionIndex] === i ? 'border-primary bg-primary/5 shadow-md shadow-primary/5' : 'border-border/50 bg-card hover:bg-muted/30 hover:border-border'}`}>
                  <RadioGroupItem value={i.toString()} id={`r${i}`} className={`w-5 h-5 ${answers[currentQuestionIndex] === i ? 'border-primary' : ''}`} />
                  <Label htmlFor={`r${i}`} className="flex-1 cursor-pointer text-base md:text-lg font-medium leading-snug">{opt}</Label>
                </div>
              ))}
            </RadioGroup>
          </CardContent>
          <CardFooter className="border-t border-border/40 p-4 bg-muted/5 flex justify-between shrink-0">
            <div className="flex gap-3">
              <Button variant="outline" className="font-bold uppercase tracking-wider text-xs h-10" onClick={() => goToQuestion(currentQuestionIndex - 1)} disabled={currentQuestionIndex === 0} data-testid="btn-prev-q">
                <ChevronLeft className="h-4 w-4 mr-1" /> Prev
              </Button>
              <Button variant="ghost" className="font-bold uppercase tracking-wider text-xs h-10 text-muted-foreground hover:text-destructive hover:bg-destructive/10" onClick={clearAnswer} disabled={!isAnswered} data-testid="btn-clear-q">
                Clear
              </Button>
            </div>
            <Button className="font-bold uppercase tracking-wider text-xs h-10 shadow-md" onClick={() => goToQuestion(currentQuestionIndex + 1)} disabled={currentQuestionIndex === test.totalQuestions - 1} data-testid="btn-next-q">
              Next Target <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          </CardFooter>
        </Card>

        {/* Navigation Sidebar */}
        <Card className="w-full lg:w-80 shrink-0 flex flex-col h-[300px] lg:h-full glass-card border-border/50 shadow-lg">
          <CardHeader className="pb-4 border-b border-border/40 bg-muted/5 shrink-0">
            <div className="flex justify-between items-center">
              <CardTitle className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Grid Matrix</CardTitle>
              <span className="text-xs font-bold text-foreground bg-muted px-2 py-1 rounded-md">{answeredCount} / {test.totalQuestions}</span>
            </div>
          </CardHeader>
          <CardContent className="flex-1 p-0 min-h-0">
            <ScrollArea className="h-full">
              <div className="p-5">
                <div className="grid grid-cols-5 gap-3">
                  {filteredIndices.map(i => {
                    const ans = answers[i];
                    const mark = markedForReview[i];
                    const isActive = i === currentQuestionIndex;
                    const isVisited = visited[i];

                    let bgClass = "bg-card border-border hover:bg-muted/50 text-muted-foreground";
                    if (isActive) {
                      bgClass = "border-blue-500 text-blue-500 bg-blue-500/10 font-bold ring-2 ring-blue-500/30";
                    } else if (ans !== null && mark) {
                      bgClass = "bg-primary text-primary-foreground border-primary relative overflow-hidden font-bold shadow-md shadow-primary/20";
                    } else if (ans !== null) {
                      bgClass = "bg-emerald-500/15 text-emerald-500 border-emerald-500/40 font-bold";
                    } else if (mark) {
                      bgClass = "bg-orange-500/10 text-orange-500 border-orange-500/30 font-bold";
                    } else if (isVisited) {
                      bgClass = "bg-slate-500/10 text-slate-400 border-slate-500/25 font-medium";
                    }

                    return (
                      <Button
                        key={i}
                        variant="outline"
                        className={`h-11 w-full p-0 font-mono text-sm transition-all duration-200 ${bgClass}`}
                        onClick={() => goToQuestion(i)}
                        data-testid={`btn-nav-q-${i}`}
                      >
                        {i + 1}
                        {ans !== null && mark && (
                          <div className="absolute top-0 right-0 w-3 h-3 bg-orange-500" style={{ clipPath: 'polygon(100% 0, 0 0, 100% 100%)' }} />
                        )}
                      </Button>
                    );
                  })}
                </div>
              </div>
            </ScrollArea>
          </CardContent>
          <CardFooter className="border-t border-border/40 p-4 bg-muted/5 flex flex-col gap-3 shrink-0">
            <div className="grid grid-cols-2 gap-2 w-full text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
              <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-sm bg-emerald-500/15 border border-emerald-500/40" /> Answered</div>
              <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-sm bg-orange-500/15 border border-orange-500/30" /> Flagged</div>
              <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-sm bg-slate-500/10 border border-slate-500/25" /> Skipped</div>
              <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-sm bg-blue-500/10 border border-blue-500" /> Current</div>
            </div>
          </CardFooter>
        </Card>
      </div>

      <AlertDialog open={showSubmitConfirm} onOpenChange={setShowSubmitConfirm}>
        <AlertDialogContent className="glass-card border-border/50">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-xl font-extrabold tracking-tight">
              <ShieldAlert className="h-6 w-6 text-primary" /> End Operation?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-base font-medium mt-2">
              You have answered {answeredCount} out of {test.totalQuestions} questions. Are you sure you want to submit? This action cannot be reversed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-6">
            <AlertDialogCancel className="font-bold uppercase tracking-wider text-xs">Resume</AlertDialogCancel>
            <AlertDialogAction onClick={handleSubmit} className="font-bold uppercase tracking-wider text-xs" data-testid="btn-confirm-submit">Confirm Submit</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
