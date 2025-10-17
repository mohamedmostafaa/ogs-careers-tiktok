# OGS Careers – Comprehensive Codebase Audit

This audit provides a deep technical assessment of the OGS Careers Next.js application, covering architecture, configuration, authentication, authorization, server actions, data layer, AI integration, UI/UX, performance, security, and deployment readiness. It includes actionable recommendations and prioritized fixes.

## Executive Summary

- Overall: Well-structured Next.js App Router project with a clear domain model and shadcn/ui components. Uses Neon PostgreSQL and Vercel AI SDK for Gemini-based matching. Good feature breadth and developer experience.
- Biggest risks:
  - Insecure session scheme: a raw `user_id` in cookie (`cookies('session')`) without signing/expiry/CSRF. Not production-safe.
  - Missing authorization in several server actions (`application-actions.ts` and `candidate-actions.ts`), allowing cross-account data modification.
  - Secret exposure risk: real DB credentials present in `.env` (excluded by `.gitignore` but must be rotated and secured).
  - Next config ignores TypeScript build errors, weakening reliability.
- Biggest opportunities:
  - Add robust auth (NextAuth/Clerk/custom JWT), enforce RBAC in all server actions, and secure cookies.
  - Index and pagination for job and application queries.
  - Input validation via `zod` everywhere, especially in server actions.
  - Harden AI calls (timeouts, retries) and resume parsing pipeline.

## Architecture Overview

- Framework: Next.js 15 (App Router), Server Components + Server Actions.
- UI: shadcn/ui (Radix primitives), Tailwind CSS v4, `clsx` + `tailwind-merge` and `cva`.
- Data: Neon PostgreSQL via `@neondatabase/serverless` HTTP driver; `lib/db.ts` exports `sql` and `query` (aliases).
- AI: Vercel AI SDK (`generateObject`, `generateText`) with Gemini models for match scoring and resume parsing.
- Storage: Vercel Blob for resume uploads.
- Pages: `/`, `/jobs`, `/jobs/[id]`, `/jobs/[id]/apply`, `/jobs/my-jobs`, `/candidate/profile`, `/candidate/dashboard`, `/employer/dashboard`, `/employer/applications`, `/employer/analytics`, `/admin/analytics`, `/notifications`.

## Configuration & Environment

- Env variables in use:
  - `DATABASE_URL` (required by `lib/db.ts`).
  - `GOOGLE_GENERATIVE_AI_API_KEY` for AI.
  - `BLOB_READ_WRITE_TOKEN` for Vercel Blob.
- Observed `.env` contains multiple Neon connection variants including `DATABASE_URL`, `POSTGRES_URL`, and raw credentials. `.gitignore` excludes `.env*`, but the credentials in `.env` are active and should be rotated.
- Next config: `typescript.ignoreBuildErrors: true` and `images.unoptimized: true` (disabled optimization).

Recommendations:
- Rotate any exposed DB credentials immediately; use provider-managed secrets (Vercel/1Password/GitHub Encrypted Secrets).
- Standardize on `DATABASE_URL`; remove stray unused variants from local `.env` to reduce confusion.
- Set `typescript.ignoreBuildErrors: false` in `next.config.mjs` for production.
- Prefer `.env.local` for development; never commit `.env` or real secrets.

## Database Schema & Data Layer

Schema files: `scripts/001-create-schema.sql`, `scripts/002-seed-data.sql`.

- Tables: `users`, `employers`, `candidates`, `jobs`, `applications`, `messages`, `notifications`.
- Constraints:
  - `users.role` is validated; `employers.user_id` and `candidates.user_id` are `UNIQUE` + FK to users.
  - `applications` has `UNIQUE(job_id, candidate_id)` preventing duplicates.
- Gaps:
  - Missing indexes for frequent filters and joins.
  - `jobs` lacks `status` index; search involves `ILIKE` across `title`, `description`, `location`, `job_type` without backing indexes.

Index recommendations (high impact):
- `jobs (status)`, `jobs (employer_id)`, `applications (job_id)`, `applications (candidate_id)`, `notifications (user_id, read)`.
- Full-text search: `GIN` index on `to_tsvector('english', title || ' ' || description)`; switch queries to `to_tsquery/plainto_tsquery` for scalable text search.
- Optional: `jobs (lower(location))`, `jobs (job_type)` to accelerate filters.

Data access:
- `lib/db.ts` uses Neon HTTP driver (`sql` template tag). Safe parameterization is used throughout server actions (good against SQL injection).
- Consistency: some files use `sql`, others `query` alias; it’s fine but unify usage and return typing for clarity.

## Authentication & Authorization

Auth helpers: `lib/auth.ts`.

- Current session scheme: retrieves `cookies('session')` and treats it as `user_id`. No signing, encryption, expiry, CSRF, or rotation. Not production-ready.
- `requireAuth` / `requireRole` exist but are inconsistently applied.

Critical issues:
- `app/actions/application-actions.ts`:
  - `applyToJob(jobId, candidateId)` trusts client-provided `candidateId` without verifying it belongs to the current session.
  - `applyToJobWithScore(jobId, candidateId, matchScore)` same issue.
  - `updateApplicationStatus(applicationId, status)` allows anyone to update any application’s status; no session or employer ownership checks.
- `app/actions/candidate-actions.ts`:
  - `createOrUpdateProfile(userId, ...)` accepts arbitrary `userId` from client; no enforcement that the caller is that user.
  - `getCandidateProfile(userId)` same.

Mitigations (must-do):
- Replace cookie scheme with a proper session:
  - Option A: NextAuth.js (Credentials or OAuth) with JWT sessions; `getServerSession` in server actions; secure cookies.
  - Option B: Custom JWT in `HttpOnly`, `Secure` cookies, signed and time-bounded; XSRF token for mutations.
- Enforce RBAC and ownership on every server action:
  - Derive the `user.id` from session server-side; never trust client identifiers.
  - Validate role and resource ownership before writes.

Illustrative fixes:

- `applyToJob` (server-side derivation and authorization):

```ts
export async function applyToJob(jobId: string) {
  const user = await requireRole("candidate")
  const jobIdNum = Number.parseInt(jobId)

  // Get candidate by user_id tied to session
  const candidates = await sql`SELECT id, skills, experience, education FROM candidates WHERE user_id = ${user.id}`
  const candidate = candidates[0]
  if (!candidate) return { success: false, error: "Candidate profile not found" }

  // Check duplicates, compute match, insert, notify...
}
```

- `updateApplicationStatus` (verify employer ownership):

```ts
export async function updateApplicationStatus(applicationId: string, status: string) {
  const user = await requireRole("employer")
  const appIdNum = Number.parseInt(applicationId)

  // Ensure this application belongs to a job owned by the employer (user)
  const apps = await sql`
    SELECT a.id
    FROM applications a
    JOIN jobs j ON a.job_id = j.id
    JOIN employers e ON j.employer_id = e.id
    WHERE a.id = ${appIdNum} AND e.user_id = ${user.id}
  `
  if (apps.length === 0) return { success: false, error: "Unauthorized" }

  // Proceed with update...
}
```

- `createOrUpdateProfile` (bind to session):

```ts
export async function createOrUpdateProfile(formData: any, resumeFile: File | null) {
  const user = await requireRole("candidate")
  const userId = user.id
  // ... proceed with uploads and writes keyed to userId
}
```

## Server Actions & Business Logic

Reviewed files: `application-actions.ts`, `job-actions.ts`, `candidate-actions.ts`.

Strengths:
- Good use of parameterized SQL via Neon.
- Match scoring integrated at application time; employer notifications created.
- Employer job actions verify ownership with `requireRole("employer")` and joins (good).

Gaps:
- Missing authorization in application and candidate actions (as detailed above).
- Race window on duplicate application check; rely on unique constraint and catch violation to handle gracefully.
- Lack of structured input validation (`zod`) for server actions; trusting form data shape.

Recommendations:
- Add `zod` schemas per action; validate and coerce inputs.
- Wrap multi-step writes in transactions where appropriate (Neon serializes single statements; if you add multi-statement sequences, consider using advisory locks or rely on constraints and idempotency).
- Add rate limiting for mutations (per IP and per account) to deter abuse.

## AI Integration

- Match scoring: `lib/match.ts` uses `generateObject` with `google/gemini-2.0-flash`, employing a typed `zod` schema and robust fallback keyword matching (good resilience).
- Resume parsing: `candidate-actions.ts` uses `generateText` with `google/gemini-2.5-flash-image` but passes plain text. Use a text model for text-only resumes (e.g., `gemini-1.5-flash` or latest text-capable model). Consider structured extraction with `generateObject` + `zod` for stronger guarantees.

Operational hardening:
- Add timeouts and retry/backoff for AI calls.
- Guard against prompt injection by limiting what is displayed back to users and sanitizing output.
- Log AI errors with enough context for debugging (but never log sensitive resume contents).

## UI/UX & Styling

- Tailwind v4 setup via `@tailwindcss/postcss`; `globals.css` defines CSS variables for theming with `oklch` colors.
- shadcn/ui patterns with Radix primitives; consistent use of `cn` utility.
- Theme provider present (`components/theme-provider.tsx`), but `app/layout.tsx` hard-codes `<html className="dark">`, which can conflict with dynamic theme switching.

Issues:
- Header links: `/login` and `/register` do not exist; elsewhere app uses `/auth/signin`. Fix broken navigation.
- Accessibility: generally good semantic tags; ensure interactive elements have clear labels and focus states; verify color contrast for all variants.

Recommendations:
- Remove hard-coded `dark` class and wire `next-themes` `ThemeProvider` at the root to support dynamic themes.
- Fix auth routes in header to match actual sign-in/up pages.
- Add skeleton states and error boundaries for data-heavy pages.

## Performance & Maintainability

Query performance:
- Add pagination and `LIMIT/OFFSET` for `/jobs` and employer application lists; avoid fetching unbounded datasets.
- Add indexes as described in Database section.
- Switch text search to `tsvector` + `GIN` for scalability.

Rendering performance:
- Use list virtualization for large job/application lists.
- Memoize heavy client components and avoid unnecessary re-renders; keep server components for data fetching paths where possible.

Config & code quality:
- Stop ignoring TypeScript build errors in production.
- Strengthen types on SQL results (map rows to interfaces) to avoid `any` creep.
- Centralize data access patterns in a repository layer (e.g., `lib/repos/...`) to reduce duplication.
- Add ESLint with recommended configs; enable CI checks.

Reliability:
- Add error monitoring (Sentry) and structured logging to server actions.
- Use feature flags or safe defaults for AI features when keys are missing.

## Security

Authentication:
- Replace demo cookie session with a real auth system (NextAuth/Clerk/custom JWT). Enforce `HttpOnly`, `Secure`, `SameSite` on cookies and add CSRF protection for mutations.

Authorization:
- Enforce role and ownership on every server action. Never trust client-supplied IDs.

Data protection:
- Rotate exposed DB credentials; store secrets in a secure manager.
- Consider storing resumes as private blobs; serve via signed URLs. Evaluate regulatory needs (PII, data retention).

Hardening:
- Rate limit login, profile updates, and job application submissions.
- Input validation with `zod` across server actions.
- Audit for SSRF/injection vectors in AI prompts and storage.

Compliance & logging:
- Add audit logs for sensitive actions (profile updates, job changes, application status changes).
- Avoid logging sensitive data (emails, resume text); redact where necessary.

## Deployment Readiness

- Vercel-compatible; ensure env vars configured in dashboard (`DATABASE_URL`, `GOOGLE_GENERATIVE_AI_API_KEY`, `BLOB_READ_WRITE_TOKEN`).
- Turn on build error enforcement; add pre-deploy checks.
- Add health checks and smoke tests post-deploy.

## Prioritized Fix List

1. Auth & Authorization (Blocker):
   - Implement real session/auth.
   - Bind server actions to session-derived `user.id`; add RBAC and ownership checks.
2. Secrets (Critical):
   - Rotate DB credentials; remove real secrets from local `.env` if shared.
3. Validation & Rate Limiting (High):
   - Add `zod` schemas and rate limiting to mutations.
4. Indexing & Pagination (High):
   - Create required indexes; paginate lists; adopt full-text search.
5. Config Hygiene (Medium):
   - Stop ignoring TS build errors; unify types; add linting.
6. UI Routing (Medium):
   - Fix header auth links; integrate `ThemeProvider` at root.
7. AI Pipeline (Medium):
   - Use appropriate text model for resume parsing; add timeouts and retries.

## Suggested Test Coverage

- Unit tests: server actions authorization and validation, match scoring fallback behavior.
- Integration tests: applications flow (candidate applies; employer views/updates); job CRUD with ownership.
- E2E: critical pages routing and role-based visibility; notifications lifecycle.

## Appendix: Notable Code References

- Auth helpers: `lib/auth.ts` (demo-only; replace).
- Data layer: `lib/db.ts` (`sql` neon driver).
- Server actions with gaps:
  - `app/actions/application-actions.ts` — missing role/ownership checks.
  - `app/actions/candidate-actions.ts` — accepts arbitrary `userId`.
- Job actions (good pattern): `app/actions/job-actions.ts` — verifies employer ownership.
- UI header links issue: `components/header.tsx`.
- Theme handling conflict: `app/layout.tsx` and `components/theme-provider.tsx`.

---

If you’d like, I can open PRs to implement the must-do security fixes and add indexes/migrations. Let me know your preferred auth approach (NextAuth vs. custom JWT), and I’ll wire it up end-to-end.