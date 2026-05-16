# ExamAI — AI-Powered Exam Preparation Platform

An Indian competitive exam preparation platform (SSC, UPSC, Banking, Railway, CTET, Police, Defence, and more) with mock tests, notes, leaderboard, student dashboard, and admin panel.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/exam-platform run dev` — run the frontend (dynamic port via $PORT)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string
- Firebase env vars (set in Secrets): `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`
- Cloudinary (set in Secrets): `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_CLOUD_NAME` (server-side), `VITE_CLOUDINARY_CLOUD_NAME` (frontend). The server reads `CLOUDINARY_CLOUD_NAME` with a fallback to `VITE_CLOUDINARY_CLOUD_NAME`.

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React 19 + Vite, Tailwind CSS, shadcn/ui, Framer Motion, Recharts, wouter
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Auth: Firebase Authentication (email/password + Google)
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI spec (source of truth for all API contracts)
- `lib/db/src/schema/` — Drizzle table definitions (examCategories, questions, mockTests, quizResults, notes, premiumPlans, leaderboard)
- `lib/api-client-react/src/generated/` — Generated React Query hooks (do not edit)
- `lib/api-zod/src/generated/api.ts` — Generated Zod schemas for server-side validation
- `artifacts/api-server/src/routes/` — Express route handlers (exams, leaderboard, notes, premium, results, stats)
- `artifacts/exam-platform/src/` — React frontend
  - `src/lib/firebase.ts` — Firebase app init
  - `src/lib/auth-context.tsx` — Auth context (login, register, Google auth, logout)
  - `src/pages/` — All page components
  - `src/components/` — Shared components (Navbar, Footer, layout)

## Architecture decisions

- Firebase Auth handles identity; user UID is passed to the backend to scope data
- The backend is Firebase-auth-agnostic — it accepts userId strings directly (no JWT verification in dev)
- Codegen script patches `lib/api-zod/src/index.ts` after orval runs to avoid TS2308 barrel collision from path-param `*Params` types
- `orval.config.ts` uses `mode: "single"` for the Zod output to avoid the types subfolder collision
- Mock tests store `questionIds[]` for explicit question assignment; falls back to category-based lookup if empty

## Product

- **Public**: Homepage with hero, platform stats, exam categories, leaderboard preview, and premium plans
- **Auth**: Email/password and Google Sign In via Firebase
- **Student Dashboard**: XP, rank, streak, accuracy charts, recent results, AI recommendations, weekly activity
- **Mock Tests**: Category/difficulty filter, timed MCQ interface, mark-for-review, negative marking, instant results
- **Results Analysis**: Score breakdown, subject-wise pie/bar charts, weak topic identification
- **Notes & PDFs**: Searchable notes library with premium lock
- **Leaderboard**: Global and category-filtered rankings
- **Admin Panel**: Platform stats, questions CRUD, mock test management

## User preferences

- Dark mode by default, deep slate/indigo + electric blue/violet palette
- Dense but organized information layout
- No emojis in the UI

## Gotchas

- After any OpenAPI spec change, MUST run codegen: `pnpm --filter @workspace/api-spec run codegen`
- Do NOT add leaf workspace packages to root `tsconfig.json` references
- When using `query: { enabled: ... }` in hooks, MUST also pass `queryKey`
- `orval` regenerates `lib/api-zod/src/index.ts` — the codegen script overwrites it with the single-export version

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
