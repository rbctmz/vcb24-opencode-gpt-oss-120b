# Suggested Project Improvements For Next Agent

## Operating Instructions For A Smaller Model

Follow this document as a checklist, not as brainstorming. Do not rewrite the project from scratch. Preserve the currently working bot behavior unless a test proves the change is safe.

Before editing, read these files:

```text
bot/index.js
__tests__/bot.test.js
package.json
.env.example
VIBECODE_BOT_FIX_NOTES.md
```

Use this order:

1. run `npm test` and record the baseline;
2. make one small scoped change;
3. run `npm test` again;
4. update docs only after the code and tests match;
5. do not deploy unless explicitly asked.

If you touch the bot, keep these invariants true:

- `bot/index.js` must export the Express `app`;
- `require.main === module` must guard `app.listen(...)`;
- `GET /health` must return `200 {"status":"ok"}`;
- `GET /bot` must return endpoint info;
- JSON payload `{ event: { text: "..." } }` must return `{"text":"Получил: ..."}`;
- Bitrix24 `ONIMBOTMESSAGEADD` form payload must read `data.PARAMS.MESSAGE`;
- Bitrix24 replies must call `imbot.message.add` through `BITRIX_WEBHOOK_BASE`;
- webhook calls must include `BOT_ID`, `DIALOG_ID`, `MESSAGE`, `SYSTEM`, `URL_PREVIEW`, and `CLIENT_ID`;
- logs must not print tokens.

Do not do these things:

- do not hardcode real webhook tokens or API keys;
- do not replace `bot/index.js` with the old simple echo handler;
- do not add `bot/` to Jest ignore patterns, because bot tests import it;
- do not remove `bodyParser.urlencoded(...)`, because Bitrix24 sends form-encoded events;
- do not assume the HTTP response body alone sends a message into Bitrix24 chat;
- do not commit generated archives or base64 blobs unless the user asks.

Definition of done:

```text
npm test
```

must pass, currently expected:

```text
Test Suites: 2 passed
Tests: 8 passed
```

## TDD And BDD Expectations

Use TDD for every bot behavior change. Do not change `bot/index.js` first unless the change is a pure refactor already covered by tests.

TDD loop:

1. add or update one failing test that describes the desired behavior;
2. run `npm test` and confirm the new test fails for the expected reason;
3. make the smallest code change that passes the test;
4. run `npm test` again;
5. refactor only after tests are green.

Use BDD wording in test names. Each bot test should read like a behavior:

```text
Given a Bitrix24 ONIMBOTMESSAGEADD form payload
When POST /bot receives it
Then the app sends imbot.message.add through BITRIX_WEBHOOK_BASE
```

In Jest, this can be written as:

```js
test('given ONIMBOTMESSAGEADD form payload, when POST /bot receives it, then webhook reply is sent', async () => {
  // arrange
  // act
  // assert
});
```

Required behavior tests before changing bot logic:

- Given a JSON echo payload, when `POST /bot` receives it, then HTTP response is `Получил: <message>` and no webhook call is made.
- Given a real Bitrix24 `ONIMBOTMESSAGEADD` form payload, when `POST /bot` receives it, then HTTP response is immediate and webhook `imbot.message.add` is called.
- Given `BITRIX_WEBHOOK_BASE` is missing, when a Bitrix24 event arrives, then the HTTP response still succeeds and no external call is made.
- Given a payload contains token-like fields, when it is logged, then token values are redacted.
- Given a webhook base with or without trailing slash, when method URL is built, then exactly one slash appears before `imbot.message.add.json`.

Do not add broad snapshot tests. Prefer explicit assertions for status codes, response bodies, webhook URLs, and webhook payload fields.

## Goal

Make the project reproducible, deployable, and safe to maintain.

The live VibeCode server works. The matching bot source now exists in this repo at:

```text
bot/index.js
```

Historically, the fix was patched directly on the server at:

```text
/opt/app/index.js
```

Do not let a future deploy regress back to the old broken server-only patch. The repo version should be treated as the source of truth going forward.

## Current Known-Good Behavior

The bot should behave like this:

```text
GET  /          -> 200 JSON
GET  /health   -> 200 {"status":"ok"}
GET  /bot      -> 200 {"status":"ok","endpoint":"POST /bot"}
POST /bot JSON -> 200 {"text":"Получил: <message>"}
POST /bot ONIMBOTMESSAGEADD -> 200 and sends imbot.message.add through webhook
```

The real Bitrix24 payload observed in production used:

```text
event=ONIMBOTMESSAGEADD
data.BOT[0].BOT_ID=14
data.PARAMS.MESSAGE=<incoming message>
data.PARAMS.DIALOG_ID=1
auth.application_token=<token, do not log>
```

It did not include an OAuth `access_token`, so replying through `auth.client_endpoint` failed with:

```text
NO_AUTH_FOUND
Wrong authorization data
```

That is why the bot uses `BITRIX_WEBHOOK_BASE` as the reply path.

## Highest Priority

### 1. Keep The Live Bot Source As The Repo Source Of Truth

Keep the committed bot source aligned with the working server behavior.

Recommended path:

```text
bot/index.js
```

or, if this repo should contain both the CRM demo app and the bot:

```text
apps/bot/index.js
apps/crm-demo/src/server.js
```

The bot source already includes the baseline behavior. Preserve these pieces:

- `express`;
- `body-parser` JSON support;
- `body-parser` URL-encoded support;
- `GET /`;
- `GET /health`;
- `GET /bot`;
- `POST /bot`;
- handling for `ONIMBOTMESSAGEADD`;
- optional handling for `ONIMBOTV2MESSAGEADD`;
- `imbot.message.add` reply through the Bitrix24 incoming webhook;
- `CLIENT_ID` support when calling `imbot.message.add`;
- redacted logging for incoming events and REST errors.

### 2. Move Secrets Out Of Code

The working server currently needs:

```text
BITRIX_WEBHOOK_BASE
BITRIX_BOT_CLIENT_ID
VIBE_API_KEY
```

Do not hardcode these in committed source.

Use environment variables:

```bash
BITRIX_WEBHOOK_BASE=https://portal.bitrix24.ru/rest/1/<webhook-token>
BITRIX_BOT_CLIENT_ID=<bot-client-id>
BITRIX_BOT_ID=<bot-id>
VIBE_API_KEY=<vibecode-api-key>
```

`.env.example` should contain placeholder values only.

### 3. Add A Repeatable Deploy Script

Add a script that uploads the bot source to VibeCode and restarts the service.

Recommended path:

```text
scripts/deploy-bot-to-vibecode.js
```

It should:

1. read `VIBE_API_KEY`;
2. read `VIBE_SERVER_ID`;
3. base64 encode the bot source;
4. call:

```text
POST /v1/infra/servers/:serverId/upload
```

5. upload to:

```text
/opt/app/index.js
```

6. call:

```text
POST /v1/infra/servers/:serverId/exec
```

7. run:

```bash
systemctl restart app && sleep 2 && systemctl is-active app
```

8. verify:

```text
GET /health
GET /bot
```

The script should fail loudly on non-200 API responses or inactive service status.

## Testing Improvements

### 4. Maintain Bot Unit Tests

Keep tests for:

- `GET /health`;
- `GET /bot`;
- `POST /bot` with JSON echo payload;
- `POST /bot` with real Bitrix24 `application/x-www-form-urlencoded` `ONIMBOTMESSAGEADD` payload;
- missing auth/webhook fallback behavior;
- successful `imbot.message.add` call using mocked `fetch`;
- webhook URL construction with a single slash before the method.

Recommended test file:

```text
__tests__/bot.test.js
```

### 5. Avoid Jest Package Collisions

The repo currently contains both:

```text
bot/package.json
bot_fixed/package.json
```

They previously caused:

```text
jest-haste-map: Haste module naming collision
```

Either remove/archive one of these directories, or keep the current Jest ignore config:

```json
{
  "jest": {
    "modulePathIgnorePatterns": [
      "<rootDir>/bot_fixed/"
    ]
  }
}
```

Do not ignore `bot/`; the tests import `../bot`.

## Repository Cleanup

### 6. Decide What This Repo Is

The repo currently mixes several concerns:

- CRM demo Express app in `src/server.js`;
- simple bot app in `bot/`;
- fixed bot variant in `bot_fixed/`;
- static public page in `public/`;
- multiple tar archives;
- base64 artifacts;
- deployment payloads.

Pick one structure:

Option A: single app repo for the CRM demo only.

Option B: monorepo-style structure:

```text
apps/crm-demo/
apps/echo-bot/
scripts/
docs/
```

Option B is better if both the CRM demo app and bot need to live here.

### 7. Remove Or Ignore Generated Artifacts

Review and either delete or add to `.gitignore`:

```text
*.tar.gz
*.b64
payload.json
fix.sh
2026-04-25_11-49-13.png
```

Keep only artifacts that are intentionally part of the project.

### 8. Reconcile Prompt Docs

There are multiple agent instruction files:

```text
AGENTS.md
CLAUDE.md
QWEN.md
```

Decide whether all are needed. If they duplicate each other, make `AGENTS.md` the canonical file and keep the others as thin references or remove them.

## Deployment Robustness

### 9. Add A Health Contract

Document and test that VibeCode expects:

```text
GET /health -> 200 {"status":"ok"}
```

Also keep:

```text
GET / -> 200
```

because the public Black Hole URL is often checked manually.

### 10. Add Runtime Startup Logging

The app should log:

```text
Bitrix bot listening on port 3000
```

And for each bot request:

```text
[bot] incoming ...
[bot] result ...
[bot] error ...
```

Do not log webhook tokens or full OAuth tokens.

### 11. Add Safe Token Redaction

Before logging incoming Bitrix24 payloads, redact:

```text
access_token
refresh_token
application_token
client_secret
webhook token
```

The current live debug logging is useful, but it is too raw for long-term use.

## Bitrix24 Bot Behavior

### 12. Support Old And New Bot APIs Intentionally

The current portal is using old-style bot events:

```text
ONIMBOTMESSAGEADD
```

The code should support that path first.

Optionally keep V2 support:

```text
ONIMBOTV2MESSAGEADD
imbot.v2.Chat.Message.send
```

But do not mix the two without tests.

### 13. Reply Rules

Current behavior:

```text
Получил: <message>
```

Make this configurable or clearly documented.

Possible future behavior:

- echo mode;
- help command;
- CRM lookup command;
- diagnostics command;
- ignore system messages;
- ignore messages sent by bots.

### 14. Prevent Reply Loops

Add guardrails:

- ignore events where `USER.IS_BOT === "Y"`;
- ignore messages from the bot's own user ID;
- ignore system messages where `PARAMS.SYSTEM === "Y"`.

## Documentation To Keep

Keep this file:

```text
VIBECODE_BOT_FIX_NOTES.md
```

It records the incident, the actual server fix, the upload mechanism, and manual verification commands.

This file should be updated whenever the deploy mechanism changes.

## Recommended Next PR Scope

## Execution Report
- Added full bot implementation to `bot/index.js` with Express, body-parser, webhook reply, redacted logging, real Bitrix24 `ONIMBOTMESSAGEADD` parsing, and conditional server start.
- Updated `.env.example` with `BITRIX_WEBHOOK_BASE`, `BITRIX_BOT_CLIENT_ID`, and `BITRIX_BOT_ID` placeholders.
- Modified `package.json` Jest config to ignore only `bot_fixed/`.
- Created unit tests `__tests__/bot.test.js` covering health, info, JSON POSTs, simple form-encoded POSTs, real Bitrix24 `ONIMBOTMESSAGEADD` form payloads, webhook send payload construction, and missing webhook fallback behavior.
- Exported the Express app from `bot/index.js` for testing.
- All Jest tests now pass (`npm test` reports 8/8 passed).

A good next pull request would include:

1. deploy script;
2. README section explaining how to deploy and verify the bot;
3. cleanup of duplicate bot folders or a clear monorepo layout;
4. `.gitignore` cleanup for generated archives/base64 payloads;
5. optional reply-loop guard tests;
6. optional V2 bot support only with tests.
