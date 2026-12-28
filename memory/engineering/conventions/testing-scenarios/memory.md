---
title: 비-E2E 테스트 시나리오 설계 원칙
type: Convention
description: Rust unit/integration, React component, Zustand store, Hook 테스트의 P1~P9 설계 원칙과 무의미 테스트·경로 미분리 차단 기준을 정의합니다.
tags: [layer:L2, topic:testing-scenarios]
updated: 2026-11-19
keywords: 9 가지 원칙, 레이어 분리, getByRole, vi.clearAllMocks(), mockall, vi.useFakeTimers(), tokio::time::pause, src/test-setup.ts, 무의미 테스트 금지, tautology, change-detector, 경로 미분리, path-ambiguous, wiring axis
---

# 비-E2E 테스트 시나리오 설계 원칙

`*.test.{ts,tsx}`, Rust `#[cfg(test)]`, `src-tauri/tests/`, `src-tauri/<member>/tests/` 작성·수정 시 적용하는 L2 규칙입니다.

## 9원칙

- **P1 (레이어 분리)**: 가장 낮은 레이어로 잡히는 사실은 그 레이어에 둡니다(unit → component → integration → e2e).
- **P2 (사용자 가시 행동)**: RTL 쿼리 우선순위는 `getByRole` > `getByLabelText` > `getByText` > `findBy*` > `getByTestId`(최후)이며, Rust는 trait contract·공개 API를 검증합니다.
- **P3 (격리)**: Zustand 스토어는 매 테스트 `useStore.setState(initial, true)`로, mock은 `vi.clearAllMocks()`/per-test 인스턴스로 초기화합니다.
- **P4 (에러 분기 동등 비중)**: throw, `Result::Err`, 빈·누락 입력, `catch` 블록을 happy path와 동등하게 검증합니다.
- **P5 (비동기 결정론화)**: race·timeout은 `vi.useFakeTimers()`, `mockall Sequence`, `tokio::time::pause`로 고정합니다. `src/test-setup.ts`의 real timer wrap + `afterEach` drain은 제거 금지입니다(#1611).
- **P6 (mock은 boundary에만)**: DB·네트워크·파일시스템·OS·Tauri IPC만 mock하고 같은 crate·src 내부 모듈 mocking을 금지합니다([mock-scope](mock-scope/memory.md)).
- **P7 (작성 이유 + 날짜 코멘트)**: 모든 테스트 파일·블록에 `// Purpose: ... (YYYY-MM-DD)`와 `// Reason: ... (YYYY-MM-DD)`를 남기며, 버그 회귀 테스트는 출처(사용자 보고·이슈·PR·ADR 번호)를 명시합니다.
- **P8 (테스트 깨지면 production 먼저 의심)**: timeout 늘리기, 단언 약화, `skip` 추가를 금지하며, 부득이한 약화는 PR 본문에 사유와 복원 계획을 적습니다.
- **P9 (무의미 테스트 금지)**: 프로덕션 코드가 깨질 때 실제로 실패하는 단언만 남깁니다.
  - 금지 유형: 자기 재단언(tautology), 항상 참·무단언, 소스 문자열 grep·CSS 클래스/DOM 위치 결합(change-detector), 컴파일러가 이미 보장하는 타입 재단언, 프레임워크 자체 재검증, 약한 중복(subset), **경로 미분리(path-ambiguous)**(같은 관측을 만드는 프로덕션 경로가 둘 이상이라 지목한 기전을 지워도 green이 남는 상태 — 두 경로가 갈라지는 지점으로 단언을 옮김).
  - **mutation wiring 축 확인**: 변형 검증 시 테스트가 변형 지점 위/아래 어느 진입점으로 들어오는지 확인해 우회 경로가 없는지 증명합니다.
  - 유지 예외: 서로 다른 프로덕션 코드 경로, cross-boundary SOT 미러(FE↔Rust parity, redact/injection allowlist). 제거 시 `coverage-baseline.json` 톱니가 내려가지 않는지 확인합니다.

## 관련

- [conventions](../memory.md) · [mock-scope](mock-scope/memory.md) · [fixtures](fixtures/memory.md) · [e2e-scenarios](../e2e-scenarios/memory.md)
