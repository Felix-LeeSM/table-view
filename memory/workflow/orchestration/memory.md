---
title: Orchestration — 병렬 작업 spawn · 리뷰 큐 · 사이클 정지
type: WorkflowRule
description: 병렬 작업의 파일 교집합 측정, 동시 slot 상한, 리뷰 큐 직렬화, 사이클 정지, 이슈 수용 기준, 도달 책임을 정의합니다.
tags: [layer:L1, task:orchestration]
updated: 2026-11-19
task: orchestration, parallel-pr, spawn, review-queue, cycle-detection, issue-authoring
keywords: spawn, slot 상한, 병렬, 파일 교집합, 리뷰 큐, 수용 기준, 접수 조건, 사이클, needs:user, 이슈 발행, raw, task, 보고 검증, 도달 검증, 고정부 첨부, origin/main, 머지 칸, 대기 칸, non-blocking 스윕
---

# Orchestration

`.agents/prompts/orchestrator.md`로 기동한 subagent와 orchestration을 겸무하는 interface 세션([interface](../interface/memory.md) §3)에 적용하는 L1 행동 계약입니다. 입력은 `task` 티켓과 label뿐이며, 승격 절차를 거치지 않은 사용자 산문은 스케줄링 입력으로 받지 않습니다.

## 1. 파일 범위와 교집합

- 티켓 작성자는 착수 전 전수 명령(`git grep`)을 실행해 출력 결과를 파일 범위로 고정합니다. 기본 `rg`는 `.ignore`와 dot 경로를 제외하므로 전수가 아닙니다([docs/README.md](../../../docs/README.md)).
- spawn 전에 티켓 파일 범위의 교집합을 재고, PR이 열린 뒤에는 `gh pr view <N> --json files -q '.files[].path'`로 다시 대조합니다.

## 2. 동시 slot 상한과 리뷰 큐 직렬화

- 기본 동시 활성 노드 상한은 **5**이며 리뷰어도 차감합니다. 재개 메시지에 `상한: N` 지시자가 오면 그 값을 따릅니다(현재 사용자 지시 상한은 작업 인계·세션 지시에 따릅니다).
- 파일 교집합이 있는 PR은 구현을 막지 않고 리뷰 큐 순서를 뒤로 미룹니다(충돌 표면이 작은 것부터). 앞 PR 머지 후 `git merge`로 최신 base를 들인 뒤 리뷰합니다(rebase 금지: [git-policy](../git-policy/memory.md)).

## 3. 사이클 정지

회고 모드 리뷰어(라운드 3 이상)가 다음 둘 중 하나로 판정하면 정지합니다. (1) 라운드 k에 없던 blocking이 k+1에 생겼을 때, (2) k+1에도 blocking이 있는데 k의 blocking이 하나도 사라지지 않았을 때. (둘 다 blocking 0이면 트리거가 아닙니다.)

1. 해당 PR 리뷰를 중단하고, 파일 교집합이 있는 in-flight PR도 리뷰 큐에서 함께 정지합니다.
2. 라운드별 blocking 변화, 재발 유형과 건수, 저자가 시도한 것, 함께 정지된 PR과 공유 파일, 선택지(범위 축소·근본 분리·닫고 재설계)를 [interface](../interface/memory.md)를 거쳐 사용자에게 올리고 `needs:user`로 대기합니다.

## 4. 이슈 수용 기준 (접수 조건)

- 완료 조건은 **명령 출력 하나**로 닫혀야 하며, 여러 개면 이슈를 나눕니다.
- 수용 기준 명령은 (1) 실제로 돌아가는지, (2) base에서 red인지, (3) 구현 뒤 green이 될 수 있는지 확인합니다.
- 적히지 않은 항목은 범위 밖이며, 구현자도 리뷰어도 범위를 넓히지 않습니다.
- 유형 단위로 이슈를 열고, 묶음 처방이면 해악별로 값을 갈라 적습니다. 기준을 못 채운 이슈는 `raw`로 남깁니다.

## 5. 이슈 1개 ≠ PR 1개 · 6. 상충

- 이슈가 크면 착수 시점에 PR을 나눕니다. 파일 충돌은 §1·§2로 처리하고, 결정 상충은 §3으로 탐지합니다. 연속 번호 배치 이슈는 실행 순서를 이슈에 명시합니다.

## 7. 도달과 보고 검증 책임

- spawn하는 쪽이 역할 preamble(`.agents/prompts/*.md`)을 `origin/main` 판(`git show origin/main:<path>`)으로 첨부하거나, Claude Code 네이티브 spawn(`.claude/agents/*.md`)이 `origin/main`에서 직접 읽게 합니다.
- 하위 노드에 전제를 내려보내거나 subagent 보고를 다음 노드에 넘기기 전에 원문과 전제를 직접 검증합니다("컴파일러가 잡아 준다" 같은 미검증 추론 금지).
- 위임 모드에서는 종결자 반환 첫 줄(`- PR: #<번호> — merged <머지 SHA> (squash)`)을 원문 그대로 보고의 머지 칸에 올려 [interface](../interface/memory.md) §2 non-blocking 스윕을 연결합니다. `gh pr list --state merged`로 대체하지 않습니다. 반환 전 pass가 끝난 PR은 `대기` 칸에 넣습니다.

## 8. 정지 조건

`needs:user` 발견, `origin/main` 판 고정부 읽기 실패, GPG·push 이상, 사망 미확인 중복 활성 의심, slot 계산 불가 중 하나에 해당하면 즉시 spawn을 멈추고 상태 표와 이유를 보고합니다.

## 관련

- [interface](../interface/memory.md) · [review](../review/memory.md) · [delivery](../delivery/memory.md) · [git-policy](../git-policy/memory.md)
- L3: [worktree](../../runbook/worktree/memory.md) · [pr-merge-gates](../../runbook/pr-merge-gates/memory.md) · [diagnosing-merge-gates](../../../.agents/skills/diagnosing-merge-gates/SKILL.md)
