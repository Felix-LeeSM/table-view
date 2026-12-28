---
title: 버그 fix — Red test 먼저
type: WorkflowRule
description: 버그·회귀 보고 시 수정 코드보다 실패하는 회귀 테스트를 먼저 작성하는 L1 행동 계약입니다.
tags: [layer:L1, task:bug-fix]
updated: 2026-11-19
task: bug-fix, regression-test, user-report
keywords: 버그, 회귀, regression, Red, failing test, 증상 재현, 깨졌다, 터진다, 스택트레이스, exit code, 인과 분리
---

# 버그 fix — Red test 먼저

사용자가 보고한 버그·회귀·UX 이슈는 수정 코드를 쓰기 전에 **보고된 증상 자체를 포착하는 실패 테스트(Red)**부터 작성합니다.

## 순서

1. **Red**: 사용자가 본 잘못된 동작을 직접 단언하는 실패 테스트를 작성합니다. 로그에 보이는 유일한 스택트레이스라도 그 에러를 없앤 뒤 실패가 유지되는지 실측해 exit code와의 인과를 가릅니다.
2. **Green**: 원인을 수정합니다.
3. **Verify**: 새 테스트가 통과하고 기존 테스트 회귀가 없는지 확인합니다.
4. **Commit**: 회귀 테스트와 수정을 같은 커밋에 담아 [delivery](../delivery/memory.md) 계약을 따릅니다.

## 금지

- 수정 후 나중에 테스트를 추가하지 않습니다.
- 기존 테스트가 비슷한 영역을 덮는다는 이유로 보고된 증상의 단언을 생략하지 않습니다.

## 관련

- 원인 진단 루프(L3): [diagnosing-bugs](../../../.agents/skills/diagnosing-bugs/SKILL.md)
- 테스트 시나리오·mock 범위(L2): [testing-scenarios](../../engineering/conventions/testing-scenarios/memory.md) · [mock-scope](../../engineering/conventions/testing-scenarios/mock-scope/memory.md)
