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

const { examCategoriesTable } = schema;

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
    slug: "mock-tests",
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
    slug: "practice-sets",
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
    slug: "hindi-pedagogy",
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
    slug: "hindi-grammar",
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
    slug: "cg-gk",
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
    slug: "reasoning",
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
    slug: "previous-year-papers",
    description: "Solved previous year question papers with detailed explanations.",
    questionsCount: 0,
    testsCount: 0,
    icon: "Archive",
    color: "#10b981",
    parentSlug: "cg-teacher-2026",
  },
  {
    id: randomUUID(),
    name: "Environment",
    slug: "environment",
    description: "Environmental studies, ecology, natural resources, and sustainability for CG Teacher exam.",
    questionsCount: 0,
    testsCount: 0,
    icon: "Leaf",
    color: "#10b981",
    parentSlug: "cg-teacher-2026",
  },
  {
    id: randomUUID(),
    name: "English",
    slug: "english",
    description: "English language, grammar, comprehension, and vocabulary for CG Teacher exam.",
    questionsCount: 0,
    testsCount: 0,
    icon: "Languages",
    color: "#10b981",
    parentSlug: "cg-teacher-2026",
  },
  {
    id: randomUUID(),
    name: "English Pedagogy",
    slug: "english-pedagogy",
    description: "Methods of teaching English, language acquisition theories, and classroom strategies.",
    questionsCount: 0,
    testsCount: 0,
    icon: "BookOpen",
    color: "#10b981",
    parentSlug: "cg-teacher-2026",
  },
];

async function seed() {
  console.log("Seeding CG Teacher 2026 categories...");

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

  console.log("Done.");
  await pool.end();
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
