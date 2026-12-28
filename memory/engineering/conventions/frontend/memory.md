---
title: Frontend Guidance
type: Convention
description: 프론트엔드 UI 규약(로딩·드래그·텍스트 선택·150ms confirm arm·하단 dock), domain-first import 경계, IPC/state 규칙을 정의합니다.
tags: [layer:L2, topic:frontend]
updated: 2026-11-19
surface: src/**/*.ts, src/**/*.tsx, src/**/*.css
task: frontend, ui, react-impl
keywords: 카드 중첩 금지, skeleton, spinner, DataGridSkeleton, 150ms arm, useDelayedFlag, no-restricted-imports, src/features/<domain>/index.ts, AppError::CapabilityNotEnabled, safeStringifyCell, SYNCED_KEYS, migration-only
---

# Frontend Guidance

`src/**/*.{ts,tsx,css}` 영역의 L2 규칙입니다.

## UI 규약

- **레이아웃·밀도**: 카드 중첩을 금지하고(반복 item·modal·tool frame만 허용), 버튼은 가능한 lucide icon + tooltip을 씁니다. viewport 기반 font scaling을 금지하며, 버튼·칩·카드 안 텍스트 넘침·겹침은 버그로 봅니다.
- **로딩 표현**(#1058, #1586): 구조를 아는 초기 로드(데이터 없음)는 skeleton(그리드 `DataGridSkeleton`, 트리 `TreeSkeleton`), 소요 불확정 작업·컨트롤 busy·기존 데이터 위 refetch는 spinner(`Loader2 animate-spin`, `AsyncProgressOverlay`)를 씁니다.
- **드래그 미리보기**(#2434): 고스트는 `position: fixed` + `pointer-events-none` + `aria-hidden` 오버레이, 원본은 `opacity-40`으로 둡니다. 강조 해제는 `dragend`와 `drop` 양쪽을 모두 잠그며, 기존 표면의 dnd substrate를 유지합니다.
- **텍스트 선택 정책**(#2432): `:root`에서 드래그 선택이 꺼져 있고 `src/index.css` 예외 rule로 되켭니다. 새 화면에 `select-none`을 붙이지 말고 예외 대상(DB 값·드라이버 에러·생성 문장·입력 필드)이면 그 목록을 넓힙니다. 기계 출력은 `pre`/`code` 요소를 쓰고, 한 줄 복사 값은 `CopyableText`, 긴 출력은 `CopyTextButton`을 씁니다.
- **파괴적 confirm**(#1111, #1141, #2518): `ConfirmDestructiveDialog` 또는 `AlertDialog`(`role="alertdialog"`)로 통일합니다. 150ms arm(`useDelayedFlag` + arm 완료 후 primary focus)은 `ConfirmDestructiveDialog`와 RDB `SqlPreviewDialog` 두 곳에만 적용하며, Enter=confirm은 dialog 전역 `onKeyDown`이 아니라 포커스된 버튼의 native activation에 맡깁니다. `ConfirmDestructiveDialog` 헤더에는 Safe Mode tier가 아니라 연결 환경만 적습니다.
- **하단 dock 높이**(#2450): `BottomPanel`이 고정 높이(`h-scroll-lg`)를 소유하며 패널별 clamp를 두지 않습니다. `OperationsPanel` 서브탭 선택은 항상 마운트 + `hidden`으로 유지합니다.

## Import · IPC · State 경계

- **raw `invoke()` 금지**: Tauri IPC는 `src/lib/tauri/**` wrapper로 감쌉니다(`eslint.config.js` `no-restricted-imports`로 `src/components|pages|hooks/**`의 `@tauri-apps/api` 직접 import 차단, type-only 제외).
- **Domain-first import**: `src/features/<domain>/index.ts` public API(현재 도메인: `connection`, `completion`, `query`, `catalog`, `workspace`; 그리드는 `src/components/datagrid/index.ts`)를 통하며, 다른 feature 내부 경로나 legacy root를 직접 import하지 않습니다.
- **에러·직렬화**: `AppError::DbMismatch`와 `AppError::CapabilityNotEnabled { code, message }`는 `src/lib/tauri/error.ts` normalizer/`getCapabilityNotEnabledInfo`로 typed 분기합니다(문자열 매칭 금지). cell stringify는 `safeStringifyCell`을 씁니다.
- **camelCase 통일**: 스토어·UI 경계 안으로 legacy snake_case payload를 넘기지 않고 경계에서 정규화합니다(명시 예외: `QueryType.dml.rows_affected`, `BulkWriteResult` 카운터, `ColumnInfo.data_type`, `TableData.total_count`, `CollectionInfo.document_count`).
- **State 경계**: `workspaceStore` `(connId, db)`가 SOT이며, 스토어 간 직접 import 금지(다중 스토어 orchestration은 `src/lib/runtime/**`), cross-window sync는 `SYNCED_KEYS` allowlist만 허용합니다.
- **Compatibility row**: `migration-only`, `permanent-wire-compatibility`, `removable-debt`로 분류하며, 제거 계획 없이 새 compatibility path를 추가하지 않습니다.

## 관련

- [react](../react/memory.md) · [testing-scenarios](../testing-scenarios/memory.md) · [refactoring](../refactoring/memory.md) · [product](../../../product/memory.md)
