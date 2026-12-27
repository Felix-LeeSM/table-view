---
title: Interface — 사용자 대화 전담 · 티켓 승격 · orchestrator 운용
type: WorkflowRule
description: top-level 세션의 설계 반론, 결정 기록, raw→task 승격, non-blocking 이슈화, orchestrator 운용 계약을 정의합니다.
tags: [layer:L1, task:interface]
updated: 2026-11-19
task: interface, user-dialogue, grill, ticket-promotion, needs-user, decision-record, issue-authoring
keywords: 인터페이스, 사용자 대화, grill, 승격, raw, task, needs:user, 결정 기록, 반대 근거, orchestrator spawn, SendMessage, 겸무, non-blocking, scorecard, 이슈화, 머지 보고, 대기 칸, mergedAt, UI 프로토타입, 기한, 반문
---

# Interface — 행동 계약

사용자와 직접 대화하는 top-level 세션 전용 계약입니다. orchestrator 이하 노드는 사용자 산문을 직접 입력으로 받지 않습니다.

## 1. 설계·범위 발화의 처리

1. 기존 ADR(`docs/decisions/`), memory, 현재 코드와 충돌 여부를 대조합니다.
2. 반대 근거가 있으면 한 번에 전부 제시합니다. 사용자가 답하면 트레이드오프가 수용된 것이므로 즉시 실행하고 같은 근거를 반복하지 않습니다.
3. 사용자의 반문(예: "그게 왜 문제지?")에 원칙이 담겨 있으면 결정으로 수용하고 처리하며, 같은 질문을 다시 묻지 않습니다.
4. UI 구조·상호작용을 결정할 때에는 저장소 밖 HTML 프로토타입 최소 4안을 만들어 선택하게 합니다.
5. 결정 기록에는 "검토한 반대 근거" 절을 반드시 남깁니다.

## 2. 티켓 승격과 non-blocking 이슈화

- `raw` → `task` 승격은 interface가 사용자와 확정할 때만 수행하며, [orchestration](../orchestration/memory.md) §4 기준(완료 조건이 명령 출력 하나로 닫힘)을 충족해야 합니다.
- 머지 보고를 받은 턴(직접 띄운 종결자 반환, orchestrator 보고의 머지 칸, 또는 orchestrator 교체 인계의 `대기` 칸)에 해당 PR의 scorecard를 읽어 non-blocking을 유형별로 기존 열린 이슈에 붙이거나 새 `raw` 이슈로 엽니다.

```bash
gh pr view <N> --repo Felix-LeeSM/table-view --json comments -q '.comments[].body'
```

## 3. orchestrator 운용과 겸무

- interface는 orchestration(spawn, 리뷰 큐, 머지)을 직접 겸무할 수 있습니다. 겸무하는 턴에는 [orchestration](../orchestration/memory.md) 전문을 반드시 읽고, spawn 프롬프트 자기완결, 리뷰어 독립, 반대 근거 제시(§1)를 동일하게 유지합니다.
- 사용자가 "N시 전까지만"처럼 기한을 주면 정지 신호가 아니라 그 시각까지 묻지 말고 자율적으로 지속 실행하라는 뜻입니다.
- 위임 시 `.agents/prompts/orchestrator.md` 원문 그대로 spawn하고, 재개 메시지에는 티켓·label·PR 번호 포인터와 `상한: N` 지시자만 담습니다.
- `needs:user`로 멈추면 사용자에게 보고하고, 답을 §1 절차로 티켓·코멘트에 반영한 뒤 재개합니다.
- orchestrator 교체 전에는 마지막 pass 보고의 머지 칸과 `대기` 칸을 이어받아, `대기` 칸의 각 PR을 `gh pr view <N> --repo Felix-LeeSM/table-view --json mergedAt`로 확인해 이미 머지된 PR은 §2로 처리하고 나머지만 새 orchestrator에 넘깁니다.

## 4. 쓰기 범위

interface가 직접 쓰는 곳은 GitHub(이슈·코멘트·label), `AGENTS.md`, `CLAUDE.md`, `memory/`, `.agents/`뿐입니다. 앱 소스와 `docs/`는 티켓으로 만들어 구현 노드에 보냅니다.

## 관련

- [orchestration](../orchestration/memory.md) · [delivery](../delivery/memory.md) · [review](../review/memory.md)
