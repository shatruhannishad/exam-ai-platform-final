import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "../../lib/db/src/schema";
import { randomUUID } from "crypto";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is required");
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool, { schema });

const { examCategoriesTable, questionsTable, mockTestsTable } = schema;

// ---------------------------------------------------------------------------
// Task #29 canonical seed — idempotent (upsert on slug conflict)
// Parent: CG Teacher 2026 (slug: cg-teacher-2026, icon: GraduationCap, color: #10b981)
// 7 subcategories as required:
//   mock-tests, practice-sets, hindi-pedagogy, hindi-grammar,
//   cg-gk, reasoning, previous-year-papers
// ---------------------------------------------------------------------------

const PARENT: typeof examCategoriesTable.$inferInsert = {
  id: randomUUID(),
  name: "CG Teacher 2026",
  slug: "cg-teacher-2026",
  description:
    "Comprehensive preparation for Chhattisgarh Teacher Eligibility & Recruitment Exam 2026 — covering pedagogy, Hindi grammar, CG GK, reasoning, and previous year papers.",
  questionsCount: 0,
  testsCount: 0,
  icon: "GraduationCap",
  color: "#10b981",
  parentSlug: null,
  isDraft: false,
  isFeatured: true,
};

const SUBCATEGORIES: typeof examCategoriesTable.$inferInsert[] = [
  {
    id: randomUUID(),
    name: "Mock Tests",
    slug: "cg-teacher-mock-tests",
    description: "Full-length timed mock tests mirroring the CG Teacher 2026 exam pattern.",
    questionsCount: 0,
    testsCount: 0,
    icon: "ClipboardList",
    color: "#10b981",
    parentSlug: "cg-teacher-2026",
  },
  {
    id: randomUUID(),
    name: "Practice Sets",
    slug: "cg-teacher-practice-sets",
    description: "Topic-wise practice sets for targeted preparation.",
    questionsCount: 0,
    testsCount: 0,
    icon: "Dumbbell",
    color: "#10b981",
    parentSlug: "cg-teacher-2026",
  },
  {
    id: randomUUID(),
    name: "Hindi Pedagogy",
    slug: "cg-teacher-hindi-pedagogy",
    description: "Child development, pedagogy concepts, teaching methods, and learning theories.",
    questionsCount: 0,
    testsCount: 0,
    icon: "Brain",
    color: "#10b981",
    parentSlug: "cg-teacher-2026",
  },
  {
    id: randomUUID(),
    name: "Hindi Grammar",
    slug: "cg-teacher-hindi-grammar",
    description: "Hindi vyakaran — sandhi, samas, ras, alankar, and comprehension passages.",
    questionsCount: 0,
    testsCount: 0,
    icon: "BookOpen",
    color: "#10b981",
    parentSlug: "cg-teacher-2026",
  },
  {
    id: randomUUID(),
    name: "CG GK",
    slug: "cg-teacher-cg-gk",
    description: "Chhattisgarh-specific general knowledge — history, geography, culture, and current affairs.",
    questionsCount: 0,
    testsCount: 0,
    icon: "Map",
    color: "#10b981",
    parentSlug: "cg-teacher-2026",
  },
  {
    id: randomUUID(),
    name: "Reasoning",
    slug: "cg-teacher-reasoning",
    description: "Logical reasoning, pattern recognition, and mental ability questions.",
    questionsCount: 0,
    testsCount: 0,
    icon: "Lightbulb",
    color: "#10b981",
    parentSlug: "cg-teacher-2026",
  },
  {
    id: randomUUID(),
    name: "Previous Year Papers",
    slug: "cg-teacher-previous-papers",
    description: "Solved previous year question papers with detailed explanations.",
    questionsCount: 0,
    testsCount: 0,
    icon: "Archive",
    color: "#10b981",
    parentSlug: "cg-teacher-2026",
  },
];

// Sample questions seeded against the parent category slug
const SAMPLE_QUESTIONS: typeof questionsTable.$inferInsert[] = [
  {
    id: randomUUID(),
    text: "According to Piaget, at what stage does a child develop object permanence?",
    options: ["Sensorimotor", "Preoperational", "Concrete Operational", "Formal Operational"],
    correctAnswer: 0,
    explanation: "Object permanence develops during the Sensorimotor stage (0-2 years).",
    subject: "Pedagogy",
    category: "cg-teacher-hindi-pedagogy",
    difficulty: "medium",
    tags: ["Piaget", "Child Development"],
  },
  {
    id: randomUUID(),
    text: "Vygotsky's Zone of Proximal Development (ZPD) refers to:",
    options: [
      "The gap between what a learner can do independently and with guidance",
      "The physical space in a classroom",
      "The difference between IQ and EQ",
      "A child's comfort zone in learning",
    ],
    correctAnswer: 0,
    explanation:
      "ZPD is the distance between actual developmental level and potential level (with guidance).",
    subject: "Pedagogy",
    category: "cg-teacher-hindi-pedagogy",
    difficulty: "medium",
    tags: ["Vygotsky", "ZPD"],
  },
  {
    id: randomUUID(),
    text: "हिंदी में 'वर्ण' के कितने भेद होते हैं?",
    options: ["2", "3", "4", "5"],
    correctAnswer: 0,
    explanation: "हिंदी में वर्ण के दो भेद होते हैं: स्वर और व्यंजन।",
    subject: "Hindi",
    category: "cg-teacher-hindi-grammar",
    difficulty: "easy",
    tags: ["व्याकरण", "वर्ण"],
  },
  {
    id: randomUUID(),
    text: "रस के कितने प्रकार माने गए हैं?",
    options: ["7", "8", "9", "11"],
    correctAnswer: 2,
    explanation: "रस नौ प्रकार के माने गए हैं जिन्हें नवरस कहते हैं।",
    subject: "Hindi",
    category: "cg-teacher-hindi-grammar",
    difficulty: "medium",
    tags: ["साहित्य", "रस"],
  },
  {
    id: randomUUID(),
    text: "Chhattisgarh was carved out from which state?",
    options: ["Madhya Pradesh", "Maharashtra", "Uttar Pradesh", "Odisha"],
    correctAnswer: 0,
    explanation:
      "Chhattisgarh was formed on 1 November 2000 from southeastern Madhya Pradesh.",
    subject: "CG GK",
    category: "cg-teacher-cg-gk",
    difficulty: "easy",
    tags: ["Chhattisgarh", "History"],
  },
  {
    id: randomUUID(),
    text: "What is the capital of Chhattisgarh?",
    options: ["Bilaspur", "Raipur", "Durg", "Korba"],
    correctAnswer: 1,
    explanation: "Raipur is the capital and largest city of Chhattisgarh.",
    subject: "CG GK",
    category: "cg-teacher-cg-gk",
    difficulty: "easy",
    tags: ["Chhattisgarh", "Capital"],
  },
  {
    id: randomUUID(),
    text: "If TEACHER is coded as VGCEJGT, how is STUDENT coded?",
    options: ["UVWFGPV", "UVWFGPW", "TUVEFOU", "UVWDGPV"],
    correctAnswer: 0,
    explanation: "Each letter shifts 2 positions forward: S→U,T→V,U→W,D→F,E→G,N→P,T→V = UVWFGPV",
    subject: "Reasoning",
    category: "cg-teacher-reasoning",
    difficulty: "hard",
    tags: ["Coding-Decoding"],
  },
  {
    id: randomUUID(),
    text: "Find the odd one out: 3, 5, 7, 9, 11",
    options: ["3", "9", "11", "5"],
    correctAnswer: 1,
    explanation: "3, 5, 7, 11 are prime numbers. 9 = 3×3 is not prime.",
    subject: "Reasoning",
    category: "cg-teacher-reasoning",
    difficulty: "easy",
    tags: ["Number Series"],
  },
];

async function seed() {
  console.log("Seeding CG Teacher 2026 (Task #29 canonical seed)...");

  await db
    .insert(examCategoriesTable)
    .values(PARENT)
    .onConflictDoUpdate({
      target: examCategoriesTable.slug,
      set: {
        name: PARENT.name,
        description: PARENT.description,
        icon: PARENT.icon,
        color: PARENT.color,
        isFeatured: true,
      },
    });
  console.log("Parent category upserted");

  for (const sub of SUBCATEGORIES) {
    await db
      .insert(examCategoriesTable)
      .values(sub)
      .onConflictDoUpdate({
        target: examCategoriesTable.slug,
        set: { name: sub.name, description: sub.description, icon: sub.icon, color: sub.color },
      });
  }
  console.log(`${SUBCATEGORIES.length} subcategories upserted`);

  let qInserted = 0;
  for (const q of SAMPLE_QUESTIONS) {
    const result = await db
      .insert(questionsTable)
      .values(q)
      .onConflictDoNothing()
      .returning({ id: questionsTable.id });
    if (result.length > 0) qInserted++;
  }
  console.log(`${qInserted} new questions inserted (${SAMPLE_QUESTIONS.length - qInserted} already existed)`);

  const mockTestSlug = "cg-teacher-mock-tests";
  const pySlug = "cg-teacher-previous-papers";

  const MOCK_TESTS: typeof mockTestsTable.$inferInsert[] = [
    {
      id: randomUUID(),
      title: "CG Teacher 2026 — Full Mock Test 1",
      category: mockTestSlug,
      subject: null,
      duration: 120,
      totalQuestions: 150,
      isPremium: false,
      difficulty: "medium",
      negativeMarking: 0,
      questionIds: [],
      isActive: true,
    },
    {
      id: randomUUID(),
      title: "CG Teacher 2026 — Mock Test 2 (Sectional)",
      category: mockTestSlug,
      subject: null,
      duration: 90,
      totalQuestions: 100,
      isPremium: false,
      difficulty: "medium",
      negativeMarking: 0,
      questionIds: [],
      isActive: true,
    },
    {
      id: randomUUID(),
      title: "CG TET 2023 Previous Year Paper",
      category: pySlug,
      subject: null,
      duration: 90,
      totalQuestions: 150,
      isPremium: false,
      difficulty: "medium",
      negativeMarking: 0,
      questionIds: [],
      isActive: true,
    },
    {
      id: randomUUID(),
      title: "CG TET 2022 Previous Year Paper",
      category: pySlug,
      subject: null,
      duration: 90,
      totalQuestions: 150,
      isPremium: true,
      difficulty: "medium",
      negativeMarking: 0,
      questionIds: [],
      isActive: true,
    },
  ];

  let mtInserted = 0;
  for (const mt of MOCK_TESTS) {
    const result = await db
      .insert(mockTestsTable)
      .values(mt)
      .onConflictDoNothing()
      .returning({ id: mockTestsTable.id });
    if (result.length > 0) mtInserted++;
  }
  console.log(`${mtInserted} new mock tests inserted`);
  console.log("CG Teacher 2026 seed complete.");
  await pool.end();
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
