# XIO 6 — Living Intelligent Reality
## Master Product and Build Specification

Status: Product direction approved; implementation requires staged repository work.
Repository: https://github.com/aries306/Xioeffect
Target branch: main (this specification is proposed through a separate review branch).

## 1. Product north star

XIO is a living intelligent reality: an environment that understands the person interacting with it, remembers relevant context, connects ideas, and helps turn those ideas into real outcomes.

The defining principles are:
- You do not navigate menus; you interact with a world that perceives you.
- You do not play it; you enter it.
- The environment should demonstrate value before explaining its architecture.
- Technology, business models, and interface conventions must serve the experience, never replace its identity.

This is not to be positioned as a conventional chatbot, game, metaverse, or dashboard-first productivity app.

## 2. Identity and naming boundaries

Preserve names and boundaries already present in the repository. Do not perform a global rename as part of this work.
- XIO: the product and experience being built in this repository.
- EXelta: the shared AI identity/assistant layer where that is the existing implementation.
- Zioren: a distinct personal-intelligence ecosystem; do not merge it into XIO without an explicit product decision.
- Zuna, Astara, Veyra, Genesis, Memory Fabric, Research, NEXUS, and Shadow: existing concepts or implementation areas to audit and map to the product architecture. Do not assume they are interchangeable names.

The public-facing naming system must be resolved in a later explicit brand decision, not guessed in code.

## 3. Experience principles

### First five minutes
1. Enter directly into a beautiful, quiet, cosmic environment.
2. A single point of light establishes presence and scale.
3. The intelligence welcomes the user naturally; voice is optional and must have a text equivalent.
4. Ask an open question such as “What's on your mind?”
5. Interpret the response and create a useful first object, connection, or action in the environment.
6. Show a meaningful insight or next step before exposing settings, technical concepts, or feature inventories.

### Living environment
- Star-field/cosmic visual identity, restrained and cinematic rather than cluttered.
- Spatial objects represent ideas, projects, goals, people, documents, memories, research, decisions, and outcomes.
- Relationships between objects are visible and navigable.
- The world responds to meaningful user activity; visual effects must communicate state, not merely decorate.
- Provide accessible 2D/DOM fallbacks for essential workflows and reduced-motion preferences.

### Intelligence and agency
- Natural conversation with grounded context.
- Persistent, user-controllable memory with provenance and correction.
- Research with source attribution and uncertainty.
- Planning and execution through explicit, permission-aware actions.
- Clear distinction between suggestions, prepared actions, and completed actions.
- No fabricated memories, sources, or task completion.

## 4. System architecture

Keep the experience and intelligence decoupled behind stable interfaces.

A. Experience client
- Existing web application remains the entry point.
- Owns navigation, visual presentation, interaction, accessibility, and session state.
- 3D rendering is progressively enhanced; core functions remain usable without it.

B. Spatial world layer
- Owns scene graph, camera, spatial layout, object interactions, transitions, and visual state.
- Use the current web stack for the first reliable spatial prototype if already present.
- Evaluate Unity only when measured requirements justify a separate 3D runtime; do not introduce a second runtime merely for spectacle.

C. Intelligence orchestration
- Owns model routing, conversation context, tool selection, safety, and task state.
- Provider/model adapters must be replaceable.
- Never put secrets or privileged credentials in client code.

D. Memory and knowledge
- Store explicit user-approved memories separately from transient session context.
- Model entities and typed relationships for ideas, projects, people, sources, decisions, and outcomes.
- Preserve provenance, timestamps, confidence, and deletion/correction pathways.
- Retrieval must be scoped to the active user and authorized data.

E. Action and integration layer
- Tools and agents use least privilege.
- Require confirmation for consequential external actions.
- Record action status and errors truthfully.
- Make long-running work resumable and observable.

F. Persistence and operations
- Follow the repository's existing database, authentication, hosting, and deployment conventions after auditing them.
- Add migrations, tests, logging, and rollback plans for every schema or deployment change.
- Do not change production secrets, domains, DNS, billing, or live deployment settings as part of an unreviewed feature branch.

## 5. Core product modules

1. Arrival: cinematic entry and first useful interaction.
2. Presence: the assistant's consistent identity, voice/text interaction, and contextual awareness.
3. Living Canvas: spatial representation of current focus and related objects.
4. Memory Fabric: user-controlled durable context, provenance, and retrieval.
5. Knowledge Graph: typed links and exploration across information.
6. Research: source-grounded investigation and synthesis.
7. Work Graph: projects, tasks, decisions, dependencies, and outcomes.
8. Agents: permission-aware execution of defined work.
9. Worlds/Spaces: optional environments for distinct contexts such as personal, creative, learning, and business.
10. EXELTA/business capabilities: an optional extension built on the core, not the home-screen identity.

## 6. Build sequence

Phase 0 — Repository truth
- Inventory main and relevant branches, entry points, routes, components, schemas, APIs, tests, environment variables (names only), and deployment configuration.
- Compare Genesis, starfield, Veyra, Zuna, Astara, and XIO 6 work.
- Identify the best reusable implementation by working behavior and maintainability, not branch name or visual mockups.
- Produce a keep/merge/rebuild/defer matrix.

Phase 1 — Experience foundation
- Restore the cosmic arrival and direct entry.
- Establish the visual system, responsive layout, accessible controls, and first-five-minute flow.
- Remove dashboard-first friction without deleting useful functionality.

Phase 2 — Intelligence foundation
- Stabilize assistant orchestration and context boundaries.
- Add explicit memory controls, provenance, retrieval tests, and correction flows.
- Verify model/tool failures are visible and recoverable.

Phase 3 — Living knowledge
- Implement typed spatial objects and relationships.
- Make current focus, connections, and history understandable.
- Ensure every spatial interaction has an accessible equivalent.

Phase 4 — Real work
- Connect research, project planning, and permission-aware agents.
- Show sources, confidence, action status, and outcomes.
- Add resumability, audit logs, and failure recovery.

Phase 5 — Immersion and expansion
- Improve 3D fidelity and procedural environments only after core workflows are reliable.
- Evaluate Unity as a separate runtime only against explicit performance/interaction requirements.
- Add business/EXELTA spaces as optional expansions.

## 7. Quality gates and acceptance criteria

A release is not complete until:
- A new user can enter and complete a meaningful first interaction without reading documentation.
- The experience works on desktop and mobile layouts.
- Keyboard navigation, screen-reader labels, reduced motion, and contrast are tested.
- Memory is scoped correctly, inspectable, correctable, and deletable through supported controls.
- Research claims have traceable sources; uncertainty is communicated.
- External actions require appropriate authorization and report truthful outcomes.
- Empty, loading, offline, error, and recovery states are designed.
- Automated tests cover critical flows; type/lint/build checks pass.
- No secrets are committed and no production configuration is changed without review.
- A rollback path exists for every production release.

## 8. Immediate repository audit deliverable

Before modifying existing application behavior, produce:
- Current architecture map.
- Branch comparison and reusable-component inventory.
- Runtime/build/test status.
- Data and security review.
- Keep/merge/rebuild/defer recommendations.
- A prioritized implementation plan with dependencies and acceptance tests.

Then implement in small reviewable pull requests. Keep main deployable. Do not merge or deploy until checks pass and the user approves the production-impacting change.

## 9. Product test

For every proposed feature ask:
1. Does it make the world understand, remember, connect, or help accomplish something?
2. Does it make the experience feel more like entering a living reality?
3. Is it grounded, useful, accessible, and safe?
4. Does it belong in the core, or is it an optional extension?

If not, defer it.

## 10. Product promise

A universe that knows you, grows with you, thinks alongside you, and gives your ideas somewhere to become real.
