---
title: Mock 범위 — boundary stub, user-facing invariant 단언
type: Convention
description: 단위·컴포넌트 테스트에서 허용되는 boundary mock 범위와 user-facing invariant 단언 원칙을 정의합니다.
tags: [layer:L2, topic:mock-scope]
updated: 2026-11-19
surface: '**/*.test.ts, **/*.test.tsx, vi.mock'
task: test-writing, mock-scope, regression-guard
keywords: vi.mock, boundary stub, user-facing invariant, implementation detail, silent failure, 광역 mock, real import, reset helper, jsdom 한계, MockRuntime
---

# Mock 범위 — boundary stub, user-facing invariant 단언

함수 호출 여부(implementation detail)만 단언하면 mock의 기본 반환값이 silent failure를 가립니다. 사용자 행위 시퀀스의 마지막 **user-facing outcome**(화면 요소, 창 상태, modal, toast, 사용자 가시 store 슬롯)을 단언합니다.

## Mock 허용 범위

- **Pure/domain lib**: real import. 파서·포매터·분류기·직렬화기는 mock하지 않습니다.
- **Stores**: 가능하면 real store + reset helper를 쓰며, action 자체를 mock해 상태 전이를 가리지 않습니다.
- **외부 boundary**: Tauri `invoke`/`listen`/`emit`, 네이티브 창·다이얼로그·파일 API, `fetch`, timer, 네트워크, 파일시스템은 stub 가능합니다.
- **Hooks/components**: 대상 동작을 소유한 own hook/lib는 real import합니다. page/container 테스트의 무거운 child에 한해 좁은 mock을 허용하되 user-facing outcome 단언을 남깁니다.
- **jsdom 한계**: Tauri runtime, NSMenu, 네이티브 창 라이프사이클처럼 jsdom으로 못 잡는 경로는 Rust `MockRuntime` 테스트 또는 E2E로 잠그고, unit 테스트에 한계 주석을 남깁니다.

## 관련

- [testing-scenarios](../memory.md) · [bug-fix](../../../../workflow/bug-fix/memory.md)
