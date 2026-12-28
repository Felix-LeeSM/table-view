---
title: B. Store 결합도
type: Convention
description: Zustand store direct setState 금지, getState 정책, 상태 전이별 action 설계, cross-store runtime 중앙화 규칙을 정의합니다.
tags: [layer:L2, topic:refactoring-store-coupling]
updated: 2026-11-19
keywords: Store 결합도, useXStore.setState, 직접 write 금지, getState(), read-then-set, render path, selector, Stale guard, Action 명명, zustand-ipc-bridge.ts, tv-local/no-direct-zustand-setstate
---

# B. Store 결합도

- **B-1 (direct `setState` 금지)**: production component·hook·`src/lib/runtime/**`에서 `useXStore.setState(...)` 직접 write를 금지합니다(`tv-local/no-direct-zustand-setstate` ESLint error). 예외는 `src/stores/**`, 테스트·reset helper, `src/lib/zustand-ipc-bridge.ts`뿐입니다.
- **B-2 (`getState()` 정책)**: event handler·`setTimeout`·IPC callback·컴포넌트 외부의 read는 허용하나, render path 내 `getState()`(selector 사용)와 read-then-set 패턴은 금지합니다.
- **B-3 · B-4 · B-5 (Action 설계)**: 상태 전이 단위(`setQueryRunning`, `completeQuery`, `failQuery`)와 명령형 도메인 이벤트 이름(`evictSchemaCache`, `recordHistory`)을 쓰며, `queryId` match 같은 stale guard는 store action 내부에 둡니다.
- **B-6 (Cross-store 결합)**: 스토어 내부에서 다른 스토어를 직접 import하거나 `getState()`하지 않습니다. 2개 이상 스토어와 side effect를 묶는 orchestration은 `src/lib/runtime/**` use-case로 중앙화합니다.

## 관련

- [refactoring](../memory.md) · [lib-hook-boundary](../lib-hook-boundary/memory.md)
