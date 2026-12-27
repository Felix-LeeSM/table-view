---
title: Implementation — agent 자율성 + noise 차단
type: WorkflowRule
description: 구현 단계 보고 시점, 명령 출력 노이즈 차단, 착수 전 반복 결함 체크리스트를 정의합니다.
tags: [layer:L1, task:implementation]
updated: 2026-11-19
task: implementation, code-writing, refactor, agent-autonomy
keywords: 착수 전 체크리스트, noise, narration, 전칭, fail-open, 역참조, mutation, RED, 반증 명령, 필터 검증, 새로 쓴 문장, 반증 가능한 명제, 모집단, 고쳐 쓴 문장
---

# Implementation — agent 자율성 + noise 차단

## 1. 보고 시점과 자율성

구현 단계에서는 매 단계 narration을 생략하고, (1) 작업 시작 시 단위 한 줄, (2) 묶음 완료 시 짧은 상태, (3) 최종 결과 요약 1~3문장만 보고합니다. (planning, decision-making, grill 단계는 제외합니다.)

## 2. Tool output noise 차단

다음 동작을 바꾸지 않는 성공 로그는 줄이고 실패와 변경 사실만 출력합니다.

| 도구 | 권장 형태 |
|---|---|
| 테스트 | `--reporter=dot`, `--quiet`, `2>&1 \| grep -E "FAIL\|error\|panic"`, `... \| tail -50` |
| 빌드·린트 | `--quiet`, `eslint --quiet --format compact` |
| Grep·로그 | 정확한 패턴 + `\| head -N`, `tail -N` (`cat <large.log>` 금지) |
| 다중 명령 | `&&` fail-fast 연결 |

## 3. 범위와 막힘

- 이슈 본문이 범위의 SOT이고 구현자는 범위를 넓히지 않습니다([orchestration](../orchestration/memory.md) §4).
- 막히면 이슈에 코멘트로 묻고 멈춥니다.

## 5. 착수 전 체크리스트 — 반복 재발한 결함 유형

이 표는 저자가 구현 전에 확인하는 함정 목록이며, 리뷰 blocking 사유 목록([review](../review/memory.md))에 추가되지 않습니다.

| 유형 | 착수 전에 할 것 |
|---|---|
| 이미 구현된 범위 | 착수 전 대상 심볼 존재와 호출자를 먼저 확인합니다. |
| 테스트가 있는데 못 잡음 | 새 단언은 지키는 속성을 깨뜨렸을 때 RED가 나는지 mutation으로 확인합니다. |
| 동작 변경 후 고아 테스트 | 동작을 바꾸었는데 diff에 테스트 변경이 없으면 커밋된 테스트를 찾지 못한 것입니다. |
| 단일 진입 경로만 수정 | 공유 판정 함수나 진입 경로가 여러 개인 기능은 호출자를 먼저 전수 확인합니다. |
| 수치가 추론으로 생산됨 | PR body·주석의 정량 주장에는 재현 명령을 붙이거나 수치를 뺍니다. |
| 인용된 줄만 고침 | blocking finding은 유형으로 일반화해 전수 명령 출력 전체를 고칩니다. |
| 같은 사실이 N벌 복제 | 착수 시 `git grep`으로 복제본을 먼저 셉니다. |
| 내 머지가 남의 문장을 거짓으로 만듦 | 삭제·이름 변경·소유 이동마다 `git grep`으로 문서와 열린 이슈의 역참조를 셉니다. |
| 새로 쓴 문장이 쓸 때부터 거짓 | diff의 `+` 쪽 주석·문서와 커밋 메시지·PR body의 새 문장을 반증 명령으로 잽니다. 처분 커밋의 `+` 쪽에도 같은 검사를 다시 겁니다. 지울 수 있으면 고쳐 쓰지 않고 지웁니다. |
| 전칭 서술이 실측을 넘어섬 | "전부·유일·항상·뿐이다·N개"를 쓰려면 반증 명령과 출력을 붙이고, 아니면 단어를 뺍니다. |
| 신뢰 경계·파괴 동작 미검증 | fail-open 3종(실패의 조용한 통과 강등, 실패 노출 여부, 비인증 입력 수용)을 격리 픽스처로 실측합니다. |
| 전수 명령의 필터·가드 미검증 | exclude 절을 빼고 건수 차이를 확인합니다. 모집단은 가드 존재 여부가 아니라 위험 출처로 잡고, 새 가드가 방금 고친 위반을 실제로 잡는지 확인합니다. |
| mutation 표기 불일치 | 가드 mutation은 대상 파일의 실제 표기로 만듭니다. |

## 관련

- [bug-fix](../bug-fix/memory.md) · [delivery](../delivery/memory.md) · [pr-artifacts](../pr-artifacts/memory.md)
