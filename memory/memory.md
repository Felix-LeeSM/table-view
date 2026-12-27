---
title: Table View — 팔레스 입구
type: Index
description: 메모리 지식 번들의 진입 라우터와 크기 제한 및 소유권 규칙을 정의합니다.
tags: [layer:L1, topic:memory-entry]
updated: 2026-11-19
keywords: 팔레스, 방 지도, index, by-surface, by-task, 270줄, 14000 chars, wc -m, check-memory-doc-size, doc size cap, lines >, chars >, OKF
---

# 팔레스 입구

필요한 방만 찾아 읽습니다. 디렉터리 전체 목록은 [memory/index.md](index.md)를 확인합니다.

## 진입 경로

- 작업 유형별 행동 계약(L1): [workflow](workflow/memory.md) 또는 [index/by-task](index/by-task.md)
- 수정할 코드 영역별 규칙(L2): [index/by-surface](index/by-surface.md) · [engineering](engineering/memory.md) · [product](product/memory.md)
- 에러 문자열·운영 함정·게이트 참조(L3): [runbook](runbook/memory.md)
- 제품 상태와 미래 로드맵(사람용·제품 SOT): [docs/product/README.md](../docs/product/README.md) · [docs/ROADMAP.md](../docs/ROADMAP.md)

## 소유권 / SOT

- **memory/**: agent가 직접 열어 읽는 활성 규칙(L1~L3)만 둡니다. 제품 상태는 [docs/product](../docs/product/README.md), 미래 목표는 [docs/ROADMAP.md](../docs/ROADMAP.md), 살아 있는 아키텍처 결정은 [docs/decisions](../docs/decisions/memory.md)가 소유합니다.
- **계약과 절차 경계**: workflow와 runbook은 행동 계약과 함정만 두고, 긴 절차는 `.agents/skills/`에 둡니다([runbook](runbook/memory.md) 「계약 / 절차 경계」).
- **중복 금지**: 같은 사실과 규칙은 한 문서에만 쓰고, 다른 문서에서는 링크로 가리킵니다.

## 팔레스 규칙

- **허용 파일**: `memory/` 트리는 OKF v0.2 구조를 따릅니다. 주제별 규칙 파일은 `memory.md`로 두고, 디렉터리 탐색용 `index.md`, 변경 이력용 `log.md`, 교차 탐색 예외(`memory/index/by-task.md`, `memory/index/by-surface.md`)를 함께 허용합니다.
- **크기 상한**: 각 `memory.md`는 270줄 이하이면서 14,000자 이하를 지킵니다. 문자 수는 바이트(`wc -c`)가 아니라 code point(`wc -m`) 기준이며, CI의 `PR Body Contract` 잡이 `bash scripts/check-memory-doc-size.sh`로 검사합니다. 상한을 넘으면 긴 절차를 `.agents/skills/`로 내리거나 하위 주제로 분할합니다.
- **인덱스 수동 갱신**: 방을 추가하거나 삭제할 때 [index/by-task](index/by-task.md), `surface:` 필드가 있으면 [index/by-surface](index/by-surface.md), 그리고 해당 디렉터리의 `index.md`를 함께 갱신합니다.
