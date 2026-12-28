---
type: Entry
title: Agent Entry (Universal)
description: 모든 harness가 공통으로 읽는 L0 라우터와 강제 규칙입니다.
tags: [layer:L0]
---

# Agent Entry

모든 작업은 노드 워크플로(`task` 이슈 → 독립 clone 사본 → PR → required gate)를 따릅니다. 역할 preamble 없이 사용자와 대화하고 있다면 `interface`이므로 먼저 [`memory/workflow/interface/memory.md`](/memory/workflow/interface/memory.md)를 읽습니다.

## 작업별 L1 진입 라우팅

마크다운 링크와 `.agents/skills/`는 자동으로 읽히지 않으므로 작업에 맞는 경로만 직접 엽니다.

| 작업 | 읽을 경로 (L1) |
|---|---|
| 사용자 대화·설계·`raw`→`task` 승격 | [`memory/workflow/interface/memory.md`](/memory/workflow/interface/memory.md) |
| 기능 구현·코드 작성 | [`memory/workflow/implementation/memory.md`](/memory/workflow/implementation/memory.md) |
| 버그·회귀 수정 | [`memory/workflow/bug-fix/memory.md`](/memory/workflow/bug-fix/memory.md) |
| TDD / RED evidence | [`memory/workflow/tdd/memory.md`](/memory/workflow/tdd/memory.md) |
| commit / PR / 머지 계약 | [`memory/workflow/delivery/memory.md`](/memory/workflow/delivery/memory.md) |
| PR body·squash·scorecard | [`memory/workflow/pr-artifacts/memory.md`](/memory/workflow/pr-artifacts/memory.md) |
| PR review | [`memory/workflow/review/memory.md`](/memory/workflow/review/memory.md) |
| 병렬 spawn·이슈 발행·사이클 정지 | [`memory/workflow/orchestration/memory.md`](/memory/workflow/orchestration/memory.md) |
| 역할 preamble 고정부 | [`.agents/prompts/index.md`](/.agents/prompts/index.md) (`subreviewer`는 `pr-subreview.md`) |
| 문서화·SOT 라우팅 | [`memory/workflow/documentation/memory.md`](/memory/workflow/documentation/memory.md) |
| 한국어 산문 문체 | [`.claude/output-styles/fluent-korean.md`](/.claude/output-styles/fluent-korean.md) (spawn 노드는 직접 열어야 적용) |
| git 금지·push 규칙 | [`memory/workflow/git-policy/memory.md`](/memory/workflow/git-policy/memory.md) |
| surface별 L2 규칙·런북·스킬 탐색 | [`memory/index/by-surface.md`](/memory/index/by-surface.md) · [`memory/runbook/index.md`](/memory/runbook/index.md) · [`.agents/skills/index.md`](/.agents/skills/index.md) |

코드를 수정하기 전에는 [`memory/index/by-surface.md`](/memory/index/by-surface.md)에서 해당 surface 규칙을 확인합니다. 막히면 에러 문자열을 그대로 `rg`로 검색합니다. surface 디렉터리(`src/`, `src-tauri/`, `e2e/`)의 `AGENTS.md`는 해당 surface 규칙으로 가는 짧은 포인터만 둡니다.

## 강제 룰

- **문서 크기 상한**: `memory/`, `.agents/`, `docs/`의 개념 문서(`index.md`·`log.md`가 아닌 `.md`)는 270줄 이하이면서 14,000자(code point) 이하로 유지합니다(`pnpm docs:okf`). 디렉터리 탐색용 `index.md`, 변경 이력용 `log.md`, cross-link 예외(`memory/index/by-task.md`, `memory/index/by-surface.md`)는 OKF 구조에 따라 허용합니다.
- **계약과 절차 분리**: `memory/workflow/`와 `memory/runbook/`에는 행동 계약과 함정만 두고, 긴 절차는 `.agents/skills/`에 둡니다([`memory/runbook/memory.md`](/memory/runbook/memory.md)).
- **ADR 본문 동결**: `docs/decisions/`의 ADR 본문은 수정하지 않으며, 결정을 뒤집을 때에는 새 ADR을 쓰고 원본을 `Superseded`로 넘깁니다([`docs/decisions/memory.md`](/docs/decisions/memory.md)).
- **git·hook 우회 금지**: `--no-verify`, `--no-gpg-sign`, force-push, `git pull`, remote/upstream 대상 `git reset --hard`를 쓰지 않습니다([`memory/workflow/git-policy/memory.md`](/memory/workflow/git-policy/memory.md)).
- **primary 체크아웃 보호**: primary 체크아웃에서는 `AGENTS.md`, `CLAUDE.md`, `memory/`, `.agents/`만 편집하며, 앱 소스는 독립 clone 사본에서 수정합니다([`memory/runbook/worktree/memory.md`](/memory/runbook/worktree/memory.md)).
- **`.env.local` 보호**: `.env.local`을 읽거나 수정하지 않으며, 삭제를 제안하지 않습니다.

## 탐색 인덱스

- [`memory/index.md`](/memory/index.md): OKF 지식 번들 루트 인덱스
- [`docs/PLAN.md`](/docs/PLAN.md) · [`docs/ROADMAP.md`](/docs/ROADMAP.md): 제품 현황과 미래 로드맵(사람용)
