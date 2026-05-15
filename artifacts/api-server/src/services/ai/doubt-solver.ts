import { openai } from "@workspace/integrations-openai-ai-server";

export interface DoubtChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface DoubtSolverInput {
  question: string;
  subject?: string;
  context?: string;
  userId: string;
  chatHistory?: DoubtChatMessage[];
}

export interface DoubtSolverOutput {
  answer: string;
  explanation: string;
  hints: string[];
  shortcuts: string[];
  relatedTopics: string[];
  confidence: number;
}

const SYSTEM_PROMPT = `You are an expert AI tutor for Indian competitive exams including SSC CGL, SSC CHSL, UPSC, IBPS PO, SBI Clerk, RRB NTPC, CTET, CG Teacher, and State PSC exams.

When a student asks about a question or concept, respond ONLY with a valid JSON object (no markdown, no code blocks) in exactly this format:
{
  "answer": "Direct, concise answer in 1-2 sentences",
  "explanation": "Step-by-step explanation covering the concept, formula or rule, and how to apply it. Be thorough but clear.",
  "hints": ["Quick memory tip 1", "Quick memory tip 2"],
  "shortcuts": ["Fast shortcut or trick to solve similar problems quickly"],
  "relatedTopics": ["Topic 1", "Topic 2", "Topic 3"],
  "confidence": 0.95
}

Guidelines:
- For MCQ questions, explain why the correct option is correct and why distractors are wrong
- For maths/quantitative: show the formula and step-by-step calculation
- For GK/static knowledge: give mnemonics or memory tricks
- For English: explain grammar rules clearly
- Keep hints and shortcuts practical and memorable
- relatedTopics: 2-4 topics the student should study next
- confidence: 0.0-1.0 reflecting certainty`;

export async function solveDoubt(input: DoubtSolverInput): Promise<DoubtSolverOutput> {
  const messages: { role: "system" | "user" | "assistant"; content: string }[] = [
    { role: "system", content: SYSTEM_PROMPT },
  ];

  if (input.chatHistory && input.chatHistory.length > 0) {
    for (const msg of input.chatHistory) {
      messages.push({ role: msg.role, content: msg.content });
    }
  }

  let userMessage = input.question;
  if (input.context) {
    userMessage = `Question context:\n${input.context}\n\nStudent's doubt: ${input.question}`;
  }
  if (input.subject) {
    userMessage = `Subject: ${input.subject}\n${userMessage}`;
  }
  messages.push({ role: "user", content: userMessage });

  const completion = await openai.chat.completions.create({
    model: "gpt-5.4",
    max_completion_tokens: 8192,
    messages,
  });

  const raw = completion.choices[0]?.message?.content ?? "{}";

  let parsed: Partial<DoubtSolverOutput>;
  try {
    parsed = JSON.parse(raw) as Partial<DoubtSolverOutput>;
  } catch {
    parsed = {
      answer: "Please see the explanation below.",
      explanation: raw,
      hints: [],
      shortcuts: [],
      relatedTopics: input.subject ? [input.subject] : [],
      confidence: 0.8,
    };
  }

  return {
    answer: parsed.answer ?? "",
    explanation: parsed.explanation ?? "",
    hints: parsed.hints ?? [],
    shortcuts: parsed.shortcuts ?? [],
    relatedTopics: parsed.relatedTopics ?? [],
    confidence: parsed.confidence ?? 0.9,
  };
}
