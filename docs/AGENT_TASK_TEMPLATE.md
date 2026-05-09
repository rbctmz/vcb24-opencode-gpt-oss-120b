# Agent Task Template

Use this template when assigning work to another agent through a PR, issue, or chat handoff.

## Goal

Describe the exact outcome. Keep it concrete.

## Context

List relevant files and known-good commands.

## Scope

Allowed:

```text
<Exact files/directories>
```

Forbidden:

```text
<Exact files/directories/behaviors>
```

Default forbidden items:

- real API keys;
- real webhook tokens;
- generated `.tar.gz` archives;
- generated `.b64` payloads;
- unrelated refactors;
- deployment unless explicitly requested.

## BDD Scenarios

```text
Given <initial state or input>
When <action happens>
Then <observable result>
```

## TDD Instructions

For any behavior change:

1. Add or update one failing test.
2. Run `npm test` and confirm it fails for the expected reason.
3. Implement the smallest fix.
4. Run `npm test` again.
5. Refactor only after tests are green.

## Acceptance Criteria

- [ ] Baseline behavior remains green
- [ ] New or changed behavior has tests
- [ ] `npm test` passes
- [ ] No secrets are committed
- [ ] Docs are updated when behavior, env vars, or deployment commands change

## Expected Response From Agent

```text
Changed:
- <files and concise summary>

Verified:
- npm test: <result>

Not done / risks:
- <only real remaining issues>
```

