---
title: PR merge 게이트 — required context 계약
type: Runbook
description: required status check 7종과 review-gate의 기계 참조 목록, 각 게이트가 검사하는 계약, 머지 차단 대응을 정의합니다.
tags: [layer:L3, topic:merge-gates]
updated: 2026-11-19
task: merge, pr, review-gate, ci, blocked, ruleset, e2e, synchronize-rerun, cancelled-rollup, round-gate
keywords: BLOCKED, base branch policy prohibits, mergeStateStatus, UNSTABLE, CLEAN, DIRTY, review-gate, reflect:done, required check, check-runs, check suite, merge ref, rerun, cancelled, cancel-in-progress, expected, Dismiss stale approval, Release reflect:done on a new round, Count review rounds by head OID, head-oid, head OID, rounds=, round-def, statusCheckRollup, auto-merge, 체크 0개, PR Body Contract, CLAUDE.md import intact, test binaries called or allowlisted, check-ci-test-calls, ci-uncalled-tests.txt, 안 부르는데, 검사 불성립, 집계:, 다 훑지 못했다, agent contract command blocks do not swallow failures, 계약 문서의 명령 블록이 실패를 흘린다, 파이프가 의 rc 를 가린다, ABORT 를 적고 0 아닌 rc 로 안 끝난다, check-prompt-fail-silently, Frontend Checks, apt steps carry a step timeout, check-apt-timeout, apt 를 부르는데 timeout-minutes 가 없다, timeout 없는 apt 스텝, apt hang, 매달린 apt, check-docs-okf, docs:okf, missing frontmatter, is not a non-empty string, is not one of, index item is not, is not listed in this index.md, index.md carries frontmatter, log heading is not, log dates are not newest-first, only in case, bundle root has no index.md, check-scorecard-required-contexts, scorecard 가 이름을 안 적었다, 이름이 scorecard 에 없다, required context 이름 대조, line-ref-pattern, PR body carries no line-number reference, Scorecard carries no line-number reference, 줄 번호 참조, docs:refs, check-signature-refs
---

# PR merge 게이트 — required context 계약

어떤 체크가 required이고 무엇을 검사하는지 소유하는 L3 문서입니다. 막힌 PR의 진단 순서와 트리거 함정은 [diagnosing-merge-gates](../../../.agents/skills/diagnosing-merge-gates/SKILL.md)가 소유합니다.

## Required 게이트는 두 곳에 분산

1. **legacy branch protection**: `review-gate` (`gh api repos/{o}/{r}/branches/main/protection/required_status_checks`).
2. **repository ruleset `pr_to_main`**: 아래 블록 7종. protection API에 나타나지 않으며 `gh api repos/{o}/{r}/rulesets/<id>`로 확인합니다.

아래 블록은 저장소 유일의 required context 목록이며, `scripts/check-scorecard-required-contexts.sh`가 기계로 파싱합니다. 워크플로 잡 이름을 바꿀 때 이 블록을 함께 갱신하고, ruleset에서 먼저 빼지 않은 채 잡 `name:`을 지우지 않습니다.

<!-- ci-gates:required-contexts -->

<!-- 기계가 읽는 목록: 이 마커 쌍 안에서 「`- ` + backtick 이름 하나 + backtick」
     으로만 이뤄진 줄이 현재 required context 다. 한 줄에 이름 하나. -->

- `Frontend Checks`
- `Rust Unit And Storage Tests`
- `Integration Tests (Docker)`
- `Runtime Happy Path`
- `Dependency Security`
- `Rust Static Analysis`
- `PR Body Contract`

<!-- /ci-gates -->

## 각 required가 검사하는 항목

- **`Runtime Happy Path`**: `e2e/scope-map.mjs`가 변경 경로에서 spec 부분집합을 골라 실행합니다(무관한 PR은 `selected 0 specs`로 green).
- **`PR Body Contract`**(`.github/workflows/ci.yml`의 `pr-body` 잡):
  - PR body의 금지 로컬 경로 패턴 검사 및 전칭 서술 ±6줄 명령 검사(`scripts/check-pr-body-universals.sh`). `ci.yml`은 `edited`를 듣지 않으므로 해소는 새 commit뿐입니다.
  - PR body의 줄 번호 참조 거절: `scripts/line-ref-pattern.txt`의 ERE 한 줄을 `grep -E -f`로 돌립니다. 표기 계약은 [documentation](../../workflow/documentation/memory.md) 「Evidence portability」. `review-gate`의 `Scorecard carries no line-number reference` 스텝이 같은 파일을 scorecard에 돌리며, 이쪽 red는 코멘트를 고치고 job을 re-run하면 풀립니다.
  - `CLAUDE.md import intact`: `CLAUDE.md`의 `@AGENTS.md` 줄과 `AGENTS.md` 존재 확인.
  - `src-tauri test binaries called or allowlisted`: `scripts/check-ci-test-calls.sh`로 미호출 통합 테스트를 `ci-uncalled-tests.txt`와 대조(rc 1 위반, rc 2 `FAIL 검사 불성립:`).
  - `no review-round narrative in source comments`: `scripts/check-round-narrative.sh`.
  - `(non-blocking) job names carry continue-on-error`: 해당 접미사 잡의 `continue-on-error: true` 확인.
  - `agent contract command blocks do not swallow failures`: `scripts/check-prompt-fail-silently.sh`로 `.agents/`와 `memory/` bash 펜스의 실패 삼킴 검사.
- **`Frontend Checks`**: 프론트엔드 검사 뒤 `apt steps carry a step timeout`(`scripts/check-apt-timeout.mjs`)으로 `.github/workflows/`의 `apt` 스텝에 `timeout-minutes` 누락 여부를 검사합니다. `Frontend Tests (shard N/3)`이 `scripts/__tests__/check-docs-okf.test.ts`를 돌려 `scripts/check-docs-okf.ts`로 `memory/`·`.agents/`·`docs/`의 OKF 적합성(frontmatter·index·log 형식, 개념 문서 270줄 / 14,000자)을 검사합니다(`pnpm docs:okf`). `Frontend Tests (shard N/3)` 행렬 아래에서 `scripts/__tests__/check-signature-refs.test.ts`도 돌아 코드 주석과 bundle 문서의 줄 번호 참조를 걸고 시그니처 참조가 대상에 있는지 봅니다(`pnpm docs:refs`). 어느 파일이 어느 shard에 들어가는지는 vitest가 파일 경로 해시로 정하므로 여기에 적지 않습니다 — red를 진단할 때는 세 shard 로그를 함께 봅니다.

## 계약

- 위 7종과 `review-gate` 모두 실검사이며, `--admin`은 `enforce_admins=true`와 ruleset 때문에 우회할 수 없습니다.
- 신규 required context는 워크플로가 `main`에 머지된 뒤에 등록합니다. 이미 열린 PR은 merge ref가 갱신돼야 새 워크플로 정의를 읽습니다.

## 관련

- 절차(L3): [diagnosing-merge-gates](../../../.agents/skills/diagnosing-merge-gates/SKILL.md) · [worktree](../worktree/memory.md)
- 계약(L1): [delivery](../../workflow/delivery/memory.md) · [git-policy](../../workflow/git-policy/memory.md)
