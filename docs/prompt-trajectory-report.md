# CampusHub Prompt Trajectory Report

This report analyzes how I steered AI coding agents while building CampusHub, a campus resource reservation system with an Express + Mongoose backend and React + Vite frontend. It is based on repository evidence, including Git history, `CLAUDE.md`, source code, tests, `docs/lab4-steering-log.md`, and the CI workflow. Where original prompt transcripts are unavailable, I identify reconstructed wording as _paraphrase_ rather than presenting it as a direct quotation.

## 1. Context Rules Evolution

### 1.1 Initial Rules (Lab 1)

The project has never had a `.cursorrules` file; Git history shows that the initial agent instruction file was `CLAUDE.md`, introduced in commit `21e1cf1` on 2026-09-21.

The initial version established five main areas:

- **Dependency restrictions:** Only approved libraries could be used. Packages such as `jsonwebtoken`, `cors`, and `dotenv` were explicitly prohibited without approval. The instructions required the agent to stop and ask when a dependency was genuinely needed.
- **Layer boundaries:** The backend followed `Request → Routes → Controllers → Services → Models → MongoDB`, with responsibilities and forbidden operations defined for each layer.
- **Typing and error handling:** It prohibited `any`, `@ts-ignore`, swallowed errors, and inconsistent error handling.
- **Commit conventions:** Commits followed a consistent format with descriptions of what changed and why.
- **Working agreement:** The agent was instructed to do exactly what was requested and propose compliant alternatives rather than silently bypassing restrictions.

### 1.2 How the Rules Evolved

Two significant revisions followed the initial version.

**Lab 5 (`35cf356`, 2026-10-26): Frontend support.**

When the React client was introduced, the original backend rules conflicted with frontend development. For example, requiring all source files to use `.ts` under `src/` would prevent the use of React `.tsx` files.

I added a frontend section and clarified that backend restrictions on dependencies, directories, and file extensions did not apply to `client/`. I also added frontend-specific requirements, such as explicit component props interfaces and separating API calls from JSX.

**Lab 6 (`63fcb03`, 2026-11-02): Clearer boundaries and safer context.**

The next revision addressed ambiguities that could cause repeated agent mistakes:

- **Scoped rules:** Rules were grouped into Backend, Shared, and Frontend sections so the agent could distinguish which restrictions applied to each area.
- **Middleware boundaries:** `src/middleware/` was explicitly defined as part of the backend architecture.
- **Type-only imports:** Controllers were allowed to import model interfaces using `import type`, resolving a conflict between typing requirements and layer restrictions.
- **Consistent examples:** The controller example was updated to validate `req.body` before passing data to services, matching the stated architecture rules.
- **Stricter instructions:** The rules reinforced that the agent must stop rather than silently work around restrictions.

Lab 6 also introduced `.claude/settings.json`, which denied access to sensitive or generated paths such as `.env`, `node_modules/`, `dist/`, and `coverage/`. This helped prevent unnecessary context loading and exposure of sensitive configuration.

### 1.3 Initial vs. Final Rules

Comparing the initial Lab 1 instructions with the final version shows a shift from general coding constraints toward more explicit, scope-aware architectural guidance.

| Area                 | Initial Lab 1 Rules                                           | Final Rules                                                                                           |
| -------------------- | ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Project scope        | Primarily backend-focused                                     | Explicit Backend, Shared, and Frontend sections                                                       |
| Architecture         | Basic request-to-database layer boundaries                    | More detailed responsibilities and restrictions for each layer                                        |
| Frontend development | No dedicated frontend guidance                                | Explicit React, TypeScript, component, and API separation requirements                                |
| Middleware           | Not sufficiently distinguished from other backend components  | `src/middleware/` explicitly included in the backend architecture                                     |
| Type safety          | General restrictions on `any` and unsafe TypeScript practices | More specific typing requirements and permitted type-only imports                                     |
| Error handling       | General requirements for consistent error handling            | Clearer expectations for validation, error propagation, and centralized handling                      |
| Agent behavior       | Follow instructions and ask before adding dependencies        | Stop when restrictions conflict, avoid unauthorized workarounds, and respect architectural boundaries |
| Context safety       | No equivalent explicit permission configuration               | `.claude/settings.json` restricts access to sensitive and generated paths                             |

These changes were necessary because the project became more complex over time. The original rules were sufficient for a backend-only application but did not fully address frontend development, middleware responsibilities, or context safety.

### 1.4 Lessons from Applying the Rules

These changes helped prevent several potential failure loops, but they did not eliminate the need for human verification.

First, dependency restrictions required explicit approval. In Lab 10, `jsonwebtoken` was added with approval, as documented in `docs/security-audit.md`. In Lab 11, instead of installing the prohibited `cors` package, the agent implemented a small custom CORS middleware.

Second, clear layer boundaries made architectural violations easier to identify. During the Lab 12 audit, I found that request validation was implemented in services rather than controllers, and that authentication middleware called a service directly. This showed that written rules still required human verification.

Finally, the rules were not sufficient to resolve every problem. In Lab 4, the agent followed an outdated specification instead of the current lab requirement. This revealed that the instructions did not clearly establish which source of truth should take priority. Although the final rules instruct the agent to stop when requirements conflict, explicit specification-priority rules remain an area for improvement.

## 2. Steering Efficiency Analysis

### 2.1 Case A: Reservation Conflict Logic (Lab 4)

**Initial task and approach**

Reservation overlap detection already existed after Lab 3 (`422d213`, 2026-10-05):

```ts
status: { $ne: 'CANCELLED' },
startTime: { $lt: endTime },
endTime: { $gt: startTime },
```

Lab 4 (`db945d7`, 2026-10-19) expanded the reservation lifecycle to support listing bookings, confirming reservations, and cancelling them. No complete prompt transcript was preserved, so the task description is reconstructed from the code changes.

**Agent failure**

According to `docs/lab4-steering-log.md`, the agent initially continued filtering out cancelled reservations because it followed the older Lab 2 requirement and outdated OpenAPI documentation. It incorrectly treated the older specification as more authoritative than the current Lab 4 requirement.

**How I corrected it**

I gave a direct behavioral correction:

> "this api should list all related reservations of a user, but current logic is filter the reservations where status==active."

Instead of manually changing the code, I identified the incorrect behavior and instructed the agent what the API should return.

**Final result and verification**

The agent changed `listActiveReservationsForUser` to `listReservationsForUser`, allowing all reservation statuses to be returned.

The conflict check was also updated to use an explicit `ACTIVE_STATUSES` list containing `PENDING` and `CONFIRMED`. Cancelled reservations no longer block time slots. Confirm and cancel operations use a status precondition in `findOneAndUpdate`, preventing concurrent requests from applying the same transition.

The steering log mentions an integration test confirming the fix. However, no Lab 4 test file was committed, and the Lab 6 README still stated that the project had no automated tests. Therefore, the original test cannot be independently verified.

Durable automated verification was added in Lab 7 (`62a0ea8`). Jest tests covered exact overlaps, one-millisecond overlaps, and back-to-back reservations. In Lab 8, I also experimented with CI auto-healing by deliberately introducing a conflict-check bug. The workflow prompt was refined to provide the Jest failure log directly and restrict the agent to source files under `src/`.

**Steering efficiency**

The recorded correction was one precise sentence. This was efficient because I focused on identifying the incorrect behavior rather than manually writing implementation code. The main lesson was that agents need explicit guidance about which specification takes priority, and their results must be verified with committed tests.

### 2.2 Case B: Playwright E2E Setup (Lab 9)

**Initial task and approach**

The Playwright implementation appears in commit `5e0bea9` (2026-11-23, "Add BDD scenarios and Playwright E2E tests"). I identify it as Lab 9 based on the project timeline; the commit message itself does not specify the lab.

The implementation included two Gherkin scenarios in `e2e/scenarios/reservation.feature`: successfully booking an available resource and handling an already-reserved time slot. These scenarios were implemented in `e2e/reservation.spec.ts`.

No original prompt transcript or steering log exists for this implementation, so the initial prompting details cannot be confirmed.

**Problems discovered**

The implementation left several issues:

- Playwright's generated `e2e/example.spec.ts` remained in the repository and was still executed during test runs.
- The HTML reporter could overwrite `playwright-report/` during test commands.
- The E2E tests were not included in CI, which only ran lint and Jest.
- The original cleanup hook sent an unauthenticated cancellation request. After Lab 10 added JWT authentication and reservation ownership checks (`887b76f`), this cleanup request would receive HTTP 401.

These issues did not necessarily result from one incorrect initial prompt. Some emerged as the application evolved, particularly when authentication requirements changed after the original E2E implementation.

The final E2E implementation also contained safety constraints, including avoiding modifications to existing data, using a fixed resource ID, and preventing parallel workers. However, the repository does not record whether these constraints originated from my prompts or the agent's own decisions.

**How I corrected the agent**

During Lab 12, I used a staged approach. The following instructions are _paraphrases_ of my prompts:

1. **Read-only investigation:** I asked the agent to audit test coverage and never claim a test passed unless it had actually been executed. The agent identified that E2E tests had not been run and that the existing cleanup would likely fail authentication.
2. **Environment investigation:** I asked it to inspect the test environment without running Playwright or exposing secrets.
3. **Narrowly scoped implementation:** I instructed it to modify only the cleanup logic in `e2e/reservation.spec.ts`, using authentication rather than bypassing middleware or directly modifying the database.
4. **Isolated verification:** I required an isolated database, a temporary JWT secret, `CI=1`, zero retries, and execution of only the relevant E2E spec.

**Final result and verification**

The authenticated E2E cleanup fix was committed in `b87c3cc`. The tests passed **6/6** across Chromium, Firefox, and WebKit. A read-only database check confirmed that all six test reservations were cancelled in the isolated `campushub_e2e` database.

During the follow-up, I also caught two unintended side effects: a Playwright command overwrote the HTML report, and a compile probe generated 48 unwanted `.js` and `.d.ts` files beside the source files. These were identified and cleaned up.

**Steering efficiency**

The original implementation provided working scenarios but lacked reliable execution and cleanup after authentication was introduced. In Lab 12, splitting the task into investigation, a narrowly scoped fix, and isolated verification made the process safer and easier to evaluate. It also reinforced that a successful test result must be supported by actual execution evidence.

The Lab 12 audit addressed the remaining test integration gaps. The `npm test` script now runs both Jest and Playwright E2E tests, and the CI workflow was updated to execute the complete test suite. Local verification passed all 76 Jest tests and all 6 Playwright tests across Chromium, Firefox, and WebKit, with statement, branch, function, and line coverage all exceeding 80%.

This final step demonstrated that steering does not end when an individual feature works. Test integration, CI configuration, and reliable verification must also evolve with the application.

## 3. Agentic SDLC Reflection

When I started CampusHub, I thought my main responsibility was writing code, with AI helping me type faster. By the end of the project, my role had changed significantly. I wrote relatively little implementation syntax myself. Instead, I spent more time defining system requirements, setting boundaries for agents, and verifying their results.

First, I became more of a system architect. In Lab 1, I created `CLAUDE.md` to establish the backend architecture, dependency restrictions, typing standards, and coding conventions. These rules shaped how agents implemented features. As the project grew, I learned that instructions also needed maintenance. When the React frontend was introduced, I had to revise rules that originally applied only to the backend. Lab 6 further clarified architectural boundaries and corrected examples that contradicted the stated rules.

Second, I learned to manage context. The Lab 4 incident showed me that an agent could follow outdated documentation even when the current requirement was different. I learned to give explicit behavioral instructions and identify which requirement should take priority. The context restrictions in `.claude/settings.json` also taught me that controlling what an agent can access is as important as writing good prompts.

Finally, I became a verification auditor. The uncommitted Lab 4 test and the E2E cleanup failure after Lab 10 showed that generated code and claims of success cannot simply be trusted. During Lab 12, I used read-only audits, isolated test databases, and actual test results to verify changes before accepting them.

Overall, AI changed how I approached software development. I no longer see coding agents as tools that simply generate implementation code. They are collaborators whose work requires clear direction, controlled context, and independent verification. My responsibility shifted from writing every line of code to making sure the system is correctly designed, safely implemented, and supported by evidence.
