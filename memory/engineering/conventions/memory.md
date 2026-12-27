---
title: 코딩 컨벤션
type: Convention
description: 디렉터리 depth, 커버리지 게이트, 임시 진단 코드 금지, 커밋 메시지 형식을 정의합니다.
tags: [layer:L2, topic:conventions]
updated: 2026-11-19
keywords: 디렉토리 depth, 포맷 린트 SOT, unwrap(), console.log, Coverage gate, vite.config.ts, pnpm vitest run, pnpm tsc --noEmit, pnpm lint, 금지 사항, Conventional Commits
---

# 코딩 컨벤션

Rust·TypeScript 공통 L2 규칙입니다. 언어별 세부 규칙은 [rust](./rust/memory.md), [backend](./backend/memory.md), [react](./react/memory.md), [frontend](./frontend/memory.md)를 봅니다.

## 디렉터리 depth

소스 디렉터리에 파일(하위 디렉터리 제외)이 10개 이상이면 기능·도메인·레이어 기준으로 하위 디렉터리를 분리합니다(`docs/`, `memory/` 제외).

## 테스트 및 커버리지 게이트

- **프론트엔드 커버리지**: `vite.config.ts`의 고정 바닥(statements 85% / lines 87% / functions 87% / branches 78%)과 `coverage-baseline.json` 톱니(`scripts/check-coverage-ratchet.mjs`)를 모두 통과해야 합니다.
- **Rust 커버리지**: `.github/workflows/ci.yml`의 `--fail-under-*` 임계값을 따릅니다.
- 변경 후 필수 검증: `pnpm vitest run`, `pnpm tsc --noEmit`, `pnpm lint`.

## 금지 사항

- `unwrap()` 남용(Rust 테스트 제외), TypeScript `any`, 민감 정보 하드코딩, `document.querySelector` 직접 DOM 조작, `eval()`, `innerHTML`.
- **임시 진단 코드 커밋 금지**: `console.log`, `console.warn`, `tracing::debug!`, `tracing::warn!` 등 진단용 로그는 커밋 전 제거합니다.

## 커밋 메시지

Conventional Commits(`type(scope): description`, 타입: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`)을 사용합니다.

## 관련

- [architecture](../architecture/memory.md) · [frontend](./frontend/memory.md) · [backend](./backend/memory.md) · [rust](./rust/memory.md) · [react](./react/memory.md) · [comments](./comments/memory.md) · [refactoring](./refactoring/memory.md) · [testing-scenarios](./testing-scenarios/memory.md) · [e2e-scenarios](./e2e-scenarios/memory.md)
