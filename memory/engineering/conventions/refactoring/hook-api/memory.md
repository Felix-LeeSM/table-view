---
title: C. Hook API shape
type: Convention
description: 커스텀 훅의 객체 반환, useCallback·exhaustive-deps 안정성, 최신 참조 ref 패턴, 입력 시그니처와 sub-grouping 임계를 정의합니다.
tags: [layer:L2, topic:refactoring-hook-api]
updated: 2026-11-19
keywords: Hook API shape, 객체 통일, Deps stability, useCallback 강제, exhaustive-deps, 최신 참조 패턴, Hook 시그니처, positional, Hook sub-grouping, 15개 임계
---

# C. Hook API shape

- **C-1 (객체 반환)**: 훅 반환값은 named field 객체로 통일합니다(튜플은 `useState`/`useReducer` 직접 wrapper만 예외).
- **C-2 (deps 안정성)**: 외부로 노출하는 함수는 `useCallback`으로 감싸고, `react-hooks/exhaustive-deps` disable 주석을 새로 추가하지 않습니다. 기존 suppression은 건드리는 범위에서 제거하거나 load-bearing 사유를 남깁니다.
- **C-3 (최신 참조 패턴)**: 안정 콜백은 `useRef` + `useCallback(() => ref.current(), [])` 패턴을 쓰며 자체 `useEvent` 구현을 피합니다.
- **C-4 (시그니처)**: 인자 2개 이하(또는 필수 1 + optional 1)는 positional, 그 이상은 객체 인자로 받습니다.
- **C-5 (sub-grouping)**: `src/hooks/`는 15개 미만까지 flat 구조를 유지합니다.

## 관련

- [refactoring](../memory.md) · [lib-hook-boundary](../lib-hook-boundary/memory.md)
