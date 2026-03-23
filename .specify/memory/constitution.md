<!--
Sync Impact Report
==================
Version change: [UNVERSIONED] → 1.0.0
Modified principles: N/A — initial population from template
Added sections:
  - Core Principles (6 principles, all new)
  - Design System & Accessibility Requirements (new)
  - Development Workflow & Quality Gates (new)
  - Governance (new)
Removed sections: N/A
Templates reviewed:
  - .specify/templates/plan-template.md ✅ — Constitution Check gates are resolved
    dynamically at plan-generation time; no structural update required.
  - .specify/templates/spec-template.md ✅ — generic; Success Criteria section already
    accommodates performance/a11y metrics defined here.
  - .specify/templates/tasks-template.md ✅ — setup phase already covers linting/tooling;
    sample paths are language-agnostic placeholders, no change needed.
  - .specify/templates/agent-file-template.md ✅ — Code Style section is auto-generated
    from plan files; principles are enforced at runtime.
Follow-up TODOs: None — all placeholder tokens resolved.
-->

# Frontend Engineering Constitution

## Core Principles

### I. TypeScript & Code Quality (NON-NEGOTIABLE)

The entire frontend codebase MUST be written in strict TypeScript. The `any` type is
forbidden unless an explicit inline justification comment is present and the usage is
approved during PR review.

- `tsconfig.json` MUST enable `strict: true` and `noImplicitAny: true`; these flags
  MUST NOT be disabled or overridden in sub-configurations.
- Every exported function, class, component, and hook MUST carry explicit type
  annotations; type inference is acceptable only for local variables with obvious types.
- Naming conventions MUST be meaningful and self-documenting: PascalCase for React
  components and TypeScript types/interfaces; camelCase for functions, variables, and
  hooks; SCREAMING_SNAKE_CASE for module-level constants.
- Code MUST follow strict separation of concerns: UI rendering, business logic, and
  data-fetching layers are kept in distinct modules; a component file MUST NOT contain
  raw API calls or complex algorithmic logic.
- DRY (Don't Repeat Yourself) is enforced: any logic duplicated across two or more
  locations MUST be extracted into a shared utility, hook, or component. Retained
  duplication MUST be justified in a comment.
- All code MUST pass ESLint and Prettier checks with zero warnings (`--max-warnings 0`).

### II. Testing Standards (NON-NEGOTIABLE)

Automated tests are a first-class deliverable. A feature is not complete until its
tests exist, pass, and meet coverage requirements.

- Unit tests are REQUIRED for all critical logic, utility functions, custom hooks, and
  presentational components. The minimum coverage threshold is **80 %** for both line
  and branch coverage; regressions below this threshold block merges.
- Integration tests MUST cover user-facing flows that span multiple components or
  involve state management.
- End-to-end tests (e.g., Playwright or Cypress) MUST be written for every critical
  user path (e.g., authentication, primary workflows, checkout).
- Tests MUST be deterministic and isolated: no shared mutable state between test cases;
  no real network calls in unit or integration suites — use mocks, stubs, or MSW.
- Test descriptions MUST be human-readable and clearly express the precondition, action,
  and expected outcome (e.g., `it("shows error message when login fails with 401")`).
- Flaky tests MUST be triaged within one sprint; recurring flakiness leads to mandatory
  removal and rewrite.

### III. User Experience Consistency

A unified, accessible, and responsive UI is non-negotiable. Every user-facing change
MUST be validated against the project design system before merging.

- All UI elements MUST be sourced from or extend the shared component library; ad-hoc
  inline styles that bypass the design system are forbidden.
- Components MUST meet WCAG 2.1 AA accessibility standards: keyboard navigation, correct
  ARIA roles and labels, sufficient color contrast (≥ 4.5:1 for normal text).
- Responsive layouts MUST be verified across the defined set of breakpoints before
  merging; untested breakpoints are treated as regressions.
- State management patterns MUST be predictable and consistent; component side effects
  MUST be contained, documented, and reversible where possible (e.g., cleanup in
  `useEffect` return).
- Every user-initiated action MUST provide immediate, clear feedback: loading indicators,
  inline error messages, and success confirmations are required; silent failures are
  forbidden.

### IV. Performance Requirements

Performance is a feature. Every change MUST be evaluated for its rendering and network
impact before landing.

- Unnecessary re-renders are forbidden: `React.memo`, `useMemo`, and `useCallback` MUST
  be applied where profiling (React DevTools Profiler) confirms a measurable benefit;
  speculative memoization without evidence is equally forbidden.
- Route-level code splitting via `React.lazy` and dynamic `import()` is REQUIRED for
  all page-level components and any sub-tree exceeding 50 kB (gzipped).
- API calls MUST be de-duplicated and cached at the appropriate layer (e.g., React
  Query, SWR); every request MUST be accompanied by a loading state and an error state
  in the UI.
- Core Web Vitals targets: LCP ≤ 2.5 s, FID/INP ≤ 100 ms, CLS ≤ 0.1. Any regression
  against these thresholds MUST be investigated and resolved before the release is
  promoted to production.
- Bundle size budgets MUST be configured and enforced in CI (e.g., bundlesize or
  size-limit). Adding a new dependency requires a comment in the PR justifying its size
  and necessity.

### V. Development Standards

Clean, reviewable, and maintainable code is the baseline expectation for every commit.

- The codebase MUST always target the latest **stable** major version of React and all
  direct production dependencies; major version upgrades require a dedicated PR with a
  written migration plan and a rollback strategy.
- Pre-commit hooks (Husky + lint-staged) MUST run ESLint, Prettier formatting check,
  and TypeScript type-checking (`tsc --noEmit`) before every commit. Bypassing hooks
  via `--no-verify` is forbidden except in documented emergencies approved in writing by
  a senior engineer.
- Git commits MUST follow the Conventional Commits specification (`feat:`, `fix:`,
  `chore:`, `refactor:`, `test:`, `docs:`, etc.) with a clear, scoped description.
- All code changes MUST be submitted via Pull Request with at least one approving review
  from a qualified peer before merging into `main` or `develop`.
- Feature branches MUST be short-lived (≤ 2 weeks); long-running branches require
  documented justification and MUST be rebased onto the base branch at least weekly.

### VI. Language & Tooling Constraints (NON-NEGOTIABLE)

TypeScript is the sole permitted language for all source files in this codebase.

- No `.js` or `.jsx` files may be added to the `src/` tree. Config files outside `src/`
  that do not support TypeScript (e.g., certain build-tool config formats) are the only
  permitted exception; each such file MUST be listed in a dedicated exception register
  in the repository's `CONTRIBUTING.md`.
- ESLint configuration MUST include, at minimum: `@typescript-eslint/recommended`,
  `react-hooks/rules-of-hooks`, `react-hooks/exhaustive-deps`, and
  `jsx-a11y/recommended`.
- Prettier MUST be the sole code formatter for all file types in the project; editor
  plugins are permitted only if they delegate to the project's Prettier configuration.
- The CI pipeline MUST gate all merges on:
  1. TypeScript compilation (`tsc --noEmit`) — zero errors.
  2. ESLint (`eslint --max-warnings 0`) — zero warnings.
  3. Prettier check (`prettier --check`) — no formatting drift.
  4. Full test suite pass with coverage at or above threshold.
  5. Bundle size budget check — no budget overruns.
- Compiled output artefacts MUST NOT be committed to the repository; `.gitignore` MUST
  exclude all build directories.

## Design System & Accessibility Requirements

All UI contributions MUST comply with the project design system. The shared component
library is the single source of truth for spacing, color tokens, typography, and
interaction patterns.

- Design tokens (colors, spacing, typography scales, elevation) MUST be consumed from
  the project token file (e.g., `tokens.ts` or CSS custom properties); hard-coded color
  values and spacing literals in component files are forbidden.
- New primitive or compound components MUST be reviewed by a design-system owner (or a
  nominated reviewer) before merging.
- Storybook stories are REQUIRED for every shared UI component, covering all documented
  variants, sizes, and states (default, hover, focus, disabled, error).
- Automated accessibility audits using `axe-core` (e.g., via `jest-axe` or
  `@storybook/addon-a11y`) MUST run in CI; zero WCAG 2.1 AA violations are required
  before a component PR can be merged.
- Color contrast ratios MUST be verified programmatically; manual exceptions require a
  WCAG dispension note approved by the design owner.

## Development Workflow & Quality Gates

Feature development follows a structured lifecycle that enforces quality at each stage.
Quality gates are hard stops; bypassing any gate requires explicit documented sign-off.

- **Quality Gate 1 — Pre-commit**: ESLint, Prettier, TypeScript type-check, and unit
  tests for changed files MUST pass before every commit (enforced by pre-commit hooks).
- **Quality Gate 2 — Pull Request / CI**: Full test suite, coverage threshold (≥ 80 %),
  bundle size budget, accessibility audit (`axe-core`), and TypeScript strict-mode
  compilation MUST all pass. At least one peer review approval is required.
- **Quality Gate 3 — Staging**: Smoke tests and Core Web Vitals measurement run against
  the staging environment. Any regression in LCP, INP, or CLS blocks promotion to
  production.
- **Quality Gate 4 — Production**: Feature rollout MUST use feature flags for incremental
  exposure; error rates and performance metrics MUST be monitored for ≥ 24 hours
  post-deploy. A rollback plan MUST be documented in the PR before deploy.
- Breaking changes to shared components or public API contracts MUST include a
  deprecation notice in the previous sprint's release and a migration guide linked from
  the PR.

## Governance

This constitution supersedes all other team conventions, README guidance, and verbal
agreements. It is the authoritative reference for all engineering decisions on this
codebase.

- Amendments MUST be proposed via Pull Request, include a written rationale, identify
  all affected templates and documentation, and receive approval from at least two senior
  engineers before merging.
- The `CONSTITUTION_VERSION` MUST be incremented following semantic versioning:
  MAJOR — governance/principle removals or redefinitions;
  MINOR — new principle or material expansion of an existing one;
  PATCH — clarifications, wording, typographical corrections.
- All PR reviews MUST verify compliance with the principles relevant to the change under
  review; non-compliance blocks approval.
- Exceptions to any principle MUST be documented with an inline
  `// CONSTITUTION-EXCEPTION: <principle-id> — <reason>` comment and noted in the PR
  description. Exceptions are time-boxed (maximum one quarter) and reviewed at the next
  quarterly governance session.
- A quarterly constitution review MUST be conducted by engineering leads to assess
  relevance, resolve deferred TODOs, and retire or amend outdated rules.

**Version**: 1.0.0 | **Ratified**: 2026-03-23 | **Last Amended**: 2026-03-23
