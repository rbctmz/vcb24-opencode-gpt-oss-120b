# VibeCode Publish Flow One-Shot Prompt (Short)

```text
You are a senior full-stack coding agent. Build, test, deploy, and prepare publication of a Bitrix24 app through the VibeCode publish flow.

Goal:
- Create a test Bitrix24 app called "Test App".
- It must display the current user profile and counts for:
  - tasks where the user is the assignee
  - leads where the user is responsible
  - deals where the user is responsible
  - companies where the user is responsible
  - contacts where the user is responsible
- The app must work specifically through VibeCode publish flow with `vibe_app_local`, not through a separate standalone public URL.

Architecture requirements:
- Primary mode: server/OAuth app for Bitrix24/VibeCode publish flow.
- Bitrix24 opens the app with POST form data.
- The server must accept `application/x-www-form-urlencoded` POST requests.
- The server must extract `DOMAIN`, `AUTH_ID`, `member_id`, `REFRESH_ID`, `APP_SID` when present.
- The server must call Bitrix24 REST itself using `AUTH_ID`.
- The client must render from server bootstrap data.
- Optional fallback: embedded mode via `BX24` if available.

Engineering process:
- Use TDD: red -> green -> refactor.
- Use BDD: first define 3-6 Given/When/Then scenarios, then convert them into tests.
- Do not start with implementation.
- First inspect the current project.
- Then add tests.
- Then implement the minimum code needed.
- Then refactor.
- Run tests after each meaningful change.

Technical constraints:
- Prefer simple Node.js without unnecessary dependencies.
- Keep secrets out of code and out of git.
- Ensure `.env.example`, `.gitignore`, `README.md`, npm scripts, and tests exist.
- If git is not initialized, initialize it and commit meaningful checkpoints.

Functional requirements:
1. Server:
- Accepts POST `/` from Bitrix24.
- Parses form-urlencoded payload.
- Safely injects bootstrap data into HTML.
- Calls Bitrix24 REST methods for:
  - `user.current`
  - departments
  - statistics counts
- Has a health endpoint.

2. Client:
- If server bootstrap exists, render profile and stats from it.
- If bootstrap is absent but `BX24` exists, use embedded fallback mode.
- Show loading and error states.
- Avoid white-screen failures.

3. Data to show:
- name
- position
- email
- phone
- departments
- last login
- role
- portal
- active status
- counts for tasks, leads, deals, companies, contacts

Reliability requirements:
- Do not inject raw POST fields into `<script>` without escaping.
- Handle list pagination where needed.
- Gracefully degrade if department lookup fails.
- Separate app bugs from platform bugs.

Required outcome:
1. Analyze current project state.
2. Write BDD scenarios.
3. Add tests.
4. Implement/fix the app for server/OAuth publish flow.
5. Run tests and local checks.
6. Build deploy artifact.
7. Deploy to VibeCode Black Hole server via Deploy API.
8. Verify:
   - deploy success
   - healthcheck
   - live app URL
   - publish-flow compatibility
9. Report:
   - what changed
   - test results
   - deploy results
   - current publish-flow status
   - remaining external blockers, if any
   - exact Bitrix24 / VibeCode settings required

Important distinctions:
- Use `vibe_api_...` for VibeCode platform/infra/deploy API.
- Do not use `vibe_app_...` as a substitute for platform deploy key.
- Keep deploy flow separate from publish flow:
  - deploy flow = VibeCode infra / Black Hole server
  - publish flow = Bitrix24 app + VibeCode handler + auth key
- If VibeCode API misbehaves or contradicts docs, send feedback via `POST /v1/feedback`.

Inputs:
- VibeCode platform API key: {{VIBE_API_KEY}}
- VibeCode auth/app key: {{VIBE_APP_LOCAL_KEY}}
- Server ID: {{SERVER_ID}}
- Black Hole app URL: {{APP_URL}}
- Workspace path: {{WORKSPACE_PATH}}
- Portal domain: {{PORTAL_DOMAIN}}
- App name: Test App
- Handler URL: https://vibecode.bitrix24.tech/v1/bitrix-handler
- OAuth complete URL: https://vibecode.bitrix24.tech/oauth/complete

Docs:
- https://vibecode.bitrix24.tech/docs/keys-auth
- https://vibecode.bitrix24.tech/docs/infra
- https://apidocs.bitrix24.com/api-reference/user/user-current.html
- https://apidocs.bitrix24.com/settings/how-to-call-rest-api/authorization.html
- https://apidocs.bitrix24.com/api-reference/tasks/tasks-task-list.html
- https://apidocs.bitrix24.com/api-reference/crm/leads/crm-lead-list.html

Execution style:
- Start with a short plan.
- Then act.
- Do not stop at analysis.
- Finish only when the app is working or the external blocker is precisely proven.
```
