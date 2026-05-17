import { useGetMockTest, useSubmitResult, getGetMockTestQueryKey } from "@workspace/api-client-react";
import { PageMeta } from "@/components/PageMeta";
import { storeAchievementPopup } from "@/components/AchievementPopup";
import AiDoubtChat from "@/components/AiDoubtChat";
import { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useLocation } from "wouter";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import {
  Clock, Flag, ChevronLeft, ChevronRight,
  Maximize, Minimize, ShieldAlert, AlertTriangle,
  LayoutGrid, X, CheckCircle2,
} from "lucide-react";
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
import { motion, AnimatePresence } from "framer-motion";
import { UpgradePrompt } from "@/components/UpgradePrompt";

export default function Exam() {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();

  const { data: test, isLoading, error } = useGetMockTest(id || '', {
    query: { enabled: !!id, queryKey: getGetMockTestQueryKey(id || '') }
  });

  const errorStatus = (error as { status?: number } | null)?.status;
  const isPremiumGate = errorStatus === 403;
  const isAuthGate = errorStatus === 401;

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
  const [showMobileGrid, setShowMobileGrid] = useState(false);
  const [hasResumed, setHasResumed] = useState(false);

  const currentQIdxRef = useRef(0);
  const timeSpentRef = useRef<Record<string, number>>({});
  const isSubmittingRef = useRef(false);
  const testRef = useRef(test);
  const userRef = useRef(user);
  const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const STORAGE_KEY = id ? `examai_attempt_v2_${id}` : null;

  useEffect(() => { testRef.current = test; }, [test]);
  useEffect(() => { userRef.current = user; }, [user]);
  useEffect(() => { currentQIdxRef.current = currentQuestionIndex; }, [currentQuestionIndex]);
  useEffect(() => { isSubmittingRef.current = isSubmitting; }, [isSubmitting]);

  // Init — check localStorage for resume, fall back to fresh start
  useEffect(() => {
    if (test && !initialized) {
      const freshTimeSpent: Record<string, number> = {};
      test.questions.forEach(q => { freshTimeSpent[q.id] = 0; });

      if (STORAGE_KEY) {
        try {
          const raw = localStorage.getItem(STORAGE_KEY);
          if (raw) {
            const s = JSON.parse(raw) as {
              mockTestId?: string;
              answers?: (number | null)[];
              markedForReview?: boolean[];
              visited?: boolean[];
              timeLeft?: number;
              timeTaken?: number;
              timeSpentPerQuestion?: Record<string, number>;
              currentIndex?: number;
            };
            // Reject state saved for a different test
            if (s.mockTestId && s.mockTestId !== test.id) {
              try { localStorage.removeItem(STORAGE_KEY); } catch {}
            } else if (
              Array.isArray(s.answers) &&
              s.answers.length === test.totalQuestions &&
              typeof s.timeLeft === 'number' &&
              s.timeLeft > 5
            ) {
              setAnswers(s.answers);
              setMarkedForReview(s.markedForReview || new Array(test.totalQuestions).fill(false));
              setVisited(s.visited || new Array(test.totalQuestions).fill(false));
              setTimeLeft(s.timeLeft);
              setTimeTaken(s.timeTaken || 0);
              timeSpentRef.current = { ...freshTimeSpent, ...(s.timeSpentPerQuestion || {}) };
              // Clamp against actual questions array length to prevent out-of-bounds
              const maxIdx = test.questions.length - 1;
              const savedIdx = Math.max(0, Math.min(s.currentIndex ?? 0, maxIdx));
              setCurrentQuestionIndex(savedIdx);
              if (test.questions[savedIdx]) {
                setActiveSection(test.questions[savedIdx].subject);
              }
              setHasResumed(true);
              setInitialized(true);
              return;
            }
          }
        } catch {
          try { localStorage.removeItem(STORAGE_KEY); } catch {}
        }
      }

      setAnswers(new Array(test.totalQuestions).fill(null));
      setMarkedForReview(new Array(test.totalQuestions).fill(false));
      setVisited(new Array(test.totalQuestions).fill(false));
      setTimeLeft(test.duration * 60);
      timeSpentRef.current = freshTimeSpent;
      setInitialized(true);
    }
  }, [test, initialized, STORAGE_KEY]);

  // Resume toast — fires once after init
  useEffect(() => {
    if (hasResumed) {
      toast({ title: "Test Resumed", description: "Your progress has been restored from your last session." });
      setHasResumed(false);
    }
  }, [hasResumed, toast]);

  // Auto-save — debounced 500ms on every state change
  useEffect(() => {
    if (!initialized || !STORAGE_KEY) return;
    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    autoSaveTimerRef.current = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
          mockTestId: testRef.current?.id,
          answers,
          markedForReview,
          visited,
          timeLeft,
          timeTaken,
          timeSpentPerQuestion: timeSpentRef.current,
          currentIndex: currentQuestionIndex,
          savedAt: Date.now(),
        }));
      } catch {}
    }, 500);
    return () => {
      if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    };
  }, [answers, markedForReview, visited, timeLeft, initialized, currentQuestionIndex, STORAGE_KEY, timeTaken]);

  const handleSubmitRef = useRef<(() => Promise<void>) | undefined>(undefined);

  const handleSubmit = useCallback(async () => {
    const t = testRef.current;
    const u = userRef.current;
    if (!t || !u) return;
    setIsSubmitting(true);
    isSubmittingRef.current = true;
    setShowSubmitConfirm(false);

    // Clear saved state on submit
    if (STORAGE_KEY) {
      try { localStorage.removeItem(STORAGE_KEY); } catch {}
    }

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
      toast({ title: "Submitted", description: "Your answers have been saved." });
      setLocation(`/results/${result.id}`);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "Submission failed.";
      toast({ variant: "destructive", title: "Submit Failed", description: msg });
      setIsSubmitting(false);
      isSubmittingRef.current = false;
    }
  }, [answers, timeTaken, submitResult, toast, setLocation, STORAGE_KEY]);

  useEffect(() => { handleSubmitRef.current = handleSubmit; }, [handleSubmit]);

  // Timer countdown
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

  // Mark question as visited on navigation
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
    setShowMobileGrid(false);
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

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowRight') { e.preventDefault(); goToQuestion(currentQIdxRef.current + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); goToQuestion(currentQIdxRef.current - 1); }
      else if (['1', '2', '3', '4'].includes(e.key)) {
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
      } else if (e.key === 's' || e.key === 'S') { e.preventDefault(); skipQuestion(); }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [goToQuestion, skipQuestion]);

  // Fullscreen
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

  // ─── Auth & loading gates ───────────────────────────────────────────────────

  if (isAuthGate) {
    return (
      <div className="container max-w-screen-2xl py-12 flex items-center justify-center min-h-[60vh]">
        <div className="w-full max-w-md text-center space-y-4">
          <p className="text-muted-foreground">You need to sign in to access this test.</p>
          <a href="/login"><Button className="font-bold">Sign In</Button></a>
        </div>
      </div>
    );
  }

  if (isPremiumGate) {
    return (
      <div className="container max-w-screen-2xl py-12 flex items-center justify-center min-h-[60vh]">
        <UpgradePrompt feature="premium-mock-tests" className="w-full max-w-md" />
      </div>
    );
  }

  if (isLoading || !test || !initialized) {
    return (
      <div className="container max-w-screen-2xl py-4 md:py-8 flex flex-col md:flex-row gap-4 md:gap-6 h-[calc(100dvh-4rem)]">
        <Skeleton className="flex-1 rounded-xl" />
        <Skeleton className="hidden md:block w-80 rounded-xl shrink-0" />
      </div>
    );
  }

  const sections = Array.from(new Set(test.questions.map(q => q.subject)));
  const hasMultipleSections = sections.length > 1;
  const effectiveSection = activeSection ?? sections[0] ?? null;

  const filteredIndices = hasMultipleSections && effectiveSection
    ? test.questions.reduce<number[]>((acc, q, i) => { if (q.subject === effectiveSection) acc.push(i); return acc; }, [])
    : test.questions.map((_, i) => i);

  // Safety clamp — defends against any stale index surviving into render
  const safeQuestionIndex = Math.min(
    Math.max(0, currentQuestionIndex),
    test.questions.length - 1
  );
  const currentQuestion = test.questions[safeQuestionIndex];

  // If the question is still undefined after clamping, the questions array is empty.
  // Show the loading skeleton rather than crashing.
  if (!currentQuestion) {
    return (
      <div className="container max-w-screen-2xl py-4 md:py-8 flex flex-col md:flex-row gap-4 md:gap-6 h-[calc(100dvh-4rem)]">
        <Skeleton className="flex-1 rounded-xl" />
        <Skeleton className="hidden md:block w-80 rounded-xl shrink-0" />
      </div>
    );
  }

  const isAnswered = answers[safeQuestionIndex] !== null;
  const isMarked = markedForReview[safeQuestionIndex];
  const answeredCount = answers.filter(a => a !== null).length;
  const markedCount = markedForReview.filter(Boolean).length;
  const isTimeCritical = timeLeft < 60;
  const isTimeWarning = timeLeft >= 60 && timeLeft < 300;
  const timeProgress = Math.max(0, (timeLeft / (test.duration * 60)) * 100);

  const getQuestionButtonClass = (i: number) => {
    const ans = answers[i];
    const mark = markedForReview[i];
    const isActive = i === currentQuestionIndex;
    const isVisited = visited[i];
    if (isActive) return "border-violet-500 text-violet-400 bg-violet-500/10 font-bold ring-2 ring-violet-500/25";
    if (ans !== null && mark) return "bg-primary text-primary-foreground border-primary relative overflow-hidden font-bold shadow-sm shadow-primary/20";
    if (ans !== null) return "bg-emerald-500/15 text-emerald-400 border-emerald-500/40 font-bold";
    if (mark) return "bg-orange-500/10 text-orange-400 border-orange-500/30 font-bold";
    if (isVisited) return "bg-slate-500/10 text-slate-400 border-slate-500/25 font-medium";
    return "bg-card border-border hover:bg-muted/50 text-muted-foreground";
  };

  return (
    <div className="container max-w-screen-2xl py-3 md:py-4 h-[calc(100dvh-3.5rem)] flex flex-col gap-0">
      <PageMeta
        title={`${test.title} — Mock Test`}
        description={`Take the ${test.title} mock test on ExamAI. ${test.totalQuestions} questions, ${test.duration} minutes, timed MCQ with instant results.`}
      />

      {/* ─── Fullscreen warning overlay ─── */}
      {showFullscreenWarning && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="glass-card border-2 border-destructive/50 rounded-2xl p-8 md:p-10 max-w-md w-full text-center shadow-2xl">
            <AlertTriangle className="h-12 w-12 md:h-14 md:w-14 text-destructive mx-auto mb-4" />
            <h2 className="text-xl md:text-2xl font-extrabold tracking-tight text-destructive mb-2 uppercase">Fullscreen Exited</h2>
            <p className="text-muted-foreground font-medium mb-6 text-sm md:text-base">
              You have exited fullscreen mode. Return to fullscreen to continue without interruption.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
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

      {/* ─── Sticky header ─── */}
      <div className="shrink-0">
        <div className="flex items-center justify-between glass-card bg-card/60 border-border/50 rounded-xl px-4 py-3 shadow-md gap-3">
          <div className="flex-1 min-w-0">
            <h1 className="text-base md:text-lg font-extrabold tracking-tight uppercase line-clamp-1">{test.title}</h1>
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mt-0.5 hidden sm:block">
              {test.category} • {test.totalQuestions} Qs • {answeredCount} answered
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {/* Timer pill */}
            <div className={`flex items-center gap-1.5 text-base md:text-xl font-black px-3 md:px-5 py-2 rounded-lg font-mono border transition-all duration-300 ${
              isTimeCritical
                ? 'bg-destructive/10 text-destructive border-destructive/30 animate-pulse'
                : isTimeWarning
                  ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                  : 'bg-card border-border/50 text-foreground shadow-inner'
            }`}>
              <Clock className={`h-4 w-4 ${isTimeCritical ? 'text-destructive' : isTimeWarning ? 'text-amber-400' : 'text-muted-foreground'}`} />
              {formatTime(timeLeft)}
            </div>
            <Button
              variant="outline"
              size="icon"
              onClick={toggleFullscreen}
              className="hidden md:flex shrink-0 h-10 w-10 border-border/50"
              title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
            >
              {isFullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
            </Button>
            <Button
              variant="default"
              className="font-bold tracking-widest uppercase shrink-0 text-[10px] h-9 md:h-10 px-3 md:px-4"
              onClick={() => setShowSubmitConfirm(true)}
              disabled={isSubmitting}
              data-testid="btn-init-submit"
            >
              <span className="hidden sm:inline">End &amp; </span>Submit
            </Button>
          </div>
        </div>

        {/* Time progress bar — sticky under header */}
        <div className="w-full h-1 bg-border/20 rounded-b-full overflow-hidden">
          <motion.div
            className={`h-full transition-all duration-1000 ease-linear ${
              isTimeCritical ? 'bg-destructive' : isTimeWarning ? 'bg-amber-500' : 'bg-primary'
            }`}
            style={{ width: `${timeProgress}%` }}
          />
        </div>
      </div>

      {/* ─── Section tabs ─── */}
      {hasMultipleSections && (
        <div className="flex gap-2 mt-2 overflow-x-auto shrink-0 pb-1">
          {sections.map(section => {
            const sectionAnswered = test.questions.filter(
              (q, qi) => q.subject === section && answers[qi] !== null
            ).length;
            const sectionTotal = test.questions.filter(q => q.subject === section).length;
            return (
              <button
                key={section}
                onClick={() => {
                  setActiveSection(section);
                  const firstIdx = test.questions.findIndex(q => q.subject === section);
                  if (firstIdx !== -1) setCurrentQuestionIndex(firstIdx);
                }}
                className={`px-3 md:px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-widest border whitespace-nowrap transition-colors ${effectiveSection === section ? 'bg-primary text-primary-foreground border-primary shadow-md' : 'bg-card border-border/50 text-muted-foreground hover:bg-muted/40'}`}
              >
                {section}
                <span className="ml-2 opacity-60">({sectionAnswered}/{sectionTotal})</span>
              </button>
            );
          })}
        </div>
      )}

      {/* ─── Main layout ─── */}
      <div className="flex flex-col lg:flex-row gap-3 md:gap-4 flex-1 min-h-0 mt-3">

        {/* Question card */}
        <Card className="flex-1 flex flex-col min-h-0 glass-card border-border/50 shadow-lg">
          <CardHeader className="border-b border-border/40 pb-3 bg-muted/5 shrink-0">
            <div className="flex justify-between items-center gap-2">
              <CardTitle className="text-sm font-bold uppercase tracking-widest text-muted-foreground">
                Q <span className="text-foreground text-lg ml-1">{currentQuestionIndex + 1}</span>
                <span className="text-muted-foreground">/{test.totalQuestions}</span>
                {hasMultipleSections && currentQuestion && (
                  <span className="ml-3 text-xs text-primary bg-primary/10 border border-primary/20 px-2 py-0.5 rounded-md">{currentQuestion.subject}</span>
                )}
              </CardTitle>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground hidden lg:block">
                  [←→] Nav · [1–4] Select · [M] Flag · [S] Skip
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={toggleReview}
                  className={`font-bold tracking-wider uppercase text-[10px] h-8 transition-colors ${isMarked ? 'bg-orange-500/10 text-orange-500 border-orange-500/30 hover:bg-orange-500/20' : 'hover:bg-muted/50'}`}
                  data-testid="btn-mark-review"
                >
                  <Flag className={`h-3.5 w-3.5 mr-1.5 ${isMarked ? 'fill-orange-500/50' : ''}`} />
                  <span className="hidden sm:inline">{isMarked ? 'Flagged' : 'Flag'}</span>
                  <span className="sm:hidden">{isMarked ? '★' : '⚐'}</span>
                </Button>
              </div>
            </div>
          </CardHeader>

          <CardContent className="flex-1 overflow-y-auto p-4 md:p-8 lg:p-10 bg-background/30">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentQuestionIndex}
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.15, ease: "easeOut" }}
              >
                <div className="text-lg md:text-xl lg:text-2xl mb-8 md:mb-10 leading-relaxed font-medium text-foreground max-w-4xl">
                  {currentQuestion.text}
                </div>

                <RadioGroup
                  value={answers[currentQuestionIndex]?.toString() || ""}
                  onValueChange={handleAnswer}
                  className="space-y-3 md:space-y-4 max-w-4xl"
                >
                  {currentQuestion.options.map((opt, i) => (
                    <div
                      key={i}
                      className={`flex items-center space-x-3 md:space-x-4 rounded-xl border-2 px-4 py-4 md:p-5 cursor-pointer transition-all duration-200 active:scale-[0.99] group ${
                        answers[currentQuestionIndex] === i
                          ? 'border-primary bg-primary/5 shadow-md shadow-primary/5'
                          : 'border-border/50 bg-card hover:bg-muted/30 hover:border-primary/30'
                      }`}
                      onClick={() => handleAnswer(i.toString())}
                    >
                      <RadioGroupItem value={i.toString()} id={`r${i}`} className={`w-5 h-5 shrink-0 ${answers[currentQuestionIndex] === i ? 'border-primary' : ''}`} />
                      <Label htmlFor={`r${i}`} className="flex-1 cursor-pointer leading-snug">
                        <span className="text-muted-foreground mr-2 font-mono text-sm font-bold">{String.fromCharCode(65 + i)}.</span>
                        <span className="text-base md:text-lg font-medium">{opt}</span>
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
              </motion.div>
            </AnimatePresence>
          </CardContent>

          <CardFooter className="border-t border-border/40 p-3 md:p-4 bg-muted/5 flex justify-between shrink-0 gap-2">
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="font-bold uppercase tracking-wider text-[10px] h-10 px-3 md:px-4"
                onClick={() => goToQuestion(currentQuestionIndex - 1)}
                disabled={currentQuestionIndex === 0}
                data-testid="btn-prev-q"
              >
                <ChevronLeft className="h-4 w-4 mr-1" /> Prev
              </Button>
              <Button
                variant="ghost"
                className="font-bold uppercase tracking-wider text-[10px] h-10 text-muted-foreground hover:text-destructive hover:bg-destructive/10 hidden sm:inline-flex"
                onClick={clearAnswer}
                disabled={!isAnswered}
                data-testid="btn-clear-q"
              >
                Clear
              </Button>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                className="lg:hidden font-bold tracking-wider uppercase text-[10px] h-10 gap-1.5 border-primary/30 text-primary hover:bg-primary/10"
                onClick={() => setShowMobileGrid(true)}
              >
                <LayoutGrid className="h-4 w-4" />
                <span>{answeredCount}/{test.totalQuestions}</span>
              </Button>
              <Button
                className="font-bold uppercase tracking-wider text-[10px] h-10 shadow-md px-3 md:px-4"
                onClick={() => goToQuestion(currentQuestionIndex + 1)}
                disabled={currentQuestionIndex === test.totalQuestions - 1}
                data-testid="btn-next-q"
              >
                Next <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          </CardFooter>
        </Card>

        {/* ─── Desktop Question Palette Sidebar ─── */}
        <Card className="hidden lg:flex w-72 xl:w-80 shrink-0 flex-col h-full glass-card border-border/50 shadow-lg">
          <CardHeader className="pb-3 border-b border-border/40 bg-muted/5 shrink-0">
            <div className="flex justify-between items-center mb-2">
              <CardTitle className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Question Palette</CardTitle>
              <span className="text-xs font-bold text-foreground bg-muted px-2 py-0.5 rounded">{answeredCount}/{test.totalQuestions}</span>
            </div>
            {/* Answered progress bar */}
            <div className="h-1.5 bg-border/30 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-primary rounded-full"
                initial={false}
                animate={{ width: `${(answeredCount / test.totalQuestions) * 100}%` }}
                transition={{ duration: 0.4 }}
              />
            </div>
          </CardHeader>

          <CardContent className="flex-1 p-0 min-h-0">
            <ScrollArea className="h-full">
              <div className="p-4">
                <div className="grid grid-cols-5 gap-2.5">
                  {filteredIndices.map(i => (
                    <Button
                      key={i}
                      variant="outline"
                      className={`h-11 w-full p-0 font-mono text-sm transition-all duration-200 relative ${getQuestionButtonClass(i)}`}
                      onClick={() => goToQuestion(i)}
                      data-testid={`btn-nav-q-${i}`}
                    >
                      {i + 1}
                      {answers[i] !== null && markedForReview[i] && (
                        <div className="absolute top-0 right-0 w-2.5 h-2.5 bg-orange-500" style={{ clipPath: 'polygon(100% 0, 0 0, 100% 100%)' }} />
                      )}
                    </Button>
                  ))}
                </div>
              </div>
            </ScrollArea>
          </CardContent>

          <CardFooter className="border-t border-border/40 p-4 bg-muted/5 flex flex-col gap-3 shrink-0">
            {/* Stats summary */}
            <div className="grid grid-cols-3 gap-2 w-full">
              <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-lg p-2 text-center">
                <div className="text-emerald-400 font-black font-mono text-base leading-none">{answeredCount}</div>
                <div className="text-[9px] text-muted-foreground uppercase tracking-widest mt-0.5">Done</div>
              </div>
              <div className="bg-orange-500/10 border border-orange-500/20 rounded-lg p-2 text-center">
                <div className="text-orange-400 font-black font-mono text-base leading-none">{markedCount}</div>
                <div className="text-[9px] text-muted-foreground uppercase tracking-widest mt-0.5">Flagged</div>
              </div>
              <div className="bg-muted/20 border border-border/30 rounded-lg p-2 text-center">
                <div className="text-muted-foreground font-black font-mono text-base leading-none">{test.totalQuestions - answeredCount}</div>
                <div className="text-[9px] text-muted-foreground uppercase tracking-widest mt-0.5">Left</div>
              </div>
            </div>
            {/* Legend */}
            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 w-full text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
              <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-sm bg-emerald-500/15 border border-emerald-500/40 shrink-0" /> Answered</div>
              <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-sm bg-orange-500/15 border border-orange-500/30 shrink-0" /> Flagged</div>
              <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-sm bg-slate-500/10 border border-slate-500/25 shrink-0" /> Visited</div>
              <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-sm bg-violet-500/10 border border-violet-500 shrink-0" /> Current</div>
            </div>
            <Button
              variant="default"
              className="w-full font-bold uppercase tracking-wider text-[10px] h-10 shadow-md"
              onClick={() => setShowSubmitConfirm(true)}
              disabled={isSubmitting}
            >
              <CheckCircle2 className="h-4 w-4 mr-2" /> End &amp; Submit Test
            </Button>
          </CardFooter>
        </Card>
      </div>

      {/* ─── Mobile Palette Bottom Sheet ─── */}
      <AnimatePresence>
        {showMobileGrid && (
          <>
            <motion.div
              key="backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
              onClick={() => setShowMobileGrid(false)}
            />
            <motion.div
              key="sheet"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 420, damping: 38 }}
              className="fixed inset-x-0 bottom-0 z-50 lg:hidden bg-background border-t border-border/50 rounded-t-2xl shadow-2xl"
              style={{ maxHeight: "72dvh" }}
            >
              <div className="flex justify-between items-center px-5 py-4 border-b border-border/40 shrink-0">
                <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Question Palette</span>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold text-foreground bg-muted px-2 py-0.5 rounded">{answeredCount}/{test.totalQuestions}</span>
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setShowMobileGrid(false)}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <div className="h-1 bg-border/20">
                <div className="h-full bg-primary transition-all duration-500" style={{ width: `${(answeredCount / test.totalQuestions) * 100}%` }} />
              </div>

              {hasMultipleSections && (
                <div className="flex gap-2 overflow-x-auto px-4 pt-3 pb-0">
                  {sections.map(section => (
                    <button
                      key={section}
                      onClick={() => setActiveSection(section)}
                      className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-widest border whitespace-nowrap transition-colors ${effectiveSection === section ? 'bg-primary text-primary-foreground border-primary' : 'bg-card border-border/50 text-muted-foreground'}`}
                    >
                      {section}
                    </button>
                  ))}
                </div>
              )}

              <div className="overflow-y-auto p-4" style={{ maxHeight: "calc(72dvh - 140px)" }}>
                <div className="grid grid-cols-6 gap-2 mb-4">
                  {filteredIndices.map(i => (
                    <Button
                      key={i}
                      variant="outline"
                      className={`h-11 w-full p-0 font-mono text-sm transition-all duration-150 active:scale-95 relative ${getQuestionButtonClass(i)}`}
                      onClick={() => goToQuestion(i)}
                    >
                      {i + 1}
                      {answers[i] !== null && markedForReview[i] && (
                        <div className="absolute top-0 right-0 w-2.5 h-2.5 bg-orange-500" style={{ clipPath: 'polygon(100% 0, 0 0, 100% 100%)' }} />
                      )}
                    </Button>
                  ))}
                </div>

                <div className="grid grid-cols-3 gap-2 mb-3">
                  <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-lg p-2 text-center">
                    <div className="text-emerald-400 font-black font-mono">{answeredCount}</div>
                    <div className="text-[9px] text-muted-foreground uppercase tracking-widest">Answered</div>
                  </div>
                  <div className="bg-orange-500/10 border border-orange-500/20 rounded-lg p-2 text-center">
                    <div className="text-orange-400 font-black font-mono">{markedCount}</div>
                    <div className="text-[9px] text-muted-foreground uppercase tracking-widest">Flagged</div>
                  </div>
                  <div className="bg-muted/20 border border-border/30 rounded-lg p-2 text-center">
                    <div className="text-muted-foreground font-black font-mono">{test.totalQuestions - answeredCount}</div>
                    <div className="text-[9px] text-muted-foreground uppercase tracking-widest">Left</div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground border-t border-border/30 pt-3">
                  <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-sm bg-emerald-500/15 border border-emerald-500/40" /> Answered</div>
                  <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-sm bg-orange-500/15 border border-orange-500/30" /> Flagged</div>
                  <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-sm bg-slate-500/10 border border-slate-500/25" /> Visited</div>
                  <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-sm bg-violet-500/10 border border-violet-500" /> Current</div>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* ─── Submit Confirm Dialog ─── */}
      <AlertDialog open={showSubmitConfirm} onOpenChange={setShowSubmitConfirm}>
        <AlertDialogContent className="glass-card border-border/50 mx-4 max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-xl font-extrabold tracking-tight">
              <ShieldAlert className="h-6 w-6 text-primary" /> Submit Test?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-base font-medium mt-2 space-y-1">
              <span>You have answered <span className="font-black text-foreground">{answeredCount}</span> out of <span className="font-black text-foreground">{test.totalQuestions}</span> questions.</span>
              {test.totalQuestions - answeredCount > 0 && (
                <span className="block text-amber-400 font-semibold text-sm mt-1">
                  {test.totalQuestions - answeredCount} question{test.totalQuestions - answeredCount !== 1 ? 's' : ''} unanswered.
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-6 flex-col sm:flex-row gap-2">
            <AlertDialogCancel className="font-bold uppercase tracking-wider text-xs">Resume Test</AlertDialogCancel>
            <AlertDialogAction onClick={handleSubmit} className="font-bold uppercase tracking-wider text-xs" data-testid="btn-confirm-submit">
              Confirm &amp; Submit
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AiDoubtChat
        questionContext={{
          questionText: currentQuestion.text,
          subject: currentQuestion.subject,
          options: currentQuestion.options,
        }}
        storageKey={`exam-${id ?? "demo"}`}
        bottomOffset="bottom-6"
      />
    </div>
  );
}
