---
title: Workflow
type: Index
description: 작업 단계(phase)별 L1 행동 계약 방으로 안내하는 라우터입니다.
tags: [layer:L1, topic:workflow]
updated: 2026-11-19
keywords: 행동 계약, phase, 방 지도, workflow
---

# Workflow

작업 단계별 행동 계약(L1)을 모아 둔 영역입니다. 코드 규칙은 [engineering/conventions](../engineering/conventions/memory.md), 긴 절차는 `.agents/skills/`를 봅니다.

## 작업 신호 → 진입 방

| 신호 | 진입 방 |
|---|---|
| 사용자와 설계·범위 논의, `needs:user`, `raw`→`task` 승격 | [interface](./interface/memory.md) |
| 새 기능 구현·코드 작성 | [implementation](./implementation/memory.md) |
| 버그·회귀·UX 이슈 보고 | [bug-fix](./bug-fix/memory.md) · [diagnosing-bugs](../../.agents/skills/diagnosing-bugs/SKILL.md) |
| RED evidence 확인 | [tdd](./tdd/memory.md) |
| 커밋·푸시·PR 생성·머지 | [delivery](./delivery/memory.md) |
| PR body·squash 커밋 메시지·scorecard 작성 | [pr-artifacts](./pr-artifacts/memory.md) |
| PR 리뷰·재리뷰 | [review](./review/memory.md) |
| 문서화 필요 판단·SOT 라우팅·증거 이식성 | [documentation](./documentation/memory.md) |
| git 금지 명령·push reject 계약 | [git-policy](./git-policy/memory.md) · [recovering-push-rejects](../../.agents/skills/recovering-push-rejects/SKILL.md) |
| 병렬 spawn·리뷰 큐·사이클 정지·이슈 수용 기준 | [orchestration](./orchestration/memory.md) |
