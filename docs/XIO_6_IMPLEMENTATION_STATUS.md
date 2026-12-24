# XIO 6.0 implementation status

This document tracks the implementation boundary between the historical XIO 6.0 handoff and the current repository.

## Canonical foundation added in migration 008

- Outcomes, projects, milestones, tasks, decisions, and people are durable workspace-scoped records.
- Work Graph nodes and edges persist relationships between work and evidence. Edges are workspace-validated and cannot connect nodes across workspaces.
- Shadow observations distinguish observations, signals, hypotheses, and recommendations from verified facts.
- Action proposals, approvals, executions, and outcome verifications are separate records. The schema does not execute external actions.
- Learning Genome signals and learning events preserve provenance and constrain learning inputs to explicit user decisions, verified outcomes, signed provider results, reflections, and corrections.

## API boundary

- `GET /api/work-graph` returns the authenticated workspace's nodes and edges.
- `POST /api/work-graph` creates a node or a relationship.
- `GET /api/work-items` returns bounded, private workspace collections for outcomes, projects, tasks, decisions, and people; `POST` validates and creates those records; `PATCH` updates allowed fields and task completion state. Parent references are checked against the same workspace before inserts.
- `/work` is a first user-facing work surface for capturing those records and progressing task status; it reads and writes only through the authenticated API.
- The authenticated Atlas reads the private graph and displays recent node titles and relationship endpoints in the Goals and Insights panels; the counts and records come from the workspace API, not hard-coded sample data.
- The Atlas spatial field now projects up to 36 real workspace nodes onto its perspective sphere, draws up to 90 matching relationship lines, and labels visible knowledge points. The graph layer refreshes when the private Work Graph payload changes; no demo records are fabricated.
- Both endpoints enforce workspace membership; writes require editor access.
- Cross-workspace graph links are rejected by the insert query.

## Still required before production completion

The current branch is an integrated foundation, not a complete release. The cosmic arrival and Atlas interface are implemented. The Atlas now contains a perspective-projected, data-driven spatial knowledge field, but it remains a 2D canvas projection rather than the intended persistent, navigable, realistic 3D universe. No Unity world, procedural world simulation, spatial audio, or avatar locomotion is included in this branch.

1. Complete delete/archive semantics and extend the `/work` surface with editing and linking workflows. Workspace-scoped read/create/update API and an initial user-facing capture/progress surface are now present.
2. Build Shadow evaluation and recommendation logic; keep hypotheses visibly separate from facts.
3. Implement approval policy, provider adapters, idempotent execution workers, retries, dead-letter handling, and signed result verification.
4. Add Learning Genome derivation from eligible learning events and user controls for review/correction.
5. Add real OAuth/provider integrations beyond GitHub, token rotation, and security review.
6. Complete Stripe webhook persistence and subscription reconciliation.
7. Run migration 008 against isolated staging, execute full automated and live acceptance tests, and verify restore/rollback.
8. Confirm a real staging deployment and production readiness. A successful build alone is not release evidence.

No external provider action is executed by this foundation. No production database or deployment is modified by adding this migration to the repository.
