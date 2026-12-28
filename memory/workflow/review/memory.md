---
title: PR Review Behavior
type: WorkflowRule
description: 독립 read-only PR 리뷰, blocking 판정 사유, verdict label 순서, 라운드 3 회고 모드 계약을 정의합니다.
tags: [layer:L1, task:review]
updated: 2026-11-19
task: review, pr, delivery
keywords: scorecard, verdict, blocking, non-blocking, 결정만 싣는다, 사본이 필요한가, 설치가 필요한가, 문서화 impact 게이트, review:approved, review:changes-requested, reflect:done, Stop at review round 3, head OID, fan-out, subreviewer, label 순서, 회고 모드, 라운드 3, 유형 재발 표, 저자 사본 편집 금지, ADR status, 재분류 금지
---

# PR Review Behavior

PR 리뷰 단계의 L1 행동 계약입니다. scorecard 형식 틀은 `.agents/prompts/pr-review.md` 「반환 형식」이 소유합니다.

## 행동 계약

- **독립 read-only**: orchestrator가 독립 리뷰 coordinator를 부착합니다. coordinator와 subreviewer는 commit, push, merge, branch 수정, 이슈 발행을 하지 않습니다. 쓰기 권한은 **scorecard 코멘트 1개와 verdict label**뿐입니다.
- **fan-out 재량**: coordinator가 필요에 따라 관점별 subreviewer를 fan-out하거나 소형 PR은 단독 검증합니다. 같은 관점 중복 spawn은 금지하며, fan-out 실패 시 단독 강등 사실을 scorecard에 적습니다.
- **저자 사본 보호**: 저자 사본을 편집하지 않고(HEAD와 `git status` 불변), 검증에 사본이 필요할 때만 [worktree](../../runbook/worktree/memory.md) 「리뷰어 사본」으로 일회용 사본을 만들어 같은 턴에 회수합니다. `pnpm install`이나 cargo 빌드가 필요한 검증은 subreviewer가 돌리지 않고 coordinator에게 명령을 반환합니다.
- **Blocking 사유(닫힌 목록)**: (1) 런타임·보안, (2) 이 PR 귀책의 거짓이 SOT에 들어감, (3) 자동 layer 실패, (4) 문서화 impact 게이트 위반([documentation](../documentation/memory.md) 「Reviewer 판정」). 이 네 가지 외에는 non-blocking이며, blocking 판정은 coordinator 단독 권한입니다. 점수는 쓰지 않습니다.
- **오판 방지**:
  - ADR 인용 결함을 지적하기 전에 해당 ADR의 `status`가 `Superseded`인지 먼저 확인합니다(`Superseded`는 정상 산출물).
  - 이전 라운드와 바이트가 동일하고 미편집된 항목을 임의로 새 blocking으로 재분류해 가짜 사이클을 만들지 않습니다.
  - 리뷰 산출물 게이트(`check-review-size-cap.sh`, `check-scorecard-required-contexts.sh` 등)는 리뷰어 자신의 PR 리뷰에도 동일하게 걸립니다.
- **squash 교정 대조**: 뒤집힌 주장이 커밋 메시지에 남아 있는지 [pr-artifacts](../pr-artifacts/memory.md) 「squash 커밋 교정」 명령으로 대조해 종결자에게 넘깁니다.
- **라운드별 규칙**: 라운드 2 이상은 직전 라운드와의 blocking 대조를 싣습니다. 라운드 3 이상은 회고 모드로 유형 재발 표를 먼저 내며, 사이클 판정은 [orchestration](../orchestration/memory.md) §3을 따릅니다. 차원별 판정 표는 어떤 경우에도 생략하지 않습니다.
- **Verdict label 순서**: 항상 **기존 verdict 제거 → 그 명령이 만든 `review-gate` run 완료 대기 → 새 verdict 부착** 순서를 지킵니다. add와 remove를 한 명령에 합치지 않으며, 고정 초 대신 run 완료 상태를 기다립니다(`.agents/prompts/pr-review.md` 「Verdict label」).
- **라운드 서사 금지**: 소스 주석에 리뷰 라운드 서사를 남기지 않습니다(`scripts/check-round-narrative.sh`, SOT: [god-file](../../engineering/conventions/refactoring/god-file/memory.md)).

## Merge 전 요구

- 자동 gate와 CI가 모두 green이어야 하며, `review-gate`는 `review:approved`가 필요합니다(`--admin` 우회 불가: [pr-merge-gates](../../runbook/pr-merge-gates/memory.md)).
- 서로 다른 head OID 기준 라운드 3 이상이면 `reflect:done`도 필요합니다(새 commit 시 자동 해제).
- 정성 차원 blocking 0, mergeable, 사용자 명시 거부 없음.

## 관련

- [delivery](../delivery/memory.md) · [pr-artifacts](../pr-artifacts/memory.md) · [documentation](../documentation/memory.md) · [interface](../interface/memory.md)
- L3: [diagnosing-merge-gates](../../../.agents/skills/diagnosing-merge-gates/SKILL.md) · [worktree](../../runbook/worktree/memory.md)
