---
title: A. 분해 boundary
type: Convention
description: god file 분해 시 data/UI 분리, paradigm 훅 분리, 2-of-3 추출 임계, 5+ commit 시퀀스 규칙을 정의합니다.
tags: [layer:L2, topic:refactoring-decomposition]
updated: 2026-11-19
keywords: 분해 boundary, 데이터/UI 분리 axis, data hook, Paradigm 분기 axis, useDataGridEditRdb, useDataGridEditDocument, 2-of-3, Sub-component 추출 임계, Hook 추출 임계, 5+ commit
---

# A. 분해 boundary

- **A-1 (데이터/UI 분리)**: god 컴포넌트는 항상 (a) store wiring을 맡는 data hook과 (b) 순수 props 컴포넌트로 분리합니다. 변경 축과 레이어가 충돌하면 레이어 분리를 우선합니다.
- **A-2 (Paradigm 분기)**: dual-paradigm 훅은 옅은 façade 없이 두 훅으로 분리하고(`useDataGridEditRdb` / `useDataGridEditDocument`), 공통 인터페이스는 타입 파일(`dataGridEditTypes.ts`)로 추출합니다.
- **A-3 (Sub-component 추출 임계 — 2-of-3)**: (1) JSX subtree ≥ 80줄, (2) local state 또는 props ≥ 4, (3) 재사용 발생 중 2개 이상이면 별도 파일로 분리합니다.
- **A-4 (Hook 추출 임계 — 2-of-3)**: (1) `useEffect`+`useState`+`useMemo`+`useCallback` 합 ≥ 5, (2) 2개 이상 컴포넌트에서 반복, (3) 컴포넌트 mock 없이 단위 테스트 불가 중 2개 이상이면 훅으로 추출합니다.
- **A-5 (5+ commit 시퀀스)**: pure lib 추출 → data hook 추출 → sub-component 추출 #1..N → cleanup 순으로 커밋하며, 매 커밋마다 vitest·tsc·lint 통과 상태를 유지합니다. god 테스트 파일도 prod 분해 커밋마다 함께 분할합니다.

## 관련

- [refactoring](../memory.md) · [god-file](../god-file/memory.md)
