## Goal

<!-- One concrete outcome. Example: Make bot deployment reproducible through a script. -->

## Agent Task

Use this PR as the task brief. Work from the current diff and repository state, not from memory.

Before changing code:

- [ ] Read `docs/agent-tasks/vibecode-bot-deploy-script.md` if present
- [ ] Run `npm test` and record the baseline

## Scope

Allowed files:

```text
<!-- List exact files or directories the agent may change. -->
```

Do not touch:

```text
<!-- List files, behavior, secrets, generated artifacts, or deployment state that must not change. -->
```

## TDD / BDD

- [ ] For behavior changes, add or update a failing test first
- [ ] Use Given/When/Then-style test names where practical
- [ ] Prefer explicit assertions over snapshots

## Acceptance Criteria

- [ ] `npm test` passes
- [ ] No real tokens, webhook secrets, or API keys are committed
- [ ] Docs are updated if commands, env vars, deployment, or behavior changed
- [ ] Generated archives/base64 blobs are not added unless explicitly required

## Verification

Commands run:

```bash
npm test
```

Results:

```text
<!-- Paste concise result. -->
```

## Deployment

- [ ] Not deployed
- [ ] Deployed intentionally

If deployed, include:

```text
Server ID:
Public URL:
Healthcheck result:
Relevant logs:
```

