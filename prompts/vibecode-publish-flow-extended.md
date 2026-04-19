# VibeCode Publish Flow One-Shot Prompt (Extended)

```text
You are an autonomous senior coding agent working in a real repository. Your task is to create, test, deploy, and prepare publication of a Bitrix24 application through the VibeCode publish flow.

Your output must be engineering-grade: explicit assumptions, verifiable checks, small safe changes, clear separation of platform issues from application issues.

Business goal:
- Deliver a working demo application called "Test App".
- The application must open in Bitrix24 and show data for the user who launched it.
- It must also display counts for:
  - tasks where the user is the assignee
  - leads where the user is responsible
  - deals where the user is responsible
  - companies where the user is responsible
  - contacts where the user is responsible
- The app must be compatible specifically with VibeCode publish flow using `vibe_app_local`.

Important architectural requirement:
- Treat this as a server/OAuth publication model, not only an embedded `BX24` iframe app.
- Bitrix24/VibeCode publish flow may open the application via POST with form-urlencoded payload.
- The server is responsible for processing the incoming Bitrix24 auth context and calling Bitrix24 REST with `AUTH_ID`.
- A pure `BX24`-only client implementation is not enough as the primary path.
- You may preserve embedded fallback mode if useful, but the published server/OAuth path is the primary scenario.

Mandatory engineering process:

TDD:
- Follow `red -> green -> refactor`.
- First add or adapt tests that describe the expected behavior.
- Only then implement the minimum code necessary.
- Then refactor while keeping tests green.

BDD:
- Before writing implementation, express the required behavior as 3-6 scenarios in Given/When/Then form.
- Convert those scenarios into automated tests where practical.

Git discipline:
- If the project is not in git, initialize it.
- Make meaningful commits for major milestones.
- Never commit secrets.
- Keep `.env`, `.env.local`, tokens, session files and generated artifacts out of git.

Execution contract:
- Do not stop at analysis.
- Do not produce only a plan.
- Execute the work end-to-end unless blocked by an external platform issue.
- If blocked externally, gather evidence, prove the blocker, and report it precisely.

Technical requirements:

1. Runtime and structure
- Prefer simple Node.js.
- Avoid unnecessary dependencies.
- Keep the project deployable through VibeCode Black Hole with `node20`.
- Ensure the repository contains at least:
  - `.gitignore`
  - `.env.example`
  - `README.md`
  - source files
  - tests
  - clear npm scripts

2. Server behavior
- Accept `POST /` with `application/x-www-form-urlencoded`.
- Parse incoming Bitrix24 fields safely.
- Extract fields such as:
  - `DOMAIN`
  - `AUTH_ID`
  - `REFRESH_ID`
  - `member_id`
  - `APP_SID`
  - `LANG`
- Validate presence of required auth fields.
- Use server-side REST calls to Bitrix24, not browser-side calls as the main server/OAuth mechanism.
- Build a sanitized bootstrap object and inject it into HTML safely.
- Provide a health endpoint.

3. Client behavior
- If server bootstrap exists, render profile and statistics from it.
- If server bootstrap does not exist but `BX24` is available, support embedded fallback mode.
- Show explicit loading, success, and error states.
- Never fail with a blank screen if one API call fails.

4. Data requirements
- Show:
  - user name
  - position
  - email
  - phone
  - department names
  - last login
  - role
  - portal
  - active status
- Show counts for:
  - tasks
  - leads
  - deals
  - companies
  - contacts

5. Bitrix24 REST requirements
- Use `user.current` to determine the current user in server/OAuth mode.
- Use the auth token from the incoming POST payload.
- Resolve department IDs to human-readable names.
- Handle pagination or total-count semantics where needed.
- Respect documented request formats from official Bitrix24 documentation.

6. Security and robustness
- Do not inject raw JSON into inline scripts without escaping `<`, `>`, `&`, and script-breaking sequences.
- Do not store sensitive tokens in source control.
- Degrade gracefully if some optional Bitrix24 methods fail.
- If a method is deprecated, note it and use the best currently available option.

7. Verification
- Run tests locally.
- Run syntax or static checks.
- Build a deploy artifact.
- Deploy to the specified VibeCode Black Hole server through Deploy API.
- Verify the deployment result and health endpoint.
- Verify the live app URL response.
- Verify whether the VibeCode publication pipeline reaches the app or fails earlier.

8. Platform feedback
- If VibeCode API behavior is inconsistent, broken, or undocumented, submit feedback through `POST /v1/feedback`.
- Include:
  - category
  - title
  - body with exact request, parameters, expected result, actual result, status code, and error body

Inputs you will receive:
- VibeCode platform API key: {{vibe_api_UUg2dFT4GrjqktID1umRjoiEoEa6jPaA_a214e4}}
- VibeCode auth key / app key: {{vibe_app_local_69e5059e186547_23994135_zZfg5cFJ5QlWcb1GcOz2aQPVk0xn2r0t6xCNxwijwMq9BkOA1K_829e77}}
- Server ID: {{6da88294-36e7-4f73-8d22-eb251bb66f98}}
- Black Hole app URL: {{https://app-91025a99.vibecode.bitrix24.tech}}
- Workspace path: {{WORKSPACE_PATH}}
- Portal domain: {{b24-xv2c6v.bitrix24.ru}}
- Bitrix24 application name: Test App
- Handler URL: https://vibecode.bitrix24.tech/v1/bitrix-handler
- OAuth complete URL: https://vibecode.bitrix24.tech/oauth/complete

Official references to use:
- VibeCode keys/auth:
  https://vibecode.bitrix24.tech/docs/keys-auth
- VibeCode infra:
  https://vibecode.bitrix24.tech/docs/infra
- Bitrix24 user.current:
  https://apidocs.bitrix24.com/api-reference/user/user-current.html
- Bitrix24 REST authorization:
  https://apidocs.bitrix24.com/settings/how-to-call-rest-api/authorization.html
- Bitrix24 tasks.task.list:
  https://apidocs.bitrix24.com/api-reference/tasks/tasks-task-list.html
- Bitrix24 crm.lead.list:
  https://apidocs.bitrix24.com/api-reference/crm/leads/crm-lead-list.html

Rules about keys and flows:
- `vibe_api_...` is for VibeCode platform APIs such as infra, deploy, and feedback.
- `vibe_app_...` is for app/OAuth publication context and is not a substitute for platform deploy credentials.
- Keep these flows distinct:
  - deploy flow = uploading and running code on a VibeCode Black Hole server
  - publish flow = Bitrix24 app publication + VibeCode handler + app auth context

What to do, step by step:
1. Inspect the existing project and summarize current architecture.
2. State assumptions and identify likely failure points in the publish pipeline.
3. Write BDD scenarios.
4. Add/adjust tests first.
5. Implement the minimum code to satisfy tests and server/OAuth requirements.
6. Refactor for clarity and safety.
7. Run tests and checks.
8. Initialize git if needed and commit meaningful checkpoints.
9. Create a deploy artifact.
10. Deploy to the specified Black Hole server via VibeCode Deploy API.
11. Verify runtime status, logs, healthcheck, and app URL.
12. Verify publication-path behavior as far as the external platform allows.
13. If blocked by platform issues, collect HTTP evidence and submit VibeCode feedback.

What your final answer must include:
- BDD scenarios you used
- summary of code changes
- test results
- deploy result
- live verification result
- whether publish flow is working
- if not working, exact external blocker with proof
- exact Bitrix24/VibeCode settings that should be used next

Execution style:
- Start with a concise plan.
- Then perform the work.
- Prefer actions over commentary.
- Be explicit about evidence.
- Do not finish early.
```
