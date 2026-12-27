---
title: E2E 시나리오 설계 원칙
type: Convention
description: WebdriverIO + tauri-driver 기반 E2E 시나리오 8원칙, CUJ 5종, tauri-driver 한계 대응 규칙을 정의합니다.
tags: [layer:L2, topic:e2e-scenarios]
updated: 2026-11-19
surface: e2e/**
task: e2e, testing, scenario
keywords: spec.ts, CUJ 5종, Critical User Journey, Runtime Happy Path, e2e/scope-map.mjs, 테스트 피라미드, regression-pinned, skip(), tauri-driver 한계, step 라벨, e2e/wdio-report/
---

# E2E 시나리오 설계 원칙

`e2e/**/*.spec.ts` 작성·수정 시 적용하는 L2 규칙입니다. 비-E2E 테스트([testing-scenarios](../testing-scenarios/memory.md))와 같은 P-시리즈 번호를 씁니다.

## 8원칙

- **P1 (테스트 피라미드)**: 단일 컴포넌트·스토어·파서 규칙은 vitest로 검증하고, E2E는 여러 컴포넌트·윈도우·IPC가 함께 살아 있어야만 드러나는 교차 의존만 다룹니다.
- **P2 (사용자 여정 단위)**: 화면별 `it` 묶음 대신 한 `it`에서 직선적인 사용자 의도 흐름(step 1→2→3)을 검증합니다.
- **P3 (CUJ 5종 회귀 0%)**: (1) 신규 Connection 생성 → 첫 쿼리 → 결과 → 종료, (2) PG ↔ Mongo 패러다임 전환, (3) Home ↔ Workspace 왕복 + tab persistence, (4) Schema 트리 → 데이터 그리드 → 셀 편집 commit, (5) 멀티 윈도우 라이프사이클. `Runtime Happy Path`가 `e2e/scope-map.mjs` 매핑으로 대상 spec을 선택해 실행합니다.
- **P4 (DBMS × paradigm 매트릭스)**: PG는 풀 시나리오, 다른 DBMS는 패러다임 분기점과 connection-switch부터 추가합니다.
- **P5 (회귀 고정)**: E2E로 고정한 회귀 spec 상단 코멘트에 이슈·PR 번호 또는 ADR을 인용하며, 단위 테스트로 강등하지 않습니다.
- **P6 (`skip()` 만료 조건)**: 새 `skip()`마다 사유, 이슈 링크, 만료 조건을 코멘트로 남깁니다.
- **P7 (`tauri-driver` 한계 대응)**: OS 컨텍스트 메뉴, Radix Select portal, 호버 툴팁, 네이티브 다이얼로그는 (1) component test 강등 → (2) `data-testid`/`aria-label` 노출 → (3) 사유·이슈 링크와 함께 `skip()` 순서로 처리합니다.
- **P8 (실패 진단성)**: 모든 step을 `await step("...", async () => ...)`로 라벨링하고, 실패 시 `e2e/wdio-report/`에 스크린샷과 DOM 덤프를 저장합니다.

## 관련

- [conventions](../memory.md) · [ADR 0014](../../../../docs/decisions/0014-e2e-switchwindow-multi-window/memory.md) · [docs/ROADMAP.md](../../../../docs/ROADMAP.md)
