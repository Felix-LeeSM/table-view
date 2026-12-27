---
title: Delivery — 행동 계약
type: WorkflowRule
description: 커밋부터 PR 생성, 리뷰, 머지까지 노드별 책임과 자율 실행·중단 조건을 정의합니다.
tags: [layer:L1, task:delivery]
updated: 2026-11-19
task: delivery, commit, push, pr, review, merge
keywords: 커밋, commit, push, PR 생성, squash, 머지 정책, review:approved, reflect:done, 자율 실행, 중단 조건, 회고 모드 진입 조건, GPG, pinentry, 노드 표, pr-artifacts
---

# Delivery — 행동 계약

구현이 끝나면 구현자가 commit → push → PR 생성까지 자율 실행하고 CI를 기다리지 않은 채 종료합니다. 사용자에게 커밋을 요청하지 않습니다.

## Node 별 계약

한 노드는 한 행동만 끝내고 label과 GitHub 산출물을 남긴 뒤 종료하며, 다음 노드를 직접 호출하지 않습니다. 저자는 자기 PR의 리뷰어를 부르거나, 재발을 재단하거나, 자기 PR을 머지하지 않습니다.

| node | 하는 일 | 하지 않는 일 |
|---|---|---|
| interface | 사용자 대화, grill, 결정 기록, `raw`→`task` 승격, `needs:user` 중계, scorecard non-blocking 이슈화([interface](../interface/memory.md) §2). orchestration 겸무 가능(§3) | 앱 소스·docs 수정(§4) |
| orchestrator | label을 보고 다음 노드 spawn(`.agents/prompts/orchestrator.md`) | 판단, 사용자 대화, 코멘트 읽기 |
| 구현자 | 커밋, 푸시, PR 생성, 수정 라운드의 blocking 반영(저자 사본의 유일한 쓰기 역할) | 리뷰어 부착, 라운드 판정, 머지, non-blocking 수리 |
| 리뷰어 | 판정, scorecard, verdict label. 라운드 3 이상은 회고 모드(유형 재발 표) | commit/push/merge/branch 수정, 이슈 발행 |
| 종결자 | 머지, 브랜치 삭제, 사본 회수, 이슈 종결, 대규모 삭제 머지 시 역참조 이슈 스윕 | 코드 수정 |

## 자율 실행 vs 중단

다음 조건에 닿으면 즉시 멈추고 원인을 보고합니다.

- `git-policy` hard block 명령 필요, main 직접 push, GPG pinentry 실패, 사용자 명시 거부
- 기본 머지 방식(`squash`)과 다른 방식이 지시된 경우(종결자가 사용자에게 확인)
- 라운드 회고 트리거(라운드 3 이상, 유형 재발, 리뷰어 사이클 보고) 발생 시 구현자는 수정 추가를 멈추고 종료합니다. 실제 작업 정지는 회고 모드 리뷰어가 [orchestration](../orchestration/memory.md) §3으로 판정할 때만 걸립니다. 「유형 재발」은 k에 없던 blocking이 k+1에 생겼거나, k+1에도 blocking이 남았는데 k의 blocking이 하나도 사라지지 않은 경우입니다. 단, verdict가 green이면 라운드 3 이상이어도 중단이 아니며 종결자가 `reflect:done`을 붙이고 머지합니다.

머지 자율 조건(blocking 없음, required CI green + `review:approved`, head OID 기준 라운드 3 이상이면 `reflect:done`, mergeable, 사용자 거부 없음)은 종결자가 종합합니다.

## PR body

PR body, squash 커밋 메시지, scorecard의 작성 제약과 교정 규칙은 [pr-artifacts](../pr-artifacts/memory.md)가 소유합니다. (이 절은 CI와 스크립트 주석의 기존 포인터 호환용입니다.)

## 관련

- L1 계약: [interface](../interface/memory.md) · [review](../review/memory.md) · [pr-artifacts](../pr-artifacts/memory.md) · [documentation](../documentation/memory.md) · [git-policy](../git-policy/memory.md) · [tdd](../tdd/memory.md)
- L3 게이트·사본: [pr-merge-gates](../../runbook/pr-merge-gates/memory.md) · [diagnosing-merge-gates](../../../.agents/skills/diagnosing-merge-gates/SKILL.md) · [worktree](../../runbook/worktree/memory.md)
