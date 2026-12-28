---
title: By-surface 인덱스
type: Index
description: 코드 경로 glob별로 적용되는 L2 활성 규칙 방을 연결하는 교차 탐색 인덱스입니다.
tags: [layer:L2, topic:surface-index]
updated: 2026-11-19
---

# By-surface 인덱스

코드를 수정하기 전에 수정 경로에 걸리는 모든 행의 규칙을 확인합니다. 방을 추가·삭제하면 수동으로 갱신합니다.

| Surface glob | 활성 규칙 (L2) |
|---|---|
| `**/*.ts`, `**/*.tsx`, `**/*.rs` | [God file 시퀀스](/memory/engineering/conventions/refactoring/god-file/memory.md) · [코드 주석 원칙](/memory/engineering/conventions/comments/memory.md) |
| `**/*.test.ts`, `**/*.test.tsx`, `vi.mock` | [Mock 범위](/memory/engineering/conventions/testing-scenarios/mock-scope/memory.md) · [비-E2E 시나리오](/memory/engineering/conventions/testing-scenarios/memory.md) |
| `src/**/*.ts`, `src/**/*.tsx` | [Frontend Guidance](/memory/engineering/conventions/frontend/memory.md) · [React/TS 컨벤션](/memory/engineering/conventions/react/memory.md) |
| `src/**/*.css` | [Frontend Guidance](/memory/engineering/conventions/frontend/memory.md) |
| `src/stores/**`, `src/hooks/useCurrentWindowConnectionId.ts`, `src-tauri/src/events.rs`, `src-tauri/src/storage/**`, `src-tauri/table-view-core/src/storage/**` | [State Management Architecture](/memory/engineering/architecture/state-management/memory.md) |
| `src/components/{workspace,query,rdb,document,datagrid}/**`, `src/components/layout/BottomPanel.tsx`, `src/components/shared/QuickLookPanel/**` | [Cross-paradigm UI Parity](/memory/product/ui-parity/memory.md) |
| `src/lib/**`, `src/types/dataSource*`, `src/types/queryLanguage*`, `tests/fixtures/**` | [Data Source Architecture](/memory/engineering/architecture/data-source/memory.md) · [Adding A Data Source](/memory/engineering/architecture/data-source/adding/memory.md) |
| `src/types/queryLanguage.ts`, `src/lib/sql/**`, `src/lib/mongo/**`, `src-tauri/*-parser-core/**` | [Query Language Architecture](/memory/engineering/architecture/query-language/memory.md) |
| `src-tauri/**/*.rs` | [Backend Guidance](/memory/engineering/conventions/backend/memory.md) · [Rust 컨벤션](/memory/engineering/conventions/rust/memory.md) |
| `src-tauri/table-view-core/src/db/**` | [Data Source Architecture](/memory/engineering/architecture/data-source/memory.md) · [Adding A Data Source](/memory/engineering/architecture/data-source/adding/memory.md) · [Runtime Posture](/memory/engineering/architecture/data-source/posture/memory.md) |
| `src-tauri/table-view-core/src/db/fixtures.rs`, `src-tauri/**/tests`, `tests/fixtures/**`, `e2e/fixtures` | [Fixture strategy](/memory/engineering/conventions/testing-scenarios/fixtures/memory.md) |
| `e2e/**` | [E2E 시나리오 설계 원칙](/memory/engineering/conventions/e2e-scenarios/memory.md) · [코드 주석 원칙](/memory/engineering/conventions/comments/memory.md) |
