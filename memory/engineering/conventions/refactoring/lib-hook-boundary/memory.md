---
title: D. lib vs hook 경계
type: Convention
description: pure lib, runtime lib, hooks, components 3-layer 분리, import 방향, pure 추출 강도와 예외 규칙을 정의합니다.
tags: [layer:L2, topic:refactoring-lib-hook-boundary]
updated: 2026-11-19
keywords: pure lib, runtime lib, src/lib/runtime/**, 3 layer 분리, Import direction, Pure 추출 강도, 명명 규칙, paradigmEditAdapter.ts
---

# D. lib vs hook 경계

- **D-1 (레이어 분리)**:
  - pure lib(`src/lib/**`, `runtime/**` 제외): React·store 의존 0, 순수 `(input) -> output` 함수만 둡니다.
  - runtime lib(`src/lib/runtime/**`): React·JSX·hook import 금지, 다중 store public action과 Tauri wrapper orchestration만 둡니다.
  - `src/hooks/`: React state/effect(`use*`), JSX 반환 금지. `src/components/`: JSX 반환.
- **D-2 (import 방향)**: `components -> hooks -> pure lib` 또는 `components/hooks/main -> src/lib/runtime -> store actions + tauri wrappers + pure lib`. 역방향(pure lib -> runtime/hook/component/store, runtime -> component/hook, hook -> component) 금지.
- **D-3 · D-4 (추출 기준)**: hook 내 1~2줄 trivial을 제외한 순수 계산은 pure lib로, 2개 이상 store + Tauri/event/history/recovery 조합은 `src/lib/runtime/**`로 추출합니다.
- **D-5 · D-6 (명명·예외)**: lib 함수는 명령형 동사(`analyze*`, `decide*`, `parse*`, `format*`, `sanitize*`, `tokenize*`). 남은 명시 예외인 `src/lib/datagrid/paradigmEditAdapter.ts`는 확장하지 말고 별도 리팩토링에서 내립니다.

## 관련

- [refactoring](../memory.md) · [store-coupling](../store-coupling/memory.md)
