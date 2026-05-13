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

const {
  examCategoriesTable,
  questionsTable,
  notesTable,
  mockTestsTable,
} = schema;

async function seed() {
  console.log("Seeding CG Teacher 2026 module...");

  // 1. Parent category
  const parentId = randomUUID();
  await db
    .insert(examCategoriesTable)
    .values({
      id: parentId,
      name: "CG Teacher Exam 2026",
      slug: "cg-teacher-2026",
      description:
        "Complete preparation module for Chhattisgarh Teacher Recruitment Exam 2026. Covers CG TET, CG Vyapam, Pedagogy, all core subjects and more.",
      questionsCount: 0,
      testsCount: 0,
      icon: "GraduationCap",
      color: "#f59e0b",
      parentSlug: null,
    })
    .onConflictDoNothing();

  console.log("Parent category created");

  // 2. Subcategories
  const subcategories = [
    { name: "CG TET", slug: "cg-tet", icon: "FileCheck", color: "#6366f1", description: "Chhattisgarh Teacher Eligibility Test preparation" },
    { name: "CG Vyapam Teacher", slug: "cg-vyapam-teacher", icon: "Building2", color: "#8b5cf6", description: "CG Vyapam Teacher recruitment exam" },
    { name: "Pedagogy", slug: "pedagogy", icon: "BookOpen", color: "#ec4899", description: "Teaching methodology, child psychology and pedagogy" },
    { name: "Hindi", slug: "cg-teacher-hindi", icon: "Languages", color: "#f97316", description: "Hindi language and literature for CG Teacher exam" },
    { name: "English", slug: "cg-teacher-english", icon: "Type", color: "#10b981", description: "English language and grammar for CG Teacher exam" },
    { name: "Sanskrit", slug: "cg-teacher-sanskrit", icon: "Scroll", color: "#eab308", description: "Sanskrit language for CG Teacher exam" },
    { name: "Child Development", slug: "child-development", icon: "Baby", color: "#14b8a6", description: "Child development, psychology and learning theories" },
    { name: "Reasoning", slug: "cg-teacher-reasoning", icon: "Brain", color: "#3b82f6", description: "Logical reasoning and mental ability" },
    { name: "Current Affairs", slug: "cg-teacher-current-affairs", icon: "Newspaper", color: "#ef4444", description: "Current affairs and general knowledge for CG Teacher" },
  ];

  for (const sub of subcategories) {
    await db
      .insert(examCategoriesTable)
      .values({
        id: randomUUID(),
        ...sub,
        questionsCount: 0,
        testsCount: 0,
        parentSlug: "cg-teacher-2026",
      })
      .onConflictDoNothing();
  }

  console.log("Subcategories created");

  // 3. Sample questions
  const questions = [
    // Pedagogy
    {
      text: "According to Piaget, at what stage does a child develop the concept of object permanence?",
      options: ["Sensorimotor", "Preoperational", "Concrete Operational", "Formal Operational"],
      correctAnswer: 0,
      explanation: "Object permanence develops during the Sensorimotor stage (0-2 years) when the child learns that objects continue to exist even when they cannot be seen.",
      subject: "Pedagogy",
      category: "cg-teacher-2026",
      difficulty: "medium",
      tags: ["Piaget", "Child Development", "Sensorimotor"],
    },
    {
      text: "Which of the following is NOT a characteristic of formative assessment?",
      options: ["Conducted at the end of a unit", "Provides feedback for improvement", "Helps monitor learning progress", "Identifies learning gaps"],
      correctAnswer: 0,
      explanation: "Formative assessment is ongoing and conducted during the learning process. Assessment conducted at the end of a unit is summative assessment.",
      subject: "Pedagogy",
      category: "cg-teacher-2026",
      difficulty: "easy",
      tags: ["Assessment", "Formative", "Teaching"],
    },
    {
      text: "Vygotsky's Zone of Proximal Development (ZPD) refers to:",
      options: [
        "The gap between what a learner can do independently and with guidance",
        "The physical space in a classroom",
        "The difference between IQ and EQ",
        "A child's comfort zone in learning",
      ],
      correctAnswer: 0,
      explanation: "ZPD is the distance between the actual developmental level (what a child can do alone) and the potential level (what they can do with guidance from a more capable person).",
      subject: "Pedagogy",
      category: "cg-teacher-2026",
      difficulty: "medium",
      tags: ["Vygotsky", "ZPD", "Social Learning"],
    },
    // Child Development
    {
      text: "Kohlberg's theory of moral development has how many stages?",
      options: ["3", "4", "6", "8"],
      correctAnswer: 2,
      explanation: "Kohlberg's theory has 6 stages organized into 3 levels: Pre-conventional (stages 1-2), Conventional (stages 3-4), and Post-conventional (stages 5-6).",
      subject: "Child Development",
      category: "cg-teacher-2026",
      difficulty: "easy",
      tags: ["Kohlberg", "Moral Development"],
    },
    {
      text: "Which type of play involves children playing alongside each other but not interacting?",
      options: ["Cooperative play", "Parallel play", "Associative play", "Solitary play"],
      correctAnswer: 1,
      explanation: "Parallel play occurs when children play near each other using similar materials but without interacting. This is common in toddlers aged 2-3 years.",
      subject: "Child Development",
      category: "cg-teacher-2026",
      difficulty: "medium",
      tags: ["Play", "Social Development"],
    },
    // Reasoning
    {
      text: "If TEACHER is coded as VGCEJGT, how is STUDENT coded?",
      options: ["UVWFGPV", "UVWFGPW", "TUVEFOU", "UVWDGPV"],
      correctAnswer: 0,
      explanation: "Each letter is shifted 2 positions forward in the alphabet. S→U, T→V, U→W, D→F, E→G, N→P, T→V = UVWFGPV",
      subject: "Reasoning",
      category: "cg-teacher-2026",
      difficulty: "hard",
      tags: ["Coding-Decoding", "Logical Reasoning"],
    },
    {
      text: "Find the odd one out: 3, 5, 7, 9, 11",
      options: ["3", "9", "11", "5"],
      correctAnswer: 1,
      explanation: "3, 5, 7, 11 are prime numbers. 9 = 3×3 is not a prime number, so 9 is the odd one out.",
      subject: "Reasoning",
      category: "cg-teacher-2026",
      difficulty: "easy",
      tags: ["Number Series", "Odd One Out"],
    },
    // Hindi
    {
      text: "हिंदी में 'वर्ण' के कितने भेद होते हैं?",
      options: ["2", "3", "4", "5"],
      correctAnswer: 0,
      explanation: "हिंदी में वर्ण के दो भेद होते हैं: स्वर और व्यंजन।",
      subject: "Hindi",
      category: "cg-teacher-2026",
      difficulty: "easy",
      tags: ["व्याकरण", "वर्ण"],
    },
    {
      text: "रस के कितने प्रकार माने गए हैं?",
      options: ["7", "8", "9", "11"],
      correctAnswer: 2,
      explanation: "रस नौ प्रकार के माने गए हैं जिन्हें नवरस कहते हैं: श्रृंगार, हास्य, करुण, रौद्र, वीर, भयानक, बीभत्स, अद्भुत, और शांत।",
      subject: "Hindi",
      category: "cg-teacher-2026",
      difficulty: "medium",
      tags: ["साहित्य", "रस"],
    },
    // Current Affairs
    {
      text: "Chhattisgarh was carved out from which state?",
      options: ["Madhya Pradesh", "Maharashtra", "Uttar Pradesh", "Odisha"],
      correctAnswer: 0,
      explanation: "Chhattisgarh was formed on November 1, 2000, when it was carved out from the southeastern part of Madhya Pradesh. It became the 26th state of India.",
      subject: "Current Affairs",
      category: "cg-teacher-2026",
      difficulty: "easy",
      tags: ["Chhattisgarh", "History", "GK"],
    },
    {
      text: "What is the capital of Chhattisgarh?",
      options: ["Bilaspur", "Raipur", "Durg", "Korba"],
      correctAnswer: 1,
      explanation: "Raipur is the capital city of Chhattisgarh. It is also the largest city in the state.",
      subject: "Current Affairs",
      category: "cg-teacher-2026",
      difficulty: "easy",
      tags: ["Chhattisgarh", "Capital", "GK"],
    },
    // CG TET
    {
      text: "According to Right to Education Act 2009, what is the minimum age for admission in Class 1?",
      options: ["5 years", "6 years", "7 years", "8 years"],
      correctAnswer: 1,
      explanation: "The Right to Education Act 2009 mandates that children should be at least 6 years old for admission to Class 1.",
      subject: "CG TET",
      category: "cg-teacher-2026",
      difficulty: "easy",
      tags: ["RTE", "Education Policy", "CG TET"],
    },
    {
      text: "What percentage of seats in government schools must be reserved for economically weaker sections under RTE Act 2009?",
      options: ["15%", "20%", "25%", "30%"],
      correctAnswer: 2,
      explanation: "Under the Right to Education Act 2009, private schools are required to reserve 25% of their seats for children from economically weaker sections and disadvantaged groups.",
      subject: "CG TET",
      category: "cg-teacher-2026",
      difficulty: "medium",
      tags: ["RTE", "EWS", "Education Policy"],
    },
    // English
    {
      text: "Which of the following sentences is grammatically correct?",
      options: [
        "She don't like coffee.",
        "She doesn't likes coffee.",
        "She doesn't like coffee.",
        "She not like coffee.",
      ],
      correctAnswer: 2,
      explanation: "'She doesn't like coffee' is grammatically correct. With third person singular subjects (she/he/it), we use 'doesn't' followed by the base form of the verb.",
      subject: "English",
      category: "cg-teacher-2026",
      difficulty: "easy",
      tags: ["Grammar", "Subject-Verb Agreement"],
    },
    {
      text: "The word 'pedagogy' comes from which language?",
      options: ["Latin", "Greek", "French", "German"],
      correctAnswer: 1,
      explanation: "The word 'pedagogy' comes from the Greek word 'paidagogos' (paid = child, agogos = leader/guide), referring to the art and science of teaching.",
      subject: "English",
      category: "cg-teacher-2026",
      difficulty: "medium",
      tags: ["Etymology", "Vocabulary"],
    },
  ];

  const questionIds: string[] = [];
  for (const q of questions) {
    const id = randomUUID();
    questionIds.push(id);
    await db
      .insert(questionsTable)
      .values({ id, ...q })
      .onConflictDoNothing();
  }

  console.log(`${questionIds.length} questions created`);

  // 4. Mock tests
  const mockTests = [
    {
      id: randomUUID(),
      title: "CG Teacher 2026 - Full Mock Test 1",
      category: "cg-teacher-2026",
      subject: null,
      duration: 120,
      totalQuestions: 150,
      isPremium: false,
      difficulty: "medium",
      negativeMarking: 0,
      questionIds: questionIds.slice(0, 15),
      isActive: true,
    },
    {
      id: randomUUID(),
      title: "CG TET Paper 1 - Mock Test",
      category: "cg-teacher-2026",
      subject: "CG TET",
      duration: 90,
      totalQuestions: 50,
      isPremium: false,
      difficulty: "medium",
      negativeMarking: 0,
      questionIds: [questionIds[11], questionIds[12]].filter(Boolean),
      isActive: true,
    },
    {
      id: randomUUID(),
      title: "Pedagogy & Child Development - Advanced Test",
      category: "cg-teacher-2026",
      subject: "Pedagogy",
      duration: 60,
      totalQuestions: 50,
      isPremium: true,
      difficulty: "hard",
      negativeMarking: 0.25,
      questionIds: questionIds.slice(0, 5),
      isActive: true,
    },
    {
      id: randomUUID(),
      title: "CG Teacher Reasoning Master Test",
      category: "cg-teacher-2026",
      subject: "Reasoning",
      duration: 45,
      totalQuestions: 30,
      isPremium: false,
      difficulty: "easy",
      negativeMarking: 0,
      questionIds: [questionIds[5], questionIds[6]].filter(Boolean),
      isActive: true,
    },
  ];

  for (const mt of mockTests) {
    await db.insert(mockTestsTable).values(mt).onConflictDoNothing();
  }

  console.log(`${mockTests.length} mock tests created`);

  // 5. PDF Notes
  const notes = [
    {
      id: randomUUID(),
      title: "CG Teacher 2026 Complete Syllabus Guide",
      description: "Comprehensive syllabus breakdown for CG Teacher Exam 2026 covering all subjects, exam pattern, marking scheme and preparation strategy.",
      category: "cg-teacher-2026",
      subject: "General",
      isPremium: false,
      fileType: "pdf",
      fileURL: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf",
      thumbnailURL: null,
      downloadCount: 0,
      fileSizeKb: 1200,
      pageCount: 48,
      price: 0,
    },
    {
      id: randomUUID(),
      title: "Pedagogy & Child Development - Complete Notes",
      description: "Detailed notes covering Piaget, Vygotsky, Kohlberg, learning theories, assessment types, and inclusive education for CG Teacher exam.",
      category: "cg-teacher-2026",
      subject: "Pedagogy",
      isPremium: false,
      fileType: "pdf",
      fileURL: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf",
      thumbnailURL: null,
      downloadCount: 0,
      fileSizeKb: 2400,
      pageCount: 96,
      price: 0,
    },
    {
      id: randomUUID(),
      title: "Hindi Vyakaran - Advanced Notes (CG Teacher)",
      description: "Complete Hindi grammar notes: Sandhi, Samas, Ras, Alankar, Karak, Tense forms and literary devices for CG Teacher Hindi paper.",
      category: "cg-teacher-2026",
      subject: "Hindi",
      isPremium: false,
      fileType: "pdf",
      fileURL: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf",
      thumbnailURL: null,
      downloadCount: 0,
      fileSizeKb: 1800,
      pageCount: 72,
      price: 0,
    },
    {
      id: randomUUID(),
      title: "CG Teacher 2026 - 5000 Practice Questions Bank",
      description: "Exclusive 5000+ MCQ question bank with detailed explanations covering all subjects. Organized chapter-wise with difficulty levels.",
      category: "cg-teacher-2026",
      subject: "General",
      isPremium: true,
      fileType: "pdf",
      fileURL: null,
      thumbnailURL: null,
      downloadCount: 0,
      fileSizeKb: 8500,
      pageCount: 340,
      price: 149,
    },
    {
      id: randomUUID(),
      title: "Chhattisgarh GK & Current Affairs 2025-26",
      description: "State-specific GK covering CG history, geography, culture, economy, current government policies and recent events for CG Teacher exam.",
      category: "cg-teacher-2026",
      subject: "Current Affairs",
      isPremium: true,
      fileType: "pdf",
      fileURL: null,
      thumbnailURL: null,
      downloadCount: 0,
      fileSizeKb: 3200,
      pageCount: 128,
      price: 99,
    },
    {
      id: randomUUID(),
      title: "CG TET Previous Year Papers (2019-2024)",
      description: "Complete collection of CG TET previous year question papers with solutions and detailed analysis. Essential for understanding exam pattern.",
      category: "cg-teacher-2026",
      subject: "CG TET",
      isPremium: true,
      fileType: "pdf",
      fileURL: null,
      thumbnailURL: null,
      downloadCount: 0,
      fileSizeKb: 5600,
      pageCount: 224,
      price: 199,
    },
  ];

  for (const note of notes) {
    await db.insert(notesTable).values(note).onConflictDoNothing();
  }

  console.log(`${notes.length} notes created`);
  console.log("CG Teacher 2026 seeding complete!");
  await pool.end();
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
