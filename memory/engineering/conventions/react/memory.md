---
title: React / TypeScript 컨벤션
type: Convention
description: 함수 컴포넌트, Zustand 스토어, 모듈 스코프 테스트 reset helper, domain-first 테스트 배치 규칙을 정의합니다.
tags: [layer:L2, topic:react]
updated: 2026-11-19
surface: src/**/*.ts, src/**/*.tsx
task: react-impl, refactor, frontend
keywords: 함수 컴포넌트만, class 금지, PascalCase, Zustand, __resetCountersForTests, __resetSessionIdForTests, 타입 가드, strict mode, 다크 모드, src/features/<domain>/index.ts
---

# React / TypeScript 컨벤션

`src/**/*.{ts,tsx}` 영역의 L2 코드 규칙입니다.

- **컴포넌트**: 함수 컴포넌트만 사용(class 금지), PascalCase 1파일 1컴포넌트, Props는 `export interface`.
- **상태·reset helper**: 전역 상태는 `src/stores/`(camelCase), 지역 상태는 `useState`/`useReducer`. 스토어 밖 모듈 스코프 mutable 상태(카운터·세션 id·타이머)는 결정적 테스트를 위해 `__reset<Name>ForTests()`를 함께 export합니다(예: `__resetCountersForTests`, `__resetSessionIdForTests`).
- **타입·스타일**: `any` 금지(`unknown` + 타입 가드), strict mode, Tailwind 유틸리티 우선, 다크 모드(`dark:`) 필수.
- **배치**: 새 feature 내부 구현과 domain-local 테스트는 `src/features/<domain>/**`, 공용 UI primitive는 `src/components/ui/**`, 그리드 경계는 `src/components/datagrid/index.ts`, cross-runtime·fixture·smoke·script 정책 테스트는 runner-owned root에 둡니다.
- **DOM·보안**: `document.querySelector`, `innerHTML`, `eval()` 금지.

## 관련

- [conventions](../memory.md) · [frontend](../frontend/memory.md) · [testing-scenarios](../testing-scenarios/memory.md) · [refactoring](../refactoring/memory.md)
