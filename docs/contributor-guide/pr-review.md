---
type: guide
description: PR 리뷰어 출력 계약, Red/Green 차단 규칙 포인터, 라운드·머지율 측정 스크립트 안내
tags: [layer:human, topic:pr-review]
---

# PR Review

PR 리뷰는 자동 게이트(lint, typecheck, test, CI, Required Checks)와 정성 판단을 분리합니다. 리뷰어는 작성자의 working copy 를 수정하지 않으며, 실행 검증이 필요할 때는 PR head 기준 별도 임시 사본을 사용합니다. 상세 행동 계약과 사본 규칙은 [review](/memory/workflow/review/memory.md) 와 [worktree](/memory/runbook/worktree/memory.md) 가 소유합니다.

## Reviewer Output & Red / Green Rule

- 리뷰 라운드마다 PR 에 통합 스코어카드 코멘트 하나를 남깁니다. 관점별 내부 메모를 별도 코멘트로 올리지 않습니다.
- 코멘트 근거는 GitHub 에서 보이는 경로·URL(repo-relative path, PR/commit/check URL)만 사용합니다. 로컬 절대 경로나 임시 worktree 경로는 금지합니다.
- 머지를 차단하는 결함 목록(Red)은 [review](/memory/workflow/review/memory.md) 가, non-blocking 처리와 이슈 등록 계약은 [delivery](/memory/workflow/delivery/memory.md) 가 단일 소유합니다. 이 문서에 사본을 두지 않습니다.
- 차단 지적은 반례, 명령 출력, 또는 게이트 결과로 뒷받침해야 합니다. 2라운드 이후에는 이전 라운드의 차단 지적 해소 여부만 판정하며, 런타임·사용자 데이터·보안 결함만 라운드와 무관하게 차단합니다.

## Measuring Rounds And Merge Rate

`scripts/review/measure-rounds.sh` 는 GitHub API 를 읽기 전용으로 조회해 `rounds_per_merge`, `merge_rate`, `merge_rate_by_files`, 라운드 간격 분포, 일별 추이를 출력합니다.

```bash
bash scripts/review/measure-rounds.sh --since 2026-06-01
```

- **`head-oid` (기본값, #1968 이후)**: 리뷰가 달린 고유 head commit 하나를 1라운드로 셉니다. `Stop at review round 3` 게이트가 사용하는 기준입니다.
- **`comments`**: PR 코멘트 하나를 1라운드로 세는 구형 기준입니다(#1968 이전 수치 재현용).
- 워크플로의 `Count review rounds by head OID` 스텝과 스크립트의 계산 정합성은 `scripts/review/measure-rounds.test.sh` 의 gate coupling 테스트가 고정합니다. GraphQL 조회가 실패하면 게이트는 0라운드가 아니라 실패(red)로 종료합니다.
- 수치를 인용할 때는 재현 명령을 함께 적고, 스크립트 하단의 「못 재는 것」 주석을 먼저 확인합니다.
