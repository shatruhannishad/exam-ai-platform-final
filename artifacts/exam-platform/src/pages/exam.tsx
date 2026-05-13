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
import { Clock, Flag, ChevronLeft, ChevronRight, CheckCircle2 } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";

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
        setTimeLeft(prev => prev - 1);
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
    
    try {
      const result = await submitResult.mutateAsync({
        data: {
          userId: user.uid,
          mockTestId: test.id,
          answers: answers,
          timeTaken: Math.min(timeTaken, test.duration * 60)
        }
      });
      toast({ title: "Test Submitted", description: "Your results have been recorded." });
      setLocation(`/results/${result.id}`);
    } catch (error: any) {
      toast({ variant: "destructive", title: "Submission Failed", description: error.message || "Something went wrong." });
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
      <div className="container max-w-screen-xl py-8 flex flex-col md:flex-row gap-6">
        <Skeleton className="flex-1 h-[600px] rounded-xl" />
        <Skeleton className="w-full md:w-72 h-[600px] rounded-xl shrink-0" />
      </div>
    );
  }

  const currentQuestion = test.questions[currentQuestionIndex];
  const isAnswered = answers[currentQuestionIndex] !== null;
  const isMarked = markedForReview[currentQuestionIndex];

  return (
    <div className="container max-w-screen-xl py-8">
      <div className="flex flex-col md:flex-row justify-between items-center mb-6 bg-card border border-border/50 rounded-xl p-4 shadow-sm">
        <div>
          <h1 className="text-xl font-bold tracking-tight">{test.title}</h1>
          <p className="text-sm text-muted-foreground">{test.category}</p>
        </div>
        <div className="flex items-center gap-4 mt-4 md:mt-0">
          <div className={`flex items-center gap-2 text-lg font-bold px-4 py-2 rounded-lg ${timeLeft < 300 ? 'bg-destructive/10 text-destructive' : 'bg-primary/10 text-primary'}`}>
            <Clock className="h-5 w-5" />
            {formatTime(timeLeft)}
          </div>
          <Button variant="default" onClick={() => {
            if (window.confirm("Are you sure you want to submit the test?")) {
              handleSubmit();
            }
          }} disabled={isSubmitting}>
            Submit Test
          </Button>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-6">
        {/* Main Question Area */}
        <Card className="flex-1 flex flex-col h-[calc(100vh-280px)] min-h-[500px]">
          <CardHeader className="border-b border-border/40 pb-4">
            <div className="flex justify-between items-center">
              <CardTitle className="text-lg">Question {currentQuestionIndex + 1} of {test.totalQuestions}</CardTitle>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={toggleReview} className={isMarked ? 'bg-orange-500/10 text-orange-500 border-orange-500/20 hover:bg-orange-500/20 hover:text-orange-600' : ''}>
                  <Flag className="h-4 w-4 mr-2" />
                  {isMarked ? 'Marked' : 'Mark for Review'}
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="flex-1 overflow-y-auto p-6">
            <div className="text-lg mb-8 leading-relaxed font-medium">
              {currentQuestion.text}
            </div>
            
            <RadioGroup 
              value={answers[currentQuestionIndex]?.toString() || ""} 
              onValueChange={handleAnswer}
              className="space-y-3"
            >
              {currentQuestion.options.map((opt, i) => (
                <div key={i} className={`flex items-center space-x-3 rounded-lg border p-4 cursor-pointer transition-colors ${answers[currentQuestionIndex] === i ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted/30'}`}>
                  <RadioGroupItem value={i.toString()} id={`r${i}`} />
                  <Label htmlFor={`r${i}`} className="flex-1 cursor-pointer text-base font-normal leading-snug">{opt}</Label>
                </div>
              ))}
            </RadioGroup>
          </CardContent>
          <CardFooter className="border-t border-border/40 pt-4 flex justify-between">
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setCurrentQuestionIndex(prev => Math.max(0, prev - 1))} disabled={currentQuestionIndex === 0}>
                <ChevronLeft className="h-4 w-4 mr-1" /> Previous
              </Button>
              <Button variant="outline" onClick={clearAnswer} disabled={answers[currentQuestionIndex] === null}>
                Clear
              </Button>
            </div>
            <Button onClick={() => setCurrentQuestionIndex(prev => Math.min(test.totalQuestions - 1, prev + 1))} disabled={currentQuestionIndex === test.totalQuestions - 1}>
              Save & Next <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          </CardFooter>
        </Card>

        {/* Navigation Sidebar */}
        <Card className="w-full md:w-72 shrink-0 flex flex-col h-[calc(100vh-280px)] min-h-[500px]">
          <CardHeader className="pb-3 border-b border-border/40">
            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Question Navigator</CardTitle>
          </CardHeader>
          <CardContent className="flex-1 p-0">
            <ScrollArea className="h-full">
              <div className="p-4">
                <div className="grid grid-cols-5 gap-2">
                  {test.questions.map((_, i) => {
                    const ans = answers[i];
                    const mark = markedForReview[i];
                    const isActive = i === currentQuestionIndex;
                    
                    let bgClass = "bg-card border-border hover:bg-muted/50";
                    if (ans !== null && mark) bgClass = "bg-primary text-primary-foreground relative overflow-hidden";
                    else if (ans !== null) bgClass = "bg-emerald-500 text-white border-emerald-600";
                    else if (mark) bgClass = "bg-orange-500/20 text-orange-500 border-orange-500/50";
                    else if (isActive) bgClass = "border-primary text-primary bg-primary/5";

                    return (
                      <Button
                        key={i}
                        variant="outline"
                        className={`h-10 w-full p-0 font-medium ${bgClass}`}
                        onClick={() => setCurrentQuestionIndex(i)}
                      >
                        {i + 1}
                        {ans !== null && mark && (
                          <div className="absolute top-0 right-0 w-3 h-3 bg-orange-500 rounded-bl-sm" />
                        )}
                      </Button>
                    );
                  })}
                </div>
              </div>
            </ScrollArea>
          </CardContent>
          <CardFooter className="border-t border-border/40 pt-4 pb-4 flex flex-col gap-2 text-xs">
            <div className="flex items-center justify-between w-full">
              <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-sm bg-emerald-500" /> Answered</div>
              <span>{answers.filter(a => a !== null && !markedForReview[answers.indexOf(a)]).length}</span>
            </div>
            <div className="flex items-center justify-between w-full">
              <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-sm bg-orange-500/20 border border-orange-500/50" /> Marked</div>
              <span>{markedForReview.filter(m => m && answers[markedForReview.indexOf(m)] === null).length}</span>
            </div>
            <div className="flex items-center justify-between w-full">
              <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-sm bg-primary relative overflow-hidden"><div className="absolute top-0 right-0 w-1.5 h-1.5 bg-orange-500 rounded-bl-sm" /></div> Answered & Marked</div>
              <span>{answers.filter((a, i) => a !== null && markedForReview[i]).length}</span>
            </div>
            <div className="flex items-center justify-between w-full">
              <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-sm bg-card border border-border" /> Not Visited/Answered</div>
              <span>{answers.filter((a, i) => a === null && !markedForReview[i]).length}</span>
            </div>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}