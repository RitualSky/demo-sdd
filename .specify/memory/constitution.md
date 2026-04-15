<!--
SYNC IMPACT REPORT
==================
Version change: (none) → 1.0.0
Added sections:
  - Core Principles (I–V)
  - Development Workflow
  - Quality Gates & Review Process
  - Governance
Modified principles: N/A (initial ratification)
Removed sections: N/A

Templates reviewed:
  ✅ .specify/templates/plan-template.md
     Constitution Check section already present; gates reference constitution file — compatible.
  ✅ .specify/templates/spec-template.md
     Success Criteria and Functional Requirements sections align with testable/measurable
     requirements mandated by Principle II. No changes required.
  ✅ .specify/templates/tasks-template.md
     Phase structure, test-first ordering, and parallel task conventions align with
     Principles II and III. No changes required.
  ✅ .specify/templates/agent-file-template.md
     Generic placeholders; no agent-specific (CLAUDE-only) language found. Compatible.
  ⚠ .specify/templates/commands/ — directory is empty; nothing to review.

Deferred placeholders: None.
Follow-up TODOs: None.
-->

# demo-sdd Constitution

## Core Principles

### I. Code Quality (NON-NEGOTIABLE)

Every change to the codebase MUST leave it in a state that is at least as clean as it was found.
Specifically:

- Code MUST pass all configured linters and static-analysis tools with zero warnings before merge.
- Functions and modules MUST have a single, clearly named responsibility. Complexity that cannot
  be named simply MUST be broken down further.
- Magic numbers, inline secrets, and hard-coded environment-specific values are PROHIBITED;
  named constants or configuration files MUST be used instead.
- Duplication is a defect: shared logic MUST be extracted into a reusable module rather than
  copied. Three or more identical call-sites are the trigger.
- Dead code (unreachable, commented-out, or abandoned branches) MUST be deleted, not retained
  "just in case." Version control is the safety net.

**Rationale**: Accumulating technical debt accelerates non-linearly. Enforcing quality at every
commit prevents the exponential cost of a large-scale cleanup later.

### II. Test-First & Testing Standards (NON-NEGOTIABLE)

Tests are written and reviewed BEFORE implementation code is written:

- The Red-Green-Refactor cycle is MANDATORY: a failing test MUST exist before any production
  code is added; the test suite MUST pass before a feature is considered done.
- Every public contract (API endpoint, public function, CLI command) MUST have at least one
  contract/integration test that exercises the real behavior — mocks MUST NOT replace the
  primary behavior under test.
- Unit tests MUST cover all non-trivial branching logic (conditionals, error paths,
  boundary values). A minimum of 80% line coverage is the floor, not the target.
- Tests MUST be deterministic: no time-dependent, network-dependent, or random output in
  assertions without explicit isolation.
- Test names MUST describe behavior ("returns 404 when resource not found"), not implementation
  ("test_get_function_line_42").

**Rationale**: Tests discovered after implementation chase coverage metrics rather than
validating behavior. Front-loading tests ensures the implementation actually solves the problem.

### III. User Experience Consistency

All user-facing surfaces (UI, CLI, API responses, error messages) MUST follow a single,
documented interaction model:

- Error messages MUST be actionable: they MUST state what went wrong, why, and how to fix it.
  Vague messages like "An error occurred" are PROHIBITED.
- Response structures MUST be consistent across all endpoints: a success shape and an error
  shape MUST be defined in the project contracts and MUST NOT diverge.
- Terminology used in the UI MUST match the terminology used in the API, documentation, and
  error messages. A project-wide glossary MUST be maintained when domain terms are ambiguous.
- Any interaction that takes longer than 300 ms MUST provide visible feedback to the user
  (progress indicator, loading state, or async acknowledgement).
- Breaking changes to user-facing interfaces MUST be communicated via a deprecation period
  of at least one release cycle before removal.

**Rationale**: Inconsistency in UX forces users to build and maintain multiple mental models.
Consistency reduces cognitive load and support burden alike.

### IV. Performance Requirements

Performance is a feature and MUST be treated as a first-class requirement, not an afterthought:

- Every feature specification MUST declare measurable performance goals
  (e.g., p95 latency, throughput, memory ceiling, render time) before implementation begins.
- A feature that violates its stated performance goals at the time of review MUST NOT merge,
  even if all other tests pass.
- Queries and data access patterns MUST be reviewed for N+1 problems, missing indexes, and
  unbounded result sets before merge.
- Client-side bundles and assets MUST be audited for size regressions on each release;
  additions that increase payload by more than 10% MUST be explicitly justified.
- Performance benchmarks for critical paths MUST be part of the CI pipeline and MUST fail
  the build when regressions are detected.

**Rationale**: Performance problems found in production are orders of magnitude more expensive
to fix than those caught during development. Budgeting performance up front prevents scope creep
into "we'll optimize later" territory, which rarely arrives.

### V. Simplicity & Maintainability

Complexity MUST be justified; the simplest solution that satisfies the requirements is the
correct solution:

- Abstractions MUST be earned by at least three concrete call-sites or a demonstrable
  extensibility requirement. Speculative abstractions are PROHIBITED.
- Dependencies (libraries, services, infrastructure) MUST be evaluated for long-term
  maintenance cost before adoption; a simpler in-house solution is preferred when the
  dependency is large and the usage is narrow.
- Every architectural decision that adds complexity MUST be documented in the relevant
  plan with an explicit justification and the simpler alternatives that were rejected.
- Code MUST be optimized for readability first; micro-optimizations that obfuscate intent
  are PROHIBITED unless backed by a benchmark proving the gain is necessary for the
  stated performance goal.

**Rationale**: Complexity is the primary driver of bugs, onboarding friction, and velocity
loss. Keeping the system simple is not laziness — it is discipline.

## Development Workflow

The following workflow is MANDATORY for all feature work:

1. **Specification first**: A feature MUST have an accepted spec (`spec.md`) before
   implementation planning begins. Work MUST NOT start on unspecified features.
2. **Plan before code**: An implementation plan (`plan.md`) MUST be reviewed and accepted
   before any production code is written. The plan MUST include a Constitution Check gate.
3. **Test before implement**: Tests for each user story MUST be written and confirmed to fail
   before the corresponding implementation is committed (see Principle II).
4. **Incremental delivery**: Each user story MUST be independently deployable and testable.
   Big-bang deliveries that cannot be validated in isolation are PROHIBITED.
5. **Commit hygiene**: Each commit MUST correspond to one logical unit of work. Commits that
   bundle unrelated changes MUST be rejected in review.

## Quality Gates & Review Process

The following gates are MANDATORY before any feature is considered shippable:

- **Constitution Check** (plan phase): Reviewer confirms plan alignment with all five
  Core Principles. Any violation MUST be documented in the plan's Complexity Tracking table
  with justification.
- **Code Review** (implementation phase): At least one peer review is required for every
  pull request. Reviews MUST verify: linting passes, test coverage meets threshold, no
  dead code introduced, UX consistency maintained, and no performance regressions.
- **CI Gate** (automated): The pipeline MUST run linting, full test suite, and performance
  benchmarks. A failing CI build MUST NOT be merged, regardless of urgency.
- **UX Consistency Check**: Any PR modifying user-facing surfaces MUST verify that response
  shapes, error messages, and terminology conform to project contracts and the glossary.

## Governance

This constitution supersedes all other project practices, conventions, and documentation.
When a contradiction exists between this document and any other, this document prevails.

**Amendment procedure**:

1. Propose the amendment in writing, including motivation and impact on existing features.
2. All active contributors MUST review and acknowledge the proposal.
3. Amendments MUST increment the version number according to the versioning policy below.
4. A migration plan MUST accompany any amendment that introduces backward-incompatible
   changes to existing workflows or interfaces.

**Versioning policy**:

- MAJOR: Removal or redefinition of an existing principle, or backward-incompatible
  governance change.
- MINOR: Addition of a new principle, section, or materially expanded guidance.
- PATCH: Clarifications, wording improvements, or non-semantic refinements.

**Compliance review**: All PRs and architectural decisions MUST be evaluated against this
constitution. Any complexity introduced beyond what principles permit MUST be explicitly
justified in the relevant plan document. Unjustified complexity is grounds for rejection.

**Runtime guidance**: Refer to `.specify/memory/agent-file.md` (when present) for
up-to-date technology-specific development commands and code style guidance.

**Version**: 1.0.0 | **Ratified**: 2026-04-15 | **Last Amended**: 2026-04-15
