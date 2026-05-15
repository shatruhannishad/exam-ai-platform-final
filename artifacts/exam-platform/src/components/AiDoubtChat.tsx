import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useSolveDoubt } from "@workspace/api-client-react";
import type { DoubtAnswer } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  BrainCircuit, X, Send, Lightbulb, Zap, BookOpen,
  ChevronDown, ChevronUp, Loader2, Sparkles,
} from "lucide-react";

export interface QuestionContext {
  questionText: string;
  subject?: string;
  options?: string[];
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  userText?: string;
  answer?: DoubtAnswer;
  timestamp: number;
}

interface AiDoubtChatProps {
  questionContext?: QuestionContext;
  storageKey?: string;
  bottomOffset?: string;
}

const STORAGE_MAX = 40;
const TYPING_SPEED_MS = 14;

function loadHistory(key: string): ChatMessage[] {
  try {
    const raw = localStorage.getItem(`ai-doubt-${key}`);
    if (!raw) return [];
    return JSON.parse(raw) as ChatMessage[];
  } catch {
    return [];
  }
}

function saveHistory(key: string, messages: ChatMessage[]) {
  try {
    localStorage.setItem(
      `ai-doubt-${key}`,
      JSON.stringify(messages.slice(-STORAGE_MAX))
    );
  } catch {}
}

function buildContext(ctx?: QuestionContext): string | undefined {
  if (!ctx) return undefined;
  let text = `Question: ${ctx.questionText}`;
  if (ctx.options && ctx.options.length > 0) {
    const letters = ["A", "B", "C", "D", "E"];
    text += "\nOptions: " + ctx.options.map((o, i) => `${letters[i]}) ${o}`).join("  ");
  }
  return text;
}

function TypingText({ text, active }: { text: string; active: boolean }) {
  const [displayed, setDisplayed] = useState(active ? "" : text);

  useEffect(() => {
    if (!active) {
      setDisplayed(text);
      return;
    }
    setDisplayed("");
    let i = 0;
    const id = setInterval(() => {
      i++;
      setDisplayed(text.slice(0, i));
      if (i >= text.length) clearInterval(id);
    }, TYPING_SPEED_MS);
    return () => clearInterval(id);
  }, [text, active]);

  return <span>{displayed}{active && displayed.length < text.length ? <span className="inline-block w-0.5 h-4 bg-current animate-pulse ml-0.5 align-middle" /> : null}</span>;
}

function AssistantBubble({ answer, isNew }: { answer: DoubtAnswer; isNew: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const [hintsVisible, setHintsVisible] = useState(false);

  useEffect(() => {
    if (!isNew) return;
    const t1 = setTimeout(() => setHintsVisible(true), answer.answer.length * TYPING_SPEED_MS + 200);
    return () => clearTimeout(t1);
  }, [isNew, answer.answer.length]);

  return (
    <div className="flex flex-col gap-2 max-w-[88%]">
      <div className="rounded-2xl rounded-tl-sm bg-indigo-600/20 border border-indigo-500/25 px-4 py-3 text-sm leading-relaxed">
        <div className="flex items-center gap-1.5 mb-2">
          <Sparkles className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
          <span className="text-[10px] font-black uppercase tracking-widest text-indigo-400">AI Tutor</span>
        </div>
        <p className="font-medium text-foreground">
          <TypingText text={answer.answer} active={isNew} />
        </p>
      </div>

      <AnimatePresence>
        {(hintsVisible || !isNew) && (
          <motion.div
            initial={isNew ? { opacity: 0, y: 4 } : false}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl rounded-tl-sm bg-card/60 border border-border/40 px-4 py-3 text-sm space-y-3"
          >
            <button
              onClick={() => setExpanded(v => !v)}
              className="flex items-center justify-between w-full text-left group"
            >
              <div className="flex items-center gap-1.5">
                <BookOpen className="h-3.5 w-3.5 text-primary" />
                <span className="text-[10px] font-black uppercase tracking-widest text-primary">Step-by-Step</span>
              </div>
              {expanded
                ? <ChevronUp className="h-3.5 w-3.5 text-muted-foreground" />
                : <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />}
            </button>

            <AnimatePresence>
              {expanded && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <p className="text-foreground/80 leading-relaxed text-[13px] whitespace-pre-wrap border-t border-border/30 pt-3">
                    {answer.explanation}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>

            {answer.hints && answer.hints.length > 0 && (
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <Lightbulb className="h-3.5 w-3.5 text-amber-400" />
                  <span className="text-[10px] font-black uppercase tracking-widest text-amber-400">Hints</span>
                </div>
                <div className="flex flex-col gap-1.5">
                  {answer.hints.map((h, i) => (
                    <div key={i} className="text-[12px] font-medium text-foreground/80 bg-amber-500/8 border border-amber-500/15 rounded-lg px-3 py-2 leading-snug">
                      {h}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {answer.shortcuts && answer.shortcuts.length > 0 && (
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <Zap className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400">Shortcuts</span>
                </div>
                <div className="flex flex-col gap-1.5">
                  {answer.shortcuts.map((s, i) => (
                    <div key={i} className="text-[12px] font-medium text-foreground/80 bg-emerald-500/8 border border-emerald-500/15 rounded-lg px-3 py-2 leading-snug">
                      {s}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {answer.relatedTopics && answer.relatedTopics.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1 border-t border-border/30">
                {answer.relatedTopics.map((t, i) => (
                  <span key={i} className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground bg-muted/50 border border-border/40 rounded-full px-2.5 py-1">
                    {t}
                  </span>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function AiDoubtChat({ questionContext, storageKey = "default", bottomOffset }: AiDoubtChatProps) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => loadHistory(storageKey));
  const [input, setInput] = useState("");
  const [latestId, setLatestId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const solveDoubt = useSolveDoubt();

  // Reload history when storageKey changes
  useEffect(() => {
    setMessages(loadHistory(storageKey));
    setLatestId(null);
  }, [storageKey]);

  // Persist on change
  useEffect(() => {
    saveHistory(storageKey, messages);
  }, [messages, storageKey]);

  // Scroll to bottom
  useEffect(() => {
    if (open) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, open]);

  // Focus input when opened
  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 200);
    }
  }, [open]);

  const handleSend = useCallback(async (overrideText?: string) => {
    const text = (overrideText ?? input).trim();
    if (!text || solveDoubt.isPending) return;

    setInput("");

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      userText: text,
      timestamp: Date.now(),
    };
    setMessages(prev => [...prev, userMsg]);

    const historyForApi = messages
      .filter(m => m.role === "assistant" ? !!m.answer : !!m.userText)
      .slice(-10)
      .map(m =>
        m.role === "user"
          ? { role: "user" as const, content: m.userText! }
          : { role: "assistant" as const, content: m.answer!.answer }
      );

    try {
      const result = await solveDoubt.mutateAsync({
        data: {
          userId: user?.uid ?? "anonymous",
          question: text,
          subject: questionContext?.subject ?? undefined,
          context: buildContext(questionContext) ?? undefined,
          chatHistory: historyForApi.length > 0 ? historyForApi : undefined,
        },
      });

      const assistantMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        answer: result,
        timestamp: Date.now(),
      };
      setMessages(prev => [...prev, assistantMsg]);
      setLatestId(assistantMsg.id);
    } catch {
      const errorMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        answer: {
          answer: "Unable to connect to the AI service. Please try again.",
          explanation: "",
          hints: [],
          shortcuts: [],
          relatedTopics: [],
          confidence: 0,
        },
        timestamp: Date.now(),
      };
      setMessages(prev => [...prev, errorMsg]);
      setLatestId(errorMsg.id);
    }
  }, [input, messages, solveDoubt, user, questionContext]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
  };

  const quickAsk = () => {
    if (!questionContext) return;
    void handleSend("Explain this question with a step-by-step solution.");
  };

  const unreadCount = messages.filter(m => m.role === "assistant").length;
  const bottomClass = bottomOffset ?? "bottom-[76px] md:bottom-6";

  return (
    <>
      {/* Floating trigger button */}
      <motion.button
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 300, damping: 20, delay: 0.5 }}
        onClick={() => setOpen(v => !v)}
        className={`fixed right-4 ${bottomClass} z-[55] flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl shadow-lg shadow-indigo-500/30 px-3.5 py-3 font-bold text-xs uppercase tracking-widest transition-colors select-none`}
        aria-label="Open AI Doubt Solver"
        data-testid="btn-ai-doubt-toggle"
      >
        <BrainCircuit className="h-5 w-5 shrink-0" />
        <span className="hidden sm:inline">Ask AI</span>
        {unreadCount > 0 && !open && (
          <span className="absolute -top-1.5 -right-1.5 bg-amber-400 text-amber-900 text-[9px] font-black rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1">
            {unreadCount}
          </span>
        )}
      </motion.button>

      {/* Backdrop (mobile only) */}
      <AnimatePresence>
        {open && (
          <motion.div
            key="chat-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-[56] bg-black/50 backdrop-blur-[2px] md:hidden"
            onClick={() => setOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Chat Panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            key="chat-panel"
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 400, damping: 30 }}
            className={`fixed right-0 md:right-4 z-[57] flex flex-col bg-[hsl(var(--background))] border border-border/60 shadow-2xl shadow-black/40
              bottom-0 md:bottom-[76px] lg:bottom-6
              w-full md:w-[420px]
              h-[85dvh] md:h-[560px]
              rounded-t-2xl md:rounded-2xl
              overflow-hidden
            `}
            style={{ maxHeight: "calc(100dvh - 80px)" }}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3.5 border-b border-border/50 bg-indigo-600/10 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center">
                  <BrainCircuit className="h-4 w-4 text-indigo-400" />
                </div>
                <div>
                  <p className="text-sm font-black uppercase tracking-widest text-foreground">AI Doubt Solver</p>
                  <p className="text-[10px] font-bold text-indigo-400/70 uppercase tracking-widest leading-none mt-0.5">
                    {questionContext?.subject ? questionContext.subject : "Ask anything"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {messages.length > 0 && (
                  <button
                    onClick={() => { setMessages([]); setLatestId(null); }}
                    className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground hover:text-destructive transition-colors px-2 py-1 rounded-lg hover:bg-destructive/10"
                  >
                    Clear
                  </button>
                )}
                <Button variant="ghost" size="icon" className="h-8 w-8 rounded-xl" onClick={() => setOpen(false)}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Messages */}
            <ScrollArea className="flex-1 min-h-0">
              <div className="px-4 py-4 space-y-4">
                {messages.length === 0 && (
                  <div className="flex flex-col items-center justify-center py-12 text-center space-y-3">
                    <div className="w-14 h-14 rounded-2xl bg-indigo-600/15 border border-indigo-500/20 flex items-center justify-center mb-2">
                      <BrainCircuit className="h-7 w-7 text-indigo-400" />
                    </div>
                    <p className="text-sm font-bold text-foreground">AI Doubt Solver</p>
                    <p className="text-xs text-muted-foreground max-w-[240px] leading-relaxed">
                      Ask me to explain any question, concept, formula or shortcut for competitive exams.
                    </p>
                    {questionContext && (
                      <button
                        onClick={quickAsk}
                        disabled={solveDoubt.isPending}
                        className="mt-2 flex items-center gap-2 bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/25 text-indigo-300 text-xs font-bold uppercase tracking-widest px-4 py-2.5 rounded-xl transition-colors disabled:opacity-50"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        Explain this question
                      </button>
                    )}
                  </div>
                )}

                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    {msg.role === "user" ? (
                      <div className="max-w-[80%] rounded-2xl rounded-tr-sm bg-blue-600/25 border border-blue-500/25 px-4 py-2.5 text-sm font-medium text-foreground leading-relaxed">
                        {msg.userText}
                      </div>
                    ) : msg.answer ? (
                      <AssistantBubble
                        answer={msg.answer}
                        isNew={msg.id === latestId}
                      />
                    ) : null}
                  </div>
                ))}

                {solveDoubt.isPending && (
                  <div className="flex justify-start">
                    <div className="flex items-center gap-2 rounded-2xl rounded-tl-sm bg-indigo-600/15 border border-indigo-500/20 px-4 py-3">
                      <Loader2 className="h-4 w-4 text-indigo-400 animate-spin" />
                      <span className="text-[11px] font-bold uppercase tracking-widest text-indigo-400">Thinking</span>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>
            </ScrollArea>

            {/* Quick suggest buttons */}
            {questionContext && messages.length > 0 && (
              <div className="px-4 py-2 border-t border-border/30 flex gap-2 overflow-x-auto shrink-0">
                {["Give me a hint", "Show shortcut", "Explain differently"].map((q) => (
                  <button
                    key={q}
                    onClick={() => void handleSend(q)}
                    disabled={solveDoubt.isPending}
                    className="shrink-0 text-[10px] font-bold uppercase tracking-widest text-muted-foreground hover:text-indigo-400 bg-muted/30 hover:bg-indigo-500/10 border border-border/40 hover:border-indigo-500/30 rounded-lg px-3 py-1.5 transition-colors disabled:opacity-40"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}

            {/* Input */}
            <div className="px-4 py-3.5 border-t border-border/50 bg-card/30 shrink-0">
              <div className="flex items-end gap-2 bg-background border border-border/60 rounded-xl px-3 py-2 focus-within:border-indigo-500/50 transition-colors shadow-inner">
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={questionContext ? "Ask about this question..." : "Ask any doubt..."}
                  rows={1}
                  className="flex-1 bg-transparent resize-none text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none min-h-[24px] max-h-[96px] py-1 leading-normal"
                  style={{ overflowY: "auto" }}
                  disabled={solveDoubt.isPending}
                  data-testid="input-ai-doubt"
                />
                <button
                  onClick={() => void handleSend()}
                  disabled={!input.trim() || solveDoubt.isPending}
                  className="shrink-0 w-8 h-8 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:bg-muted disabled:text-muted-foreground text-white flex items-center justify-center transition-colors mb-0.5"
                  aria-label="Send"
                  data-testid="btn-ai-doubt-send"
                >
                  {solveDoubt.isPending
                    ? <Loader2 className="h-4 w-4 animate-spin" />
                    : <Send className="h-3.5 w-3.5" />
                  }
                </button>
              </div>
              <p className="text-[9px] font-bold text-muted-foreground/40 uppercase tracking-widest mt-2 text-center">
                Enter to send &bull; Shift+Enter for newline
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
