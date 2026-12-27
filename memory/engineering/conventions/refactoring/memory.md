---
title: 리팩토링 코드 작성 기준
type: Convention
description: 리팩토링 4카테고리(B/D/C/A) 진입 라우터, ESLint 강제 메커니즘, frontend domain strangler 규칙을 정의합니다.
tags: [layer:L2, topic:refactoring]
updated: 2026-11-19
keywords: 4 카테고리, store-coupling, lib-hook-boundary, hook-api, decomposition, 강제 메커니즘, no-direct-zustand-setstate, exhaustive-deps, no-restricted-imports, Frontend domain strangler, migration-only
---

# 리팩토링 코드 작성 기준

신규 리팩토링과 기능 커밋에 적용하는 영속 L2 표준입니다.

## 카테고리별 방

- [B. store-coupling](./store-coupling/memory.md): `useXStore.setState` 금지, action 단위, stale guard, runtime use-case 중앙화
- [D. lib-hook-boundary](./lib-hook-boundary/memory.md): pure lib / runtime lib / hooks / components 경계와 import 방향
- [C. hook-api](./hook-api/memory.md): 객체 반환, `useCallback`·deps 안정성, 최신 참조 ref 패턴
- [A. decomposition](./decomposition/memory.md): data/UI 분리, paradigm 훅 분리, 2-of-3 추출 임계, 5+ commit 시퀀스
- [god-file](./god-file/memory.md): 700줄 임계, 주석 메타 제거·보존 분류, `check-round-narrative` 게이트

## 강제 메커니즘 · Frontend domain strangler

- 활성 lint 가드: `tv-local/no-direct-zustand-setstate`(B-1), `react-hooks/exhaustive-deps`(C-2).
- `src/features/<domain>/index.ts`가 public API 기본값이며, cross-feature import는 public API나 명시된 shared contract만 통합니다.
- `migration-only` 호환성 export는 같은 마일스톤 내 제거하거나 owner issue를 남깁니다. 동작 변경 없는 리팩토링에서는 제품 지원 문서를 수정하지 않습니다.

## 관련

- [conventions](../memory.md) · [architecture](../../architecture/memory.md) · [docs/decisions](../../../../docs/decisions/memory.md)
