---
title: Runbook
type: Index
description: 운영 절차의 계약과 .agents/skills/ 절차 사이의 경계 판정 기준을 정의합니다.
tags: [layer:L3, topic:runbook]
updated: 2026-11-19
keywords: 절차, runbook, 명령 시퀀스, 계약 / 절차 경계
---

# Runbook

코드만 봐서는 재구성할 수 없는 운영 계약, 게이트 목록, 도구 함정을 모아 둔 L3 참조 영역입니다. 전체 목록은 [index.md](index.md)를 봅니다.

## 계약 / 절차 경계

방이 크기 상한에 닿으면 긴 명령 시퀀스를 `.agents/skills/`로 내리고 방에는 계약과 포인터만 남깁니다.

- 읽는 즉시 **행동을 막거나 바꾸는 문장**(금지 목록, SOT 지정, 건드리면 안 되는 것, 담당 주체) → `memory/` 방
- **명령 실행 순서와 관찰·회복·청소 시퀀스** → `.agents/skills/`
- 양쪽에 모두 필요한 사실은 방이 소유하고, skill은 방을 링크로 가리킵니다.

## 관련

- [engineering/conventions](../engineering/conventions/memory.md) · [workflow](../workflow/memory.md)
