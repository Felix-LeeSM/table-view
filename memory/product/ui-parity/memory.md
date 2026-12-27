---
title: Cross-paradigm UI Parity 머지 기준
type: ProductRule
description: RDB, Document, KV, Search 패러다임 간 동일 UI 진입점 기준, 등록된 예외, Unsupported 표현 규약을 정의합니다.
tags: [layer:L2, topic:ui-parity]
updated: 2026-11-19
surface: src/components/workspace/**, src/components/query/**, src/components/rdb/**, src/components/document/**, src/components/datagrid/**, src/components/shared/QuickLookPanel/**
task: ui-parity, review, merge-gate, unsupported-convention
keywords: UI parity, 같은 진입점, 머지 보류, DbSwitcher, ConfirmDestructiveDialog, OperationsPanel, KvMutationPanel, 예외 등록, Unsupported 표현 규약, return null, hasConnectionCapability, switchDatabase, Quick Look, SELECTED_ROW_FILL, rowState
---

# Cross-paradigm UI Parity 머지 기준

같은 사용자 작업을 패러다임(`rdb`, `document`, `kv`, `search`)마다 다른 UI 위치나 모델로 구현하는 것을 막는 L2 머지 기준입니다. 문서화된 예외 없이 분기하면 머지를 보류합니다.

## 1. 기준 진입점

| 작업 | 기준 진입점 |
|---|---|
| database 선택 | 상단 툴바 `DbSwitcher` (connection 전역) |
| 값 편집 | 데이터 그리드 셀(inline) |
| 새 항목 생성 / 삭제 | 결과 툴바 `[+]` / 그리드 컨텍스트 메뉴·툴바 휴지통 |
| 위험 write 확인 / 결과 export | `ConfirmDestructiveDialog` / 결과 액션바 |
| 서버 운영(U1/U4/U5) / 쿼리 기록 / 선택 행 상세 | 하단 `BottomPanel`의 `Operations` / `History` / `Details`(`QuickLookPanel`) 탭 |
| 런처 복귀 / 테마·언어 | 상단 툴바 오른쪽 `BackToConnectionsButton` / `AppearanceButton` (사이드바 접힘 시 열이 사라지므로 툴바 고정) |

- capability flag(`hasConnectionCapability`, `switchDatabase` 등)만으로 UI 위치를 결정하지 않습니다.
- 선택 행 표시는 `src/components/datagrid/rowState.ts`의 `SELECTED_ROW_FILL` 상수를 공통으로 씁니다.

## 2. 등록된 예외

- **컬렉션 통계(U3) / document**: 테이블 `Structure` → `Stats`(`CollectionStatsPanel`) — 컬렉션 컨텍스트가 필요하므로 connection-level flyout 부적합.
- **값 편집 / kv**: 우측 detail 탭 `KvMutationPanel` — KV 값은 자료형마다 구조가 달라 단일 그리드 셀 inline 편집이 성립하지 않음.
- **Quick Look 상세 편집 / rdb**: 패널을 열면 편집 가능한 컬럼이 곧바로 에디터로 열림(document의 연필 버튼은 BSON 트리 ↔ 필드 목록 보기 전환이므로 별도 작업).

## 3. Unsupported 표현 규약

- **정적 미지원**(해당 패러다임에 개념 부재) → **숨김(`return null`)**. 단, 다른 패러다임에 있는 미구현 작업을 숨김으로 은폐하지 않습니다.
- **상태성·일시적 불가**(실행 중, 권한 부족, 연결 끊김 등 회복 경로 존재) → **`disabled` + Radix 툴팁(사유 명시)**.
- 금지 패턴: `disabled` + native `title`, 클릭 후 백엔드 에러 노출, toast 차단.

## 관련

- [product](../memory.md) · [paradigms](../../engineering/architecture/paradigms/memory.md) · [frontend](../../engineering/conventions/frontend/memory.md)
