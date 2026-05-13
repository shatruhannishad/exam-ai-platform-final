import { useGetMockTest, useSubmitResult, getGetMockTestQueryKey } from "@workspace/api-client-react";
import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Clock, Flag, ChevronLeft, ChevronRight, CheckCircle2, ShieldAlert } from "lucide-react";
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
  AlertDialogTrigger,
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
  const [timeLeft, setTimeLeft] = useState(0);
  const [timeTaken, setTimeTaken] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);

  useEffect(() => {
    if (test && answers.length === 0) {
      setAnswers(new Array(test.totalQuestions).fill(null));
      setMarkedForReview(new Array(test.totalQuestions).fill(false));
      setTimeLeft(test.duration * 60);
    }
  }, [test, answers.length]);

  useEffect(() => {
    if (timeLeft > 0 && !isSubmitting) {
      const timer = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            clearInterval(timer);
            handleSubmit();
            return 0;
          }
          return prev - 1;
        });
        setTimeTaken(prev => prev + 1);
      }, 1000);
      return () => clearInterval(timer);
    }
    return undefined;
  }, [timeLeft, isSubmitting]);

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

  const toggleReview = () => {
    const newMarked = [...markedForReview];
    newMarked[currentQuestionIndex] = !newMarked[currentQuestionIndex];
    setMarkedForReview(newMarked);
  };

  const handleSubmit = async () => {
    if (!test || !user) return;
    setIsSubmitting(true);
    setShowSubmitConfirm(false);
    
    try {
      const result = await submitResult.mutateAsync({
        data: {
          userId: user.uid,
          mockTestId: test.id,
          answers: answers,
          timeTaken: Math.min(timeTaken, test.duration * 60)
        }
      });
      toast({ title: "Operation Concluded", description: "Telemetry data uploaded." });
      setLocation(`/results/${result.id}`);
    } catch (error: any) {
      toast({ variant: "destructive", title: "Upload Failed", description: error.message || "Data transmission error." });
      setIsSubmitting(false);
    }
  };

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h > 0 ? h + ':' : ''}${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  if (isLoading || !test) {
    return (
      <div className="container max-w-screen-2xl py-8 flex flex-col md:flex-row gap-6 h-[calc(100vh-4rem)]">
        <Skeleton className="flex-1 rounded-xl glass-card" />
        <Skeleton className="w-full md:w-80 rounded-xl glass-card shrink-0" />
      </div>
    );
  }

  const currentQuestion = test.questions[currentQuestionIndex];
  const isAnswered = answers[currentQuestionIndex] !== null;
  const isMarked = markedForReview[currentQuestionIndex];
  const answeredCount = answers.filter(a => a !== null).length;
  const isTimeCritical = timeLeft < 60;

  return (
    <div className="container max-w-screen-2xl py-6 h-[calc(100vh-4rem)] flex flex-col">
      <div className="flex flex-col md:flex-row justify-between items-center mb-6 glass-card bg-card/60 border-border/50 rounded-xl p-4 shadow-md shrink-0">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight uppercase line-clamp-1">{test.title}</h1>
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest mt-1">{test.category} • {test.totalQuestions} Targets</p>
        </div>
        <div className="flex items-center gap-4 mt-4 md:mt-0 w-full md:w-auto">
          <div className={`flex items-center gap-2 text-xl font-black px-6 py-2 rounded-lg font-mono border w-full md:w-auto justify-center ${isTimeCritical ? 'bg-destructive/10 text-destructive border-destructive/30 animate-pulse' : 'bg-card border-border/50 text-foreground shadow-inner'}`}>
            <Clock className={`h-5 w-5 ${isTimeCritical ? 'text-destructive' : 'text-muted-foreground'}`} />
            {formatTime(timeLeft)}
          </div>
          <Button variant="default" className="font-bold tracking-widest uppercase shrink-0" onClick={() => setShowSubmitConfirm(true)} disabled={isSubmitting} data-testid="btn-init-submit">
            Abort & Submit
          </Button>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-6 flex-1 min-h-0">
        {/* Main Question Area */}
        <Card className="flex-1 flex flex-col min-h-[400px] glass-card border-border/50 shadow-lg">
          <CardHeader className="border-b border-border/40 pb-4 bg-muted/5 shrink-0">
            <div className="flex justify-between items-center">
              <CardTitle className="text-sm font-bold uppercase tracking-widest text-muted-foreground">
                Target <span className="text-foreground text-lg ml-2">{currentQuestionIndex + 1} / {test.totalQuestions}</span>
              </CardTitle>
              <Button variant="outline" size="sm" onClick={toggleReview} className={`font-bold tracking-wider uppercase text-[10px] h-8 transition-colors ${isMarked ? 'bg-orange-500/10 text-orange-500 border-orange-500/30 hover:bg-orange-500/20' : 'hover:bg-muted/50'}`} data-testid="btn-mark-review">
                <Flag className={`h-3.5 w-3.5 mr-2 ${isMarked ? 'fill-orange-500/50' : ''}`} />
                {isMarked ? 'Flagged' : 'Flag for Review'}
              </Button>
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
              <Button variant="outline" className="font-bold uppercase tracking-wider text-xs h-10" onClick={() => setCurrentQuestionIndex(prev => Math.max(0, prev - 1))} disabled={currentQuestionIndex === 0} data-testid="btn-prev-q">
                <ChevronLeft className="h-4 w-4 mr-1" /> Prev
              </Button>
              <Button variant="ghost" className="font-bold uppercase tracking-wider text-xs h-10 text-muted-foreground hover:text-destructive hover:bg-destructive/10" onClick={clearAnswer} disabled={answers[currentQuestionIndex] === null} data-testid="btn-clear-q">
                Clear
              </Button>
            </div>
            <Button className="font-bold uppercase tracking-wider text-xs h-10 shadow-md" onClick={() => setCurrentQuestionIndex(prev => Math.min(test.totalQuestions - 1, prev + 1))} disabled={currentQuestionIndex === test.totalQuestions - 1} data-testid="btn-next-q">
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
                  {test.questions.map((_, i) => {
                    const ans = answers[i];
                    const mark = markedForReview[i];
                    const isActive = i === currentQuestionIndex;
                    
                    let bgClass = "bg-card border-border hover:bg-muted/50 text-muted-foreground";
                    if (ans !== null && mark) bgClass = "bg-primary text-primary-foreground border-primary relative overflow-hidden font-bold shadow-md shadow-primary/20";
                    else if (ans !== null) bgClass = "bg-emerald-500/10 text-emerald-500 border-emerald-500/30 font-bold";
                    else if (mark) bgClass = "bg-orange-500/10 text-orange-500 border-orange-500/30 font-bold";
                    else if (isActive) bgClass = "border-primary text-foreground bg-primary/5 font-bold";

                    return (
                      <Button
                        key={i}
                        variant="outline"
                        className={`h-11 w-full p-0 font-mono text-sm transition-all duration-200 ${bgClass}`}
                        onClick={() => setCurrentQuestionIndex(i)}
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
          <CardFooter className="border-t border-border/40 p-5 bg-muted/5 flex flex-col gap-3 shrink-0">
            <div className="grid grid-cols-2 gap-3 w-full text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
              <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-sm bg-emerald-500/20 border border-emerald-500/50" /> Secured</div>
              <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-sm bg-orange-500/20 border border-orange-500/50" /> Flagged</div>
              <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-sm bg-primary border border-primary relative"><div className="absolute top-0 right-0 w-1.5 h-1.5 bg-orange-500" style={{ clipPath: 'polygon(100% 0, 0 0, 100% 100%)' }}/></div> Sec + Flag</div>
              <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-sm bg-card border border-border" /> Pending</div>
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
              You have secured {answeredCount} out of {test.totalQuestions} targets. Are you sure you want to conclude telemetry upload? This action cannot be reversed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-6">
            <AlertDialogCancel className="font-bold uppercase tracking-wider text-xs">Resume</AlertDialogCancel>
            <AlertDialogAction onClick={handleSubmit} className="font-bold uppercase tracking-wider text-xs" data-testid="btn-confirm-submit">Confirm Upload</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
