---
title: By-task 인덱스
type: Index
description: 작업 의도 키워드별로 L1·L2·L3 규칙 방과 skill을 연결하는 교차 탐색 인덱스입니다.
tags: [layer:L1, topic:task-index]
updated: 2026-11-19
---

# By-task 인덱스

작업 의도 키워드에서 해당 규칙 방으로 이동합니다. 방을 추가·삭제하면 수동으로 갱신합니다.

| 작업 키워드 | 규칙 방 / Skill |
|---|---|
| `interface`, `user-dialogue`, `grill`, `ticket-promotion`, `needs-user`, `decision-record` | [Interface](/memory/workflow/interface/memory.md) |
| `implementation`, `code-writing`, `agent-autonomy` | [Implementation](/memory/workflow/implementation/memory.md) · [Engineering](/memory/engineering/memory.md) |
| `bug-fix`, `regression-test`, `user-report` | [버그 fix](/memory/workflow/bug-fix/memory.md) · [diagnosing-bugs](/.agents/skills/diagnosing-bugs/SKILL.md) |
| `tdd`, `sprint` | [TDD Evidence](/memory/workflow/tdd/memory.md) |
| `delivery`, `commit`, `push`, `pr`, `merge` | [Delivery](/memory/workflow/delivery/memory.md) · [Git 정책](/memory/workflow/git-policy/memory.md) · [PR Artifacts](/memory/workflow/pr-artifacts/memory.md) |
| `pr-artifacts`, `squash`, `scorecard` | [PR Artifacts](/memory/workflow/pr-artifacts/memory.md) |
| `review` | [PR Review Behavior](/memory/workflow/review/memory.md) |
| `documentation`, `docs` | [Documentation Impact Gate](/memory/workflow/documentation/memory.md) |
| `push-reject`, `pr-close`, `signing`, `race-trace` | [Git 정책](/memory/workflow/git-policy/memory.md) · [recovering-push-rejects](/.agents/skills/recovering-push-rejects/SKILL.md) |
| `orchestration`, `parallel-pr`, `spawn`, `review-queue`, `cycle-detection`, `issue-authoring` | [Orchestration](/memory/workflow/orchestration/memory.md) |
| `blocked`, `review-gate`, `round-gate`, `ruleset`, `ci`, `cancelled-rollup`, `synchronize-rerun` | [PR merge 게이트](/memory/runbook/pr-merge-gates/memory.md) · [diagnosing-merge-gates](/.agents/skills/diagnosing-merge-gates/SKILL.md) |
| `clone`, `worktree`, `multi-agent`, `parallel`, `spawn-verify` | [작업 사본 격리](/memory/runbook/worktree/memory.md) |
| `claude-code`, `SendMessage`, `TaskStop`, `spawn-cap` | [Claude Code 함정](/memory/runbook/claude-code/memory.md) |
| `shell-traps`, `zsh`, `gh`, `jq`, `docker`, `wdio` | [셸·CLI·테스트 함정](/memory/runbook/shell-traps/memory.md) |
| `data-source`, `adapter`, `capability`, `posture`, `support-claim` | [Data Source Architecture](/memory/engineering/architecture/data-source/memory.md) · [Adding](/memory/engineering/architecture/data-source/adding/memory.md) · [Posture](/memory/engineering/architecture/data-source/posture/memory.md) |
| `query-language`, `parser`, `completion`, `safe-mode` | [Query Language Architecture](/memory/engineering/architecture/query-language/memory.md) |
| `state-management`, `persistence`, `cross-window`, `local-storage`, `sqlite` | [State Management Architecture](/memory/engineering/architecture/state-management/memory.md) |
| `frontend`, `ui`, `react-impl` | [Frontend Guidance](/memory/engineering/conventions/frontend/memory.md) · [React/TS 컨벤션](/memory/engineering/conventions/react/memory.md) |
| `backend`, `rust-impl`, `tauri` | [Backend Guidance](/memory/engineering/conventions/backend/memory.md) · [Rust 컨벤션](/memory/engineering/conventions/rust/memory.md) |
| `refactor`, `god-file`, `decomposition` | [Refactoring](/memory/engineering/conventions/refactoring/memory.md) · [God file](/memory/engineering/conventions/refactoring/god-file/memory.md) |
| `comments`, `comment-cleanup` | [코드 주석 원칙](/memory/engineering/conventions/comments/memory.md) |
| `test-writing`, `mock-scope`, `regression-guard` | [비-E2E 시나리오](/memory/engineering/conventions/testing-scenarios/memory.md) · [Mock 범위](/memory/engineering/conventions/testing-scenarios/mock-scope/memory.md) |
| `fixture`, `data-source-promotion` | [Fixture strategy](/memory/engineering/conventions/testing-scenarios/fixtures/memory.md) |
| `e2e`, `testing`, `scenario` | [E2E 시나리오](/memory/engineering/conventions/e2e-scenarios/memory.md) |
| `ux-review`, `persistence-reset`, `safe-mode-severity`, `collapse-default`, `telemetry-local-only` | [Product 머지 기준](/memory/product/memory.md) |
| `ui-parity`, `unsupported-convention`, `merge-gate` | [Cross-paradigm UI Parity](/memory/product/ui-parity/memory.md) |
| `audit`, `wave`, `roadmap`, `milestone` | [감사 wave 이력](/memory/product/audit-waves/memory.md) |
