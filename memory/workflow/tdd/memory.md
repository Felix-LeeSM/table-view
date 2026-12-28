---
title: TDD Evidence
type: WorkflowRule
description: 실패 테스트(RED) 커밋의 권고 패턴과 재량 범위를 정의합니다.
tags: [layer:L1, task:tdd]
updated: 2026-11-19
task: tdd, delivery, sprint
keywords: RED, GREEN, evidence, failing test, commit subject, 권고
---

# TDD Evidence

실패하는 테스트를 먼저 커밋하는 것은 품질 수단이며 **통과 조건이나 강제 게이트가 아닙니다.** RED 커밋이 없어도 push를 미루지 않습니다.

## 권장 패턴

- 허용 커밋 제목: `[RED] ...`, `RED: ...`, `test: RED ...`, `test ... failing`
- 테스트 레벨(unit/component/integration)은 구현자가 정합니다. 티켓은 구현 방식이 아니라 범위와 수용 기준만 선언합니다.
- 긴급 hotfix에서 RED를 건너뛰었다면 후속 기록에 검증 근거를 남깁니다.

## 관련

- [delivery](../delivery/memory.md) · [review](../review/memory.md) · [git-policy](../git-policy/memory.md)
