import { Router, type IRouter } from "express";
import { z } from "zod";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { requireAdmin } from "../middlewares/requireAuth";

const router: IRouter = Router();

const GenerateBodySchema = z.object({
  subject: z.string().min(1),
  topic: z.string().min(1),
  category: z.string().min(1),
  examName: z.string().optional(),
  difficulty: z.enum(["easy", "medium", "hard"]),
  language: z.enum(["en", "hi"]),
  tags: z.array(z.string()).default([]),
  count: z.coerce.number().int().min(1).max(20),
});

const QuestionSchema = z.object({
  text: z.string().min(5),
  options: z.array(z.string().min(1)).length(4),
  correctAnswer: z.number().int().min(0).max(3),
  subject: z.string().min(1),
  topic: z.string().nullable().optional(),
  difficulty: z.string(),
  language: z.string(),
  tags: z.array(z.string()).default([]),
  explanation: z.string().nullable().optional(),
});

function buildPrompt(data: z.infer<typeof GenerateBodySchema>): string {
  const langLabel = data.language === "hi" ? "Hindi (Devanagari script only)" : "English";
  const examLine = data.examName ? ` for the ${data.examName} exam` : " for Indian competitive exams (SSC, UPSC, Banking, Railway, Teaching)";
  const tagHint = data.tags.length > 0 ? data.tags.join(", ") : data.topic;

  return `You are an expert MCQ question creator${examLine}.

Generate EXACTLY ${data.count} multiple-choice questions on the topic "${data.topic}" in subject "${data.subject}".

Requirements:
- Language: ${langLabel}
- Difficulty: ${data.difficulty}
- Each question MUST have EXACTLY 4 options
- correctAnswer is the 0-based index (0=first option, 1=second, 2=third, 3=fourth)
- Include a thorough, educational explanation for the correct answer
- Questions must be factually accurate and exam-appropriate
- All question text, options, and explanation must be in ${langLabel}

Respond ONLY with a valid JSON array (no markdown, no code blocks, no extra text):
[
  {
    "text": "Question text here?",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctAnswer": 0,
    "explanation": "Detailed explanation of why the first option is correct...",
    "subject": "${data.subject}",
    "topic": "${data.topic}",
    "difficulty": "${data.difficulty}",
    "language": "${data.language}",
    "tags": ${JSON.stringify(data.tags.length > 0 ? data.tags : [tagHint])}
  }
]`;
}

router.post("/admin/ai/generate-questions", requireAdmin, async (req, res): Promise<void> => {
  const parsed = GenerateBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const apiKey = process.env["GEMINI_API_KEY"];
  if (!apiKey) {
    res.status(503).json({ error: "GEMINI_API_KEY is not configured on the server" });
    return;
  }

  const data = parsed.data;
  const prompt = buildPrompt(data);

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
      generationConfig: {
        responseMimeType: "application/json",
        maxOutputTokens: 8192,
      },
    });

    const result = await model.generateContent(prompt);
    const rawText = result.response.text();

    let rawArray: unknown[];
    try {
      const p = JSON.parse(rawText) as unknown;
      rawArray = Array.isArray(p) ? p : [p];
    } catch {
      req.log.warn({ rawText: rawText.slice(0, 500) }, "Gemini returned non-JSON response");
      res.status(422).json({ error: "AI returned an unparseable response. Please try again." });
      return;
    }

    const questions: z.infer<typeof QuestionSchema>[] = [];
    let failed = 0;

    for (const item of rawArray) {
      const q = QuestionSchema.safeParse(item);
      if (q.success) {
        questions.push({
          ...q.data,
          tags: q.data.tags ?? [],
        });
      } else {
        failed++;
        req.log.warn({ item, issues: q.error.issues }, "Generated question failed schema validation");
      }
    }

    res.json({ questions, failed });
  } catch (err) {
    req.log.error({ err }, "Gemini API error during question generation");
    res.status(502).json({ error: "AI generation failed. Please try again." });
  }
});

export default router;
