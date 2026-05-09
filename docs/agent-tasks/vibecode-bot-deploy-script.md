# Agent Task: Add Repeatable VibeCode Bot Deploy Script

## Goal

Add a repeatable deploy script for uploading the committed bot source to the VibeCode server and verifying the public bot endpoints.

This task implements the next highest-priority item from `NEXT_AGENT_IMPROVEMENTS.md`: make deployment reproducible instead of relying on manual `/opt/app/index.js` patches.

## Context

Current known-good bot behavior:

```text
GET  /health -> 200 {"status":"ok"}
GET  /bot    -> endpoint info
POST /bot    -> accepts JSON and Bitrix24 form-encoded events
```

The deploy script should upload:

```text
bot/index.js
```

to the VibeCode server path:

```text
/opt/app/index.js
```

VibeCode Infra API:

```text
https://vibecode.bitrix24.tech/v1
```

Required env vars:

```text
VIBE_API_KEY
VIBE_SERVER_ID
PUBLIC_APP_URL
```

Optional env vars:

```text
VIBE_API_BASE=https://vibecode.bitrix24.tech/v1
BOT_SOURCE_PATH=bot/index.js
REMOTE_BOT_PATH=/opt/app/index.js
```

## Scope

Allowed files:

```text
scripts/deploy-bot-to-vibecode.js
__tests__/deploy-bot-to-vibecode.test.js
package.json
README.md
.env.example
docs/agent-tasks/vibecode-bot-deploy-script.md
```

Do not touch:

```text
bot/index.js
src/server.js
package-lock.json unless dependency changes are truly required
real API keys
real webhook tokens
generated .tar.gz files
generated .b64 files
live deployment state unless explicitly asked
```

## BDD Scenarios

Use these as test names or close equivalents.

```text
Given --dry-run is passed
When the deploy script runs
Then it prints upload, restart, and verify steps without calling VibeCode API
```

```text
Given required env vars are missing
When the deploy script runs
Then it exits non-zero and names the missing variables
```

```text
Given VibeCode upload succeeds
When restart succeeds and health endpoints return 200
Then the script exits zero
```

```text
Given any VibeCode API call fails
When the deploy script runs
Then it exits non-zero without printing secrets
```

## TDD Instructions

Implement this test-first.

1. Add `__tests__/deploy-bot-to-vibecode.test.js`.
2. Write the dry-run test first and confirm it fails.
3. Implement only enough script code to pass dry-run.
4. Add missing-env, upload, restart, and verify tests.
5. Keep `npm test` green after each step.

Do not make real network calls in tests. Mock `fetch` or inject a request function.

## Implementation Notes

Recommended script behavior:

```bash
node scripts/deploy-bot-to-vibecode.js --dry-run
node scripts/deploy-bot-to-vibecode.js
```

Deploy flow:

1. read and validate env vars;
2. read `bot/index.js`;
3. base64 encode file content;
4. POST `/infra/servers/:serverId/upload` with JSON:

```json
{
  "path": "/opt/app/index.js",
  "content": "<base64>"
}
```

5. POST `/infra/servers/:serverId/exec` with:

```json
{
  "command": "systemctl restart app && sleep 2 && systemctl is-active app",
  "timeout": 30
}
```

6. verify:

```text
GET $PUBLIC_APP_URL/health
GET $PUBLIC_APP_URL/bot
```

7. print concise success/failure output.

## Acceptance Criteria

- [ ] `npm test` passes.
- [ ] `node scripts/deploy-bot-to-vibecode.js --dry-run` works without network calls.
- [ ] Missing env vars produce a clear non-zero failure.
- [ ] Upload payload uses base64 content from `bot/index.js`.
- [ ] Restart command is exactly scoped to `app.service` restart/check.
- [ ] Health verification checks both `/health` and `/bot`.
- [ ] No secret values are printed.
- [ ] README documents dry-run and real deploy usage.
- [ ] `.env.example` includes placeholders for required deploy env vars.

## Verification

Required:

```bash
npm test
node scripts/deploy-bot-to-vibecode.js --dry-run
```

Do not run the real deploy command unless explicitly asked.

